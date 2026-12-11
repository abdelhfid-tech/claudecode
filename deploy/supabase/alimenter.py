"""Alimente la base de suivi depuis un export du radar : nouvelles pistes et nouveaux appels.

    python3 deploy/supabase/alimenter.py EXPORT [--prive DOSSIER] [--base suivi.json] [--sortie DOSSIER]

EXPORT est le dossier écrit par « radar export » (achats.json, pros.json) ; --prive, le dossier des
jeux privés (fournisseurs.json, marques.json). --base est l'état actuel de la base : la réponse de
« select suivi.tout() as t » ou la copie téléchargée depuis la page Suivi. Le script écrit des
fichiers SQL (pistes.sql, appels-1.sql…) que Claude exécute avec le connecteur Supabase, dans
l'ordre.

Ce qui est repris :
- pistes : les produits retenus de la page Achats (« à étudier »), et les écartés (« abandonnée »,
  avec la raison) ;
- appels : les fournisseurs (du plus fiable au moins fiable), les marques de priorité A, les
  secteurs de professionnels, puis les marques de priorité B et C.

Une piste ou un appel déjà dans la base (même nom, sans tenir compte des accents ni des
majuscules) n'est jamais réécrit : ce que vous avez changé dans la page reste. Le SQL revérifie
avant chaque ajout. Les coûts du radar sont des hypothèses : ils vont dans les notes, pas dans le
prix d'achat. Aucune vente n'est créée.
"""

from __future__ import annotations

import argparse
import json
import re
import secrets
import sys
import unicodedata
from pathlib import Path

SECTEURS = {
    "assurance": "Agences d'assurance", "clinique": "Cliniques", "banque": "Agences bancaires",
    "traiteur": "Traiteurs", "ecole privee": "Écoles privées", "centre d'appel": "Centres d'appel",
    "hotel": "Hôtels", "concessionnaire": "Concessionnaires auto", "salle des fetes": "Salles des fêtes",
    "riad": "Riads", "spa": "Spas", "maison d'hote": "Maisons d'hôtes", "salle de sport": "Salles de sport",
    "fleuriste": "Fleuristes", "hammam": "Hammams", "negafa": "Neggafas",
    "universite privee": "Universités privées", "creche": "Crèches",
}
FIABILITE = {"forte": 0, "moyenne": 1, "faible": 2}
TAILLE = 60_000  # caractères de données par fichier SQL


def cle(texte: str) -> str:
    """Nom comparable : sans accents, sans majuscules, espaces réduits."""
    t = unicodedata.normalize("NFD", str(texte).lower())
    return " ".join("".join(c for c in t if not unicodedata.combining(c)).split())


def mots(texte: str) -> set[str]:
    return {w[:-1] if len(w) > 3 and w[-1] in "sx" else w
            for w in re.split(r"[^a-z0-9]+", cle(texte))
            if len(w) > 2 and w not in {"les", "des", "pour", "avec", "une", "sur"}}


def meme_produit(a: str, b: str) -> bool:
    A, B = mots(a), mots(b)
    return bool(A and B) and len(A & B) / min(len(A), len(B)) > .5


def coupe(texte: str, n: int) -> str:
    t = " ".join(str(texte).split())
    return t if len(t) <= n else t[: n - 1].rstrip(" ,;:") + "…"


def phrase(texte: str) -> str:
    return str(texte).strip().rstrip(". ") + "."


def dh(x: float) -> str:
    return f"{x:g}".replace(".", ",") + " DH"


def lire_jeu(dossier: Path | None, nom: str) -> list[dict]:
    """Les lignes d'un jeu d'export ({rows, meta} ou liste) ; [] s'il n'existe pas."""
    if dossier is None or not (dossier / f"{nom}.json").is_file():
        return []
    data = json.loads((dossier / f"{nom}.json").read_text(encoding="utf-8"))
    rows = data.get("rows") if isinstance(data, dict) else data
    return [r for r in rows or [] if isinstance(r, dict)]


def lire_base(chemin: Path | None) -> dict:
    """L'état de la base : suivi.tout(), la copie de la page, ou la réponse [{"t": …}] du connecteur."""
    if chemin is None:
        return {}
    data = json.loads(chemin.read_text(encoding="utf-8"))
    if isinstance(data, list) and data and isinstance(data[0], dict):
        data = data[0]
    if isinstance(data, dict) and isinstance(data.get("t"), dict):
        data = data["t"]
    if not isinstance(data, dict) or not ({"pistes", "appels"} & data.keys()):
        raise ValueError("Base illisible : il faut la réponse de « select suivi.tout() as t » ou la copie de la page Suivi.")
    return data


