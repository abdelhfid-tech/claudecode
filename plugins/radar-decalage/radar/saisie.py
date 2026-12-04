"""Saisie des repérages faits à la main : tendances vues sur TikTok, Instagram ou en boutique.

Ni TikTok ni Instagram n'ont de source gratuite sans connexion : ce que vous repérez vous-même est
la seule trace de ces formats. « radar saisie » en garde un relevé daté (source « manuel »), et,
avec --suivre, fait chercher le repérage chaque lundi à Fès, à Casablanca et au Maroc.

  radar saisie "pyjama satin" --origine tiktok --zone FR --lien https://…
  radar saisie --liste export.txt --origine tiktok --zone FR   (liste collée, export du Creative Center)
  radar saisie --liste            (collez la liste, puis Ctrl-D)
  radar saisie "matcha glacé" --suivre --ar "ماتشا"
  radar saisie                    (vos repérages récents et vos suivis)
  radar saisie --ne-plus-suivre "matcha glacé"

Pour l'intégration (rien n'est branché ici) :
  - config_avec_reperages(cfg) ajoute la famille « reperages » (rôle « vision ») à la configuration
    de l'assortiment : à appeler dans assortiment.load_config() pour que le relevé du lundi cherche
    « terme + fès / casablanca / maroc » et que la table les montre ;
  - termes_suivis() donne, au format de watchlist.load_terms(), les repérages qui ont leurs
    variantes en, fr et ary (seuls ceux-là servent à l'autocomplétion par pays) ;
  - pour_le_plan(store, today) donne les repérages de la semaine et les suivis pour le plan du lundi.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from . import paths
from .storage import RawStore, load_json, make_record, save_json

SOURCE = "manuel"
KIND = "observation"
ORIGINS = ("tiktok", "instagram", "boutique", "autre")
LANGS = ("fr", "ar", "en", "ary")
MAX_FOLLOWED = 30           # chaque suivi coûte environ 9 requêtes par jour (pays : en, fr, ary), une par ville le lundi
ZONE_RE = re.compile(r"^[A-Z]{2}(-[A-Z]{2})?$")
URL_RE = re.compile(r"https?://\S+")
METRIC_RE = re.compile(r"^[+\-]?\d[\d\s.,]*\s*[kmb]?\s*(posts?|publications?|vues|views|vid[eé]os?|%)?$", re.I)
TRAILING_METRIC_RE = re.compile(r"\s+[+\-]?\d[\d.,]*\s*[kmb]?\s*(posts?|publications?|vues|views|vid[eé]os?)$", re.I)
RANK_RE = re.compile(r"^(?:\d{1,3}\s*[.)]\s*|\d{1,3}\s+(?=#))")
HEADER_WORDS = {"rank", "rang", "hashtag", "hashtags", "keyword", "keywords", "mot-cle", "mot cle", "titre", "title",
                "tendance", "tendances", "trend", "trends", "posts", "views", "vues", "song", "chanson", "creator",
                "createur", "lien", "link", "url", "pays", "country", "industry", "secteur"}


class SaisieInvalide(ValueError):
    """Faute de saisie : le message est en français et s'affiche tel quel."""


def slug(text: str) -> str:
    """Identifiant d'un repérage : minuscules, sans accents ni « # », mots reliés par des tirets."""
    t = unicodedata.normalize("NFKD", text)
    t = "".join(c for c in t if not unicodedata.combining(c)).casefold().replace("#", " ")
    return re.sub(r"[^\w]+", "-", t).strip("-")


def term_of(title: str) -> str:
    """Terme cherché pour un titre : sans « # », en minuscules, espaces réduits."""
    return re.sub(r"\s+", " ", title.replace("#", " ")).strip().casefold()


def check(origine: str, zone: str) -> tuple[str, str]:
    origine, zone = (origine or "").strip().lower(), (zone or "").strip().upper()
    if origine not in ORIGINS:
        raise SaisieInvalide(f"Origine « {origine} » inconnue. Choix : {', '.join(ORIGINS)}.")
    if not ZONE_RE.match(zone):
        raise SaisieInvalide(f"Zone « {zone} » illisible. Exemples : MA, FR, US, AE.")
    return origine, zone


