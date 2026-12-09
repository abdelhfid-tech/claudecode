"""Descriptions en français des apps et des produits « qui marchent ailleurs et manquent ici ».

Un nom d'app en chinois ou une recherche en arabe ne dit pas ce que c'est. Chaque app absente et chaque
produit du radar reçoit une phrase en français, affichée sur le tableau de bord :
  - config/descriptions.toml : les descriptions livrées avec le radar ;
  - <espace>/config/descriptions.toml : celles écrites ensuite avec « radar descriptions --noter » (elles priment) ;
  - à défaut, pour une app, sa catégorie App Store en français (relevé « apple_lookup »).

  radar descriptions                        (ce qui n'a pas encore de description, avec de quoi l'écrire)
  radar descriptions --app-store            (idem, avec le début de la fiche App Store de chaque app)
  radar descriptions --noter fichier.json   ({"apps": {"id": "phrase"}, "produits": {"nom": "phrase"}})
  radar descriptions --toutes               (toutes les apps et tous les produits, décrits ou non)

Une description s'écrit d'après la fiche App Store ou les exemples de recherche, jamais de mémoire :
quand le sens n'est pas sûr, la phrase le dit (« à vérifier »).
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

from . import paths, settings
from .storage import RawStore, atomic_write

SECTIONS = ("apps", "produits")
LONGUEUR_MAX = 240
EXTRAIT = 600
# Catégories de l'App Store (primaryGenreId de l'API lookup), en français.
GENRES_FR = {
    6000: "Économie et entreprise", 6001: "Météo", 6002: "Utilitaires", 6003: "Voyages", 6004: "Sports",
    6005: "Réseaux sociaux", 6006: "Référence", 6007: "Productivité", 6008: "Photo et vidéo", 6009: "Actualités",
    6010: "Navigation", 6011: "Musique", 6012: "Style de vie", 6013: "Forme et santé", 6014: "Jeux", 6015: "Finance",
    6016: "Divertissement", 6017: "Éducation", 6018: "Livres", 6020: "Médecine", 6021: "Kiosque",
    6022: "Catalogues", 6023: "Cuisine et boissons", 6024: "Shopping", 6025: "Autocollants",
    6026: "Outils de développement", 6027: "Graphisme et design",
}
LOOKUP = "https://itunes.apple.com/lookup?id={id}&country={cc}"
ENTETE = ("# Descriptions écrites avec « radar descriptions --noter » : elles complètent et remplacent\n"
          "# celles de config/descriptions.toml. Une phrase courte en français par app ou par produit.\n")


class DescriptionInvalide(ValueError):
    """Faute de saisie : le message est en français et s'affiche tel quel."""


def cle_produit(nom: str) -> str:
    return re.sub(r"\s+", " ", str(nom or "")).strip().casefold()


def charger(workspace: Path | None = None) -> dict[str, dict[str, str]]:
    """{"apps": {id: phrase}, "produits": {nom en minuscules: phrase}} : livrées, puis celles de l'espace."""
    raw = settings.load("descriptions", workspace=workspace)
    out = {"apps": {str(k): str(v).strip() for k, v in (raw.get("apps") or {}).items() if str(v).strip()},
           "produits": {cle_produit(k): str(v).strip() for k, v in (raw.get("produits") or {}).items() if str(v).strip()}}
    return out


def categories(store: RawStore) -> dict[str, str]:
    """{id d'app: catégorie App Store en français}, d'après le dernier relevé « apple_lookup »."""
    days = store.days("apple_lookup")
    out: dict[str, str] = {}
    if not days:
        return out
    for rec in store.read("apple_lookup", days[-1]):
        gid = (rec.get("meta") or {}).get("genre_id")
        key = str(rec.get("key", ""))
        if gid and key.startswith("ios:") and key[4:] not in out:
            try:
                out[key[4:]] = GENRES_FR.get(int(gid), "")
            except (TypeError, ValueError):
                continue
    return {k: v for k, v in out.items() if v}


def pour_les_apps(rows: list[dict[str, Any]], store: RawStore, desc: dict[str, dict[str, str]] | None = None) -> None:
    """Ajoute « description » et « categorie » aux lignes du jeu « apps » (sur place)."""
    desc = desc if desc is not None else charger()
    cats = categories(store)
    for r in rows:
        r["description"] = desc["apps"].get(str(r.get("app", "")), "")
        r["categorie"] = cats.get(str(r.get("app", "")), "")


