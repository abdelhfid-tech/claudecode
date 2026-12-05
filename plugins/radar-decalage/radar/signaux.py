"""Signaux des réseaux et de Google Trends : ce que les sources par API ont vu, et celles qui restent à brancher.

Jeu « signaux » du tableau de bord, dans cet ordre :
  - une ligne « source » par source par API : branchée ou non, ce qu'il faut pour la brancher,
    dernier relevé ;
  - le rappel TikTok (aucune API) ;
  - les signaux du dernier relevé de chaque source, les plus forts d'abord.
Les ventes Jumia n'y figurent que par leur état : ce sont des données privées.
"""

from __future__ import annotations

from datetime import date
from typing import Any

from . import health, settings
from .storage import RawStore

SOURCES = ["gtrends_dataforseo", "youtube_tendances", "pinterest_tendances", "instagram_hashtags", "meta_publicites",
           "jumia_ventes"]
PRIVEES = {"jumia_ventes"}
POUR_BRANCHER = {
    "youtube_tendances": "clé API YouTube Data (Google Cloud, gratuite)",
    "gtrends_dataforseo": "login et mot de passe d'API DataForSEO (environ 0,50 $ par mois)",
    "instagram_hashtags": "compte Instagram professionnel, application Meta, jeton",
    "pinterest_tendances": "compte Pinterest professionnel, application approuvée, jeton",
    "meta_publicites": "identité confirmée sur Facebook, application Meta, jeton",
    "jumia_ventes": "identifiants Seller Center (Self Authorization)",
}
RAPPEL_TIKTOK = ("TikTok n'ouvre ses tendances à aucune API : chaque lundi, 5 minutes sur son Creative Center "
                 "(France), puis « radar saisie » pour ce qui touche le magasin.")
PAR_SOURCE = 5
INTERETS = {"home_decor": "maison", "beauty": "beauté", "design": "design", "diy_and_crafts": "fait main",
            "event_planning": "fêtes", "wedding": "mariage", "womens_fashion": "mode femme", "gardening": "jardin"}
COLONNES = ["genre", "source", "libelle", "etat", "pour_brancher", "dernier_releve", "zone", "terme", "valeur",
            "unite", "detail", "rang"]


def _ligne(**kw: Any) -> dict[str, Any]:
    return {c: kw.get(c, "") for c in COLONNES}


def _dernier(store: RawStore, source: str) -> tuple[date | None, list[dict[str, Any]]]:
    days = store.days(source)
    if not days:
        return None, []
    return days[-1], list(store.read(source, days[-1]))


def _pct(x: Any) -> str:
    return "" if x is None else f"{x:+g} %"


def signaux_de(source: str, records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Les signaux les plus forts d'un relevé, sous une forme commune (terme, valeur, unité, détail)."""
    out: list[dict[str, Any]] = []
    terme = lambda r: str(r.get("key", "")).split(":", 1)[-1]          # noqa: E731
    if source == "gtrends_dataforseo":
        rising = sorted((r for r in records if r.get("kind") == "montante"), key=lambda r: -(r.get("value") or 0))
        out += [{"zone": r["zone"], "terme": terme(r), "valeur": r.get("value"), "unite": "% de hausse",
                 "detail": "recherche montante liée à « " + ", ".join(r["meta"].get("pour") or []) + " »"} for r in rising]
        pentes = sorted((r for r in records if r.get("kind") == "interet" and r["meta"].get("pente_pct") is not None),
                        key=lambda r: -r["meta"]["pente_pct"])
        out += [{"zone": r["zone"], "terme": terme(r), "valeur": r["meta"]["pente_pct"], "unite": "% sur 4 semaines",
                 "detail": f"intérêt Google actuel {r.get('value')} sur 100"} for r in pentes if r["meta"]["pente_pct"] > 0]
    elif source == "youtube_tendances":
        rows = sorted((r for r in records if r.get("kind") == "recherche"), key=lambda r: -(r.get("value") or 0))
        out += [{"zone": r["zone"], "terme": terme(r), "valeur": r.get("value"), "unite": "vues en 30 jours",
                 "detail": f"{r['meta'].get('videos', 0)} vidéos récentes ; mots : "
                           + ", ".join(m for m, _ in (r["meta"].get("mots") or [])[:4])} for r in rows]
    elif source == "pinterest_tendances":
        rows = sorted((r for r in records if r.get("kind") == "tendance"), key=lambda r: -(r.get("value") or 0))
        out += [{"zone": r["zone"], "terme": terme(r), "valeur": r.get("value"), "unite": "% sur un mois",
                 "detail": f"{INTERETS.get(r['meta'].get('interet', ''), r['meta'].get('interet', ''))}, "
                           f"{_pct(r['meta'].get('semaine_pct'))} sur une semaine"}
                for r in rows]
    elif source == "instagram_hashtags":
        rows = sorted((r for r in records if r.get("kind") == "hashtag"), key=lambda r: -(r.get("value") or 0))
        out += [{"zone": "", "terme": "#" + terme(r), "valeur": r.get("value"), "unite": "likes et commentaires",
                 "detail": f"{r['meta'].get('de_la_semaine', 0)} publications de la semaine ; avec "
                           + ", ".join("#" + h for h, _ in (r["meta"].get("co_hashtags") or [])[:4])} for r in rows]
    elif source == "meta_publicites":
        rows = sorted((r for r in records if r.get("kind") == "publicites"),
                      key=lambda r: (-(r["meta"].get("nouvelles_7j") or 0), -(r.get("value") or 0)))
        out += [{"zone": r["zone"], "terme": terme(r), "valeur": r.get("value"), "unite": "publicités actives",
                 "detail": f"{r['meta'].get('annonceurs', 0)} annonceurs, {r['meta'].get('nouvelles_7j', 0)} nouvelles "
                           "cette semaine" + (" (au moins)" if r["meta"].get("au_moins") else "")} for r in rows]
    return out[:PAR_SOURCE]


def pour_le_tableau(store: RawStore, sources_cfg: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    cfg = settings.load("sources").get("source", {}) if sources_cfg is None else sources_cfg
    etats, signaux = [], []
    for src in SOURCES:
        on = bool(cfg.get(src, {}).get("enabled", False))
        jour, records = _dernier(store, src)
        if not on:
            etat = "à brancher"
        elif jour is None:
            etat = "branchée, pas encore de relevé"
        else:
            etat = "branchée"
        etats.append(_ligne(genre="source", source=src, libelle=health.libelle(src), etat=etat,
                            pour_brancher="" if on else POUR_BRANCHER[src],
                            dernier_releve=jour.isoformat() if jour else ""))
        if src in PRIVEES or not records:
            continue
        for rang, s in enumerate(signaux_de(src, records), start=1):
            signaux.append(_ligne(genre="signal", source=src, libelle=health.libelle(src), dernier_releve=jour.isoformat(),
                                  rang=rang, **s))
    rappel = [_ligne(genre="rappel", source="tiktok", libelle="TikTok", etat="à la main", detail=RAPPEL_TIKTOK)]
    return etats + rappel + signaux
