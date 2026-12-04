"""Fiche d'un produit à la demande : « radar fiche matcha », sans attendre le lundi.

La fiche donne le niveau à Fès, à Casablanca et au Maroc, les précisions trouvées, le verdict et
les trois notes (alignement, rentabilité, faisabilité). Elle cherche dans cet ordre :
  1. le dernier relevé assortiment, si le produit est dans la liste (config/assortiment.toml) ;
  2. les fiches déjà demandées ces 7 derniers jours ;
  3. sinon, l'autocomplétion Google, pour ce seul produit : 6 requêtes au plus, avec les mêmes
     motifs que le relevé du lundi (« produit fès », « produit casablanca », « produit maroc »,
     et en arabe avec --ar). Le client du radar respecte robots.txt et les délais de radar/net.py.
Avec --hors-ligne, rien n'est interrogé.

Les réponses obtenues en direct sont gardées sous une source à part (autocomplete_fiche) : elles
ne remplacent jamais le relevé du lundi. Plafond : 20 fiches en direct par jour. Un refus du site
(403, 429, page anti-robot) arrête les fiches en direct jusqu'au relevé du lundi suivant : on
n'insiste jamais. L'état de refus est commun avec le rattrapage : la fiche lit le journal de collecte
(un refus vu depuis lundi par une collecte) et note ses propres refus dans fiche_etat.json, que le
rattrapage lit aussi. Une panne (délais dépassés, erreurs 5xx) n'est pas un refus. Pendant une
collecte, la fiche n'interroge rien (un seul client à la fois sur le même site).

Précisions vides : « matcha fes maroc » ou « fes matcha » n'ajoutent rien à « matcha fès ». La
fiche ne les compte pas comme une précision ; sinon un seul résultat vide suffirait pour afficher
« en train d'arriver ».

Sans --famille, un produit hors de la liste reçoit des notes « à confirmer » : la rentabilité et
la faisabilité dépendent des hypothèses de sa famille (marge, panier, approvisionnement).
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import tomllib
from datetime import date, datetime, timedelta, timezone
from typing import Any, Iterator
from urllib.parse import quote

from . import assortiment, paths, settings
from .net import HttpClient
from .precisions import plier
from .produits import norm_u
from .storage import AlreadyRunning, RawStore, load_json, make_record, run_lock, save_json

SOURCE = "autocomplete_fiche"
MAX_REQUETES = 6
MAX_FICHES_PAR_JOUR = 20
JOURS_GARDES = 7
# Dans <espace>/data : {"jour", "fiches" (compteur du jour), "refus" (refus du jour, « hôte : raison ; … »,
# lu par le rattrapage), "refus_hotes" ({hôte : jour du refus}, gardé jusqu'au lundi suivant)}.
ETAT = "fiche_etat.json"
HOTES = ("suggestqueries.google.com",)    # le site que la fiche interroge (collectors/autocomplete.GOOGLE)
FAMILLE_A_CLASSER = "a_classer"
PLACES = ("fes", "casablanca", "maroc")   # clés des lignes de assortiment.table()
NOMS_LIEUX = {"fes": "Fès", "casablanca": "Casablanca", "maroc": "Maroc"}

# Mots qui n'ajoutent rien à une recherche « produit + lieu » : le pays et les petits mots de liaison,
# plus la ville cherchée écrite autrement (« casa » pour Casablanca, « بفاس » pour Fès). Une suggestion
# qui n'ajoute que ces mots est une précision vide. Une autre ville, elle, reste une vraie précision.
VIDES = {
    "maroc", "morocco", "marruecos", "المغرب", "بالمغرب", "فالمغرب",
    "au", "a", "en", "de", "du", "des", "d", "la", "le", "les", "l", "et", "في",
}
ALIAS_VILLES = [
    {"fes", "fez", "فاس", "بفاس", "لفاس", "وفاس"},
    {"casa", "casablanca", "كازا", "كازابلانكا", "الدار", "البيضاء", "بالدار"},
]


class FicheErreur(ValueError):
    """Faute de saisie : message en français, sans trace Python."""


def maintenant() -> datetime:
    """Heure courante (remplacée dans les tests : aucun test ne dépend du jour)."""
    return datetime.now(timezone.utc)


# ------------------------------------------------------------------ mots et produits

def _singulier(mot: str) -> str:
    return mot[:-1] if len(mot) > 3 and mot[-1] in "sx" else mot


def cle(texte: str) -> str:
    """Clé de comparaison d'un produit : minuscules, sans accents, au singulier.
    « Théières », « théière » et « theiere » donnent la même clé ; « verres-a-the » et « verres à thé » aussi,
    « سلة » et « سله » aussi."""
    return " ".join(_singulier(m) for m in plier(norm_u(texte.replace("_", " "))).split())


def trouver(terme: str, cfg: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]] | None:
    """(famille, concept) de la liste assortiment qui correspond au terme, en français ou en arabe."""
    k = cle(terme)
    if not k:
        return None
    for fam in cfg.get("famille", []):
        for c in fam.get("concepts", []):
            noms = {cle(c.get("fr", "")), cle(c.get("ar", "")), cle(assortiment.concept_id(c))}
            if k in noms:
                return fam, c
    return None


def est_arabe(texte: str) -> bool:
    return any("\u0600" <= ch <= "\u06ff" for ch in texte)


def precision_vide(suggestion: str, requete: str) -> bool:
    """Vrai si la suggestion ne fait que répéter la requête (autre ordre, pluriel, pays ou ville en plus).
    La recherche nue elle-même n'est pas une précision : elle rend Faux."""
    s, q = plier(norm_u(suggestion)), plier(norm_u(requete))
    if s == q:
        return False
    vides = set(VIDES)
    for groupe in ALIAS_VILLES:
        if groupe & set(q.split()):
            vides |= groupe
    produit = [m for m in q.split() if m not in vides]
    if not all(re.search(rf"\b{re.escape(m)}", s) for m in produit):
        return False   # une autre recherche : le relevé ne la compte pas pour ce produit, la fiche non plus
    mots_q = {_singulier(m) for m in q.split()}
    reste = {_singulier(m) for m in s.split()} - mots_q - vides
    return not reste


