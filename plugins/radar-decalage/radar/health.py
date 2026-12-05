"""Contrôle de santé par source : relevés manquants, en retard ou incomplets.

Un jour est « bon » pour une source si un de ses passages a réussi au moins 90 % de ses unités
(une unité = une vitrine, un pays, une requête), ou si le cumul du jour y arrive. Le taux de jours
bons se calcule sur les passages ATTENDUS selon la cadence de la source, pas seulement sur les
jours où elle a tourné : un relevé manquant compte comme un mauvais passage.
  - chaque jour (daily) : un passage par jour ; dû à l'heure du cron (05:17 UTC) ;
  - chaque lundi (weekly) : compté par semaine ISO (un relevé repris le mardi fait une bonne
    semaine) ; dû dès l'heure du cron du lundi (04:23 UTC) ;
  - toutes les 2 heures (hourly) : jugé passage par passage, pas sur le cumul du jour.
Les heures du cron sont celles de deploy/hostinger/radar-decalage.cron.

`today` est une date ou un instant (datetime, UTC). Une date passée vaut la fin de ce jour ; la
date du jour vaut l'heure qu'il est : un relevé de ce matin n'est dû qu'après l'heure du cron.

Champs de chaque ligne de report() (les autres modules les lisent avec .get()) :
  source, libelle, cadence (hourly|daily|weekly),
  dernier_ok        date ISO du dernier relevé complet (jour bon), ou None ;
  jours_sans_releve jours écoulés depuis ce relevé complet ;
  en_retard         quotidien : plus de 2 jours sans relevé complet ; hebdomadaire : aucun relevé
                    complet depuis le lundi de la semaine, une fois l'heure du cron passée ;
                    toutes les 2 heures : aucun passage complet depuis plus de 6 heures ;
  days_observed, days_expected, days_missing, days_good, day_rate, unit_rate (par semaine pour une
                    source hebdomadaire) ;
  dernier_releve, dernier_releve_bon, dernier_releve_unites : dernier jour où la source a tourné
                    (toutes les 2 heures : dernier passage) ;
  releve_du_jour_manquant  source quotidienne pas encore relevée aujourd'hui, l'heure du cron passée ;
  heures_sans_releve, passages_hier : sources toutes les 2 heures seulement (sinon None) ;
  non_envoyees      requêtes laissées de côté par un plafond au dernier passage ;
  non_envoyees_sujets  les sujets ou termes laissés de côté (nommés dans l'alerte) ;
  annulee           le dernier passage a été annulé (une autre collecte tournait) ;
  verdict           en retard, pilote en cours, maintenue, à revoir ou à la demande ;
  last_error        dernière erreur de la fenêtre.
Un passage 0/0 sans erreur (rien n'était dû) est neutre ; un passage annulé ne compte aucune unité ;
une source lancée à la demande (A_LA_DEMANDE : les fiches produits) n'est jamais en retard.
alertes(rows, today) en tire des phrases courtes en français, pour le téléphone.
"""

from __future__ import annotations

import os
from collections import defaultdict
from datetime import date, datetime, time, timedelta, timezone
from typing import Any, Iterable

PERIOD_DAYS = {"hourly": 1, "daily": 1, "weekly": 7}
LATE_AFTER_DAYS = {"hourly": 1, "daily": 2, "weekly": 8}   # « daily » seul sert encore (voir en_retard)
# Heures du cron, UTC (deploy/hostinger/radar-decalage.cron) : à partir de là, le relevé du jour est dû.
DUE_TIME = {"daily": time(5, 17), "weekly": time(4, 23)}
HOURLY_LATE_H = 6          # toutes les 2 heures : en retard sans passage complet depuis 6 heures
HOURLY_PER_DAY = 12        # passages prévus par jour
HOURLY_MIN_PER_DAY = 6     # en dessous, la tâche des 2 heures ne tourne peut-être plus
CADENCE_FR = {"hourly": "toutes les 2 heures", "daily": "chaque jour", "weekly": "chaque lundi", "demande": "à la demande"}
MONTHS = ("janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre",
          "novembre", "décembre")
