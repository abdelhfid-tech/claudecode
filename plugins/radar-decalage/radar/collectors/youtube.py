"""YouTube : vidéos récentes sur vos termes, par pays (API YouTube Data v3, gratuite avec une clé).

Depuis le 21 juillet 2025, le classement « mostPopular » ne contient plus que les classements Musique,
Films et Jeux : il ne dit rien de la maison ou du soin. Le collecteur cherche donc vos termes :
search.list (vidéos publiées depuis 30 jours, triées par vues, en français, visibles dans le pays),
puis videos.list pour leurs compteurs. Quota gratuit : 100 recherches par jour (compteur à part) et
10 000 unités pour le reste ; un passage hebdomadaire de 20 termes × 2 pays tient largement.

Gardé : nombre de vidéos récentes, vues cumulées et médiane, mots-clés qui reviennent, et pour les
5 premières vidéos le titre et les vues. Jamais le nom de la chaîne ni les commentaires.

Clé : secret réseau de l'environnement (hôte youtube.googleapis.com, en-tête X-Goog-Api-Key), ou
variable RADAR_YOUTUBE_KEY sur le serveur.
"""

from __future__ import annotations

from datetime import timedelta
from typing import Any
from urllib.parse import urlencode

from ..storage import iso, make_record
from .api import entier, erreur, hashtags, lire_json, normal, plus_frequents, secret
from .base import Collector, Context, Result
from .dataforseo import mots_a_suivre

HOST = "youtube.googleapis.com"
SEARCH = f"https://{HOST}/youtube/v3/search"
VIDEOS = f"https://{HOST}/youtube/v3/videos"


def mots(item: dict[str, Any]) -> list[str]:
    sn = item.get("snippet") or {}
    tags = [normal(t) for t in (sn.get("tags") or []) if isinstance(t, str)]
    return list(dict.fromkeys(tags + hashtags(sn.get("title")) + hashtags(sn.get("description"))))


def resume(terme: str, videos: list[dict[str, Any]], n_mots: int = 10) -> dict[str, Any]:
    vues = sorted((entier((v.get("statistics") or {}).get("viewCount")) or 0) for v in videos)
    top = sorted(videos, key=lambda v: -(entier((v.get("statistics") or {}).get("viewCount")) or 0))[:5]
    return {"videos": len(videos), "vues": sum(vues), "mediane_vues": vues[len(vues) // 2] if vues else 0,
            "mots": plus_frequents([mots(v) for v in videos], n_mots, sauf={terme}),
            "exemples": [{"titre": ((v.get("snippet") or {}).get("title") or "")[:160],
                          "vues": entier((v.get("statistics") or {}).get("viewCount"))} for v in top]}


class YoutubeTendances(Collector):
    name = "youtube_tendances"
    family = "video"
    cadence = "weekly"
    uses_terms = True
    hosts = (HOST,)

    def collect(self, ctx: Context) -> Result:
        res = Result()
        cfg = ctx.source_config
        env = cfg.get("cle_env", "RADAR_YOUTUBE_KEY")
        key = secret(env)
        headers = {"X-Goog-Api-Key": key} if key else {}
        regions = [r for r in cfg.get("regions", ["FR", "MA"]) if ctx.zone_ok(r)]
        plan = [(r, t) for t in mots_a_suivre(cfg, ctx.terms) for r in regions]
        plafond = min(int(cfg.get("max_recherches", 40)), 90)      # 100 recherches par jour au plus
        plan, reste = plan[:plafond], plan[plafond:]
        res.noter_non_envoyees(len(reste), [t for _, t in reste])
        depuis = iso(ctx.now - timedelta(days=int(cfg.get("jours", 30))))
        for region, terme in plan:
            q = {"part": "snippet", "type": "video", "q": terme, "regionCode": region, "order": "viewCount",
                 "publishedAfter": depuis, "relevanceLanguage": cfg.get("langue", "fr"),
                 "maxResults": max(1, min(int(cfg.get("max_results", 25)), 50))}
            r = ctx.client.request(f"{SEARCH}?{urlencode(q)}", headers=headers)
            label = f"{region} « {terme} »"
            if not r.ok:
                res.unit(False, f"{label} : {erreur(r, HOST, env)}")
                if r.status in (401, 403):
                    return res          # même clé pour tous les appels : inutile d'insister
                continue
            found = (lire_json(r) or {}).get("items")
            if not isinstance(found, list):
                res.unit(False, f"{label} : réponse illisible")
                continue
            ids = [((i.get("id") or {}).get("videoId")) for i in found if isinstance(i, dict)]
            ids = [i for i in ids if i]
            videos: list[dict[str, Any]] = []
            if ids:
                r = ctx.client.request(f"{VIDEOS}?{urlencode({'part': 'snippet,statistics', 'id': ','.join(ids)})}",
                                       headers=headers)
                if not r.ok:
                    res.unit(False, f"{label} (compteurs) : {erreur(r, HOST, env)}")
                    continue
                videos = [v for v in (lire_json(r) or {}).get("items") or [] if isinstance(v, dict)]
            res.unit(True)
            meta = resume(terme, videos, int(cfg.get("mots_max", 10)))
            meta["jours"] = int(cfg.get("jours", 30))
            res.records.append(make_record(self.name, region, "recherche", f"q:{terme}", meta["vues"], meta,
                                           ts=ctx.now))
        return res
