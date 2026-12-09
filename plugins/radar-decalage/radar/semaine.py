"""Plan de la semaine : le radar complet du lundi, magasin et vue d'ensemble, lisible sur un téléphone.

Une seule charge, envoyée au flux n8n « Radar : plan de la semaine » :
  - en tête, 3 à 5 actions datées (a_faire) : commander, mettre en avant, annoncer en ligne, appeler ;
  - le magasin (relevé de l'assortiment) : saisons et commandes, ce que Fès cherche, ce qu'il faut
    annoncer en ligne, les professionnels à appeler, les concurrents, les ventes, les changements ;
  - la vue d'ensemble (vision) : tendances des États-Unis, du Golfe et de Chine, apps absentes en
    France et au Maroc, prédictions, produits et tendances de Casablanca pas encore à Fès, termes
    suivis, demande au Maroc, presse métier, repérages faits à la main, règles des plateformes,
    changements d'une semaine à l'autre et initiatives digitales pour vos limites ;
  - l'état du relevé (sante, alertes_sante) et une alerte en tête quand il le faut.
Le texte (render) et les messages Telegram déjà composés (messages) restent courts : le détail est
dans le JSON. Chaque partie est calculée à part : une partie sans relevé le dit (« pas encore de
relevé »), une partie qui plante est signalée comme erreur, avec son type, sans arrêter le plan.
Le flux en tire des brouillons (statuts WhatsApp, publications, message aux pros) validés sur Telegram.
"""

from __future__ import annotations

import errno
import json
import re
import sys
import textwrap
import traceback
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Callable

from . import assortiment, paths, settings
from .health import deploiement
from .storage import RawStore, RunLog, atomic_write

LIMITE_MESSAGE = 3500          # caractères par message : la limite du flux n8n (commun.js), sous les 4 096 de Telegram
LARGEUR = 72                   # lignes du texte : courtes, sans colonnes alignées
MOIS = ("janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre",
        "novembre", "décembre")
JOURS = ("lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche")
# Niveaux du radar (valeurs du JSON, inchangées) dits en mots simples à l'affichage.
NIVEAUX = {"installé": "très cherché", "installée": "très cherchée", "en train d'arriver": "cherché",
           "à peine": "peu cherché", "absent": "pas cherché", "absente": "pas cherchée", "non mesuré": "non mesuré"}
SANS_RELEVE = "pas encore de relevé"
PAYS = {"US": "aux États-Unis", "CA": "au Canada", "GB": "au Royaume-Uni", "AU": "en Australie", "DE": "en Allemagne",
        "JP": "au Japon", "MX": "au Mexique", "AE": "aux Émirats", "SA": "en Arabie saoudite", "CN": "en Chine",
        "FR": "en France", "MA": "au Maroc", "BE": "en Belgique", "CH": "en Suisse"}
# Motifs du contenu réactif propres aux affiches de matchs (« A - B », « A vs B ») : un nom d'app
# « Nom - slogan » n'en est pas une. Les autres motifs (jeux d'argent, politique, guerre…) s'appliquent.
MOTIFS_MATCH = {" – ", " - ", r"\bvs\.?\b", r"\bcontre\b", r"\bضد\b"}
PLAN_FICHIER = re.compile(r"plan-\d{4}-\d{2}-\d{2}\.json")
# Où le radar tourne (variable RADAR_DEPLOIEMENT, posée par l'agent de la Console) : les consignes du plan
# disent quoi relancer, et où.
CONSIGNES = {
    "serveur": {
        "sans_releve": "relancer le relevé du lundi sur le serveur : radar-run collect --cadence weekly, "
                       "puis radar-run semaine --post",
        "vieux_releve": "relancer le relevé du lundi sur le serveur (radar-run collect --cadence weekly) : "
                        "ce plan repose sur un vieux relevé",
    },
    "console": {
        "sans_releve": "relancer l'agent Radar Décalage depuis la Claude Console : le relevé du lundi a manqué",
        "vieux_releve": "relancer l'agent Radar Décalage depuis la Claude Console : ce plan repose sur un vieux relevé",
    },
}


# ------------------------------------------------------------------ petites aides

def _date(value: str | date | None) -> date | None:
    if isinstance(value, date):
        return value
    try:
        return date.fromisoformat(str(value)[:10]) if value else None
    except ValueError:
        return None


def jour(value: str | date | None) -> str:
    """« 28 décembre » (l'année seulement si elle diffère de l'année en cours du plan)."""
    d = _date(value)
    return f"{d.day}{'er' if d.day == 1 else ''} {MOIS[d.month - 1]}" if d else ""


def jour_semaine(d: date) -> str:
    """« mardi 8 décembre »."""
    return f"{JOURS[d.weekday()]} {jour(d)}"


def niveau(label: str | None) -> str:
    return NIVEAUX.get(str(label or ""), str(label or ""))


def _liste(items: list[str], n: int = 4, total: int | None = None) -> str:
    """« a, b, c, d (+2) » ; `total` : le vrai nombre, quand la liste reçue est déjà coupée."""
    items = [x for x in items if x]
    total = max(int(total or 0), len(items))
    more = f" (+{total - n})" if total > n else ""
    return ", ".join(items[:n]) + more


def _insecable(text: str) -> str:
    """Pas de retour à la ligne entre un nombre et son unité (« 15 € », « 24 jours »), ni avant « : » ou « ; »."""
    text = re.sub(r"(\d) (€|h\b|DH\b|%|jours?\b)", "\\1\u00a0\\2", text)
    return re.sub(r" ([:;»])", "\u00a0\\1", text).replace("« ", "«\u00a0")


def _wrap(text: str, first: str = "• ", rest: str = "  ") -> list[str]:
    return textwrap.wrap(_insecable(text), LARGEUR, initial_indent=first, subsequent_indent=rest,
                         break_on_hyphens=False, break_long_words=False) or [first]


def _court(text: str, n: int = 24) -> str:
    """Nom d'app sans son slogan : « WorkBuddy - AI 办公我帮你 » -> « WorkBuddy », « Shop: Track, Pay » -> « Shop »."""
    text = str(text or "").strip()
    if len(text) > 12:
        text = re.split(r"\s[-–|]\s|[:：]\s?", text)[0].strip() or text
    return text if len(text) <= n else text[: n - 1] + "…"


def _rang(origine: str) -> str:
    """« US n°1 » -> « n°1 aux États-Unis »."""
    zone, _, rank = str(origine or "").partition(" ")
    return f"{rank} {PAYS[zone]}" if zone in PAYS and rank else str(origine or "")


