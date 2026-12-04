"""Termes suivis : où ils sont cherchés, et depuis quand le Maroc les précise.

Lit le relevé quotidien d'autocomplétion par pays (source « autocomplete », Google).
Pour chaque terme : nombre de suggestions aux USA, à Dubaï, en France et au Maroc, et
première date d'une précision locale au Maroc (« prix », « maroc », « dh », une ville…).

Trois listes :
- en avance ailleurs : cherché aux USA ou à Dubaï, pas encore de précision au Maroc
  (le signal à anticiper) ;
- installé au Maroc : une précision locale apparaît dans les suggestions marocaines ;
- à réexaminer : presque aucune suggestion nulle part sur les 2 derniers relevés. Le radar
  ne retire jamais un terme lui-même : vous décidez (status = "retired" dans terms.toml).
"""

from __future__ import annotations

import argparse
import json
import re
from datetime import date
from typing import Any

SOURCE = "autocomplete"
ZONES = ("US", "AE", "FR", "MA")
ZONE_FR = {"US": "USA", "AE": "Dubaï", "FR": "France", "MA": "Maroc"}
MA_LOCAL = re.compile(r"\b(maroc|morocco|marocaine?s?|prix|dhs?|dirhams?|casa|casablanca|rabat|marrakech|f[eè]s|"
                      r"tanger|agadir|mekn[eè]s|oujda|k[eé]nitra|t[eé]touan|marjane|jumia|avito)\b|المغرب|ثمن")
FEW = 1          # « presque aucune » suggestion : au plus une (le terme lui-même)
STALE_DAYS = 3   # au-delà, le relevé est signalé comme ancien


def _label(term: dict[str, Any]) -> str:
    for lang in ("fr", "en"):
        if term.get(lang):
            return term[lang][0]
    return term["id"]


