"""Palmarès : les meilleures ventes d'Amazon.fr et de Jumia Maroc, relevées à la main et comparées.

Ni Amazon ni Jumia n'ouvrent leurs meilleures ventes à une API gratuite, et le radar ne lit pas leurs
pages. Une fois par semaine (10 minutes), vous notez les 10 premiers de chaque site dans quelques rayons
(config/palmares.toml : maison, beauté, cadeaux), en 2 ou 3 mots par produit ; le radar compare.

  radar palmares amazon maison "bougie parfumée, plaid, diffuseur"
  radar palmares jumia beaute --liste      (collez la liste, une ligne par produit, puis Ctrl-D)
  radar palmares                           (la comparaison, rayon par rayon)
  radar palmares --rayons                  (où regarder sur chaque site)
  radar palmares --importer suivi.json     (les listes notées dans la page Suivi, base Supabase)

Verdict de chaque produit :
  - piste : dans le palmarès d'Amazon.fr, absent de celui de Jumia (à chercher chez un fournisseur) ;
  - en avance en France : des deux côtés, mais bien plus haut sur Amazon.fr ;
  - déjà au Maroc : des deux côtés, à un rang voisin ;
  - propre au Maroc : seulement sur Jumia.
Une nouvelle liste pour un site et un rayon remplace la précédente ; l'historique reste dans le relevé
(source « palmares »). Rien n'est collecté sur Internet.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

from . import paths, settings
from .storage import RawStore, iso, make_record

SOURCE = "palmares"
KIND = "rang"
SITES = ("amazon", "jumia")
PISTE, EN_AVANCE, DEJA, MAROC, ATTENTE = ("piste", "en avance en France", "déjà au Maroc", "propre au Maroc",
                                          "en attente du palmarès Jumia")
VERDICTS = (PISTE, EN_AVANCE, DEJA, MAROC, ATTENTE)
COLONNES = ["genre", "categorie", "rayon", "produit", "rang_amazon", "rang_jumia", "verdict", "releve_amazon",
            "releve_jumia", "ancien", "ou_amazon", "ou_jumia", "detail"]
REGLAGES = {"produits_par_liste": 10, "max_par_liste": 30, "ecart_rang": 5, "vieille_liste_jours": 14, "a_jour_jours": 6}
MOTS_VIDES = frozenset("de du des la le les et en pour au aux avec un une sans sur par the of and for with set lot pack "
                       "pcs piece pieces".split())
MESURE = re.compile(r"^(?:\d+(?:[.,]\d+)?(?:ml|cl|l|g|kg|cm|mm|m|w|x|pcs)?|ml|cl|kg|cm|mm|pcs)$")
RANG = re.compile(r"^\s*(?:#\s*\d{1,3}|\d{1,3}\s*(?:[.)\-–:]|er|e|ème)?)\s+")
PRIX = re.compile(r"\s+\d[\d\s.,]*\s*(?:€|eur|euros?|dh|dhs|mad|dirhams?)\s*$", re.I)
COUPE = re.compile(r"\s+[|–—]\s+|\s+-\s+")
MOTS_PAR_PRODUIT = 8


class PalmaresInvalide(ValueError):
    """Faute de saisie : le message est en français et s'affiche tel quel."""


# ------------------------------------------------------------------ réglages

def config(cfg: dict[str, Any] | None = None) -> dict[str, Any]:
    """{"reglages", "sites", "rayons"} d'après config/palmares.toml (et <espace>/config/palmares.toml)."""
    raw = settings.load("palmares") if cfg is None else cfg
    rayons = {k: {"libelle": v.get("libelle", k), "amazon": v.get("amazon", ""), "jumia": v.get("jumia", "")}
              for k, v in (raw.get("rayons") or {}).items() if isinstance(v, dict)}
    sites = {s: {"libelle": (raw.get("sites") or {}).get(s, {}).get("libelle", s),
                 "zone": (raw.get("sites") or {}).get(s, {}).get("zone", "FR" if s == "amazon" else "MA")} for s in SITES}
    return {"reglages": {**REGLAGES, **(raw.get("reglages") or {})}, "sites": sites, "rayons": rayons}


def _simple(texte: str) -> str:
    t = unicodedata.normalize("NFKD", texte or "")
    return "".join(c for c in t if not unicodedata.combining(c)).casefold().strip()


