"""Lecture du radar produits : produits recherchés au Maroc, installés à Casablanca, pas encore à Fès.

Une suggestion « prix trottinette électrique maroc » montre que beaucoup de gens cherchent ce
produit au Maroc. La localisation dit où il est déjà vendu et recherché : quand « produit +
casablanca » a des précisions (prix, magasin, adresse) et « produit + fès » n'en a pas alors que
Google y répond, le produit est installé à Casablanca mais pas encore à Fès : c'est le décalage à
exploiter en vente en ligne locale (paiement à la livraison, réseaux sociaux, WhatsApp).

Les produits venus de l'étranger (Dubaï, Riyad) sont d'abord cherchés « + maroc » : sans écho au
Maroc, ils sont « cherchés à l'étranger, pas encore au Maroc » (une idée d'import, pas une vente
locale). Chaque produit est rattaché, quand c'est possible, à une famille utile au magasin (maison,
cadeaux, soin et parfum…) ; un produit sans famille ni risque reconnu est « catégorie inconnue ».

Ce que ce radar ne voit pas : les volumes, les prix pratiqués, le nombre de vendeurs, Avito,
Instagram et les groupes WhatsApp où se fait une grande part du commerce local.
"""

from __future__ import annotations

import re
from datetime import date, timedelta
from typing import Any

from . import settings
from .couverture import run_coverage
from .precisions import Lecture, classify, compile_or_none, norm_u
from .storage import RawStore

SOURCE = "autocomplete_produits"
LEVEL_NAMES = {3: "installé", 2: "en train d'arriver", 1: "à peine", 0: "absent"}
NON_MESURE = "non mesuré"
V_CASA = "Installé à Casablanca, pas encore à Fès"
V_ARRIVE = "Arrive à Casablanca, pas encore à Fès"
V_NON_MESURE = "Cherché à Casablanca, Fès non mesuré"
V_FES = "Déjà recherché à Fès"
V_NATIONAL = "Demande nationale, peu localisée"
V_ETRANGER = "Cherché à l'étranger, pas encore au Maroc"
V_SURVEILLER = "À surveiller"
PRIORITY = {V_CASA: 0, V_ARRIVE: 1, V_NON_MESURE: 2, V_SURVEILLER: 3, V_FES: 4, V_ETRANGER: 5, V_NATIONAL: 6}
REPRISE_JOURS = 14
COUVERTURE_MIN = 0.9

__all__ = ["norm_u", "level", "verdict", "table", "discover", "select", "pour_le_plan"]


def load_config() -> dict[str, Any]:
    return settings.load("produits")


def extract(suggestion: str, cfg: dict[str, Any]) -> str:
    text = norm_u(suggestion)
    for pat in cfg.get("filters", {}).get("strip", []):
        text = re.sub(pat, " ", text)
    return re.sub(r"\s+", " ", text).strip()


def excluded(product: str, cfg: dict[str, Any]) -> bool:
    return any(re.search(p, product) for p in cfg.get("filters", {}).get("exclude", []))


def risks(product: str, cfg: dict[str, Any]) -> list[str]:
    return [r["label"] for r in cfg.get("risks", []) if re.search(r["pattern"], product)]


def family_of(product: str, cfg: dict[str, Any], default: str = "") -> str:
    """Famille du magasin reconnue dans le nom du produit (maison, cadeaux, soin et parfum…), sinon `default`."""
    for name, pat in cfg.get("familles", {}).items():
        if re.search(pat, product):
            return name
    return default


def _entry_id(d: dict[str, Any]) -> str:
    return f"{d.get('gl', 'ma')}:{d['prefix']}"


def discover(found: list[dict[str, Any]], cfg: dict[str, Any]) -> list[dict[str, Any]]:
    """Produits extraits des suggestions de découverte, filtrés, regroupés et classés par fréquence."""
    products: dict[str, dict[str, Any]] = {}
    order = 0
    entries = cfg.get("discovery", [])
    requires = [(d["prefix"], re.compile(d["require"])) for d in entries if d.get("require")]
    for f in found:
        need = next((rx for prefix, rx in requires if f["query"].startswith(prefix)), None)
        entry = next((d for d in entries if f["query"].startswith(d["prefix"])
                      and d.get("gl", "ma") == f.get("gl", d.get("gl", "ma"))), None)
        for s in f["suggestions"]:
            if need is not None and not need.search(norm_u(s)):
                continue
            p = extract(s, cfg)
            if len(p) < 3 or excluded(p, cfg):
                continue
            key = " ".join(p.split()[:3])
            if key not in products:
                products[key] = {"cle": key, "produit": key, "lang": f["lang"], "citations": 0, "exemples": [],
                                 "ordre": order, "origines": set(), "entrees": set(), "famille": ""}
                order += 1
            item = products[key]
            item["citations"] += 1
            item["origines"].add(f.get("origin", "Maroc"))
            if entry is not None:
                item["entrees"].add(_entry_id(entry))
                item["famille"] = item["famille"] or entry.get("famille", "")
            if len(item["exemples"]) < 3:
                item["exemples"].append(s)
    for item in products.values():
        item["famille"] = family_of(item["produit"], cfg, item["famille"])
    return sorted(products.values(), key=lambda x: (-x["citations"], x["ordre"]))