def table(store, today: date, terms: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    """{"jour": date ISO du dernier relevé ou None, "termes": [lignes]} ; relevés jusqu'à `today` inclus."""
    if terms is None:
        from .watchlist import load_terms
        terms = load_terms()
    days = [d for d in store.days(SOURCE) if d <= today]
    known = {t["id"]: t for t in terms}
    first_local: dict[str, str] = {}
    example_local: dict[str, str] = {}
    counts: dict[str, list[dict[str, int]]] = {}
    for d in days:
        per: dict[str, dict[str, int]] = {}
        for rec in store.read(SOURCE, d):
            if rec.get("kind") != "suggest" or (rec.get("meta") or {}).get("engine") != "google":
                continue
            tid = str(rec.get("key", ""))[5:]
            zone = rec.get("zone")
            values = [s for s in rec.get("value") or [] if isinstance(s, str)]
            if zone in ZONES:
                cell = per.setdefault(tid, {})
                cell[zone] = max(cell.get(zone, 0), len(values))
            if zone == "MA":
                hit = next((s for s in values if MA_LOCAL.search(s.lower())), None)
                if hit and tid not in first_local:
                    first_local[tid] = d.isoformat()
                    example_local[tid] = hit
                elif hit:
                    example_local[tid] = hit
        for tid, cell in per.items():
            counts.setdefault(tid, []).append(cell)
    rows = []
    for tid in list(known) + sorted(set(counts) - set(known)):
        history = counts.get(tid, [])
        latest = history[-1] if history else {}
        last_two = history[-2:]
        quiet = len(last_two) == 2 and all(max(c.values(), default=0) <= FEW for c in last_two)
        abroad = [z for z in ("AE", "US") if latest.get(z, 0) > FEW]
        if tid in first_local:
            status = "installé au Maroc"
        elif quiet:
            status = "à réexaminer"
        elif abroad:
            status = "en avance ailleurs"
        elif history:
            status = "peu cherché"
        else:
            status = "pas encore relevé"
        term = known.get(tid, {"id": tid})
        rows.append({"id": tid, "terme": _label(term), "origine": term.get("origine", ""),
                     "suggestions": {z: latest.get(z, 0) for z in ZONES}, "cherche_a": abroad,
                     "precision_maroc": example_local.get(tid, ""), "depuis": first_local.get(tid),
                     "statut": status})
    return {"jour": days[-1].isoformat() if days else None, "termes": rows}


def pour_le_plan(store, today: date, terms: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    """Pour la vue d'ensemble du plan de la semaine.

    {"jour": date du relevé ou None, "ancien": bool,
     "lignes": ["chocolat kunafa (Golfe) : cherché à Dubaï, sans précision locale au Maroc (prix, ville, « maroc »)", ...]}
    """
    data = table(store, today, terms)
    lines = []
    for r in data["termes"]:
        if r["statut"] != "en avance ailleurs":
            continue
        where = " et ".join(ZONE_FR[z] for z in r["cherche_a"])
        origin = f" ({r['origine']})" if r["origine"] else ""
        lines.append(f"{r['terme']}{origin} : cherché à {where}, sans précision locale au Maroc (prix, ville, « maroc »)")
    stale = bool(data["jour"]) and (today - date.fromisoformat(data["jour"])).days > STALE_DAYS
    return {"jour": data["jour"], "ancien": stale, "lignes": lines}


def render(data: dict[str, Any], today: date) -> str:
    from .health import date_fr

    if not data["jour"]:
        return "Aucun relevé d'autocomplétion : lancez « collect --cadence daily »."
    out = [f"Termes suivis : relevé {date_fr(data['jour'], today)} ({len(data['termes'])} termes)"]
    if (today - date.fromisoformat(data["jour"])).days > STALE_DAYS:
        out.append("Attention : ce relevé est ancien, la collecte quotidienne ne tourne plus ?")
    sections = [
        ("en avance ailleurs", "Cherchés à Dubaï ou aux USA, pas encore de précision au Maroc :"),
        ("installé au Maroc", "Installés au Maroc (précision locale dans les suggestions) :"),
        ("à réexaminer", "À réexaminer (presque aucune suggestion, 2 relevés de suite) :"),
    ]
    for status, title in sections:
        rows = [r for r in data["termes"] if r["statut"] == status]
        if not rows:
            continue
        out.append("")
        out.append(title)
        for r in rows:
            origin = f" ({r['origine']})" if r["origine"] else ""
            if status == "en avance ailleurs":
                where = ", ".join(f"{ZONE_FR[z]} {r['suggestions'][z]}" for z in r["cherche_a"])
                out.append(f"- {r['terme']}{origin} : {where} suggestions")
            elif status == "installé au Maroc":
                out.append(f"- {r['terme']}{origin} : « {r['precision_maroc']} » (depuis {date_fr(r['depuis'], today)})")
            else:
                out.append(f"- {r['terme']}{origin}")
    if any(r["statut"] == "à réexaminer" for r in data["termes"]):
        out.append("Pour ne plus interroger un terme : ajoutez { id = \"...\", status = \"retired\" } "
                   "dans <espace>/config/terms.toml.")
    return "\n".join(out)


def cmd_termes(args: argparse.Namespace) -> int:
    from datetime import datetime, timezone

    from . import paths
    from .storage import RawStore

    today = datetime.now(timezone.utc).date()
    data = table(RawStore(paths.data_dir()), today)
    if args.statut:
        data["termes"] = [r for r in data["termes"] if r["statut"] == args.statut]
    if args.json:
        print(json.dumps(data, ensure_ascii=False, indent=1))
    else:
        print(render(data, today))
    return 0


def register(sub) -> None:
    t = sub.add_parser("termes", help="termes suivis : cherchés à Dubaï ou aux USA, installés au Maroc, à réexaminer")
    t.add_argument("--statut", choices=["en avance ailleurs", "installé au Maroc", "à réexaminer", "peu cherché",
                                        "pas encore relevé"], help="une seule liste")
    t.add_argument("--json", action="store_true")
    t.set_defaults(func=cmd_termes)