def spotted(titre: str, origine: str = "tiktok", zone: str = "MA", lien: str | None = None, note: str | None = None,
            termes: dict[str, str] | None = None) -> dict[str, Any]:
    """Un repérage validé. Lève SaisieInvalide pour un titre vide, une origine ou une zone inconnue."""
    titre = re.sub(r"\s+", " ", titre or "").strip()
    if not slug(titre):
        raise SaisieInvalide("Titre vide : écrivez ce que vous avez repéré.")
    origine, zone = check(origine, zone)
    if lien and not URL_RE.match(lien.strip()):
        raise SaisieInvalide(f"Lien « {lien} » illisible : il doit commencer par http:// ou https://.")
    terms = {k: v.strip() for k, v in (termes or {}).items() if k in LANGS and v and v.strip()}
    return {"id": slug(titre), "titre": titre, "origine": origine, "zone": zone, "lien": (lien or "").strip() or None,
            "note": (note or "").strip() or None, "termes": terms}


def _cells(line: str) -> list[str]:
    for sep in ("\t", ";", " | "):
        if sep in line:
            return [c.strip() for c in line.split(sep)]
    return [line.strip()]


def parse_list(text: str) -> list[dict[str, str | None]]:
    """Lignes d'une liste collée -> [{"titre", "lien"}].

    Une ligne par repérage. Colonnes séparées par une tabulation, « ; » ou « | » (export tableur) :
    le titre est la première colonne qui n'est ni un rang, ni un chiffre (« 2,3M posts »), ni un lien.
    Les lignes d'en-tête (« Rank, Hashtag, Posts ») et les doublons sont ignorés."""
    out: list[dict[str, str | None]] = []
    seen: set[str] = set()
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("//"):
            continue
        m = URL_RE.search(line)
        link = m.group(0) if m else None
        line = URL_RE.sub(" ", line).strip()
        cells = [c for c in _cells(line) if c and not METRIC_RE.match(c) and not re.fullmatch(r"#?\d{1,3}[.)]?", c)]
        if not cells or all(slug(c).replace("-", " ") in HEADER_WORDS for c in cells):
            continue
        title = TRAILING_METRIC_RE.sub("", RANK_RE.sub("", cells[0])).strip()
        key = slug(title)
        if not key or key in seen:
            continue
        seen.add(key)
        out.append({"titre": title, "lien": link})
    return out


def _day_keys(store: RawStore, day: date) -> set[str]:
    return {r["key"] for r in store.read(SOURCE, day) if r.get("kind") == KIND}


