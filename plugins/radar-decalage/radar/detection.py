"""Détection : des relevés aux statuts par pays, aux arrivées et aux prédictions du journal.

    python -m radar detecter [--dry-run] [--json]

Étapes (plan, section 6.2, modules A et B) :
  1. séries propres (radar/series.py) : un jour sans relevé n'est pas une chute ;
  2. candidats : apps fortes dans un pays d'origine, absentes en France ou au Maroc,
     classées au moins deux jours (analysis.gaps), et le couloir France vers Maroc ;
  3. statut par pays : adopté, disponible, absent (deux relevés négatifs), intérêt
     (absent du store mais cherché sur place), non mesurable ;
  4. arrivées constatées (deux relevés négatifs puis un positif) et bascules à vérifier ;
  5. force du signal, avec ses réserves : provisoire tant que l'historique est court ;
  6. prédictions au journal (une seule ouverte par app et vitrine, quelle que soit la version
     du modèle) et résolution des prédictions échues, selon la règle écrite dans chacune ;
  7. Casablanca vers Fès, pour le magasin : sujets et produits installés à Casablanca,
     pas encore à Fès, et la fréquence observée des passages quand l'historique suffit.
     Rien n'est écrit au journal pour les villes (plan, section 7 : au Maroc, seules la
     disponibilité et le rang en store se résolvent proprement).

Les probabilités de la loi a priori ne sont jamais affichées : elles restent dans le journal
(champ inputs) tant que le backtest ne les a pas validées (plan, section 7, point 6).
La force du signal n'est pas transmise au classement des initiatives : avec quelques
relevés et une seule famille de sources, elle ne veut encore rien dire.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from . import analysis, paths, series, settings, signals
from .backtest import cohort as apple_cohort
from .diffusion import Priors
from .ledger import Ledger, LedgerBusy, LedgerError, canonical, date_fr, scoreboard
from .storage import RawStore, atomic_write

PAYS = {"FR": "France", "MA": "Maroc", "BE": "Belgique", "CH": "Suisse", "SN": "Sénégal", "CI": "Côte d'Ivoire",
        "DZ": "Algérie", "TN": "Tunisie"}
EVENT = "ios_available"
RULE = ("disponible dans la vitrine {zone} à au moins un relevé entre la date de la prédiction et l'horizon ; "
        "non arrivée si les {neg} derniers relevés avant l'horizon sont négatifs, le dernier à moins de {grace} jours "
        "de l'horizon ; annulée sinon, {grace} jours après l'horizon. Délais comptés depuis la date de la prédiction.")
MAX_LINES = 10
# Règle des premières prédictions (config/detection.toml du 28 novembre 2026) : défaut d'une ligne
# ancienne dont le texte de la règle ne se lit pas.
RESOLUTION_DEFAUT = (2, 14)
_RULE_NEG = re.compile(r"les (\d+) derniers relevés")
_RULE_GRACE = re.compile(r"(\d+) jours après l'horizon")
# Sections de config/detection.toml qui changent une prédiction : elles seules font la version du modèle.
VERSION_SECTIONS = ("seuil", "couloir", "prediction", "resolution")


# ------------------------------------------------------------------ configuration

def load_config() -> dict[str, Any]:
    return settings.load("detection")


def model_version(cfg: dict[str, Any], priors_raw: dict[str, Any]) -> str:
    """Empreinte de ce qui change une prédiction, après fusion avec l'espace : seuils, couloir, prédiction,
    règle de résolution, classe de friction de chaque [[lien]] et loi a priori (priors.toml).

    Les réglages qui ne changent aucune prédiction ([force], [fes], [marqueurs], termes des liens) n'en
    font pas partie. Une nouvelle version n'ouvre de toute façon pas de deuxième prévision pour une app et
    une vitrine déjà suivies (voir analyse).
    """
    kept = {k: cfg.get(k, {}) for k in VERSION_SECTIONS}
    kept["classes"] = {app: link.get("classe") for app, link in sorted(links(cfg).items())}
    digest = hashlib.sha256(canonical({"detection": kept, "priors": priors_raw}).encode("utf-8")).hexdigest()
    return "det-" + digest[:12]


def regle_figee(event: dict[str, Any] | None) -> tuple[int, int]:
    """(relevés négatifs, jours de grâce) de la règle écrite dans une prédiction.

    Une ligne écrite avant que ces deux nombres soient figés à part dans l'événement : ils se lisent
    dans le texte de la règle, sinon RESOLUTION_DEFAUT. Le réglage du jour n'y change rien.
    """
    ev = event or {}
    text = str(ev.get("rule", ""))
    neg, grace = _RULE_NEG.search(text), _RULE_GRACE.search(text)
    need = ev.get("releves_negatifs", int(neg.group(1)) if neg else RESOLUTION_DEFAUT[0])
    days = ev.get("grace_jours", int(grace.group(1)) if grace else RESOLUTION_DEFAUT[1])
    return int(need), int(days)


def links(cfg: dict[str, Any]) -> dict[str, dict[str, Any]]:
    """{identifiant App Store: {"terme", "classe"}} d'après les [[lien]] de la configuration."""
    out = {}
    for item in cfg.get("lien", []):
        for app in item.get("ios", []):
            out[str(app)] = {"terme": item.get("terme"), "classe": item.get("classe")}
    return out


