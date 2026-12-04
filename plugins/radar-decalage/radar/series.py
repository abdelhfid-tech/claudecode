"""Séries propres pour la détection : de vraies dates, et « non relevé » distinct de « hors classement ».

Un jour sans relevé, ou une vitrine en panne ce jour-là (502, délai dépassé), n'est pas
une sortie du classement. Sans cette différence, un trou de collecte fabrique une fausse
chute, puis une fausse entrée. Ici :
  - une vitrine est « relevée » un jour donné si elle a au moins un rang ce jour-là ;
  - une app absente d'une vitrine relevée est « hors classement » (HORS) ;
  - une vitrine non relevée donne None (pas de mesure).

Les séries sont posées sur le calendrier (jour ou semaine), jamais sur l'indice des relevés :
la pente d'une série 28/11, 29/11, 3/12 ne se calcule pas comme si les jours se suivaient.
Une série où plus d'un tiers des points manque n'a pas de pente.
"""

from __future__ import annotations

from collections import defaultdict
from datetime import date, timedelta
from typing import Any, Iterable

from .storage import RawStore

HORS = "hors"          # vitrine relevée, app hors du classement
MAX_MISSING = 1 / 3    # au-delà, pas de pente


def charted_zones(records: Iterable[dict[str, Any]], chart: str = "top-free", platform: str = "ios") -> set[str]:
    """Vitrines réellement relevées un jour donné (au moins un rang)."""
    return {r["zone"] for r in records if r.get("kind") == "rank" and r["key"].startswith(platform + ":")
            and r.get("meta", {}).get("chart", chart) == chart}


class RankTable:
    """Rangs par app, vitrine et jour, avec la liste des vitrines relevées chaque jour."""

    def __init__(self, store: RawStore, since: date | None = None, until: date | None = None,
                 chart: str = "top-free", platform: str = "ios", source: str = "apple_charts"):
        self.ranks: dict[str, dict[str, dict[date, int]]] = defaultdict(lambda: defaultdict(dict))
        self.names: dict[str, str] = {}
        self.charted: dict[date, set[str]] = {}
        for d in store.days(source):
            if (since and d < since) or (until and d > until):
                continue
            zones: set[str] = set()
            for r in store.read(source, d):
                if r.get("kind") != "rank" or not r["key"].startswith(platform + ":"):
                    continue
                if r.get("meta", {}).get("chart", chart) != chart:
                    continue
                app = r["key"].split(":", 1)[1]
                zones.add(r["zone"])
                prev = self.ranks[app][r["zone"]].get(d)
                if prev is None or r["value"] < prev:
                    self.ranks[app][r["zone"]][d] = r["value"]
                name = r.get("meta", {}).get("name")
                if name:
                    self.names.setdefault(app, name)
            if zones:
                self.charted[d] = zones

    @property
    def days(self) -> list[date]:
        return sorted(self.charted)

    def points(self, app: str, zone: str) -> list[tuple[date, int | str | None]]:
        """(jour, rang | HORS | None) pour chaque jour de relevé des classements."""
        out: list[tuple[date, int | str | None]] = []
        cells = self.ranks.get(app, {}).get(zone, {})
        for d in self.days:
            if d in cells:
                out.append((d, cells[d]))
            elif zone in self.charted[d]:
                out.append((d, HORS))
            else:
                out.append((d, None))
        return out

    def days_ranked(self, app: str, zones: Iterable[str], max_rank: int, since: date | None = None) -> list[date]:
        """Jours où l'app est classée au plus au rang `max_rank` dans au moins une des vitrines."""
        found = set()
        for z in zones:
            for d, r in self.ranks.get(app, {}).get(z, {}).items():
                if r <= max_rank and (since is None or d >= since):
                    found.add(d)
        return sorted(found)


