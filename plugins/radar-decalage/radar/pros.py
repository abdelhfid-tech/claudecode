"""Professionnels de Fès : qui appeler cette semaine, et qui a déjà été appelé.

Le plan de la semaine propose trois secteurs (d'abord ceux dont la saison est à commander). Le
commerçant note ici ses appels ; un secteur contacté depuis moins de 8 semaines n'est plus proposé.
Le journal des appels reste dans l'espace de travail (<espace>/pros.csv), jamais dans le dépôt :
il nomme des commerces et parfois des personnes.

    radar pros                                       secteurs de la semaine, avec les noms vus sur Google
    radar pros --contacte clinique --nom "X" --reponse oui|non|plus-tard
    radar pros --journal                             les derniers appels notés
"""

from __future__ import annotations

import csv
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from . import paths
from .precisions import _singular, norm_u

FICHIER = "pros.csv"
COLONNES = ["date", "secteur", "nom", "reponse", "note"]
REPONSES = ("oui", "non", "plus-tard")
PAUSE_SEMAINES = 8


def contacts_path() -> Path:
    return paths.workspace() / FICHIER


def load_contacts(path: Path | None = None) -> list[dict[str, str]]:
    """Appels notés. Une ligne illisible (date abîmée) est ignorée."""
    p = path or contacts_path()
    try:
        with p.open(encoding="utf-8", newline="") as fh:
            rows = list(csv.DictReader(fh))
    except OSError:
        return []
    out = []
    for r in rows:
        try:
            date.fromisoformat(r.get("date") or "")
        except ValueError:
            continue
        out.append({k: (r.get(k) or "").strip() for k in COLONNES})
    return out


def cle_secteur(secteur: str) -> str:
    """Clé de comparaison d'un secteur : « Écoles privées », « ECOLE PRIVEE » et « ecole privee » se valent."""
    return " ".join(_singular(w) for w in norm_u(secteur).split())


def secteur_connu(saisie: str, cfg: dict[str, Any]) -> str | None:
    """Le secteur de la liste (config/assortiment.toml, écosystème) qui correspond à la saisie, ou None."""
    k = cle_secteur(saisie)
    for eco in cfg.get("ecosysteme", []):
        for t in eco.get("termes", []):
            term = t if isinstance(t, str) else t.get("terme", "")
            if term and cle_secteur(term) == k:
                return term
    return None


def recent_sectors(contacts: list[dict[str, str]], today: date, weeks: int = PAUSE_SEMAINES) -> set[str]:
    """Secteurs appelés depuis moins de `weeks` semaines (avant `today`, compris)."""
    since = today - timedelta(weeks=weeks)
    return {c["secteur"] for c in contacts if since <= date.fromisoformat(c["date"]) <= today and c["secteur"]}


def add_contact(secteur: str, nom: str = "", reponse: str = "", note: str = "", path: Path | None = None,
                today: date | None = None) -> dict[str, str]:
    p = path or contacts_path()
    p.parent.mkdir(parents=True, exist_ok=True)
    new = not p.exists() or p.stat().st_size == 0
    row = {"date": (today or datetime.now(timezone.utc).date()).isoformat(), "secteur": secteur.strip(),
           "nom": nom.strip(), "reponse": reponse, "note": note.strip()}
    with p.open("a", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=COLONNES)
        if new:
            w.writeheader()
        w.writerow(row)
    return row


def cmd_pros(args: Any) -> int:
    from . import assortiment
    from .storage import RawStore

    today = datetime.now(timezone.utc).date()
    if args.contacte:
        if args.reponse and args.reponse not in REPONSES:
            print(f"Réponse inconnue : « {args.reponse} ». Écrivez oui, non ou plus-tard.")
            return 2
        connu = secteur_connu(args.contacte, assortiment.load_config())
        secteur = connu or args.contacte.strip()
        add_contact(secteur, args.nom or "", args.reponse or "", args.note or "", today=today)
        print(f"Appel noté : {secteur}" + (f" ({args.nom})" if args.nom else "")
              + f". Ce secteur ne sera plus proposé pendant {PAUSE_SEMAINES} semaines.")
        if not connu:
            print(f"« {secteur} » n'est pas un secteur de la liste : noté tel quel.")
        return 0
    contacts = load_contacts()
    if args.journal:
        if not contacts:
            print("Aucun appel noté. Exemple : radar pros --contacte clinique --nom \"…\" --reponse plus-tard")
        for c in contacts[-20:]:
            print(f"  {c['date']}  {c['secteur']:22} {c['nom'][:24]:24} {c['reponse']:10} {c['note']}")
        return 0
    plan = assortiment.weekly_plan(RawStore(paths.data_dir()), today)
    if not plan.get("releve"):
        print(plan.get("message", "Aucun relevé."))
        return 0
    print(f"Secteurs à démarcher cette semaine (relevé du {plan['releve']})")
    for p in plan.get("pros_semaine", []):
        names = f" · à appeler : {', '.join(p['noms'][:3])}" if p.get("noms") else ""
        why = f" · {p['pourquoi']}" if p.get("pourquoi") else ""
        print(f"  {p['secteur']:22} coffret : {p['coffret'] or '—'}{names}{why}")
    paused = sorted(recent_sectors(contacts, today))
    if paused:
        print(f"  déjà appelés depuis moins de {PAUSE_SEMAINES} semaines : {', '.join(paused)}")
    return 0


def register(sub) -> None:
    p = sub.add_parser("pros", help="professionnels de Fès à appeler cette semaine ; noter un appel")
    p.add_argument("--contacte", metavar="SECTEUR", help="noter un appel à ce secteur (clinique, riad…)")
    p.add_argument("--nom", help="le commerce appelé")
    p.add_argument("--reponse", help="oui, non ou plus-tard")
    p.add_argument("--note", help="une remarque courte")
    p.add_argument("--journal", action="store_true", help="voir les derniers appels notés")
    p.set_defaults(func=cmd_pros)
