"""Calendrier des saisons du commerce : ce qu'il faut commander, et quand.

Les saisons sont dans config/assortiment.toml ([[saison]]). Le calendrier se répète chaque année,
sans date de fin : dates fixes (hiver, Saint-Valentin, rentrée), calendrier hégirien calculé pour les
fêtes religieuses (Ramadan, Aïd, Achoura, Mawlid : toujours « approximatif », un jour d'écart
possible avec l'annonce marocaine), jour de la semaine dans le mois (fête des mères, Black Friday).
`check` signale une saison sans date à venir, sans produit, ou un produit qui cite une saison inconnue.
"""

from __future__ import annotations

import math
import re
from datetime import date, timedelta
from typing import Any

ISLAMIC_EPOCH = 1948439.5     # jour julien du 1er muharram de l'an 1 (calendrier civil)
JOURS = {"lundi": 0, "mardi": 1, "mercredi": 2, "jeudi": 3, "vendredi": 4, "samedi": 5, "dimanche": 6}


def hijri_to_date(year: int, month: int, day: int) -> date:
    """Calendrier hégirien arithmétique : un jour d'écart possible avec l'observation du croissant au Maroc."""
    jd = day + math.ceil(29.5 * (month - 1)) + (year - 1) * 354 + (3 + 11 * year) // 30 + ISLAMIC_EPOCH - 1
    return date.fromordinal(int(jd - 1721424.5))