def calendar(start: date, end: date, step: str = "jour") -> list[date]:
    """Jours (ou lundis des semaines ISO) de start à end inclus."""
    if step == "semaine":
        first = start - timedelta(days=start.weekday())
        return [first + timedelta(weeks=k) for k in range((end - first).days // 7 + 1)]
    return [start + timedelta(days=k) for k in range((end - start).days + 1)]


def _better(a: int | str | None, b: int | str | None) -> int | str | None:
    """Meilleure valeur de la semaine : un rang bat HORS, HORS bat « non relevé »."""
    if a is None:
        return b
    if b is None:
        return a
    if a == HORS:
        return b
    if b == HORS:
        return a
    return min(a, b)


def resample(points: list[tuple[date, int | str | None]], start: date, end: date,
             step: str = "jour") -> list[int | str | None]:
    """Valeurs posées sur le calendrier ; None quand rien n'a été relevé ce jour (ou cette semaine)."""
    slots = calendar(start, end, step)
    by: dict[date, int | str | None] = {}
    for d, v in points:
        if d < start or d > end:
            continue
        key = d - timedelta(days=d.weekday()) if step == "semaine" else d
        by[key] = _better(by.get(key), v)
    return [by.get(s) for s in slots]


def missing_share(values: list[Any]) -> float:
    return sum(1 for v in values if v is None) / len(values) if values else 1.0


def regular(values: list[Any], max_missing: float = MAX_MISSING) -> bool:
    """Assez de points pour une pente : au moins 2 mesures et pas plus d'un tiers de trous."""
    measured = sum(1 for v in values if v is not None)
    return measured >= 2 and missing_share(values) <= max_missing


def rank_strength(value: int | str | None, depth: int = 100) -> float | None:
    """Rang 1 -> 1, hors classement -> 0, non relevé -> None (voir signals.rank_to_strength)."""
    if value is None:
        return None
    if value == HORS:
        return 0.0
    return 1.0 - (int(value) - 1) / depth if int(value) <= depth else 0.0


def fill(values: list[float | None]) -> list[float] | None:
    """Comble les trous par interpolation linéaire (bords : valeur la plus proche).

    Refuse (None) une série irrégulière : plus d'un tiers de trous, ou moins de 2 mesures.
    """
    if not regular(values):
        return None
    known = [(i, v) for i, v in enumerate(values) if v is not None]
    out: list[float] = []
    for i, v in enumerate(values):
        if v is not None:
            out.append(float(v))
            continue
        before = [(j, w) for j, w in known if j < i]
        after = [(j, w) for j, w in known if j > i]
        if before and after:
            (j0, w0), (j1, w1) = before[-1], after[0]
            out.append(w0 + (w1 - w0) * (i - j0) / (j1 - j0))
        else:
            out.append(float((before[-1] if before else after[0])[1]))
    return out


def strength_values(points: list[tuple[date, int | str | None]], start: date, end: date,
                    step: str = "jour") -> list[float] | None:
    """Série de force de rang régulière, prête pour signals.strength ; None si trop de trous."""
    values = [rank_strength(v) for v in resample(points, start, end, step)]
    return fill(values)


def _label(v: int | str) -> str:
    return "hors top 100" if v == HORS else f"n°{v}"


def movement(points: list[tuple[date, int | str | None]]) -> str | None:
    """« n°74 → n°7 en 5 jours », du premier au dernier relevé ; None sans deux relevés."""
    measured = [(d, v) for d, v in points if v is not None]
    if len(measured) < 2:
        return None
    (d0, v0), (d1, v1) = measured[0], measured[-1]
    days = (d1 - d0).days
    return f"{_label(v0)} → {_label(v1)} en {days} jour{'s' if days > 1 else ''}"


def maturity(days_with_data: list[date], today: date, window: int = 14, strength_window: int = 10,
             min_points: int = 6) -> dict[str, Any]:
    """Recul de l'historique : relevés récents, trous, date où la persistance devient testable.

    Les jours sans relevé se comptent sur l'étendue réelle : la fenêtre, ou moins quand l'historique
    est plus court (« 4 jours sans relevé sur 7 », pas « sur 14 »).
    """
    recent = [d for d in days_with_data if today - timedelta(days=window - 1) <= d <= today]
    in_strength = [d for d in days_with_data if today - timedelta(days=strength_window - 1) <= d <= today]
    span = max(0, min(window, (today - days_with_data[0]).days + 1)) if days_with_data else window
    missing = span - len(recent)
    testable = None
    if len(in_strength) < min_points:
        testable = (today + timedelta(days=min_points - len(in_strength))).isoformat()
    return {"releves": len(days_with_data), "releves_recents": len(recent), "fenetre_jours": window,
            "etendue_jours": span, "jours_sans_releve": max(0, missing), "releves_fenetre_force": len(in_strength),
            "force_testable": testable is None, "force_testable_au_plus_tot": testable,
            "premier": days_with_data[0].isoformat() if days_with_data else None,
            "dernier": days_with_data[-1].isoformat() if days_with_data else None}


def availability_table(store: RawStore, source: str = "apple_lookup", since: date | None = None,
                       until: date | None = None) -> dict[tuple[str, str], list[tuple[date, int]]]:
    """{(clé, vitrine): [(jour, 0/1)]}, seulement les jours où le couple a été relevé."""
    out: dict[tuple[str, str], list[tuple[date, int]]] = defaultdict(list)
    for d in store.days(source):
        if (since and d < since) or (until and d > until):
            continue
        day: dict[tuple[str, str], int] = {}
        for r in store.read(source, d):
            if r.get("kind") == "availability":
                day[(r["key"], r["zone"])] = int(r["value"])
        for k, v in day.items():
            out[k].append((d, v))
    return dict(out)


def trailing_negatives(points: list[tuple[date, int]]) -> tuple[int, date | None]:
    """Nombre de relevés négatifs à la fin de la série, et date du premier d'entre eux."""
    n, first = 0, None
    for d, v in reversed(points):
        if v:
            break
        n, first = n + 1, d
    return n, first