def record(store: RawStore, items: list[dict[str, Any]], now: datetime, followed: bool = False) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Écrit un relevé daté (source « manuel ») ; renvoie (notés, doublons du jour ignorés)."""
    known = _day_keys(store, now.date())
    added, dup = [], []
    for it in items:
        key = f"reperage:{it['id']}"
        if key in known:
            dup.append(it)
            continue
        known.add(key)
        added.append(it)
    store.append(SOURCE, [make_record(SOURCE, it["zone"], KIND, f"reperage:{it['id']}", it["titre"],
                                      {"origine": it["origine"], "lien": it["lien"], "note": it["note"],
                                       "termes": it["termes"], "suivi": followed}, ts=now) for it in added], now.date())
    return added, dup


def followed_path(workspace: Path | None = None) -> Path:
    return (workspace or paths.workspace()) / "reperages.json"


def load_followed(workspace: Path | None = None) -> dict[str, dict[str, Any]]:
    data, _ = load_json(followed_path(workspace), {})
    items = data.get("reperages", {}) if isinstance(data, dict) else {}
    return items if isinstance(items, dict) else {}


def follow(items: list[dict[str, Any]], today: date, workspace: Path | None = None) -> list[str]:
    """Ajoute (ou rafraîchit) les repérages suivis dans <espace>/reperages.json ; renvoie les identifiants ajoutés."""
    data = load_followed(workspace)
    fresh = [it for it in items if it["id"] not in data]
    if len(data) + len(fresh) > MAX_FOLLOWED:
        raise SaisieInvalide(f"{MAX_FOLLOWED} repérages suivis au plus ({len(data)} déjà). "
                             "Retirez-en avec --ne-plus-suivre.")
    for it in items:
        entry = data.setdefault(it["id"], {"titre": it["titre"], "depuis": today.isoformat(), "vu": 0})
        entry.update({"origine": it["origine"], "zone": it["zone"], "dernier": today.isoformat(), "vu": entry.get("vu", 0) + 1})
        if it["lien"]:
            entry["lien"] = it["lien"]
        entry["fr"] = it["termes"].get("fr") or entry.get("fr") or term_of(it["titre"])
        for lang in ("ar", "en", "ary"):
            if it["termes"].get(lang):
                entry[lang] = it["termes"][lang]
    save_json(followed_path(workspace), {"version": 1, "reperages": data})
    return [it["id"] for it in fresh]


def unfollow(title: str, workspace: Path | None = None) -> bool:
    data = load_followed(workspace)
    key = slug(title)
    if key not in data:
        return False
    del data[key]
    save_json(followed_path(workspace), {"version": 1, "reperages": data})
    return True


def famille_reperages(workspace: Path | None = None) -> dict[str, Any] | None:
    """Famille « reperages » (rôle « vision ») pour assortiment.plan() et table(), ou None sans suivi."""
    data = load_followed(workspace)
    concepts = []
    for entry in data.values():
        c = {"fr": entry.get("fr") or term_of(entry.get("titre", ""))}
        if entry.get("ar"):
            c["ar"] = entry["ar"]
        if c["fr"]:
            concepts.append(c)
    if not concepts:
        return None
    return {"id": "reperages", "label": "Vos repérages (TikTok, Instagram, boutique)", "role": "vision", "concepts": concepts}


def config_avec_reperages(cfg: dict[str, Any], workspace: Path | None = None) -> dict[str, Any]:
    """Copie de la configuration de l'assortiment, avec la famille « reperages » en plus.

    Un concept déjà présent dans une autre famille n'est pas dupliqué. Sans repérage suivi, la
    configuration est rendue telle quelle."""
    fam = famille_reperages(workspace)
    if fam is None:
        return cfg
    have = {slug(c["fr"]) for f in cfg.get("famille", []) if f.get("id") != "reperages" for c in f.get("concepts", [])}
    fam["concepts"] = [c for c in fam["concepts"] if slug(c["fr"]) not in have]
    if not fam["concepts"]:
        return cfg
    families = [f for f in cfg.get("famille", []) if f.get("id") != "reperages"] + [fam]
    return {**cfg, "famille": families}


def termes_suivis(workspace: Path | None = None) -> list[dict[str, Any]]:
    """Repérages suivis au format de watchlist.load_terms(), seulement s'ils ont en, fr et ary."""
    out = []
    for key, entry in load_followed(workspace).items():
        if all(entry.get(lang) for lang in ("en", "fr", "ary")):
            term = {"id": f"reperage-{key}", "niche": "reperage", "status": "validated",
                    "en": [entry["en"]], "fr": [entry["fr"]], "ary": [entry["ary"]]}
            if entry.get("ar"):
                term["ar"] = [entry["ar"]]
            out.append(term)
    return out


def recent(store: RawStore, today: date, days: int = 7) -> list[dict[str, Any]]:
    """Repérages notés ces `days` derniers jours, les plus récents d'abord."""
    out = []
    for d in store.days(SOURCE):
        if d > today or d <= today - timedelta(days=days):
            continue
        for r in store.read(SOURCE, d):
            if r.get("kind") == KIND:
                m = r.get("meta", {})
                out.append({"titre": r["value"], "origine": m.get("origine"), "zone": r["zone"], "lien": m.get("lien"),
                            "note": m.get("note"), "date": r["ts"][:10], "suivi": bool(m.get("suivi"))})
    out.sort(key=lambda x: x["date"], reverse=True)
    return out


def pour_le_plan(store: RawStore, today: date, workspace: Path | None = None) -> dict[str, Any]:
    """Pour le plan du lundi (fonction pure : lit, n'écrit rien).

    Renvoie {"reperages_semaine": [{"titre", "origine", "zone", "lien", "date", "suivi"}],
             "suivis": [{"titre", "terme", "depuis", "origine", "zone"}]}.
    Le statut de chaque suivi à Fès et au Maroc vient de la table de l'assortiment (famille
    « reperages »), une fois config_avec_reperages() branchée."""
    followed = [{"titre": e.get("titre", k), "terme": e.get("fr"), "depuis": e.get("depuis"), "origine": e.get("origine"),
                 "zone": e.get("zone")} for k, e in sorted(load_followed(workspace).items())]
    week = [{k: v for k, v in r.items() if k != "note"} for r in recent(store, today, 7)]
    return {"reperages_semaine": week, "suivis": followed}


# ------------------------------------------------------------------ commande

def _read_list(source: str) -> str:
    if source == "-":
        if sys.stdin.isatty():
            print("Collez la liste, une ligne par repérage, puis Ctrl-D.", file=sys.stderr)
        return sys.stdin.read()
    path = Path(source).expanduser()
    if not path.is_file():
        raise SaisieInvalide(f"Fichier introuvable : {source}")
    try:
        return path.read_text(encoding="utf-8-sig")
    except UnicodeDecodeError as exc:
        raise SaisieInvalide(f"Fichier illisible (texte UTF-8 attendu) : {source}") from exc


