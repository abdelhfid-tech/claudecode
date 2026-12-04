"""Liste de suivi : apps vues dans un classement, termes à interroger.

workspace/watchlist.json n'a qu'un écrivain : le collecteur. Les termes viennent
de la configuration : d'abord vos termes (workspace/config/terms.toml), puis vos
repérages suivis (« radar saisie --suivre »), puis les graines du plugin
(config/seeds.toml). Le collecteur ne les modifie jamais.

Vos termes et vos repérages suivis passent avant les graines : si un plafond de
requêtes est atteint, ce sont des graines qui restent de côté. Dans terms.toml :
  status = "validated"              le terme est interrogé (avant les graines) ;
  status = "retired" ou "rejected"  la graine du même id n'est plus interrogée ;
  status = "proposed"               rien encore : le terme attend votre validation.
"""

from __future__ import annotations

from datetime import date, timedelta
from pathlib import Path
from typing import Any, Iterable

from . import settings
from .analysis import ORIGIN_ZONES
from .storage import load_json, save_json

ORIGIN_DAYS = 7          # un rang d'origine compte pendant 7 jours
QUERIED = ("seed", "validated")
RETIRED = ("retired", "rejected", "retire", "retiré", "rejete", "rejeté")


class Watchlist:
    def __init__(self, path: Path):
        self.path = Path(path)
        data, self.warning = load_json(self.path, {"version": 1, "apps": {"ios": {}, "android": {}}})
        self.data: dict[str, Any] = data if isinstance(data, dict) else {"version": 1, "apps": {}}
        self.data.setdefault("apps", {}).setdefault("ios", {})
        self.data["apps"].setdefault("android", {})

    def save(self) -> None:
        save_json(self.path, self.data)

    def observe_ranks(self, records: Iterable[dict[str, Any]], day: date, max_rank: int = 100,
                      origin_zones: Iterable[str] = ORIGIN_ZONES) -> int:
        """Ajoute ou rafraîchit les apps vues dans un classement. Renvoie le nombre d'apps nouvelles.

        Garde aussi le meilleur rang récent dans une vitrine d'origine (« origin_rank », vu le
        jour « origin_seen ») : un rang de plus de 7 jours est remplacé par le rang du jour.
        """
        origins = set(origin_zones)
        added = 0
        for rec in records:
            if rec.get("kind") != "rank" or not isinstance(rec.get("value"), int) or rec["value"] > max_rank:
                continue
            platform, _, app_id = rec["key"].partition(":")
            if platform not in ("ios", "android") or not app_id:
                continue
            apps = self.data["apps"][platform]
            entry = apps.get(app_id)
            if entry is None:
                entry = apps[app_id] = {"first_seen": day.isoformat(), "zones": []}
                added += 1
            entry["last_seen"] = day.isoformat()
            name = rec.get("meta", {}).get("name")
            if name:
                entry["name"] = name
            best = entry.get("best_rank")
            if best is None or rec["value"] < best:
                entry["best_rank"] = rec["value"]
            if rec["zone"] not in entry["zones"]:
                entry["zones"].append(rec["zone"])
                entry["zones"].sort()
            if rec["zone"] in origins:
                seen = entry.get("origin_seen")
                stale = seen is None or seen < (day - timedelta(days=ORIGIN_DAYS)).isoformat()
                if stale or rec["value"] <= entry.get("origin_rank", 10_000):
                    entry["origin_rank"] = rec["value"]
                    entry["origin_seen"] = day.isoformat()
        return added

    def _ordered(self, platform: str, day: date, max_age_days: int,
                 origin_max_rank: int) -> tuple[list[str], list[str]]:
        """(apps prioritaires, autres apps récentes), chacune dans l'ordre de vérification."""
        cutoff = (day - timedelta(days=max_age_days)).isoformat()
        origin_cutoff = (day - timedelta(days=ORIGIN_DAYS)).isoformat()
        apps = self.data["apps"].get(platform, {})
        recent = [(k, v) for k, v in apps.items() if v.get("last_seen", "") >= cutoff]

        def prioritaire(v: dict[str, Any]) -> bool:
            return v.get("origin_seen", "") >= origin_cutoff and v.get("origin_rank", 10_000) <= origin_max_rank

        first = sorted((kv for kv in recent if prioritaire(kv[1])),
                       key=lambda kv: (kv[1]["origin_rank"], kv[1].get("best_rank", 10_000), kv[0]))
        rest = sorted((kv for kv in recent if not prioritaire(kv[1])),
                      key=lambda kv: (kv[1].get("best_rank", 10_000), kv[0]))
        return [k for k, _ in first], [k for k, _ in rest]

    def apps_to_check(self, platform: str, day: date, max_age_days: int = 60, limit: int = 600,
                      origin_max_rank: int = 50, pinned: Iterable[str] = ()) -> list[str]:
        """Apps vues récemment, plafonnées à `limit`.

        D'abord les apps `pinned` (sous prédiction ouverte au journal : detection.apps_a_garder),
        vérifiées jusqu'à l'échéance même si elles ont quitté les classements ; puis les apps
        classées dans le top `origin_max_rank` d'une vitrine d'origine ces 7 derniers jours (le
        top 50 des USA est toujours vérifié), puis les autres, les mieux classées d'abord.
        """
        first, rest = self._ordered(platform, day, max_age_days, origin_max_rank)
        keep = list(dict.fromkeys(str(a) for a in pinned if a))
        kept = set(keep)
        return (keep + [a for a in first + rest if a not in kept])[:limit]

    def coverage(self, platform: str, day: date, max_age_days: int = 60, limit: int = 600,
                 origin_max_rank: int = 50) -> dict[str, Any]:
        """Ce que la vérification de disponibilité couvre aujourd'hui (pour « radar watchlist »)."""
        first, rest = self._ordered(platform, day, max_age_days, origin_max_rank)
        checked = (first + rest)[:limit]
        apps = self.data["apps"].get(platform, {})
        others = set(rest)
        last_rest = [k for k in checked if k in others]
        return {
            "suivies": len(apps),
            "recentes": len(first) + len(rest),
            "prioritaires": len(first),
            "prioritaires_non_verifiees": max(0, len(first) - limit),
            "verifiees": len(checked),
            "rang_limite": apps[last_rest[-1]].get("best_rank") if last_rest else None,
        }


