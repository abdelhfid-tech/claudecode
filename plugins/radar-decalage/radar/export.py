"""Export du tableau de bord : les jeux de données que lit la page, et leur manifest.

« radar export DOSSIER » écrit un fichier JSON {rows, meta} par jeu de données, plus
manifest.json (titre, description, date du relevé et nombre de lignes de chaque jeu).
La page (deploy/tableau-de-bord/index.html) ne lit que ces jeux : elle ne recalcule rien.

Règles :
- tout est calculé avant la première écriture : une erreur n'écrit rien ;
- chaque fichier est écrit de façon atomique ; un jeu d'un export précédent qui n'est plus
  produit est retiré, seulement s'il figure dans le manifest précédent ;
- un espace sans relevé donne des jeux vides et un message, jamais une exception ;
- les dates viennent des données ou de --jour, jamais du code ;
- --prive DOSSIER recopie tels quels les jeux privés d'un dossier hors dépôt (tout *.json qui
  contient « rows ») : le code ne connaît pas leur contenu.

Chaque export écrit aussi l'instantané de la semaine (radar/instantane.py) et le jeu
« changements » : ce qui a bougé depuis l'instantané d'une semaine précédente. « radar semaine »
écrit le même instantané le lundi (instantane_de_la_semaine) ; un export d'un jour passé ne
remplace pas un instantané plus récent.

Le tableau de bord suit le plan du lundi : même scénario par défaut (initiatives.SCENARIO_DEFAUT),
mêmes produits en rayon (semaine.rayon_et_en_ligne), même initiative retenue, avec son verdict
sur votre heure.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Callable

from . import achats as achats_mod
from . import descriptions as descriptions_mod
from . import palmares as palmares_mod
from . import signaux as signaux_mod
from . import valise as valise_mod
from . import __version__, analysis, assortiment, demande, health, incitations, initiatives, instantane, paths
from . import produits as produits_mod
from . import reactive, scores, settings
from . import villes as villes_mod
from .rules import load_fiscal
from .storage import RawStore, RunLog, atomic_write

CELLULES = {"FR-MA": "Clients en France, facturés depuis le Maroc", "FR-FR": "Clients en France, facturés depuis la France",
            "MA-MA": "Clients au Maroc"}
SCENARIO_DEFAUT, CELLULE_DEFAUT = initiatives.SCENARIO_DEFAUT, "FR-MA"   # le scénario du plan du lundi
def _source_libelle(source: str) -> str:
    """Le nom d'une source : la même table que le plan de la semaine et « radar sante » (health.LIBELLES)."""
    return health.LIBELLES.get(source) or _lisible(source)


STATUTS = {"non_verifie": "non vérifié", "partiel": "partiel", "restreint": "restreint", "non": "non", "inconnu": "inconnu",
           "interdit": "interdit", "ferme": "fermé", "en_cours": "en cours"}
ROLES = {"magasin": "En rayon", "saison": "Saison", "en_ligne": "En ligne d'abord", "pros": "Professionnels", "vision": "Hors rayon"}
INTENTIONS = {"en_ligne": "en ligne", "gros": "en gros", "personnalise": "personnalisé"}
TYPES_CANDIDATS = {"app": "App", "tendance_recherche": "Tendance Google", "page_wikipedia": "Page Wikipedia",
                   "article_metier": "Presse métier"}
OUI_NON = {True: "oui", False: "non"}
A_SAISIR = produits_mod.verdict(3, 0)   # le texte du verdict vient du module produits, pas d'une copie