def _show(store: RawStore, today: date, days: int, as_json: bool) -> int:
    rows = recent(store, today, days)
    followed = load_followed()
    if as_json:
        print(json.dumps({"reperages": rows, "suivis": followed}, ensure_ascii=False, indent=1))
        return 0
    if not rows and not followed:
        print("Aucun repérage. Exemple : radar saisie \"pyjama satin\" --origine tiktok --zone FR")
        return 0
    print(f"Vos repérages des {days} derniers jours : {len(rows)}")
    for r in rows:
        print(f"  {r['date']} {r['origine']:9} {r['zone']:5} {r['titre'][:50]}{'  (suivi)' if r['suivi'] else ''}")
    if followed:
        print(f"Suivis chaque lundi à Fès, Casablanca et au Maroc : {len(followed)}")
        for key, e in sorted(followed.items()):
            print(f"  {e.get('fr') or key}  (depuis le {e.get('depuis')})")
    return 0


def cmd_saisie(args: argparse.Namespace) -> int:
    now = datetime.now(timezone.utc)
    store = RawStore(paths.data_dir())
    try:
        if args.ne_plus_suivre:
            if unfollow(args.ne_plus_suivre):
                print(f"« {args.ne_plus_suivre} » n'est plus suivi.")
                return 0
            print(f"« {args.ne_plus_suivre} » n'est pas dans vos suivis.", file=sys.stderr)
            return 1
        if not args.titre and args.liste is None:
            return _show(store, now.date(), args.jours, args.json)
        terms = {lang: getattr(args, lang) for lang in LANGS if getattr(args, lang)}
        if args.liste is not None:
            if args.titre:
                raise SaisieInvalide("Donnez un titre ou une liste, pas les deux.")
            lines = parse_list(_read_list(args.liste))
            if not lines:
                raise SaisieInvalide("Liste vide : rien à noter.")
            items = [spotted(x["titre"], args.origine, args.zone, x["lien"] or args.lien, args.note) for x in lines]
        else:
            items = [spotted(args.titre, args.origine, args.zone, args.lien, args.note, terms)]
        added_followed = follow(items, now.date()) if args.suivre else []
        added, dup = record(store, items, now, followed=args.suivre)
    except SaisieInvalide as exc:
        print(str(exc), file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps({"notes": added, "doublons": dup, "nouveaux_suivis": added_followed}, ensure_ascii=False, indent=1))
        return 0
    word = "repérage noté" if len(added) == 1 else "repérages notés"
    print(f"{len(added)} {word}" + (f", {len(dup)} déjà noté{'s' if len(dup) > 1 else ''} aujourd'hui" if dup else "") + ".")
    if args.suivre:
        print(f"Suivi chaque lundi à Fès, Casablanca et au Maroc : {len(load_followed())} repérage(s).")
    return 0


def register(sub) -> None:
    p = sub.add_parser("saisie", help="noter un repérage fait à la main (TikTok, Instagram, boutique)")
    p.add_argument("titre", nargs="?", help="ce que vous avez repéré (un mot, un produit, un hashtag)")
    p.add_argument("--origine", default="tiktok", help=f"où : {', '.join(ORIGINS)} (tiktok par défaut)")
    p.add_argument("--zone", default="MA", help="pays où vous l'avez vu : MA, FR, US, AE… (MA par défaut)")
    p.add_argument("--lien", help="adresse de la vidéo ou de la page")
    p.add_argument("--note", help="remarque libre")
    p.add_argument("--liste", nargs="?", const="-", metavar="FICHIER",
                   help="liste collée, une ligne par repérage (sans fichier : lue au clavier, finir par Ctrl-D)")
    p.add_argument("--suivre", action="store_true", help="chercher chaque lundi à Fès, Casablanca et au Maroc")
    p.add_argument("--fr", "--terme-fr", dest="fr", help="terme cherché en français (par défaut : le titre)")
    p.add_argument("--ar", "--terme-ar", dest="ar", help="variante en arabe")
    p.add_argument("--en", "--terme-en", dest="en", help="variante en anglais")
    p.add_argument("--ary", "--terme-ary", dest="ary", help="variante en darija")
    p.add_argument("--ne-plus-suivre", metavar="TITRE", help="retirer un repérage des suivis")
    p.add_argument("--jours", type=int, default=14, help="période affichée sans titre (14 jours par défaut)")
    p.add_argument("--json", action="store_true")
    p.set_defaults(func=cmd_saisie)