def _term_id(item: Any, filename: str) -> str:
    tid = item.get("id") if isinstance(item, dict) else None
    if not isinstance(tid, str) or not tid.strip():
        raise settings.ErreurConfig(f"{filename} : un terme n'a pas d'identifiant (ligne « id = \"...\" » manquante).")
    return tid.strip()


def terms_overview() -> dict[str, Any]:
    """Termes interrogés, dans l'ordre, et d'où ils viennent.

    {"termes": [...], "valides": [ids de vos termes], "graines": [ids des graines interrogées],
     "retires": [ids de graines que vous avez retirées], "en_attente": [ids proposés, pas encore validés]}
    """
    user = settings.load("terms").get("term", [])
    seeds = settings.load("seeds").get("term", [])
    mine: dict[str, dict[str, Any]] = {}
    retired: set[str] = set()
    pending: list[str] = []
    for item in user:
        tid = _term_id(item, "terms.toml")
        status = str(item.get("status", "validated")).strip().lower()
        if status in QUERIED:
            mine[tid] = item
            retired.discard(tid)
        elif status in RETIRED:
            retired.add(tid)
            mine.pop(tid, None)
        else:
            pending.append(tid)
    terms = list(mine.values())
    seen = set(mine)
    seed_ids: list[str] = []
    removed: list[str] = []
    for item in seeds:
        tid = _term_id(item, "seeds.toml")
        if item.get("status", "seed") not in QUERIED or tid in seen:
            continue
        seen.add(tid)
        if tid in retired:
            removed.append(tid)
            continue
        seed_ids.append(tid)
        terms.append(item)
    return {"termes": terms, "valides": list(mine), "graines": seed_ids, "retires": removed,
            "en_attente": [t for t in pending if t not in seen]}


def load_terms() -> list[dict[str, Any]]:
    """Termes à interroger, dans l'ordre où le plafond les garde : vos termes validés, puis vos repérages suivis
    qui ont leurs variantes en, fr et ary (« radar saisie --suivre »), puis les graines du plugin que vous
    n'avez pas retirées. Le plafond coupe par la fin : des graines, pas vos choix."""
    from .saisie import termes_suivis

    over = terms_overview()
    terms = over["termes"]
    mine, seeds = terms[:len(over["valides"])], terms[len(over["valides"]):]
    seen = {t.get("id") for t in mine}
    followed = [t for t in termes_suivis() if t["id"] not in seen]
    seen |= {t["id"] for t in followed}
    return mine + followed + [t for t in seeds if t.get("id") not in seen]