def _nb(n: int, mot: str, pluriel: str | None = None) -> str:
    return f"{n} {mot if n == 1 else (pluriel or mot + 's')}"


def _et(items: list[str]) -> str:
    """« a, b et c »."""
    items = [x for x in items if x]
    return " et ".join([", ".join(items[:-1]), items[-1]]) if len(items) > 1 else "".join(items)


def _cap(text: str) -> str:
    return text[:1].upper() + text[1:] if text else text


def _min(text: str) -> str:
    return text[:1].lower() + text[1:] if text else text


def _erreur(exc: BaseException) -> str:
    """« KeyError 'label' (villes.py:81) » ; le message d'un fichier de réglages illisible tel quel."""
    if isinstance(exc, settings.ErreurConfig):
        return exc.message
    frames = traceback.extract_tb(exc.__traceback__)
    where = f" ({Path(frames[-1].filename).name}:{frames[-1].lineno})" if frames else ""
    return f"{type(exc).__name__} {exc}".strip() + where


def rayon_et_en_ligne(plan: dict[str, Any]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Ce qui va en rayon et ce qui s'annonce d'abord en ligne, sans doublon.

    La même règle sert au plan (actions datées, bloc « Magasin ») et au tableau de bord (export, jeu
    « pousser ») : en rayon, ce que Fès cherche (plan["magasin"]) ; à défaut, les deux premiers produits
    à pousser. En ligne : plan["en_ligne"], sans ce qui est déjà en rayon.
    """
    shelf = list(plan.get("magasin") or []) or list(plan.get("a_pousser") or [])[:2]
    seen = {i.get("terme") for i in shelf}
    return shelf, [i for i in plan.get("en_ligne") or [] if i.get("terme") not in seen]


class Parties:
    """Calcule chaque partie du plan à part. Une exception n'arrête pas le plan : elle est notée dans
    `erreurs` (« villes : KeyError 'label' (villes.py:81) ») et la partie prend sa valeur par défaut.
    Elle n'est jamais confondue avec une source sans relevé."""

    def __init__(self) -> None:
        self.erreurs: list[str] = []

    def __call__(self, nom: str, fn: Callable[[], Any], defaut: Any = None) -> Any:
        try:
            return fn()
        except (Exception, settings.ErreurConfig) as exc:   # ErreurConfig hérite de SystemExit
            self.erreurs.append(f"{nom} : {_erreur(exc)}")
            return defaut


def dernier_plan(folder: Path | None = None) -> Path | None:
    """Le dernier plan écrit (<espace>/semaine/plan-AAAA-MM-JJ.json, le plus récent par sa date), ou None."""
    folder = Path(folder) if folder is not None else paths.workspace() / "semaine"
    files = sorted(p for p in folder.glob("plan-*.json") if PLAN_FICHIER.fullmatch(p.name)) if folder.is_dir() else []
    return files[-1] if files else None


def plan_precedent(folder: Path, today: date) -> dict[str, Any] | None:
    """Le dernier plan écrit avant `today` dans <espace>/semaine (plan-AAAA-MM-JJ.json), ou None."""
    folder = Path(folder)
    if not folder.is_dir():
        return None
    for path in sorted(folder.glob("plan-*.json"), reverse=True):
        if path.stem[5:] >= today.isoformat():
            continue
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
    return None


# ------------------------------------------------------------------ vue d'ensemble

def _apps(rows: list[dict[str, Any]], patterns: list[re.Pattern[str]]) -> list[dict[str, Any]]:
    """Apps absentes, sans les sujets écartés du contenu réactif (jeux d'argent, politique…)."""
    return [r for r in rows if not any(p.search(r.get("app", "")) for p in patterns)]


def vision(store: RawStore, today: date, limit: int = 6, scenario: str | None = None,
           precedent: dict[str, Any] | None = None, parties: Parties | None = None,
           coupees: set[str] | None = None, instantane_semaine: dict[str, Any] | None = None) -> dict[str, Any]:
    """Vue d'ensemble : une clé par partie, et l'état de chacune.

    Clés lues par le flux n8n (gardées) : tendances, apps_absentes, produits_casablanca_avant_fes,
    casablanca_vers_fes, paris_vers_casablanca, initiatives_france, initiatives_maroc, erreurs, scenario.
    `erreurs` liste les sources sans relevé ou trop vieilles ; `erreurs_techniques` les parties qui ont planté.
    `instantane_semaine` : l'instantané de la semaine déjà calculé (run), comparé à celui d'une semaine
    précédente ; sans lui, les deux derniers instantanés de <espace>/instantanes.
    """
    from . import (demande, detection, initiatives, instantane, medias, palmares, produits, reactive, rules, saisie,
                   termes, verrous, villes)

    part = parties if parties is not None else Parties()
    coupees = coupees or set()
    scenario = scenario or initiatives.SCENARIO_DEFAUT
    out: dict[str, Any] = {"scenario": scenario}
    vides: list[str] = []

    def manque(nom: str, source: str | None = None) -> None:
        vides.append(f"{nom} : source pas encore activée" if source in coupees else f"{nom} : {SANS_RELEVE}")

    # Tendances de recherche venues des États-Unis, du Golfe et de Chine (les apps ont leur propre liste).
    rcfg = part("réglages du contenu réactif", lambda: settings.load("reactive"), {})
    patterns = [re.compile(p, re.I) for p in rcfg.get("exclude_patterns", []) if p not in MOTIFS_MATCH]
    cands = part("tendances", lambda: reactive.build(store, today, rcfg or None), [])
    out["tendances"] = [{"titre": c["title"], "type": c["kind"], "presence": c.get("presence", {}),
                         "source": c.get("signal", {}).get("source", ""), "raison": c.get("raison", "")}
                        for c in cands if c["kind"] in ("tendance_recherche", "page_wikipedia")][:limit]

    # Apps absentes et prédictions (statuts par pays, arrivées, journal ; aucune probabilité affichée).
    det = part("prédictions", lambda: detection.pour_le_plan(store, today), None)
    if det is not None:
        journal_path = paths.workspace() / "ledger" / "predictions.jsonl"
        det["journal"]["empreinte"] = part("journal des prévisions",
                                           lambda: detection.Ledger(journal_path).head() if journal_path.exists() else None)
        def total(key: str, kept: list[dict[str, Any]]) -> int:
            """Le vrai nombre d'apps (detection coupe sa liste), sans celles écartées ici."""
            dropped = len(det[key]) - len(kept)
            return max(len(kept), int(det.get(f"{key}_total", len(det[key]))) - dropped)

        apps = _apps(det["apps_absentes"], patterns)
        out["apps_absentes"] = apps[:limit]
        out["apps_absentes_total"] = total("apps_absentes", apps)
        out["predictions"] = {k: det[k] for k in ("lignes", "maturite", "couloir_france_maroc", "arrivees",
                                                  "a_verifier", "journal", "version_modele", "casablanca_vers_fes")}
        corridor = _apps(det["couloir_france_maroc"], patterns)
        out["predictions"]["couloir_france_maroc"] = corridor
        out["predictions"]["couloir_france_maroc_total"] = total("couloir_france_maroc", corridor)
        if not det["maturite"].get("releves"):
            manque("apps et prédictions", "apple_charts")
    else:
        out["apps_absentes"], out["apps_absentes_total"], out["predictions"] = [], 0, None

    # Produits installés ou arrivant à Casablanca, pas encore à Fès (idées d'import à part).
    prod = part("produits", lambda: produits.pour_le_plan(store, today, limit), None)
    out["produits"] = prod
    out["produits_casablanca_avant_fes"] = (prod or {}).get("produits", [])
    if prod is not None and not prod.get("releve"):
        manque("produits recherchés au Maroc", "autocomplete_produits")

    # Tendances et métiers ville par ville.
    rows = part("villes", lambda: villes.table(store, today), None)
    out["casablanca_vers_fes"], out["paris_vers_casablanca"] = [], []
    if rows:
        for key, (lead, follow) in {"casablanca_vers_fes": ("casablanca", "fes"),
                                    "paris_vers_casablanca": ("paris", "casablanca")}.items():
            out[key] = [{"sujet": r["sujet"], "en_avance": r["avance"], "en_retard": r["retard"],
                         "statut": r["statut_retard"], "exemples": r["precisions_avance"][:120]}
                        for r in villes.lags(rows, lead, follow)][:limit]
    elif rows is not None:
        manque("relevé ville par ville", "autocomplete_villes")

    # Termes suivis, demande au Maroc, presse métier, repérages faits à la main.
    out["termes"] = part("termes suivis", lambda: termes.pour_le_plan(store, today), None)
    if out["termes"] is not None and not out["termes"].get("jour"):
        manque("termes suivis", "autocomplete")
    out["demande_maroc"] = part("demande au Maroc", lambda: demande.pour_le_plan(store, today, limit=5), [])
    asked = [d for d in store.days("autocomplete") if d <= today]
    if not out["demande_maroc"] and not asked:
        manque("demande au Maroc", "autocomplete")
    # Un relevé de plus de 3 jours : rien n'y est « nouveau » cette semaine.
    out["demande_ancien"] = bool(asked) and (today - asked[-1]).days > termes.STALE_DAYS
    out["presse"] = part("presse métier", lambda: medias.pour_le_plan(store, today), None)
    out["reperages"] = part("repérages", lambda: saisie.pour_le_plan(store, today), None)
    out["palmares"] = part("palmarès Amazon.fr et Jumia", lambda: palmares.pour_le_plan(store, today), None)

    # Règles et plateformes : fiches à relire, échéances, pages officielles des verrous.
    out["regles"] = part("règles", lambda: rules.pour_le_plan(today), None)
    out["verrous"] = part("veille des verrous", lambda: verrous.pour_le_plan(store, today), None)

    # Ce qui a changé d'une semaine à l'autre (instantanés écrits par « radar semaine » et « radar export »).
    out["changements"] = part("changements", lambda: instantane.pour_le_plan(
        paths.workspace() / "instantanes", today, actuel=instantane_semaine), None)

    # Initiatives digitales pour vos limites (scénario par défaut : vos limites, avec l'IA).
    ini = part("initiatives", lambda: initiatives.pour_le_plan(initiatives.load_profile(), today, scenario=scenario,
                                                               precedent=precedent), None)
    out["initiatives"] = ini
    for key in ("initiatives_france", "initiatives_maroc"):
        cell = (ini or {}).get(key) or {}
        best = cell.get("candidat") or cell.get("moins_mauvaise")
        out[key] = [{**best, "paie_votre_heure": bool(cell.get("candidat"))}] if best else []

    # Relevés manquants ou trop vieux pour les tendances et les apps (sources coupées ignorées).
    late = part("fraîcheur des relevés", lambda: reactive.avertissements(store, today), [])
    out["sans_releve"] = vides
    out["sources_coupees"] = sorted(coupees)
    out["erreurs"] = vides + [w for w in late if w not in vides]
    out["erreurs_techniques"] = part.erreurs if parties is None else []
    return out


# ------------------------------------------------------------------ plan complet

# TikTok n'ouvre ses tendances à aucune API : le radar ne les voit que par vous, une fois par semaine.
RAPPEL_TIKTOK = ("Rappel TikTok (5 minutes) : hashtags et produits populaires en France sur le Creative Center "
                 "de TikTok ; notez ce qui touche le magasin avec « radar saisie ».")
ACTION_TIKTOK = "5 minutes sur le Creative Center de TikTok (France), puis noter avec radar saisie"
# Ni Amazon ni Jumia n'ouvrent leurs meilleures ventes : le palmarès se note à la main, le même lundi.
RAYONS_PALMARES = ["maison", "beauté", "cadeaux"]


def action_a_la_main(rayons: list[str] | None = None) -> str:
    """Le relevé à la main du lundi : palmarès Amazon.fr et Jumia (radar palmares), puis TikTok (radar saisie)."""
    noms = [r.lower() for r in (rayons or RAYONS_PALMARES)]
    return ("relevé à la main (15 minutes) : les 10 premiers d'Amazon.fr et de Jumia Maroc "
            f"({', '.join(noms)}) avec radar palmares, puis le Creative Center de TikTok (France) avec radar saisie")


def actions(plan: dict[str, Any], today: date) -> list[dict[str, Any]]:
    """3 à 5 actions concrètes et datées pour la semaine, tirées du plan (sans IA).

    Dans l'ordre des jours, celles d'aujourd'hui d'abord (la commande en tête) : la coupe à 5 n'ôte
    jamais une action du jour au profit d'une action plus lointaine. Ce qui rend le plan douteux (pas
    de relevé, vieux relevé, partie magasin en erreur) passe avant tout.
    """
    tete: list[dict[str, Any]] = []
    out: list[dict[str, Any]] = []
    days = (today + timedelta(days=k) for k in range(1, 14))
    workdays = (d for d in days if d.weekday() != 6)          # pas de tâche le dimanche
    consignes = CONSIGNES.get(plan.get("deploiement") or "", CONSIGNES["serveur"])

    def action(quand: date, texte: str, genre: str, echeance: date | None = None) -> dict[str, Any]:
        return {"quand": quand.isoformat(), "echeance": (echeance or quand).isoformat(), "genre": genre, "action": texte}

    def add(quand: date, texte: str, genre: str, echeance: date | None = None) -> None:
        out.append(action(quand, texte, genre, echeance))

    if not plan.get("releve") and not plan.get("magasin_en_erreur"):
        tete.append(action(today, consignes["sans_releve"], "relevé"))
    cmd = plan.get("commande") or {}
    for s in [s for s in plan.get("saisons", []) if s.get("statut") == "commander"][:2]:
        prods = (plan.get("saisons_produits") or {}).get(s["id"], [])[:3]
        deadline = _date(s.get("date_limite_commande")) or today
        mine = next((c for c in cmd.get("saisons", []) if c["saison"]["id"] == s["id"]), None)
        if mine and mine.get("lignes"):
            how = " (quantités et prix plus bas)"
        elif cmd.get("couts") in ("absent", "illisible"):
            how = ". Notez d'abord vos coûts d'achat (config/couts.toml)"
        else:
            how = ""
        add(today, f"commander pour {s['label']}" + (f" ({', '.join(prods)})" if prods else "") + how,
            "commander", deadline)
    shelf_items, online_items = rayon_et_en_ligne(plan)
    shelf = [i["terme"] for i in shelf_items][:3]
    if shelf:
        add(next(workdays), f"préparer la mise en avant de {_et(shelf)} (rayon, vitrine)", "rayon")
    online = [i["terme"] for i in online_items][:2]
    if online:
        add(next(workdays), f"photographier et annoncer en ligne {_et(online)} (statut WhatsApp, Instagram)",
            "en ligne")
    pros = plan.get("pros_semaine") or (plan.get("pros") or [])[:3]
    if pros:
        add(next(workdays), "appeler des professionnels de Fès, " + ", ".join(
            p["secteur"] + (f" (coffret {p['coffret']})" if p.get("coffret") else "") for p in pros[:3]), "appeler")
    restock = (plan.get("ventes") or {}).get("reassortir") or []
    if restock and len(tete) + len(out) < 5:
        add(next(workdays), "réassortir : " + ", ".join(
            p["produit"] + (f" ({p['reassort_pieces']} pièces)" if p.get("reassort_pieces") else "") for p in restock[:3]),
            "réassort")
    broken = [e.split(" : ")[0] for e in plan.get("erreurs_techniques") or []]
    if broken:
        fix = action(today, f"corriger ou signaler les parties en erreur ({_et(list(dict.fromkeys(broken)))}), "
                            "voir « État du relevé »", "erreur")
        (tete if plan.get("magasin_en_erreur") else out).append(fix)
    alerts = plan.get("alertes_sante") or []
    if plan.get("releve") and int(plan.get("age_releve_jours") or 0) > assortiment.RELEVE_MAX_JOURS:
        tete.insert(0, action(today, consignes["vieux_releve"], "relevé"))
    elif plan.get("releve") and alerts and len(tete) + len(out) < 5:
        add(today, f"vérifier le relevé du radar ({_nb(len(alerts), 'alerte')} dans « État du relevé »)", "relevé")
    pal = (plan.get("vision") or {}).get("palmares") or {}
    pistes = [p["produit"] for p in pal.get("pistes") or []][:3]
    if pistes and len(tete) + len(out) < 5:
        add(next(workdays), f"demander un prix d'achat pour {_et(pistes)} (en tête sur Amazon.fr, absents de Jumia), "
                            "à Casablanca ou à Aubervilliers", "piste")
    if len(tete) + len(out) < 5:
        add(today, ACTION_TIKTOK if pal.get("a_jour") else action_a_la_main(pal.get("rayons")), "repérage")
    out.sort(key=lambda a: (a["quand"], a["genre"] != "commander"))    # tri stable : l'ordre d'ajout reste
    return (tete + out)[:5]


def _ligne_palmares(pal: dict[str, Any]) -> str:
    """Une phrase pour le palmarès Amazon.fr contre Jumia (radar palmares)."""
    head = "Palmarès Amazon.fr contre Jumia"
    if not pal.get("releve"):
        return f"{head} : aucune liste notée ; 10 minutes ce lundi avec « radar palmares »."
    head += f" (relevé du {jour(pal['releve'])}{', listes anciennes' if pal.get('ancien') else ''})"
    bits = []
    if pal.get("pistes"):
        bits.append("pistes, en tête en France et absentes de Jumia : " + _liste([p["produit"] for p in pal["pistes"]], 4))
    if pal.get("en_avance"):
        bits.append("en avance en France : " + _liste([p["produit"] for p in pal["en_avance"]], 3))
    if not bits:
        bits.append("aucune piste cette semaine")
    if pal.get("manque"):
        bits.append("à relever : " + ", ".join(pal["manque"]))
    return f"{head} : " + " ; ".join(bits) + "."


def _quand(a: dict[str, Any], today: date) -> str:
    if a.get("genre") == "commander":
        return f"Avant le {jour(a['echeance'])}"
    d = _date(a.get("quand"))
    if d is None or d <= today:
        return "Aujourd'hui"
    return _cap(jour_semaine(d))


def build(store: RawStore, today: date, cfg: dict[str, Any] | None = None, *,
          entries: list[dict[str, Any]] | None = None, precedent: dict[str, Any] | None = None,
          scenario: str | None = None, instantane_semaine: dict[str, Any] | None = None,
          parties: Parties | None = None) -> dict[str, Any]:
    """Le plan complet (n'écrit rien). `entries` : journal d'exécution (par défaut <store>/runs) ;
    `precedent` : le plan de la semaine passée (par défaut le dernier <espace>/semaine/plan-*.json) ;
    `instantane_semaine` : l'instantané de la semaine, s'il est déjà calculé (voir run) ;
    `parties` : les erreurs déjà notées avant le plan (run)."""
    from . import commande, health, ventes

    part = parties if parties is not None else Parties()
    cfg = cfg if cfg is not None else part("réglages de l'assortiment", assortiment.load_config, None)
    if precedent is None:
        precedent = plan_precedent(paths.workspace() / "semaine", today)
    plan = part("magasin", lambda: assortiment.weekly_plan(store, today, cfg), None) if cfg is not None else None
    if plan is None:
        plan = {"releve": None, "magasin_en_erreur": True,
                "message": "Partie magasin en erreur : voir « État du relevé »."}
    plan.setdefault("semaine_du", today.isoformat())
    if not plan.get("releve") and cfg is not None:
        plan.setdefault("saisons", part("saisons", lambda: assortiment.seasons_status(cfg, today), []))
        plan.setdefault("saisons_produits", {})
    sources_cfg = part("réglages des sources", lambda: settings.load("sources").get("source", {}), {})
    coupees = part("réglages des sources", lambda: health.source_settings(sources_cfg)[1], set())
    plan["commande"] = part("commande de saison", lambda: commande.pour_le_plan(store, today, cfg), None) \
        if cfg is not None else None
    plan["ventes"] = part("ventes", lambda: ventes.pour_le_plan(store, today, cfg=cfg), None)
    plan["deploiement"] = deploiement()
    plan["vision"] = vision(store, today, scenario=scenario, precedent=(precedent or {}).get("vision", {}).get("initiatives"),
                            parties=part, coupees=coupees, instantane_semaine=instantane_semaine)
    if entries is None:
        entries = part("journal d'exécution", lambda: list(RunLog(store.root).entries()), [])
    plan["sante"] = part("santé des relevés", lambda: health.report(entries, today), [])
    hp = part("santé des relevés", lambda: health.pour_le_plan(entries, today), None) or {}
    plan["alertes_sante"] = hp.get("alertes", [])      # health lit RADAR_DEPLOIEMENT : consignes déjà dites pour la Console
    plan["releve_a_jour"] = hp.get("a_jour")
    plan["sources_en_retard"] = hp.get("en_retard", [])
    plan["vision"]["erreurs_techniques"] = list(part.erreurs)
    plan["erreurs_techniques"] = list(part.erreurs)
    bits = []
    plan["alerte_magasin"] = plan.get("alerte")       # l'alerte du relevé du magasin seule (« État du relevé » y renvoie)
    if plan.get("alerte"):
        bits.append(plan["alerte"])
    if not plan.get("releve") and not plan.get("magasin_en_erreur"):
        bits.append("Pas de relevé de l'assortiment : le magasin n'est pas dans ce plan.")
    if part.erreurs:
        bits.append("Parties du plan en erreur, à signaler : " + ", ".join(e.split(" : ")[0] for e in part.erreurs) + ".")
    plan["alerte"] = " ".join(bits) or None
    plan["a_faire"] = actions(plan, today)
    plan["messages"] = messages(plan)
    return plan


# ------------------------------------------------------------------ texte

def _bloc_tete(plan: dict[str, Any]) -> list[str]:
    today = _date(plan.get("semaine_du")) or date.today()
    head = f"Radar du {jour_semaine(today)}"
    if plan.get("releve"):
        head += f" (relevé du magasin : {jour(plan['releve'])})"
    lines = [head]
    if plan.get("alerte"):
        lines += _wrap(f"Attention : {plan['alerte']}", "", "")
    lines += ["", "Cette semaine"]
    for n, a in enumerate(plan.get("a_faire", []), 1):
        lines += _wrap(f"{_quand(a, today)} : {a['action']}.", f"{n}. ", "   ")
    if not plan.get("a_faire"):
        lines.append("Rien d'urgent : aucune action datée cette semaine.")
    return lines


def _saison(s: dict[str, Any]) -> str:
    approx = " (date approchée)" if s.get("approximatif") else ""
    if s["statut"] == "commander":
        return f"{s['label']} : commander avant le {jour(s['date_limite_commande'])}{approx}"
    if s["statut"] == "à venir":
        start = _date(s["date_limite_commande"])
        window = re.search(r"\d{4}-\d{2}-\d{2}", s.get("action", ""))
        return f"{s['label']} : commandes à partir du {jour(window.group(0) if window else start)}{approx}"
    if s["statut"] == "en cours":
        return f"{s['label']} : en cours jusqu'au {jour(s['fin'])}"
    return f"{s['label']} : trop tard pour commander, vendre le stock reçu"


def _bloc_magasin(plan: dict[str, Any]) -> list[str]:
    lines = ["Magasin"]
    order = {"commander": 0, "en cours": 1, "trop tard pour commander": 2, "à venir": 3}
    def when(s: dict[str, Any]) -> str:     # « à venir » : par date d'ouverture des commandes
        found = re.search(r"\d{4}-\d{2}-\d{2}", s.get("action", "")) if s["statut"] == "à venir" else None
        return found.group(0) if found else s.get("debut", "")

    for s in sorted(plan.get("saisons", []), key=lambda s: (order.get(s["statut"], 9), when(s)))[:5]:
        lines += _wrap(_saison(s))
    cmd = plan.get("commande") or {}
    for c in cmd.get("saisons", []):
        priced = [x for x in c.get("lignes", []) if x.get("pieces")]
        if priced:
            spent = f", {c['engage_dh']:,.0f} DH engagés".replace(",", " ") if c.get("engage_dh") is not None else ""
            lines += _wrap(f"Commande {c['saison']['label']} : " + _liste(
                [f"{x['terme']} {x['pieces']} pièces" for x in priced], 4) + spent + " (détail : radar commande)")
        elif cmd.get("couts") == "illisible":
            lines += _wrap("Commande de saison : config/couts.toml illisible (radar commande).")
    if not plan.get("releve"):
        lines += _wrap(plan.get("message") or f"Assortiment : {SANS_RELEVE}.")
        return lines
    mag = plan.get("magasin", [])
    if mag:
        lines += _wrap("En rayon, ce que Fès cherche : " + _liste([f"{i['terme']} ({niveau(i['fes'])})" for i in mag], 4))
    else:
        lines += _wrap("En rayon : rien de net à Fès cette semaine.")
    if plan.get("a_tester"):
        lines += _wrap("À tester en rayon (Fès les cherche, sans précision) : "
                       + _liste([i["terme"] for i in plan["a_tester"]], 4))
    online = rayon_et_en_ligne(plan)[1]
    if online:
        lines += _wrap("À annoncer d'abord en ligne : " + _liste([i["terme"] for i in online], 5))
    pros = plan.get("pros_semaine") or []
    if pros:
        others = max(0, int(plan.get("pros_total", len(plan.get("pros", [])))) - len(pros))
        lines += _wrap(f"Professionnels de Fès : {_et([p['secteur'] for p in pros])} cette semaine"
                       + (f" ; {_nb(others, 'autre secteur', 'autres secteurs')} "
                          f"{'la semaine suivante' if others == 1 else 'les semaines suivantes'}." if others else "."))
    rivals = [c["terme"] for c in plan.get("concurrents", [])]
    if rivals:
        lines += _wrap("Concurrents vus à Fès : " + _liste(rivals, 3) + " (noms à vérifier).")
    elif plan.get("concurrents_releves") == 0 and plan.get("concurrents_attendus") == 0:
        pass                                    # aucune recherche de concurrents dans la liste du magasin
    elif plan.get("concurrents_releves") == 0 and plan.get("concurrents_poses"):
        lines += _wrap("Concurrents à Fès : relevé coupé avant les concurrents, aucun nom cette semaine.")
    elif plan.get("concurrents_releves") == 0:
        lines += _wrap(f"Concurrents à Fès : {SANS_RELEVE} (au prochain relevé du lundi).")
    else:
        lines += _wrap("Concurrents à Fès : aucun nom relevé cette semaine.")
    v = plan.get("ventes") or {}
    keys = (("reassortir", "à réassortir"), ("revoir_prix_ou_place", "à revoir (prix ou place)"), ("a_sortir", "à sortir"))
    sold = [f"{label} : {_liste([p['produit'] for p in v[k]], 3)}" for k, label in keys if v.get(k)]
    if sold:
        lines += _wrap("Ventes : " + " ; ".join(sold) + ".")
    elif v.get("message"):
        lines += _wrap("Ventes : " + ("aucune vente importée (radar ventes --importer ventes.csv)."
                                      if v["message"].startswith("Aucune vente") else _min(v["message"])))
    ch = plan.get("changements") or {}
    moves = [f"↑ {c['terme']}" for c in ch.get("monte", [])] + [f"↓ {c['terme']}" for c in ch.get("baisse", [])]
    if moves:
        lines += _wrap(f"Depuis le relevé du {jour(ch.get('releve_precedent'))} : " + _liste(moves, 5))
    if plan.get("alertes"):
        lines += _wrap("À vérifier avant de vendre : " + " ; ".join(plan["alertes"]) + ".")
    return lines


def _bloc_vision(plan: dict[str, Any]) -> list[str]:
    v = plan.get("vision") or {}
    lines = ["Vue d'ensemble"]
    names = {"FR": "en France", "MA": "au Maroc"}

    def where(xs: list[str]) -> str:
        return " et ".join(names.get(x, x) for x in xs) if len(xs) < 2 else "en France et au Maroc"

    if v.get("tendances"):
        lines += _wrap("Tendances des États-Unis, du Golfe et de Chine, absentes ici : "
                       + _liste([t["titre"] for t in v["tendances"]], 4) + ".")
    else:
        lines += _wrap("Tendances des États-Unis, du Golfe et de Chine : rien de neuf qui manque ici.")
    apps = v.get("apps_absentes") or []
    if apps:
        others = max(int(v.get("apps_absentes_total") or 0), len(apps)) - len(apps[:3])
        lines += _wrap("Apps fortes ailleurs : " + " ; ".join(
            f"{_court(a['app'])} ({_rang(a['origine'])}, absente {where(a['absente_en'])})"
            for a in apps[:3]) + (f" ; et {_nb(others, 'autre')}." if others > 0 else "."))
    pred = v.get("predictions") or {}
    corridor = pred.get("couloir_france_maroc") or []
    if corridor:
        lines += _wrap("Classées en France, absentes au Maroc : " + _liste(
            [_court(a["app"], 20) for a in corridor], 4, pred.get("couloir_france_maroc_total")) + ".")
    if pred and (pred.get("maturite") or {}).get("releves"):
        mat = pred.get("maturite") or {}
        j = pred.get("journal") or {}
        bits = []
        arrived = pred.get("arrivees") or []
        bits.append(f"{_nb(len(arrived), 'arrivée confirmée', 'arrivées confirmées')} cette semaine" if arrived
                    else "aucune arrivée confirmée cette semaine")
        if j.get("ouvertes"):  # le lundi, « radar detecter » tourne avant le plan
            bits.append(f"{_nb(j['ouvertes'], 'prévision')} au journal"
                        + (f", premier bilan le {jour(j['premier_bilan'])}" if j.get("premier_bilan") else ""))
        elif j.get("a_ecrire"):
            bits.append("journal des prévisions pas encore écrit (radar detecter)")
        if mat.get("releves") is not None and not mat.get("force_testable"):
            bits.append(f"force du signal pas encore notée ({_nb(mat['releves'], 'jour')} de classements)")
        lines += _wrap("Prédictions : " + " ; ".join(bits) + ".")
    prod = v.get("produits") or {}
    if v.get("produits_casablanca_avant_fes"):
        lines += _wrap("Produits de Casablanca pas encore à Fès : " + _liste(
            [p["produit"] + (" (lourd ou fragile)" if "lourd" in p.get("risques", "") else "")
             for p in v["produits_casablanca_avant_fes"]], 4) + ".")
    elif prod.get("releve"):
        lines += _wrap("Produits de Casablanca pas encore à Fès : aucun sans risque cette semaine.")
    if v.get("casablanca_vers_fes"):
        lines += _wrap("Tendances de Casablanca pas encore à Fès : "
                       + _liste([r["sujet"] for r in v["casablanca_vers_fes"]], 5) + ".")
    if v.get("paris_vers_casablanca"):
        lines += _wrap("Tendances de Paris pas encore à Casablanca : "
                       + _liste([r["sujet"] for r in v["paris_vers_casablanca"]], 5) + ".")
    t = v.get("termes") or {}
    if t.get("lignes"):
        terms = [x.split(" : ")[0].split(" (")[0] for x in t["lignes"]]
        lines += _wrap("Vos termes suivis, cherchés à Dubaï ou aux États-Unis, sans précision locale au Maroc "
                       "(prix, ville, « maroc ») : " + _liste(terms, 5) + (" (relevé ancien)." if t.get("ancien") else "."))
    elif t.get("jour"):
        lines += _wrap("Vos termes suivis : aucun en avance ailleurs cette semaine.")
    if v.get("demande_maroc"):
        old = bool(v.get("demande_ancien"))       # un vieux relevé n'a rien de « nouveau » cette semaine
        lines += _wrap("Ce que les gens cherchent au Maroc : " + _liste(
            [d["suggestion"] + (" (nouveau)" if d.get("nouvelle") and not old else "") for d in v["demande_maroc"]], 4)
                       + (" (relevé ancien)." if old else "."))
    press = v.get("presse")
    if press is not None:
        if press.get("articles"):
            lines += _wrap("Presse métier : " + " ; ".join(a["titre"] for a in press["articles"][:3]) + ".")
        else:
            off = "rss_medias" in (v.get("sources_coupees") or [])
            lines += _wrap("Presse métier : " + ("source pas encore activée." if off else "aucun article cette semaine."))
    rep = v.get("reperages")
    if rep is not None:
        week = rep.get("reperages_semaine") or []
        text = _liste([r["titre"] for r in week], 4) if week else "aucun cette semaine (radar saisie)"
        follow = rep.get("suivis") or []
        lines += _wrap(f"Vos repérages (TikTok, Instagram, boutique) : {text}"
                       + (f" ; {_nb(len(follow), 'suivi')} chaque lundi" if follow else "") + ".")
    lines += _wrap(RAPPEL_TIKTOK)
    pal = v.get("palmares")
    if pal is not None:
        lines += _wrap(_ligne_palmares(pal))
    bits = []
    reg = v.get("regles") or {}
    if reg.get("a_relire"):
        bits.append(f"{_nb(reg['a_relire'], 'fiche')} à relire")
    if reg.get("echeances"):
        bits.append(f"{_nb(len(reg['echeances']), 'règle')} à revoir, date dépassée")
    if reg.get("erreurs"):
        bits.append(f"{_nb(reg['erreurs'], 'erreur')} de format")
    ver = v.get("verrous")
    if ver is not None:
        if ver.get("alertes"):
            bits.append(f"{_nb(len(ver['alertes']), 'changement')} sur les pages des plateformes")
        elif not ver.get("dernier_releve"):
            off = "veille_verrous" in (v.get("sources_coupees") or [])
            bits.append("veille des pages officielles " + ("pas encore activée" if off else SANS_RELEVE))
        if ver.get("a_relire_a_la_main"):
            bits.append(f"{_nb(len(ver['a_relire_a_la_main']), 'point')} à relire à la main")
    if bits or reg:
        lines += _wrap("Règles des plateformes : " + (" ; ".join(bits) if bits else "rien à relire")
                       + (" (radar rules, radar verrous)." if bits else "."))
    ch = v.get("changements")
    if ch is not None:
        if ch.get("changements"):
            lines += _wrap(f"Changé depuis la semaine du {jour(ch['depuis'])} : " + " ; ".join(ch["changements"][:3])
                           + (f" ; et {_nb(ch['total'] - 3, 'autre')}." if ch.get("total", 0) > 3 else "."))
        elif ch.get("depuis"):
            lines += _wrap(f"Rien de changé depuis la semaine du {jour(ch['depuis'])}.")
        else:
            lines += _wrap("Changements d'une semaine à l'autre : pas encore d'historique, il se remplit chaque lundi.")
    ini = v.get("initiatives")
    if ini:
        lines += ["", "Initiatives digitales (vos limites, avec l'IA)"]
        for key in ("initiatives_maroc", "initiatives_france"):
            cell = ini.get(key) or {}
            cand = cell.get("candidat") or {}
            test = cand.get("test") or {}
            extra = (f" Test de demande : {test['heures']:g} h et {test['euros']:g} €."
                     if test.get("heures") is not None else "")
            phrase = cell.get("phrase", "")
            phrase = _min(phrase) if phrase.startswith("Aucune") else phrase
            lines += _wrap(f"{cell.get('titre', key)} : {phrase}.{extra}".replace("..", "."))
        if ini.get("inchange_depuis"):
            lines += _wrap(f"Choix inchangé depuis le {jour(ini['inchange_depuis'])}.")
    return lines


def _bloc_etat(plan: dict[str, Any]) -> list[str]:
    v = plan.get("vision") or {}
    lines = ["État du relevé"]
    alerts = plan.get("alertes_sante") or []
    for a in alerts[:6]:
        lines += _wrap(a)
    if len(alerts) > 6:
        lines.append(f"• Et {_nb(len(alerts) - 6, 'autre')} (radar health).")
    missing = [re.sub(r"\(dernier : (\d{4}-\d{2}-\d{2})\)", lambda m: f"(dernier le {jour(m.group(1))})", x)
               for x in v.get("erreurs") or []]
    if not alerts and plan.get("releve_a_jour"):
        # Collecte à jour, mais des requêtes du magasin sans réponse : ne pas dire « à jour ». L'alerte du
        # relevé, déjà en tête du plan, n'est pas répétée.
        told = bool(plan.get("alerte_magasin"))
        trou = assortiment.manques(plan.get("releve_etat"), detail=not told)
        if trou:
            lines += _wrap(f"Relevés faits, mais {trou}" + (" (détail en tête du plan)." if told else "."))
        elif told:
            lines.append("• Relevés faits, mais le relevé du magasin est à revoir (détail en tête du plan).")
        elif not missing:
            lines.append("• Relevés à jour.")
    if missing:
        lines += _wrap("Sans relevé ou trop vieux : " + " ; ".join(missing) + ".")
    tech = plan.get("erreurs_techniques") or []
    if tech:
        lines += _wrap("Parties du plan en erreur, à signaler : " + " ; ".join(tech) + ".")
    head = ((v.get("predictions") or {}).get("journal") or {}).get("empreinte")
    if head and head.strip("0"):
        # Publiée hors du dépôt par ce message : elle date les prévisions (ledger --anchor la note aussi).
        lines += _wrap(f"Empreinte du journal des prévisions : {head[:16]} (preuve de date, à garder).")
    return lines


def blocs(plan: dict[str, Any]) -> list[str]:
    return ["\n".join(b) for b in (_bloc_tete(plan), _bloc_magasin(plan), _bloc_vision(plan), _bloc_etat(plan))]


def render(plan: dict[str, Any]) -> str:
    return "\n\n".join(blocs(plan))


def _couper(line: str, limite: int) -> list[str]:
    """Une ligne plus longue que `limite`, en tranches coupées à une espace (net, faute d'espace)."""
    out = []
    while len(line) > limite:
        cut = line.rfind(" ", 1, limite + 1)
        if cut <= 0:
            out.append(line[:limite])
            line = line[limite:]
        else:
            out.append(line[:cut])
            line = line[cut + 1:]
    return out + [line]


def messages(plan: dict[str, Any], limite: int = LIMITE_MESSAGE) -> list[str]:
    """Messages Telegram déjà composés : les blocs rangés dans le moins de messages possible, chacun sous
    `limite` caractères ; un bloc trop long est coupé à une fin de ligne, sans rien perdre. Une ligne
    plus longue que la limite est coupée à une espace et garde sa place dans le bloc."""
    out: list[str] = []
    current = ""
    for bloc in blocs(plan):
        pieces, piece = [], ""
        for line in bloc.split("\n"):
            for part in _couper(line, limite):
                if piece and len(piece) + 1 + len(part) > limite:
                    pieces.append(piece)
                    piece = part
                else:
                    piece = f"{piece}\n{part}" if piece else part
        pieces.append(piece)
        for p in pieces:
            if current and len(current) + 2 + len(p) > limite:
                out.append(current)
                current = p
            else:
                current = f"{current}\n\n{p}" if current else p
    if current:
        out.append(current)
    return out


# ------------------------------------------------------------------ exécution

RAISONS_ECRITURE = {errno.ENOSPC: "disque plein", errno.EACCES: "accès refusé", errno.EPERM: "accès refusé",
                    errno.EROFS: "disque en lecture seule", errno.EEXIST: "un fichier porte le nom du dossier",
                    errno.ENOTDIR: "un fichier porte le nom du dossier"}
if hasattr(errno, "EDQUOT"):
    RAISONS_ECRITURE[errno.EDQUOT] = "quota du disque atteint"

def _ecriture(exc: OSError, path: Path) -> str:
    """« /…/plan-2026-12-07.json non écrit (disque plein) »."""
    return f"{path} non écrit ({RAISONS_ECRITURE.get(exc.errno or 0) or type(exc).__name__})"


def _signaler(plan: dict[str, Any], erreurs: list[str], today: date) -> None:
    """Ajoute au plan des erreurs d'écriture survenues avant l'envoi : le plan part quand même, et le dit."""
    plan["erreurs_techniques"] = list(plan.get("erreurs_techniques") or []) + erreurs
    plan.setdefault("vision", {})["erreurs_techniques"] = list(plan["erreurs_techniques"])
    names = ", ".join(e.split(" : ")[0] for e in erreurs)
    plan["alerte"] = " ".join(x for x in (plan.get("alerte"), f"Écriture impossible ({names}) : voir « État du relevé ».")
                              if x)
    plan["a_faire"] = actions(plan, today)
    plan["messages"] = messages(plan)


def run(now: datetime, post_url: str | None = None, token: str | None = None, opener=urllib.request.urlopen,
        dry_run: bool = False, sleep=None) -> dict[str, Any]:
    """Calcule le plan, l'écrit (écriture atomique) et l'envoie au flux n8n, même sans relevé.

    Écrit aussi l'instantané de la semaine (<espace>/instantanes) quand il manque ou qu'il est plus ancien :
    le plan compare la semaine à la précédente sans attendre « radar export ». Un plan qu'on ne peut pas
    écrire (dossier bloqué, disque plein) part quand même, avec l'erreur. L'issue de l'envoi est notée
    dans <espace>/semaine/envoi.json : « radar envoyer-plan --en-attente » renvoie un plan non parti.

    Rend {"plan", "post_status" (None sans envoi, 0 si n8n est injoignable), "post_error" (raison en français),
    "erreurs_ecriture" (fichiers non écrits)}.
    """
    from . import envoi as livraison
    from . import export, instantane
    from .reactive import envoi

    store = RawStore(paths.data_dir())
    today = now.date()
    part = Parties()
    dossier_inst = paths.workspace() / "instantanes"
    existant = instantane.lire(instantane.chemin(dossier_inst, today))[0]
    snap = None
    if existant is None or str(existant.get("jour", "")) <= today.isoformat():
        snap = part("instantané de la semaine", lambda: export.instantane_de_la_semaine(store, today), None)
        if snap is not None and not snap.get("rows"):
            snap = None                                   # aucun relevé : rien à garder
    plan = build(store, today, instantane_semaine=snap, parties=part)
    plan["generated_at"] = now.astimezone(timezone.utc).isoformat()
    status, error, failed = None, None, []
    if not dry_run:
        if snap is not None:
            try:
                instantane.ecrire(dossier_inst, snap)
            except OSError as exc:
                failed.append(f"instantané de la semaine : {_ecriture(exc, instantane.chemin(dossier_inst, today))}")
        path = livraison.dossier() / f"plan-{today.isoformat()}.json"
        try:
            atomic_write(path, json.dumps(plan, ensure_ascii=False, indent=1, default=str).encode("utf-8"))
        except OSError as exc:
            failed.append(f"écriture du plan : {_ecriture(exc, path)}")
        if failed:
            _signaler(plan, failed, today)
        if post_url:
            kwargs = {"sleep": sleep} if sleep is not None else {}
            status, error = envoi(post_url, plan, token, opener, **kwargs)
            try:
                livraison.noter(path.parent, path.name, plan, status, error, now)
            except OSError as exc:              # le plan est déjà parti : l'erreur va sur la sortie d'erreur
                note = f"état de l'envoi : {_ecriture(exc, path.parent / livraison.ETAT)}"
                failed.append(note)
                plan.setdefault("erreurs_techniques", []).append(note)
    return {"plan": plan, "post_status": status, "post_error": error, "erreurs_ecriture": failed}


# ------------------------------------------------------------------ commande

def cmd_semaine(args, suite: Callable[[Any], int]) -> int:
    """« radar semaine » : --fichier donne le chemin du dernier plan écrit ; sinon la commande de cli.py
    (code 1 si l'envoi échoue ou si le plan, l'instantané ou l'état de l'envoi n'a pas pu être écrit)."""
    if getattr(args, "fichier", False):
        path = dernier_plan()
        if path is None:
            print(f"aucun plan écrit dans {paths.workspace() / 'semaine'} : lancez « radar semaine »", file=sys.stderr)
            return 1
        print(path)
        return 0
    return suite(args)


def register(sub) -> None:
    """Complète « radar semaine », déclarée dans cli.py : option --fichier."""
    p = sub.choices.get("semaine")
    suite = p.get_default("func") if p is not None else None
    if suite is None:
        return
    p.add_argument("--fichier", action="store_true",
                   help="afficher le chemin du dernier plan écrit (<espace>/semaine/plan-AAAA-MM-JJ.json), sans rien calculer")
    p.set_defaults(func=lambda args: cmd_semaine(args, suite))
