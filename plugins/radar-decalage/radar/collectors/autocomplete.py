"""Autocomplétion Google, YouTube et Amazon, par pays et par langue.

Seul capteur fin de présence locale au Maroc (« labubu prix maroc ») : il n'a
pas d'historique, il est donc historisé dès le premier jour. Les requêtes sont
plafonnées par exécution ; celles qui dépassent le plafond ne sont pas envoyées,
mais leur nombre et leurs termes sont notés dans le journal (« non_envoyees »).

Une même requête (moteur, langue d'affichage, pays, texte) n'est envoyée qu'une
fois : quand deux variantes sont identiques (darija et français, par exemple),
la réponse est rattachée aux deux.

robots.txt : suggestqueries.google.com n'en publie pas (404, donc autorisé) ;
completion.amazon.* interdit tout (« Disallow: / ») : aucun couple Amazon n'est
configuré par défaut, et le client refuserait de toute façon ces adresses.
"""

from __future__ import annotations

import json
from typing import Any
from urllib.parse import quote

from ..storage import make_record
from .base import Collector, Context, Result

GOOGLE = "https://suggestqueries.google.com/complete/search?client=firefox&hl={hl}&gl={gl}&q={q}"
YOUTUBE = "https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&hl={hl}&gl={gl}&q={q}"
AMAZON = "https://completion.amazon.{tld}/api/2017/suggestions?mid={mid}&alias=aps&prefix={q}"

AMAZON_MARKETS = {  # identifiants de place de marché publics d'Amazon
    "com": "ATVPDKIKX0DER", "fr": "A13V1IB3VIYZZH", "de": "A1PA6795UKMFR9", "es": "A1RKKUPIHCS9HS",
    "it": "APJ6JRA9NG5V4", "co.uk": "A1F83G8C2ARO7P", "ca": "A2EUQ1WTGCTBG2",
}


def parse_google(payload: Any) -> list[str]:
    if isinstance(payload, list) and len(payload) > 1 and isinstance(payload[1], list):
        return [s for s in payload[1] if isinstance(s, str)]
    raise ValueError("format inattendu")


def parse_amazon(payload: Any) -> list[str]:
    if isinstance(payload, dict) and isinstance(payload.get("suggestions"), list):
        return [s.get("value", "") for s in payload["suggestions"] if isinstance(s, dict) and s.get("value")]
    raise ValueError("format inattendu")


def _query_key(pair: dict[str, Any], variant: str) -> tuple:
    return (pair["engine"], pair.get("hl"), pair.get("gl"), pair.get("amazon"), " ".join(variant.lower().split()))


def plan(terms: list[dict[str, Any]], pairs: list[dict[str, Any]],
         max_queries: int) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Croise termes et couples (moteur, pays, langue), dans l'ordre des termes.

    Renvoie (requêtes à envoyer, requêtes laissées de côté par le plafond). Un terme sans
    variante dans la langue demandée est ignoré pour ce couple : pas de traduction implicite
    (les variantes en darija sont validées par un humain). Une requête identique à une
    requête déjà prévue n'est pas répétée : elle est rattachée à celle-ci (champ « also »).
    """
    queries: list[dict[str, Any]] = []
    overflow: list[dict[str, Any]] = []
    planned: dict[tuple, dict[str, Any]] = {}
    left_out: set[tuple] = set()
    for term in terms:
        for pair in pairs:
            for variant in term.get(pair["lang"], []) or []:
                key = _query_key(pair, variant)
                if key in planned:
                    planned[key].setdefault("also", []).append(
                        {"term": term["id"], "lang": pair["lang"], "zone": pair["zone"]})
                    continue
                q = {"term": term["id"], "query": variant, **pair}
                if len(queries) >= max_queries:
                    if key not in left_out:
                        left_out.add(key)
                        overflow.append(q)
                    continue
                planned[key] = q
                queries.append(q)
    return queries, overflow


def plan_queries(terms: list[dict[str, Any]], pairs: list[dict[str, Any]], max_queries: int) -> list[dict[str, Any]]:
    """Requêtes à envoyer, sans dépasser le plafond (voir plan)."""
    return plan(terms, pairs, max_queries)[0]


class Autocomplete(Collector):
    name = "autocomplete"
    family = "search"
    uses_terms = True
    hosts = ("suggestqueries.google.com",)

    def planned_hosts(self, source_config: dict[str, Any]) -> set[str]:
        amazon = {f"completion.amazon.{p.get('amazon')}" for p in source_config.get("pairs", [])
                  if p.get("engine") == "amazon" and p.get("amazon")}
        return set(self.hosts) | amazon

    def collect(self, ctx: Context) -> Result:
        res = Result()
        cfg = ctx.source_config
        pairs = [p for p in cfg.get("pairs", []) if ctx.zone_ok(p["zone"])]
        queries, overflow = plan(ctx.terms, pairs, int(cfg.get("max_queries", 300)))
        res.noter_non_envoyees(len(overflow), [q["term"] for q in overflow])
        for q in queries:
            engine = q["engine"]
            if engine == "amazon":
                tld = q.get("amazon")
                if tld not in AMAZON_MARKETS:
                    res.unit(False, f"amazon {q['zone']} : place de marché inconnue « {tld} »")
                    continue
                url = AMAZON.format(tld=tld, mid=AMAZON_MARKETS[tld], q=quote(q["query"]))
            else:
                url = (YOUTUBE if engine == "youtube" else GOOGLE).format(hl=q["hl"], gl=q["gl"], q=quote(q["query"]))
            r = ctx.client.request(url)
            label = f"{engine} {q['zone']} {q['lang']} « {q['query']} »"
            if not r.ok:
                res.unit(False, f"{label}: {r.status or r.error}")
                continue
            try:
                payload = json.loads(r.body.decode("utf-8", "replace"))
                suggestions = parse_amazon(payload) if engine == "amazon" else parse_google(payload)
            except (ValueError, TypeError) as exc:
                res.unit(False, f"{label}: illisible ({exc})")
                continue
            res.unit(True)
            for target in [{"term": q["term"], "lang": q["lang"], "zone": q["zone"]}, *q.get("also", [])]:
                res.records.append(make_record(
                    self.name, target["zone"], "suggest", f"term:{target['term']}", suggestions,
                    {"engine": engine, "lang": target["lang"], "query": q["query"], "hl": q.get("hl"),
                     "gl": q.get("gl")}, ts=ctx.now))
        return res
