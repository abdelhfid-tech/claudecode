"""deploy/console/historique.py : instantané, comparaison et rappel de la semaine passée (agent de la Console)."""

import importlib.util
import json
from datetime import date

import pytest

from radar import analysis, assortiment, paths
from radar.storage import RawStore
from test_analysis import lookup_recs, rank_rec
from test_semaine import CFG, DATA, fake_sources, write_day

HISTORIQUE = paths.PLUGIN_ROOT.parents[1] / "deploy" / "console" / "historique.py"


@pytest.fixture
def historique():
    spec = importlib.util.spec_from_file_location("historique", HISTORIQUE)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def snap(**concepts):
    return {"releve": "2026-11-30", "concepts": {k: {"produit": k, "fes": v[0], "alignement": v[1], "rentabilite": 50,
                                                     "faisabilite": 50} for k, v in concepts.items()}}


def test_empty_workspace_writes_no_snapshot(historique, workspace, capsys):
    assert historique.main(["instantane"]) == 1
    captured = capsys.readouterr()
    assert captured.out == "" and "instantané non écrit" in captured.err


def test_snapshot_of_a_real_week_keeps_levels_and_app_availability(historique, workspace, monkeypatch, capsys):
    fake_sources(monkeypatch)
    monkeypatch.setattr(assortiment, "load_config", lambda: CFG)
    store = RawStore(workspace / "data")
    write_day(store, date(2026, 12, 7), DATA)
    store.append("apple_lookup", lookup_recs("muse", {"US", "GB"}), date(2026, 12, 7))
    assert historique.main(["instantane"]) == 0
    out = json.loads(capsys.readouterr().out)
    assert out["releve"] == "2026-12-07" and out["concepts"]["theiere"]["fes"] == 3
    assert out["disponibilite"] == {"jour": "2026-12-07", "apps": {"muse": {"FR": 0, "MA": 0}}}


def test_compare_lists_moves_new_and_removed_products(historique):
    old = snap(theiere=(1, 60), tasse=(2, 50), crocs=(3, 50))
    new = snap(theiere=(3, 90), tasse=(1, 50), pyjama=(2, 50))
    text = historique.compare(old, new)
    assert "theiere : à peine → installé à Fès" in text and "tasse : en train d'arriver → à peine à Fès" in text
    assert "theiere : total des trois notes 160 → 190" in text
    assert text.index("Nouveaux produits suivis") < text.index("pyjama") < text.index("Retirés du suivi") < text.index("crocs")


def test_compare_tolerates_empty_unreadable_or_old_files(historique, tmp_path, capsys):
    (tmp_path / "vide.json").write_text("", encoding="utf-8")
    (tmp_path / "plein.json").write_text(json.dumps(snap(theiere=(1, 60))), encoding="utf-8")
    assert historique.main(["compare", str(tmp_path / "vide.json"), str(tmp_path / "plein.json")]) == 0
    assert "Pas de comparaison possible : le relevé précédent est vide ou illisible" in capsys.readouterr().out
    assert historique.compare(snap(theiere=(1, 60)), {"releve": None, "concepts": {}}).startswith(
        "Pas de comparaison possible : relevé incomplet")
    ancien = {"releve": "2026-11-23", "concepts": {"theiere": {"produit": "theiere", "fes": 1}}}   # sans les notes
    assert "theiere : à peine → installé à Fès" in historique.compare(ancien, snap(theiere=(3, 60)))


def test_restore_confirms_an_app_absence_from_an_empty_container(historique, workspace):
    limited = {"US", "GB", "CA", "JP", "AU"}
    last_week, today = date(2026, 11, 30), date(2026, 12, 7)
    memory = {"releve": "2026-11-30", "concepts": {},
              "disponibilite": {"jour": last_week.isoformat(), "apps": {"muse": {"FR": 0, "MA": 0}, "x": {"FR": "?"}}}}
    store = RawStore(paths.data_dir())
    store.append("apple_lookup", lookup_recs("muse", limited, "2026-09-08"), today)     # collecte du jour
    store.append("apple_charts", [rank_rec("muse", "US", 3, "Muse")], today)
    flags = analysis.gaps(store, today)[0]["flags"]
    assert any(f.startswith("absence non confirmée") for f in flags)      # conteneur vide : un seul relevé
    assert historique.restaure(memory, today) == 2
    assert historique.restaure(memory, today) == 0                         # déjà restauré : rien en double
    assert not any(f.startswith("absence non confirmée") for f in analysis.gaps(store, today)[0]["flags"])
    assert historique.restaure(memory, last_week) == 0                     # jour pas encore passé
    assert historique.restaure({}, today) == 0


def test_restore_command_never_blocks_the_agent(historique, tmp_path, capsys):
    assert historique.main(["restaure", str(tmp_path / "absent.json")]) == 0
    assert "rien à restaurer" in capsys.readouterr().out
