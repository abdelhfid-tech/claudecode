"""Ventes du magasin : importer un export de caisse ou un tableur, puis les croiser avec le relevé.

  radar ventes --importer ventes.csv   ajoute les ventes à <espace>/ventes/ventes.csv (hors du dépôt)
  radar ventes --jumia                 ajoute vos ventes Jumia relevées par la source jumia_ventes (canal jumia)
  radar ventes                         ventes des 4 dernières semaines, par produit, et quoi faire :
      cherché et vendu          → réassortir
      cherché et peu vendu      → revoir le prix ou la place en rayon
      peu cherché et vendu      → achat d'impulsion, à garder
      rien depuis 6 semaines    → à sortir

Colonnes (modèle : config/ventes.example.csv) : date ; produit (ou famille) ; quantite ; prix (prix
d'une pièce en DH, facultatif) ; canal (magasin, en ligne, jumia, pro ; facultatif) ; stock (facultatif :
pièces restantes ce jour-là). Séparateur virgule ou point-virgule, dates AAAA-MM-JJ ou JJ/MM/AAAA,
virgule décimale acceptée. Une ligne avec quantite 0 et un stock note seulement le stock.

Une importation remplace les lignes déjà enregistrées pour le même jour, le même canal et le même
produit : réimporter un fichier corrigé, ou un export qui chevauche le précédent, ne compte rien deux
fois. Une note de stock (quantite 0) ne remplace que la note de stock du même produit : un inventaire
n'efface pas les ventes du jour. Pour effacer une vente enregistrée par erreur, importez la même
ligne avec quantite 0. Le fichier d'origine est gardé dans <espace>/ventes/imports/.

Stock : le dernier stock noté, moins les ventes des jours suivants.

« Cherché » : le relevé assortiment voit le produit cherché à Fès ou au Maroc (niveau 2 ou 3).
Un produit hors du relevé compte comme peu cherché. « Vendu » : au moins 4 pièces en 4 semaines.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import math
import sys
import tomllib
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from . import assortiment, paths
from .commande import nombre
from .fiche import cle, trouver
from .produits import norm_u
from .storage import RawStore, atomic_write

SEMAINES = 4
SEUIL_VENDU = 4        # pièces en 4 semaines : en dessous, « peu vendu »
SIX_SEMAINES = 42      # jours sans vente avant « à sortir »
CLASSES = ["réassortir", "revoir prix ou place", "impulsion à garder", "à sortir", "à surveiller"]
CLES_PLAN = {"réassortir": "reassortir", "revoir prix ou place": "revoir_prix_ou_place",
             "impulsion à garder": "impulsion_a_garder", "à sortir": "a_sortir", "à surveiller": "a_surveiller"}
TITRES = {"réassortir": "Réassortir", "revoir prix ou place": "Revoir le prix ou la place",
          "impulsion à garder": "Achat d'impulsion, à garder", "à sortir": "À sortir", "à surveiller": "À surveiller"}
CHAMPS = ["date", "produit", "famille", "quantite", "prix_dh", "canal", "stock", "fichier"]
COLONNES = {
    "date": "date", "jour": "date",
    "produit": "produit", "article": "produit", "designation": "produit", "libelle": "produit", "concept": "produit",
    "famille": "famille", "categorie": "famille", "rayon": "famille",
    "quantite": "quantite", "quantites": "quantite", "qte": "quantite", "qt": "quantite", "nombre": "quantite",
    "pieces": "quantite", "vendu": "quantite", "vendus": "quantite",
    "prix": "prix", "prix dh": "prix", "prix unitaire": "prix", "prix unitaire dh": "prix", "pu": "prix",
    "prix de vente": "prix",
    "canal": "canal", "stock": "stock", "stock restant": "stock",
}
CANAUX = {
    "magasin": "magasin", "boutique": "magasin", "caisse": "magasin",
    "en ligne": "en_ligne", "internet": "en_ligne", "site": "en_ligne", "whatsapp": "en_ligne", "instagram": "en_ligne",
    "facebook": "en_ligne", "livraison": "en_ligne", "jumia": "jumia",
    "pro": "pro", "pros": "pro", "professionnel": "pro", "professionnels": "pro", "entreprise": "pro", "b2b": "pro",
    "gros": "pro",
}
FORMATS_DATE = ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%d.%m.%Y", "%Y/%m/%d", "%d/%m/%y")


class VentesErreur(ValueError):
    """Fichier absent ou mal formé : message en français, sans trace Python."""


def maintenant() -> datetime:
    """Heure courante (remplacée dans les tests : aucun test ne dépend du jour)."""
    return datetime.now(timezone.utc)


def dossier_ventes(workspace: Path | None = None) -> Path:
    return (workspace or paths.workspace()) / "ventes"


# ------------------------------------------------------------------ lecture d'un fichier importé

def _date(texte: str) -> date:
    t = texte.strip().split(" ")[0].split("T")[0]
    for fmt in FORMATS_DATE:
        try:
            return datetime.strptime(t, fmt).date()
        except ValueError:
            continue
    raise ValueError(texte)


def _canal(texte: str) -> str:
    t = norm_u(texte).replace("_", " ")
    return CANAUX.get(t, "autre") if t else "magasin"


def _fmt(x: float | None) -> str:
    if x is None:
        return ""
    return str(int(x)) if float(x) == int(x) else f"{x:g}"


def lire_csv(chemin: Path) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """(lignes valides, lignes rejetées avec leur numéro et la raison)."""
    chemin = Path(chemin)
    if not chemin.is_file():
        raise VentesErreur(f"Fichier introuvable : {chemin}")
    try:
        raw = chemin.read_bytes()
    except OSError:
        raise VentesErreur(f"Impossible de lire {chemin} : vérifiez les droits du fichier.") from None
    try:
        texte = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        texte = raw.decode("cp1252", "replace")   # export d'un tableur réglé en « Europe de l'Ouest »
    lignes = texte.splitlines()
    if not lignes or not lignes[0].strip():
        raise VentesErreur(f"{chemin.name} est vide. Modèle : config/ventes.example.csv")
    sep = max((";", ",", "\t"), key=lignes[0].count)
    try:
        return _lire_lignes(csv.reader(io.StringIO(texte), delimiter=sep))
    except csv.Error:
        raise VentesErreur(f"{chemin.name} n'est pas un fichier CSV lisible : enregistrez-le en CSV depuis le tableur.") from None


def _lire_lignes(reader: Any) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    entete = next(reader)
    cols: dict[str, int] = {}
    for i, h in enumerate(entete):
        nom = COLONNES.get(norm_u(h).replace("_", " "))
        if nom and nom not in cols:
            cols[nom] = i
    if "date" not in cols or not ({"produit", "famille"} & set(cols)) or not ({"quantite", "stock"} & set(cols)):
        raise VentesErreur("Colonnes attendues : date, produit (ou famille), quantite ; facultatives : prix, canal, "
                           f"stock. Colonnes lues : {', '.join(entete)}. Modèle : config/ventes.example.csv")
    ok, rejets = [], []
    for n, cells in enumerate(reader, start=2):
        if not any(c.strip() for c in cells):
            continue

        def get(k: str) -> str:
            return cells[cols[k]].strip() if k in cols and cols[k] < len(cells) else ""

        try:
            row = _ligne(get)
        except ValueError as exc:
            rejets.append({"ligne": n, "raison": str(exc)})
            continue
        ok.append(row)
    return ok, rejets


def _ligne(get: Any) -> dict[str, Any]:
    try:
        d = _date(get("date"))
    except ValueError:
        raise ValueError(f"date illisible « {get('date')} » (attendu AAAA-MM-JJ ou JJ/MM/AAAA)") from None
    produit, famille = get("produit"), get("famille")
    if not produit and not famille:
        raise ValueError("produit manquant")
    out: dict[str, Any] = {"date": d, "produit": produit, "famille": famille, "canal": _canal(get("canal")),
                           "prix_dh": None, "stock": None, "fichier": ""}
    for champ, nom, cle_out in (("prix", "prix", "prix_dh"), ("stock", "stock", "stock")):
        if get(champ):
            try:
                out[cle_out] = nombre(get(champ))
                if out[cle_out] < 0:
                    raise ValueError
            except ValueError:
                raise ValueError(f"{nom} illisible « {get(champ)} »") from None
    if get("quantite"):
        try:
            out["quantite"] = nombre(get("quantite"))
        except ValueError:
            raise ValueError(f"quantité illisible « {get('quantite')} »") from None
    elif out["stock"] is not None:
        out["quantite"] = 0.0
    else:
        raise ValueError("quantité manquante")
    return out


# ------------------------------------------------------------------ fichier des ventes (espace de travail)

def charger(dossier: Path | None = None) -> list[dict[str, Any]]:
    """Ventes enregistrées dans <espace>/ventes/ventes.csv ; liste vide s'il n'y en a pas."""
    path = (dossier or dossier_ventes()) / "ventes.csv"
    if not path.exists():
        return []
    out = []
    try:
        with path.open(encoding="utf-8", newline="") as fh:
            rows = list(csv.DictReader(fh))
    except (OSError, UnicodeDecodeError, csv.Error):
        raise VentesErreur(f"{path} est abîmé : réimportez vos fichiers de ventes (copies dans imports/).") from None
    for r in rows:
        try:
            out.append({"date": date.fromisoformat(r["date"]), "produit": r.get("produit", ""),
                        "famille": r.get("famille", ""), "quantite": float(r["quantite"] or 0),
                        "prix_dh": float(r["prix_dh"]) if r.get("prix_dh") else None, "canal": r.get("canal") or "magasin",
                        "stock": float(r["stock"]) if r.get("stock") else None, "fichier": r.get("fichier", "")})
        except (KeyError, ValueError, TypeError):
            continue   # ligne abîmée : ignorée, les autres restent lisibles
    return out


def ecrire(dossier: Path, lignes: list[dict[str, Any]]) -> Path:
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(CHAMPS)
    for l in sorted(lignes, key=lambda x: (x["date"], x["canal"], x["produit"], x["famille"])):
        w.writerow([l["date"].isoformat(), l["produit"], l["famille"], _fmt(l["quantite"]), _fmt(l["prix_dh"]),
                    l["canal"], _fmt(l["stock"]), l.get("fichier", "")])
    path = dossier / "ventes.csv"
    atomic_write(path, buf.getvalue().encode("utf-8"))
    return path


def _note_de_stock(l: dict[str, Any]) -> bool:
    return not l["quantite"] and l["stock"] is not None


def _place(l: dict[str, Any]) -> tuple[date, str, str, bool]:
    """Ce qu'une ligne importée remplace : même jour, même canal, même produit (ou famille), et
    même sorte (vente ou note de stock)."""
    produit = cle(l["produit"]) if l["produit"] else "famille:" + cle(l["famille"])
    return l["date"], l["canal"], produit, _note_de_stock(l)


def importer(chemin: Path, dossier: Path | None = None, now: datetime | None = None) -> dict[str, Any]:
    """Ajoute un fichier de ventes. Chaque ligne remplace celles du même jour, canal et produit déjà
    enregistrées ; une note de stock ne remplace qu'une note de stock."""
    dossier = dossier or dossier_ventes()
    now = now or maintenant()
    chemin = Path(chemin)
    lignes, rejets = lire_csv(chemin)
    out: dict[str, Any] = {"importees": len(lignes), "remplacees": 0, "jours": 0, "rejets": rejets,
                           "fichier": str(dossier / "ventes.csv"), "du": None, "au": None}
    if not lignes:
        return out
    nom = f"{now.strftime('%Y%m%dT%H%M%S')}-{chemin.name}"
    n = 1
    while (dossier / "imports" / nom).exists():   # deux importations dans la même seconde
        n += 1
        nom = f"{now.strftime('%Y%m%dT%H%M%S')}-{n}-{chemin.name}"
    for l in lignes:
        l["fichier"] = nom
    couverts = {_place(l) for l in lignes}
    existantes = charger(dossier)
    gardees = [l for l in existantes if _place(l) not in couverts]
    ecrire(dossier, gardees + lignes)
    atomic_write(dossier / "imports" / nom, chemin.read_bytes())
    out.update({"remplacees": len(existantes) - len(gardees), "jours": len({k[0] for k in couverts}),
                "du": min(l["date"] for l in lignes).isoformat(), "au": max(l["date"] for l in lignes).isoformat()})
    return out


