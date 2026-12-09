"""App Store : classements par vitrine (flux v2) et disponibilité des apps suivies (lookup).

robots.txt d'Apple : « Disallow: /*/rss/* » et « Disallow: /*/lookup? » sur itunes.apple.com.
Le flux v2 (rss.marketingtools.apple.com) et /lookup?id= sont autorisés.

La disponibilité est la mesure principale : la plupart des apps US « absentes »
d'un classement français y sont en fait indisponibles. La date de sortie fournie
par Apple n'est pas une date d'émergence (tronquée à l'ouverture de la vitrine,
avril 2020 au Maroc) : le radar historise lui-même la première disponibilité.

Classements : les vitrines d'origine et cibles passent d'abord, et une vitrine en échec
est reprise une fois en fin de source (les pannes du flux v2 arrivent par rafales).

Disponibilité : une app disponible ne disparaît presque jamais d'une vitrine (aucun
retrait vu en 4 jours sur 14 000 couples). Hors vitrines cibles, un couple disponible
vérifié il y a moins d'une semaine est donc reporté sans requête (méta recopiée, champ
« reporte » = date de la vraie mesure) ; le lundi, tout est revérifié. Les couples
indisponibles ou inconnus et les vitrines cibles sont vérifiés chaque jour.
"""

from __future__ import annotations

from datetime import date
from typing import Any

from .. import paths
from ..analysis import ORIGIN_ZONES, TARGET_ZONES
from ..storage import make_record
from .base import Collector, Context, Result


def apps_sous_prediction() -> list[str]:
    """Apps sous prédiction ouverte au journal (<espace>/ledger/predictions.jsonl) : leur disponibilité
    doit être relevée jusqu'à l'échéance, même si elles ont quitté les classements."""
    from ..detection import apps_a_garder
    from ..ledger import Ledger

    path = paths.workspace() / "ledger" / "predictions.jsonl"
    return apps_a_garder(Ledger(path)) if path.exists() else []

V2 = "https://rss.marketingtools.apple.com/api/v2/{cc}/apps/{chart}/{limit}/apps.json"
LOOKUP = "https://itunes.apple.com/lookup?id={ids}&country={cc}"



def parse_v2(payload: dict[str, Any]) -> list[dict[str, Any]]:
    rows = []
    for rank, item in enumerate(payload.get("feed", {}).get("results", []), start=1):
        rows.append({"rank": rank, "id": str(item["id"]), "name": item.get("name", ""),
                     "artist": item.get("artistName", ""),
                     "genres": [g.get("name", "") for g in item.get("genres", []) if isinstance(g, dict)]})
    return rows


def parse_lookup(payload: dict[str, Any]) -> dict[str, dict[str, Any]]:
    out = {}
    for r in payload.get("results", []):
        if "trackId" not in r:
            continue
        out[str(r["trackId"])] = {
            "name": r.get("trackName", ""),
            "version": r.get("version", ""),
            "current_version_date": (r.get("currentVersionReleaseDate") or "")[:10],
            "release_date": (r.get("releaseDate") or "")[:10],
            "genre": r.get("primaryGenreName", ""),
            "genre_id": r.get("primaryGenreId"),
            "price": r.get("price"),
        }
    return out


class AppleCharts(Collector):
    hosts = ("rss.marketingtools.apple.com",)
    """Classements App Store par vitrine, flux v2 seulement.

    Le flux historique (itunes.apple.com/<pays>/rss/...) est interdit par le robots.txt
    d'Apple (« Disallow: /*/rss/* ») : il n'est plus utilisé, ni le classement des revenus
    qui n'existe que là. Le flux v2 est instable (délais dépassés, 502) : reprises bornées.
    """

    name = "apple_charts"
    family = "stores"

    def _one(self, ctx: Context, zone: dict[str, Any], limit: int) -> tuple[list[dict[str, Any]], str | None]:
        """Classement d'une vitrine : (enregistrements, erreur ou None)."""
        try:
            r = ctx.client.request(V2.format(cc=zone["apple"], chart="top-free", limit=limit))
            if not r.ok:
                return [], f"{zone['code']} top-free : {r.status or r.error}"
            rows = parse_v2(r.json())
            if not rows:
                return [], f"{zone['code']} top-free : classement vide"
            return [make_record(
                self.name, zone["code"], "rank", f"ios:{row['id']}", row["rank"],
                {"chart": "top-free", "feed": "v2", "name": row["name"], "artist": row["artist"],
                 "genres": row["genres"]}, ts=ctx.now) for row in rows], None
        except (ValueError, KeyError, TypeError) as exc:
            return [], f"{zone['code']} top-free : réponse illisible ({type(exc).__name__}: {exc})"

    def collect(self, ctx: Context) -> Result:
        res = Result()
        limit = min(int(ctx.source_config.get("limit", 100)), 100)
        first = set(ORIGIN_ZONES) | set(TARGET_ZONES)
        zones = sorted(ctx.zones.with_flag("apple"), key=lambda z: 0 if z["code"] in first else 1)
        failed: list[tuple[dict[str, Any], str]] = []
        for zone in zones:
            records, error = self._one(ctx, zone, limit)
            if error:
                failed.append((zone, error))
                continue
            res.unit(True)
            res.records.extend(records)
        retry = bool(ctx.source_config.get("second_passage", True))
        for zone, error in failed:  # second passage : une vitrine perdue est reprise une fois
            if retry:
                records, second = self._one(ctx, zone, limit)
                if second is None:
                    res.unit(True)
                    res.records.extend(records)
                    continue
                error = f"{second} (après un second essai)"
            res.unit(False, error)
        return res