def _norm(text: str) -> str:
    from .produits import norm_u
    return norm_u(text)


def local_hits(records: list[dict[str, Any]], term_id: str, zone: str, markers: list[str]) -> list[str]:
    """Suggestions d'autocomplétion du terme qui citent le pays ou une de ses villes (« whatnot maroc »)."""
    pats = [re.compile(rf"(?<!\w){re.escape(_norm(m))}(?!\w)") for m in markers if _norm(m)]
    out: list[str] = []
    for r in records:
        if r.get("kind") != "suggest" or r.get("key") != f"term:{term_id}" or r.get("zone") != zone:
            continue
        for s in r.get("value") or []:
            if any(p.search(_norm(s)) for p in pats) and s not in out:
                out.append(s)
    return out


def search_points(store: RawStore, term_id: str, zones: tuple[str, ...] = ("US",),
                  since: date | None = None, until: date | None = None) -> list[tuple[date, int | None]]:
    """Nombre de suggestions distinctes du terme dans les pays d'origine, jour par jour."""
    out = []
    for d in store.days("autocomplete"):
        if (since and d < since) or (until and d > until):
            continue
        found: set[str] | None = None
        for r in store.read("autocomplete", d):
            if r.get("kind") == "suggest" and r.get("key") == f"term:{term_id}" and r.get("zone") in zones:
                found = (found or set()) | {_norm(s) for s in r.get("value") or []}
        out.append((d, len(found) if found is not None else None))
    return out


# ------------------------------------------------------------------ étapes

def candidates(store: RawStore, today: date, cfg: dict[str, Any], table: series.RankTable) -> tuple[list, list]:
    """(apps fortes à l'origine absentes d'une cible, couloir France vers Maroc)."""
    s, c = cfg.get("seuil", {}), cfg.get("couloir", {})
    since = today - timedelta(days=int(s.get("fenetre_jours", 14)) - 1)
    min_days = int(s.get("jours_classee_min", 2))

    def keep(r: dict[str, Any]) -> bool:
        """Ni app à récompenses (rang acheté), ni app d'une seule vitrine (service national), selon [seuil]."""
        return not ((s.get("exclure_recompenses", True) and r["recompenses"])
                    or (s.get("exclure_une_seule_vitrine", True) and r["une_seule_vitrine"]))

    main = []
    max_rank = int(s.get("rang_max_origine", 30))
    for r in analysis.gaps(store, today, max_origin_rank=max_rank, targets=tuple(s.get("cibles", ["FR", "MA"]))):
        if not keep(r):
            continue
        days = table.days_ranked(r["app"], analysis.ORIGIN_ZONES, max_rank, since)
        if len(days) < min_days:
            continue
        main.append({**r, "jours_classee": [d.isoformat() for d in days], "couloir": "origine",
                     "type_entite": "app_absente"})
    corridor = []
    relay = tuple(c.get("relais", ["FR"]))
    relay_max = int(c.get("rang_max", 30))
    for r in analysis.gaps(store, today, max_origin_rank=relay_max, targets=(c.get("cible", "MA"),),
                           relay_origins=relay):
        if not r["relais"] or not keep(r):
            continue
        days = table.days_ranked(r["app"], relay, relay_max, since)
        if len(days) < min_days:
            continue
        zone, rank = min(r["relais"].items(), key=lambda kv: kv[1])
        corridor.append({**r, "best_origin": f"{zone} n°{rank}", "best_rank": rank,
                         "jours_classee": [d.isoformat() for d in days],
                         "couloir": f"{'/'.join(relay)} vers {c.get('cible', 'MA')}", "type_entite": "app_absente"})
    return main, corridor


def country_status(app: str, zone: str, avail: dict, table: series.RankTable, chart_day: date | None,
                   local: list[str], linked: bool, need: int = 2) -> dict[str, Any]:
    """Statut d'une app dans une vitrine, d'après ses relevés de disponibilité (le dernier d'abord)."""
    pts = avail.get((f"ios:{app}", zone), [])
    if not pts:
        return {"statut": "non mesurable", "raison": "vitrine jamais relevée pour cette app"}
    last_day, value = pts[-1]
    out: dict[str, Any] = {"dernier_releve": last_day.isoformat()}
    if value:
        rank = table.ranks.get(app, {}).get(zone, {}).get(chart_day) if chart_day else None
        return {**out, "statut": "adopté" if rank else "disponible", "rang": rank}
    n, first = series.trailing_negatives(pts)
    out.update({"releves_negatifs": n, "absent_depuis": first.isoformat() if first else None})
    if n < need:
        return {**out, "statut": "non mesurable", "raison": "un seul relevé négatif : absence non confirmée"}
    out["capteurs"] = 2 if linked else 1
    if local:
        return {**out, "statut": "intérêt", "recherches_locales": local[:3]}
    return {**out, "statut": "absent"}


