"""Contrôle de santé par source : relevés manquants, en retard ou incomplets.

Un jour est « bon » pour une source si au moins 90 % de ses unités ont réussi
(une unité = une vitrine, un pays, une requête). Le taux de jours bons se calcule
sur les passages ATTENDUS selon la cadence de la source (chaque jour, ou une fois
par semaine), pas seulement sur les jours où elle a tourné : un relevé manquant
compte comme un mauvais jour. Le jour même n'est pas encore dû.

Champs de chaque ligne de report() (les autres modules les lisent avec .get()) :
  source, libelle, cadence (hourly|daily|weekly),
  dernier_ok        date ISO du dernier relevé complet (jour bon), ou None ;
  jours_sans_releve jours écoulés depuis ce relevé complet ;
  en_retard         plus de 2 jours sans relevé complet (quotidien), plus de 8 (hebdomadaire),
                    plus d'un jour (toutes les 2 heures) ;
  days_observed, days_expected, days_missing, days_good, day_rate, unit_rate ;
  dernier_releve, dernier_releve_bon, dernier_releve_unites : dernier jour où la source a tourné ;
  non_envoyees      requêtes laissées de côté par un plafond au dernier passage ;
  annulee           le dernier passage a été annulé (une autre collecte tournait) ;
  verdict           en retard, pilote en cours, maintenue, à revoir ou à la demande ;
  last_error        dernière erreur de la fenêtre.
Un passage 0/0 sans erreur (rien n'était dû) est neutre ; une source lancée à la demande
(A_LA_DEMANDE : les fiches produits) n'est jamais en retard.
alertes(rows, today) en tire des phrases courtes en français, pour le téléphone.
"""

from __future__ import annotations

from collections import defaultdict
from datetime import date, timedelta
from typing import Any, Iterable

PERIOD_DAYS = {"hourly": 1, "daily": 1, "weekly": 7}
LATE_AFTER_DAYS = {"hourly": 1, "daily": 2, "weekly": 8}
CADENCE_FR = {"hourly": "toutes les 2 heures", "daily": "chaque jour", "weekly": "chaque lundi", "demande": "à la demande"}
MONTHS = ("janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre",
          "novembre", "décembre")
LIBELLES = {
    "apple_charts": "Classements App Store",
    "apple_lookup": "Disponibilité des apps",
    "gtrends_daily": "Tendances Google du jour",
    "autocomplete": "Recherches Google par pays",
    "google_play": "Classements Google Play",
    "wikimedia_country": "Pages Wikipédia par pays",
    "autocomplete_villes": "Relevé ville par ville",
    "autocomplete_produits": "Produits recherchés au Maroc",
    "autocomplete_assortiment": "Assortiment du magasin",
    "veille_verrous": "Veille des règles des plateformes",
    "rss_medias": "Presse métier",
    "autocomplete_fiche": "Fiches produits (à la demande)",
}
# Sources lancées à la demande (« radar fiche ») : pas de passage attendu, donc jamais « en retard ».
A_LA_DEMANDE = frozenset({"autocomplete_fiche"})


def libelle(source: str) -> str:
    return LIBELLES.get(source, source)


def source_settings(sources_cfg: dict[str, Any] | None = None) -> tuple[dict[str, str], set[str]]:
    """({source active: cadence}, {sources coupées}) d'après le registre et sources.toml."""
    from . import settings
    from .collectors import REGISTRY

    cfg = settings.load("sources").get("source", {}) if sources_cfg is None else sources_cfg
    active: dict[str, str] = {}
    off: set[str] = set()
    for cls in REGISTRY:
        c = cfg.get(cls.name, {})
        if c.get("enabled", True):
            active[cls.name] = c.get("cadence", cls.cadence)
        else:
            off.add(cls.name)
    return active, off


def neutre(entry: dict[str, Any]) -> bool:
    """Passage 0/0 sans erreur : rien n'était dû (un flux de presse relevé il y a moins de 20 heures).
    Il ne compte ni comme un bon jour ni comme un échec, et ne crée pas de « jour manquant »."""
    return (not int(entry.get("units_total", 0) or 0) and not entry.get("errors") and not entry.get("annulee"))