# ------------------------------------------------------------------ analyse

def _identite(l: dict[str, Any], cfg: dict[str, Any], fams: dict[str, dict[str, Any]]) -> tuple[str, str, Any, Any]:
    """(clé, nom affiché, famille, concept) d'une ligne de vente, rattachée à la liste assortiment si possible."""
    if l["produit"]:
        found = trouver(l["produit"], cfg)
        if found:
            return cle(found[1]["fr"]), found[1]["fr"], found[0], found[1]
        fam = fams.get(cle(l["produit"]))
        if fam:
            return "famille:" + fam["id"], fam.get("label", fam["id"]), fam, None
        return cle(l["produit"]), l["produit"], None, None
    fam = fams.get(cle(l["famille"]))
    if fam:
        return "famille:" + fam["id"], fam.get("label", fam["id"]), fam, None
    return "famille:" + cle(l["famille"]), l["famille"], None, None


def niveau_demande(r: dict[str, Any]) -> int:
    """Demande d'achat à Fès : 0 pour un produit que Fès fabrique (on y cherche les ateliers, pas un magasin)."""
    return r.get("niveau_demande_fes", r["niveau_fes"])


def provenance(r: dict[str, Any]) -> bool:
    return r.get("verdict") == assortiment.VERDICTS[6]


