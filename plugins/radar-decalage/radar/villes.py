"""Lecture ville par ville de l'autocomplétion « terme + ville » (collecteur autocomplete_villes).

Pour chaque sujet et chaque ville : les suggestions qui citent à la fois le sujet et la ville.
La suggestion nue (« padel fès ») montre qu'on cherche le sujet dans la ville ; les précisions
(« padel fès prix », « padel fès réservation ») montrent qu'il y est installé.

Statuts : installée (3 précisions ou plus), en train d'arriver (1 ou 2), à peine (la seule
recherche nue), absente (Google répond pour la ville, rien pour le sujet), non mesurée (aucune
suggestion ne cite la ville : Google ne dit rien, ce n'est pas une absence). Les faux amis sont écartés : « fès » ne compte pas dans
« festival » ou « fessier », et « match fès » ne compte pas pour « matcha ». Une précision vide
(« matcha fes maroc », « fes chatgpt ») vaut la recherche nue ; un mot court du sujet doit être un
mot entier (« agence iam » ne compte pas pour « agence ia ») : voir radar/precisions.py.

Un relevé coupé en route est complété, ville par ville, avec le relevé précédent (champ « repris_du ») ;
une case jamais relevée ou non mesurée s'affiche « ? », jamais « absente ».
"""

from __future__ import annotations

import re
import unicodedata
from datetime import date, timedelta
from typing import Any

from . import settings
from .couverture import run_coverage
from .precisions import classify
from .storage import RawStore

SOURCE = "autocomplete_villes"
NON_MESUREE = "non mesurée"
STATUS_ORDER = {"installée": 3, "en train d'arriver": 2, "à peine": 1, "absente": 0, NON_MESUREE: 0}


def norm(text: str) -> str:
    """Minuscules sans accents, ponctuation remplacée par des espaces."""
    plain = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", plain).strip()


def city_patterns(cities: list[dict[str, Any]]) -> dict[str, re.Pattern[str]]:
    return {c["id"]: re.compile(c["match"], re.I) for c in cities}


def city_exclusions(cities: list[dict[str, Any]]) -> dict[str, re.Pattern[str] | None]:
    """Faux amis propres à une ville (la marque de mode Casablanca, le chanteur Julian Casablancas…)."""
    return {c["id"]: re.compile(c["exclude"], re.I) if c.get("exclude") else None for c in cities}


def local_suggestions(subject: str, city_re: re.Pattern[str], suggestions: list[str],
                      exclude: re.Pattern[str] | None = None) -> list[str]:
    """Suggestions qui citent la ville (mot entier) et chaque mot du sujet.

    « agence immobilière à fès » ne compte pas pour « agence ia », ni « match fès » pour « matcha ».
    """
    local = set(classify(subject, subject, suggestions, city_re, exclude, normalize=norm).locales)
    return [s for s in suggestions if s in local]


def status(subject: str, query: str, local: list[str]) -> tuple[str, list[str]]:
    """Statut d'un sujet dans une ville, à partir de ses suggestions locales (précisions vides écartées)."""
    lec = classify(subject, query, local, re.compile(r"."), normalize=norm)
    names = {3: "installée", 2: "en train d'arriver", 1: "à peine", 0: "absente"}
    return names[lec.niveau], lec.precisions


def latest_day(store: RawStore, day: date | None = None) -> date | None:
    days = [d for d in store.days(SOURCE) if day is None or d <= day]
    return days[-1] if days else None


def _read_day(store: RawStore, d: date) -> dict[tuple[str, str], dict[str, Any]]:
    out = {}
    for r in store.read(SOURCE, d):
        if r.get("kind") == "suggest_city":
            meta = r.get("meta", {})
            out[(meta.get("subject", ""), meta.get("city"))] = {**r, "jour": d.isoformat()}
    return out


def records(store: RawStore, day: date | None = None) -> tuple[date | None, dict[tuple[str, str], dict[str, Any]], str | None]:
    """Dernier relevé, complété case par case avec le relevé précédent quand il a été coupé en route
    (moins de 90 % de requêtes réussies au journal, ou, sans journal, moins de 90 % des cases du
    relevé d'avant). Renvoie aussi l'avertissement à afficher."""
    d = latest_day(store, day)
    if not d:
        return None, {}, None
    seen = _read_day(store, d)
    older = [x for x in store.days(SOURCE) if d - timedelta(days=14) <= x < d]
    if not older:
        return d, seen, None
    prev = _read_day(store, older[-1])
    coverage = run_coverage(store, SOURCE, d)        # d'après le journal d'exécution, s'il existe
    partial = coverage < 0.9 if coverage is not None else len(seen) < 0.9 * len(prev)
    if not prev or not partial:
        return d, seen, None
    filled = 0
    for k, r in prev.items():
        if k not in seen:
            seen[k] = r
            filled += 1
    warn = (f"Relevé ville par ville du {d.isoformat()} incomplet : {len(seen) - filled} cases sur {len(prev)} ; "
            f"{filled} reprises du relevé du {older[-1].isoformat()}.")
    return d, seen, warn


