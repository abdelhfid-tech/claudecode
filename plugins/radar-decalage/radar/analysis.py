"""Premières analyses sur les instantanés : écarts de disponibilité des apps.

Utilisable dès le premier jour : la disponibilité par vitrine ne demande pas
d'historique. Les arrivées datées (première disponibilité par pays) s'ajoutent
au fil des relevés quotidiens.
"""

from __future__ import annotations

import re
from collections import defaultdict
from datetime import date
from typing import Any, Iterable

from .storage import RawStore

# Marchés d'origine des tendances : USA et pays sentinelles, Golfe (Dubaï, Riyad) et Chine (App Store seulement).
ORIGIN_ZONES = ("US", "GB", "CA", "AU", "DE", "JP", "MX", "AE", "SA", "CN")
TARGET_ZONES = ("FR", "BE", "CH", "MA", "DZ", "TN", "SN", "CI")
# Vitrines dont la date de sortie est tronquée à l'ouverture (avril 2020). Relevé du 3 décembre
# 2026 : aucune date antérieure à avril 2020 au Maroc ni en Côte d'Ivoire, alors que le Sénégal,
# l'Algérie et la Tunisie en ont chacun près de 200. Seules MA et CI sont donc tronquées.
TRUNCATED_STOREFRONTS = {"MA", "CI"}
REWARD_APP = re.compile(r"reward|cashback|coupon|\bearn\b|points|gagne|récompense|bons? plans?", re.I)


def latest_day(store: RawStore, source: str, on_or_before: date | None = None) -> date | None:
    days = [d for d in store.days(source) if on_or_before is None or d <= on_or_before]
    return days[-1] if days else None


def availability(records: Iterable[dict[str, Any]]) -> tuple[dict[str, dict[str, int]], dict[str, dict[str, Any]]]:
    """({app: {zone: 0/1}}, {app: méta d'une vitrine à date fiable, la vitrine US de préférence})."""
    avail: dict[str, dict[str, int]] = defaultdict(dict)
    meta: dict[str, dict[str, Any]] = {}

    def priority(zone: str) -> int:
        return 0 if zone == "US" else (2 if zone in TRUNCATED_STOREFRONTS else 1)

    for r in records:
        if r.get("kind") != "availability" or not r["key"].startswith("ios:"):
            continue
        app = r["key"][4:]
        avail[app][r["zone"]] = int(r["value"])
        if r["value"] and r.get("meta"):
            current = meta.get(app)
            if current is None or priority(r["zone"]) < priority(current["meta_zone"]):
                meta[app] = {**r["meta"], "meta_zone": r["zone"]}
    return dict(avail), meta


def chart_ranks(records: Iterable[dict[str, Any]], chart: str = "top-free",
                platform: str = "ios") -> tuple[dict[str, dict[str, int]], dict[str, dict[str, Any]]]:
    ranks: dict[str, dict[str, int]] = defaultdict(dict)
    info: dict[str, dict[str, Any]] = {}
    for r in records:
        if r.get("kind") != "rank" or not r["key"].startswith(platform + ":"):
            continue
        if r.get("meta", {}).get("chart", chart) != chart:
            continue
        app = r["key"].split(":", 1)[1]
        prev = ranks[app].get(r["zone"])
        if prev is None or r["value"] < prev:
            ranks[app][r["zone"]] = r["value"]
        info.setdefault(app, {"name": r["meta"].get("name", ""), "genres": r["meta"].get("genres", []),
                              "artist": r["meta"].get("artist", "")})
    return dict(ranks), info


def age_days(meta: dict[str, Any], today: date) -> int | None:
    """Ancienneté d'après la date de sortie, seulement si elle vient d'une vitrine fiable.

    La date est tronquée à l'ouverture de la vitrine au Maroc et en Côte d'Ivoire
    (avril 2020) : elle n'est pas utilisée quand elle en vient.
    """
    if meta.get("meta_zone") in TRUNCATED_STOREFRONTS or not meta.get("release_date"):
        return None
    try:
        return (today - date.fromisoformat(meta["release_date"])).days
    except ValueError:
        return None