# Jeu -> (titre, description, entrées). {ville} et {avance} : villes du relevé assortiment.
JEUX: dict[str, tuple[str, str, str]] = {
    "semaine": ("Cette semaine", "Ce qu'il faut faire cette semaine : commandes, rayon, en ligne, professionnels, initiatives, changements.",
                "radar export : saisons, produits à pousser, professionnels, classement des modèles, changements"),
    "changements": ("Depuis la semaine dernière", "Ce qui a changé depuis l'instantané d'une semaine précédente.",
                    "instantanés hebdomadaires de l'export (<espace>/instantanes)"),
    "a_saisir": ("À saisir à {ville}", "Tendances et produits installés à {avance}, pas encore à {ville}, avec leur raison et leur risque.",
                 "radar villes --decalage et radar produits"),
    "saisons": ("Dates de commande", "Saisons dont la date de commande approche, et ce qu'il faut faire maintenant.",
                "radar semaine : saisons de config/assortiment.toml"),
    "pousser": ("Produits à pousser", "Produits à mettre en avant en magasin et à annoncer en ligne cette semaine.",
                "radar semaine : relevé assortiment"),
    "familles": ("Familles du magasin", "Que faire de chaque famille, et la moyenne de ses trois notes.",
                 "radar assortiment : moyenne des scores des produits de chaque famille"),
    "concepts": ("Produits du magasin", "Chaque produit : niveau de recherche à {ville}, à {avance} et au Maroc, et trois notes sur 100.",
                 "radar assortiment : suggestions Google « produit + ville », en français et en arabe ; radar/scores.py"),
    "pros": ("Professionnels", "Secteurs les plus cherchés à {ville}, le coffret à leur proposer et les recherches liées.",
             "radar semaine : écosystème local, suggestions Google « secteur + ville »"),
    "produits": ("Radar produits", "Produits recherchés au Maroc ou à Dubaï, comparés entre {avance} et {ville}.",
                 "radar produits : suggestions Google « prix … », « ثمن … », « price … », puis « produit + ville »"),
    "incitations": ("Aides et freins", "Dispositifs datés et sourcés : douane, fiscalité, aides, règles (Maroc, France, Union européenne).",
                    "config/rules/incitations.toml"),
    "villes": ("Ville par ville", "Statut de chaque tendance et de chaque métier local, ville par ville.",
               "radar villes : suggestions Google « sujet + ville »"),
    "decalages": ("Décalages entre villes", "Sujets installés dans une ville et à peine ou pas cherchés dans une autre, pour chaque paire de villes.",
                  "radar villes --decalage, toutes les paires"),
    "classement": ("Modèles d'activité", "Classement des modèles d'activité par scénario et par façon de vendre, avec la note du classement sur 100 "
                   "et ses parts (rentabilité, faisabilité, atouts).",
                   "radar initiatives et radar scores modeles, tous les scénarios et toutes les cellules"),
    "libelles": ("Libellés", "Noms lisibles des scénarios, des façons de vendre, des pays d'origine et des sources.",
                 "config/scenarios.toml, config/zones.toml, radar export"),
    "demande": ("Recherches au Maroc", "Suggestions Google au Maroc qui montrent une demande locale.",
                "radar demande : config/demande.toml et règles datées des plateformes"),
    "apps": ("Apps absentes", "Apps fortes dans un pays d'origine, indisponibles en France ou au Maroc.",
             "radar gaps (éditeur et petit éditeur d'après config/editeurs.toml)"),
    "candidats": ("Sujets de posts", "Candidats du jour pour le contenu réactif.", "radar reactive, calculé dans le même export"),
    "sante": ("État du relevé", "Santé de chaque source sur 14 jours : jours observés, jours bons, verdict du pilote.",
              "radar health et journal d'exécution (data/runs)"),
    "achats": ("Achats : Jumia et magasin", "Produits gagnants de la première commande : pièces pour Jumia (tout le Maroc) "
               "et pour le magasin (Fès, retrait sur place), coût, prix, marge, où acheter (Casablanca, Fès, Aubervilliers).",
               "radar achats (config/achats.toml, profil, coûts de l'espace) d'après le relevé assortiment"),
    "valise": ("Dans la valise", "Marchandises à prendre dans l'avion et à déclarer à l'arrivée, dans les deux sens (France → Maroc, "
               "Maroc → France) : gratuité, droit et TVA à l'arrivée, bagage, marge et verdict par produit, puis les étapes.",
               "radar valise (config/valise.toml), signal du relevé villes et assortiment"),
    "signaux": ("Signaux des réseaux", "Google Trends, YouTube, Pinterest, Instagram et publicités Meta : les signaux les plus forts "
                "du dernier relevé, les sources encore à brancher et le rappel TikTok du lundi.",
                "radar collect, sources par API avec clé (gtrends_dataforseo, youtube_tendances, pinterest_tendances, "
                "instagram_hashtags, meta_publicites)"),
    "palmares": ("Amazon.fr contre Jumia", "Les meilleures ventes d'Amazon.fr et de Jumia Maroc, notées à la main chaque lundi, "
                 "rayon par rayon : pistes (en tête en France, absentes de Jumia), en avance en France, déjà au Maroc.",
                 "radar palmares (config/palmares.toml), listes notées à la main"),
    "etat": ("État des jeux", "Date du relevé, nombre de jours relevés et nombre de lignes de chaque jeu.", "radar export"),
}

# Sources dont chaque jeu dépend : sa date de relevé est le dernier jour de ces sources.
SOURCES_DES_JEUX: dict[str, tuple[str, ...]] = {
    "saisons": (assortiment.SOURCE,), "pousser": (assortiment.SOURCE,), "familles": (assortiment.SOURCE,),
    "concepts": (assortiment.SOURCE,), "pros": (assortiment.SOURCE,), "achats": (assortiment.SOURCE,),
    "produits": (produits_mod.SOURCE,),
    "villes": (villes_mod.SOURCE,), "decalages": (villes_mod.SOURCE,), "a_saisir": (villes_mod.SOURCE, produits_mod.SOURCE),
    "apps": ("apple_lookup", "apple_charts"), "candidats": ("gtrends_daily", "apple_lookup", "apple_charts"),
    "demande": ("autocomplete",),
    "signaux": tuple(s for s in signaux_mod.SOURCES if s not in signaux_mod.PRIVEES),
    "palmares": (palmares_mod.SOURCE,),
}


class ExportError(RuntimeError):
    """Erreur qui annule l'export ; le message dit quoi faire."""


class Jusqua(RawStore):
    """Le relevé tel qu'il était à la fin d'un jour : les jours suivants sont cachés à tous les modules."""

    def __init__(self, store: RawStore, jour: date):
        super().__init__(store.root)
        self.warnings = store.warnings
        self.jour = jour

    def days(self, source: str) -> list[date]:
        return [d for d in super().days(source) if d <= self.jour]


# ------------------------------------------------------------------ outils

def _zones() -> dict[str, str]:
    return {z["code"]: z.get("name", z["code"]) for z in settings.zones().items}


def _villes_cfg() -> dict[str, str]:
    cities = settings.load("sources").get("source", {}).get(villes_mod.SOURCE, {}).get("cities", [])
    return {c["id"]: c.get("label", c["id"]) for c in cities}


def _lisible(identifiant: str) -> str:
    text = identifiant.replace("_", " ").strip()
    return text[:1].upper() + text[1:]


def _liste(v: Any) -> str:
    return ", ".join(v) if isinstance(v, list) else (v or "")


def _n(x: float) -> str:
    return f"{x:,.0f}".replace(",", " ")