def select(products: list[dict[str, Any]], cfg: dict[str, Any]) -> list[dict[str, Any]]:
    """Produits vérifiés ville par ville : d'abord le quota de chaque entrée de découverte (`quota`),
    pour que les produits du Golfe ou d'une famille du magasin arrivent jusqu'à la vérification,
    puis les plus cités, jusqu'à `top_products`."""
    top = int(cfg.get("top_products", 45))
    chosen: list[dict[str, Any]] = []
    for d in cfg.get("discovery", []):
        quota = int(d.get("quota", 0))
        mine = [p for p in products if _entry_id(d) in p.get("entrees", ()) and p not in chosen][:quota]
        chosen += mine
    chosen += [p for p in products if p not in chosen][: max(top - len(chosen), 0)]
    return chosen


def city_matchers(cfg: dict[str, Any]) -> dict[str, re.Pattern[str]]:
    cities = {c["id"]: c for c in settings.load("sources").get("source", {}).get("autocomplete_villes", {})
              .get("cities", [])}
    out = {}
    for cid in cfg.get("cities", []):
        latin = cities.get(cid, {}).get("match", re.escape(cid))
        arabic = cfg.get("city_ar_match", {}).get(cid)
        out[cid] = re.compile(f"{latin}|{arabic}" if arabic else latin)
    return out


def city_exclusions(cfg: dict[str, Any]) -> dict[str, re.Pattern[str] | None]:
    """Faux amis de chaque ville (la marque de mode Casablanca…), repris du relevé ville par ville."""
    cities = {c["id"]: c for c in settings.load("sources").get("source", {}).get("autocomplete_villes", {})
              .get("cities", [])}
    return {cid: compile_or_none(cities.get(cid, {}).get("exclude")) for cid in cfg.get("cities", [])}


def national_matcher(cfg: dict[str, Any]) -> re.Pattern[str]:
    return re.compile(cfg.get("national_match", r"\b(maroc|morocco)\b|(?<!\w)(?:[وبفل]|لل)?(?:ال)?مغرب(?!\w)"))


def read(product: str, query: str, suggestions: list[str], city_re: re.Pattern[str],
         exclude: re.Pattern[str] | None = None) -> Lecture:
    return classify(product, query, suggestions, city_re, exclude)


def level(product: str, query: str, suggestions: list[str], city_re: re.Pattern[str],
          exclude: re.Pattern[str] | None = None, sauf: re.Pattern[str] | None = None) -> tuple[int, list[str]]:
    """3 : au moins 3 précisions locales ; 2 : 1 ou 2 ; 1 : seule la recherche nue (ou une précision vide) ;
    0 : rien. Voir radar/precisions.py pour ce qui est écarté."""
    lec = classify(product, query, suggestions, city_re, exclude, sauf)
    return lec.niveau, lec.precisions


def verdict(casa: int, fes: int, mesure_fes: bool = True, maroc: int | None = None, foreign: bool = False) -> str:
    """« Installé à Casablanca » exige 3 précisions ; « pas encore à Fès » exige que Google réponde à Fès."""
    if fes >= 2:
        return V_FES
    if casa >= 2 and not mesure_fes:
        return V_NON_MESURE
    if casa >= 3:
        return V_CASA
    if casa == 2:
        return V_ARRIVE
    if foreign and maroc is not None and maroc == 0:
        return V_ETRANGER
    if casa <= 1 and fes <= 1:
        return V_NATIONAL
    return V_SURVEILLER


def latest_day(store: RawStore, day: date | None = None) -> date | None:
    days = [d for d in store.days(SOURCE) if day is None or d <= day]
    return days[-1] if days else None