def classify(zones_available: dict[str, int], n_storefronts: int, age: int | None) -> str:
    n_yes = sum(zones_available.values())
    if n_yes <= 2 and age is not None and age > 3 * 365:
        return "nationale établie"  # service local par nature : Walmart, La Poste, opérateurs
    if age is not None and age > 3 * 365:
        return "établie"            # plus une tendance émergente : absence structurelle
    if n_storefronts and n_yes >= 0.8 * n_storefronts:
        return "mondiale"
    if age is None:
        return "âge inconnu"
    if age <= 540:
        return "récente"
    return "intermédiaire"


def big_publisher_patterns() -> list[re.Pattern[str]]:
    """Grands éditeurs et chaînes de magasins (config/editeurs.toml) : pas des « petits éditeurs »."""
    from . import settings

    cfg = settings.load("editeurs")
    return [re.compile(p, re.I) for p in cfg.get("grands", []) + cfg.get("enseignes", [])]


def chain_patterns() -> list[re.Pattern[str]]:
    """Chaînes de magasins (config/editeurs.toml, « enseignes ») : leur app suit leurs magasins, pas une tendance."""
    from . import settings

    return [re.compile(p, re.I) for p in settings.load("editeurs").get("enseignes", [])]


def is_chain(publisher: str, name: str, patterns: list[re.Pattern[str]]) -> bool:
    """App d'une chaîne de magasins, reconnue à l'éditeur ; au nom de l'app (« Lidl Plus ») si l'éditeur manque."""
    text = publisher or name or ""
    return any(p.search(text) for p in patterns)


def is_independent(publisher: str, patterns: list[re.Pattern[str]]) -> bool | None:
    """Petit éditeur (copiable par un indépendant) ; None si l'éditeur est inconnu."""
    if not publisher:
        return None
    return not any(p.search(publisher) for p in patterns)