LIBELLES = {
    "apple_charts": "Classements App Store",
    "apple_lookup": "Disponibilité des apps",
    "gtrends_daily": "Tendances Google du jour",
    "autocomplete": "Recherches Google par pays",
    "google_play": "Classements Google Play",
    "wikimedia_country": "Pages Wikipédia par pays",
    "autocomplete_villes": "Relevé ville par ville",
    "autocomplete_produits": "Produits recherchés au Maroc",
    "autocomplete_assortiment": "Assortiment du magasin",
    "veille_verrous": "Veille des règles des plateformes",
    "rss_medias": "Presse métier",
    "autocomplete_fiche": "Fiches produits (à la demande)",
    "youtube_tendances": "Vidéos YouTube sur vos termes",
    "gtrends_dataforseo": "Google Trends (DataForSEO)",
    "instagram_hashtags": "Hashtags Instagram",
    "pinterest_tendances": "Tendances Pinterest France",
    "meta_publicites": "Publicités Meta en France",
    "jumia_ventes": "Vos ventes Jumia",
}
# Sources lancées à la demande (« radar fiche ») : pas de passage attendu, donc jamais « en retard ».
A_LA_DEMANDE = frozenset({"autocomplete_fiche"})


# Où le radar tourne (variable RADAR_DEPLOIEMENT, posée par l'agent de la Claude Console) : les consignes
# disent quoi relancer, et où. Le plan de la semaine et l'envoi lisent la même variable.
RELANCE_CONSOLE = "relancez l'agent Radar Décalage depuis la Claude Console"


def deploiement() -> str:
    """« console » quand l'agent de la Claude Console fait tourner le radar (RADAR_DEPLOIEMENT=console),
    sinon « serveur » (le cron, ou une session qui donne les commandes du serveur)."""
    return "console" if os.environ.get("RADAR_DEPLOIEMENT", "").strip().lower() == "console" else "serveur"


def libelle(source: str) -> str:
    return LIBELLES.get(source, source)


def source_settings(sources_cfg: dict[str, Any] | None = None) -> tuple[dict[str, str], set[str]]:
    """({source active: cadence}, {sources coupées}) d'après le registre et sources.toml."""
    from . import settings
    from .collectors import REGISTRY

    cfg = settings.load("sources").get("source", {}) if sources_cfg is None else sources_cfg
    active: dict[str, str] = {}
    off: set[str] = set()
    for cls in REGISTRY:
        c = cfg.get(cls.name, {})
        if c.get("enabled", True):
            active[cls.name] = c.get("cadence", cls.cadence)
        else:
            off.add(cls.name)
    return active, off


def neutre(entry: dict[str, Any]) -> bool:
    """Passage 0/0 sans erreur : rien n'était dû (un flux de presse relevé il y a moins de 20 heures).
    Il ne compte ni comme un bon jour ni comme un échec, et ne crée pas de « jour manquant »."""
    return (not int(entry.get("units_total", 0) or 0) and not entry.get("errors") and not entry.get("annulee"))


def units(entry: dict[str, Any]) -> tuple[int, int]:
    """(réussies, tentées) d'un passage ; un passage annulé n'a rien tenté (anciennes lignes 0/1 comprises)."""
    if entry.get("annulee"):
        return 0, 0
    return int(entry.get("units_ok", 0) or 0), int(entry.get("units_total", 0) or 0)


def complete(entry: dict[str, Any], threshold: float = 0.9) -> bool:
    """Passage qui a réussi au moins `threshold` de ses unités."""
    ok, total = units(entry)
    return total > 0 and ok / total >= threshold


def instant(today: date | datetime) -> datetime:
    """L'instant jugé : un datetime tel quel (UTC) ; la date du jour, l'heure qu'il est ; une autre date, sa fin."""
    if isinstance(today, datetime):
        return today if today.tzinfo else today.replace(tzinfo=timezone.utc)
    real = datetime.now(timezone.utc)
    if today == real.date():
        return real
    return datetime.combine(today, time(23, 59, 59), tzinfo=timezone.utc)