def pistes(achats: list[dict], fournisseurs: list[dict]) -> list[dict]:
    out = []
    for r in achats:
        produit = str(r.get("produit") or "").strip()
        if not produit:
            continue
        rayon = str(r.get("famille_label") or "")[:60] or None
        if r.get("statut") == "retenu":
            reperes = [f["nom"] for f in fournisseurs
                       if any(meme_produit(p, produit) for p in str(f.get("produits", "")).split(";"))
                       or meme_produit(f.get("type", ""), produit)]
            qj, qm = int(r.get("qte_jumia") or 0), int(r.get("qte_magasin") or 0)
            notes = [f"Radar, n° {r.get('rang')} du premier achat : {phrase(r.get('verdict', ''))}",
                     f"Prévu : {qm} pour le magasin, {qj} pour Jumia ({r.get('pourquoi_canal', '')})."]
            if r.get("cout_dh") and r.get("prix_dh"):
                notes.append(f"Coût supposé {dh(r['cout_dh'])} ({r.get('cout_source', 'hypothèse')}), prix visé {dh(r['prix_dh'])}, "
                             f"marge {r.get('marge_pct')} % en magasin, {r.get('marge_jumia_pct')} % sur Jumia.")
            if r.get("zones"):
                notes.append(f"Où acheter : {phrase(r['zones'])}")
            if r.get("a_verifier"):
                notes.append(f"À vérifier : {phrase(r['a_verifier'])}")
            if reperes:
                notes.append("Fournisseurs repérés : " + ", ".join(reperes) + ".")
            ligne = {"produit": coupe(produit, 200), "rayon": rayon, "origine": "radar", "statut": "a_etudier",
                     "canal": "les_deux" if qj and qm else ("jumia" if qj else "magasin"),
                     "ville": r.get("zone") or None, "notes": coupe(" ".join(notes), 2000)}
            if r.get("prix_dh"):
                ligne["prix_vente"] = r["prix_dh"]
            out.append(ligne)
        elif r.get("statut"):
            raison = f" ({r['raison_ecart']})" if r.get("raison_ecart") else ""
            out.append({"produit": coupe(produit, 200), "rayon": rayon, "origine": "radar", "statut": "abandonne",
                        "notes": f"Radar : {phrase(r.get('verdict', ''))} Mis de côté au premier achat{raison} : à reprendre si le budget le permet."})
    return out


def appel_fournisseur(f: dict) -> dict:
    n = [f"Fournisseur ({f.get('type', '')}, fiabilité {f.get('fiabilite', 'inconnue')}).",
         f"Conditions publiées : {phrase(f['conditions'])}" if f.get("conditions") else "",
         f"Facture : {phrase(f['facture'])}" if f.get("facture") else "",
         f"Adresse : {phrase(f['quartier'])}" if f.get("quartier") else "",
         f"Site : {f['site']}" if f.get("site") else "",
         f"Vérifié le {f['verifie_le']}." if f.get("verifie_le") else "",
         f"Attention : {phrase(f['note'])}" if f.get("note") else ""]
    produits = str(f.get("produits", "")).replace("; ", ", ")
    return {"qui": coupe(f"{f['nom']} · {f.get('zone', '')}".rstrip(" ·"), 200),
            "objet": coupe("Prix et conditions : " + produits, 200) if produits else "Prix et conditions",
            "notes": coupe(" ".join(x for x in n if x), 2000)}


def appel_marque(m: dict) -> dict:
    contact = ", ".join(x for x in [m.get("site"), m.get("instagram"), m.get("telephone")] if x)
    n = [f"Marque, priorité {m.get('priorite', '?')} ({m.get('categorie', '')}).",
         f"Produits : {phrase(m['produits'])}" if m.get("produits") else "",
         f"Preuve : {phrase(m['preuve'])}" if m.get("preuve") else "",
         f"Contact publié : {contact}." if contact else "",
         f"Déjà à Fès : {phrase(m['fes'])}" if m.get("fes") else "",
         f"Règles : {phrase(m['regles'])}" if m.get("regles") else "",
         f"Source : {m['source']}" if m.get("source") else ""]
    return {"qui": coupe(f"{m['marque']} · {m.get('ville', '')}".rstrip(" ·"), 200),
            "objet": coupe("Proposer : " + m["format"], 200) if m.get("format") else "Proposer la marque en boutique",
            "notes": coupe(" ".join(x for x in n if x), 2000)}


def appel_secteur(p: dict) -> dict:
    nom = SECTEURS.get(p["secteur"], str(p["secteur"]).capitalize())
    exemples = " ; ".join(str(p.get("exemples", "")).split(" ; ")[:4])
    return {"qui": f"{nom} de Fès (en choisir 2 ou 3)",
            "objet": coupe("Coffrets à proposer : " + p["coffret"], 200) if p.get("coffret") else "Coffrets à proposer",
            "notes": coupe(f"Secteur {p.get('niveau', '')} à Fès d'après les recherches Google."
                           + (f" Recherches liées : {exemples}." if exemples else ""), 2000)}


