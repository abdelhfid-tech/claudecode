"""Instantané hebdomadaire du tableau de bord, et ce qui a changé d'une semaine à l'autre.

Chaque export garde un instantané compact des jeux de données : par produit du magasin, les
niveaux à Fès, à Casablanca et au Maroc ; par tendance et par ville, le statut ; par produit
du radar e-commerce, Casablanca et Fès ; par app, la disponibilité en France et au Maroc ; les
recherches au Maroc. Il est écrit dans <espace>/instantanes/instantane-AAAA-MM-JJ.json, au nom
du lundi de la semaine : un seul par semaine, le dernier export de la semaine l'emporte.

`comparer` donne ce qui a changé entre deux instantanés : nouveau, disparu, monte, baisse.

Sur le serveur, l'historique brut (data/raw) est durable et suffit à tout recalculer.
L'instantané sert surtout dans les espaces éphémères (une session Claude, la Console) : il
voyage alors avec le tableau de bord publié, et revient par l'option --precedent.

Un instantané a la forme d'un jeu de données ({rows, meta}) : il se publie comme les autres.
"""

from __future__ import annotations

import json
from datetime import date, timedelta
from pathlib import Path
from typing import Any

from .storage import atomic_write

VERSION = 1
GARDER = 26          # semaines gardées dans <espace>/instantanes
PREFIXE = "instantane-"

# Jeu suivi -> (champs de la clé, champ du libellé, champs comparés).
SUIVI: dict[str, tuple[tuple[str, ...], str, tuple[str, ...]]] = {
    "concepts": (("concept",), "produit", ("fes", "casablanca", "maroc")),
    "produits": (("produit",), "produit", ("casablanca", "fes")),
    "villes": (("sujet", "ville_id"), "sujet", ("statut",)),
    "apps": (("app",), "nom", ("france", "maroc")),
    "pros": (("secteur",), "secteur", ("niveau",)),
    "demande": (("sujet", "suggestion"), "suggestion", ()),
}
NIVEAUX = {"installé": 3, "installée": 3, "en train d'arriver": 2, "à peine": 1, "absent": 0, "absente": 0,
           "disponible": 1, "indisponible": 0}
CHAMPS = {"fes": "Fès", "casablanca": "Casablanca", "maroc": "Maroc", "france": "France", "statut": "", "niveau": ""}
SENS = ("monte", "nouveau", "baisse", "disparu", "change")


def lundi(day: date) -> date:
    return day - timedelta(days=day.weekday())


def _libelle(jeu: str, row: dict[str, Any], champ: str) -> str:
    text = str(row.get(champ, "") or "")
    if jeu == "villes" and row.get("ville"):
        return f"{text} à {row['ville']}"
    return text


def prendre(jeux: dict[str, list[dict[str, Any]]], jour: date, releves: dict[str, str | None] | None = None) -> dict[str, Any]:
    """Instantané compact des jeux suivis. Un jeu absent ou vide n'y figure pas."""
    rows = []
    for jeu, (cle, libelle, champs) in SUIVI.items():
        for r in jeux.get(jeu) or []:
            rows.append({"jeu": jeu, "cle": "|".join(str(r.get(k, "")) for k in cle), "libelle": _libelle(jeu, r, libelle),
                         "valeurs": {c: r.get(c, "") for c in champs}})
    present = sorted({r["jeu"] for r in rows})
    releves = {k: v for k, v in (releves or {}).items() if k in present}
    return {
        "version": VERSION, "semaine": lundi(jour).isoformat(), "jour": jour.isoformat(), "jeux": present,
        "releves": releves, "rows": rows,
        "meta": [{"label": "Instantané de la semaine du", "value": lundi(jour).isoformat()},
                 {"label": "Jeux", "value": ", ".join(present)}],
    }


def _index(inst: dict[str, Any]) -> dict[str, dict[str, dict[str, Any]]]:
    out: dict[str, dict[str, dict[str, Any]]] = {}
    for r in inst.get("rows") or []:
        if isinstance(r, dict) and "jeu" in r and "cle" in r:
            out.setdefault(r["jeu"], {})[r["cle"]] = r
    return out


def _sens(avant: str, maintenant: str) -> str:
    a, m = NIVEAUX.get(avant), NIVEAUX.get(maintenant)
    if a is None or m is None:
        return "change"
    return "monte" if m > a else "baisse"