def stamp(entry: dict[str, Any]) -> datetime:
    """Horodatage d'une ligne du journal (UTC) ; une heure illisible vaut minuit de son jour."""
    ts = str(entry.get("ts", ""))
    try:
        dt = datetime.fromisoformat(ts.replace("Z", "+00:00"))
    except ValueError:
        try:
            dt = datetime.combine(date.fromisoformat(ts[:10]), time(0))
        except ValueError:
            return datetime.min.replace(tzinfo=timezone.utc)
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def monday(d: date) -> date:
    return d - timedelta(days=d.weekday())


def daily_success(entries: Iterable[dict[str, Any]], threshold: float = 0.9) -> dict[str, dict[str, dict[str, Any]]]:
    """{source: {jour: {"total": n, "ok": m, "runs": r, "complete": bool}}}. Les passages neutres (0/0) sont
    ignorés ; un passage annulé compte comme un passage sans unité. « complete » : un passage du jour a réussi."""
    out: dict[str, dict[str, dict[str, Any]]] = defaultdict(
        lambda: defaultdict(lambda: {"total": 0, "ok": 0, "runs": 0, "complete": False}))
    for e in entries:
        if neutre(e):
            continue
        cell = out[e["source"]][e["ts"][:10]]
        ok, total = units(e)
        cell["total"] += total
        cell["ok"] += ok
        cell["runs"] += 1
        cell["complete"] = cell["complete"] or complete(e, threshold)
    return out


def _missing(run_days: list[date], today: date, start: date, period: int, origin: date | None) -> int:
    """Passages attendus sans aucun relevé, comptés dans la fenêtre [start, aujourd'hui[.

    Entre deux relevés espacés de N périodes, N - 1 passages manquent ; après le dernier, chaque
    période écoulée avant aujourd'hui en compte un. Une source jamais relevée était attendue
    depuis le premier relevé du radar (`origin`), le jour même pour une source quotidienne.
    """
    def count(slot: date, step: timedelta, until: date) -> int:
        n = 0
        while slot < until:
            if slot >= start:
                n += 1
            slot += step
        return n

    step = timedelta(days=period)
    if not run_days:
        return count(origin - timedelta(days=1) + step, step, today) if origin else 0
    missing = 0
    for a, b in zip(run_days, run_days[1:]):
        gaps = round((b - a).days / period) - 1
        for k in range(1, gaps + 1):
            if a + k * step >= start:
                missing += 1
    return missing + count(run_days[-1] + step, step, today)


def _weeks(cells: dict[str, dict[str, Any]], good, run_days: list[date], now: datetime, start: date,
           origin: date) -> tuple[int, int, int]:
    """(semaines observées, bonnes, manquantes) d'une source hebdomadaire, dans la fenêtre.

    Une semaine (ISO, du lundi au dimanche) est bonne si un de ses jours est bon : un relevé raté le
    lundi et repris le mardi fait une bonne semaine. Une semaine est dans la fenêtre si son lundi y
    est, ou si un de ses passages y est. Elle manque si son lundi est dans la fenêtre, l'heure du cron
    passée, sans aucun passage, après la première semaine de la source (ou depuis le premier relevé
    du radar pour une source jamais relevée)."""
    days_by_week: dict[date, list[str]] = defaultdict(list)
    for d in cells:
        days_by_week[monday(date.fromisoformat(d))].append(d)
    start_iso = start.isoformat()
    seen = {m for m, ds in days_by_week.items() if m >= start or any(d >= start_iso for d in ds)}
    good_weeks = sum(1 for m in seen if any(good(cells[d]) for d in days_by_week[m]))
    ran = {monday(d) for d in run_days}
    first = monday(run_days[0]) if run_days else None
    missing = 0
    m = monday(start)
    while m <= now.date():
        due = datetime.combine(m, DUE_TIME["weekly"], tzinfo=timezone.utc)
        expected = (m > first) if first is not None else (m >= origin)
        if m >= start and due <= now and expected and m not in ran:
            missing += 1
        m += timedelta(days=7)
    return len(seen), good_weeks, missing