def pour_les_produits(rows: list[dict[str, Any]], desc: dict[str, dict[str, str]] | None = None,
                      champ: str = "produit") -> None:
    """Ajoute « description » aux lignes d'un jeu de produits (sur place)."""
    desc = desc if desc is not None else charger()
    for r in rows:
        r["description"] = desc["produits"].get(cle_produit(r.get(champ, "")), "")


# ------------------------------------------------------------------ à écrire

def a_ecrire(store: RawStore, toutes: bool = False) -> dict[str, list[dict[str, Any]]]:
    """Les apps et produits du dernier relevé sans description (toutes : avec ou sans), et de quoi l'écrire."""
    from . import export

    desc = charger()
    apps = export.apps(store)
    pour_les_apps(apps, store, desc)
    prods = export.produits(store)
    pour_les_produits(prods, desc)
    return {"apps": [{"id": r["app"], "nom": r["nom"], "editeur": r.get("editeur", ""), "origine": r.get("origine", ""),
                      "pays": r.get("origine_code", ""), "categorie": r.get("categorie", ""), "description": r["description"]}
                     for r in apps if toutes or not r["description"]],
            "produits": [{"nom": r["produit"], "langue": r.get("langue", ""), "origine": r.get("origine", ""),
                          "exemples": "; ".join(x for x in (r.get("exemple", ""), r.get("precisions_casablanca", "")) if x),
                          "description": r["description"]}
                         for r in prods if toutes or not r["description"]]}


def fiche_app_store(client: Any, app_id: str, pays: str) -> dict[str, str]:
    """Catégorie et début du texte de la fiche App Store d'une app, dans la vitrine de son pays d'origine."""
    try:
        cc = settings.zones().get(pays).get("apple") or pays.lower()
    except KeyError:
        cc = pays.lower()
    r = client.request(LOOKUP.format(id=app_id, cc=cc))
    if not r.ok:
        return {"erreur": f"App Store : {r.status or r.error}"}
    try:
        res = (r.json().get("results") or [{}])[0]
    except (ValueError, AttributeError, IndexError):
        return {"erreur": "App Store : réponse illisible"}
    texte = re.sub(r"\s+", " ", str(res.get("description") or "")).strip()
    return {"categorie": GENRES_FR.get(res.get("primaryGenreId") or 0, ""), "texte": texte[:EXTRAIT]}


# ------------------------------------------------------------------ noter

def _toml(data: dict[str, dict[str, str]]) -> str:
    lines = [ENTETE]
    for section in SECTIONS:
        lines.append(f"[{section}]")
        for k, v in sorted(data.get(section, {}).items()):
            lines.append(f"{json.dumps(str(k), ensure_ascii=False)} = {json.dumps(str(v), ensure_ascii=False)}")
        lines.append("")
    return "\n".join(lines)


def valider(data: Any) -> dict[str, dict[str, str]]:
    """{"apps": {id: phrase}, "produits": {nom: phrase}} validé ; lève DescriptionInvalide."""
    if not isinstance(data, dict) or not any(k in data for k in SECTIONS) or set(data) - set(SECTIONS):
        raise DescriptionInvalide('Format attendu : {"apps": {"id": "phrase"}, "produits": {"nom": "phrase"}}.')
    out: dict[str, dict[str, str]] = {s: {} for s in SECTIONS}
    for section in SECTIONS:
        items = data.get(section) or {}
        if not isinstance(items, dict):
            raise DescriptionInvalide(f"« {section} » doit associer un nom à une phrase.")
        for k, v in items.items():
            k, v = re.sub(r"\s+", " ", str(k)).strip(), re.sub(r"\s+", " ", str(v or "")).strip()
            if section == "apps" and not k.isdigit():
                raise DescriptionInvalide(f"Identifiant d'app « {k} » illisible : des chiffres (colonne app).")
            if not k or len(v) < 3:
                raise DescriptionInvalide(f"Description vide pour « {k} ».")
            if len(v) > LONGUEUR_MAX:
                raise DescriptionInvalide(f"Description trop longue pour « {k} » ({len(v)} caractères, {LONGUEUR_MAX} au plus).")
            if re.search(r"https?://|www\.", v):
                raise DescriptionInvalide(f"Pas de lien dans la description de « {k} ».")
            out[section][k if section == "apps" else cle_produit(k)] = v
    return out


