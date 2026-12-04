"""Couverture d'un relevé, d'après le journal d'exécution (data/runs) : part des requêtes réussies.

Une requête en échec (refus de Google, coupure réseau) n'écrit aucun enregistrement : sans le
journal, un relevé coupé en route ressemble à un relevé complet plus petit. Les lecteurs du radar
s'en servent pour compléter un relevé incomplet avec le précédent, et pour le dire.
"""

from __future__ import annotations

from datetime import date

from .storage import RawStore, RunLog


def run_coverage(store: RawStore, source: str, day: date) -> float | None:
    """Unités réussies / unités tentées pour `source` ce jour-là (toutes exécutions), ou None sans journal."""
    total = ok = 0
    for e in RunLog(store.root).entries():
        if e.get("source") == source and str(e.get("ts", ""))[:10] == day.isoformat():
            total += int(e.get("units_total", 0))
            ok += int(e.get("units_ok", 0))
    if not total:
        return None
    return ok / total


def run_attempts(store: RawStore, source: str, day: date) -> int | None:
    """Le plus grand nombre de requêtes tentées par une exécution de `source` ce jour-là, ou None sans journal.

    Une requête refusée en route compte comme tentée (elle n'écrit rien) : un relevé coupé par un refus
    a tenté tout son plan. Sert à distinguer une requête posée sans réponse d'une requête ajoutée depuis."""
    tries = [int(e.get("units_total", 0)) for e in RunLog(store.root).entries()
             if e.get("source") == source and str(e.get("ts", ""))[:10] == day.isoformat()]
    return max(tries) if tries else None
