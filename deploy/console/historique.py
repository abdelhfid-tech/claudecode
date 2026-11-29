"""Instantané de l'assortiment et comparaison d'une semaine à l'autre, pour l'agent de la Claude Console.

L'agent repart d'un conteneur vide chaque lundi : il garde dans sa mémoire un instantané compact
(niveaux de recherche et notes de chaque produit) et le compare au relevé de la semaine.

    python3 historique.py instantane > cette-semaine.json        # lit RADAR_WORKSPACE
    python3 historique.py compare ancien.json nouveau.json      # écrit l'évolution en Markdown
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

RADAR = Path(__file__).resolve().parents[2] / "plugins" / "radar-decalage"
sys.path.insert(0, str(RADAR))

NIVEAUX = {0: "absent", 1: "à peine", 2: "en train d'arriver", 3: "installé"}


def instantane() -> dict:
    from radar import assortiment, paths
    from radar.storage import RawStore

    rows = assortiment.table(RawStore(paths.data_dir()))
    return {
        "releve": max((r["releve"] for r in rows), default=None),
        "concepts": {
            r["concept"]: {
                "produit": r["terme"] or r["terme_ar"], "famille": r["famille_label"],
                "fes": r["niveau_fes"], "casablanca": r["niveau_casablanca"], "maroc": r["niveau_maroc"],
                "alignement": r["alignement"], "rentabilite": r["rentabilite"], "faisabilite": r["faisabilite"],
            }
            for r in rows
        },
    }


def compare(ancien: dict, nouveau: dict, seuil_notes: int = 15) -> str:
    a, n = ancien.get("concepts", {}), nouveau.get("concepts", {})
    monte, baisse, notes, nouveaux = [], [], [], []
    for cle, x in n.items():
        y = a.get(cle)
        if y is None:
            nouveaux.append(x["produit"])
            continue
        if x["fes"] > y["fes"]:
            monte.append(f"{x['produit']} : {NIVEAUX[y['fes']]} → {NIVEAUX[x['fes']]} à Fès")
        elif x["fes"] < y["fes"]:
            baisse.append(f"{x['produit']} : {NIVEAUX[y['fes']]} → {NIVEAUX[x['fes']]} à Fès")
        total_x = x["alignement"] + x["rentabilite"] + x["faisabilite"]
        total_y = y["alignement"] + y["rentabilite"] + y["faisabilite"]
        if abs(total_x - total_y) >= seuil_notes:
            notes.append(f"{x['produit']} : total des trois notes {total_y} → {total_x}")
    lignes = [f"Relevé précédent : {ancien.get('releve')} · relevé de cette semaine : {nouveau.get('releve')}"]
    for titre, liste in (("Monte à Fès", monte), ("Baisse à Fès", baisse),
                         ("Notes qui bougent", notes), ("Nouveaux produits suivis", nouveaux)):
        lignes.append(f"\n**{titre}**")
        lignes += [f"- {x}" for x in liste] or ["- rien"]
    return "\n".join(lignes)


def main(argv: list[str]) -> int:
    if argv[:1] == ["instantane"]:
        print(json.dumps(instantane(), ensure_ascii=False, indent=0))
        return 0
    if argv[:1] == ["compare"] and len(argv) == 3:
        ancien = json.loads(Path(argv[1]).read_text(encoding="utf-8"))
        nouveau = json.loads(Path(argv[2]).read_text(encoding="utf-8"))
        print(compare(ancien, nouveau))
        return 0
    print(__doc__, file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