def sujets_coupes(store: RawStore, day: date | None = None) -> dict[str, Any] | None:
    """Sujets laissés de côté par le plafond au dernier relevé ville par ville (journal d'exécution) :
    {"jour", "nombre" (requêtes), "sujets"}, ou None si rien n'a été coupé."""
    from .storage import RunLog

    last = None
    for e in RunLog(store.root).entries():
        when = str(e.get("ts", ""))[:10]
        if e.get("source") == SOURCE and (day is None or when <= day.isoformat()) and not e.get("annulee"):
            last = e
    cut = (last or {}).get("non_envoyees") or {}
    if not cut.get("sujets"):
        return None
    return {"jour": str(last.get("ts", ""))[:10], "nombre": int(cut.get("nombre", 0)), "sujets": list(cut["sujets"])}


def table(store: RawStore, day: date | None = None, cfg: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    """Une ligne par (sujet, ville), au dernier relevé."""
    cfg = cfg if cfg is not None else settings.load("sources").get("source", {}).get(SOURCE, {})
    cities = cfg.get("cities", [])
    pats = city_patterns(cities)
    excl = city_exclusions(cities)
    labels = {c["id"]: c.get("label") or c["id"].capitalize() for c in cities}
    d, seen, warn = records(store, day)
    if not d:
        return []
    names = {3: "installée", 2: "en train d'arriver", 1: "à peine", 0: "absente"}
    rows: dict[tuple[str, str], dict[str, Any]] = {}
    for (subject, city), r in seen.items():
        if city not in pats:
            continue
        meta = r.get("meta", {})
        lec = classify(subject, meta.get("query", ""), r.get("value") or [], pats[city], excl.get(city), normalize=norm)
        st = names[lec.niveau] if lec.mesuree else NON_MESUREE      # niveau 0 dans les deux cas
        rows[(subject, city)] = {
            "sujet": subject, "type": "Métier local" if meta.get("kind") == "metier" else "Tendance",
            "ville": labels.get(city, city), "ville_id": city, "zone": r.get("zone", ""), "statut": st,
            "niveau": STATUS_ORDER[st], "precisions": " ; ".join(lec.precisions[:5]), "nb_precisions": len(lec.precisions),
            "releve": d.isoformat(),
            # Champs ajoutés : Google a-t-il répondu, case reprise d'un relevé précédent, relevé incomplet.
            "mesure": lec.mesuree, "repris_du": r["jour"] if r["jour"] != d.isoformat() else None,
            "avertissement": warn,
        }
    order = {c["id"]: i for i, c in enumerate(cities)}
    return sorted(rows.values(), key=lambda x: (x["type"], x["sujet"], order.get(x["ville_id"], 99)))


def lags(rows: list[dict[str, Any]], leader: str, follower: str) -> list[dict[str, Any]]:
    """Sujets installés dans la ville en avance et pas encore dans l'autre (décalage interne).
    Une ville où Google ne dit rien (non mesurée) n'est pas en retard : on ne sait pas."""
    by = {(r["sujet"], r["ville_id"]): r for r in rows}
    out = []
    for (subject, city), r in by.items():
        if city != leader or r["niveau"] < 3:
            continue
        f = by.get((subject, follower))
        if f and f["niveau"] <= 1 and f.get("mesure", True):
            out.append({"sujet": subject, "avance": r["ville"], "retard": f["ville"],
                        "statut_retard": f["statut"], "precisions_avance": r["precisions"]})
    return sorted(out, key=lambda x: x["sujet"])


def render(rows: list[dict[str, Any]]) -> str:
    if not rows:
        return "Aucun relevé ville par ville : lancez « collect --cadence weekly »."
    cities = list(dict.fromkeys(r["ville"] for r in rows))
    subjects = list(dict.fromkeys((r["type"], r["sujet"]) for r in rows))
    mark = {"installée": "●●●", "en train d'arriver": "●● ", "à peine": "●  ", "absente": "·  ", NON_MESUREE: "?  "}
    by = {(r["sujet"], r["ville"]): r for r in rows}
    lines = [f"Relevé du {rows[0]['releve']} : ●●● installée, ●● en train d'arriver, ● à peine, · absente, "
             "? non mesurée (Google ne dit rien de la ville)",
             f"{'sujet':28}" + "".join(f"{c[:11]:>12}" for c in cities)]
    current = None
    for kind, subject in subjects:
        if kind != current:
            lines.append(f"-- {kind}")
            current = kind
        cells = "".join(f"{mark[by[(subject, c)]['statut']] if (subject, c) in by else '?':>12}" for c in cities)
        lines.append(f"{subject[:28]:28}{cells}")
    return "\n".join(lines)
