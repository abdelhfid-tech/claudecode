"""Meta : publicités actives sur vos termes en France (bibliothèque publicitaire, API ads_archive).

Combien de publicités tournent sur un terme, combien d'annonceurs différents, combien ont démarré
cette semaine et ce mois, et leur portée cumulée dans l'UE : beaucoup de nouvelles publicités sur un
produit, c'est des vendeurs qui y croient. Le Maroc n'est pas couvert : hors UE, l'API ne renvoie que
les publicités politiques ou d'enjeu social.

Gardé : des nombres seulement. Jamais le nom ni l'identifiant de la page, ni le texte des annonces.

Accès : confirmer son identité sur Facebook (pièce d'identité), créer une application Meta for
Developers, puis un jeton utilisateur. Jeton : secret réseau (hôte graph.facebook.com, Authorization:
Bearer), ou variable RADAR_META_TOKEN sur le serveur.
"""

from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import urlencode

from ..storage import make_record
from .api import bearer, entier, erreur, lire_json
from .base import Collector, Context, Result
from .dataforseo import mots_a_suivre

HOST = "graph.facebook.com"
VERSION = "v27.0"
CHAMPS = "page_id,ad_delivery_start_time,eu_total_reach"
UE = {"AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT",
      "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE"}


def _date(value: Any) -> datetime | None:
    try:
        d = datetime.fromisoformat(str(value).replace("+0000", "+00:00"))
    except ValueError:
        return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def compter(ads: list[dict[str, Any]], now: datetime, page_pleine: bool) -> dict[str, Any]:
    debuts = [d for d in (_date(a.get("ad_delivery_start_time")) for a in ads) if d]
    reach = [entier(a.get("eu_total_reach")) for a in ads]
    return {"publicites": len(ads), "au_moins": page_pleine,
            "annonceurs": len({a.get("page_id") for a in ads if a.get("page_id")}),
            "nouvelles_7j": sum(1 for d in debuts if now - d <= timedelta(days=7)),
            "nouvelles_30j": sum(1 for d in debuts if now - d <= timedelta(days=30)),
            "portee_ue": sum(x for x in reach if x) or None}


class MetaPublicites(Collector):
    name = "meta_publicites"
    family = "social"
    cadence = "weekly"
    uses_terms = True
    hosts = (HOST,)

    def collect(self, ctx: Context) -> Result:
        res = Result()
        cfg = ctx.source_config
        env = cfg.get("jeton_env", "RADAR_META_TOKEN")
        headers = bearer(env)
        pays = [p for p in cfg.get("pays", ["FR"]) if p in UE and ctx.zone_ok(p)]
        plan = [(p, t) for t in mots_a_suivre(cfg, ctx.terms) for p in pays]
        plafond = int(cfg.get("max_requetes", 30))
        plan, reste = plan[:plafond], plan[plafond:]
        res.noter_non_envoyees(len(reste), [t for _, t in reste])
        limit = int(cfg.get("limit", 200))
        for p, terme in plan:
            q = {"search_terms": terme[:100], "ad_reached_countries": json.dumps([p]), "ad_type": "ALL",
                 "ad_active_status": "ACTIVE", "fields": CHAMPS, "limit": limit}
            r = ctx.client.request(f"https://{HOST}/{cfg.get('version', VERSION)}/ads_archive?{urlencode(q)}",
                                   headers=headers)
            label = f"{p} « {terme} »"
            if not r.ok:
                res.unit(False, f"{label} : {erreur(r, HOST, env)}")
                if r.status in (401, 403):
                    return res
                continue
            data = lire_json(r) or {}
            ads = [a for a in data.get("data") or [] if isinstance(a, dict)]
            if not isinstance(data.get("data"), list):
                res.unit(False, f"{label} : réponse illisible")
                continue
            res.unit(True)
            meta = compter(ads, ctx.now, bool((data.get("paging") or {}).get("next")))
            res.records.append(make_record(self.name, p, "publicites", f"q:{terme}", meta["publicites"], meta,
                                           ts=ctx.now))
        return res
