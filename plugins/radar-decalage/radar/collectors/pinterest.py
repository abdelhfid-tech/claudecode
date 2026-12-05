"""Pinterest : mots-clés en forte croissance en France (API Pinterest v5, Trends).

FR est une région à part entière ; le Maroc n'existe que dans le groupe « IL+NG+PK+ZA+TR+MA », en accès
limité (erreur possible) : il n'est pas interrogé par défaut. Pas d'historique côté Pinterest : le
radar garde chaque semaine ce qu'il lit, et c'est ce relevé qui fait l'historique.

Il faut un compte Pinterest professionnel et une application approuvée (accès « Trial » : 1 000
requêtes par jour). Jeton OAuth (portée user_accounts:read) : il expire au bout de 30 jours.
  - Session dans le cloud : secret réseau (hôte api.pinterest.com, Authorization: Bearer), à renouveler.
  - Serveur : RADAR_PINTEREST_TOKEN, ou bien RADAR_PINTEREST_CLIENT_ID, RADAR_PINTEREST_CLIENT_SECRET et
    RADAR_PINTEREST_REFRESH_TOKEN (valable 60 jours, prolongé à chaque usage) : le jeton est alors
    renouvelé à chaque passage, gardé en mémoire et jamais écrit.
"""

from __future__ import annotations

import base64
from typing import Any
from urllib.parse import quote, urlencode

from ..storage import make_record
from .api import bearer, entier, erreur, lire_json, normal, secret
from .base import Collector, Context, Result

HOST = "api.pinterest.com"
URL = f"https://{HOST}/v5/trends/keywords/{{region}}/top/{{type}}"
OAUTH = f"https://{HOST}/v5/oauth/token"


def jeton_renouvele(ctx: Context, cfg: dict[str, Any]) -> tuple[dict[str, str], str | None]:
    """En-tête Bearer obtenu avec le jeton de renouvellement, si les trois variables existent."""
    cid = secret(cfg.get("client_id_env", "RADAR_PINTEREST_CLIENT_ID"))
    csec = secret(cfg.get("client_secret_env", "RADAR_PINTEREST_CLIENT_SECRET"))
    refresh = secret(cfg.get("refresh_env", "RADAR_PINTEREST_REFRESH_TOKEN"))
    if not (cid and csec and refresh):
        return {}, None
    auth = base64.b64encode(f"{cid}:{csec}".encode()).decode()
    body = urlencode({"grant_type": "refresh_token", "refresh_token": refresh}).encode()
    r = ctx.client.request(OAUTH, data=body, method="POST",
                           headers={"Authorization": f"Basic {auth}", "Content-Type": "application/x-www-form-urlencoded"})
    token = (lire_json(r) or {}).get("access_token") if r.ok else None
    if not token:
        return {}, f"renouvellement du jeton refusé ({r.status or r.error})"
    return {"Authorization": f"Bearer {token}"}, None


def lignes(data: Any) -> list[dict[str, Any]] | None:
    trends = data.get("trends") if isinstance(data, dict) else None
    return [t for t in trends if isinstance(t, dict) and t.get("keyword")] if isinstance(trends, list) else None


class PinterestTendances(Collector):
    name = "pinterest_tendances"
    family = "social"
    cadence = "weekly"
    hosts = (HOST,)

    def collect(self, ctx: Context) -> Result:
        res = Result()
        cfg = ctx.source_config
        env = cfg.get("jeton_env", "RADAR_PINTEREST_TOKEN")
        headers, why = jeton_renouvele(ctx, cfg)
        if why:
            res.unit(False, why)
        headers = headers or bearer(env)
        limit = max(1, min(int(cfg.get("limit", 50)), 50))
        for region in [r for r in cfg.get("regions", ["FR"]) if ctx.zone_ok(r.split("+")[0])]:
            for ttype in cfg.get("types", ["growing"]):
                for interet in cfg.get("interets", ["home_decor", "beauty", "design"]):
                    q = urlencode({"interests": interet, "limit": limit})
                    r = ctx.client.request(f"{URL.format(region=quote(region, safe='+'), type=ttype)}?{q}",
                                           headers=headers)
                    label = f"{region} {ttype} {interet}"
                    if not r.ok:
                        res.unit(False, f"{label} : {erreur(r, HOST, env)}")
                        if r.status in (401, 403):
                            return res
                        continue
                    rows = lignes(lire_json(r))
                    if rows is None:
                        res.unit(False, f"{label} : réponse illisible")
                        continue
                    res.unit(True)
                    for rank, t in enumerate(rows, start=1):
                        serie = t.get("time_series") or {}
                        points = [entier(serie[k]) for k in sorted(serie)][-12:] if isinstance(serie, dict) else []
                        res.records.append(make_record(
                            self.name, region, "tendance", f"q:{normal(t['keyword'])}", entier(t.get("pct_growth_mom")),
                            {"type": ttype, "interet": interet, "rang": rank, "semaine_pct": entier(t.get("pct_growth_wow")),
                             "mois_pct": entier(t.get("pct_growth_mom")), "annee_pct": entier(t.get("pct_growth_yoy")),
                             "serie": points}, ts=ctx.now))
        return res