def nettoyer(suggestions: list[str], requete: str, lieu: re.Pattern[str] | None = None) -> list[str]:
    """Remplace chaque précision vide qui porte le lieu par la recherche nue : elle prouve encore qu'on
    cherche le produit avec ce lieu (niveau 1), sans compter comme une précision (niveau 2 ou 3).
    Une précision vide sans le lieu (« cadre de photo » pour « cadre photo fès ») reste telle quelle :
    le calcul du niveau l'ignore déjà."""
    out: list[str] = []
    for s in suggestions:
        if precision_vide(s, requete) and (lieu is None or lieu.search(norm_u(s))):
            s = requete
        if s not in out:
            out.append(s)
    return out


# ------------------------------------------------------------------ requêtes

def _config_un_produit(cfg: dict[str, Any], fam: dict[str, Any], concept: dict[str, Any]) -> dict[str, Any]:
    """La configuration assortiment réduite à un seul produit : mêmes lieux, intentions, risques et saisons."""
    one = {k: v for k, v in cfg.items() if k not in ("famille", "ecosysteme")}
    one["famille"] = [{**fam, "concepts": [concept]}]
    one["ecosysteme"] = []
    return one


def requetes(one_cfg: dict[str, Any], arabe_seul: bool = False) -> list[dict[str, Any]]:
    """Les requêtes du relevé assortiment pour ce seul produit (6 au plus).
    Produit donné seulement en arabe : Fès, Casablanca et le Maroc, en arabe."""
    # Seulement les requêtes du produit : le relevé complet ajoute des témoins et l'écosystème.
    qs = [q for q in assortiment.plan(one_cfg) if q.get("concept")]
    if arabe_seul:
        qs = [q for q in qs if q["lang"] != "fr"]
        leader = one_cfg.get("leader", "casablanca")
        word = one_cfg.get("city_ar", {}).get(leader)
        if qs and word:
            q0 = qs[0]
            qs.insert(1, {**q0, "place": leader, "query": f"{q0['terme']} {word}"})
    return qs[:MAX_REQUETES]