def daily_success(entries: Iterable[dict[str, Any]]) -> dict[str, dict[str, dict[str, int]]]:
    """{source: {jour: {"total": n, "ok": m, "runs": r}}}. Les passages neutres (0/0) sont ignorés."""
    out: dict[str, dict[str, dict[str, int]]] = defaultdict(lambda: defaultdict(lambda: {"total": 0, "ok": 0, "runs": 0}))
    for e in entries:
        if neutre(e):
            continue
        day = e["ts"][:10]
        cell = out[e["source"]][day]
        cell["total"] += int(e.get("units_total", 0))
        cell["ok"] += int(e.get("units_ok", 0))
        cell["runs"] += 1
    return out


def _missing(run_days: list[date], today: date, start: date, period: int, origin: date | None) -> int:
    """Passages attendus sans aucun relevé, comptés dans la fenêtre [start, aujourd'hui[.

    Entre deux relevés espacés de N périodes, N - 1 passages manquent ; après le dernier, chaque
    période écoulée avant aujourd'hui en compte un. Une source jamais relevée était attendue
    depuis le premier relevé du radar (`origin`), le jour même pour une source quotidienne.
    """
    def count(slot: date, step: timedelta, until: date) -> int:
        n = 0
        while slot < until:
            if slot >= start:
                n += 1
            slot += step
        return n

    step = timedelta(days=period)
    if not run_days:
        return count(origin - timedelta(days=1) + step, step, today) if origin else 0
    missing = 0
    for a, b in zip(run_days, run_days[1:]):
        gaps = round((b - a).days / period) - 1
        for k in range(1, gaps + 1):
            if a + k * step >= start:
                missing += 1
    return missing + count(run_days[-1] + step, step, today)


def report(entries: list[dict[str, Any]], today: date, days: int = 14, day_threshold: float = 0.9,
           keep_threshold: float = 0.9, cadences: dict[str, str] | None = None,
           inactive: Iterable[str] | None = None) -> list[dict[str, Any]]:
    """Une ligne par source.

    `cadences` : {source active: cadence}. Sans ce paramètre, la cadence et l'état (actif ou coupé)
    sont lus dans sources.toml. Les sources coupées ne sont pas listées ; une source active qui n'a
    jamais tourné l'est dès que le radar a un premier relevé.
    """
    if cadences is None:
        cadences, off = source_settings()
    else:
        off = set(inactive or ())
    start = today - timedelta(days=days - 1)
    start_iso = start.isoformat()
    per = daily_success(entries)
    neutral_days: dict[str, set[str]] = defaultdict(set)
    for e in entries:
        if neutre(e):
            neutral_days[e["source"]].add(e["ts"][:10])
    all_days = sorted({e["ts"][:10] for e in entries})
    origin = date.fromisoformat(all_days[0]) if all_days else None
    if origin is None:
        return []
    last_error: dict[str, str] = {}
    last_entry: dict[str, dict[str, Any]] = {}
    for e in sorted(entries, key=lambda x: x["ts"]):
        if e["ts"][:10] >= start_iso and e.get("errors"):
            last_error[e["source"]] = e["errors"][-1]
        last_entry[e["source"]] = e
    in_window = {s for s, cells in per.items() if any(d >= start_iso for d in cells)}
    in_window |= {s for s, ds in neutral_days.items() if any(d >= start_iso for d in ds)}
    sources = sorted((set(cadences) | in_window) - set(off))
    rows = []
    for source in sources:
        cadence = "demande" if source in A_LA_DEMANDE else cadences.get(source, "daily")
        period = PERIOD_DAYS.get(cadence, 1)
        cells = per.get(source, {})

        def good(cell: dict[str, int]) -> bool:
            return cell["total"] > 0 and cell["ok"] / cell["total"] >= day_threshold

        # Un jour de passages neutres compte comme un passage (pas de « jour manquant »), pas comme un relevé.
        run_days = [date.fromisoformat(d) for d in sorted(set(cells) | neutral_days.get(source, set()))]
        window = {d: c for d, c in cells.items() if d >= start_iso}
        observed = len(window)
        n_good = sum(1 for c in window.values() if good(c))
        missing = 0 if source in A_LA_DEMANDE else _missing(run_days, today, start, period, origin)
        expected = observed + missing
        units_total = sum(c["total"] for c in window.values())
        units_ok = sum(c["ok"] for c in window.values())
        ok_days = [d for d in sorted(cells) if good(cells[d])]
        dernier_ok = ok_days[-1] if ok_days else None
        first_day = run_days[0] if run_days else origin
        if dernier_ok:
            idle = (today - date.fromisoformat(dernier_ok)).days
        else:
            idle = (today - first_day).days + 1
        on_demand = source in A_LA_DEMANDE
        late = not on_demand and idle > LATE_AFTER_DAYS.get(cadence, 2)
        rate = n_good / expected if expected else 0.0
        if on_demand:
            verdict = "à la demande"
        elif late:
            verdict = "en retard"
        elif first_day > start:
            verdict = "pilote en cours"
        else:
            verdict = "maintenue" if rate >= keep_threshold else "à revoir"
        last_day = max(cells) if cells else None   # dernier vrai relevé (un passage neutre n'en est pas un)
        last = last_entry.get(source, {})
        rows.append({
            "source": source,
            "libelle": libelle(source),
            "cadence": cadence,
            "dernier_ok": dernier_ok,
            "jours_sans_releve": idle,
            "en_retard": late,
            "days_observed": observed,
            "days_expected": expected,
            "days_missing": missing,
            "days_good": n_good,
            "day_rate": round(rate, 3),
            "unit_rate": round(units_ok / units_total, 3) if units_total else 0.0,
            "dernier_releve": last_day,
            "dernier_releve_bon": bool(last_day and good(cells[last_day])),
            "dernier_releve_unites": f"{cells[last_day]['ok']}/{cells[last_day]['total']}" if last_day else "",
            "non_envoyees": int((last.get("non_envoyees") or {}).get("nombre", 0)),
            "annulee": bool(last.get("annulee")),
            "verdict": verdict,
            "last_error": last_error.get(source, ""),
        })
    return rows