class AppleLookup(Collector):
    hosts = ("itunes.apple.com",)
    """Disponibilité des apps suivies dans chaque vitrine (identifiants groupés)."""

    name = "apple_lookup"
    family = "stores"

    def last_measures(self, ctx: Context) -> dict[tuple[str, str], dict[str, Any]]:
        """Dernier relevé avant aujourd'hui : {(vitrine, app): {"value", "meta", "checked"}}.

        « checked » est la date de la vraie mesure (celle d'origine pour une ligne déjà reportée).
        """
        store = ctx.store
        if store is None:
            return {}
        days = [d for d in store.days(self.name) if d < ctx.day]
        if not days:
            return {}
        out: dict[tuple[str, str], dict[str, Any]] = {}
        for rec in store.read(self.name, days[-1]):
            if rec.get("kind") != "availability" or not str(rec.get("key", "")).startswith("ios:"):
                continue
            meta = dict(rec.get("meta") or {})
            try:
                checked = date.fromisoformat(meta.pop("reporte", "") or days[-1].isoformat())
            except ValueError:
                continue
            out[(rec["zone"], rec["key"][4:])] = {"value": rec.get("value"), "meta": meta, "checked": checked}
        return out

    def collect(self, ctx: Context) -> Result:
        res = Result()
        cfg = ctx.source_config
        batch = max(2, int(cfg.get("batch_size", 100)))
        ids = ctx.watchlist.apps_to_check("ios", ctx.day, int(cfg.get("max_age_days", 60)),
                                          int(cfg.get("max_apps", 600)), int(cfg.get("origin_max_rank", 50)),
                                          pinned=apps_sous_prediction())
        if not ids:
            return res
        carry = bool(cfg.get("report_disponibles", False)) and ctx.day.weekday() != int(cfg.get("jour_complet", 0))
        known = self.last_measures(ctx) if carry else {}
        every_day = set(cfg.get("zones_chaque_jour", TARGET_ZONES))
        max_age = int(cfg.get("report_max_jours", 6))
        for zone in ctx.zones.with_flag("apple"):
            code, cc = zone["code"], zone["apple"]
            to_check: list[str] = []
            carried: list[tuple[str, dict[str, Any]]] = []
            for app_id in ids:
                k = known.get((code, app_id))
                if (k and code not in every_day and k["value"] == 1 and k["meta"]
                        and 0 <= (ctx.day - k["checked"]).days <= max_age):
                    carried.append((app_id, k))
                else:
                    to_check.append(app_id)
            # Témoin : chaque lot à vérifier contient une app disponible au dernier relevé. Une réponse
            # vide signale alors une panne, pas des apps toutes indisponibles.
            step = batch - 1 if carried else batch
            batches: list[list[str]] = []
            for start in range(0, len(to_check), step):
                chunk = to_check[start:start + step]
                if carried:
                    chunk.append(carried.pop()[0])
                batches.append(chunk)
            for n, chunk in enumerate(batches):
                r = ctx.client.request(LOOKUP.format(ids=",".join(chunk), cc=cc))
                if not r.ok:
                    res.unit(False, f"{code} lot {n}: {r.status or r.error}")
                    continue
                try:
                    payload = r.json()
                    if not isinstance(payload, dict) or not isinstance(payload.get("results"), list):
                        raise ValueError("champ « results » absent")
                    found = parse_lookup(payload)
                except (ValueError, KeyError, TypeError) as exc:
                    res.unit(False, f"{code} lot {n}: illisible ({exc})")
                    continue
                if not found:
                    # Une réponse vide pour un lot entier ressemble à une panne ou à un changement de
                    # format, pas à 100 apps retirées d'un coup : aucun « indisponible » n'est écrit.
                    res.unit(False, f"{code} lot {n}: réponse vide pour {len(chunk)} apps")
                    continue
                res.unit(True)
                for app_id in chunk:
                    info = found.get(app_id)
                    meta = {"version": info["version"], "current_version_date": info["current_version_date"],
                            "release_date": info["release_date"], "genre_id": info["genre_id"]} if info else {}
                    res.records.append(make_record(self.name, code, "availability",
                                                   f"ios:{app_id}", 1 if info else 0, meta, ts=ctx.now))
            for app_id, k in carried:
                res.records.append(make_record(self.name, code, "availability", f"ios:{app_id}", 1,
                                               {**k["meta"], "reporte": k["checked"].isoformat()}, ts=ctx.now))
        return res