def hijri_year(day: date) -> int:
    return int((day.toordinal() + 1721424.5 - ISLAMIC_EPOCH) * 30 // 10631) + 1


def _month_day(text: str, year: int) -> date:
    month, day = (int(x) for x in text.split("-"))
    try:
        return date(year, month, day)
    except ValueError:              # 29 février d'une année ordinaire
        return date(year, month, 28)


def _nth_weekday(year: int, rule: dict[str, Any]) -> date:
    """« dernier dimanche de mai » : {mois = 5, jour = "dimanche", rang = -1} ; décalage en jours possible."""
    month, wd, rank = int(rule["mois"]), JOURS[rule["jour"]], int(rule.get("rang", 1))
    if rank > 0:
        first = date(year, month, 1)
        d = first + timedelta(days=(wd - first.weekday()) % 7 + 7 * (rank - 1))
    else:
        last = (date(year + (month == 12), month % 12 + 1, 1) - timedelta(days=1))
        d = last - timedelta(days=(last.weekday() - wd) % 7 + 7 * (-rank - 1))
    return d + timedelta(days=int(rule.get("decalage", 0)))


def occurrences(season: dict[str, Any], around: date) -> list[tuple[date, date, bool]]:
    """Dates (début, fin, approximative) d'une saison autour d'une date (voir _occurrences).

    Une date mal écrite dans les réglages donne un message court en français, jamais une trace Python."""
    try:
        return _occurrences(season, around)
    except (ValueError, KeyError, TypeError, AttributeError) as exc:
        from .settings import ErreurConfig

        name = season.get("label") or season.get("id") or "?"
        raise ErreurConfig(f"Réglages illisibles : assortiment.toml, saison « {name} » : date ou règle mal écrite "
                           f"({exc}). Formats acceptés : debut = \"2027-01-15\", debut = \"12-01\" (chaque année), "
                           "hijri = \"09-01\", nieme = { mois = 5, jour = \"dimanche\", rang = -1 }.") from None


def _occurrences(season: dict[str, Any], around: date) -> list[tuple[date, date, bool]]:
    """Dates (début, fin, approximative) d'une saison autour d'une date.

    Quatre façons de dater une saison dans config/assortiment.toml :
      - debut = "2027-02-08" (date fixe, l'ancienne forme) ;
      - debut = "12-01", fin = "02-28" : chaque année (la fin passe à l'année suivante si besoin) ;
      - hijri = "09-01", jours = 30 : calendrier hégirien calculé (Ramadan, Aïd, Achoura, Mawlid),
        toujours approximatif ; `decalage` en jours pour suivre l'annonce marocaine ;
      - nieme = { mois = 5, jour = "dimanche", rang = -1 } : un jour de la semaine dans le mois ;
      - dates = [{ debut = "…", fin = "…" }, …] : une liste explicite.
    """
    out = []
    if season.get("hijri"):
        month, day = (int(x) for x in season["hijri"].split("-"))
        length, shift = int(season.get("jours", 1)), int(season.get("decalage", 0))
        for hy in range(hijri_year(around) - 1, hijri_year(around) + 2):
            start = hijri_to_date(hy, month, day) + timedelta(days=shift)
            out.append((start, start + timedelta(days=length - 1), True))
    elif season.get("nieme"):
        length = int(season.get("jours", 1))
        for y in (around.year - 1, around.year, around.year + 1):
            start = _nth_weekday(y, season["nieme"])
            out.append((start, start + timedelta(days=length - 1), False))
    elif season.get("dates"):
        for x in season["dates"]:
            start = date.fromisoformat(x["debut"])
            out.append((start, date.fromisoformat(x.get("fin", x["debut"])), False))
    elif len(str(season.get("debut", ""))) == 5:
        for y in (around.year - 1, around.year, around.year + 1):
            start = _month_day(season["debut"], y)
            end = _month_day(season.get("fin", season["debut"]), y)
            if end < start:
                end = _month_day(season["fin"], y + 1)
            out.append((start, end, False))
    elif season.get("debut"):
        start = date.fromisoformat(season["debut"])
        out.append((start, date.fromisoformat(season.get("fin", season["debut"])), False))
    return out


def _dated_label(season: dict[str, Any], start: date) -> str:
    label = season.get("label", season["id"])
    fixed = len(str(season.get("debut", ""))) == 10       # ancienne forme : le libellé porte déjà l'année
    return label if fixed or re.search(r"\d{4}", label) else f"{label} {start.year}"


def seasons_status(cfg: dict[str, Any], today: date, horizon_weeks: int = 14) -> list[dict[str, Any]]:
    """Saisons dont la fenêtre de commande ou la vente approche, avec ce qu'il faut faire maintenant.

    Pour chaque saison : ses dates (voir `occurrences`), `prepa_semaines` (début de la fenêtre de
    commande avant le début) et `commande_semaines` (dernier moment pour commander). Les fêtes
    religieuses sont calculées et marquées approximatives : elles dépendent de l'observation du croissant.
    """
    out: dict[str, dict[str, Any]] = {}
    for s in cfg.get("saison", []):
        for start, end, approx in sorted(occurrences(s, today)):
            window = start - timedelta(weeks=int(s.get("prepa_semaines", 8)))
            deadline = start - timedelta(weeks=int(s.get("commande_semaines", 4)))
            if end < today or window - today > timedelta(weeks=horizon_weeks) or s["id"] in out:
                continue
            if today < window:
                status, action = "à venir", f"fenêtre de commande à partir du {window.isoformat()}"
            elif today < deadline:
                status, action = "commander", f"commander avant le {deadline.isoformat()} ({(deadline - today).days} jours)"
            elif today < start:
                status, action = "trop tard pour commander", "vendre le stock reçu, préparer la vitrine et le digital"
            else:
                status, action = "en cours", f"jusqu'au {end.isoformat()} : profondeur sur les gagnants, rien ne sort"
            out[s["id"]] = {"id": s["id"], "label": _dated_label(s, start), "debut": start.isoformat(), "fin": end.isoformat(),
                            "date_limite_commande": deadline.isoformat(), "statut": status, "action": action,
                            "approximatif": bool(s.get("approximatif") or approx), "note": s.get("note", "")}
    return sorted(out.values(), key=lambda x: x["debut"])


def check(cfg: dict[str, Any], today: date) -> list[str]:
    """Contrôle du calendrier : saison sans date à venir, saison sans produit, produit qui cite une saison inconnue.

    À lire sur la configuration fusionnée : une liste [[saison]] de l'espace de travail remplace toute
    la liste du dépôt.
    """
    problems = []
    ids = {s["id"] for s in cfg.get("saison", [])}
    cited = {sid for fam in cfg.get("famille", []) for c in fam.get("concepts", [])
             for sid in c.get("saisons", fam.get("saisons", []))}
    cited |= {sid for e in cfg.get("ecosysteme", []) for t in e.get("termes", []) if isinstance(t, dict)
              for sid in t.get("saisons", [])}
    for s in cfg.get("saison", []):
        ahead = [start for start, end, _ in occurrences(s, today) + occurrences(s, today + timedelta(days=365))
                 if today <= end and start <= today + timedelta(days=365)]
        if not ahead:
            problems.append(f"Saison « {s.get('label', s['id'])} » : aucune date dans les 12 prochains mois, "
                            "ajoutez la prochaine date dans config/assortiment.toml.")
        if s["id"] not in cited:
            problems.append(f"Saison « {s.get('label', s['id'])} » : aucun produit ne la cite.")
    for sid in sorted(cited - ids):
        problems.append(f"Saison « {sid} » citée par un produit mais absente du calendrier.")
    return problems
