"""Instantané hebdomadaire du tableau de bord, et ce qui a changé d'une semaine à l'autre.

Chaque export, et le plan du lundi (« radar semaine »), garde un instantané compact des jeux de
données : par produit du magasin, les niveaux à Fès, à Casablanca et au Maroc ; par tendance et par
ville, le statut ; par produit du radar e-commerce, Casablanca et Fès ; par app, la disponibilité en
France et au Maroc ; les recherches au Maroc. Il est écrit dans
<espace>/instantanes/instantane-AAAA-MM-JJ.json, au nom du lundi de la semaine : un seul par semaine,
celui du jour le plus récent l'emporte (un export d'un jour passé ne remplace pas un instantané plus récent).

`comparer` donne ce qui a changé entre deux instantanés : nouveau, disparu, monte, baisse.

Sur le serveur, les instantanés s'accumulent chaque lundi. Dans les espaces éphémères (une session
Claude, la Console), l'instantané voyage avec le tableau de bord publié ou dans la mémoire de l'agent,
et revient par l'option --precedent ou dans <espace>/instantanes. `fusionner` garde en mémoire
un instantané jamais moins complet que le précédent.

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


def chemin(dossier: Path, jour: date) -> Path:
    """Le fichier de l'instantané de la semaine de `jour`."""
    return Path(dossier) / f"{PREFIXE}{lundi(jour).isoformat()}.json"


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
    repris = ancien.get("repris") or {}           # jeux gardés d'un instantané plus ancien (fusionner)
    old, new = _index(ancien), _index(nouveau)
    out = []
    for jeu in SUIVI:
        if jeu not in old or jeu not in new:
            continue
        depuis = repris.get(jeu) or ancien.get("semaine", "")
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
        reste = len(changements) - limite
        lines.append(f"  … et {reste} autre{'s' if reste > 1 else ''}")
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


def plus_recent(dossier: Path, inst: dict[str, Any]) -> dict[str, Any] | None:
    """L'instantané déjà écrit pour la même semaine, s'il vient d'un jour plus récent que `inst`."""
    old, _ = lire(Path(dossier) / f"{PREFIXE}{inst['semaine']}.json")
    return old if old is not None and str(old.get("jour", "")) > str(inst.get("jour", "")) else None


def ecrire(dossier: Path, inst: dict[str, Any], garder: int = GARDER) -> Path:
    """Écrit l'instantané de la semaine (écriture atomique) et ne garde que les `garder` plus récents.

    Un instantané de la même semaine pris un jour plus récent est gardé tel quel (export --jour d'un
    jour passé) : le chemin rendu est alors le sien.
    """
    dossier = Path(dossier)
    path = dossier / f"{PREFIXE}{inst['semaine']}.json"
    if plus_recent(dossier, inst) is not None:
        return path
    atomic_write(path, json.dumps(inst, ensure_ascii=False, sort_keys=True).encode("utf-8"))
    files = sorted(dossier.glob(f"{PREFIXE}*.json"))
    for old in files[: max(0, len(files) - garder)]:
        old.unlink()
    return path


def pour_le_plan(dossier: Path, today: date, limite: int = 8, actuel: dict[str, Any] | None = None) -> dict[str, Any]:
    """Pour le plan de la semaine : les changements entre les deux derniers instantanés jusqu'à `today`.

    `actuel` : l'instantané de la semaine déjà calculé (pas encore écrit, ou plus frais que le fichier) ;
    il est comparé au dernier instantané d'une semaine précédente.
    Renvoie {"depuis": semaine de l'instantané précédent ou None, "changements": [phrases],
    "total": nombre de changements}. Rien ne plante si le dossier est vide.
    """
    dossier = Path(dossier)
    if actuel is not None:
        snaps = [s for s in (precedent(dossier, today)[0], actuel) if s is not None]
    else:
        fin = f"{PREFIXE}{lundi(today).isoformat()}.json"
        files = sorted(p for p in dossier.glob(f"{PREFIXE}*.json") if p.name <= fin) if dossier.is_dir() else []
        snaps = [s for s in (lire(p)[0] for p in files[-2:]) if s is not None]
    if len(snaps) < 2:
        return {"depuis": None, "changements": [], "total": 0}
    ch = comparer(snaps[0], snaps[1])
    return {"depuis": snaps[0]["semaine"], "changements": [phrase(c) for c in ch[:limite]], "total": len(ch)}


def fusionner(ancien: dict[str, Any] | None, nouveau: dict[str, Any] | None) -> dict[str, Any] | None:
    """L'instantané à garder en mémoire d'une semaine à l'autre : jamais vide ni moins complet que l'ancien.

    Un nouvel instantané vide, ou d'une semaine antérieure, laisse l'ancien. Un jeu présent dans l'ancien et
    absent du nouveau (source en panne cette semaine) est repris de l'ancien, avec sa semaine d'origine
    dans « repris » : la comparaison suivante dit alors depuis quand ce jeu a changé.
    """
    if not nouveau or not nouveau.get("rows"):
        return ancien
    if not ancien or not ancien.get("rows"):
        return nouveau
    if str(nouveau.get("semaine", "")) < str(ancien.get("semaine", "")):
        return ancien
    manquants = sorted(set(ancien.get("jeux") or []) - set(nouveau.get("jeux") or []))
    if not manquants:
        return nouveau
    out = dict(nouveau)
    out["rows"] = list(nouveau["rows"]) + [r for r in ancien["rows"] if r.get("jeu") in manquants]
    out["jeux"] = sorted(set(nouveau.get("jeux") or []) | set(manquants))
    out["releves"] = {**{j: d for j, d in (ancien.get("releves") or {}).items() if j in manquants},
                      **(nouveau.get("releves") or {})}
    repris = dict(nouveau.get("repris") or {})
    for jeu in manquants:
        repris[jeu] = (ancien.get("repris") or {}).get(jeu) or ancien.get("semaine", "")
    out["repris"] = repris
    out["meta"] = [{"label": "Instantané de la semaine du", "value": out.get("semaine", "")},
                   {"label": "Jeux", "value": ", ".join(out["jeux"])},
                   {"label": "Repris d'une semaine précédente", "value": ", ".join(f"{j} ({d})" for j, d in repris.items())}]
    return out