def appels(fournisseurs: list[dict], marques: list[dict], pros: list[dict]) -> list[dict]:
    four = sorted((f for f in fournisseurs if f.get("nom")),
                  key=lambda f: (FIABILITE.get(f.get("fiabilite"), 3), f.get("zone") != "Casablanca"))
    marq = [m for m in marques if m.get("marque")]
    out = [appel_fournisseur(f) for f in four]
    out += [appel_marque(m) for m in marq if m.get("priorite") == "A"]
    out += [appel_secteur(p) for p in pros if p.get("secteur")]
    out += [appel_marque(m) for m in marq if m.get("priorite") == "B"]
    out += [appel_marque(m) for m in marq if m.get("priorite") not in ("A", "B")]
    return out


def nouveaux(lignes: list[dict], existants: list[dict], champ: str) -> list[dict]:
    """Les lignes absentes de la base et des lignes précédentes (même nom, accents et majuscules ignorés)."""
    vus = {cle(e.get(champ, "")) for e in existants}
    out = []
    for ligne in lignes:
        k = cle(ligne[champ])
        if k and k not in vus:
            vus.add(k)
            out.append(ligne)
    return out


def sql(table: str, lignes: list[dict]) -> str:
    champ = {"pistes": "produit", "appels": "qui"}[table]
    donnees = json.dumps(lignes, ensure_ascii=False)
    tag = "$c" + secrets.token_hex(4) + "$"
    while tag in donnees:
        tag = "$c" + secrets.token_hex(4) + "$"
    return (f"select count(*) as ajoutes from (\n"
            f"  select suivi.enregistrer('{table}', t.x) as r\n"
            f"  from jsonb_array_elements({tag}{donnees}{tag}::jsonb) with ordinality t(x, n)\n"
            f"  where not exists (select 1 from suivi.{table} e where lower(e.{champ}) = lower(t.x->>'{champ}'))\n"
            f"  order by t.n) q;\n")


def paquets(lignes: list[dict], taille: int = TAILLE) -> list[list[dict]]:
    out, cur, n = [], [], 0
    for ligne in lignes:
        k = len(json.dumps(ligne, ensure_ascii=False))
        if cur and n + k > taille:
            out.append(cur)
            cur, n = [], 0
        cur.append(ligne)
        n += k
    return out + ([cur] if cur else [])


def ecrire(sortie: Path, base: dict, achats, fournisseurs, marques, pros, taille: int = TAILLE) -> dict:
    p = nouveaux(pistes(achats, fournisseurs), base.get("pistes", []), "produit")
    a = nouveaux(appels(fournisseurs, marques, pros), base.get("appels", []), "qui")
    sortie.mkdir(parents=True, exist_ok=True)
    for vieux in list(sortie.glob("pistes*.sql")) + list(sortie.glob("appels*.sql")):
        vieux.unlink()
    fichiers = []
    for table, lignes in (("pistes", p), ("appels", a)):
        lots = paquets(lignes, taille)
        for i, lot in enumerate(lots, 1):
            f = sortie / (f"{table}.sql" if len(lots) == 1 else f"{table}-{i}.sql")
            f.write_text(sql(table, lot), encoding="utf-8")
            fichiers.append(f.name)
    return {"pistes": len(p), "appels": len(a), "fichiers": fichiers}


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Prépare le SQL qui alimente la base de suivi depuis un export du radar.")
    ap.add_argument("export", type=Path, help="dossier écrit par « radar export »")
    ap.add_argument("--prive", type=Path, help="dossier des jeux privés (fournisseurs.json, marques.json)")
    ap.add_argument("--base", type=Path, help="état actuel de la base : réponse de suivi.tout() ou copie de la page")
    ap.add_argument("--sortie", type=Path, default=Path("suivi-sql"), help="dossier des fichiers SQL (défaut : suivi-sql)")
    args = ap.parse_args(argv)
    if not args.export.is_dir():
        print(f"Dossier d'export introuvable : {args.export}", file=sys.stderr)
        return 2
    try:
        base = lire_base(args.base)
        jeux = {nom: lire_jeu(args.export, nom) or lire_jeu(args.prive, nom)
                for nom in ("achats", "fournisseurs", "marques", "pros")}
    except (OSError, ValueError) as e:
        print(f"Lecture impossible : {e}", file=sys.stderr)
        return 2
    absents = [nom for nom, rows in jeux.items() if not rows]
    if not args.base:
        print("Attention : sans --base, tout est proposé ; le SQL écartera quand même ce qui est déjà dans la base.")
    res = ecrire(args.sortie, base, jeux["achats"], jeux["fournisseurs"], jeux["marques"], jeux["pros"])
    if absents:
        print("Jeux absents ou vides : " + ", ".join(absents) + ".")
    if not res["fichiers"]:
        print("Rien de nouveau pour la base.")
        return 0
    print(f"{res['pistes']} piste(s) et {res['appels']} appel(s) à ajouter. "
          f"Fichiers à exécuter dans l'ordre, dans {args.sortie} : " + ", ".join(res["fichiers"]) + ".")
    return 0


if __name__ == "__main__":
    sys.exit(main())