def date_fr(iso: str | None, today: date | None = None) -> str:
    """« le 3 décembre », « hier », « aujourd'hui »."""
    if not iso:
        return ""
    d = date.fromisoformat(iso[:10])
    if today is not None and d == today:
        return "aujourd'hui"
    if today is not None and d == today - timedelta(days=1):
        return "hier"
    return f"le {d.day}{'er' if d.day == 1 else ''} {MONTHS[d.month - 1]}"


def alertes(rows: list[dict[str, Any]], today: date) -> list[str]:
    """Phrases courtes en français : seulement ce qui demande une action aujourd'hui.

    Relevé en retard, dernier relevé incomplet ou annulé, requêtes laissées de côté par
    un plafond. Un incident ancien, déjà suivi d'un bon relevé, n'est pas répété.
    """
    out: list[str] = []
    for r in rows:
        name = r.get("libelle") or r.get("source", "?")
        if r.get("en_retard"):
            if r.get("dernier_ok"):
                out.append(f"{name} : aucun relevé complet depuis {r.get('jours_sans_releve', '?')} jours "
                           f"(dernier {date_fr(r['dernier_ok'], today)}).")
            else:
                out.append(f"{name} : aucun relevé complet pour l'instant.")
        elif r.get("dernier_releve") and not r.get("dernier_releve_bon", True):
            when = date_fr(r["dernier_releve"], today)
            if r.get("annulee"):
                out.append(f"{name} : collecte annulée {when}, une autre collecte tournait encore.")
            else:
                out.append(f"{name} : relevé incomplet {when} ({r.get('dernier_releve_unites', '')} réussis).")
        if r.get("non_envoyees"):
            out.append(f"{name} : {r['non_envoyees']} requêtes non envoyées au dernier relevé (plafond atteint).")
    return out


def pour_le_plan(entries: list[dict[str, Any]], today: date, cadences: dict[str, str] | None = None) -> dict[str, Any]:
    """État de la collecte pour le plan de la semaine.

    {"a_jour": bool, "alertes": [phrases], "en_retard": [libellés]}. `entries` vient de
    RunLog(paths.data_dir()).entries() ; `cadences` comme pour report().
    """
    rows = report(entries, today, cadences=cadences)
    lines = alertes(rows, today)
    if not rows:            # aucune collecte enregistrée : rien n'est à jour
        lines = ["Aucune collecte enregistrée pour l'instant : lancez « radar-run collect » sur le serveur."]
    return {"a_jour": bool(rows) and not lines, "alertes": lines,
            "en_retard": [r["libelle"] for r in rows if r["en_retard"]]}