def site_de(texte: str) -> str:
    t = _simple(texte)
    for s in SITES:
        if t.startswith(s):
            return s
    raise PalmaresInvalide(f"Site « {texte} » inconnu. Choix : amazon (Amazon.fr), jumia (Jumia Maroc).")


def rayon_de(texte: str, cfg: dict[str, Any]) -> str:
    t = re.sub(r"[^\w]+", "", _simple(texte))
    for k, r in cfg["rayons"].items():
        if t in (k, re.sub(r"[^\w]+", "", _simple(r["libelle"]))):
            return k
    raise PalmaresInvalide(f"Rayon « {texte} » inconnu. Choix : {', '.join(cfg['rayons'])}"
                           " (un autre rayon s'ajoute dans config/palmares.toml).")


# ------------------------------------------------------------------ produits

def mots(texte: str) -> frozenset[str]:
    """Les mots qui comptent dans un nom de produit : sans accents, mots vides, mesures ni pluriel en -s ou -x."""
    out = set()
    for w in re.findall(r"[^\W_]+", _simple(texte)):
        if len(w) < 2 or w in MOTS_VIDES or MESURE.match(w):
            continue
        out.add(w[:-1] if len(w) > 3 and w[-1] in "sx" else w)
    return frozenset(out)


def meme_produit(a: frozenset[str], b: frozenset[str]) -> bool:
    """Deux noms désignent le même produit quand plus de la moitié des mots du plus court sont communs
    (« bougie » et « bougie parfumée » oui ; « sérum vitamine c » et « sérum hyaluronique » non)."""
    if not a or not b:
        return False
    return len(a & b) / min(len(a), len(b)) > 0.5


def nom_court(ligne: str) -> str:
    """Un titre collé tel quel (« 1. Bougie parfumée | Grande jarre - 24,90 € ») devient « Bougie parfumée »."""
    t = RANG.sub("", re.sub(r"\s+", " ", ligne or "").strip())
    t = PRIX.sub("", t)
    t = COUPE.split(t)[0].strip(" ,;.-")
    words = t.split()
    return " ".join(words[:MOTS_PAR_PRODUIT])


def lire_liste(texte: str, maxi: int = REGLAGES["max_par_liste"]) -> list[str]:
    """Une liste saisie ou collée -> noms de produits, dans l'ordre (le premier est le n° 1).

    Une ligne par produit ; sur une seule ligne, les produits sont séparés par des virgules ou des « ; ».
    Rangs, prix et fin de titre (après « | » ou « - ») sont retirés ; doublons et lignes vides ignorés."""
    lignes = [l for l in (texte or "").splitlines() if l.strip() and not l.strip().startswith("//")]
    if len(lignes) == 1:
        lignes = re.split(r"\s*[;,]\s*", lignes[0])
    out, vus = [], set()
    for l in lignes:
        nom = nom_court(l)
        cle = mots(nom)
        if not cle or cle in vus:
            continue
        vus.add(cle)
        out.append(nom)
    return out[:maxi]


# ------------------------------------------------------------------ relevé

def noter(store: RawStore, site: str, rayon: str, produits: list[str], now: datetime,
          cfg: dict[str, Any] | None = None, jour: date | None = None) -> list[dict[str, Any]]:
    """Écrit la liste d'un site pour un rayon (elle remplace la précédente) ; renvoie les lignes écrites.
    `jour` : le jour du relevé, s'il n'est pas celui de la saisie."""
    cfg = cfg or config()
    if not produits:
        raise PalmaresInvalide("Liste vide : écrivez les produits, du n° 1 au n° 10.")
    saisie = iso(now)
    rows = [make_record(SOURCE, cfg["sites"][site]["zone"], KIND, f"{site}:{rayon}:{n}", n,
                        {"site": site, "categorie": rayon, "produit": p, "rang": n, "saisie": saisie}, ts=now)
            for n, p in enumerate(produits, start=1)]
    store.append(SOURCE, rows, jour or now.date())
    return rows