def _read_day(store: RawStore, d: date) -> tuple[dict[tuple, dict[str, Any]], dict[tuple, tuple]]:
    discovery, checks = {}, {}
    for r in store.read(SOURCE, d):   # plusieurs passages le même jour : le dernier l'emporte
        meta = r.get("meta", {})
        if r.get("kind") == "suggest_discovery":
            discovery[(r.get("zone"), meta.get("query", ""))] = {
                "query": meta.get("query", ""), "lang": meta.get("lang", "fr"), "origin": meta.get("origin", "Maroc"),
                "gl": (r.get("zone") or "MA").lower(), "suggestions": r.get("value") or [], "jour": d.isoformat()}
        elif r.get("kind") == "suggest_product_city":
            checks[(meta.get("cle"), meta.get("city"))] = (meta.get("query", ""), r.get("value") or [], d.isoformat())
    return discovery, checks


def _expected_discovery(cfg: dict[str, Any]) -> set[tuple[str, str]]:
    return {(d.get("gl", "ma").upper(), d["prefix"] + letter) for d in cfg.get("discovery", []) for letter in d["letters"]}


def snapshot(store: RawStore, day: date | None, cfg: dict[str, Any]) -> dict[str, Any]:
    """Dernier relevé, complété requête par requête avec les relevés des 14 jours d'avant.

    Un relevé coupé en route (refus de Google) ne remplace plus le relevé complet de la semaine d'avant.
    """
    d = latest_day(store, day)
    if not d:
        return {"jour": None}
    discovery, checks = _read_day(store, d)
    expected = _expected_discovery(cfg)
    present = len(expected & set(discovery))
    older = [x for x in store.days(SOURCE) if d - timedelta(days=REPRISE_JOURS) <= x < d]
    filled: dict[str, int] = {}
    previous = [_read_day(store, prev) + (prev,) for prev in reversed(older)]
    couverture = run_coverage(store, SOURCE, d)       # d'après le journal : requêtes réussies / tentées
    if couverture is None:
        # Sans journal : une entrée de découverte ajoutée depuis le relevé d'avant ne compte pas.
        asked = (expected & (set(discovery) | set(previous[0][0]))) if previous else expected
        couverture = present / len(asked) if asked else 1.0
    for old_disc, old_checks, prev in previous:
        for k in (expected - set(discovery)) & set(old_disc):
            discovery[k] = old_disc[k]
            filled[prev.isoformat()] = filled.get(prev.isoformat(), 0) + 1
        if couverture < COUVERTURE_MIN:      # vérifications par ville : reprises seulement si le relevé est coupé
            for k in set(old_checks) - set(checks):
                checks[k] = old_checks[k]
                filled[prev.isoformat()] = filled.get(prev.isoformat(), 0) + 1
    warn = None
    if couverture < COUVERTURE_MIN:
        warn = (f"Relevé produits du {d.isoformat()} incomplet ({round(100 * couverture)} %)"
                + "".join(f" ; {n} requêtes reprises du relevé du {k}" for k, n in sorted(filled.items(), reverse=True)) + ".")
    return {"jour": d, "discovery": discovery, "checks": checks, "couverture": round(couverture, 2),
            "reprises": filled, "avertissement": warn}


