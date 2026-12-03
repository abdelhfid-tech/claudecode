"""Relevé « assortiment » : ce qu'un commerce de Fès doit mettre en avant, tester, vendre en ligne ou réduire.

Pour chaque concept d'une famille (« pyjama enfant », « theiere »…), l'autocomplétion Google est
interrogée à Fès, à Casablanca et au Maroc, en français et en arabe quand une variante existe :
  - Demandé à Fès : des précisions locales (prix, magasin, quartier) ; à mettre en avant en rayon ;
  - En avance à Casablanca : installé là-bas, pas encore à Fès ; à tester, et à annoncer en ligne ;
  - Demandé au Maroc, peu localisé : on le cherche partout sans lieu ; à vendre en ligne et livrer ;
  - Peu cherché sur Google : profondeur minimale, sauf achat d'impulsion (la caisse juge).
Les précisions disent aussi comment on cherche : prix, magasin, livraison, gros, personnalisé, cadeau.

Le même relevé interroge l'écosystème local (riads, cliniques, coopératives, livraison…) : clients
professionnels, fournisseurs et relais digitaux, avec les noms que Google associe à Fès.

Chaque lundi, le plan de la semaine (`weekly_plan`) en tire ce qu'il faut pousser en magasin, annoncer
en ligne et proposer aux professionnels, avec les saisons dont la date de commande approche et les
produits à risque (contrefaçon, cosmétiques, alimentaire, jouets). Il part au flux n8n qui prépare
les brouillons de la semaine, validés sur Telegram avant toute publication.

Ce relevé ne mesure ni les volumes ni les ventes : une recherche fréquente n'est pas une vente, et
une grande part du commerce de Fès passe par Instagram, WhatsApp et le bouche-à-oreille.
"""

from __future__ import annotations

import re
from datetime import date, timedelta
from typing import Any

from . import settings
from .produits import level, norm_u
from .storage import RawStore

SOURCE = "autocomplete_assortiment"
LEVEL_NAMES = {3: "installé", 2: "en train d'arriver", 1: "à peine", 0: "absent"}
VERDICTS = ["Demandé à Fès", "En avance à Casablanca", "Demandé au Maroc, peu localisé", "Cherché, sans précision",
            "Peu cherché sur Google"]


def load_config() -> dict[str, Any]:
    return settings.load("assortiment")


def concept_id(concept: dict[str, Any]) -> str:
    return re.sub(r"\s+", "-", norm_u(concept["fr"]))


def city_patterns(cfg: dict[str, Any]) -> dict[str, re.Pattern[str]]:
    """Motif de reconnaissance de chaque lieu (villes du relevé ville par ville, plus le Maroc)."""
    cities = {c["id"]: c for c in settings.load("sources").get("source", {}).get("autocomplete_villes", {})
              .get("cities", [])}
    out = {}
    for cid in (cfg.get("city", "fes"), cfg.get("leader", "casablanca")):
        latin = cities.get(cid, {}).get("match", rf"\b{re.escape(cid)}\b")
        arabic = cfg.get("city_ar_match", {}).get(cid)
        out[cid] = re.compile(f"{latin}|{arabic}" if arabic else latin)
    out["maroc"] = re.compile(cfg.get("national", {}).get("match", r"\bmaroc\b"))
    return out


def plan(cfg: dict[str, Any]) -> list[dict[str, Any]]:
    """Requêtes du relevé : concept × lieu (français), concept × Fès et Maroc (arabe), puis écosystème × Fès."""
    cities = {c["id"]: c for c in settings.load("sources").get("source", {}).get("autocomplete_villes", {})
              .get("cities", [])}
    city, leader = cfg.get("city", "fes"), cfg.get("leader", "casablanca")
    nat = cfg.get("national", {})
    places_fr = [(city, cities.get(city, {}).get("query", city)), (leader, cities.get(leader, {}).get("query", leader)),
                 ("maroc", nat.get("fr", "maroc"))]
    places_ar = [(city, cfg.get("city_ar", {}).get(city)), ("maroc", nat.get("ar"))]
    out = []
    for fam in cfg.get("famille", []):
        for c in fam.get("concepts", []):
            cid = concept_id(c)
            for place, word in places_fr:
                out.append({"kind": "concept", "famille": fam["id"], "concept": cid, "terme": c["fr"], "lang": "fr",
                            "place": place, "hl": "fr", "query": f"{c['fr']} {word}"})
            if c.get("ar"):
                for place, word in places_ar:
                    if word:
                        out.append({"kind": "concept", "famille": fam["id"], "concept": cid, "terme": c["ar"],
                                    "lang": "ar", "place": place, "hl": "ar", "query": f"{c['ar']} {word}"})
    city_word = cities.get(city, {}).get("query", city)
    for eco in cfg.get("ecosysteme", []):
        for t in eco.get("termes", []):
            term = t if isinstance(t, str) else t["terme"]
            out.append({"kind": "ecosysteme", "role": eco["role"], "terme": term, "lang": "fr", "place": city, "hl": "fr",
                        "query": f"{term} {city_word}"})
    return out