def _date_ou_heure(texte: Any, quoi: str) -> datetime:
    try:
        dt = datetime.fromisoformat(str(texte).replace("Z", "+00:00"))
    except ValueError as exc:
        raise PalmaresInvalide(f"{quoi} illisible dans le fichier : {texte!r}") from exc
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def importer(store: RawStore, data: Any, cfg: dict[str, Any] | None = None) -> dict[str, int]:
    """Reprend les listes notées dans la base de suivi (page Suivi, Supabase).

    `data` : la réponse de `select suivi.tout()`, la copie téléchargée depuis la page, ou la seule liste
    de lignes {site, rayon, rang, produit, releve_le, saisi_le}. Une liste déjà reprise (même site, rayon
    et heure de saisie) ne l'est pas deux fois. Renvoie {"listes", "deja", "produits"}."""
    cfg = cfg or config()
    lignes = data.get("palmares") if isinstance(data, dict) else data
    if not isinstance(lignes, list):
        raise PalmaresInvalide("Fichier sans palmarès : attendu la réponse de suivi.tout() ou la copie de la page Suivi.")
    groupes: dict[tuple[str, str, datetime], list[dict[str, Any]]] = {}
    for r in lignes:
        if not isinstance(r, dict) or not str(r.get("produit") or "").strip():
            continue
        site = site_de(str(r.get("site") or ""))
        rayon = rayon_de(str(r.get("rayon") or ""), cfg)
        groupes.setdefault((site, rayon, _date_ou_heure(r.get("saisi_le"), "Heure de saisie")), []).append(r)
    deja = {(m.get("site"), m.get("categorie"), m.get("saisie"))
            for day in store.days(SOURCE) for m in (x.get("meta") or {} for x in store.read(SOURCE, day))}
    maxi = int(cfg["reglages"]["max_par_liste"])
    compte = {"listes": 0, "deja": 0, "produits": 0}
    for (site, rayon, quand), rows in sorted(groupes.items(), key=lambda kv: kv[0][2]):
        if (site, rayon, iso(quand)) in deja:
            compte["deja"] += 1
            continue
        rows.sort(key=lambda r: int(r.get("rang") or 0))
        produits = [nom_court(str(r["produit"])) for r in rows][:maxi]
        jour = _date_ou_heure(rows[0].get("releve_le") or quand.date().isoformat(), "Date de relevé").date()
        noter(store, site, rayon, [p for p in produits if p], quand, cfg, jour=jour)
        compte["listes"] += 1
        compte["produits"] += len(produits)
    return compte


def listes(store: RawStore, today: date) -> dict[tuple[str, str], dict[str, Any]]:
    """La dernière liste de chaque site et rayon, jusqu'à `today` :
    {(site, rayon): {"jour", "produits": [{"produit", "rang", "mots"}]}}."""
    out: dict[tuple[str, str], dict[str, Any]] = {}
    for day in reversed([d for d in store.days(SOURCE) if d <= today]):
        groupes: dict[tuple[str, str], dict[str, list[dict[str, Any]]]] = {}
        for r in store.read(SOURCE, day):
            m = r.get("meta") or {}
            pair = (m.get("site"), m.get("categorie"))
            if r.get("kind") != KIND or pair in out or not m.get("produit"):
                continue
            groupes.setdefault(pair, {}).setdefault(m.get("saisie") or r.get("ts", ""), []).append(r)
        for pair, par_saisie in groupes.items():
            rows = sorted(par_saisie[max(par_saisie)], key=lambda r: r.get("value") or 0)
            out[pair] = {"jour": day, "produits": [{"produit": r["meta"]["produit"], "rang": r.get("value"),
                                                    "mots": mots(r["meta"]["produit"])} for r in rows]}
    return out


