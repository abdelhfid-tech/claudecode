"""Aides et freins : dispositifs qui facilitent ou freinent l'arrivée d'un produit, d'un service ou d'un
concept au Maroc ou en France (douane, fiscalité, aides, statuts, zones, réglementation).

Les dispositifs vivent dans config/rules/incitations.toml, datés et sourcés comme les autres règles,
avec un niveau de preuve (F : source officielle lue ; F2 : presse citant la source officielle ;
H : non confirmé). Ce module les charge, les contrôle et les sélectionne pour une initiative.

Affichage court par défaut, lisible sur téléphone : le signe, le titre, puis la phrase utile
(« pour Fès » ou « pour le projet »). Une fiche marocaine parle « pour Fès » (le magasin, les produits),
sauf pour un projet numérique : sa phrase « pour le projet » d'abord, quand elle existe.
Les dispositifs clos ou hors de portée sont rangés à part.
"""

from __future__ import annotations

import argparse
import textwrap
from datetime import date
from typing import Any

from . import settings

SENS = {"facilite", "freine"}
CATEGORIES = {"douane", "fiscalite", "aide", "statut", "zone", "reglementation"}
USAGES = {"produit_importe", "colis_ecommerce", "service_numerique", "concept_franchise", "export_depuis_maroc",
          "artisanat", "commerce_local"}
PAYS = {"MA", "FR", "UE"}
EVIDENCE = {"F", "F2", "E", "H"}
REQUIRED = ("id", "pays", "sens", "categorie", "s_applique_a", "titre", "resume", "as_of", "source", "preuve")
WIDTH = 60

# Ce que chaque usage de modèle (champ « usage » de config/archetypes.toml) fait passer d'un pays à l'autre.
ARCHETYPE_USAGES = {
    "digital": ["service_numerique"],
    "ecommerce": ["produit_importe", "colis_ecommerce"],
    "export": ["export_depuis_maroc", "artisanat", "produit_importe"],
    "concept": ["concept_franchise", "service_numerique"],
    "local": ["commerce_local", "produit_importe", "colis_ecommerce"],
}


def load() -> list[dict[str, Any]]:
    return list(settings.load("rules/incitations").get("dispositif", []))


def a_rechercher(usages: list[str] | None) -> list[str]:
    """Sujets encore à chercher sur source officielle pour ces usages (rien n'y est affirmé)."""
    table = settings.load("rules/incitations").get("a_rechercher", {})
    out: list[str] = []
    for u in usages or []:
        out += [s for s in table.get(u, []) if s not in out]
    return out


def constats(items: list[dict[str, Any]], today: date) -> list[dict[str, Any]]:
    """Champs manquants, valeurs inconnues, doublons, fiches à relire et échéances (voir rules.constat)."""
    from .rules import constat, date_checks

    out, seen = [], set()
    for item in items:
        where = f"incitations:{item.get('id', '?')}"
        nom = item.get("titre") or item.get("id", "?")

        def err(text: str) -> None:
            out.append(constat("erreur", where, nom, f"{where} : {text}"))

        if item.get("id") in seen:
            err("identifiant en double")
        seen.add(item.get("id"))
        for field in REQUIRED:
            if field not in item:
                err(f"champ « {field} » manquant")
        if item.get("pays") not in PAYS:
            err(f"pays « {item.get('pays')} » inconnu")
        if item.get("sens") not in SENS:
            err(f"sens « {item.get('sens')} » inconnu (facilite ou freine)")
        if item.get("categorie") not in CATEGORIES:
            err(f"catégorie « {item.get('categorie')} » inconnue")
        unknown = set(item.get("s_applique_a", [])) - USAGES
        if unknown:
            err(f"usages inconnus {sorted(unknown)}")
        if item.get("preuve") not in EVIDENCE:
            err(f"niveau de preuve inconnu « {item.get('preuve')} »")
        for flag in ("ouvert", "a_portee"):
            if flag in item and not isinstance(item[flag], bool):
                err(f"« {flag} » doit valoir true ou false")
        if item.get("cote", "vendeur") not in {"vendeur", "acheteur"}:
            err(f"côté « {item.get('cote')} » inconnu (vendeur ou acheteur)")
        out += date_checks(where, nom, item, today, item.get("preuve"))  # 120 jours, 60 pour F2 et H
    return out


def check(items: list[dict[str, Any]], today: date) -> list[str]:
    """Champs manquants, valeurs inconnues, doublons, dispositifs à relire et échéances."""
    return [c["texte"] for c in constats(items, today)]