def concept_index(cfg: dict[str, Any]) -> dict[str, tuple[dict[str, Any], dict[str, Any]]]:
    """Identifiant de concept → (famille, concept), pour retrouver rôle, saisons et risques."""
    return {concept_id(c): (fam, c) for fam in cfg.get("famille", []) for c in fam.get("concepts", [])}


def risks(text: str, cfg: dict[str, Any]) -> list[str]:
    """Risques à vérifier avant de vendre (contrefaçon, cosmétique, alimentaire, jouet) : affichés, pas éliminatoires."""
    t = norm_u(text)
    return [r["label"] for r in cfg.get("risques", []) if re.search(r["pattern"], t)]


def intents(suggestions: list[str], cfg: dict[str, Any]) -> list[str]:
    found = []
    for name, pat in cfg.get("intents", {}).items():
        if any(re.search(pat, norm_u(s)) for s in suggestions):
            found.append(name)
    return found


def verdict(fes: int, casa: int, nat: int) -> str:
    if fes >= 2:
        return VERDICTS[0]
    if casa >= 2:
        return VERDICTS[1]
    if nat >= 2:
        return VERDICTS[2]
    if max(fes, casa, nat) == 1:
        return VERDICTS[3]
    return VERDICTS[4]


def latest_day(store: RawStore, day: date | None = None) -> date | None:
    days = [d for d in store.days(SOURCE) if day is None or d <= day]
    return days[-1] if days else None


def _records(store: RawStore, day: date | None) -> tuple[date | None, dict[tuple, dict[str, Any]]]:
    d = latest_day(store, day)
    if not d:
        return None, {}
    seen = {}
    for r in store.read(SOURCE, d):   # plusieurs passages le même jour : le dernier l'emporte
        m = r.get("meta", {})
        seen[(m.get("kind"), m.get("query"))] = {**m, "suggestions": r.get("value") or []}
    return d, seen


def table(store: RawStore, day: date | None = None, cfg: dict[str, Any] | None = None,
          today: date | None = None) -> list[dict[str, Any]]:
    """Une ligne par concept : niveaux à Fès, à Casablanca et au Maroc, intentions, verdict."""
    cfg = cfg if cfg is not None else load_config()
    d, seen = _records(store, day)
    if not d:
        return []
    pats = city_patterns(cfg)
    city, leader = cfg.get("city", "fes"), cfg.get("leader", "casablanca")
    fams = {f["id"]: f for f in cfg.get("famille", [])}
    index = concept_index(cfg)
    live = {s["id"] for s in seasons_status(cfg, today or d) if s["statut"] in ("commander", "trop tard pour commander", "en cours")}
    rows: dict[str, dict[str, Any]] = {}
    for m in (v for k, v in seen.items() if k[0] == "concept"):
        fam = fams.get(m["famille"], {})
        row = rows.setdefault(m["concept"], {
            "famille": m["famille"], "famille_label": fam.get("label", m["famille"]),
            "impulsion": bool(fam.get("impulsion")), "concept": m["concept"], "terme": "", "terme_ar": "",
            "niveaux": {city: 0, leader: 0, "maroc": 0}, "precisions": {city: [], leader: [], "maroc": []},
            "intentions": set(), "releve": d.isoformat()})
        row["terme" if m["lang"] == "fr" else "terme_ar"] = m["terme"]
        place = m["place"]
        lvl, prec = level(m["terme"], m["query"], m["suggestions"], pats[place])
        if lvl >= row["niveaux"][place]:
            row["niveaux"][place] = lvl
        row["precisions"][place] = (row["precisions"][place] + prec)[:6]
        tokens = norm_u(m["terme"]).split()
        related = [s for s in m["suggestions"] if all(re.search(rf"\b{re.escape(t)}", norm_u(s)) for t in tokens)]
        row["intentions"].update(intents(related, cfg))
    out = []
    for row in rows.values():
        n = row.pop("niveaux")
        p = row.pop("precisions")
        fes, casa, nat = n[city], n[leader], n["maroc"]
        fam, concept = index.get(row["concept"], ({}, {}))
        row["role"] = fam.get("role", "magasin")
        row["saisons"] = list(concept.get("saisons", fam.get("saisons", [])))
        row["risques"] = risks(f"{row['terme']} {row['terme_ar']}", cfg)
        out.append({**row, "intentions": sorted(row["intentions"]),
                    "fes": LEVEL_NAMES[fes], "niveau_fes": fes, "casablanca": LEVEL_NAMES[casa], "niveau_casablanca": casa,
                    "maroc": LEVEL_NAMES[nat], "niveau_maroc": nat,
                    "precisions_fes": " ; ".join(p[city][:4]), "precisions_casablanca": " ; ".join(p[leader][:3]),
                    "precisions_maroc": " ; ".join(p["maroc"][:3]),
                    "verdict": verdict(fes, casa, nat)})
        from .scores import concept_scores
        out[-1].update(concept_scores(out[-1], fam, live))
    order = {f: i for i, f in enumerate(fams)}
    return sorted(out, key=lambda r: (order.get(r["famille"], 99), VERDICTS.index(r["verdict"]),
                                      -(r["niveau_fes"] + r["niveau_maroc"]), r["concept"]))