def _cle_requete(m: dict[str, Any]) -> tuple[str, str, str]:
    return (m.get("place", ""), m.get("lang", ""), norm_u(m.get("query", "")))


def _existants(store: RawStore, cles: set[tuple[str, str, str]], today: date) -> dict[tuple, tuple[date, str, dict]]:
    """Réponses déjà gardées pour ces requêtes : relevés du lundi des 14 derniers jours (comme
    l'assortiment, qui reprend une requête perdue du relevé d'avant), puis fiches des 7 derniers jours.
    Pour chaque requête, la réponse la plus récente l'emporte."""
    found: dict[tuple, tuple[date, str, dict]] = {}

    def take(source: str, d: date) -> None:
        for rec in store.read(source, d):
            m = rec.get("meta", {})
            k = _cle_requete(m)
            if m.get("kind") == "concept" and k in cles and (k not in found or found[k][0] <= d):
                found[k] = (d, source, rec)

    last = assortiment.latest_day(store, today)
    if last:
        for d in store.days(assortiment.SOURCE):
            if last - timedelta(days=assortiment.REPRISE_JOURS) <= d <= last:
                take(assortiment.SOURCE, d)
    for d in store.days(SOURCE):
        if today - timedelta(days=JOURS_GARDES - 1) <= d <= today:
            take(SOURCE, d)
    return found


def _etat(store: RawStore, today: date, lundi: date) -> dict[str, Any]:
    """Compteur du jour des fiches en direct (remis à zéro chaque jour) et refus du site depuis `lundi`.

    Un état écrit à l'ancienne (« refus » du jour seulement, sans « refus_hotes ») garde son refus
    jusqu'au lundi suivant, comme le rattrapage le lit."""
    data, _ = load_json(store.root / ETAT, {})
    data = data if isinstance(data, dict) else {}
    hosts = {h: str(d) for h, d in (data.get("refus_hotes") or {}).items() if isinstance(h, str)}
    if data.get("refus") and isinstance(data.get("jour"), str):
        from .rattrapage import refus_des_fiches

        for host, when in refus_des_fiches(store.root).items():
            hosts[host] = max(hosts.get(host, ""), when)
    hosts = {h: d for h, d in hosts.items() if d >= lundi.isoformat()}
    if data.get("jour") != today.isoformat():
        data = {"jour": today.isoformat(), "fiches": 0, "refus": None}
    data.setdefault("fiches", 0)
    data.setdefault("refus", None)
    data["refus_hotes"] = hosts
    return data


def _refus(store: RawStore, etat: dict[str, Any], lundi: date) -> tuple[str, str] | None:
    """(hôte, jour) du dernier refus du site de la fiche depuis `lundi` : journal de collecte et fiches."""
    from .storage import RunLog, refus_depuis

    seen = refus_depuis(RunLog(store.root).entries(), lundi)
    for host, when in etat.get("refus_hotes", {}).items():
        seen[host] = max(seen.get(host, ""), when)
    found = sorted((when, host) for host, when in seen.items() if host in HOTES)
    return (found[-1][1], found[-1][0]) if found else None


def _client(store: RawStore) -> HttpClient:
    """Le client du radar, avec les délais par site de config/sources.toml et la copie de robots.txt."""
    hosts = settings.load("sources").get("host", {})
    return HttpClient(host_policies=hosts, robots_cache_path=store.root / "robots_cache.json")


