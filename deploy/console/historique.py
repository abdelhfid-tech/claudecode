"""Instantané de l'assortiment et comparaison d'une semaine à l'autre, pour l'agent de la Claude Console.

L'agent repart d'un conteneur vide chaque lundi : il garde dans sa mémoire un instantané compact
(niveaux de recherche et notes de chaque produit, disponibilité des apps en France et au Maroc)
et le compare au relevé de la semaine.

    python3 historique.py restaure derniere-semaine.json     # avant la collecte : remet la disponibilité
                                                              # des apps de la semaine passée dans RADAR_WORKSPACE
    python3 historique.py instantane > cette-semaine.json     # lit RADAR_WORKSPACE ; sans relevé, n'écrit
                                                              # rien et rend le code 1
    python3 historique.py compare ancien.json nouveau.json    # écrit l'évolution en Markdown
"""

from __future__ import annotations

import json
import sys
from datetime import date, datetime, timezone
from pathlib import Path

RADAR = Path(__file__).resolve().parents[2] / "plugins" / "radar-decalage"
sys.path.insert(0, str(RADAR))

NIVEAUX = {0: "absent", 1: "à peine", 2: "en train d'arriver", 3: "installé"}
CIBLES = ("FR", "MA")   # pays où l'absence d'une app est vérifiée d'une semaine à l'autre


def disponibilite(store) -> dict:
    """Disponibilité des apps en France et au Maroc au dernier relevé : {jour, apps: {id: {FR: 0/1, MA: 0/1}}}."""
    from radar import analysis

    jour = analysis.latest_day(store, "apple_lookup")
    if jour is None:
        return {}
    avail = analysis.availability(store.read("apple_lookup", jour))[0]
    apps = {app: {t: zones[t] for t in CIBLES if t in zones} for app, zones in sorted(avail.items())}
    return {"jour": jour.isoformat(), "apps": {app: v for app, v in apps.items() if v}}


def instantane() -> dict | None:
    """L'instantané de la semaine, ou None si le relevé de l'assortiment manque (rien à garder)."""
    from radar import assortiment, paths
    from radar.storage import RawStore

    store = RawStore(paths.data_dir())
    rows = assortiment.table(store)
    releve = max((r["releve"] for r in rows if r.get("releve")), default=None)
    if not releve or not rows:
        return None
    return {
        "releve": releve,
        "concepts": {
            r["concept"]: {
                "produit": r["terme"] or r["terme_ar"], "famille": r["famille_label"],
                "fes": r["niveau_fes"], "casablanca": r["niveau_casablanca"], "maroc": r["niveau_maroc"],
                "alignement": r["alignement"], "rentabilite": r["rentabilite"], "faisabilite": r["faisabilite"],
            }
            for r in rows
        },
        "disponibilite": disponibilite(store),
    }


def restaure(snapshot: dict, today: date) -> int:
    """Réécrit la disponibilité gardée en mémoire comme un relevé « apple_lookup » de son jour d'origine.

    Le radar ne confirme l'absence d'une app qu'avec deux relevés négatifs : sans ce rappel, le
    conteneur vide du lundi n'en aurait qu'un. Rend le nombre d'enregistrements écrits (0 si rien à
    restaurer, si le jour n'est pas passé, ou si ce jour a déjà des relevés).
    """
    from radar import paths
    from radar.storage import RawStore, make_record

    dispo = (snapshot or {}).get("disponibilite") or {}
    try:
        jour = date.fromisoformat(dispo.get("jour") or "")
    except ValueError:
        return 0
    if jour >= today:
        return 0
    store = RawStore(paths.data_dir())
    if store.files("apple_lookup", jour):
        return 0
    ts = datetime(jour.year, jour.month, jour.day, 12, tzinfo=timezone.utc)
    records = [make_record("apple_lookup", zone, "availability", f"ios:{app}", int(v), ts=ts)
               for app, zones in (dispo.get("apps") or {}).items() if isinstance(zones, dict)
               for zone, v in zones.items() if zone in CIBLES and v in (0, 1)]
    return store.append("apple_lookup", records, jour)


def _niveau(x: dict, cle: str) -> str:
    return NIVEAUX.get(x.get(cle), "?")


def _total(x: dict) -> int:
    return sum(int(x.get(k) or 0) for k in ("alignement", "rentabilite", "faisabilite"))


def compare(ancien: dict | None, nouveau: dict | None, seuil_notes: int = 15) -> str:
    a = (ancien or {}).get("concepts") or {}
    n = (nouveau or {}).get("concepts") or {}
    if not n:
        return "Pas de comparaison possible : relevé incomplet cette semaine."
    if not a:
        return ("Pas de comparaison possible : le relevé précédent est vide ou illisible. "
                "La comparaison reprendra la semaine prochaine.")
    monte, baisse, notes, nouveaux = [], [], [], []
    for cle, x in n.items():
        y = a.get(cle)
        nom = x.get("produit") or cle
        if y is None:
            nouveaux.append(nom)
            continue
        if (x.get("fes") or 0) > (y.get("fes") or 0):
            monte.append(f"{nom} : {_niveau(y, 'fes')} → {_niveau(x, 'fes')} à Fès")
        elif (x.get("fes") or 0) < (y.get("fes") or 0):
            baisse.append(f"{nom} : {_niveau(y, 'fes')} → {_niveau(x, 'fes')} à Fès")
        if abs(_total(x) - _total(y)) >= seuil_notes:
            notes.append(f"{nom} : total des trois notes {_total(y)} → {_total(x)}")
    retires = [y.get("produit") or cle for cle, y in a.items() if cle not in n]
    lignes = [f"Relevé précédent : {ancien.get('releve')} · relevé de cette semaine : {nouveau.get('releve')}"]
    for titre, liste in (("Monte à Fès", monte), ("Baisse à Fès", baisse), ("Notes qui bougent", notes),
                         ("Nouveaux produits suivis", nouveaux), ("Retirés du suivi", retires)):
        lignes.append(f"\n**{titre}**")
        lignes += [f"- {x}" for x in liste] or ["- rien"]
    return "\n".join(lignes)


def _lire(chemin: str) -> dict | None:
    """Un instantané lu sur disque, ou None s'il est absent, vide ou illisible."""
    try:
        data = json.loads(Path(chemin).read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError):
        return None
    return data if isinstance(data, dict) else None


def main(argv: list[str]) -> int:
    if argv[:1] == ["instantane"]:
        snap = instantane()
        if snap is None:
            print("instantané non écrit : aucun relevé de l'assortiment cette semaine (collecte ratée ?). "
                  "Garde la mémoire de la semaine passée.", file=sys.stderr)
            return 1
        print(json.dumps(snap, ensure_ascii=False, indent=0))
        return 0
    if argv[:1] == ["compare"] and len(argv) == 3:
        print(compare(_lire(argv[1]), _lire(argv[2])))
        return 0
    if argv[:1] == ["restaure"] and len(argv) == 2:
        n = restaure(_lire(argv[1]) or {}, datetime.now(timezone.utc).date())
        print(f"disponibilité des apps restaurée : {n} relevés" if n else "rien à restaurer")
        return 0
    print(__doc__, file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