def strength(app: str, zone: str, table: series.RankTable, today: date, cfg: dict[str, Any],
             search: list[float] | None = None) -> tuple[dict[str, Any], float | None]:
    """(force affichable, score brut). Sous le seuil de relevés : provisoire, sans note sur 100."""
    f = cfg.get("force", {})
    window = int(f.get("fenetre_jours", 10))
    need = int(f.get("releves_min", 6))
    start = today - timedelta(days=window - 1)
    points = table.points(app, zone)
    measured = [p for p in points if start <= p[0] <= today and p[1] is not None]
    families = ["stores"] + (["search"] if search else [])
    out: dict[str, Any] = {"vitrine": zone, "releves": len(measured), "mouvement": series.movement(points),
                           "familles": families, "score": None, "stade": None, "reserves": []}
    values = series.strength_values(points, start, today)
    raw = None
    if values is not None and len(measured) >= 3:
        fs = [signals.FamilySeries("stores", values, level=values[-1])]
        if search:
            fs.append(signals.FamilySeries("search", search, level=min(1.0, search[-1] / 10)))
        st = signals.strength(fs)
        raw = st.score
        out["reserves"] = list(st.flags)
    if len(measured) < need:
        out["etat"] = "provisoire"
        out["reserves"].insert(0, f"force provisoire : {len(measured)} relevé{'s' if len(measured) > 1 else ''} "
                                  f"sur {window} jours, {need} au minimum")
        return out, raw
    if values is None:
        out["etat"] = "provisoire"
        out["reserves"].insert(0, "trop de jours sans relevé pour une pente")
        return out, raw
    if len(families) < int(f.get("familles_min", 2)):
        out["etat"] = "données insuffisantes (une seule source)"
        return out, raw
    out.update({"etat": "établie", "score": raw, "stade": st.stage})
    return out, raw


def arrivals(store: RawStore, today: date, names: dict[str, str], recent_days: int = 7) -> dict[str, Any]:
    """Arrivées confirmées (deux absences puis une présence), bascules à vérifier, et retours (app déjà
    vue disponible, retirée puis revenue : pas une arrivée)."""
    sw = analysis.switches(store, until=today)
    since = (today - timedelta(days=recent_days - 1)).isoformat()

    def label(s: dict[str, Any]) -> dict[str, Any]:
        app = s["key"].split(":", 1)[1]
        return {"app": app, "nom": names.get(app, app), "vitrine": s["zone"], "date": s["date"],
                "absences_avant": s["absences_avant"]}

    return {"confirmees": [label(s) for s in sw["confirmees"]],
            "cette_semaine": [label(s) for s in sw["confirmees"] if s["date"] >= since],
            "a_verifier": [label(s) for s in sw["a_verifier"] if s["date"] >= since],
            "retours": [label(s) for s in sw["retours"]]}


def observed_frequency(avail: dict, priors: Priors, horizon: int, until: date, need: int = 2,
                       grace: int = 14, by: str = "groupe") -> dict[str, list[int]]:
    """{groupe de pays: [arrivées, cas suivis]} : apps confirmées absentes, arrivées dans les `horizon` jours ?

    by="groupe" : groupes de la loi a priori (UE_FR compte la France, la Belgique, la Suisse…), pour
    remplacer la loi dans les prédictions ; by="vitrine" : une ligne par vitrine, un cas par app.

    Seuls comptent les cas dont l'issue est connue (horizon écoulé, relevé assez récent).
    Ce sont les arrivées datées par le radar lui-même, pas les dates de sortie d'Apple. Une app
    déjà vue disponible avant son absence (retrait, puis retour éventuel) n'est pas un cas.
    """
    out: dict[str, list[int]] = defaultdict(lambda: [0, 0])
    for (key, zone), pts in avail.items():
        group = priors.group_of(zone) if by == "groupe" else zone
        if group is None or not key.startswith("ios:"):
            continue
        streak, confirmed, arrival, seen = 0, None, None, False
        for d, v in pts:
            if v == 0:
                streak += 1
                if streak >= need and confirmed is None:
                    confirmed = d
            elif confirmed is not None:
                arrival = d
                break
            else:
                streak, seen = 0, True
        if confirmed is None or seen:
            continue
        end = confirmed + timedelta(days=horizon)
        if end > until:
            continue
        if arrival is not None and arrival <= end:
            out[group][0] += 1
            out[group][1] += 1
        elif pts[-1][0] >= end - timedelta(days=grace):
            out[group][1] += 1
    return dict(out)


