"""Autocomplétion Google « terme + ville » : où une tendance est déjà installée, ville par ville.

Une tendance arrive d'abord dans une grande ville (Paris, Casablanca), puis dans les autres
(Lyon, Fès…). Quand Google propose des précisions locales (« padel fès prix », « pilates
reformer casablanca studio »), beaucoup de gens les cherchent : la tendance est installée.
Le même relevé porte sur des métiers locaux (riad, école privée…) pour choisir une cible.

Cadence hebdomadaire (`collect --cadence weekly`) : environ 340 requêtes (48 sujets × 7 villes = 336
au 2026-12-04), une par seconde ; plafond `max_queries` = 350 dans config/sources.toml.
Même point d'accès que l'autocomplétion par pays (suggestqueries.google.com, sans robots.txt).

Plafond (`max_queries`) : les métiers locaux passent avant les tendances, un sujet est relevé dans
toutes les villes ou pas du tout, et ce qui dépasse le plafond est noté comme requêtes non envoyées
(« non_envoyees » du journal : nombre et sujets, nommés par « health », le plan et « radar villes »).
`ignorer` retire des sujets vides partout (réglage de l'espace de travail).
"""

from __future__ import annotations

import json
import re
import unicodedata
from typing import Any
from urllib.parse import quote

from ..storage import make_record
from .autocomplete import GOOGLE, parse_google
from .base import Collector, Context, Result


def slug(text: str) -> str:
    plain = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", plain).strip("-")


def city_subjects(terms: list[dict[str, Any]], trades: list[str], skip: list[str] | tuple[str, ...] = ()) -> list[dict[str, Any]]:
    """Métiers locaux d'abord (cibles du commerce), puis tendances suivies (variante française)."""
    ignored = {slug(x) for x in skip}
    subjects = [{"id": f"metier-{slug(m)}", "label": m, "kind": "metier"} for m in trades]
    subjects += [{"id": t["id"], "label": t["fr"][0], "kind": "tendance"} for t in terms if t.get("fr")]
    return [s for s in subjects if slug(s["label"]) not in ignored and slug(s["id"]) not in ignored]


def plan_city_queries(terms: list[dict[str, Any]], trades: list[str], cities: list[dict[str, Any]],
                      max_queries: int, skip: list[str] | tuple[str, ...] = (),
                      dropped: list[str] | None = None) -> list[dict[str, Any]]:
    """Métiers puis tendances, croisés avec chaque ville, sans dépasser `max_queries`.

    Un sujet est relevé dans toutes les villes ou pas du tout ; les sujets qui ne tiennent pas sous le
    plafond sont ajoutés à `dropped` pour être signalés.
    """
    queries = []
    for sub in city_subjects(terms, trades, skip):
        batch = [{**sub, "city": city["id"], "zone": city["zone"], "gl": city["gl"],
                  "hl": city.get("hl", "fr"), "query": f"{sub['label']} {city['query']}"} for city in cities]
        if len(queries) + len(batch) > max_queries:
            if dropped is not None:
                dropped.append(sub["label"])
            continue
        queries += batch
    return queries


class AutocompleteVilles(Collector):
    name = "autocomplete_villes"
    family = "search"
    cadence = "weekly"
    uses_terms = True
    hosts = ("suggestqueries.google.com",)

    def collect(self, ctx: Context) -> Result:
        res = Result()
        cfg = ctx.source_config
        cities = [c for c in cfg.get("cities", []) if ctx.zone_ok(c["zone"])]
        dropped: list[str] = []
        queries = plan_city_queries(ctx.terms, cfg.get("trades", []), cities, int(cfg.get("max_queries", 350)),
                                    cfg.get("ignorer", []), dropped)
        # Plafond atteint : chaque sujet coupé l'est dans toutes les villes. Noté comme requêtes non envoyées
        # (journal, « health », plan), pas comme une erreur : ce n'est pas une requête en échec.
        res.noter_non_envoyees(len(dropped) * len(cities), dropped)
        for q in queries:
            r = ctx.client.request(GOOGLE.format(hl=q["hl"], gl=q["gl"], q=quote(q["query"])))
            label = f"google {q['city']} « {q['query']} »"
            if not r.ok:
                res.unit(False, f"{label}: {r.status or r.error}")
                continue
            try:
                suggestions = parse_google(json.loads(r.body.decode("utf-8", "replace")))
            except (ValueError, TypeError) as exc:
                res.unit(False, f"{label}: illisible ({exc})")
                continue
            res.unit(True)
            res.records.append(make_record(
                self.name, q["zone"], "suggest_city", f"{q['kind']}:{q['id']}|{q['city']}", suggestions,
                {"city": q["city"], "subject": q["label"], "kind": q["kind"], "query": q["query"]}, ts=ctx.now))
        return res
