"""Ce que les gens cherchent au Maroc : les suggestions Google qui disent un besoin local.

Le relevé « autocomplete » interroge Google pour chaque terme suivi, pays par pays. Au Maroc,
certaines suggestions disent un besoin concret : un prix ou un lieu (« labubu prix maroc »),
une envie d'apprendre, de gagner de l'argent en ligne, un besoin d'entreprise, du contenu en
arabe. Ce module les garde, avec le premier et le dernier jour où on les a vues.

Les règles (motifs, sujets écartés, plateformes) sont dans config/demande.toml. Pour une
plateforme, la remarque vient des règles datées (config/rules/platforms.toml), jamais du code.

Une suggestion montre que beaucoup de gens tapent la même chose. Elle ne dit ni combien,
ni s'ils achètent.
"""

from __future__ import annotations

import argparse
import json
import re
from datetime import date, datetime, timedelta, timezone
from typing import Any

from . import paths, rules as rules_mod, settings
from .storage import RawStore


def load_config() -> dict[str, Any]:
    return settings.load("demande")


def jour_argument(text: str) -> date:
    """Type argparse : une date AAAA-MM-JJ, avec un message clair en cas de faute de saisie."""
    try:
        return date.fromisoformat(text)
    except ValueError:
        raise argparse.ArgumentTypeError(f"« {text} » n'est pas une date. Écrivez-la ainsi : 2026-12-07.") from None


def _zone_name(zone: str) -> str:
    try:
        return settings.zones().get(zone).get("name", zone)
    except KeyError:
        return zone


def _signals(cfg: dict[str, Any]) -> list[tuple[str, str, re.Pattern[str]]]:
    return [(s["id"], s.get("label", s["id"]), re.compile(s["motif"])) for s in cfg.get("signal", [])]


def remark(subject: str, zone: str, cfg: dict[str, Any], rules: dict[str, Any]) -> str:
    """Remarque d'une plateforme fermée dans la zone, tirée des règles datées ; vide sinon."""
    platform = cfg.get("plateformes", {}).get(subject)
    if not platform or rules_mod.status(rules, "platforms", platform, zone) != "non":
        return ""
    item = rules_mod.find(rules, "platforms", platform) or {}
    label = item.get("label", platform)
    return f"{label} : pas ouvert ({_zone_name(zone)}, règle du {item.get('as_of', '?')})"


def table(store: RawStore, zone: str | None = None, day: date | None = None, cfg: dict[str, Any] | None = None,
          rules: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    """Une ligne par (sujet, suggestion) retenue, sur la fenêtre de jours de la configuration.

    Colonnes : sujet, suggestion, signal, signal_id, remarque, premier_vu, dernier_vu, nouvelle.
    « nouvelle » : vue pour la première fois au dernier relevé, alors qu'un relevé plus ancien existe.
    Les nouvelles viennent d'abord, puis l'ordre des signaux de la configuration.
    """
    cfg = cfg if cfg is not None else load_config()
    rules = rules if rules is not None else rules_mod.load_rules()
    zone = zone or cfg.get("zone", "MA")
    source = cfg.get("source", "autocomplete")
    engine = cfg.get("moteur", "google")
    days = [d for d in store.days(source) if day is None or d <= day]
    if not days:
        return []
    last = days[-1]
    window = [d for d in days if d > last - timedelta(days=int(cfg.get("jours", 28)))]
    excluded = [re.compile(p) for p in cfg.get("exclure_sujets", [])]
    signals = _signals(cfg)
    order = {sid: i for i, (sid, _, _) in enumerate(signals)}
    seen: dict[tuple[str, str], dict[str, Any]] = {}
    for d in window:
        for r in store.read(source, d):
            meta = r.get("meta") or {}
            query = str(meta.get("query", "")).strip()
            if r.get("zone") != zone or meta.get("engine") != engine or not query:
                continue
            if any(p.search(query.lower()) for p in excluded):
                continue
            for s in r.get("value") or []:
                text = str(s).strip().lower()
                if not text or text == query.lower():
                    continue
                hit = next(((sid, label) for sid, label, rx in signals if rx.search(text)), None)
                if hit is None:
                    continue
                row = seen.get((query, text))
                if row is None:
                    seen[(query, text)] = {"sujet": query, "suggestion": text, "signal": hit[1], "signal_id": hit[0],
                                           "remarque": remark(query, zone, cfg, rules),
                                           "premier_vu": d.isoformat(), "dernier_vu": d.isoformat()}
                else:
                    row["dernier_vu"] = max(row["dernier_vu"], d.isoformat())
                    row["premier_vu"] = min(row["premier_vu"], d.isoformat())
    several = len(window) > 1
    rows = []
    for row in seen.values():
        row["nouvelle"] = several and row["premier_vu"] == last.isoformat()
        rows.append(row)
    return sorted(rows, key=lambda r: (not r["nouvelle"], order.get(r["signal_id"], 99), r["sujet"], r["suggestion"]))


def pour_le_plan(store: RawStore, today: date, limit: int = 5) -> list[dict[str, Any]]:
    """Pour le plan de la semaine : les recherches au Maroc à montrer, les nouvelles d'abord.

    Renvoie au plus `limit` lignes {sujet, suggestion, signal, remarque, nouvelle} ;
    une liste vide quand le relevé manque.
    """
    keep = ("sujet", "suggestion", "signal", "remarque", "nouvelle")
    return [{k: r[k] for k in keep} for r in table(store, day=today)[:limit]]


def render(rows: list[dict[str, Any]]) -> str:
    if not rows:
        return "Aucune recherche retenue : lancez « collect » pour relever les suggestions Google."
    last = max(r["dernier_vu"] for r in rows)
    lines = [f"Recherches au Maroc, relevé du {last} ({len(rows)} retenues, ★ = nouvelle)"]
    current = None
    for r in sorted(rows, key=lambda r: (r["signal"], not r["nouvelle"], r["sujet"])):
        if r["signal"] != current:
            lines += ["", r["signal"]]
            current = r["signal"]
        lines.append(f"  {'★' if r['nouvelle'] else ' '} {r['suggestion'][:60]:60} ({r['sujet']})"
                     + (f" · {r['remarque']}" if r["remarque"] else ""))
    return "\n".join(lines)


def cmd_demande(args: argparse.Namespace) -> int:
    day = args.jour or datetime.now(timezone.utc).date()
    rows = table(RawStore(paths.data_dir()), zone=args.zone, day=day)
    print(json.dumps(rows, ensure_ascii=False, indent=1) if args.json else render(rows))
    return 0


def register(sub) -> None:
    p = sub.add_parser("demande", help="ce que les gens cherchent au Maroc : prix, lieux, apprendre, gagner de l'argent")
    p.add_argument("--zone", help="code du pays (MA par défaut, voir config/demande.toml)")
    p.add_argument("--jour", type=jour_argument, help="dernier jour de relevé pris en compte (AAAA-MM-JJ)")
    p.add_argument("--json", action="store_true")
    p.set_defaults(func=cmd_demande)