def gaps(store: RawStore, day: date | None = None, max_origin_rank: int = 50,
         targets: tuple[str, ...] = ("FR", "MA"), include_established: bool = False,
         independent_only: bool = False, relay_origins: tuple[str, ...] = ()) -> list[dict[str, Any]]:
    """Apps fortes dans un marché d'origine, indisponibles dans au moins une cible.

    Par défaut, seules les apps de moins de trois ans (ou d'âge inconnu) sont des
    tendances candidates ; `include_established` ajoute les absences structurelles
    (apps établies), utiles pour les clones localisés. Les services nationaux établis
    et les apps des chaînes de magasins (config/editeurs.toml, « enseignes ») ne sont
    jamais retenus.

    `relay_origins` (par exemple ("FR",) pour la cible MA) : une app classée dans une
    vitrine relais, et disponible là, compte aussi, sans filtre d'âge (couloir France
    vers Maroc). Sa ligne porte alors le champ `relais` ({vitrine: rang}).

    Chaque ligne porte aussi `adopte` ({cible: rang} quand l'app est classée dans la
    cible) et `en_avance` (cibles où l'app est disponible alors qu'elle ne l'est pas
    aux États-Unis).
    """
    d_lookup = latest_day(store, "apple_lookup", day)
    d_charts = latest_day(store, "apple_charts", day)
    if not d_lookup or not d_charts:
        return []
    avail, meta = availability(store.read("apple_lookup", d_lookup))
    previous_days = [d for d in store.days("apple_lookup") if d < d_lookup]
    prev_avail = availability(store.read("apple_lookup", previous_days[-1]))[0] if previous_days else {}
    ranks, info = chart_ranks(store.read("apple_charts", d_charts))
    n_store = max((len(z) for z in avail.values()), default=0)
    today = day or d_lookup
    patterns = big_publisher_patterns()
    chains = chain_patterns()
    rows = []
    for app, zone_avail in avail.items():
        app_ranks = ranks.get(app, {})
        origin = {z: r for z, r in app_ranks.items() if z in ORIGIN_ZONES and r <= max_origin_rank}
        relay = {z: r for z, r in app_ranks.items()
                 if z in relay_origins and r <= max_origin_rank and zone_avail.get(z) == 1}
        if not origin and not relay:
            continue
        missing = [t for t in targets if zone_avail.get(t) == 0]
        if not missing:
            continue
        age = age_days(meta.get(app, {}), today)
        cls = classify(zone_avail, n_store, age)
        if cls == "nationale établie" or (cls == "établie" and not include_established and not relay):
            continue
        best_zone, best_rank = min((origin or relay).items(), key=lambda kv: kv[1])
        name = info.get(app, {}).get("name") or meta.get(app, {}).get("name", "")
        if is_chain(info.get(app, {}).get("artist", ""), name, chains):
            continue   # app d'une chaîne de magasins (Lidl Plus) : absente là où la chaîne n'est pas, rien de plus
        flags = []
        unconfirmed = [t for t in missing if prev_avail.get(app, {}).get(t) != 0]
        if unconfirmed:
            flags.append(f"absence non confirmée ({', '.join(unconfirmed)}) : un seul relevé négatif")
        if sum(zone_avail.values()) == 1:
            flags.append("une seule vitrine : service national ou lancement en cours ?")
        reward = bool(REWARD_APP.search(name))
        if reward:
            flags.append("app à récompenses : rang faussé")
        if relay:
            flags.append("classée en " + ", ".join(f"{z} (n°{r})" for z, r in sorted(relay.items()))
                         + " : couloir relais")
        publisher = info.get(app, {}).get("artist", "")
        independent = is_independent(publisher, patterns)
        if independent_only and not independent:
            continue
        rows.append({
            "app": app, "name": name, "flags": flags, "publisher": publisher, "independent": independent,
            "genres": info.get(app, {}).get("genres", []),
            "best_origin": f"{best_zone} n°{best_rank}", "best_rank": best_rank,
            "available_in": sorted(z for z, v in zone_avail.items() if v),
            "available_count": f"{sum(zone_avail.values())}/{len(zone_avail)}",
            "missing_targets": missing,
            "target_status": {t: ("disponible" if zone_avail.get(t) else "indisponible") for t in TARGET_ZONES
                              if t in zone_avail},
            "age_days": age, "class": cls,
            "adopte": {t: app_ranks[t] for t in TARGET_ZONES if t in app_ranks and zone_avail.get(t)},
            "en_avance": [t for t in TARGET_ZONES if zone_avail.get(t) == 1 and zone_avail.get("US") == 0],
            "relais": relay, "recompenses": reward, "une_seule_vitrine": sum(zone_avail.values()) == 1,
        })
    rows.sort(key=lambda r: (r["best_rank"], r["app"]))
    return rows


def arrivals(store: RawStore, source: str = "apple_lookup", confirm: int = 2) -> dict[tuple[str, str], str]:
    """Première date où chaque (app, vitrine) est disponible après une absence CONFIRMÉE.

    Une absence n'est retenue qu'après `confirm` relevés négatifs consécutifs : une réponse
    vide ou un incident d'un jour ne fabrique pas de fausse « arrivée ». Une app disponible
    dès le premier relevé n'a pas de date d'arrivée (elle est arrivée avant la collecte), et
    une app déjà vue disponible qui revient après un retrait est un retour, pas une arrivée.
    """
    return {(s["key"], s["zone"]): s["date"] for s in switches(store, source, confirm)["confirmees"]}