def _cherche(r: dict[str, Any]) -> bool:
    return niveau_demande(r) >= 2 or r["niveau_maroc"] >= 2


def _demande(fam: Any, concept: Any, rows: list[dict[str, Any]]) -> tuple[str, bool]:
    """Ce que dit le relevé : (phrase, cherché ou non)."""
    if concept:
        r = next((x for x in rows if x["concept"] == assortiment.concept_id(concept)), None)
        if r is None:
            return "pas dans le relevé", False
        if niveau_demande(r) >= 2:
            return f"cherché à Fès ({r['fes']})", True
        if r["niveau_maroc"] >= 2:
            return f"cherché au Maroc ({r['maroc']})", True
        if provenance(r):
            return "fabriqué à Fès (provenance) : on y cherche les ateliers, pas un magasin", False
        return "peu cherché sur Google", False
    if fam:
        mine = [x for x in rows if x["famille"] == fam["id"]]
        n = sum(_cherche(x) for x in mine)
        if mine and n * 4 >= len(mine):
            return f"famille cherchée ({n} produits sur {len(mine)})", True
        return ("achat d'impulsion, peu cherché" if fam.get("impulsion") else "famille peu cherchée"), False
    return "pas dans le relevé", False


def _tendance(sem: list[float]) -> str:
    moitie = len(sem) // 2
    avant, recent = sum(sem[:moitie]), sum(sem[moitie:])
    if avant + recent == 0:
        return "aucune vente"
    if avant == 0:
        return "nouveau"
    if recent >= avant * 1.25 and recent - avant >= 2:
        return "en hausse"
    if recent <= avant * 0.75 and avant - recent >= 2:
        return "en baisse"
    return "stable"