def to_predict(rows: list[dict[str, Any]], existing: set[tuple], today: date, cfg: dict[str, Any],
               priors: Priors, version: str, freq: dict[str, list[int]], links_: dict[str, dict],
               table: series.RankTable, cohort: dict[str, Any] | None = None,
               open_now: set[tuple] | None = None) -> tuple[list[dict[str, Any]], int]:
    """Prédictions à écrire (arguments de Ledger.predict), et nombre de couples déjà au journal.

    existing : (entité, zone, événement, version) de toutes les prédictions du journal ; open_now :
    (entité, zone, événement) des prédictions ouvertes, quelle que soit leur version. Un couple déjà
    prédit par cette version, ou encore ouvert sous une autre, n'est pas écrit une deuxième fois.
    """
    p_cfg, r_cfg = cfg.get("prediction", {}), cfg.get("resolution", {})
    neg, grace = int(r_cfg.get("releves_negatifs", 2)), int(r_cfg.get("grace_jours", 14))
    open_now = open_now or set()
    h = int(p_cfg.get("horizon_jours", 90))
    horizon = today + timedelta(days=h)
    min_cases = int(p_cfg.get("recalage_min_cas", 30))
    out, already, seen = [], 0, set()
    for r in rows:
        for zone, st in r["statuts"].items():
            if st["statut"] not in ("absent", "intérêt"):
                continue
            entity = f"ios:{r['app']}"
            key = (entity, zone, EVENT, version)
            if key in seen:
                continue
            seen.add(key)
            if key in existing or key[:3] in open_now:
                already += 1
                continue
            cls = (links_.get(r["app"]) or {}).get("classe") or p_cfg.get("classe_par_defaut", "B")
            prior = priors.get(cls, zone)
            if prior is None:
                continue
            if r.get("age_days") is not None:
                elapsed, source = r["age_days"], "date de sortie (vitrine fiable)"
            else:
                first = min((d for z in table.ranks.get(r["app"], {}).values() for d in z), default=today)
                elapsed, source = (today - first).days, "premier classement vu par le radar (minimum)"
            p_law = prior.conditional(elapsed, h)
            k, n = freq.get(prior.group, [0, 0])
            if n >= min_cases:
                prob, prob_source = k / n, f"fréquence observée par le radar ({k} sur {n})"
            else:
                prob, prob_source = p_law, f"loi a priori, classe {cls} [H] (pas encore {min_cases} cas observés)"
            interval = {q: (round(v) if (v := prior.conditional_quantile(elapsed, x)) is not None else None)
                        for q, x in (("p10", 0.1), ("p50", 0.5), ("p90", 0.9))}
            name = r.get("name") or r["app"]
            floor = None
            late = ((cohort or {}).get("zones", {}).get(zone) or {}).get("arrivees_tardives", {})
            buckets = [int(a) for a in late if int(a) <= elapsed]
            if buckets:
                floor = {"anciennete_jours": max(buckets), **late[str(max(buckets))],
                         "note": "dates de sortie Apple : arrivées tardives sous-estimées, donc plancher"}
            out.append({
                "entity": entity, "zone": zone, "horizon": horizon, "probability": round(prob, 4),
                "model_version": version, "friction_class": cls,
                "question": f"{name} disponible sur l'App Store {PAYS.get(zone, zone)} avant le {date_fr(horizon)} ?",
                "event": {"type": EVENT, "app": r["app"], "zone": zone,
                          "rule": RULE.format(zone=zone, neg=neg, grace=grace),
                          "releves_negatifs": neg, "grace_jours": grace},
                "justification": f"{r['best_origin']} ; {st['statut']} en {PAYS.get(zone, zone)} "
                                 f"({st.get('releves_negatifs', 0)} relevés négatifs) ; couloir {r['couloir']}",
                "interval_days": interval,
                "inputs": {"probabilite_loi": round(p_law, 4), "source_probabilite": prob_source,
                           "frequence_observee": [k, n], "anciennete_jours": elapsed, "anciennete_source": source,
                           "statut": st, "rang_origine": r["best_origin"], "couloir": r["couloir"],
                           "force": {k2: r["force"].get(k2) for k2 in ("etat", "releves", "mouvement", "familles")},
                           "force_brute": r.get("_force_brute"), "classe": r["class"], "nom": name,
                           "plancher_cohorte": floor},
            })
    return out, already