def report(entries: list[dict[str, Any]], today: date | datetime, days: int = 14, day_threshold: float = 0.9,
           keep_threshold: float = 0.9, cadences: dict[str, str] | None = None,
           inactive: Iterable[str] | None = None) -> list[dict[str, Any]]:
    """Une ligne par source.

    `today` : une date (la date du jour vaut l'heure qu'il est) ou un instant UTC. `cadences` :
    {source active: cadence}. Sans ce paramètre, la cadence et l'état (actif ou coupé) sont lus dans
    sources.toml. Les sources coupées ne sont pas listées ; une source active qui n'a jamais tourné
    l'est dès que le radar a un premier relevé.
    """
    if cadences is None:
        cadences, off = source_settings()
    else:
        off = set(inactive or ())
    now = instant(today)
    today = now.date()
    start = today - timedelta(days=days - 1)
    start_iso = start.isoformat()
    per = daily_success(entries, day_threshold)
    neutral_days: dict[str, set[str]] = defaultdict(set)
    passages: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for e in sorted(entries, key=lambda x: x["ts"]):
        passages[e["source"]].append(e)
        if neutre(e):
            neutral_days[e["source"]].add(e["ts"][:10])
    all_days = sorted({e["ts"][:10] for e in entries})
    origin = date.fromisoformat(all_days[0]) if all_days else None
    if origin is None:
        return []
    last_error: dict[str, str] = {}
    last_entry: dict[str, dict[str, Any]] = {}
    for e in sorted(entries, key=lambda x: x["ts"]):
        if e["ts"][:10] >= start_iso and e.get("errors"):
            last_error[e["source"]] = e["errors"][-1]
        last_entry[e["source"]] = e
    in_window = {s for s, cells in per.items() if any(d >= start_iso for d in cells)}
    in_window |= {s for s, ds in neutral_days.items() if any(d >= start_iso for d in ds)}
    sources = sorted((set(cadences) | in_window) - set(off))
    yesterday = (today - timedelta(days=1)).isoformat()
    rows = []
    for source in sources:
        cadence = "demande" if source in A_LA_DEMANDE else cadences.get(source, "daily")
        period = PERIOD_DAYS.get(cadence, 1)
        cells = per.get(source, {})
        mine = passages.get(source, [])

        def good(cell: dict[str, Any]) -> bool:
            return cell["complete"] or (cell["total"] > 0 and cell["ok"] / cell["total"] >= day_threshold)

        # Un jour de passages neutres compte comme un passage (pas de « jour manquant »), pas comme un relevé.
        run_days = [date.fromisoformat(d) for d in sorted(set(cells) | neutral_days.get(source, set()))]
        window = {d: c for d, c in cells.items() if d >= start_iso}
        on_demand = source in A_LA_DEMANDE
        if cadence == "weekly":
            observed, n_good, missing = _weeks(cells, good, run_days, now, start, origin)
        else:
            observed = len(window)
            n_good = sum(1 for c in window.values() if good(c))
            missing = 0 if on_demand else _missing(run_days, today, start, period, origin)
        expected = observed + missing
        units_total = sum(c["total"] for c in window.values())
        units_ok = sum(c["ok"] for c in window.values())
        ok_days = [d for d in sorted(cells) if good(cells[d])]
        dernier_ok = ok_days[-1] if ok_days else None
        first_day = run_days[0] if run_days else origin
        if dernier_ok:
            idle = (today - date.fromisoformat(dernier_ok)).days
        else:
            idle = (today - first_day).days + 1
        hours_idle = passages_hier = None
        if on_demand:
            late = False
        elif cadence == "weekly":
            # Dû dès l'heure du cron du lundi : aucun relevé complet depuis le lundi de la semaine = en retard.
            last_due = monday(today)
            if now < datetime.combine(last_due, DUE_TIME["weekly"], tzinfo=timezone.utc):
                last_due -= timedelta(days=7)
            late = last_due >= first_day and (dernier_ok is None or dernier_ok < last_due.isoformat())
        elif cadence == "hourly":
            alive = [stamp(e) for e in mine if neutre(e) or complete(e, day_threshold)]
            since = max(alive) if alive else datetime.combine(first_day, time(0), tzinfo=timezone.utc)
            hours_idle = max(0, int((now - since).total_seconds() // 3600))
            late = (now - since) > timedelta(hours=HOURLY_LATE_H)
            passages_hier = sum(1 for e in mine if e["ts"][:10] == yesterday and not e.get("annulee"))
        else:
            late = idle > LATE_AFTER_DAYS.get(cadence, 2)
        rate = n_good / expected if expected else 0.0
        if on_demand:
            verdict = "à la demande"
        elif late:
            verdict = "en retard"
        elif first_day > start:
            verdict = "pilote en cours"
        else:
            verdict = "maintenue" if rate >= keep_threshold else "à revoir"
        last_day = max(cells) if cells else None   # dernier vrai relevé (un passage neutre n'en est pas un)
        real = [e for e in mine if not neutre(e)]
        last_run = real[-1] if real else {}
        if cadence == "hourly" and last_run:   # toutes les 2 heures : le dernier passage, pas le cumul du jour
            bon = complete(last_run, day_threshold)
            ok_u, tot_u = units(last_run)
            unites = f"{ok_u}/{tot_u}"
        else:
            bon = bool(last_day and good(cells[last_day]))
            unites = f"{cells[last_day]['ok']}/{cells[last_day]['total']}" if last_day else ""
        last_passage = run_days[-1].isoformat() if run_days else None
        due_today = (cadence == "daily" and not on_demand and not late
                     and now >= datetime.combine(today, DUE_TIME["daily"], tzinfo=timezone.utc)
                     and (last_passage or "") < today.isoformat())
        last = last_entry.get(source, {})
        rows.append({
            "source": source,
            "libelle": libelle(source),
            "cadence": cadence,
            "dernier_ok": dernier_ok,
            "jours_sans_releve": idle,
            "en_retard": late,
            "days_observed": observed,
            "days_expected": expected,
            "days_missing": missing,
            "days_good": n_good,
            "day_rate": round(rate, 3),
            "unit_rate": round(units_ok / units_total, 3) if units_total else 0.0,
            "dernier_releve": last_day,
            "dernier_releve_bon": bon,
            "dernier_releve_unites": unites,
            "dernier_passage_complet": max((stamp(e) for e in mine if complete(e, day_threshold)),
                                           default=None),
            "releve_du_jour_manquant": due_today,
            "heures_sans_releve": hours_idle,
            "passages_hier": passages_hier,
            "non_envoyees": int((last.get("non_envoyees") or {}).get("nombre", 0)),
            "non_envoyees_sujets": list((last.get("non_envoyees") or {}).get("sujets") or []),
            "annulee": bool(last_run.get("annulee")),
            "verdict": verdict,
            "last_error": last_error.get(source, ""),
        })
        if rows[-1]["dernier_passage_complet"] is not None:
            rows[-1]["dernier_passage_complet"] = rows[-1]["dernier_passage_complet"].strftime("%Y-%m-%dT%H:%M:%SZ")
    return rows


def date_fr(iso: str | None, today: date | None = None) -> str:
    """« le 3 décembre », « hier », « aujourd'hui »."""
    if not iso:
        return ""
    d = date.fromisoformat(iso[:10])
    if today is not None and d == today:
        return "aujourd'hui"
    if today is not None and d == today - timedelta(days=1):
        return "hier"
    return f"le {d.day}{'er' if d.day == 1 else ''} {MONTHS[d.month - 1]}"


def sujets_coupes(sujets: list[str], n: int = 6) -> str:
    """« squishy, slime, stickers (+8) » : les sujets laissés de côté par un plafond, en peu de place."""
    more = f" (+{len(sujets) - n})" if len(sujets) > n else ""
    return ", ".join(sujets[:n]) + more


def alertes(rows: list[dict[str, Any]], today: date) -> list[str]:
    """Phrases courtes en français : seulement ce qui demande une action aujourd'hui.

    Relevé en retard, dernier relevé incomplet ou annulé, relevé du jour pas encore fait après
    l'heure du cron, tâche des 2 heures qui ne tourne plus, requêtes laissées de côté par un
    plafond. Un incident ancien, déjà suivi d'un bon relevé, n'est pas répété.
    """
    out: list[str] = []
    for r in rows:
        name = r.get("libelle") or r.get("source", "?")
        hourly = r.get("cadence") == "hourly"
        if r.get("en_retard"):
            if hourly and r.get("heures_sans_releve") is not None and r.get("dernier_passage_complet"):
                at = r["dernier_passage_complet"]
                out.append(f"{name} : aucun passage complet depuis {r['heures_sans_releve']} heures "
                           f"(dernier {date_fr(at, today)} à {at[11:16]}).")
            elif r.get("dernier_ok"):
                out.append(f"{name} : aucun relevé complet depuis {r.get('jours_sans_releve', '?')} jours "
                           f"(dernier {date_fr(r['dernier_ok'], today)}).")
            else:
                out.append(f"{name} : aucun relevé complet pour l'instant.")
        elif r.get("dernier_releve") and not r.get("dernier_releve_bon", True):
            when = date_fr(r["dernier_releve"], today)
            if r.get("annulee"):
                out.append(f"{name} : collecte annulée {when}, une autre collecte tournait encore.")
            else:
                out.append(f"{name} : relevé incomplet {when} ({r.get('dernier_releve_unites', '')} réussis).")
        elif r.get("releve_du_jour_manquant"):
            last = f"dernier relevé complet {date_fr(r['dernier_ok'], today)}" if r.get("dernier_ok") else \
                "aucun relevé complet pour l'instant"
            out.append(f"{name} : pas de relevé aujourd'hui ({last}).")
        elif hourly and r.get("passages_hier") is not None and r["passages_hier"] < HOURLY_MIN_PER_DAY \
                and r.get("verdict") != "pilote en cours":
            n = r["passages_hier"]
            out.append(f"{name} : {n} passage{'s' if n > 1 else ''} hier au lieu de {HOURLY_PER_DAY} : "
                       "la tâche des 2 heures ne tourne peut-être plus.")
        if r.get("non_envoyees"):
            out.append(f"{name} : {r['non_envoyees']} requêtes non envoyées au dernier relevé (plafond atteint)"
                       + (f" : {sujets_coupes(r['non_envoyees_sujets'])}." if r.get("non_envoyees_sujets") else "."))
    return out


def pour_le_plan(entries: list[dict[str, Any]], today: date | datetime, cadences: dict[str, str] | None = None,
                 en_cours: bool | None = None) -> dict[str, Any]:
    """État de la collecte pour le plan de la semaine.

    {"a_jour": bool, "alertes": [phrases], "en_retard": [libellés]}. `entries` vient de
    RunLog(paths.data_dir()).entries() ; `cadences` comme pour report(). `en_cours` : une collecte
    tient-elle le verrou en ce moment ? Par défaut, lu sur data/.lock : si oui, le plan le dit.
    """
    if en_cours is None:
        from . import paths
        from .storage import collecte_en_cours
        en_cours = collecte_en_cours(paths.data_dir())
    rows = report(entries, today, cadences=cadences)
    day = instant(today).date()
    lines = alertes(rows, day)
    if not rows:            # aucune collecte enregistrée : rien n'est à jour
        relance = RELANCE_CONSOLE if deploiement() == "console" else "lancez « radar-run collect » sur le serveur"
        lines = [f"Aucune collecte enregistrée pour l'instant : {relance}."]
    if en_cours:
        lines.insert(0, "Une collecte tournait encore pendant le calcul : les relevés de ce matin peuvent manquer.")
    return {"a_jour": bool(rows) and not lines, "alertes": lines,
            "en_retard": [r["libelle"] for r in rows if r["en_retard"]]}
