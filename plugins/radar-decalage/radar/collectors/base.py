from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime
from typing import Any

from ..net import HttpClient
from ..settings import Zones
from ..watchlist import Watchlist


@dataclass
class Context:
    client: HttpClient
    zones: Zones
    watchlist: Watchlist
    terms: list[dict[str, Any]]
    source_config: dict[str, Any]
    now: datetime
    state: dict[str, Any] = field(default_factory=dict)
    zone_filter: set[str] | None = None   # --zones : restreint toutes les sources, pas seulement les vitrines
    work_dir: Any = None                  # répertoire de travail temporaire (téléchargements)
    store: Any = None                     # relevés déjà écrits (RawStore), en lecture seule ; None en test

    @property
    def day(self) -> date:
        return self.now.date()

    def zone_ok(self, code: str) -> bool:
        if not self.zone_filter:
            return True
        return code in self.zone_filter or code.split("-")[0] in self.zone_filter


@dataclass
class Result:
    records: list[dict[str, Any]] = field(default_factory=list)
    units_total: int = 0
    units_ok: int = 0
    errors: list[str] = field(default_factory=list)
    # Requêtes prévues mais non envoyées faute de place sous le plafond : {"nombre": n, "sujets": [...]}.
    # Ce n'est pas un échec de la source, mais le journal, « health » et « collect » le montrent.
    non_envoyees: dict[str, Any] | None = None

    def unit(self, ok: bool, error: str | None = None) -> None:
        self.units_total += 1
        if ok:
            self.units_ok += 1
        elif error:
            self.errors.append(error)

    def noter_non_envoyees(self, nombre: int, sujets: list[str]) -> None:
        """Plafond atteint : `nombre` requêtes laissées de côté, pour ces sujets (termes, villes…)."""
        if nombre > 0:
            self.non_envoyees = {"nombre": int(nombre), "sujets": sorted(set(sujets))}


class Collector:
    name = "base"
    family = "base"
    cadence = "daily"
    uses_terms = False              # lit les termes suivis (terms.toml, graines, repérages suivis)
    hosts: tuple[str, ...] = ()     # sites interrogés : le rattrapage ne relance pas un site qui a refusé

    def collect(self, ctx: Context) -> Result:  # pragma: no cover - interface
        raise NotImplementedError

    def planned_hosts(self, source_config: dict[str, Any]) -> set[str]:
        """Sites que la source interrogera (réglages compris)."""
        return set(self.hosts)


def hosts_of_urls(urls: list[str]) -> set[str]:
    from urllib.parse import urlparse

    return {h for h in (urlparse(u).hostname for u in urls if isinstance(u, str)) if h}