def humain(reason: str, zones: dict[str, str]) -> str:
    """Raison d'écart d'un modèle, en mots : « rail paypal en MA : partiel » → « paiement paypal (Maroc) : partiel »."""
    m = re.match(r"rail (\S+) en (\S+) : (\S+)$", reason)
    if m:
        return f"paiement {m[1].replace('_', ' ')} ({zones.get(m[2], m[2])}) : {STATUTS.get(m[3], m[3])}"
    m = re.match(r"influence_vendeur_hors_ue, vendeur en (\S+) : (\S+)$", reason)
    if m:
        return f"influenceur établi hors UE ({zones.get(m[1], m[1])}) : {STATUTS.get(m[2], m[2])}"
    m = re.match(r"(\S+) côté (vendeur|acheteur) \((\S+)\) : (\S+)$", reason)
    if m:
        return f"{m[1].replace('_', ' ')} côté {m[2]} ({zones.get(m[3], m[3])}) : {STATUTS.get(m[4], m[4])}"
    m = re.match(r"(\S+) en (\S+) : (\S+)$", reason)
    if m and "_" in m[1]:
        return f"{m[1].replace('_', ' ')} ({zones.get(m[2], m[2])}) : {STATUTS.get(m[3], m[3])}"
    return reason


def _origine(signal: dict[str, Any], zones: dict[str, str]) -> str:
    """Le signal à l'origine d'un candidat : « Chine n°9 », « Google Trends, tendances du jour USA · 2000+ recherches »."""
    if signal.get("best_origin"):
        code, _, rang = str(signal["best_origin"]).partition(" n°")
        return f"{zones.get(code, code)} n°{rang}" if rang else zones.get(code, code)
    source = str(signal.get("source", ""))
    if signal.get("traffic_label"):
        return f"{source} · {signal['traffic_label']} recherches"
    if signal.get("us_views"):
        return f"{source} · {_n(float(signal['us_views']))} vues"
    return source


# ------------------------------------------------------------------ jeux de données