def comparer(ls: dict[tuple[str, str], dict[str, Any]], cfg: dict[str, Any]) -> list[dict[str, Any]]:
    """Une ligne par produit des palmarès : rayon, produit, rang sur chaque site, verdict.

    Un produit d'Amazon.fr est cherché d'abord dans le palmarès Jumia du même rayon, puis dans les autres
    rayons relevés sur Jumia. Sans palmarès Jumia pour son rayon ni trace ailleurs : « en attente »."""
    ecart = int(cfg["reglages"]["ecart_rang"])
    jumia = [(cat, p) for (site, cat), l in ls.items() if site == "jumia" for p in l["produits"]]
    trouves: set[tuple[str, str]] = set()
    out: list[dict[str, Any]] = []
    for cat in cfg["rayons"]:
        amz, jum = ls.get(("amazon", cat)), ls.get(("jumia", cat))
        for p in (amz or {}).get("produits", []):
            candidats = sorted(jumia, key=lambda cq: cq[0] != cat)          # le même rayon d'abord
            hit = next(((c, q) for c, q in candidats if meme_produit(p["mots"], q["mots"])), None)
            ligne = {"categorie": cat, "produit": p["produit"], "rang_amazon": p["rang"], "rang_jumia": None,
                     "produit_jumia": None, "rayon_jumia": None}
            if hit:
                c, q = hit
                trouves.add((c, q["produit"]))
                ligne.update(rang_jumia=q["rang"], produit_jumia=q["produit"], rayon_jumia=c,
                             verdict=EN_AVANCE if q["rang"] - p["rang"] >= ecart else DEJA)
            else:
                ligne["verdict"] = PISTE if jum else ATTENTE
            out.append(ligne)
        for q in (jum or {}).get("produits", []):
            if (cat, q["produit"]) not in trouves and not any(meme_produit(q["mots"], p["mots"])
                                                              for (s, _), l in ls.items() if s == "amazon"
                                                              for p in l["produits"]):
                out.append({"categorie": cat, "produit": q["produit"], "rang_amazon": None, "rang_jumia": q["rang"],
                            "produit_jumia": q["produit"], "rayon_jumia": cat, "verdict": MAROC})
    return out


def etat_des_rayons(ls: dict[tuple[str, str], dict[str, Any]], cfg: dict[str, Any], today: date) -> list[dict[str, Any]]:
    """Pour chaque rayon : dates des deux listes, ancienneté, et ce qui manque."""
    vieux, frais = int(cfg["reglages"]["vieille_liste_jours"]), int(cfg["reglages"]["a_jour_jours"])
    out = []
    for cat, r in cfg["rayons"].items():
        jours = {s: (ls.get((s, cat)) or {}).get("jour") for s in SITES}
        out.append({"categorie": cat, "rayon": r["libelle"], "ou_amazon": r["amazon"], "ou_jumia": r["jumia"],
                    **{f"releve_{s}": jours[s] for s in SITES},
                    "manque": [cfg["sites"][s]["libelle"] for s in SITES if jours[s] is None],
                    "ancien": any(d is not None and (today - d).days > vieux for d in jours.values()),
                    "a_jour": all(d is not None and (today - d).days < frais for d in jours.values())})
    return out


# ------------------------------------------------------------------ plan et tableau de bord

def pour_le_plan(store: RawStore, today: date, cfg: dict[str, Any] | None = None, n: int = 5) -> dict[str, Any]:
    """Pour le plan du lundi (lit, n'écrit rien) :
    {"releve", "ancien", "a_jour", "rayons", "manque", "pistes", "en_avance", "propres_au_maroc"}."""
    cfg = config(cfg)
    ls = listes(store, today)
    etats = etat_des_rayons(ls, cfg, today)
    rows = comparer(ls, cfg)
    lib = {k: r["libelle"] for k, r in cfg["rayons"].items()}

    def court(verdict: str) -> list[dict[str, Any]]:
        sel = sorted((r for r in rows if r["verdict"] == verdict),
                     key=lambda r: (r["rang_amazon"] or 99, r["rang_jumia"] or 99))
        return [{"produit": r["produit"], "rayon": lib.get(r["categorie"], r["categorie"]), "rang_amazon": r["rang_amazon"],
                 "rang_jumia": r["rang_jumia"]} for r in sel[:n]]

    jours = [l["jour"] for l in ls.values()]
    return {"releve": max(jours).isoformat() if jours else None,
            "ancien": any(e["ancien"] for e in etats), "a_jour": bool(etats) and all(e["a_jour"] for e in etats),
            "rayons": [e["rayon"] for e in etats],
            "manque": [f"{e['rayon']} ({', '.join(e['manque'])})" for e in etats if e["manque"]],
            "pistes": court(PISTE), "en_avance": court(EN_AVANCE), "propres_au_maroc": court(MAROC)}


def _ligne(**kw: Any) -> dict[str, Any]:
    return {c: ("" if kw.get(c) is None else kw.get(c)) for c in COLONNES}