def switches(store: RawStore, source: str = "apple_lookup", confirm: int = 2,
             until: date | None = None) -> dict[str, list[dict[str, Any]]]:
    """Bascules de « indisponible » à « disponible », par (app, vitrine).

    « confirmees » : après `confirm` relevés négatifs de suite (vraies arrivées datées) ;
    « a_verifier » : après moins de relevés négatifs (incident possible), jamais comptées
    comme arrivées ; « retours » : l'app avait déjà été vue disponible dans cette vitrine,
    puis absente `confirm` relevés de suite (retrait puis retour, pas une arrivée). Une app
    déjà vue disponible, absente un seul relevé, n'est nulle part : c'est un incident.
    Les jours où la vitrine n'a pas été relevée ne coupent pas la série.
    """
    streak: dict[tuple[str, str], int] = {}
    seen_available: set[tuple[str, str]] = set()
    returns: list[dict[str, Any]] = []
    last_neg: dict[tuple[str, str], str] = {}
    confirmed_absent: set[tuple[str, str]] = set()
    confirmed: dict[tuple[str, str], dict[str, Any]] = {}
    unconfirmed: dict[tuple[str, str], dict[str, Any]] = {}
    for d in store.days(source):
        if until is not None and d > until:
            break
        day_values: dict[tuple[str, str], int] = {}
        for r in store.read(source, d):
            if r.get("kind") == "availability":
                day_values[(r["key"], r["zone"])] = int(r["value"])
        for k, v in day_values.items():
            if v == 0:
                streak[k] = streak.get(k, 0) + 1
                last_neg[k] = d.isoformat()
                if streak[k] >= confirm:
                    confirmed_absent.add(k)
                continue
            entry = {"key": k[0], "zone": k[1], "date": d.isoformat(), "absences_avant": streak.get(k, 0),
                     "derniere_absence": last_neg.get(k)}
            if k in seen_available:
                if k in confirmed_absent:
                    returns.append(entry)
            elif k in confirmed_absent and k not in confirmed:
                confirmed[k] = entry
            elif streak.get(k, 0) and k not in confirmed:
                unconfirmed[k] = entry
            seen_available.add(k)
            confirmed_absent.discard(k)
            streak[k] = 0
    order = lambda x: (x["date"], x["key"], x["zone"])  # noqa: E731
    return {"confirmees": sorted(confirmed.values(), key=order),
            "a_verifier": sorted((u for k, u in unconfirmed.items() if k not in confirmed), key=order),
            "retours": sorted(returns, key=order)}


def ranked_without_availability(store: RawStore, day: date | None = None,
                                max_rank: int = 50) -> list[dict[str, Any]]:
    """Apps classées dans un pays d'origine sans aucun relevé de disponibilité au dernier jour.

    La liste de suivi est plafonnée : ces apps échappent à `gaps` sans bruit. On les compte.
    """
    d_lookup = latest_day(store, "apple_lookup", day)
    d_charts = latest_day(store, "apple_charts", day)
    if not d_charts:
        return []
    checked = set()
    if d_lookup:
        checked = {r["key"][4:] for r in store.read("apple_lookup", d_lookup)
                   if r.get("kind") == "availability" and r["key"].startswith("ios:")}
    ranks, info = chart_ranks(store.read("apple_charts", d_charts))
    out = []
    for app, zr in ranks.items():
        origin = {z: r for z, r in zr.items() if z in ORIGIN_ZONES and r <= max_rank}
        if not origin or app in checked:
            continue
        z, r = min(origin.items(), key=lambda kv: kv[1])
        out.append({"app": app, "name": info.get(app, {}).get("name", ""), "best_origin": f"{z} n°{r}",
                    "best_rank": r})
    return sorted(out, key=lambda x: (x["best_rank"], x["app"]))


def render_gaps(rows: list[dict[str, Any]], limit: int = 30) -> str:
    if not rows:
        return "Aucun écart : il faut au moins un relevé des classements et de la disponibilité."
    lines = ["| App | Éditeur | Petit éditeur | Meilleur rang d'origine | Disponible | FR | MA | BE | SN | Âge | Classe | Signalement |",
             "|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for r in rows[:limit]:
        st = r["target_status"]
        age = f"{r['age_days'] // 30} mois" if r["age_days"] is not None else "?"
        small = {True: "oui", False: "non"}.get(r.get("independent"), "?")
        lines.append(f"| {r['name'][:38]} | {r.get('publisher', '')[:28]} | {small} | {r['best_origin']} | "
                     f"{r['available_count']} | {st.get('FR', '?')} | {st.get('MA', '?')} | {st.get('BE', '?')} | "
                     f"{st.get('SN', '?')} | {age} | {r['class']} | {'; '.join(r.get('flags', []))} |")
    if len(rows) > limit:
        rest = len(rows) - limit
        lines.append(f"\n{rest} autre{'s' if rest > 1 else ''} écart{'s' if rest > 1 else ''} "
                     f"non affiché{'s' if rest > 1 else ''}.")
    return "\n".join(lines)
