"""Passe d'intégration après la fusion des quatre lots (magasin, collecte, plan du lundi, prédictions).

Chaque test rejoue une suite de la fusion sur des données synthétiques, hors ligne : aucune requête
réseau, aucune donnée réelle.
"""

import argparse
import json
import re
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from conftest import FakeClient

from radar import assortiment, cli, detection, export, fiche, health, incitations, paths, rattrapage, semaine, settings, villes
from radar.collectors import villes as villes_collecteur
from radar.storage import RawStore, RunLog, load_json, make_record, save_json
from test_fiche import CFG as CFG_FICHE
from test_incitations import _both
from test_semaine import CFG, DATA, fake_sources, txt, write_day

PAGE = Path(__file__).resolve().parents[3] / "deploy" / "tableau-de-bord" / "index.html"
GOOGLE = "suggestqueries.google.com"
MONDAY = date(2026, 12, 7)
# La liste du magasin plus des concurrents : des requêtes que le relevé de test n'a jamais posées.
CFG_CONCURRENTS = {**CFG, "ecosysteme": CFG["ecosysteme"] + [{"role": "Concurrents à Fès", "termes": ["bazar"]}]}
SANTE_OK = {"a_jour": True, "alertes": [], "en_retard": []}


# ---------------------------------------------------------------- 1. export.aides : la phrase pour vous

def test_1_dashboard_aids_speak_to_the_project_when_the_card_is_digital(monkeypatch):
    items = [_both("num", ["service_numerique"]), _both("mixte", ["service_numerique", "commerce_local"])]
    monkeypatch.setattr(incitations, "load", lambda: items)
    rows = {r["id"]: r["pour_vous"] for r in export.aides()}
    assert rows == {"num": "Pour le projet (num).", "mixte": "Pour Fès (mixte)."}


# ---------------------------------------------------------------- 2. cli : incitations et aide de « scores »

def test_2_incitations_speak_to_the_chosen_usages(monkeypatch, capsys):
    monkeypatch.setattr(incitations, "load", lambda: [_both("mixte", ["service_numerique", "commerce_local"])])
    assert cli.main(["incitations", "--pour", "service_numerique"]) == 0
    assert "Pour le projet (mixte)." in capsys.readouterr().out
    assert cli.main(["incitations", "--pour", "commerce_local"]) == 0
    assert "Pour Fès (mixte)." in capsys.readouterr().out


def test_2_the_help_of_scores_speaks_of_the_ranking_note():
    line = next(x for x in cli.__doc__.splitlines() if x.strip().startswith("scores "))
    assert "note du classement" in line and "rentabilité, faisabilité, atouts" in line
    parser = cli.build_parser()
    sub = next(a for a in parser._actions if isinstance(a, argparse._SubParsersAction))
    helps = {c.dest: c.help for c in sub._choices_actions}
    assert "note du classement" in helps["scores"]
    assert "alignement, rentabilité et faisabilité sur 100" not in helps["scores"]


# ---------------------------------------------------------------- 3. config/scores.toml

def test_3_every_model_setting_of_scores_toml_is_read():
    read = set(re.findall(r'cfg\.get\("(\w+)"', (paths.PLUGIN_ROOT / "radar" / "scores.py").read_text()))
    assert set(settings.load("scores")["modeles"]) <= read