def select(items: list[dict[str, Any]], pays: list[str] | None = None, usages: list[str] | None = None,
           sens: str | None = None) -> list[dict[str, Any]]:
    """Dispositifs d'un pays (UE compte pour la France) et d'un usage, freins d'abord."""
    want = set(pays or [])
    if "FR" in want:
        want.add("UE")
    out = [i for i in items
           if (not want or i.get("pays") in want)
           and (not usages or set(i.get("s_applique_a", [])) & set(usages))
           and (not sens or i.get("sens") == sens)]
    return sorted(out, key=lambda i: (i.get("pays", ""), i.get("sens") != "freine", i.get("categorie", ""), i.get("id", "")))


def _archetypes(cfg: dict[str, Any] | None) -> dict[str, Any]:
    return (cfg if cfg is not None else settings.load("archetypes")).get("archetype", {})


def usages_for(archetype: str, regime: str | None = None, cfg: dict[str, Any] | None = None) -> list[str]:
    """Usages d'un modèle, d'après son champ « usage ».
    Sans usage écrit : service numérique pour un régime de services, vente en ligne sinon."""
    a = _archetypes(cfg).get(archetype, {})
    usage = a.get("usage") or ("digital" if (regime or a.get("regime")) in {"bnc", "bic_presta", "auteur", None}
                               else "ecommerce")
    return list(ARCHETYPE_USAGES.get(usage, ARCHETYPE_USAGES["digital"]))


SELLER_SIDE = {"statut", "aide", "zone"}   # catégories qui ne concernent que le pays où l'on est établi


def side(item: dict[str, Any]) -> str:
    """« vendeur » : la fiche ne vaut que dans le pays du vendeur (statut, aide, impôt de l'entreprise…)."""
    return item.get("cote") or ("vendeur" if item.get("categorie") in SELLER_SIDE else "")


def for_usages(items: list[dict[str, Any]], usages: list[str], buyer_zone: str, seller_zone: str) -> list[dict[str, Any]]:
    """Aides et freins de ces usages, pays de l'acheteur et du vendeur. Une fiche « côté vendeur »
    (statut, aide, impôt de l'entreprise) ne vaut que dans le pays du vendeur."""
    seller = {seller_zone, "UE"} if seller_zone == "FR" else {seller_zone}
    chosen = select(items, pays=sorted({buyer_zone, seller_zone}), usages=usages)
    return [i for i in chosen if side(i) != "vendeur" or i.get("pays") in seller]