def interroger(client: Any, qs: list[dict[str, Any]], now: datetime) -> tuple[list[dict[str, Any]], list[str]]:
    """Interroge l'autocomplétion pour chaque requête ; une requête en échec est signalée, jamais relancée."""
    from .collectors.autocomplete import GOOGLE, parse_google

    records, erreurs = [], []
    for q in qs[:MAX_REQUETES]:
        r = client.request(GOOGLE.format(hl=q["hl"], gl="ma", q=quote(q["query"])))
        label = f"« {q['query']} »"
        if not r.ok:
            erreurs.append(f"{label} : {r.status or r.error}")
            continue
        try:
            suggestions = parse_google(json.loads(r.body.decode("utf-8", "replace")))
        except (ValueError, TypeError):
            erreurs.append(f"{label} : réponse illisible")
            continue
        key = f"concept:{q['concept']}|{q['place']}|{q['lang']}"
        records.append(make_record(SOURCE, "MA", "suggest_assortment", key, suggestions, q, ts=now))
    return records, erreurs


# ------------------------------------------------------------------ fiche

class _Memoire:
    """Relevé en mémoire, lu par assortiment.table() comme un vrai relevé."""

    def __init__(self, records: list[dict[str, Any]], day: date):
        self.records, self.day = records, day

    def days(self, source: str) -> list[date]:
        return [self.day]

    def read(self, source: str, day: date) -> Iterator[dict[str, Any]]:
        return iter(self.records)


def _prix(concept_cle: str, couts: dict[str, Any] | None, cfg: dict[str, Any] | None = None) -> dict[str, Any] | None:
    """Prix conseillé d'après couts.toml. Avec `cfg`, un coût saisi en arabe ou sous un autre nom de la
    liste (« براد » pour la théière) est rattaché au produit, comme dans « radar commande »."""
    if not couts:
        return None
    from . import commande

    produits = commande.couts_rattaches(couts, cfg)[0] if cfg is not None else couts.get("produits", {})
    p = produits.get(concept_cle) or couts.get("produits", {}).get(concept_cle)
    return commande.ligne_prix(p, couts["reglages"]) if p else None


def _produits_hint(store: RawStore, terme: str) -> dict[str, Any] | None:
    """Le radar produits a-t-il déjà vu ce produit (« prix … maroc ») ?"""
    try:
        from . import produits
        for r in produits.table(store):
            if cle(r["produit"]) == cle(terme):
                return {"produit": r["produit"], "casablanca": r["casablanca"], "fes": r["fes"],
                        "verdict": r["verdict"], "releve": r["releve"]}
    except (OSError, ValueError, KeyError):
        return None
    return None