def classement(scenarios: list[str] | None = None, cellules: list[str] | None = None,
               cfg: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    """Les modèles d'activité, par scénario et par façon de vendre, dans l'ordre du classement.

    Les libellés de scénario et de cellule sont dans le jeu « libelles ». Les raisons des notes
    (« pourquoi_… ») ne sont écrites que pour les modèles retenus : la page ne montre qu'eux.
    """
    base = initiatives.load_profile()
    scen = initiatives.load_scenarios()
    cfg = cfg if cfg is not None else initiatives.load_archetypes()
    fiscal = load_fiscal()
    zones = _zones()
    rows = []
    for sname in scenarios or list(scen):
        prof = initiatives.apply_scenario(base, sname, scen)
        for cell in cellules or list(CELLULES):
            buyer, seller = cell.split("-")
            for e in initiatives.rank(buyer, seller, prof, cfg=cfg, fiscal=fiscal):
                arch = cfg["archetype"][e.archetype]
                notes = scores.archetype_scores(e, arch, prof)
                if e.excluded:
                    notes = {k: ("" if k.startswith("pourquoi_") else v) for k, v in notes.items()}
                rows.append({
                    "scenario": sname, "cellule": cell, "archetype": e.archetype,
                    "libelle": arch.get("libelle") or _lisible(e.archetype), "usage": arch.get("usage", ""),
                    "score_p10": e.score_p10, "score_p50": e.score_p50, "chance_pct": round(e.chance_12m * 100),
                    "revenu_mois_succes": e.revenue_month_success, "marge_mois_succes": e.net_month_success,
                    "total_24m_succes": e.total_24m_success, "moyenne_24m": e.e24_eur_p50, "heures_24m": e.hours_24_months,
                    "ecarte": OUI_NON[bool(e.excluded)], "raison": " ; ".join(humain(r, zones) for r in e.reasons),
                    "alerte": " ; ".join(f for f in e.flags if "plafond" in f), **notes,
                })
    return rows


def libelles(scenarios: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    """Noms lisibles : scénarios, façons de vendre (cellules), pays d'origine des apps, sources."""
    scenarios = scenarios if scenarios is not None else initiatives.load_scenarios()
    zones = _zones()
    from .collectors import REGISTRY

    sources_cfg = settings.load("sources").get("source", {})
    rows = [{"genre": "scenario", "id": k, "libelle": v.get("label", k), "defaut": OUI_NON[k == SCENARIO_DEFAUT]}
            for k, v in scenarios.items()]
    rows += [{"genre": "cellule", "id": k, "libelle": v, "defaut": OUI_NON[k == CELLULE_DEFAUT]} for k, v in CELLULES.items()]
    rows += [{"genre": "origine", "id": z, "libelle": zones.get(z, z), "defaut": "non"} for z in analysis.ORIGIN_ZONES]
    rows += [{"genre": "source", "id": c.name, "defaut": "non",
              "libelle": sources_cfg.get(c.name, {}).get("label") or _source_libelle(c.name)}
             for c in REGISTRY]
    return rows


def apps(store: RawStore) -> list[dict[str, Any]]:
    """Apps fortes dans un pays d'origine, absentes en France ou au Maroc, avec le nom du pays."""
    zones = _zones()
    rows = []
    for g in analysis.gaps(store):
        code = str(g["best_origin"]).partition(" n°")[0]
        rows.append({
            "app": g["app"], "nom": g["name"], "editeur": g.get("publisher", ""),
            "petit_editeur": OUI_NON.get(g.get("independent"), "?"),
            "origine": f"{zones.get(code, code)} n°{g['best_rank']}", "origine_code": code, "rang": g["best_rank"],
            "vitrines": g["available_count"], "france": g["target_status"].get("FR", ""), "maroc": g["target_status"].get("MA", ""),
            "age_jours": g["age_days"], "classe": g["class"], "alerte": " ; ".join(g["flags"]),
        })
    descriptions_mod.pour_les_apps(rows, store)
    return rows


def produits(store: RawStore) -> list[dict[str, Any]]:
    """Radar produits, avec « à saisir à Fès » en champ et « nouveau » par rapport au relevé précédent.

    « nouveau » vaut « oui » pour un produit absent du relevé précédent : un humain le valide
    (les exclusions sont une liste noire, un produit interdit peut passer). Vide sans relevé précédent.
    """
    rows = produits_mod.table(store)
    days = store.days(produits_mod.SOURCE)
    before = {r["produit"] for r in produits_mod.table(store, days[-2])} if len(days) >= 2 else None
    for r in rows:
        r["a_saisir_fes"] = OUI_NON[bool(r.get("a_saisir_fes"))]
        r["nouveau"] = "" if before is None else OUI_NON[r["produit"] not in before]
        r["total"] = r["alignement"] + r["rentabilite"] + r["faisabilite"]
    descriptions_mod.pour_les_produits(rows)
    return rows


def decalages(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """villes.lags pour chaque paire de villes : la page filtre, elle ne refait pas la règle."""
    ids = list(dict.fromkeys(r["ville_id"] for r in rows))
    types = {r["sujet"]: r["type"] for r in rows}
    out = []
    for lead in ids:
        for follow in ids:
            if lead != follow:
                out += [{"avance_id": lead, "retard_id": follow, "type": types.get(lag["sujet"], ""), **lag}
                        for lag in villes_mod.lags(rows, lead, follow)]
    return out


def magasin(store: RawStore, today: date, cfg: dict[str, Any] | None = None) -> dict[str, list[dict[str, Any]]]:
    """Le magasin : concepts, familles, saisons, pousser, pros. Des listes vides sans relevé assortiment.

    Le plan porte sur `today` tel quel, comme « radar semaine » : pas de décalage du week-end.
    """
    cfg = cfg if cfg is not None else assortiment.load_config()
    out: dict[str, list[dict[str, Any]]] = {k: [] for k in ("concepts", "familles", "saisons", "pousser", "pros")}
    arows = assortiment.table(store, None, cfg, today)
    if not arows:
        return out
    for r in arows:
        out["concepts"].append({
            "concept": r["concept"], "produit": r["terme"] or r["terme_ar"], "terme_ar": r["terme_ar"],
            "famille": r["famille"], "famille_label": r["famille_label"], "role": r["role"],
            "fes": r["fes"], "niveau_fes": r["niveau_fes"], "casablanca": r["casablanca"], "niveau_casablanca": r["niveau_casablanca"],
            "maroc": r["maroc"], "niveau_maroc": r["niveau_maroc"], "verdict": r["verdict"],
            "saisons": _liste(r.get("saisons")), "risques": _liste(r.get("risques")), "exemples_fes": r.get("precisions_fes", ""),
            "alignement": r["alignement"], "rentabilite": r["rentabilite"], "faisabilite": r["faisabilite"],
            "total": r["alignement"] + r["rentabilite"] + r["faisabilite"],
            "pourquoi_alignement": r["pourquoi_alignement"], "pourquoi_rentabilite": r["pourquoi_rentabilite"],
            "pourquoi_faisabilite": r["pourquoi_faisabilite"],
        })
    out["concepts"].sort(key=lambda r: (-r["total"], r["produit"]))
    for f in assortiment.families(arows, cfg):
        out["familles"].append({
            "famille": f["famille"], "label": f["label"], "role": ROLES.get(f["role"], f["role"]), "direction": f["direction"],
            "concepts": f["concepts"], "demandes_fes": f[assortiment.VERDICTS[0]], "avance_casablanca": f[assortiment.VERDICTS[1]],
            "alignement": f["alignement"], "rentabilite": f["rentabilite"], "faisabilite": f["faisabilite"],
            "exemples": ", ".join((f.get("demandes_fes") or []) + (f.get("avance_casablanca") or []))[:160]})
    plan = assortiment.weekly_plan(store, today, cfg)
    if not plan.get("releve"):
        return out
    from .semaine import rayon_et_en_ligne      # la règle du plan : en rayon ce que Fès cherche

    shelf, online = rayon_et_en_ligne(plan)
    for s in plan["saisons"]:
        out["saisons"].append({"id": s["id"], "label": s["label"], "debut": s["debut"], "fin": s["fin"],
                               "date_limite_commande": s["date_limite_commande"], "statut": s["statut"], "action": s["action"],
                               "approximatif": OUI_NON[bool(s.get("approximatif"))],
                               "produits": ", ".join(plan["saisons_produits"].get(s["id"], []))})
    for liste, items in (("magasin", shelf), ("en_ligne", online)):
        for i, r in enumerate(items):
            out["pousser"].append({
                "liste": liste, "rang": i + 1, "concept": r["concept"], "produit": r["terme"], "famille": r["famille"],
                "fes": r["fes"], "pourquoi": re.sub(r"\b(en_ligne|gros|personnalise)\b", lambda m: INTENTIONS[m[1]], r["pourquoi"]),
                "risques": _liste(r.get("risques")), "alignement": r["alignement"], "rentabilite": r["rentabilite"],
                "faisabilite": r["faisabilite"]})
    out["pros"] = [{"secteur": r["secteur"], "niveau": r["niveau"], "coffret": r.get("coffret", ""),
                    "exemples": r.get("exemples", "")[:160]} for r in plan["pros"]]
    return out


def aides() -> list[dict[str, Any]]:
    rows = []
    for i in incitations.select(incitations.load()):
        rows.append({"id": i["id"], "pays": i["pays"], "sens": i["sens"], "categorie": i["categorie"],
                     "usages": ",".join(i.get("s_applique_a", [])), "titre": i["titre"], "resume": i["resume"],
                     "pour_vous": incitations.pour_vous(i), "preuve": i["preuve"],
                     "date_regle": str(i.get("date_regle", "")), "source": i["source"], "verifie_le": str(i["as_of"])})
    return rows


def candidats(store: RawStore, today: date) -> list[dict[str, Any]]:
    """Candidats du contenu réactif, calculés dans le même processus (pas de fichier périmé)."""
    zones = _zones()
    return [{"id": c["id"], "type": TYPES_CANDIDATS.get(c["kind"], c["kind"]), "titre": c["title"],
             "origine": _origine(c.get("signal") or {}, zones),
             "france": c.get("presence", {}).get("FR", ""), "maroc": c.get("presence", {}).get("MA", "")}
            for c in reactive.build(store, today)]


def jeu_demande(store: RawStore, today: date) -> list[dict[str, Any]]:
    return [{**r, "nouvelle": OUI_NON[bool(r["nouvelle"])]} for r in demande.table(store, day=today)]


def sante(entries: list[dict[str, Any]], today: date, days: int = 14) -> list[dict[str, Any]]:
    """État des sources : health.report (verdict du pilote) et les champs du contrat « Santé » s'ils existent."""
    from .collectors import BY_NAME

    cfg = settings.load("sources").get("source", {})
    entries = [e for e in entries if str(e.get("ts", ""))[:10] <= today.isoformat()]
    start = (today - timedelta(days=days - 1)).isoformat()
    per: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for e in entries:
        if str(e.get("ts", ""))[:10] >= start:
            per[e.get("source", "")].append(e)
    out = []
    for r in health.report(entries, today, days):
        src = r.get("source", "")
        c = cfg.get(src, {})
        runs = per.get(src, [])
        errors = [x for e in runs for x in e.get("errors") or []]
        http = [h for e in runs for h in (e.get("http") or {}).values()]
        notes = []
        if not c.get("enabled", True):
            notes.append("source coupée dans les réglages")
        if any("robots" in x for x in errors) and any(k in h for h in http for k in ("502", "TimeoutError")):
            notes.append("robots.txt injoignable lors d'un passage : le radar s'est abstenu")
        late = r.get("en_retard")
        out.append({
            "source": src, "libelle": c.get("label") or _source_libelle(src),
            "active": OUI_NON[bool(c.get("enabled", True))],
            "cadence": r.get("cadence") or c.get("cadence") or getattr(BY_NAME.get(src), "cadence", ""),
            "jours_observes": r.get("days_observed", 0), "jours_bons": r.get("days_good", 0),
            "taux_jours": r.get("day_rate", 0.0), "taux_unites": r.get("unit_rate", 0.0), "verdict": r.get("verdict", ""),
            "dernier_passage": max((str(e.get("ts", "")) for e in runs), default=""),
            "dernier_ok": r.get("dernier_ok") or "", "jours_sans_releve": r.get("jours_sans_releve", ""),
            "en_retard": "" if late is None else OUI_NON[bool(late)],
            "passages": len(runs), "unites": f"{sum(int(e.get('units_ok', 0)) for e in runs)}/{sum(int(e.get('units_total', 0)) for e in runs)}",
            "enregistrements": sum(int(e.get("records", 0)) for e in runs),
            "derniere_erreur": r.get("last_error", ""), "note": " ; ".join(notes),
        })
    return out


def a_saisir(villes_rows: list[dict[str, Any]], produits_rows: list[dict[str, Any]],
             cfg: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    """La liste qui sert à décider : tendances et produits installés dans la ville en avance, pas encore dans la ville du magasin."""
    cfg = cfg if cfg is not None else assortiment.load_config()
    city, leader = cfg.get("city", "fes"), cfg.get("leader", "casablanca")
    names = _villes_cfg()
    types = {r["sujet"]: r["type"] for r in villes_rows}
    rows = [{"genre": types.get(lag["sujet"], "Tendance"), "titre": lag["sujet"],
             "raison": f"installée à {lag['avance']}, {lag['statut_retard']} à {lag['retard']}",
             "detail": lag["precisions_avance"], "risque": "", "nouveau": ""}
            for lag in villes_mod.lags(villes_rows, leader, city)]
    chosen = sorted((p for p in produits_rows if p.get("a_saisir_fes") == "oui"), key=lambda p: (-p.get("total", 0), p["produit"]))
    rows += [{"genre": "Produit", "titre": p["produit"],
              "raison": f"{names.get(leader, leader)} {p['casablanca']}, {names.get(city, city)} {p['fes']}, cité {p['citations']} fois",
              "detail": p.get("precisions_casablanca", ""), "risque": p.get("risques", ""), "nouveau": p.get("nouveau", ""),
              "description": p.get("description", "")}
             for p in chosen]
    for r in rows:
        r.setdefault("description", "")
    return rows


def _initiative(cell: dict[str, Any]) -> tuple[str, str] | None:
    """(titre, pourquoi) de l'initiative retenue par le plan du lundi pour une façon de vendre, ou None."""
    best = cell.get("candidat") or cell.get("moins_mauvaise")
    if not best:
        return None
    verdict = initiatives.VERDICT_TEXT.get(best.get("couvre_votre_heure", ""), "")
    head = f"Elle {verdict}." if cell.get("candidat") else f"Elle {verdict}, comme toutes les autres : c'est la moins mauvaise."
    chiffres = (f"Chance de décoller : {round(float(best.get('chance_12_mois') or 0) * 100)} % ; "
                f"{_n(best.get('net_par_mois_si_ca_marche') or 0)} € par mois si ça marche ; "
                f"{_n(best.get('heures_24_mois') or 0)} h sur 2 ans.")
    return best.get("initiative", ""), " ".join(x for x in (head, f"{best['phrase']}." if best.get("phrase") else "", chiffres) if x)


def semaine(mag: dict[str, list[dict[str, Any]]], classement_rows: list[dict[str, Any]],
            changements: list[dict[str, Any]], limit: int = 3,
            initiatives_plan: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    """Le bloc « Cette semaine » : une ligne par action (rubrique, titre, pourquoi, échéance, risque).

    La page affiche ces lignes telles quelles ; le nombre de jours restants se calcule à l'affichage.
    initiatives_plan : initiatives.pour_le_plan(…), le choix du plan du lundi (avec « paie votre heure »
    ou non) ; sans lui, le premier modèle retenu du classement.
    """
    rows: list[dict[str, Any]] = []

    def add(rubrique: str, titre: str, pourquoi: str = "", echeance: str = "", risque: str = "") -> None:
        rows.append({"ordre": len(rows) + 1, "rubrique": rubrique, "titre": titre, "pourquoi": pourquoi,
                     "echeance": echeance, "risque": risque})

    order = [s for s in mag["saisons"] if s["statut"] == "commander"]
    for s in order[:2]:
        add("Commander", f"{s['label']} : passer commande", f"Produits : {s['produits']}" if s["produits"] else "",
            s["date_limite_commande"])
    if not order:
        for s in [s for s in mag["saisons"] if s["statut"] == "à venir"][:1]:
            add("Commander", f"{s['label']} : préparer la commande", s["action"])
    for liste, rubrique in (("magasin", "En rayon"), ("en_ligne", "En ligne")):
        for p in [p for p in mag["pousser"] if p["liste"] == liste][:limit]:
            add(rubrique, p["produit"], p["pourquoi"], "", p["risques"])
    for p in mag["pros"][:limit]:
        bits = [f"cherché : {p['niveau']}"]
        if p["coffret"]:
            bits.append(f"coffret : {p['coffret']}")
        if p["exemples"]:
            bits.append(f"recherches liées : {p['exemples']}")
        add("Professionnels", p["secteur"], " ; ".join(bits))
    scen = SCENARIO_DEFAUT if any(r["scenario"] == SCENARIO_DEFAUT for r in classement_rows) else \
        next((r["scenario"] for r in classement_rows), "")
    for cell, key, rubrique in (("MA-MA", "initiatives_maroc", "Initiative pour le Maroc"),
                                ("FR-MA", "initiatives_france", "Initiative pour la France")):
        if initiatives_plan is not None:
            row = _initiative(initiatives_plan.get(key) or {})
            if row:
                add(rubrique, *row)
            continue
        first = next((r for r in classement_rows if r["scenario"] == scen and r["cellule"] == cell and r["ecarte"] == "non"), None)
        if first:
            add(rubrique, first["libelle"], f"chance de décoller {first['chance_pct']} % · {_n(first['marge_mois_succes'])} € "
                                            f"par mois si ça marche · {_n(first['heures_24m'])} h sur 2 ans")
    for c in [c for c in changements if c["sens"] in ("monte", "nouveau")][:limit]:
        add("Changement", instantane.phrase(c))
    return rows


# ------------------------------------------------------------------ construction et écriture

def _etape(nom: str, fn: Callable[[], Any]) -> Any:
    try:
        return fn()
    except ExportError:
        raise
    except Exception as exc:  # le nom du jeu aide à trouver la panne ; rien n'est écrit
        raise ExportError(f"jeu « {nom} » : {type(exc).__name__}: {exc}") from exc


def _villes_du_magasin() -> dict[str, str]:
    """{"ville": ville du magasin, "avance": ville en avance}, d'après config/assortiment.toml."""
    cfg = assortiment.load_config()
    names = _villes_cfg()
    city, leader = cfg.get("city", "fes"), cfg.get("leader", "casablanca")
    return {"ville": names.get(city, city), "avance": names.get(leader, leader)}


def _titre(jeu: str, fmt: dict[str, str]) -> tuple[str, str]:
    titre, desc, _ = JEUX[jeu]
    return titre.format(**fmt), desc.format(**fmt)


def _releves(vue: RawStore) -> tuple[dict[str, str | None], dict[str, int]]:
    """Pour chaque jeu : le dernier jour de relevé de ses sources, et le nombre de jours relevés."""
    releves: dict[str, str | None] = {}
    jours: dict[str, int] = {}
    for jeu, sources in SOURCES_DES_JEUX.items():
        days = [d for s in sources for d in vue.days(s)]
        releves[jeu] = max(days).isoformat() if days else None
        jours[jeu] = len(vue.days(sources[0]))
    return releves, jours


def instantane_de_la_semaine(store: RawStore, today: date) -> dict[str, Any]:
    """L'instantané que « radar export » écrirait pour `today`, calculé sans le reste du tableau de bord
    (seulement les jeux suivis). « radar semaine » l'écrit le lundi : l'historique se remplit sans export."""
    vue = Jusqua(store, today)
    mag = _etape("magasin", lambda: magasin(vue, today))
    jeux = {"concepts": mag["concepts"], "pros": mag["pros"],
            "produits": _etape("produits", lambda: produits(vue)),
            "villes": _etape("villes", lambda: villes_mod.table(vue)),
            "apps": _etape("apps", lambda: apps(vue)),
            "demande": _etape("demande", lambda: jeu_demande(vue, today))}
    return instantane.prendre(jeux, today, _releves(vue)[0])


def build(store: RawStore, today: date, runs: list[dict[str, Any]], precedent: dict[str, Any] | None = None,
          scenarios: list[str] | None = None, cellules: list[str] | None = None) -> dict[str, Any]:
    """Calcule tous les jeux publics pour `today`, sans rien écrire.

    Renvoie {"jour", "jeux": {id: lignes}, "releves": {id: date ou None}, "jours": {id: nombre de jours
    relevés}, "messages": [phrases], "instantane": instantané de la semaine}. Seuls les jours de relevé
    jusqu'à `today` comptent : un export rejoué pour une date passée donne le même résultat.
    """
    vue = Jusqua(store, today)
    jeux: dict[str, list[dict[str, Any]]] = {}
    jeux["classement"] = _etape("classement", lambda: classement(scenarios, cellules))
    jeux["libelles"] = _etape("libelles", libelles)
    mag = _etape("magasin", lambda: magasin(vue, today))
    jeux.update(mag)
    jeux["produits"] = _etape("produits", lambda: produits(vue))
    jeux["villes"] = _etape("villes", lambda: villes_mod.table(vue))
    jeux["decalages"] = _etape("decalages", lambda: decalages(jeux["villes"]))
    jeux["a_saisir"] = _etape("a_saisir", lambda: a_saisir(jeux["villes"], jeux["produits"]))
    jeux["incitations"] = _etape("incitations", aides)
    jeux["demande"] = _etape("demande", lambda: jeu_demande(vue, today))
    jeux["apps"] = _etape("apps", lambda: apps(vue))
    jeux["candidats"] = _etape("candidats", lambda: candidats(vue, today))
    jeux["sante"] = _etape("sante", lambda: sante(runs, today))
    jeux["achats"] = _etape("achats", lambda: achats_mod.pour_le_tableau(vue, today, mag))
    jeux["valise"] = _etape("valise", lambda: valise_mod.pour_le_tableau(jeux))
    jeux["signaux"] = _etape("signaux", lambda: signaux_mod.pour_le_tableau(vue))
    jeux["palmares"] = _etape("palmares", lambda: palmares_mod.pour_le_tableau(vue, today))

    releves, jours = _releves(vue)
    data_days = [d for d in releves.values() if d]
    releves["changements"] = releves["semaine"] = max(data_days) if data_days else None
    releves["sante"] = max((str(e.get("ts", ""))[:10] for e in runs if str(e.get("ts", ""))[:10] <= today.isoformat()),
                           default="") or None

    snap = instantane.prendre(jeux, today, releves)
    jeux["changements"] = _etape("changements", lambda: [{**c, "texte": instantane.phrase(c)}
                                                         for c in instantane.comparer(precedent, snap)])
    jeux["semaine"] = _etape("semaine", lambda: semaine(
        mag, jeux["classement"], jeux["changements"],
        initiatives_plan=initiatives.pour_le_plan(initiatives.load_profile(), today)))

    fmt = _villes_du_magasin()
    messages = []
    for jeu, sources in SOURCES_DES_JEUX.items():
        if not jeux[jeu] and releves[jeu] is None:
            messages.append(f"{_titre(jeu, fmt)[0]} : vide, aucun relevé « {' », « '.join(sources)} ».")
    if releves["sante"] is None:
        messages.append("État du relevé : vide, aucun passage dans le journal d'exécution (data/runs).")
    jeux["etat"] = [{"jeu": j, "titre": _titre(j, fmt)[0], "releve": releves.get(j) or "", "jours": jours.get(j, ""),
                     "lignes": len(rows), "jour": today.isoformat()} for j, rows in jeux.items()]
    for w in store.warnings:
        messages.append(f"attention : {w}")
    return {"jour": today.isoformat(), "jeux": {j: jeux[j] for j in JEUX}, "releves": releves, "jours": jours,
            "messages": messages, "instantane": snap}


def _dumps(obj: Any) -> bytes:
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def _prives(dossier: Path, public: set[str]) -> tuple[dict[str, tuple[bytes, dict[str, Any]]], list[str]]:
    """Jeux privés à recopier tels quels : {nom: (octets, entrée du manifest)}, et les messages."""
    if not dossier.is_dir():
        raise ExportError(f"dossier privé introuvable : {dossier}")
    out, messages = {}, []
    for path in sorted(dossier.glob("*.json")):
        raw = path.read_bytes()
        try:
            data = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            messages.append(f"jeu privé ignoré, fichier illisible : {path.name}")
            continue
        if not isinstance(data, dict) or not isinstance(data.get("rows"), list):
            messages.append(f"jeu privé ignoré, pas de « rows » : {path.name}")
            continue
        if path.stem in public:
            messages.append(f"jeu privé ignoré, même nom qu'un jeu public : {path.name}")
            continue
        out[path.stem] = (raw, {"id": path.stem, "fichier": path.name, "titre": data.get("titre") or data.get("title") or path.stem,
                                "description": data.get("description") or "Jeu privé, recopié tel quel.",
                                "releve": None, "lignes": len(data["rows"]), "prive": True})
    return out, messages


def write(dossier: Path, export: dict[str, Any], genere_le: str, prive: Path | None = None) -> list[Path]:
    """Écrit les jeux, l'instantané et manifest.json dans `dossier`. Renvoie les chemins écrits.

    Tout est préparé en mémoire avant la première écriture, puis chaque fichier est écrit de façon
    atomique, le manifest en dernier. Un jeu du manifest précédent qui n'est plus produit est retiré.
    """
    dossier = Path(dossier)
    if dossier.exists() and not dossier.is_dir():
        raise ExportError(f"« {dossier} » existe et n'est pas un dossier.")
    jour = export["jour"]
    fmt = _villes_du_magasin()
    files: dict[str, bytes] = {}
    entries = []
    for jeu, rows in export["jeux"].items():
        titre, desc = _titre(jeu, fmt)
        meta = [{"label": "Commande", "value": "radar export"}, {"label": "Version du radar", "value": __version__},
                {"label": "Relevé", "value": export["releves"].get(jeu) or "aucun relevé (réglages seulement)"},
                {"label": "Jour de l'export", "value": jour}, {"label": "Entrées", "value": JEUX[jeu][2]}]
        files[f"{jeu}.json"] = _dumps({"rows": rows, "meta": meta})
        entries.append({"id": jeu, "fichier": f"{jeu}.json", "titre": titre, "description": desc,
                        "releve": export["releves"].get(jeu), "lignes": len(rows), "prive": False})
    snap = export["instantane"]
    files["instantane.json"] = _dumps(snap)
    entries.append({"id": "instantane", "fichier": "instantane.json", "titre": "Instantané de la semaine",
                    "description": "À garder : il sert de point de comparaison à l'export suivant (option --precedent).",
                    "releve": jour, "lignes": len(snap["rows"]), "prive": False})
    messages = list(export["messages"])
    if prive is not None:
        found, msgs = _prives(Path(prive), {Path(n).stem for n in files} | {"manifest"})
        messages += msgs
        for name, (raw, entry) in found.items():
            files[entry["fichier"]] = raw
            entries.append(entry)
    days = [d for j, d in export["releves"].items() if d and j != "sante"]   # le journal d'exécution n'est pas un relevé
    manifest = {"titre": "Radar Décalage", "version": __version__, "commande": "radar export",
                "description": "Jeux de données du tableau de bord. À republier dans l'artifact (collection « datasets »).",
                "jour": jour, "genere_le": genere_le, "releve": max(days) if days else None,
                "jeux": entries, "messages": messages}

    old = []
    try:
        previous = json.loads((dossier / "manifest.json").read_text(encoding="utf-8"))
        old = [e.get("fichier", "") for e in previous.get("jeux", []) if isinstance(e, dict)]
    except (OSError, UnicodeDecodeError, json.JSONDecodeError, AttributeError):
        pass
    written = []
    for name, data in files.items():
        atomic_write(dossier / name, data)
        written.append(dossier / name)
    atomic_write(dossier / "manifest.json", json.dumps(manifest, ensure_ascii=False, indent=1).encode("utf-8"))
    written.append(dossier / "manifest.json")
    for name in old:
        if re.fullmatch(r"[\w.-]+\.json", name or "") and name not in files and name != "manifest.json":
            (dossier / name).unlink(missing_ok=True)
    return written


# ------------------------------------------------------------------ commande

def cmd_export(args: argparse.Namespace) -> int:
    jour = args.jour or datetime.now(timezone.utc).date()
    store = RawStore(paths.data_dir())
    runs = list(RunLog(paths.data_dir()).entries())
    dossier_inst = paths.workspace() / "instantanes"
    if args.precedent:
        prev, note = instantane.lire(Path(args.precedent))
        if prev is None:
            print(f"Export annulé : {note}", file=sys.stderr)
            return 2
    else:
        prev, note = instantane.precedent(dossier_inst, jour)
    try:
        out = build(store, jour, runs, prev)
        if note:
            out["messages"].append(note)
        written = write(Path(args.dossier), out, datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                        Path(args.prive) if args.prive else None)
        garde = instantane.plus_recent(dossier_inst, out["instantane"])
        snap = instantane.ecrire(dossier_inst, out["instantane"])
    except (ExportError, OSError) as exc:
        print(f"Export annulé : {exc}", file=sys.stderr)
        return 1
    manifest = json.loads(written[-1].read_text(encoding="utf-8"))
    print(f"{len(manifest['jeux'])} jeux écrits dans {args.dossier} (relevé du {manifest['releve'] or 'aucun relevé'}).")
    for e in manifest["jeux"]:
        print(f"  {e['fichier']:22} {e['lignes']:>5} lignes" + ("  (privé)" if e["prive"] else ""))
    if garde is not None:
        print(f"Instantané de la semaine : {snap} gardé tel quel, plus récent (pris le {garde.get('jour', '?')}) "
              f"que cet export du {jour.isoformat()}.")
    else:
        print(f"Instantané de la semaine : {snap}")
    print(instantane.rendre(out["jeux"]["changements"], limite=6))
    for m in manifest["messages"]:
        print(f"- {m}")
    return 0


def register(sub) -> None:
    p = sub.add_parser("export", help="écrire les jeux de données du tableau de bord dans un dossier (et l'instantané de la semaine)")
    p.add_argument("dossier", help="dossier de sortie, créé au besoin")
    p.add_argument("--jour", type=demande.jour_argument, help="jour exporté (AAAA-MM-JJ) ; aujourd'hui par défaut")
    p.add_argument("--prive", help="dossier hors dépôt : ses jeux privés (*.json avec « rows ») sont recopiés tels quels")
    p.add_argument("--precedent", help="instantané à comparer (instantane.json d'un export précédent), "
                                       "à la place du dernier de <espace>/instantanes")
    p.set_defaults(func=cmd_export)