def table(store: RawStore, day: date | None = None, cfg: dict[str, Any] | None = None,
          snap: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    cfg = cfg if cfg is not None else load_config()
    snap = snap if snap is not None else snapshot(store, day, cfg)
    d = snap["jour"]
    if not d:
        return []
    checks = snap["checks"]
    matchers, excl = city_matchers(cfg), city_exclusions(cfg)
    national = national_matcher(cfg)
    from .scores import load_config as load_scores
    from .scores import product_scores

    scores_cfg = load_scores()       # une seule lecture pour tout le tableau
    rows = []
    for p in discover(list(snap["discovery"].values()), cfg):
        if not any((p["cle"], c) in checks for c in list(matchers) + ["maroc"]):
            continue
        levels, precisions, measured, days = {}, {}, {}, set()
        for cid, cre in matchers.items():
            q, sugg, jour = checks.get((p["cle"], cid), ("", [], None))
            lec = read(p["produit"], q, sugg, cre, excl.get(cid))
            levels[cid], precisions[cid], measured[cid] = lec.niveau, lec.precisions, lec.mesuree
            if jour:
                days.add(jour)
        foreign = any(o != "Maroc" for o in p["origines"]) and "Maroc" not in p["origines"]
        nat_lec = None
        if (p["cle"], "maroc") in checks:
            q, sugg, jour = checks[(p["cle"], "maroc")]
            nat_lec = read(p["produit"], q, sugg, national)
            days.add(jour)
        casa, fes = levels.get("casablanca", 0), levels.get("fes", 0)
        nat = nat_lec.niveau if nat_lec else None

        def label(cid: str) -> str:
            return LEVEL_NAMES[levels.get(cid, 0)] if measured.get(cid) else NON_MESURE

        verdict_txt = verdict(casa, fes, measured.get("fes", False), nat, foreign)
        rows.append({
            "produit": p["produit"], "langue": {"ar": "arabe", "en": "anglais"}.get(p["lang"], "français"),
            "origine": " et ".join(sorted(p["origines"])),
            "citations": p["citations"], "exemple": p["exemples"][0] if p["exemples"] else "",
            "casablanca": label("casablanca"), "niveau_casablanca": casa,
            "fes": label("fes"), "niveau_fes": fes,
            "precisions_casablanca": " ; ".join(precisions.get("casablanca", [])[:4]),
            "precisions_fes": " ; ".join(precisions.get("fes", [])[:4]),
            "verdict": verdict_txt,
            # À saisir à Fès : installé à Casablanca, pas encore à Fès (Fès mesuré). Lu par « produits --fes »,
            # le plan de la semaine et l'export, au lieu de comparer le texte du verdict.
            "a_saisir_fes": verdict_txt == V_CASA,
            "risques": " ; ".join(risks(p["produit"], cfg)), "releve": d.isoformat(),
            # Champs ajoutés : famille du magasin, mesure, écho au Maroc, reprise d'un relevé précédent.
            "famille": p["famille"], "mesure_fes": measured.get("fes", False),
            "mesure_casablanca": measured.get("casablanca", False),
            "niveau_maroc": nat, "maroc": (LEVEL_NAMES[nat] if nat_lec and nat_lec.mesuree else NON_MESURE) if nat_lec else None,
            "repris_du": min(days) if days and min(days) != d.isoformat() else None,
        })
    for r in rows:
        r.update(product_scores(r, scores_cfg))
    return sorted(rows, key=lambda r: (PRIORITY[r["verdict"]], -r["niveau_casablanca"], -r["citations"], r["produit"]))


def pour_le_plan(store: RawStore, today: date, limit: int = 6, cfg: dict[str, Any] | None = None) -> dict[str, Any]:
    """Pour le plan de la semaine (fonction pure, à brancher dans semaine.vision par le lot d'intégration).

    Renvoie :
      - « produits » : installés ou arrivant à Casablanca, pas encore à Fès, sans risque « électronique »
        ni « contrefaçon », les produits d'une famille du magasin d'abord ;
      - « etranger » : cherchés dans le Golfe, pas encore au Maroc (idées d'import) ;
      - « releve », « avertissement » (relevé incomplet) et « ecartes » (nombre de produits risqués retirés).
    `today` sert seulement à ne pas lire un relevé futur.
    """
    cfg = cfg if cfg is not None else load_config()
    snap = snapshot(store, today, cfg)
    rows = table(store, today, cfg, snap=snap)
    snap_warn = snap.get("avertissement") if rows else None
    risky = ("électronique", "contrefaçon")
    near = [r for r in rows if r["verdict"] in (V_CASA, V_ARRIVE)]
    keep = [r for r in near if not any(k in r["risques"] for k in risky)]
    keep.sort(key=lambda r: (not r["famille"], PRIORITY[r["verdict"]], -r["niveau_casablanca"], -r["citations"], r["produit"]))

    def short(r):
        return {"produit": r["produit"], "origine": r["origine"], "famille": r["famille"], "casablanca": r["casablanca"],
                "fes": r["fes"], "verdict": r["verdict"], "risques": r["risques"], "exemple": r["exemple"]}

    return {"releve": rows[0]["releve"] if rows else None, "avertissement": snap_warn,
            "produits": [short(r) for r in keep[:limit]], "ecartes": len(near) - len(keep),
            "etranger": [short(r) for r in rows if r["verdict"] == V_ETRANGER][:limit]}


def render(rows: list[dict[str, Any]]) -> str:
    if not rows:
        return "Aucun relevé produits : lancez « collect --cadence weekly »."
    lines = [f"Relevé du {rows[0]['releve']}",
             f"{'produit':30} {'cherché à':16} {'cit.':>4} {'Casablanca':>18} {'Fès':>18}  verdict / risques"]
    for r in rows:
        fam = f" [{r['famille']}]" if r.get("famille") else ""
        lines.append(f"{r['produit'][:30]:30} {r.get('origine', '')[:16]:16} {r['citations']:>4} {r['casablanca']:>18} {r['fes']:>18}  {r['verdict']}"
                     + fam + (f" / {r['risques']}" if r["risques"] else ""))
    return "\n".join(lines)