def analyser(ventes: list[dict[str, Any]], today: date, releve: list[dict[str, Any]],
             cfg: dict[str, Any], semaines: int = SEMAINES, seuil: float = SEUIL_VENDU) -> dict[str, Any]:
    """Fonction pure : ventes par produit sur `semaines` semaines, tendance, et croisement avec le relevé."""
    debut = today - timedelta(days=7 * semaines - 1)
    futures = [l for l in ventes if l["date"] > today]
    ventes = [l for l in ventes if l["date"] <= today]
    fams: dict[str, dict[str, Any]] = {}
    for f in cfg.get("famille", []):
        fams[cle(f["id"])] = f
        fams.setdefault(cle(f.get("label", "")), f)
    groupes: dict[str, dict[str, Any]] = {}
    idents: dict[tuple[str, str], tuple[str, str, Any, Any]] = {}
    for l in ventes:
        ident = (l["produit"], l["famille"])
        if ident not in idents:                 # un même produit revient sur des centaines de lignes
            idents[ident] = _identite(l, cfg, fams)
        k, nom, fam, concept = idents[ident]
        g = groupes.setdefault(k, {"cle": k, "produit": nom, "fam": fam, "concept_cfg": concept, "lignes": []})
        g["lignes"].append(l)
    produits = []
    for g in groupes.values():
        lignes = sorted(g["lignes"], key=lambda x: x["date"])
        sem = [0.0] * semaines
        canaux: dict[str, float] = {}
        ca = 0.0
        for l in lignes:
            if debut <= l["date"] <= today:
                sem[semaines - 1 - (today - l["date"]).days // 7] += l["quantite"]
                canaux[l["canal"]] = canaux.get(l["canal"], 0) + l["quantite"]
                if l["prix_dh"] is not None:
                    ca += l["quantite"] * l["prix_dh"]
        total = sum(sem)
        vendues = [l["date"] for l in lignes if l["quantite"] > 0]
        derniere = max(vendues) if vendues else None
        stocks = [l for l in lignes if l["stock"] is not None]
        note = stocks[-1] if stocks else None
        stock = None
        if note is not None:            # le stock noté, moins ce qui s'est vendu depuis
            depuis = sum(l["quantite"] for l in lignes if l["date"] > note["date"])
            stock = max(0.0, note["stock"] - depuis)
        ref = derniere or lignes[0]["date"]
        a_sortir = (today - ref).days >= SIX_SEMAINES
        phrase, cherche = _demande(g["fam"], g["concept_cfg"], releve)
        reassort = None
        if a_sortir:
            classe = "à sortir"
            conseil = ("rien vendu depuis 6 semaines : à sortir (promotion, lot, retour au fournisseur)"
                       + (" ; il est cherché sur Google : essayez d'abord un autre prix ou une autre place" if cherche else ""))
        elif total >= seuil and cherche and stock is not None and stock >= total:
            classe = "à surveiller"
            conseil = (f"cherché et vendu, stock suffisant ({_fmt(stock)} pièces pour {_fmt(total)} vendues "
                       "en 4 semaines) : pas de réassort pour l'instant")
        elif total >= seuil and cherche:
            classe = "réassortir"
            reassort = max(1, math.ceil(total - (stock or 0)))
            conseil = (f"réassortir {reassort} pièces (4 semaines de ventes"
                       + (", stock déduit)" if stock is not None else ")"))
        elif total >= seuil:
            classe, conseil = "impulsion à garder", "se vend sans être cherché : à garder, près de la caisse ou en vitrine"
        elif cherche:
            classe, conseil = "revoir prix ou place", "cherché mais peu vendu : revoir le prix ou la place en rayon"
        else:
            classe, conseil = "à surveiller", "peu vendu et peu cherché : à surveiller"
        produits.append({
            "produit": g["produit"], "cle": g["cle"],
            "concept": assortiment.concept_id(g["concept_cfg"]) if g["concept_cfg"] else None,
            "famille": g["fam"].get("label", g["fam"]["id"]) if g["fam"] else "",
            "pieces_4s": total, "semaines": sem, "tendance": _tendance(sem), "ca_4s_dh": round(ca, 2),
            "canaux": canaux, "derniere_vente": derniere.isoformat() if derniere else None,
            "stock": stock, "semaines_de_stock": round(stock / (total / semaines), 1) if stock is not None and total > 0 else None,
            "recherche": phrase, "cherche": cherche, "classe": classe, "conseil": conseil, "reassort_pieces": reassort,
            # Champs ajoutés : stock tel que noté et sa date, vendu (au moins le seuil en 4 semaines).
            "stock_note": note["stock"] if note else None, "stock_date": note["date"].isoformat() if note else None,
            "vendu": total >= seuil,
        })
    produits.sort(key=lambda p: (CLASSES.index(p["classe"]), -p["pieces_4s"], p["produit"]))
    avert = []
    if futures:
        avert.append(f"{len(futures)} ligne(s) datée(s) après le {today.isoformat()} : ignorées.")
    if ventes and (today - min(l["date"] for l in ventes)).days < SIX_SEMAINES:
        avert.append("Moins de 6 semaines de ventes : rien n'est encore classé « à sortir ».")
    if ventes and not releve:
        avert.append("Aucun relevé assortiment : tous les produits comptent comme peu cherchés.")
    return {"periode": {"debut": debut.isoformat(), "fin": today.isoformat(), "semaines": semaines},
            "lignes_lues": len(ventes),
            "derniere_vente": max(l["date"] for l in ventes).isoformat() if ventes else None,
            "produits": produits, "avertissements": avert}


def tableau(store: RawStore, today: date, dossier: Path | None = None, cfg: dict[str, Any] | None = None,
            releve: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    """Ventes enregistrées, analysées ; `releve` évite de recalculer assortiment.table() s'il est déjà connu."""
    cfg = cfg if cfg is not None else assortiment.load_config()
    ventes = charger(dossier)
    if releve is None:
        releve = assortiment.table(store, None, cfg, today) if ventes else []
    return analyser(ventes, today, releve, cfg)


def resume_par_cle(store: RawStore, today: date, dossier: Path | None = None, cfg: dict[str, Any] | None = None,
                   releve: list[dict[str, Any]] | None = None) -> dict[str, dict[str, Any]]:
    """Ventes analysées par clé de produit (fiche.cle du terme), pour « radar commande »."""
    return {p["cle"]: p for p in tableau(store, today, dossier, cfg, releve)["produits"]}


def pour_le_plan(store: RawStore, today: date, dossier: Path | None = None,
                 cfg: dict[str, Any] | None = None) -> dict[str, Any]:
    """Pour le plan de la semaine : ce qu'il faut réassortir, revoir, garder ou sortir.

    Rend {"periode": {...}, "derniere_vente": date ISO ou None, "reassortir": [...], "revoir_prix_ou_place": [...],
    "impulsion_a_garder": [...], "a_sortir": [...], "a_surveiller": [...], "message": phrase ou None}.
    Chaque élément : produit, pieces_4s, tendance, recherche, conseil, reassort_pieces (8 au plus par liste).
    """
    try:
        t = tableau(store, today, dossier, cfg)
    except VentesErreur as exc:   # un fichier abîmé ne bloque pas le plan : il est signalé
        t = analyser([], today, [], cfg or {})
        t["erreur"] = str(exc)
    out: dict[str, Any] = {"periode": t["periode"], "derniere_vente": t["derniere_vente"],
                           **{k: [] for k in CLES_PLAN.values()}, "message": t.get("erreur")}
    if t.get("erreur"):
        return out
    if not t["produits"]:
        out["message"] = "Aucune vente enregistrée : radar ventes --importer ventes.csv (modèle : config/ventes.example.csv)."
        return out
    for p in t["produits"]:
        lst = out[CLES_PLAN[p["classe"]]]
        if len(lst) < 8:
            lst.append({k: p[k] for k in ("produit", "pieces_4s", "tendance", "recherche", "conseil", "reassort_pieces")})
    if t["derniere_vente"] and (today - date.fromisoformat(t["derniere_vente"])).days > 10:
        out["message"] = f"Dernière vente importée le {t['derniere_vente']} : importez les ventes récentes."
    return out


def resume(plan: dict[str, Any]) -> list[str]:
    """Lignes courtes pour le plan de la semaine (téléphone)."""
    if plan.get("message") and not any(plan.get(k) for k in CLES_PLAN.values()):
        return [plan["message"]]
    out = []
    for classe, k in CLES_PLAN.items():
        if k == "a_surveiller" or not plan.get(k):
            continue
        out.append(TITRES[classe] + " : " + ", ".join(
            p["produit"] + (f" ({p['reassort_pieces']} pièces)" if p.get("reassort_pieces") else "") for p in plan[k][:6]))
    if plan.get("message"):
        out.append(plan["message"])
    return out


# ------------------------------------------------------------------ affichage

def render(t: dict[str, Any]) -> str:
    if not t["produits"]:
        return ("Aucune vente enregistrée. Importez un export de caisse ou un tableur :\n"
                "  radar ventes --importer ventes.csv\n"
                "Colonnes : date, produit, quantite, prix, canal, stock (modèle : config/ventes.example.csv).")
    p0 = t["periode"]
    lines = [f"Ventes du {p0['debut']} au {p0['fin']} ({p0['semaines']} semaines), dernière vente le {t['derniere_vente']}"]
    for classe in CLASSES:
        mine = [p for p in t["produits"] if p["classe"] == classe]
        if not mine:
            continue
        lines += ["", TITRES[classe]]
        for p in mine:
            if classe == "à sortir":
                quand = f"dernière vente le {p['derniere_vente']}" if p["derniere_vente"] else "jamais vendu"
                lines.append(f"  {p['produit']} : {quand} · {p['recherche']}")
            else:
                lines.append(f"  {p['produit']} : {p['pieces_4s']:g} pièces, {p['tendance']} · {p['recherche']}")
            lines.append(f"    → {p['conseil']}")
    if t["avertissements"]:
        lines.append("")
        lines += [f"Attention : {a}" for a in t["avertissements"]]
    return "\n".join(lines)


def render_import(r: dict[str, Any]) -> str:
    if not r["importees"]:
        lines = ["Rien d'importé."]
    else:
        lines = [f"{r['importees']} ligne(s) importée(s), du {r['du']} au {r['au']} ({r['jours']} jour(s))."]
        if r["remplacees"]:
            lines.append(f"Elles remplacent {r['remplacees']} ligne(s) déjà enregistrée(s) pour les mêmes jours, canal et produit.")
        lines.append(f"Ventes gardées dans {r['fichier']}")
    if r["rejets"]:
        lines.append(f"{len(r['rejets'])} ligne(s) refusée(s) :")
        lines += [f"  ligne {x['ligne']} : {x['raison']}" for x in r["rejets"][:10]]
        if len(r["rejets"]) > 10:
            lines.append(f"  … et {len(r['rejets']) - 10} autre(s)")
        lines.append("Corrigez-les puis réimportez tout le fichier : rien ne sera compté deux fois.")
    return "\n".join(lines)


# ------------------------------------------------------------------ commande

def importer_jumia(store: RawStore, today: date, dossier: Path | None = None, now: datetime | None = None,
                   jours: int = 90) -> dict[str, Any]:
    """Verse dans les ventes les totaux Jumia relevés (source jumia_ventes) des `jours` derniers jours."""
    from .collectors.jumia import lignes_de_vente

    recs = [r for d in store.days("jumia_ventes") if today - d <= timedelta(days=jours)
            for r in store.read("jumia_ventes", d)]
    lignes = lignes_de_vente(recs)
    dossier = dossier or dossier_ventes()
    if not lignes:
        return {"importees": 0, "remplacees": 0, "jours": 0, "rejets": [], "fichier": str(dossier / "ventes.csv"),
                "du": None, "au": None, "jumia": "aucun relevé jumia_ventes : source coupée ou sans identifiants"}
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(["date", "produit", "quantite", "prix", "canal"])
    for l in lignes:
        w.writerow([l["date"], l["produit"], _fmt(l["quantite"]), _fmt(l["prix"]), l["canal"]])
    tmp = dossier / "tmp" / "jumia.csv"
    atomic_write(tmp, buf.getvalue().encode("utf-8"))
    try:
        return importer(tmp, dossier, now=now)
    finally:
        tmp.unlink(missing_ok=True)


def cmd_ventes(args: argparse.Namespace) -> int:
    now = maintenant()
    code = 0
    try:
        if getattr(args, "jumia", False):
            r = importer_jumia(RawStore(paths.data_dir()), now.date(), now=now)
            if args.json:
                print(json.dumps(r, ensure_ascii=False, indent=1))
                return 0 if r["importees"] else 1
            print(r.get("jumia") or render_import(r))
            if not r["importees"]:
                return 1
            print()
        if args.importer:
            r = importer(Path(args.importer).expanduser(), now=now)
            if args.json:
                print(json.dumps(r, ensure_ascii=False, indent=1))
                return 0 if r["importees"] and not r["rejets"] else 1
            print(render_import(r))
            if not r["importees"]:
                return 1
            code = 1 if r["rejets"] else 0
            print()
        t = tableau(RawStore(paths.data_dir()), now.date())
    except VentesErreur as exc:
        print(str(exc), file=sys.stderr)
        return 2
    except tomllib.TOMLDecodeError as exc:
        print(f"assortiment.toml illisible : {exc}", file=sys.stderr)
        return 2
    print(json.dumps(t, ensure_ascii=False, indent=1) if args.json else render(t))
    return code


def register(sub: Any) -> None:
    p = sub.add_parser("ventes", help="ventes du magasin : importer un fichier, puis réassortir, revoir, garder ou sortir")
    p.add_argument("--importer", metavar="FICHIER.csv",
                   help="ajouter un export de caisse ou un tableur (date, produit, quantite, prix, canal, stock)")
    p.add_argument("--jumia", action="store_true",
                   help="ajouter vos ventes Jumia relevées par la source jumia_ventes (totaux par jour et par produit)")
    p.add_argument("--json", action="store_true", help="sortie en JSON (pour un agent ou un script)")
    p.set_defaults(func=cmd_ventes)
