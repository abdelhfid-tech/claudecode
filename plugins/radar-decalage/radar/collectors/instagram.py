"""Instagram : activité d'une liste de hashtags (API Instagram Graph, recherche de hashtags).

Il faut un compte Instagram professionnel relié à une page Facebook, et une application Meta qui a
l'accès « Instagram Public Content ». Limite de Meta : 30 hashtags différents par période de 7 jours
et par compte ; le réglage max_hashtags reste en dessous.

Gardé, pour chaque hashtag : nombre de publications lues, likes et commentaires cumulés (top et
récentes), hashtags qui l'accompagnent. Les légendes sont lues pour en tirer les hashtags puis
oubliées ; jamais de nom de compte, de lien ni d'identifiant de publication.

Jeton : secret réseau de l'environnement (hôte graph.facebook.com, Authorization: Bearer), ou variable
RADAR_META_TOKEN sur le serveur. L'identifiant du compte professionnel (ig_user_id) se règle dans
<espace>/config/sources.toml, hors du dépôt, ou dans la variable RADAR_IG_USER_ID.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import quote, urlencode

from ..storage import make_record
from .api import bearer, entier, erreur, hashtags, lire_json, plus_frequents, secret
from .base import Collector, Context, Result

HOST = "graph.facebook.com"
VERSION = "v27.0"
CHAMPS = "like_count,comments_count,caption,timestamp,media_type"


def resume(medias: list[dict[str, Any]], tag: str, now: datetime, n_co: int = 10) -> dict[str, Any]:
    likes = [entier(m.get("like_count")) for m in medias]
    comments = [entier(m.get("comments_count")) for m in medias]
    known = sorted(x for x in likes if x is not None)
    week = 0
    for m in medias:
        try:
            t = datetime.fromisoformat(str(m.get("timestamp", "")).replace("+0000", "+00:00"))
        except ValueError:
            continue
        if t.tzinfo is None:
            t = t.replace(tzinfo=timezone.utc)
        if now - t <= timedelta(days=7):
            week += 1
    types: dict[str, int] = {}
    for m in medias:
        k = str(m.get("media_type") or "?").lower()
        types[k] = types.get(k, 0) + 1
    return {"publications": len(medias), "likes": sum(x for x in likes if x is not None),
            "commentaires": sum(x for x in comments if x is not None),
            "mediane_likes": known[len(known) // 2] if known else None, "de_la_semaine": week, "formats": types,
            "co_hashtags": plus_frequents([hashtags(m.get("caption")) for m in medias], n_co, sauf={tag})}


class InstagramHashtags(Collector):
    name = "instagram_hashtags"
    family = "social"
    cadence = "weekly"
    hosts = (HOST,)

    def collect(self, ctx: Context) -> Result:
        res = Result()
        cfg = ctx.source_config
        env = cfg.get("jeton_env", "RADAR_META_TOKEN")
        user = str(cfg.get("ig_user_id") or secret(cfg.get("compte_env", "RADAR_IG_USER_ID")) or "").strip()
        if not user:
            res.unit(False, "ig_user_id manquant : identifiant du compte Instagram professionnel, dans "
                            "<espace>/config/sources.toml ou la variable RADAR_IG_USER_ID")
            return res
        base = f"https://{HOST}/{cfg.get('version', VERSION)}"
        headers = bearer(env)
        tags = [t.lstrip("#").strip().lower() for t in cfg.get("hashtags", []) if isinstance(t, str) and t.strip()]
        plafond = min(int(cfg.get("max_hashtags", 25)), 30)
        tags, reste = list(dict.fromkeys(tags))[:plafond], list(dict.fromkeys(tags))[plafond:]
        res.noter_non_envoyees(len(reste), reste)
        ids = ctx.state.setdefault(self.name, {}).setdefault("ids", {})   # un hashtag déjà cherché garde son id
        for tag in tags:
            hid = ids.get(tag)
            if not hid:
                r = ctx.client.request(f"{base}/ig_hashtag_search?{urlencode({'user_id': user, 'q': tag})}",
                                       headers=headers)
                if not r.ok:
                    res.unit(False, f"#{tag} : {erreur(r, HOST, env)}")
                    if r.status in (401, 403):
                        return res
                    continue
                found = (lire_json(r) or {}).get("data") or []
                if not found or not found[0].get("id"):
                    res.unit(False, f"#{tag} : hashtag introuvable")
                    continue
                hid = ids[tag] = str(found[0]["id"])
            medias: list[dict[str, Any]] = []
            ok = True
            for edge in ("top_media", "recent_media"):
                q = urlencode({"user_id": user, "fields": CHAMPS, "limit": int(cfg.get("limit", 50))})
                r = ctx.client.request(f"{base}/{quote(hid)}/{edge}?{q}", headers=headers)
                if not r.ok:
                    res.unit(False, f"#{tag} {edge} : {erreur(r, HOST, env)}")
                    ok = False
                    if r.status in (401, 403):
                        return res
                    break
                got = (lire_json(r) or {}).get("data") or []
                medias += [m for m in got if isinstance(m, dict)]
                if edge == "recent_media":
                    recent = len(got)
            if not ok:
                continue
            res.unit(True)
            meta = resume(medias, tag, ctx.now, int(cfg.get("co_max", 10)))
            meta["recentes_24h"] = recent          # au plus « limit » : un plancher, pas un total
            res.records.append(make_record(self.name, "monde", "hashtag", f"h:{tag}",
                                           meta["likes"] + meta["commentaires"], meta, ts=ctx.now))
        return res
