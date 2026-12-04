"""Contrat entre le radar et les flux n8n : les clés que les flux lisent existent dans ce que le radar envoie.

La charge d'exemple du flux « plan de la semaine » (deploy/n8n/fixtures/plan_semaine.json) vient de
semaine.build sur les données de test de test_semaine.py : aucune donnée réelle. Pour la régénérer
après un changement voulu du plan :  RADAR_REGENERER_FIXTURE=1 python3 -m pytest tests/test_contrat_n8n.py
"""

import json
import os
from datetime import date, datetime, timezone

from radar import paths, reactive, semaine
from radar.storage import RawStore
from test_semaine import CFG, DATA, fake_sources, write_day

FIXTURE = paths.PLUGIN_ROOT.parents[1] / "deploy" / "n8n" / "fixtures" / "plan_semaine.json"

# Ce que lisent les nœuds « Messages du radar », « Préparer la demande à Claude » et « Lire la réponse ».
PLAN_KEYS = {"releve", "semaine_du", "saisons", "a_pousser", "magasin", "en_ligne", "pros", "changements", "alertes",
             "hors_rayon", "cadeau_entreprise", "vision"}
ITEM_KEYS = {"saisons": {"label", "statut", "action"}, "a_pousser": {"terme", "pourquoi"},
             "magasin": {"terme", "famille", "fes"}, "en_ligne": {"terme", "fes", "maroc"},
             "pros": {"secteur", "niveau", "coffret"}, "hors_rayon": {"terme", "fes", "risques"}}
VISION_KEYS = {"tendances", "apps_absentes", "produits_casablanca_avant_fes", "casablanca_vers_fes",
               "initiatives_france", "initiatives_maroc", "erreurs"}


def fresh_plan(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    monkeypatch.setattr(semaine.assortiment, "load_config", lambda: CFG)
    store = RawStore(tmp_path / "data")
    write_day(store, date(2026, 11, 30), {**DATA, "theiere fès": ["theiere fès"]})
    write_day(store, date(2026, 12, 7), DATA)
    plan = semaine.build(store, date(2026, 12, 7))
    plan["generated_at"] = datetime(2026, 12, 7, 6, 7, tzinfo=timezone.utc).isoformat()
    return plan


def test_the_weekly_plan_still_has_what_the_flow_reads(tmp_path, monkeypatch):
    plan = fresh_plan(tmp_path, monkeypatch)
    if os.environ.get("RADAR_REGENERER_FIXTURE"):
        FIXTURE.parent.mkdir(parents=True, exist_ok=True)
        FIXTURE.write_text(json.dumps(plan, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
    assert PLAN_KEYS <= set(plan)
    for key, fields in ITEM_KEYS.items():
        assert plan[key], f"liste vide dans le plan de test : {key}"
        assert fields <= set(plan[key][0]), f"{key} : {fields - set(plan[key][0])}"
    assert {"monte", "baisse"} <= set(plan["changements"])
    assert VISION_KEYS <= set(plan["vision"])


def test_the_fixture_used_by_the_node_tests_matches_the_plan(tmp_path, monkeypatch):
    fixture = json.loads(FIXTURE.read_text(encoding="utf-8"))
    plan = fresh_plan(tmp_path, monkeypatch)
    assert PLAN_KEYS <= set(fixture) <= set(plan) | {"generated_at"}
    for key, fields in ITEM_KEYS.items():
        assert fields <= set(fixture[key][0])


def test_the_reactive_payload_has_what_the_flow_reads():
    now = datetime(2026, 12, 7, 6, 47, tzinfo=timezone.utc)
    body = reactive.payload([{"id": "trend:x", "kind": "tendance_recherche", "title": "x", "raison": "r",
                              "presence": {}, "score": 1.0}], [], now, ["tendances du jour Google : aucun relevé"])
    assert {"candidates", "health", "day", "avertissements"} <= set(body)
    assert body["day"] == "2026-12-07"
