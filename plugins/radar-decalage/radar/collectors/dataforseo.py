"""Google Trends par DataForSEO (payant) : intérêt sur 90 jours et requêtes montantes, Maroc et France.

Point d'accès « explore/live », 0,011 $ par requête (tarif relevé le 5 décembre 2026) :
  - courbes : jusqu'à 5 mots comparés par requête, une zone par requête ;
  - requêtes montantes et associées : un seul mot par requête (exigence de DataForSEO), pour les
    premiers mots seulement (associees_max par zone).
Le plafond max_requetes borne la dépense de chaque passage hebdomadaire (10 requêtes = 0,11 $) ; ce
qui dépasse est noté « non envoyé » dans le journal, jamais envoyé plus tard en douce.

Zones : MA (2504), FR (2250), et MA-FES (21526, « Fes-Boulemane » : Google Trends garde l'ancien
découpage du Maroc ; peu de volume, souvent vide pour un mot rare).

Identifiants : secret réseau de l'environnement (hôte api.dataforseo.com, authentification Basic avec
le login et le mot de passe d'API, pas ceux du compte), ou variables RADAR_DATAFORSEO_LOGIN et
RADAR_DATAFORSEO_PASSWORD sur le serveur.
"""

from __future__ import annotations

import json
from typing import Any

from ..storage import make_record
from .api import basic, entier, erreur, lire_json, normal
from .base import Collector, Context, Result

URL = "https://api.dataforseo.com/v3/keywords_data/google_trends/explore/live"
HOST = "api.dataforseo.com"
LIEUX = {"MA": 2504, "FR": 2250, "MA-FES": 21526}   # codes de lieu Google Trends (DataForSEO)
PAR_REQUETE = 5                            # mots comparés dans une même requête


def mots_a_suivre(cfg: dict[str, Any], terms: list[dict[str, Any]]) -> list[str]:
    """Mots du réglage d'abord, puis la première variante française (sinon anglaise) des termes suivis."""
    out: dict[str, None] = {}
    for m in cfg.get("mots", []) or []:
        if isinstance(m, str) and m.strip():
            out.setdefault(normal(m), None)
    for t in terms[: int(cfg.get("termes_max", 20))]:
        for lang in ("fr", "en"):
            variants = t.get(lang) or []
            if variants:
                out.setdefault(normal(variants[0]), None)
                break
    return list(out)


def groupes(mots: list[str], n: int = PAR_REQUETE) -> list[list[str]]:
    return [mots[i:i + n] for i in range(0, len(mots), n)]


def pente(values: list[float]) -> float | None:
    """Variation en % des 4 derniers points par rapport aux 4 précédents ; None si trop court ou nul."""
    vals = [v for v in values if isinstance(v, (int, float))]
    if len(vals) < 8:
        return None
    last, before = sum(vals[-4:]) / 4, sum(vals[-8:-4]) / 4
    if before <= 0:
        return None
    return round(100 * (last - before) / before, 1)


def lire(data: Any) -> tuple[list[dict[str, Any]] | None, str | None]:
    """Éléments du premier résultat, ou (None, raison)."""
    if not isinstance(data, dict):
        return None, "réponse illisible"
    if data.get("status_code") not in (20000, None):
        return None, f"erreur {data.get('status_code')} ({str(data.get('status_message', ''))[:80]})"
    tasks = data.get("tasks") or []
    if not tasks or not isinstance(tasks[0], dict):
        return None, "aucune tâche dans la réponse"
    task = tasks[0]
    if task.get("status_code") != 20000:
        return None, f"tâche en erreur {task.get('status_code')} ({str(task.get('status_message', ''))[:80]})"
    result = task.get("result") or []
    if not result or not isinstance(result[0], dict):
        return [], None
    return result[0].get("items") or [], None


def records(items: list[dict[str, Any]], zone: str, source: str, ts) -> list[dict[str, Any]]:
    out = []
    for it in items:
        kind = it.get("type")
        keywords = [normal(k) for k in it.get("keywords") or []]
        if kind == "google_trends_graph":
            points = [p for p in it.get("data") or [] if isinstance(p, dict) and not p.get("missing_data")]
            for i, kw in enumerate(keywords):
                serie = []
                for p in points:
                    vals = p.get("values") or []
                    if i < len(vals) and isinstance(vals[i], (int, float)):
                        serie.append(vals[i])
                if not serie:
                    continue
                out.append(make_record(source, zone, "interet", f"q:{kw}", serie[-1],
                                       {"serie": serie[-13:], "pente_pct": pente(serie), "compare_avec": keywords,
                                        "debut": (points[0].get("date_from") if points else None)}, ts=ts))
        elif kind == "google_trends_queries_list":
            data = it.get("data") or {}
            for genre in ("rising", "top"):
                for rank, q in enumerate(data.get(genre) or [], start=1):
                    if not isinstance(q, dict) or not q.get("query"):
                        continue
                    out.append(make_record(source, zone, "montante" if genre == "rising" else "associee",
                                           f"q:{normal(q['query'])}", entier(q.get("value")),
                                           {"pour": keywords, "rang": rank, "valeur": q.get("value")}, ts=ts))
    return out


class GoogleTrendsDataForSeo(Collector):
    name = "gtrends_dataforseo"
    family = "search"
    cadence = "weekly"
    uses_terms = True
    hosts = (HOST,)

    def collect(self, ctx: Context) -> Result:
        res = Result()
        cfg = ctx.source_config
        env_login = cfg.get("login_env", "RADAR_DATAFORSEO_LOGIN")
        headers = {"Content-Type": "application/json",
                   **basic(env_login, cfg.get("mot_de_passe_env", "RADAR_DATAFORSEO_PASSWORD"))}
        zones = [z for z in cfg.get("zones", ["MA", "FR"]) if z in LIEUX and ctx.zone_ok(z)]
        mots = mots_a_suivre(cfg, ctx.terms)
        n_assoc = int(cfg.get("associees_max", 3))
        plan = [(z, g, "google_trends_graph") for z in zones for g in groupes(mots)]
        plan += [(z, [m], "google_trends_queries_list") for z in zones for m in mots[:n_assoc]]
        plafond = int(cfg.get("max_requetes", 10))
        envoyees, reste = plan[:plafond], plan[plafond:]
        res.noter_non_envoyees(len(reste), [m for _, g, _ in reste for m in g])
        for zone, groupe, item in envoyees:
            body = [{"keywords": groupe, "location_code": LIEUX[zone], "language_code": cfg.get("langue", "fr"),
                     "type": "web", "time_range": cfg.get("periode", "past_90_days"), "item_types": [item]}]
            r = ctx.client.request(URL, data=json.dumps(body).encode(), headers=headers, method="POST")
            label = f"{zone} {', '.join(groupe)}" + (" (associées)" if item != "google_trends_graph" else "")
            if not r.ok:
                res.unit(False, f"{label} : {erreur(r, HOST, env_login)}")
                if r.status in (401, 402, 403):
                    return res
                continue
            items, why = lire(lire_json(r))
            if items is None:
                res.unit(False, f"{label} : {why}")
                continue
            res.unit(True)
            res.records.extend(records(items, zone, self.name, ctx.now))
        return res
