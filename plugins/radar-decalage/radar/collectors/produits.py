"""Radar produits : ce que l'on veut acheter au Maroc, puis où c'est installé (Casablanca, Fès).

Deux temps, chaque semaine :
  1. découverte : suggestions Google pour « prix a », « prix b »… et « ثمن ا », « ثمن ب »…
     (intention d'achat, en français et en arabe) ; les produits sont extraits et filtrés
     (voitures, or, carburant, médicaments, immobilier, services… écartés, config/produits.toml) ;
  2. localisation : pour les produits les plus cités, « produit + casablanca » et « produit + fès ».

Découverte au Maroc (français, arabe) et dans le Golfe (anglais, arabe : parfum, cadeau…), puis
localisation à Casablanca et Fès. Un produit venu de l'étranger est d'abord cherché « + maroc » : les
villes ne sont interrogées que s'il y a un écho au Maroc (moins de requêtes vides).
Environ 160 requêtes de découverte + 1 à 3 par produit vérifié (45 au plus), une par seconde, sur le
même point d'accès que l'autocomplétion.
"""

from __future__ import annotations

import json
from typing import Any
from urllib.parse import quote

from .. import settings
from ..storage import make_record
from .autocomplete import GOOGLE, parse_google
from .base import Collector, Context, Result


class AutocompleteProduits(Collector):
    name = "autocomplete_produits"
    family = "search"
    cadence = "weekly"
    hosts = ("suggestqueries.google.com",)

    def _ask(self, ctx: Context, res: Result, query: str, hl: str, gl: str = "ma") -> list[str] | None:
        r = ctx.client.request(GOOGLE.format(hl=hl, gl=gl, q=quote(query)))
        if not r.ok:
            res.unit(False, f"google {gl.upper()} « {query} » : {r.status or r.error}")
            return None
        try:
            out = parse_google(json.loads(r.body.decode("utf-8", "replace")))
        except (ValueError, TypeError) as exc:
            res.unit(False, f"google MA « {query} » : illisible ({exc})")
            return None
        res.unit(True)
        return out

    def _check(self, ctx: Context, res: Result, p: dict[str, Any], place: str, word: str) -> list[str] | None:
        q = f"{p['produit']} {word}"
        sugg = self._ask(ctx, res, q, "ar" if p["lang"] == "ar" else "fr")
        if sugg is not None:
            res.records.append(make_record(self.name, "MA", "suggest_product_city", f"produit:{p['cle']}|{place}", sugg,
                                           {"produit": p["produit"], "cle": p["cle"], "lang": p["lang"],
                                            "city": place, "query": q}, ts=ctx.now))
        return sugg

    def collect(self, ctx: Context) -> Result:
        from ..produits import discover, load_config, national_matcher, read, select

        res = Result()
        if not ctx.zone_ok("MA"):
            return res
        cfg = ctx.source_config.get("config") or load_config()
        cities = {c["id"]: c for c in settings.load("sources").get("source", {}).get("autocomplete_villes", {})
                  .get("cities", [])}
        found: list[dict[str, Any]] = []
        for d in cfg.get("discovery", []):
            for letter in d["letters"]:
                q = d["prefix"] + letter
                gl = d.get("gl", "ma")
                sugg = self._ask(ctx, res, q, d["hl"], gl)
                if sugg is None:
                    continue
                origin = d.get("origin", "Maroc")
                res.records.append(make_record(self.name, gl.upper(), "suggest_discovery", f"q:{gl}:{q}", sugg,
                                               {"query": q, "lang": d["lang"], "hl": d["hl"], "origin": origin},
                                               ts=ctx.now))
                found.append({"query": q, "lang": d["lang"], "origin": origin, "gl": gl, "suggestions": sugg})
        national = national_matcher(cfg)
        for p in select(discover(found, cfg), cfg):
            if "Maroc" not in p["origines"]:
                # Venu de l'étranger : d'abord « produit + maroc » ; les villes seulement s'il y a un écho au Maroc.
                word = cfg.get("national_ar", "المغرب") if p["lang"] == "ar" else cfg.get("national_fr", "maroc")
                sugg = self._check(ctx, res, p, "maroc", word)
                if sugg is None or read(p["produit"], f"{p['produit']} {word}", sugg, national).niveau == 0:
                    continue
            for city in cfg.get("cities", []):
                name = cfg.get("city_ar", {}).get(city) if p["lang"] == "ar" else cities.get(city, {}).get("query", city)
                self._check(ctx, res, p, city, name)
        return res