def construire(store: RawStore, terme: str, *, ar: str | None = None, famille: str | None = None,
               hors_ligne: bool = False, now: datetime | None = None, client: Any = None,
               cfg: dict[str, Any] | None = None, couts: dict[str, Any] | None = None) -> dict[str, Any]:
    """La fiche d'un produit. `now` fixe le jour (tests) ; `client` remplace le client HTTP (tests)."""
    now = now or maintenant()
    today = now.date()
    cfg = cfg if cfg is not None else assortiment.load_config()
    terme = " ".join((terme or "").split())
    ar = " ".join((ar or "").split()) or None
    if not terme and not ar:
        raise FicheErreur("Indiquez un produit, par exemple : radar fiche theiere")
    fams = {f["id"]: f for f in cfg.get("famille", [])}
    if famille and famille not in fams:
        raise FicheErreur(f"Famille inconnue « {famille} ». Familles : {', '.join(fams) or 'aucune'}.")
    avert: list[str] = []
    found = trouver(terme, cfg) if terme else None
    found = found or (trouver(ar, cfg) if ar else None)
    arabe_seul = False
    if found:
        fam, concept = found[0], dict(found[1])
        if ar and not concept.get("ar"):
            concept["ar"] = ar
        if famille and famille != fam["id"]:
            avert.append(f"Produit de la famille « {fam.get('label', fam['id'])} » dans votre liste : --famille ignoré.")
    else:
        fam = fams[famille] if famille else {"id": FAMILLE_A_CLASSER, "label": "À classer", "role": "magasin"}
        if est_arabe(terme):
            ar, terme = ar or terme, ""
        arabe_seul = not terme
        concept = {"fr": terme or ar}
        if ar:
            concept["ar"] = ar
    one = _config_un_produit(cfg, fam, concept)
    qs = requetes(one, arabe_seul)
    cid = assortiment.concept_id(concept)
    cles = {_cle_requete(q): q for q in qs}
    trouves = _existants(store, set(cles), today)
    manquantes = [q for k, q in cles.items() if k not in trouves]
    erreurs: list[str] = []
    faites = 0
    if manquantes and hors_ligne:
        avert.append(f"{len(manquantes)} requête(s) pas encore faite(s) : relancez sans --hors-ligne.")
    elif manquantes:
        try:
            with run_lock(store.root):   # pas pendant une collecte : un seul client à la fois sur le même site
                from .health import date_fr
                from .rattrapage import debut_de_semaine

                lundi = debut_de_semaine(now)
                etat = _etat(store, today, lundi)
                refus = _refus(store, etat, lundi)
                if refus:
                    avert.append(f"Google ({refus[0]}) a refusé {date_fr(refus[1], today)} : "
                                 "aucune requête en direct avant le relevé de lundi.")
                elif etat["fiches"] >= MAX_FICHES_PAR_JOUR:
                    avert.append(f"Plafond de {MAX_FICHES_PAR_JOUR} fiches en direct par jour atteint : réessayez demain.")
                else:
                    etat["fiches"] += 1
                    save_json(store.root / ETAT, etat)     # compté avant d'interroger, même si tout échoue
                    client = client or _client(store)
                    recs, erreurs = interroger(client, manquantes, now)
                    faites = len(manquantes)
                    if hasattr(client, "save_robots_cache"):
                        client.save_robots_cache()
                    # Un refus (403, 429, page anti-robot), pas une panne : noté pour les fiches et le rattrapage.
                    refused = getattr(client, "refused", None)
                    refused = sorted((refused if refused is not None else getattr(client, "blocked", {})).items())
                    if refused:
                        etat["refus"] = " ; ".join(f"{host} : {why}" for host, why in refused)
                        etat["refus_hotes"].update({host: today.isoformat() for host, _ in refused})
                        save_json(store.root / ETAT, etat)
                        avert.append(f"Google a refusé ({etat['refus']}) : aucune requête en direct avant le relevé de lundi.")
                    if recs:
                        store.append(SOURCE, recs, today)
                        for rec in recs:
                            trouves[_cle_requete(rec["meta"])] = (today, SOURCE, rec)
        except AlreadyRunning:
            avert.append("Une collecte est en cours : rien n'est interrogé pendant ce temps. Réessayez plus tard.")
    if erreurs:
        avert.append(f"{len(erreurs)} requête(s) sur {faites} sans réponse : lieu non mesuré.")
    nom = concept["fr"] if found else (terme or ar or "")
    out: dict[str, Any] = {
        "produit": nom, "terme": "" if arabe_seul else nom, "terme_ar": concept.get("ar", "") or "", "concept": cid,
        "connu": bool(found), "famille": fam["id"], "famille_label": fam.get("label", fam["id"]),
        "requetes_prevues": len(qs), "requetes_faites": faites, "erreurs": erreurs[:5], "avertissements": avert,
        "sources": [], "prix": _prix(cle(concept.get("fr") or terme or ar or ""), couts, cfg),
    }
    if not trouves:
        hint = _produits_hint(store, terme or ar or "")
        out.update({"releve": None, "radar_produits": hint, "message": (
            "Pas encore relevé." + (" Relancez sans --hors-ligne pour l'interroger (6 requêtes au plus)."
                                     if hors_ligne else ""))})
        return out
    records, places, vus = [], {}, set()
    pats = assortiment.city_patterns(one)
    for k, (d, source, rec) in trouves.items():
        # La requête du plan fait foi : « Pistache fès » tapé aujourd'hui relit « pistache fès » gardé hier.
        m = {**rec.get("meta", {}), "famille": fam["id"], "concept": cid,
             "query": cles.get(k, {}).get("query", rec.get("meta", {}).get("query"))}
        value = nettoyer(rec.get("value") or [], m.get("query", ""), pats.get(m.get("place")))
        records.append({**rec, "meta": m, "value": value})
        places.setdefault(m.get("place"), []).append(len(rec.get("value") or []))
        vus.add((d, "relevé assortiment" if source == assortiment.SOURCE else "fiche en direct"))
    last = max(d for d, _ in vus)
    rows = assortiment.table(_Memoire(records, last), cfg=one, today=today)
    row = rows[0]
    city, leader = one.get("city", "fes"), one.get("leader", "casablanca")
    lieux = []
    for key, place in zip(PLACES, (city, leader, "maroc")):
        niveau = row[f"niveau_{key}"]
        precisions = [p for p in row[f"precisions_{key}"].split(" ; ") if p]
        if place not in places:
            statut, niveau = "non mesuré", None
        elif not any(places[place]):
            statut = "rien proposé par Google"
        else:
            statut = row[key]
        lieux.append({"lieu": key, "nom": NOMS_LIEUX[key], "niveau": niveau, "statut": statut, "precisions": precisions})
        out[key], out[f"niveau_{key}"] = statut, niveau
    if lieux[0]["niveau"] is None:
        avert.append("Fès non mesuré : verdict à confirmer.")
    if (today - last).days > 8:
        avert.append(f"Relevé de plus de 8 jours ({last.isoformat()}).")
    a_classer = fam["id"] == FAMILLE_A_CLASSER
    if a_classer:
        avert.append("Notes à confirmer : ajoutez --famille, parmi " + (", ".join(fams) or "les familles de la liste") + ".")
    out.update({
        "releve": last.isoformat(), "sources": [f"{what} du {d.isoformat()}" for d, what in sorted(vus)],
        "lieux": lieux, "verdict": row["verdict"], "role": row.get("role", ""),
        "alignement": row["alignement"], "rentabilite": row["rentabilite"], "faisabilite": row["faisabilite"],
        "pourquoi_alignement": row.get("pourquoi_alignement", ""), "pourquoi_rentabilite": row.get("pourquoi_rentabilite", ""),
        "pourquoi_faisabilite": row.get("pourquoi_faisabilite", ""), "notes_a_confirmer": a_classer,
        "intentions": row.get("intentions", []), "risques": row.get("risques", []), "saisons": row.get("saisons", []),
        "message": None,
    })
    return out