def noter(data: Any, workspace: Path | None = None) -> dict[str, int]:
    """Ajoute ou remplace des descriptions dans <espace>/config/descriptions.toml ; renvoie le nombre par section."""
    new = valider(data)
    ws = workspace or paths.workspace()
    path = ws / "config" / "descriptions.toml"
    cur = settings._read_toml(path) if path.exists() else {}
    merged = {s: {**{str(k): str(v) for k, v in (cur.get(s) or {}).items()}, **new[s]} for s in SECTIONS}
    atomic_write(path, _toml(merged).encode("utf-8"))
    return {s: len(new[s]) for s in SECTIONS}


# ------------------------------------------------------------------ commande

def _lire(source: str) -> Any:
    try:
        text = sys.stdin.read() if source == "-" else Path(source).expanduser().read_text(encoding="utf-8-sig")
    except OSError as exc:
        raise DescriptionInvalide(f"Fichier introuvable ou illisible : {source}") from exc
    try:
        return json.loads(text)
    except ValueError as exc:
        raise DescriptionInvalide(f"JSON illisible ({exc.msg}, ligne {exc.lineno}).") from exc


def cmd_descriptions(args: argparse.Namespace) -> int:
    store = RawStore(paths.data_dir())
    try:
        if args.noter is not None:
            n = noter(_lire(args.noter))
            print(f"Descriptions notées : {n['apps']} app(s), {n['produits']} produit(s). "
                  "Elles paraîtront au prochain « radar export ».")
            return 0
        todo = a_ecrire(store, toutes=args.toutes)
    except DescriptionInvalide as exc:
        print(str(exc), file=sys.stderr)
        return 2
    if args.app_store and todo["apps"]:
        from .fiche import _client

        client = _client(store)
        for a in todo["apps"]:
            a["app_store"] = fiche_app_store(client, a["id"], a["pays"])
    if args.json:
        print(json.dumps(todo, ensure_ascii=False, indent=1))
        return 0
    if not todo["apps"] and not todo["produits"]:
        print("Toutes les apps et tous les produits du dernier relevé ont une description en français.")
        return 0
    quoi = "Apps et produits" if args.toutes else "Sans description"
    print(f"{quoi} : {len(todo['apps'])} app(s), {len(todo['produits'])} produit(s), d'après le dernier relevé.")
    if todo["apps"]:
        print("Apps")
        for a in todo["apps"]:
            info = ", ".join(x for x in (a["editeur"], a["origine"], a["categorie"]) if x)
            print(f"  {a['id']}  {a['nom']}  ({info})")
            if a["description"]:
                print(f"    {a['description']}")
            fiche = a.get("app_store") or {}
            if fiche.get("texte") or fiche.get("erreur"):
                print(f"    App Store : {fiche.get('texte') or fiche.get('erreur')}"[:300])
    if todo["produits"]:
        print("Produits")
        for p in todo["produits"]:
            print(f"  {p['nom']}  ({p['langue']}, {p['origine']}" + (f" ; {p['exemples'][:120]}" if p["exemples"] else "") + ")")
            if p["description"]:
                print(f"    {p['description']}")
    if not args.toutes:
        print('Une phrase en français par élément, d\'après la fiche ou les exemples, puis : radar descriptions --noter '
              'fichier.json ({"apps": {"id": "phrase"}, "produits": {"nom": "phrase"}})')
    return 0


def register(sub) -> None:
    p = sub.add_parser("descriptions", help="descriptions en français des apps et produits venus d'ailleurs")
    p.add_argument("--noter", nargs="?", const="-", metavar="FICHIER",
                   help='JSON {"apps": {"id": "phrase"}, "produits": {"nom": "phrase"}} (sans fichier : lu au clavier)')
    p.add_argument("--app-store", action="store_true", help="ajouter le début de la fiche App Store de chaque app")
    p.add_argument("--toutes", action="store_true", help="toutes les apps et tous les produits, décrits ou non")
    p.add_argument("--json", action="store_true")
    p.set_defaults(func=cmd_descriptions)