def families(rows: list[dict[str, Any]], cfg: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    """Synthèse par famille : combien de concepts dans chaque verdict, et la direction qui en découle."""
    cfg = cfg if cfg is not None else load_config()
    out = []
    for fam in cfg.get("famille", []):
        mine = [r for r in rows if r["famille"] == fam["id"]]
        if not mine:
            continue
        counts = {v: sum(r["verdict"] == v for r in mine) for v in VERDICTS}
        fes = counts[VERDICTS[0]]
        elsewhere = counts[VERDICTS[1]] + counts[VERDICTS[2]]
        weak = counts[VERDICTS[3]] + counts[VERDICTS[4]]
        online = counts[VERDICTS[2]] + sum("en_ligne" in r["intentions"] for r in mine if r["verdict"] != VERDICTS[2])
        if fam.get("role") == "vision":
            direction = ("Hors rayon : à suivre pour le digital" if elsewhere or fes
                         else "Hors rayon : peu de demande visible")
        elif fam.get("impulsion"):
            direction = "Achat d'impulsion : la caisse juge, pas le radar"
        elif fam.get("role") == "pros":
            direction = "Vendre aux professionnels, en démarchage direct"
        elif fes * 4 >= len(mine):                 # un concept sur quatre déjà cherché avec le nom de Fès
            direction = "Renforcer en magasin"
        elif elsewhere * 2 >= len(mine):           # demandé à Casablanca ou au Maroc, pas encore à Fès
            direction = "Tester en magasin, pousser en ligne"
        elif weak * 2 > len(mine):
            direction = "Réduire : peu de demande visible"
        else:
            direction = "Maintenir, garder les concepts demandés"
        avg = {k: round(sum(r.get(k, 0) for r in mine) / len(mine)) for k in ("alignement", "rentabilite", "faisabilite")}
        out.append({"famille": fam["id"], "label": fam.get("label", fam["id"]), "concepts": len(mine), "role": fam.get("role", "magasin"), **avg,
                    **{v: counts[v] for v in VERDICTS}, "en_ligne": online, "direction": direction,
                    "demandes_fes": [r["terme"] or r["terme_ar"] for r in mine if r["verdict"] == VERDICTS[0]],
                    "avance_casablanca": [r["terme"] or r["terme_ar"] for r in mine if r["verdict"] == VERDICTS[1]]})
    return out


def ecosystem(store: RawStore, day: date | None = None, cfg: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    """Écosystème local : niveau à Fès et noms associés (quartiers, enseignes, spécialités)."""
    cfg = cfg if cfg is not None else load_config()
    d, seen = _records(store, day)
    if not d:
        return []
    pat = city_patterns(cfg)[cfg.get("city", "fes")]
    coffrets = {(t if isinstance(t, str) else t["terme"]): ("" if isinstance(t, str) else t.get("coffret", ""))
                for e in cfg.get("ecosysteme", []) for t in e.get("termes", [])}
    out = []
    for m in (v for k, v in seen.items() if k[0] == "ecosysteme"):
        lvl, prec = level(m["terme"], m["query"], m["suggestions"], pat)
        out.append({"role": m["role"], "terme": m["terme"], "niveau": lvl, "statut": LEVEL_NAMES[lvl],
                    "coffret": coffrets.get(m["terme"], ""), "precisions": " ; ".join(prec[:6]), "releve": d.isoformat()})
    roles = [e["role"] for e in cfg.get("ecosysteme", [])]
    return sorted(out, key=lambda r: (roles.index(r["role"]) if r["role"] in roles else 99, -r["niveau"], r["terme"]))


def render(rows: list[dict[str, Any]], fams: list[dict[str, Any]], eco: list[dict[str, Any]]) -> str:
    if not rows:
        return "Aucun relevé assortiment : lancez « collect --only autocomplete_assortiment --cadence weekly »."
    lines = [f"Relevé du {rows[0]['releve']}", "", "Par famille"]
    for f in fams:
        lines.append(f"  {f['label'][:40]:40} {f['concepts']:>2} concepts · Fès {f[VERDICTS[0]]} · avance Casa "
                     f"{f[VERDICTS[1]]} · Maroc {f[VERDICTS[2]]} · faibles {f[VERDICTS[4]]}  → {f['direction']}")
    lines += ["", f"{'concept':28} {'Fès':>18} {'Casablanca':>18} {'Maroc':>18}  verdict · intentions"]
    for r in rows:
        lines.append(f"{(r['terme'] or r['terme_ar'])[:28]:28} {r['fes']:>18} {r['casablanca']:>18} {r['maroc']:>18}  "
                     f"{r['verdict']}" + (f" · {', '.join(r['intentions'])}" if r["intentions"] else ""))
    if eco:
        lines += ["", "Écosystème à Fès"]
        for e in eco:
            lines.append(f"  {e['role'][:28]:28} {e['terme'][:22]:22} {e['statut']:>18}  {e['precisions'][:90]}")
    return "\n".join(lines)


# ---------------------------------------------------------------- plan de la semaine

def seasons_status(cfg: dict[str, Any], today: date, horizon_weeks: int = 14) -> list[dict[str, Any]]:
    """Saisons dont la fenêtre de commande ou la vente approche, avec ce qu'il faut faire maintenant.

    Pour chaque saison : `debut`, `fin`, `prepa_semaines` (début de la fenêtre de commande avant le début)
    et `commande_semaines` (dernier moment pour commander). Dates approximatives pour les fêtes religieuses,
    qui dépendent de l'observation du croissant.
    """
    out = []
    for s in cfg.get("saison", []):
        start, end = date.fromisoformat(s["debut"]), date.fromisoformat(s.get("fin", s["debut"]))
        window = start - timedelta(weeks=int(s.get("prepa_semaines", 8)))
        deadline = start - timedelta(weeks=int(s.get("commande_semaines", 4)))
        if end < today or window - today > timedelta(weeks=horizon_weeks):
            continue
        if today < window:
            status, action = "à venir", f"fenêtre de commande à partir du {window.isoformat()}"
        elif today < deadline:
            status, action = "commander", f"commander avant le {deadline.isoformat()} ({(deadline - today).days} jours)"
        elif today < start:
            status, action = "trop tard pour commander", "vendre le stock reçu, préparer la vitrine et le digital"
        else:
            status, action = "en cours", f"jusqu'au {end.isoformat()} : profondeur sur les gagnants, rien ne sort"
        out.append({"id": s["id"], "label": s.get("label", s["id"]), "debut": start.isoformat(), "fin": end.isoformat(),
                    "date_limite_commande": deadline.isoformat(), "statut": status, "action": action,
                    "approximatif": bool(s.get("approximatif"))})
    return sorted(out, key=lambda x: x["debut"])


def previous_day(store: RawStore, day: date) -> date | None:
    days = [d for d in store.days(SOURCE) if d < day]
    return days[-1] if days else None


def changes(store: RawStore, cfg: dict[str, Any], day: date | None = None) -> dict[str, list[dict[str, Any]]]:
    """Ce qui monte ou baisse à Fès depuis le relevé précédent."""
    d = latest_day(store, day)
    prev = previous_day(store, d) if d else None
    if not d or not prev:
        return {"monte": [], "baisse": []}
    now = {r["concept"]: r for r in table(store, d, cfg)}
    before = {r["concept"]: r for r in table(store, prev, cfg)}
    up, down = [], []
    for cid, r in now.items():
        b = before.get(cid)
        if not b:
            continue
        delta = (r["niveau_fes"] - b["niveau_fes"]) * 2 + (r["niveau_maroc"] - b["niveau_maroc"])
        item = {"concept": cid, "terme": r["terme"] or r["terme_ar"], "avant": b["fes"], "maintenant": r["fes"],
                "maroc_avant": b["maroc"], "maroc_maintenant": r["maroc"]}
        if delta > 0:
            up.append((delta, item))
        elif delta < 0:
            down.append((delta, item))
    return {"monte": [i for _, i in sorted(up, key=lambda x: -x[0])][:8],
            "baisse": [i for _, i in sorted(down, key=lambda x: x[0])][:8], "releve_precedent": prev.isoformat()}


def _evolution(c: dict[str, Any]) -> str:
    """Dit ce qui a bougé : Fès d'abord, sinon le Maroc (un changement peut ne toucher que le Maroc)."""
    bits = []
    if c["avant"] != c["maintenant"]:
        bits.append(f"Fès {c['avant']} → {c['maintenant']}")
    if c.get("maroc_avant") != c.get("maroc_maintenant"):
        bits.append(f"Maroc {c['maroc_avant']} → {c['maroc_maintenant']}")
    return " · ".join(bits)


def _reason(r: dict[str, Any], seasons: dict[str, dict[str, Any]]) -> str:
    bits = []
    if r["niveau_fes"] >= 2:
        bits.append(f"cherché à Fès ({r['fes']})")
    elif r["niveau_casablanca"] >= 2:
        bits.append("installé à Casablanca, pas encore à Fès")
    elif r["niveau_maroc"] >= 2:
        bits.append("cherché au Maroc sans nom de ville")
    for sid in r.get("saisons", []):
        if sid in seasons:
            bits.append(f"{seasons[sid]['label']} : {seasons[sid]['statut']}")
    if r["intentions"]:
        bits.append("recherches : " + ", ".join(r["intentions"]))
    return " ; ".join(bits)


def weekly_plan(store: RawStore, today: date, cfg: dict[str, Any] | None = None, picks: int = 3) -> dict[str, Any]:
    """Le plan de la semaine : magasin, en ligne, professionnels, saisons, changements, alertes."""
    cfg = cfg if cfg is not None else load_config()
    rows = table(store, None, cfg, today)
    if not rows:
        return {"releve": None, "message": "Aucun relevé assortiment : lancez « collect --cadence weekly »."}
    seasons = {s["id"]: s for s in seasons_status(cfg, today)}
    live = {sid for sid, s in seasons.items() if s["statut"] in ("commander", "trop tard pour commander", "en cours")}

    def season_boost(r):
        return 2 if set(r.get("saisons", [])) & live else 0

    shelf = [r for r in rows if r["role"] in ("magasin", "saison") and r["niveau_fes"] >= 1]
    shelf.sort(key=lambda r: (-(season_boost(r) + r["niveau_fes"] * 2 + r["niveau_maroc"]), r["concept"]))
    online = [r for r in rows if r["verdict"] in (VERDICTS[1], VERDICTS[2])]
    online.sort(key=lambda r: (r["role"] != "en_ligne", -(season_boost(r) + r["niveau_maroc"] + r["niveau_casablanca"]), r["concept"]))
    season_items = {sid: [r["terme"] or r["terme_ar"] for r in rows if sid in r.get("saisons", [])
                          and max(r["niveau_fes"], r["niveau_maroc"], r["niveau_casablanca"]) >= 1][:8] for sid in seasons}
    eco = ecosystem(store, None, cfg)
    pros = [e for e in eco if e["role"].startswith("Clients") and e["niveau"] >= 2]
    gift = next((r for r in rows if r["concept"] == "cadeau-entreprise"), None)
    vision = [r for r in rows if r["role"] == "vision" and max(r["niveau_fes"], r["niveau_maroc"], r["niveau_casablanca"]) >= 2]

    def item(r):
        return {"concept": r["concept"], "terme": r["terme"] or r["terme_ar"], "famille": r["famille_label"],
                "fes": r["fes"], "maroc": r["maroc"], "pourquoi": _reason(r, seasons), "risques": r["risques"],
                "alignement": r["alignement"], "rentabilite": r["rentabilite"], "faisabilite": r["faisabilite"],
                "exemples": r["precisions_fes"] or r["precisions_maroc"] or r["precisions_casablanca"]}

    chosen, seen_fam = [], set()
    for r in shelf + [o for o in online if o["role"] != "vision"]:   # un produit par famille, saison d'abord
        if r["famille"] in seen_fam or r["risques"] and any("contrefaçon" in x for x in r["risques"]):
            continue
        chosen.append(r); seen_fam.add(r["famille"])
        if len(chosen) >= picks:
            break
    plan = {
        "version": 1, "kind": "plan_semaine", "releve": rows[0]["releve"], "semaine_du": today.isoformat(),
        "saisons": list(seasons.values()),
        "saisons_produits": season_items,
        "a_pousser": [item(r) for r in chosen],
        "magasin": [item(r) for r in shelf[:8]],
        "en_ligne": [item(r) for r in online[:8]],
        "pros": [{"secteur": e["terme"], "niveau": e["statut"], "coffret": e["coffret"], "exemples": e["precisions"][:160]}
                 for e in pros[:10]],
        "cadeau_entreprise": (gift["fes"] if gift else None),
        "changements": changes(store, cfg),
        "hors_rayon": [{"terme": r["terme"] or r["terme_ar"], "famille": r["famille_label"], "fes": r["fes"], "maroc": r["maroc"],
                        "intentions": r["intentions"], "risques": r["risques"]} for r in vision[:8]],
        "alertes": sorted({x for r in shelf[:8] + online[:8] for x in r["risques"]}),
    }
    return plan


def render_plan(plan: dict[str, Any]) -> str:
    if not plan.get("releve"):
        return plan.get("message", "Aucun relevé.")
    out = [f"Plan de la semaine du {plan['semaine_du']} (relevé du {plan['releve']})", ""]
    if plan["saisons"]:
        out.append("Saisons")
        for s in plan["saisons"]:
            prod = ", ".join(plan["saisons_produits"].get(s["id"], [])[:6])
            out.append(f"  {s['label']:24} {s['statut']:26} {s['action']}" + (f" · {prod}" if prod else ""))
        out.append("")
    out.append("À pousser cette semaine (magasin et publications)")
    for i in plan["a_pousser"]:
        out.append(f"  • {i['terme']} ({i['famille']}) : {i['pourquoi']}" + (f" · à vérifier : {', '.join(i['risques'])}" if i["risques"] else ""))
    out += ["", "En rayon, ce que Fès cherche"] + [f"  {i['terme']:28} {i['fes']:>18}  {i['pourquoi']}" for i in plan["magasin"]]
    out += ["", "À annoncer en ligne"] + [f"  {i['terme']:28} Maroc {i['maroc']:>18}  {i['pourquoi']}" for i in plan["en_ligne"]]
    if plan["pros"]:
        out += ["", "Professionnels de Fès"] + [f"  {p['secteur']:22} {p['niveau']:>18}  coffret : {p['coffret'] or '—'}" for p in plan["pros"]]
    if plan.get("cadeau_entreprise") is not None:
        out.append(f"  « cadeau entreprise » à Fès : {plan['cadeau_entreprise']}")
    ch = plan["changements"]
    if ch.get("monte") or ch.get("baisse"):
        out += ["", f"Depuis le relevé du {ch.get('releve_precedent')}"]
        out += [f"  ↑ {c['terme']} : {_evolution(c)}" for c in ch["monte"]]
        out += [f"  ↓ {c['terme']} : {_evolution(c)}" for c in ch["baisse"]]
    if plan["hors_rayon"]:
        out += ["", "Hors rayon, à suivre pour le digital"] + [f"  {t['terme']:28} Fès {t['fes']:>18} · Maroc {t['maroc']:>18}" for t in plan["hors_rayon"]]
    if plan["alertes"]:
        out += ["", "À vérifier avant de vendre : " + " ; ".join(plan["alertes"])]
    return "\n".join(out)