def non_releves(store: RawStore, cfg: dict[str, Any] | None = None, day: date | None = None) -> dict[str, Any]:
    """Produits de la liste assortiment sans aucune réponse au dernier relevé ni aux reprises des 14 jours
    d'avant (ajoutés depuis, ou requêtes perdues), comme l'assortiment les lit."""
    cfg = cfg if cfg is not None else assortiment.load_config()
    rel = assortiment.releve_state(store, day, cfg)
    d = rel.jour
    seen = {e["concept"] for e in assortiment.concept_entries(cfg) if e["query"] in rel.seen}
    missing = [{"concept": assortiment.concept_id(c), "terme": c["fr"], "famille": fam["id"],
                "famille_label": fam.get("label", fam["id"])}
               for fam in cfg.get("famille", []) for c in fam.get("concepts", [])
               if assortiment.concept_id(c) not in seen]
    return {"releve": d.isoformat() if d else None, "concepts": missing}


# ------------------------------------------------------------------ affichage

def _court(texte: str, n: int = 70) -> str:
    return texte if len(texte) <= n else texte[: n - 1] + "…"


def render(f: dict[str, Any]) -> str:
    titre = f["produit"] + (f" ({f['terme_ar']})" if f.get("terme_ar") and f["terme_ar"] != f["produit"] else "")
    lines = [f"{titre} · {f['famille_label']}"]
    if f.get("message"):
        lines.append(f["message"])
        hint = f.get("radar_produits")
        if hint:
            lines.append(f"Radar produits ({hint['releve']}) : Casablanca {hint['casablanca']} · Fès {hint['fes']}"
                         f" · {hint['verdict']}")
    else:
        lines.append("Source : " + ", ".join(f["sources"])
                     + (f" ({f['requetes_faites']} requêtes)" if f.get("requetes_faites") else ""))
        for lieu in f["lieux"]:
            prec = " ; ".join(lieu["precisions"][:3])
            lines.append(f"{lieu['nom']} : {lieu['statut']}" + (f" · {_court(prec)}" if prec else ""))
        lines.append(f"Verdict : {f['verdict']}")
        notes = f"alignement {f['alignement']} · rentabilité {f['rentabilite']} · faisabilité {f['faisabilite']}"
        lines.append(("Notes à confirmer : " if f.get("notes_a_confirmer") else "Notes sur 100 : ") + notes)
        if f.get("intentions"):
            lines.append("On cherche : " + ", ".join(f["intentions"]))
        if f.get("risques"):
            lines.append("À vérifier : " + " ; ".join(f["risques"]))
    p = f.get("prix")
    if p:
        line = f"Prix conseillé : {p['prix_conseille_dh']:g} DH (coût {p['cout_dh']:g} DH, marge {p['marge_au_prix_conseille']:.0%})"
        if p.get("prix_concurrent_dh"):
            line += f" · concurrent {p['prix_concurrent_dh']:g} DH"
        lines.append(line.replace("%", "\u00a0%"))
    lines += [f"Attention : {a}" for a in f.get("avertissements", [])]
    lines += [f"  - {e}" for e in f.get("erreurs", [])[:3]]
    return "\n".join(lines)