def to_resolve(ledger: Ledger, avail: dict, today: date, cfg: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    """Décisions de résolution pour les prédictions ouvertes, selon la règle écrite dans chacune
    (regle_figee) : un changement de config/detection.toml ne s'applique qu'aux nouvelles prédictions."""
    out = []
    for pid, p in ledger.open_predictions().items():
        if (p.get("event") or {}).get("type") != EVENT:
            continue
        need, grace_days = regle_figee(p.get("event"))
        grace = timedelta(days=grace_days)
        created = datetime.fromisoformat(p["created"]).date()
        horizon = date.fromisoformat(p["horizon"])
        pts = [(d, v) for d, v in avail.get((p["entity"], p["zone"]), []) if created <= d <= min(horizon, today)]
        positive = next((d for d, v in pts if v), None)
        if positive is not None:
            out.append({"id": pid, "outcome": 1, "observed_delay_days": (positive - created).days,
                        "evidence": {"releve_positif": positive.isoformat(), "vitrine": p["zone"]}})
        elif today >= horizon:
            tail = pts[-need:]
            if len(tail) == need and all(v == 0 for _, v in tail) and tail[-1][0] >= horizon - grace:
                out.append({"id": pid, "outcome": 0, "observed_delay_days": None,
                            "evidence": {"releves_negatifs": [d.isoformat() for d, _ in tail], "vitrine": p["zone"]}})
            elif today >= horizon + grace:
                out.append({"id": pid, "outcome": None, "observed_delay_days": None,
                            "evidence": {"raison": "pas assez de relevés autour de l'échéance",
                                         "releves": [d.isoformat() for d, _ in pts[-3:]]}})
    return out


def city_transitions(store: RawStore, today: date, lead: str, follow: str, weeks: int = 13,
                     in_a_row: int = 2, min_releves: int = 12) -> dict[str, Any]:
    """Sujets installés dans la ville en avance et « à peine » ailleurs : combien y arrivent ensuite ?

    Un sujet compte une fois, au premier relevé où il est installé dans `lead` et à peine
    (ou absent) dans `follow`. Il « arrive » s'il atteint « en train d'arriver » dans `follow`
    `in_a_row` relevés de suite avant `weeks` semaines. Seuls les suivis complets comptent.
    Une case non mesurée (Google ne dit rien de la ville : niveau 0, champ « mesure » faux) n'est pas
    une absence : elle n'ouvre pas de suivi, et elle ne compte pas comme une arrivée.
    """
    from . import villes

    days = [d for d in store.days(villes.SOURCE) if d <= today]
    levels = {d: {(r["sujet"], r["ville_id"]): r["niveau"] if r.get("mesure", True) else None
                  for r in villes.table(store, d)} for d in days}
    followed = reached = 0
    seen: set[str] = set()
    for i, t in enumerate(days):
        if t + timedelta(weeks=weeks) > days[-1]:
            break
        tab = levels[t]
        for (subject, city), lvl in tab.items():
            behind = tab.get((subject, follow), 0)
            if city != lead or lvl is None or lvl < 3 or subject in seen or behind is None or behind > 1:
                continue
            seen.add(subject)
            run, ok = 0, False
            for u in days[i + 1:]:
                if u > t + timedelta(weeks=weeks):
                    break
                run = run + 1 if (levels[u].get((subject, follow)) or 0) >= 2 else 0
                if run >= in_a_row:
                    ok = True
                    break
            followed += 1
            reached += ok
    return {"releves": len(days), "releves_min": min_releves, "mesurable": len(days) >= min_releves,
            "suivis": followed, "arrives": reached, "semaines": weeks}


def fes_view(store: RawStore, today: date, cfg: dict[str, Any]) -> dict[str, Any]:
    """Casablanca vers Fès : liste actuelle, et fréquence observée seulement quand l'historique suffit."""
    from . import produits, villes

    f = cfg.get("fes", {})
    lead, follow = f.get("avance", "casablanca"), f.get("retard", "fes")
    try:
        subjects = [{"sujet": r["sujet"], "statut_fes": r["statut_retard"], "type_entite": "sujet_ville"}
                    for r in villes.lags(villes.table(store, today), lead, follow)]
    except Exception as exc:  # une source en panne ne bloque pas la détection
        subjects = [{"erreur": f"villes : {exc}"}]
    try:
        products = [{"produit": r["produit"], "casablanca": r["casablanca"], "fes": r["fes"],
                     "type_entite": "produit_ville"}
                    for r in produits.table(store, today)
                    # « pas encore à Fès » exige que Google réponde à Fès (comme « radar produits »).
                    if r["niveau_casablanca"] >= 2 and r["niveau_fes"] <= 1 and r.get("mesure_fes", True)]
    except Exception as exc:
        products = [{"erreur": f"produits : {exc}"}]
    measure = city_transitions(store, today, lead, follow, int(f.get("semaines", 13)),
                               int(f.get("semaines_de_suite", 2)), int(f.get("releves_min", 12)))
    return {"sujets": [s for s in subjects if "erreur" not in s], "produits": [p for p in products if "erreur" not in p],
            "erreurs": [x["erreur"] for x in subjects + products if "erreur" in x], "mesure": measure}


# ------------------------------------------------------------------ assemblage

def _names(table: series.RankTable) -> dict[str, str]:
    names = dict(table.names)
    try:
        from .watchlist import Watchlist
        for app, entry in Watchlist(paths.workspace() / "watchlist.json").data["apps"].get("ios", {}).items():
            if entry.get("name"):
                names.setdefault(app, entry["name"])
    except Exception:  # noqa: BLE001 : les noms ne sont qu'un confort d'affichage
        pass
    return names


def analyse(store: RawStore, today: date, cfg: dict[str, Any] | None = None, priors: Priors | None = None,
            ledger: Ledger | None = None) -> dict[str, Any]:
    """Tout le calcul, sans rien écrire."""
    cfg = cfg if cfg is not None else load_config()
    priors = priors or Priors()
    version = model_version(cfg, priors.raw)
    table = series.RankTable(store, until=today)
    chart_day = table.days[-1] if table.days else None
    avail = series.availability_table(store, until=today)
    names = _names(table)
    links_ = links(cfg)
    markers = cfg.get("marqueurs", {})
    ac_day = analysis.latest_day(store, "autocomplete", today)
    ac_records = list(store.read("autocomplete", ac_day)) if ac_day else []
    need = int(cfg.get("resolution", {}).get("releves_negatifs", 2))
    force_start = today - timedelta(days=int(cfg.get("force", {}).get("fenetre_jours", 10)) - 1)

    main, corridor = candidates(store, today, cfg, table)
    for r in main + corridor:
        link = links_.get(r["app"])
        term = (link or {}).get("terme")
        zones = sorted(set(r["missing_targets"]) | set(cfg.get("seuil", {}).get("cibles", ["FR", "MA"])))
        r["statuts"] = {z: country_status(r["app"], z, avail, table, chart_day,
                                          local_hits(ac_records, term, z, markers.get(z, [])) if term else [],
                                          bool(term), need) for z in zones}
        search = None
        if term:
            pts = search_points(store, term, since=force_start, until=today)
            search = series.fill(series.resample(pts, force_start, today)) if pts else None
        origin_zone = r["best_origin"].split(" ")[0]
        r["force"], r["_force_brute"] = strength(r["app"], origin_zone, table, today, cfg, search)
        r["terme"] = term

    maturity = series.maturity(table.days, today, strength_window=int(cfg.get("force", {}).get("fenetre_jours", 10)),
                               min_points=int(cfg.get("force", {}).get("releves_min", 6)))
    h = int(cfg.get("prediction", {}).get("horizon_jours", 90))
    grace = int(cfg.get("resolution", {}).get("grace_jours", 14))
    freq = observed_frequency(avail, priors, h, today, need, grace)
    freq_zone = observed_frequency(avail, priors, h, today, need, grace, by="vitrine")
    existing: set[tuple] = set()
    open_now: set[tuple] = set()
    board = None
    resolve: list[dict[str, Any]] = []
    if ledger is not None:
        preds = ledger.predictions()
        existing = {(p["entity"], p["zone"], (p.get("event") or {}).get("type"), p.get("model_version"))
                    for p in preds.values()}
        open_now = ledger.open_keys()
        board = scoreboard(ledger)
        resolve = to_resolve(ledger, avail, today)
    try:
        coh = apple_cohort(store, today)
    except Exception:  # noqa: BLE001 : un repère manquant ne bloque pas la détection
        coh = None
    write, already = to_predict(main + corridor, existing, today, cfg, priors, version, freq, links_, table, coh,
                                open_now)
    unchecked = analysis.ranked_without_availability(store, today, int(cfg.get("seuil", {}).get("rang_max_origine", 30)))
    out = {
        "date": today.isoformat(), "version_modele": version, "maturite": maturity,
        "candidats": [_public(r) for r in main], "couloir_france_maroc": [_public(r) for r in corridor],
        "sans_releve_disponibilite": len(unchecked), "sans_releve_exemples": [u["name"] for u in unchecked[:5]],
        "arrivees": arrivals(store, today, names),
        "fes": fes_view(store, today, cfg),
        "frequence_observee": freq, "frequence_par_vitrine": freq_zone,
        "repere": reference_line(freq_zone, coh, h, int(cfg.get("prediction", {}).get("recalage_min_cas", 30))),
        "journal": {"a_ecrire": write, "deja_au_journal": already, "a_resoudre": resolve,
                    "bilan": board, "ecrites": 0, "resolues": 0},
    }
    out["lignes"] = lines(out)
    return out


def _public(r: dict[str, Any]) -> dict[str, Any]:
    keep = ("app", "name", "publisher", "independent", "best_origin", "best_rank", "missing_targets", "age_days",
            "class", "flags", "adopte", "en_avance", "relais", "couloir", "type_entite", "jours_classee", "statuts",
            "force", "terme")
    return {k: r.get(k) for k in keep}


def _plural(n: int, word: str) -> str:
    return f"{n} {word}{'s' if n > 1 else ''}"


def short_name(name: str, width: int = 26) -> str:
    """« Whatnot: Shop, Sell, Connect » -> « Whatnot » : le nom avant le premier séparateur."""
    head = re.split(r"\s+[-–|]\s+|:\s", name or "", maxsplit=1)[0].strip()
    return (head or name or "")[:width]


def _short_date(d: str) -> str:
    return date_fr(d).rsplit(" ", 1)[0]


def lines(out: dict[str, Any]) -> list[str]:
    """Au plus dix phrases courtes, pour le téléphone."""
    m = out["maturite"]
    res: list[str] = []
    if not m["releves"]:
        res.append("Aucun relevé des classements : lancez la collecte.")
    else:
        text = (f"Historique court : {_plural(m['releves'], 'jour')} de classements, du {_short_date(m['premier'])} "
                f"au {_short_date(m['dernier'])}, et {_plural(m['jours_sans_releve'], 'jour')} sans relevé sur "
                f"{m.get('etendue_jours', m['fenetre_jours'])}.")
        if not m["force_testable"]:
            text += (f" Force du signal provisoire, sans note, jusqu'au {_short_date(m['force_testable_au_plus_tot'])}"
                     " au moins.")
        res.append(text)

    def names(rows: list[dict[str, Any]], n: int = 4) -> str:
        shown = ", ".join(f"{short_name(r['name'])} ({r['best_origin']})" for r in rows[:n])
        return shown + (f" et {_plural(len(rows) - n, 'autre')}" if len(rows) > n else "")

    cands = out["candidats"]
    if cands:
        many = "s" if len(cands) > 1 else ""
        res.append(f"{_plural(len(cands), 'app')} forte{many} à l'origine, absente{many} en France ou au Maroc : "
                   f"{names(cands)}.")
    else:
        res.append("Aucune app forte à l'origine et absente en France ou au Maroc.")
    if out["couloir_france_maroc"]:
        res.append(f"Classées en France, absentes au Maroc : {names(out['couloir_france_maroc'])}.")
    arr = out["arrivees"]
    if arr["cette_semaine"]:
        res.append("Arrivées confirmées cette semaine : "
                   + ", ".join(f"{short_name(a['nom'])} en {a['vitrine']}" for a in arr["cette_semaine"][:4]) + ".")
    else:
        res.append("Aucune arrivée confirmée cette semaine (il faut deux relevés négatifs, puis un positif).")
    if arr["a_verifier"]:
        by_app: dict[str, list[str]] = {}
        for a in arr["a_verifier"]:
            by_app.setdefault(a["nom"], []).append(a["vitrine"])
        shown = [f"{short_name(name)} ({', '.join(z)})" for name, z in list(by_app.items())[:3]]
        more = len(by_app) - len(shown)
        res.append("À vérifier, un seul relevé négatif avant : " + ", ".join(shown)
                   + (f" et {more} autre{'s' if more > 1 else ''}" if more > 0 else "") + ".")
    ref = out.get("repere")
    if ref:
        res.append(ref)
    j = out["journal"]
    board = j.get("bilan") or {}
    n_open = board.get("open", 0)
    if n_open:
        text = f"Journal : {_plural(n_open, 'prévision')} ouverte{'s' if n_open > 1 else ''}"
        if j.get("ecrites"):
            text += f", dont {j['ecrites']} nouvelle{'s' if j['ecrites'] > 1 else ''}"
        if j.get("resolues"):
            text += f" ; {j['resolues']} résolue{'s' if j['resolues'] > 1 else ''} aujourd'hui"
        if board.get("next_horizon"):
            text += f" ; premier bilan le {date_fr(board['next_horizon'])}"
        res.append(text + ".")
    elif j["a_ecrire"]:
        res.append(f"Journal : {_plural(len(j['a_ecrire']), 'prévision')} à écrire (essai : rien d'écrit).")
    fes = out["fes"]
    me = fes["mesure"]
    if me["mesurable"]:
        measure = (f"mesuré : {me['arrives']} sujet{'s' if me['arrives'] > 1 else ''} sur {me['suivis']} "
                   f"arrivé{'s' if me['arrives'] > 1 else ''} à Fès en {me['semaines']} semaines")
    else:
        measure = (f"passage pas encore mesurable : {_plural(me['releves'], 'relevé')} "
                   f"hebdomadaire{'s' if me['releves'] > 1 else ''} sur {me['releves_min']}")
    items = [s["sujet"] for s in fes["sujets"]] + [p["produit"] for p in fes["produits"]]
    if items:
        res.append("Installés à Casablanca, pas encore à Fès : " + ", ".join(items[:6])
                   + (f" et {_plural(len(items) - 6, 'autre')}" if len(items) > 6 else "") + f" ({measure}).")
    else:
        res.append(f"Casablanca vers Fès : rien de net au dernier relevé ({measure}).")
    n = out["sans_releve_disponibilite"]
    if n:
        many = "s" if n > 1 else ""
        res.append(f"{_plural(n, 'app')} classée{many} sans relevé de disponibilité : la liste de suivi est pleine.")
    return res[:MAX_LINES]


def reference_line(by_zone: dict[str, list[int]], cohort: dict[str, Any] | None, horizon: int,
                   min_cases: int) -> str | None:
    """Repère honnête sur les arrivées tardives : la mesure du radar si elle suffit, sinon le plancher Apple.

    by_zone : observed_frequency(..., by="vitrine"), un cas par app dans la vitrine française ou marocaine
    (pas le groupe de la loi a priori, qui mêlerait la Belgique à la France).
    """
    own = {zone: by_zone.get(zone, [0, 0]) for zone in ("FR", "MA")}
    if all(n >= min_cases for _, n in own.values()):
        return (f"Mesuré par le radar : en {horizon} jours, {own['FR'][0]} apps sur {own['FR'][1]} confirmées absentes "
                f"sont arrivées en France, {own['MA'][0]} sur {own['MA'][1]} au Maroc.")
    if not cohort:
        return None
    cells = {z: (cohort["zones"].get(z) or {}).get("arrivees_tardives", {}).get("90") for z in ("FR", "MA")}
    if not all(c and c["encore_absentes"] for c in cells.values()):
        return None
    return (f"Repère : parmi les apps encore absentes 3 mois après leur sortie aux États-Unis, au moins "
            f"{cells['FR']['arrivees']} sur {cells['FR']['encore_absentes']} arrivent en France dans les 3 mois "
            f"suivants, et {cells['MA']['arrivees']} sur {cells['MA']['encore_absentes']} au Maroc "
            "(dates d'Apple : sans doute en dessous du vrai).")


def pour_le_plan(store: RawStore, today: date, cfg: dict[str, Any] | None = None,
                 ledger_path: Path | None = None) -> dict[str, Any]:
    """Résumé pour le plan de la semaine. N'écrit rien.

    Renvoie un dictionnaire :
      lignes          au plus 10 phrases courtes en français, prêtes à afficher ;
      maturite        recul de l'historique (relevés, trous, date où la force devient testable) ;
      apps_absentes   apps fortes à l'origine absentes en France ou au Maroc, avec leur statut par pays
                      (6 au plus ; apps_absentes_total : leur nombre avant la coupe) ;
      couloir_france_maroc  apps classées en France, absentes au Maroc (6 au plus ; couloir_france_maroc_total) ;
      arrivees        arrivées confirmées cette semaine ; a_verifier : bascules après un seul relevé négatif ;
      casablanca_vers_fes   sujets et produits installés à Casablanca, pas encore à Fès, et la mesure ;
      journal         prévisions ouvertes et date du premier bilan (lecture seule du journal) ;
      version_modele  empreinte des réglages.
    Aucune probabilité ni note de force n'y figure : elles ne veulent encore rien dire.
    """
    path = ledger_path or paths.workspace() / "ledger" / "predictions.jsonl"
    led = Ledger(path) if Path(path).exists() else None
    out = analyse(store, today, cfg, ledger=led)
    board = out["journal"]["bilan"] or {}

    def short(r: dict[str, Any]) -> dict[str, Any]:
        return {"app": r["name"], "origine": r["best_origin"], "absente_en": r["missing_targets"],
                "statuts": {z: s["statut"] for z, s in r["statuts"].items()},
                "force": r["force"]["etat"], "mouvement": r["force"]["mouvement"]}

    return {
        "lignes": out["lignes"][:MAX_LINES], "maturite": out["maturite"],
        "apps_absentes": [short(r) for r in out["candidats"]][:6],
        "apps_absentes_total": len(out["candidats"]),
        "couloir_france_maroc": [short(r) for r in out["couloir_france_maroc"]][:6],
        "couloir_france_maroc_total": len(out["couloir_france_maroc"]),
        "arrivees": out["arrivees"]["cette_semaine"], "a_verifier": out["arrivees"]["a_verifier"],
        "casablanca_vers_fes": out["fes"],
        "journal": {"ouvertes": board.get("open", 0), "premier_bilan": board.get("next_horizon"),
                    "a_ecrire": len(out["journal"]["a_ecrire"])},
        "version_modele": out["version_modele"],
    }


def apps_a_garder(ledger: Ledger) -> list[str]:
    """Identifiants des apps sous prédiction ouverte : la liste de suivi doit les garder jusqu'à l'échéance."""
    return sorted({(p.get("event") or {}).get("app") for p in ledger.open_predictions().values()
                   if (p.get("event") or {}).get("type") == EVENT and (p.get("event") or {}).get("app")})


def run(store: RawStore, today: date, ledger: Ledger, out_dir: Path | None = None, dry_run: bool = False,
        cfg: dict[str, Any] | None = None, priors: Priors | None = None) -> dict[str, Any]:
    """Calcule, puis (sauf essai) résout les prédictions échues, écrit les nouvelles et le relevé du jour.

    Le verrou du journal est pris pour toute l'exécution : LedgerBusy s'il est déjà pris.
    """
    if dry_run:
        return analyse(store, today, cfg, priors, ledger if ledger.path.exists() else None)
    with ledger.lock(timeout=0):
        out = analyse(store, today, cfg, priors, ledger)
        j = out["journal"]
        for d in j["a_resoudre"]:
            ledger.resolve(d["id"], outcome=d["outcome"], evidence=d["evidence"],
                           observed_delay_days=d["observed_delay_days"])
            j["resolues"] += 1
        for p in j["a_ecrire"]:
            try:
                ledger.predict(**p)
                j["ecrites"] += 1
            except LedgerError as exc:
                j.setdefault("refusees", []).append(f"{p['entity']} {p['zone']} : {exc}")
        j["bilan"] = scoreboard(ledger)
        out["lignes"] = lines(out)
        if out_dir is not None:
            atomic_write(Path(out_dir) / f"{today.isoformat()}.json",
                         json.dumps(out, ensure_ascii=False, indent=1, default=str).encode("utf-8"))
    return out


def render(out: dict[str, Any], dry_run: bool = False) -> str:
    text = [f"Détection du {date_fr(out['date'])} (modèle {out['version_modele']})"]
    if dry_run:
        text.append("Essai : rien n'est écrit.")
    text += [f"- {line}" for line in out["lignes"]]
    rows = out["candidats"] + [r for r in out["couloir_france_maroc"]
                               if r["app"] not in {c["app"] for c in out["candidats"]}]
    if rows:
        text.append("")
        text.append("Détail par app :")
    for r in rows[:15]:
        labels = {"intérêt": "absent du store, cherché sur place"}
        st = " · ".join(f"{z} : {labels.get(s['statut'], s['statut'])}" + (f" n°{s['rang']}" if s.get("rang") else "")
                        + (f" ({s['releves_negatifs']} relevés négatifs)" if s.get("releves_negatifs") else "")
                        for z, s in r["statuts"].items())
        mv = r["force"].get("mouvement") or "un seul relevé"
        text.append(f"  {short_name(r['name'], 30)} — {r['best_origin']} — {st} — force {r['force']['etat']}, {mv}")
    if len(rows) > 15:
        text.append(f"  et {_plural(len(rows) - 15, 'autre')} (voir --json).")
    j = out["journal"]
    if j.get("refusees"):
        text.append(f"{len(j['refusees'])} prévision(s) refusée(s) par le journal : {j['refusees'][0]}")
    return "\n".join(text)


def cmd_detecter(args: argparse.Namespace) -> int:
    now = datetime.now(timezone.utc)
    store = RawStore(paths.data_dir())
    led = Ledger(paths.workspace() / "ledger" / "predictions.jsonl")
    try:
        out = run(store, now.date(), led, out_dir=paths.workspace() / "detection", dry_run=args.dry_run)
    except LedgerBusy:
        print("Le journal est déjà utilisé par une autre commande. Réessayez dans une minute.", file=sys.stderr)
        return 3
    if args.json:
        print(json.dumps(out, ensure_ascii=False, indent=1, default=str))
    else:
        print(render(out, args.dry_run))
    return 0


def register(sub) -> None:
    d = sub.add_parser("detecter", help="détecter : statuts par pays, arrivées, prévisions au journal")
    d.add_argument("--dry-run", action="store_true", help="calculer sans rien écrire (ni journal ni relevé)")
    d.add_argument("--json", action="store_true")
    d.set_defaults(func=cmd_detecter)