def comparer(ancien: dict[str, Any] | None, nouveau: dict[str, Any]) -> list[dict[str, Any]]:
    """Changements de l'ancien instantané au nouveau, une ligne par fait.

    Colonnes : jeu, cle, libelle, sens (nouveau, disparu, monte, baisse, change), champ, avant,
    maintenant, depuis (semaine de l'ancien instantané). Un jeu n'est comparé que s'il figure dans
    les deux instantanés : une source sans relevé la semaine dernière ne fait pas tout « nouveau ».
    """
    if not ancien:
        return []
    depuis = ancien.get("semaine", "")
    old, new = _index(ancien), _index(nouveau)
    out = []
    for jeu in SUIVI:
        if jeu not in old or jeu not in new:
            continue
        before, now = old[jeu], new[jeu]
        for cle, r in now.items():
            b = before.get(cle)
            if b is None:
                out.append({"jeu": jeu, "cle": cle, "libelle": r["libelle"], "sens": "nouveau", "champ": "",
                            "avant": "", "maintenant": "", "depuis": depuis})
                continue
            for champ, value in (r.get("valeurs") or {}).items():
                was = (b.get("valeurs") or {}).get(champ, "")
                if was != value and was != "" and value != "":
                    out.append({"jeu": jeu, "cle": cle, "libelle": r["libelle"], "sens": _sens(was, value),
                                "champ": CHAMPS.get(champ, champ), "avant": was, "maintenant": value, "depuis": depuis})
        for cle, b in before.items():
            if cle not in now:
                out.append({"jeu": jeu, "cle": cle, "libelle": b["libelle"], "sens": "disparu", "champ": "",
                            "avant": "", "maintenant": "", "depuis": depuis})
    order = {j: i for i, j in enumerate(SUIVI)}
    return sorted(out, key=lambda c: (SENS.index(c["sens"]), order[c["jeu"]], c["libelle"], c["champ"]))


NOMS = {"concepts": "magasin", "produits": "produit", "villes": "ville", "apps": "app", "pros": "professionnels",
        "demande": "recherche"}


def phrase(c: dict[str, Any]) -> str:
    """Une phrase courte pour un changement."""
    quoi = f"{c['libelle']} ({NOMS.get(c['jeu'], c['jeu'])})"
    if c["sens"] == "nouveau":
        return f"Nouveau : {quoi}"
    if c["sens"] == "disparu":
        return f"Disparu : {quoi}"
    fleche = {"monte": "↑", "baisse": "↓"}.get(c["sens"], "•")
    champ = f"{c['champ']} " if c["champ"] else ""
    return f"{fleche} {quoi} : {champ}{c['avant']} → {c['maintenant']}"


def rendre(changements: list[dict[str, Any]], limite: int = 12) -> str:
    if not changements:
        return "Rien de changé depuis l'instantané précédent, ou pas encore d'instantané à comparer."
    lines = [f"Depuis la semaine du {changements[0]['depuis']} ({len(changements)} changements)"]
    lines += [f"  {phrase(c)}" for c in changements[:limite]]
    if len(changements) > limite:
        lines.append(f"  … et {len(changements) - limite} autres")
    return "\n".join(lines)


def lire(path: Path) -> tuple[dict[str, Any] | None, str | None]:
    """(instantané, message). Un fichier absent ou abîmé donne (None, explication) sans planter."""
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
    except FileNotFoundError:
        return None, f"instantané introuvable : {path}"
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        return None, f"instantané illisible, ignoré : {path} ({type(exc).__name__})"
    if not isinstance(data, dict) or not isinstance(data.get("rows"), list) or "semaine" not in data:
        return None, f"ce fichier n'est pas un instantané du radar : {path}"
    return data, None


def precedent(dossier: Path, jour: date) -> tuple[dict[str, Any] | None, str | None]:
    """Le dernier instantané d'une semaine antérieure à celle de `jour`, ou (None, message)."""
    dossier = Path(dossier)
    limite = f"{PREFIXE}{lundi(jour).isoformat()}.json"
    files = sorted(p for p in dossier.glob(f"{PREFIXE}*.json") if p.name < limite) if dossier.is_dir() else []
    for path in reversed(files):
        inst, msg = lire(path)
        if inst is not None:
            return inst, None
    return None, "pas encore d'instantané d'une semaine précédente : les changements apparaîtront à l'export de la semaine prochaine"


def ecrire(dossier: Path, inst: dict[str, Any], garder: int = GARDER) -> Path:
    """Écrit l'instantané de la semaine (écriture atomique) et ne garde que les `garder` plus récents."""
    dossier = Path(dossier)
    path = dossier / f"{PREFIXE}{inst['semaine']}.json"
    atomic_write(path, json.dumps(inst, ensure_ascii=False, sort_keys=True).encode("utf-8"))
    files = sorted(dossier.glob(f"{PREFIXE}*.json"))
    for old in files[: max(0, len(files) - garder)]:
        old.unlink()
    return path


def pour_le_plan(dossier: Path, today: date, limite: int = 8) -> dict[str, Any]:
    """Pour le plan de la semaine : les changements entre les deux derniers instantanés jusqu'à `today`.

    Renvoie {"depuis": semaine de l'instantané précédent ou None, "changements": [phrases],
    "total": nombre de changements}. Rien ne plante si le dossier est vide.
    """
    dossier = Path(dossier)
    fin = f"{PREFIXE}{lundi(today).isoformat()}.json"
    files = sorted(p for p in dossier.glob(f"{PREFIXE}*.json") if p.name <= fin) if dossier.is_dir() else []
    snaps = [s for s in (lire(p)[0] for p in files[-2:]) if s is not None]
    if len(snaps) < 2:
        return {"depuis": None, "changements": [], "total": 0}
    ch = comparer(snaps[0], snaps[1])
    return {"depuis": snaps[0]["semaine"], "changements": [phrase(c) for c in ch[:limite]], "total": len(ch)}