def for_initiative(items: list[dict[str, Any]], archetype: str, buyer_zone: str, seller_zone: str,
                   regime: str | None = None, cfg: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    """Aides et freins qui concernent une initiative (voir for_usages)."""
    return for_usages(items, usages_for(archetype, regime, cfg), buyer_zone, seller_zone)


def disponible(item: dict[str, Any]) -> bool:
    """Faux pour un dispositif clos (ouvert = false) ou hors de portée d'un petit projet (a_portee = false)."""
    return item.get("ouvert", True) is not False and item.get("a_portee", True) is not False


PHYSIQUE = {"produit_importe", "colis_ecommerce", "commerce_local", "artisanat"}   # usages du magasin et des produits


def numerique(usages: list[str] | None) -> bool:
    """Vrai pour un projet numérique : un service numérique, sans produit, colis ni commerce sur place."""
    found = set(usages or [])
    return "service_numerique" in found and not found & PHYSIQUE


def _prefer(item: dict[str, Any], usages: list[str] | None = None) -> str:
    """Phrase à montrer d'abord. Fiche marocaine : « pour le projet » pour un projet numérique, « pour Fès »
    sinon ; sans usages connus, ceux de la fiche décident. Autres fiches : « pour le projet »."""
    if item.get("pays") != "MA":
        return "pour_projet"
    return "pour_projet" if numerique(item.get("s_applique_a") if usages is None else usages) else "pour_fes"


def pour_vous(item: dict[str, Any], usages: list[str] | None = None) -> str:
    """La phrase utile d'une fiche pour ces usages (voir _prefer), sinon l'autre ; "" s'il n'y en a aucune.
    Pour un export ou une page : pas de repli sur le résumé."""
    first = _prefer(item, usages)
    return item.get(first) or item.get("pour_fes" if first == "pour_projet" else "pour_projet") or ""


def phrase(item: dict[str, Any], prefer: str = "pour_fes") -> str:
    """La phrase utile : « pour Fès » d'abord (ou « pour le projet »), sinon la première phrase du résumé."""
    other = "pour_projet" if prefer == "pour_fes" else "pour_fes"
    text = item.get(prefer) or item.get(other)
    if not text:
        text = str(item.get("resume", "")).split(". ")[0].rstrip(".") + "."
    return text


def _brief(chosen: list[dict[str, Any]], usages: list[str], n: int) -> list[dict[str, str]]:
    kept = [i for i in chosen if i.get("sens") == "freine" and disponible(i)]
    return [{"id": i["id"], "titre": i["titre"], "phrase": phrase(i, _prefer(i, usages))} for i in kept[:n]]


def freins(items: list[dict[str, Any]], archetype: str, buyer_zone: str, seller_zone: str, n: int = 3,
           cfg: dict[str, Any] | None = None) -> list[dict[str, str]]:
    """Au plus n freins utiles pour une initiative, pour le plan de la semaine : {"id", "titre", "phrase"}."""
    usages = usages_for(archetype, cfg=cfg)
    return _brief(for_usages(items, usages, buyer_zone, seller_zone), usages, n)


def freins_usages(items: list[dict[str, Any]], usages: list[str], buyer_zone: str = "MA", seller_zone: str = "MA",
                  n: int = 3) -> list[dict[str, str]]:
    """Au plus n freins pour des usages donnés, par exemple un produit du radar produits vendu à Fès :
    freins_usages(items, ["produit_importe", "commerce_local"]). Même forme que freins()."""
    return _brief(for_usages(items, usages, buyer_zone, seller_zone), usages, n)


def _wrap(text: str, indent: str, more: str | None = None) -> list[str]:
    from .rules import glue

    return textwrap.wrap(glue(text), WIDTH, initial_indent=indent, subsequent_indent=indent if more is None else more,
                         break_long_words=False, break_on_hyphens=False) or [indent]


def _status(item: dict[str, Any]) -> str:
    if item.get("ouvert") is False:
        return "clos"
    if item.get("a_portee") is False:
        return "hors de portée"
    return ""


def render(items: list[dict[str, Any]], detail: bool = False, a_rechercher: list[str] | None = None,
           usages: list[str] | None = None) -> str:
    """Deux lignes ou plus par dispositif : signe, pays et titre, puis la phrase utile (voir _prefer :
    usages du projet s'ils sont donnés, sinon ceux de chaque fiche).
    detail=True ajoute le résumé, la date de la règle, la preuve et la source."""
    if not items and not a_rechercher:
        return "Aucun dispositif pour ce choix."
    mark = {"facilite": "+", "freine": "−"}
    lines: list[str] = []

    def block(i: dict[str, Any]) -> None:
        state = _status(i)
        head = f"{mark.get(i['sens'], '?')} [{i['pays']}] {i['titre']}" + (f" ({state})" if state else "")
        lines.extend(_wrap(head, "", "  "))
        lines.extend(_wrap(phrase(i, _prefer(i, usages)), "    "))
        if detail:
            lines.extend(_wrap(str(i.get("resume", "")), "    "))
            lines.extend(_wrap(f"Règle : {i.get('date_regle', '?')} · preuve {i['preuve']} · vu le {i.get('as_of')}", "    "))
            lines.extend(f"    Source : {src.strip()}" for src in str(i["source"]).split(" ; "))
        lines.append("")

    open_items = [i for i in items if disponible(i)]
    closed = [i for i in items if not disponible(i)]
    for i in open_items:
        block(i)
    if closed:
        lines.append("Clos ou hors de portée :")
        for i in closed:
            block(i)
    if a_rechercher:
        lines.extend(_wrap("À chercher sur source officielle (rien n'est affirmé ici) : " + ", ".join(a_rechercher) + ".", "", "  "))
    if not detail and items:
        lines.append("Résumé, date et source : ajoutez --detail.")
    return "\n".join(lines).rstrip()


def register(sub) -> None:
    """Ajoute --detail à la commande « incitations » (déclarée dans cli.build_parser)."""
    parser = getattr(sub, "choices", {}).get("incitations")
    if parser is None:
        return
    try:
        parser.add_argument("--detail", action="store_true", help="résumé, date de la règle, preuve et source")
    except argparse.ArgumentError:
        pass  # option déjà déclarée ailleurs
