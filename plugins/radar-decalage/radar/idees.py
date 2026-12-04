"""Idées de produits notées par le commerçant (vues sur TikTok, Instagram, chez un client…).

« radar idee "bougie sculptee" » ajoute une ligne à <espace>/idees.jsonl (hors du dépôt). Au relevé
du lundi suivant, l'idée est cherchée à Fès, à Casablanca et au Maroc comme un concept de la famille
« Vos idées », puis montrée dans le plan de la semaine (« Vos idées, vérifiées »).
"""

from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from . import paths
from .precisions import norm_u

IDEES = "idees.jsonl"
IDEES_FAMILLE = "idees"


def concept_id(concept: dict[str, Any]) -> str:
    return re.sub(r"\s+", "-", norm_u(concept["fr"]))



def ideas_path() -> Path:
    return paths.workspace() / IDEES


def load_ideas(path: Path | None = None) -> list[dict[str, Any]]:
    """Idées notées avec « radar idee » : une ligne JSON par idée. Une ligne illisible est ignorée."""
    p = path or ideas_path()
    out = []
    try:
        lines = p.read_text(encoding="utf-8").splitlines()
    except OSError:
        return []
    for line in lines:
        try:
            item = json.loads(line)
        except ValueError:
            continue
        if isinstance(item, dict) and str(item.get("terme", "")).strip():
            out.append(item)
    return out


def with_ideas(cfg: dict[str, Any], ideas: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    """Ajoute les idées du commerçant comme une famille « Vos idées » : relevées le lundi suivant."""
    ideas = load_ideas() if ideas is None else ideas
    known = {concept_id(c) for fam in cfg.get("famille", []) for c in fam.get("concepts", [])}
    concepts, seen = [], set()
    for i in ideas:
        c = {"fr": norm_u(i["terme"])}
        if i.get("ar"):
            c["ar"] = str(i["ar"]).strip()
        cid = concept_id(c)
        if cid in known or cid in seen:
            continue
        seen.add(cid)
        concepts.append(c)
    if not concepts:
        return cfg
    fam = {"id": IDEES_FAMILLE, "label": "Vos idées", "role": "magasin", "marge": 0.45, "ticket": 120,
           "sourcing": "maroc", "concepts": concepts}
    return {**cfg, "famille": list(cfg.get("famille", [])) + [fam]}


def add_idea(term: str, ar: str | None = None, note: str | None = None, path: Path | None = None,
             now: datetime | None = None) -> dict[str, Any]:
    p = path or ideas_path()
    p.parent.mkdir(parents=True, exist_ok=True)
    item = {"terme": term.strip(), "date": (now or datetime.now(timezone.utc)).date().isoformat()}
    if ar:
        item["ar"] = ar.strip()
    if note:
        item["note"] = note.strip()
    with p.open("a", encoding="utf-8") as fh:
        fh.write(json.dumps(item, ensure_ascii=False) + "\n")
    return item


def cmd_idee(args: Any) -> int:
    if not args.terme:
        ideas = load_ideas()
        if not ideas:
            print("Aucune idée notée. Exemple : radar idee \"bougie sculptee\" --ar \"شمعة\"")
            return 0
        for i in ideas:
            print(f"  {i['terme']:30} {i.get('ar', ''):16} noté le {i.get('date', '?')}  {i.get('note', '')}")
        return 0
    term = " ".join(args.terme).strip()
    if len(norm_u(term)) < 3:
        print("Idée trop courte : écrivez le produit en quelques mots, par exemple « bougie sculptee ».")
        return 2
    add_idea(term, args.ar, args.note)
    print(f"Idée notée : « {term} ». Elle sera cherchée à Fès, à Casablanca et au Maroc au prochain relevé du lundi,"
          " puis montrée dans le plan de la semaine (« Vos idées, vérifiées »).")
    return 0


def register(sub) -> None:
    p = sub.add_parser("idee", help="noter une idée de produit vue sur TikTok, Instagram ou en boutique ; vérifiée le lundi suivant")
    p.add_argument("terme", nargs="*", help="le produit, en français (« bougie sculptee ») ; sans rien, liste les idées")
    p.add_argument("--ar", help="le même produit en arabe, si vous le connaissez")
    p.add_argument("--note", help="où vous l'avez vu (TikTok, Instagram, un client…)")
    p.set_defaults(func=cmd_idee)