def pour_le_tableau(store: RawStore, today: date, cfg: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    """Jeu « palmares » : une ligne « rayon » par rayon (dates, où regarder), puis une ligne « produit »
    par produit, pistes d'abord."""
    cfg = config(cfg)
    ls = listes(store, today)
    out = []
    for e in etat_des_rayons(ls, cfg, today):
        manque = (" ; à relever : " + ", ".join(e["manque"])) if e["manque"] else ""
        out.append(_ligne(genre="rayon", categorie=e["categorie"], rayon=e["rayon"], ou_amazon=e["ou_amazon"],
                          ou_jumia=e["ou_jumia"], ancien="oui" if e["ancien"] else "non",
                          releve_amazon=e["releve_amazon"].isoformat() if e["releve_amazon"] else "",
                          releve_jumia=e["releve_jumia"].isoformat() if e["releve_jumia"] else "",
                          detail=("liste de plus de "
                                  f"{cfg['reglages']['vieille_liste_jours']} jours" if e["ancien"] else "") + manque))
    lib = {k: r["libelle"] for k, r in cfg["rayons"].items()}
    ordre = {v: i for i, v in enumerate(VERDICTS)}
    for r in sorted(comparer(ls, cfg), key=lambda r: (ordre[r["verdict"]], r["rang_amazon"] or 99, r["rang_jumia"] or 99)):
        detail = ""
        if r.get("produit_jumia") and r["verdict"] in (EN_AVANCE, DEJA):
            detail = f"sur Jumia : « {r['produit_jumia']} »" + (
                f" (rayon {lib.get(r['rayon_jumia'], r['rayon_jumia'])})" if r["rayon_jumia"] != r["categorie"] else "")
        out.append(_ligne(genre="produit", categorie=r["categorie"], rayon=lib.get(r["categorie"], r["categorie"]),
                          produit=r["produit"], rang_amazon=r["rang_amazon"], rang_jumia=r["rang_jumia"],
                          verdict=r["verdict"], detail=detail))
    return out


# ------------------------------------------------------------------ commande

def rang_fr(n: int | None) -> str:
    return "" if n is None else ("1er" if n == 1 else f"{n}e")


def _texte(store: RawStore, today: date, cfg: dict[str, Any]) -> list[str]:
    ls = listes(store, today)
    if not ls:
        return ["Aucun palmarès noté. Chaque lundi, 10 minutes : les 10 premiers d'Amazon.fr et de Jumia Maroc",
                f"dans {len(cfg['rayons'])} rayons ({', '.join(r['libelle'] for r in cfg['rayons'].values())}).",
                "Exemple : radar palmares amazon maison \"bougie parfumée, plaid, diffuseur\"",
                "Où regarder : radar palmares --rayons"]
    rows = comparer(ls, cfg)
    lines = ["Palmarès Amazon.fr contre Jumia Maroc"]
    for e in etat_des_rayons(ls, cfg, today):
        dates = ", ".join(f"{cfg['sites'][s]['libelle']} du {e[f'releve_{s}']:%d/%m}" for s in SITES if e[f"releve_{s}"])
        info = ", ".join(x for x in (dates, "liste ancienne" if e["ancien"] else "") if x)
        lines += ["", e["rayon"] + (f" ({info})" if info else "")]
        mine = [r for r in rows if r["categorie"] == e["categorie"]]
        for verdict, quoi in ((PISTE, "Pistes (en tête sur Amazon.fr, absentes de Jumia)"),
                              (EN_AVANCE, "En avance en France"), (DEJA, "Déjà au Maroc"),
                              (MAROC, "Propres au Maroc"), (ATTENTE, "En attente du palmarès Jumia")):
            sel = [r for r in mine if r["verdict"] == verdict]
            if not sel:
                continue
            items = [r["produit"] + " (" + ", ".join(x for x in (
                f"{rang_fr(r['rang_amazon'])} en France" if r["rang_amazon"] else "",
                f"{rang_fr(r['rang_jumia'])} sur Jumia" if r["rang_jumia"] else "") if x) + ")" for r in sel]
            lines.append(f"  {quoi} : " + ", ".join(items))
        for s in SITES:
            if not e[f"releve_{s}"]:
                lines.append(f"  À relever sur {cfg['sites'][s]['libelle']} : {e[f'ou_{s}']}")
    return lines


def _lire(source: str) -> str:
    if source == "-":
        if sys.stdin.isatty():
            print("Collez la liste, un produit par ligne (le n° 1 en premier), puis Ctrl-D.", file=sys.stderr)
        return sys.stdin.read()
    path = Path(source).expanduser()
    if not path.is_file():
        raise PalmaresInvalide(f"Fichier introuvable : {source}")
    try:
        return path.read_text(encoding="utf-8-sig")
    except UnicodeDecodeError as exc:
        raise PalmaresInvalide(f"Fichier illisible (texte UTF-8 attendu) : {source}") from exc


def cmd_palmares(args: argparse.Namespace) -> int:
    now = datetime.now(timezone.utc)
    store = RawStore(paths.data_dir())
    try:
        cfg = config()
        if args.importer:
            try:
                data = json.loads(_lire(args.importer))
            except json.JSONDecodeError as exc:
                raise PalmaresInvalide(f"Fichier JSON illisible : {args.importer}") from exc
            c = importer(store, data, cfg)
            if args.json:
                print(json.dumps(c, ensure_ascii=False))
            else:
                print(f"{c['listes']} liste{'s' if c['listes'] > 1 else ''} reprise{'s' if c['listes'] > 1 else ''} "
                      f"de la base de suivi ({c['produits']} produits)"
                      + (f", {c['deja']} déjà dans le radar" if c["deja"] else "") + ". Comparaison : radar palmares")
            return 0
        if args.rayons:
            for k, r in cfg["rayons"].items():
                print(f"{r['libelle']} ({k})\n  Amazon.fr : {r['amazon']}\n  Jumia : {r['jumia']}")
            return 0
        if not args.site:
            if args.json:
                print(json.dumps(pour_le_tableau(store, now.date(), cfg), ensure_ascii=False, indent=1))
            else:
                print("\n".join(_texte(store, now.date(), cfg)))
            return 0
        site = site_de(args.site)
        if not args.rayon:
            raise PalmaresInvalide("Donnez le rayon après le site, par exemple : radar palmares amazon maison \"…\"")
        rayon = rayon_de(args.rayon, cfg)
        if args.liste is not None and args.produits:
            raise PalmaresInvalide("Donnez la liste dans la commande ou avec --liste, pas les deux.")
        texte = _lire(args.liste) if args.liste is not None else args.produits
        if not texte:
            raise PalmaresInvalide("Écrivez la liste, par exemple : radar palmares amazon maison \"bougie, plaid, diffuseur\"")
        produits = lire_liste(texte, int(cfg["reglages"]["max_par_liste"]))
        rows = noter(store, site, rayon, produits, now, cfg)
    except PalmaresInvalide as exc:
        print(str(exc), file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps([r["meta"] for r in rows], ensure_ascii=False, indent=1))
        return 0
    conseil = int(cfg["reglages"]["produits_par_liste"])
    print(f"{len(rows)} produit{'s' if len(rows) > 1 else ''} noté{'s' if len(rows) > 1 else ''} pour "
          f"{cfg['sites'][site]['libelle']}, rayon {cfg['rayons'][rayon]['libelle']} : "
          + ", ".join(r["meta"]["produit"] for r in rows[:5]) + (f" et {len(rows) - 5} autres" if len(rows) > 5 else "")
          + ".")
    if len(rows) < conseil:
        print(f"Conseil : notez les {conseil} premiers, la comparaison est plus sûre.")
    autre = "jumia" if site == "amazon" else "amazon"
    if (autre, rayon) not in listes(store, now.date()):
        print(f"Il manque la liste {cfg['sites'][autre]['libelle']} de ce rayon : radar palmares {autre} {rayon} \"…\"")
    else:
        print("Comparaison : radar palmares")
    return 0


def register(sub) -> None:
    p = sub.add_parser("palmares", help="noter et comparer les meilleures ventes d'Amazon.fr et de Jumia Maroc")
    p.add_argument("site", nargs="?", help="amazon (Amazon.fr) ou jumia (Jumia Maroc) ; sans site : la comparaison")
    p.add_argument("rayon", nargs="?", help="rayon de config/palmares.toml : maison, beaute, cadeaux…")
    p.add_argument("produits", nargs="?", help="les produits dans l'ordre, séparés par des virgules")
    p.add_argument("--liste", nargs="?", const="-", metavar="FICHIER",
                   help="liste collée, un produit par ligne (sans fichier : lue au clavier, finir par Ctrl-D)")
    p.add_argument("--rayons", action="store_true", help="où regarder sur chaque site, rayon par rayon")
    p.add_argument("--importer", metavar="FICHIER",
                   help="reprendre les listes de la base de suivi : la réponse de suivi.tout() ou la copie de la page Suivi")
    p.add_argument("--json", action="store_true")
    p.set_defaults(func=cmd_palmares)