def render_manquants(m: dict[str, Any]) -> str:
    if not m["releve"]:
        return "Aucun relevé assortiment : lancez « collect --only autocomplete_assortiment --cadence weekly »."
    if not m["concepts"]:
        return f"Tous les produits de la liste sont dans le relevé du {m['releve']}."
    lines = [f"Pas dans le relevé du {m['releve']} ({len(m['concepts'])}) :"]
    lines += [f"  {c['terme']} ({c['famille_label']})" for c in m["concepts"]]
    lines.append(f"Pour un produit tout de suite : radar fiche {m['concepts'][0]['terme']}")
    return "\n".join(lines)


# ------------------------------------------------------------------ commande

def cmd_fiche(args: argparse.Namespace) -> int:
    store = RawStore(paths.data_dir())
    try:
        cfg = assortiment.load_config()
        if args.manquants:
            m = non_releves(store, cfg)
            print(json.dumps(m, ensure_ascii=False, indent=1) if args.json else render_manquants(m))
            return 0
        couts = None
        try:
            from . import commande
            couts = commande.charger_couts()
        except ValueError:
            couts = None   # couts.toml mal rempli : « radar commande » le dira ; la fiche s'en passe
        f = construire(store, " ".join(args.produit or []), ar=" ".join(args.ar or []) or None,
                       famille=args.famille, hors_ligne=args.hors_ligne, now=maintenant(), cfg=cfg, couts=couts)
    except FicheErreur as exc:
        print(str(exc), file=sys.stderr)
        return 2
    except tomllib.TOMLDecodeError as exc:
        print(f"assortiment.toml illisible : {exc}", file=sys.stderr)
        return 2
    print(json.dumps(f, ensure_ascii=False, indent=1) if args.json else render(f))
    return 0


def register(sub: Any) -> None:
    p = sub.add_parser("fiche", help="fiche d'un produit à la demande : Fès, Casablanca, Maroc et les trois notes")
    p.add_argument("produit", nargs="*", help="le produit, par exemple : theiere, verres a the, matcha")
    p.add_argument("--ar", nargs="+", metavar="MOT", help="le produit en arabe : Fès et le Maroc sont aussi interrogés en arabe")
    p.add_argument("--famille", help="famille du produit pour les notes (enfants, cuisine, soin…) ; sinon notes à confirmer")
    p.add_argument("--hors-ligne", action="store_true", help="ne rien interroger : seulement ce qui est déjà relevé")
    p.add_argument("--manquants", action="store_true", help="produits de la liste absents du dernier relevé")
    p.add_argument("--json", action="store_true", help="sortie en JSON (pour un agent ou un script)")
    p.set_defaults(func=cmd_fiche)
