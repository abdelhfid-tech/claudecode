"""La documentation décrit les commandes qui existent, ni plus ni moins.

- chaque commande de « radar --help » figure dans le README du plugin, avec un exemple ;
- toute commande citée par un skill, un agent ou un document (« python3 -m radar X », « radar.sh X »,
  « radar-run X », `radar X`, « radar X ») existe ;
- chaque skill porte le nom de son dossier et une description ; le skill de dépôt renvoie à des skills
  qui existent ; la version de plugin.json est celle du paquet.

Hors ligne, bibliothèque standard seulement.
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

import pytest

from radar import __version__
from radar.cli import build_parser

PLUGIN = Path(__file__).resolve().parents[1]
REPO = PLUGIN.parents[1]

SKILLS = sorted(PLUGIN.glob("skills/*/SKILL.md")) + sorted(REPO.glob(".claude/skills/*/SKILL.md"))
AGENTS = sorted(PLUGIN.glob("agents/*.md"))
DOCUMENTS = [PLUGIN / "README.md", REPO / "README.md", REPO / "docs" / "PLAN.md", REPO / "deploy" / "README.md",
             REPO / "deploy" / "console" / "README.md", REPO / "deploy" / "console" / "agents" / "radar-decalage.md",
             REPO / "deploy" / "tableau-de-bord" / "README.md", REPO / "deploy" / "hostinger" / "radar-decalage.cron",
             REPO / "deploy" / "hostinger" / "install.sh"]

# Formes sans ambiguïté, cherchées partout (texte compris).
EXPLICITE = re.compile(r"(?:python3?[ \t]+-m[ \t]+radar|\bsh[ \t]+\"?[^\s\"]*radar\.sh\"?|radar-run)[ \t]+([a-z][a-z-]*)")
# « radar X » entre guillemets français, ou un code qui commence par « radar X ».
GUILLEMETS = re.compile(r"«\s*radar[ \t]+([a-z][a-z-]*)")
DEBUT = re.compile(r"^radar[ \t]+([a-z][a-z-]*)")
BLOC = re.compile(r"```[^\n]*\n(.*?)```", re.S)
CODE = re.compile(r"`([^`\n]+)`")


def commandes() -> set[str]:
    for action in build_parser()._actions:
        if isinstance(action, argparse._SubParsersAction):
            return set(action.choices)
    raise AssertionError("aucune sous-commande dans build_parser")


def citees(texte: str) -> set[str]:
    """Commandes du radar citées dans un texte, sous l'une des formes reconnues."""
    noms = set(EXPLICITE.findall(texte)) | set(GUILLEMETS.findall(texte))
    morceaux = [ligne for bloc in BLOC.findall(texte) for ligne in bloc.splitlines()]
    morceaux += CODE.findall(BLOC.sub("", texte))
    for morceau in morceaux:
        m = DEBUT.match(morceau.strip())
        if m:
            noms.add(m.group(1))
    return noms


def entete(chemin: Path) -> dict[str, str]:
    """Champs de l'en-tête YAML d'un SKILL.md ou d'un agent (une ligne par champ)."""
    texte = chemin.read_text(encoding="utf-8")
    assert texte.startswith("---\n"), f"{chemin} : pas d'en-tête"
    bloc = texte.split("---\n", 2)[1]
    champs = {}
    for ligne in bloc.splitlines():
        if ":" in ligne and not ligne.startswith((" ", "#")):
            cle, valeur = ligne.split(":", 1)
            champs[cle.strip()] = valeur.strip()
    return champs


def test_la_liste_des_commandes_est_lue():
    noms = commandes()
    assert {"collect", "semaine", "detecter", "saisie", "export"} <= noms
    assert len(noms) >= 31


def test_chaque_commande_figure_dans_le_readme_du_plugin():
    readme = (PLUGIN / "README.md").read_text(encoding="utf-8")
    absentes = sorted(c for c in commandes() if not re.search(rf"\bradar {re.escape(c)}(?![\w-])", readme))
    assert not absentes, f"Commandes absentes de plugins/radar-decalage/README.md : {absentes}"


@pytest.mark.parametrize("chemin", SKILLS + AGENTS + DOCUMENTS, ids=lambda p: str(p.relative_to(REPO)))
def test_les_commandes_citees_existent(chemin):
    inconnues = sorted(citees(chemin.read_text(encoding="utf-8")) - commandes())
    assert not inconnues, f"{chemin.relative_to(REPO)} cite des commandes qui n'existent pas : {inconnues}"


def test_la_detection_des_commandes_citees():
    texte = ('sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" semaine --json\n'
             "Lancez `radar termes`, ou « radar fiche theiere ». Le radar mesure peu.\n"
             "```\npython3 -m radar collect --dry-run\nsudo radar-run health\nradar inconnue\n```\n"
             "sudo -u radar nano fichier ; radar-run <commande>\n"
             "│   ├── scripts/radar.sh           lance le CLI depuis votre projet\n"
             "sh scripts/radar.sh ventes --importer ventes.csv")
    assert citees(texte) == {"semaine", "termes", "fiche", "collect", "health", "inconnue", "ventes"}


def yaml_simple(valeur: str) -> bool:
    """Une valeur YAML sans guillemets ne doit pas contenir « : » suivi d'une espace : un lecteur strict
    y verrait une nouvelle clé et refuserait l'en-tête."""
    return valeur.startswith(('"', "'")) or ": " not in valeur


@pytest.mark.parametrize("chemin", SKILLS, ids=lambda p: str(p.relative_to(REPO)))
def test_chaque_skill_a_le_nom_de_son_dossier_et_une_description(chemin):
    champs = entete(chemin)
    assert champs.get("name") == chemin.parent.name
    assert len(champs.get("description", "")) > 40
    assert all(yaml_simple(v) for v in champs.values()), f"{chemin} : « : » dans une valeur sans guillemets"


@pytest.mark.parametrize("chemin", AGENTS, ids=lambda p: p.name)
def test_chaque_agent_a_un_nom_et_une_description(chemin):
    champs = entete(chemin)
    assert champs.get("name") == chemin.stem
    assert len(champs.get("description", "")) > 40
    assert all(yaml_simple(v) for v in champs.values()), f"{chemin} : « : » dans une valeur sans guillemets"


def test_chaque_skill_du_plugin_figure_dans_son_readme():
    readme = (PLUGIN / "README.md").read_text(encoding="utf-8")
    absents = [p.parent.name for p in PLUGIN.glob("skills/*/SKILL.md") if f"`{p.parent.name}`" not in readme]
    assert not absents, f"Skills absents du README du plugin : {absents}"


def test_le_skill_de_depot_renvoie_a_des_skills_qui_existent():
    for chemin in REPO.glob(".claude/skills/*/SKILL.md"):
        for cible in re.findall(r"plugins/radar-decalage/skills/[\w-]+/SKILL\.md", chemin.read_text(encoding="utf-8")):
            assert (REPO / cible).is_file(), f"{chemin.relative_to(REPO)} renvoie à {cible}, absent"


def test_version_du_plugin_et_du_paquet():
    manifeste = json.loads((PLUGIN / ".claude-plugin" / "plugin.json").read_text(encoding="utf-8"))
    assert manifeste["version"] == __version__
    assert manifeste.get("author", {}).get("name"), "plugin.json sans auteur : la validation stricte échoue"


def test_pas_de_dossier_bin_a_la_racine_du_plugin():
    assert not (PLUGIN / "bin").exists(), "claude.ai refuse un plugin qui a un dossier bin/ à sa racine"
