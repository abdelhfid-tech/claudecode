"""Presse métier : ce que les flux de config/medias.toml apportent au contenu réactif et au plan.

Le collecteur « rss_medias » garde un relevé par article (titre, lien, date, rubriques). Ce
module en tire, sans rien écrire :
  - article_candidates() : des candidats « article_metier » au format de radar/reactive.py, pris
    dans la presse des pays en avance (USA, Golfe), filtrés par les mots du métier et par les
    exclusions du contenu réactif. Ils remplacent avantageusement les célébrités des tendances
    du jour. Le module reactive.py (lot E) les ajoute à sa liste s'il le souhaite :
        pool += medias.article_candidates(store, today, patterns=patterns)
  - first_mentions() : date du premier titre qui cite un terme suivi, par zone. C'est une date
    « au plus tard » : la presse parle souvent d'un sujet après les acheteurs.
  - pour_le_plan() : les titres du métier de la semaine, pour le plan du lundi.
"""

from __future__ import annotations

import re
from datetime import date, datetime, timedelta
from typing import Any, Iterable

from . import settings
from .storage import RawStore

SOURCE = "rss_medias"


def load_config() -> dict[str, Any]:
    return settings.load("medias")


def articles(store: RawStore, today: date, days: int = 7) -> list[dict[str, Any]]:
    """Articles relevés ces `days` derniers jours (jour du relevé), un par clé, les plus récents d'abord."""
    seen: dict[str, dict[str, Any]] = {}
    for d in store.days(SOURCE):
        if d > today or d <= today - timedelta(days=days):
            continue
        for r in store.read(SOURCE, d):
            if r.get("kind") == "article":
                seen.setdefault(r["key"], r)
    out = list(seen.values())
    out.sort(key=lambda r: (r["meta"].get("publie") or r["ts"]), reverse=True)
    return out


def _age_days(rec: dict[str, Any], today: date) -> int:
    when = rec["meta"].get("publie") or rec["ts"]
    try:
        return max(0, (today - datetime.fromisoformat(when.replace("Z", "+00:00")).date()).days)
    except ValueError:
        return 0


def article_candidates(store: RawStore, today: date, cfg: dict[str, Any] | None = None,
                       patterns: Iterable[re.Pattern[str]] | None = None) -> list[dict[str, Any]]:
    """Candidats « article_metier » pour le contenu réactif, au format de reactive.build().

    `patterns` : exclusions déjà compilées de reactive.toml ; par défaut, celles du fichier.
    Score : 3,5 pour un article du jour, moins 0,3 par jour d'âge (entre les apps et les
    tendances fortes de Google). La présence en France et au Maroc n'est pas mesurée."""
    cfg = cfg if cfg is not None else load_config()
    cand = cfg.get("candidats", {})
    if patterns is None:
        patterns = [re.compile(p, re.I) for p in settings.load("reactive").get("exclude_patterns", [])]
    patterns = list(patterns)
    keep = [re.compile(m, re.I) for m in cand.get("mots", [])]
    zones = set(cand.get("zones", ["US", "AE"]))
    out = []
    for r in articles(store, today, int(cand.get("jours", 7))):
        title = str(r.get("value") or "")
        if r["zone"] not in zones or not title:
            continue
        if any(p.search(title) for p in patterns):
            continue
        if keep and not any(k.search(title) for k in keep):
            continue
        m = r["meta"]
        age = _age_days(r, today)
        out.append({
            "id": f"article:{r['key']}", "kind": "article_metier", "title": title,
            "signal": {"source": f"Presse métier : {m.get('media', m.get('flux', '?'))}", "publie": m.get("publie"),
                       "theme": m.get("theme", ""), "zone": r["zone"]},
            "presence": {"FR": "non mesurée", "MA": "non mesurée"},
            "context": [m.get("lien", "")] + list(m.get("rubriques", []))[:3],
            "score": round(3.5 - 0.3 * age, 2),
        })
        if len(out) >= int(cand.get("max", 3)):
            break
    return out


def first_mentions(store: RawStore, terms: list[dict[str, Any]], today: date | None = None) -> dict[str, dict[str, str]]:
    """{identifiant du terme: {zone: date du premier titre qui le cite}}, toutes variantes confondues.

    `terms` a le format de watchlist.load_terms() (id, puis variantes en, fr, ar, ary)."""
    pats = {}
    for t in terms:
        variants = [v for lang in ("en", "fr", "ar", "ary") for v in t.get(lang, []) if v]
        if variants:
            pats[t["id"]] = re.compile("|".join(rf"(?<!\w){re.escape(v)}(?!\w)" for v in variants), re.I)
    out: dict[str, dict[str, str]] = {}
    for d in store.days(SOURCE):
        if today is not None and d > today:
            continue
        for r in store.read(SOURCE, d):
            if r.get("kind") != "article":
                continue
            title = str(r.get("value") or "")
            when = (r["meta"].get("publie") or r["ts"])[:10]
            for tid, pat in pats.items():
                if pat.search(title):
                    prev = out.setdefault(tid, {}).get(r["zone"])
                    if prev is None or when < prev:
                        out[tid][r["zone"]] = when
    return out


def pour_le_plan(store: RawStore, today: date, limit: int = 5) -> dict[str, Any]:
    """Titres de la presse métier de la semaine, pour le plan du lundi (fonction pure).

    Renvoie {"articles": [{"titre", "media", "zone", "lien", "publie"}], "flux_suivis": n}."""
    cfg = load_config()
    rows = [{"titre": r["value"], "media": r["meta"].get("media", ""), "zone": r["zone"], "lien": r["meta"].get("lien", ""),
             "publie": (r["meta"].get("publie") or "")[:10]} for r in articles(store, today, 7)]
    return {"articles": rows[:limit], "flux_suivis": sum(1 for f in cfg.get("flux", []) if f.get("enabled", True))}
