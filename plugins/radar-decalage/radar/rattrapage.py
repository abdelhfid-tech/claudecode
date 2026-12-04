"""Rattrapage des relevés de la semaine : un lundi raté est repris le lendemain.

Lancé chaque jour par le cron, après la collecte quotidienne. Une source hebdomadaire
est relevée seulement si son dernier relevé complet a 7 jours ou plus et si elle n'a
pas déjà été essayée aujourd'hui : un site qui a refusé ou n'a pas répondu n'est pas
relancé le jour même.
"""

from __future__ import annotations

import argparse
from datetime import date, datetime, timedelta, timezone
from typing import Any, Iterable

DUE_AFTER_DAYS = 7


def due_sources(entries: Iterable[dict[str, Any]], today: date, cadences: dict[str, str],
                day_threshold: float = 0.9) -> list[str]:
    """Sources hebdomadaires actives à relever aujourd'hui, dans l'ordre du registre."""
    last_ok: dict[str, str] = {}
    tried_today: set[str] = set()
    per_day: dict[tuple[str, str], list[int]] = {}
    for e in entries:
        day = e.get("ts", "")[:10]
        if day == today.isoformat():
            tried_today.add(e.get("source", ""))
        cell = per_day.setdefault((e.get("source", ""), day), [0, 0])
        cell[0] += int(e.get("units_ok", 0))
        cell[1] += int(e.get("units_total", 0))
    for (source, day), (ok, total) in per_day.items():
        if total and ok / total >= day_threshold and day > last_ok.get(source, ""):
            last_ok[source] = day
    limit = (today - timedelta(days=DUE_AFTER_DAYS)).isoformat()
    return [s for s, cadence in cadences.items()
            if cadence == "weekly" and s not in tried_today and last_ok.get(s, "") <= limit]


def cmd_rattrapage(args: argparse.Namespace) -> int:
    from . import cli, health, paths
    from .storage import RunLog

    today = datetime.now(timezone.utc).date()
    cadences, _ = health.source_settings()
    due = due_sources(RunLog(paths.data_dir()).entries(), today, cadences)
    if not due:
        print("Rien à rattraper : les relevés de la semaine sont à jour.")
        return 0
    print(f"Relevés de la semaine en retard, repris maintenant : {', '.join(due)}")
    return cli.cmd_collect(argparse.Namespace(only=",".join(due), cadence="weekly", zones=None,
                                              dry_run=args.dry_run))


def register(sub) -> None:
    r = sub.add_parser("rattrapage", help="reprendre les relevés de la semaine en retard (lancé chaque jour par le cron)")
    r.add_argument("--dry-run", action="store_true", help="interroger sans rien écrire")
    r.set_defaults(func=cmd_rattrapage)
