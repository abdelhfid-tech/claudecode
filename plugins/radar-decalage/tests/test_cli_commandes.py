"""Commandes du CLI appelées par cli.main : codes de retour, messages en français, jamais de trace Python."""

import json
import re

import pytest

from radar import assortiment, cli, produits, reactive


def test_the_module_docstring_lists_every_command():
    parser = cli.build_parser()
    sub = next(a for a in parser._actions if a.dest == "command")
    listed = set(re.findall(r"^  ([a-z][a-z-]+)\s", cli.__doc__, re.M))
    assert set(sub.choices) - {"essai-extension"} <= listed, set(sub.choices) - listed
    for name in ("backtest", "commande", "demande", "detecter", "envoyer-plan", "export", "fiche", "idee", "liaison",
                 "precisions", "pros", "rattrapage", "saisie", "termes", "ventes", "verrous"):
        assert name in listed, name


def test_collect_help_says_what_happens_without_option(capsys):
    with pytest.raises(SystemExit):
        cli.main(["collect", "-h"])
    assert "sans option : la collecte quotidienne" in " ".join(capsys.readouterr().out.split())


def test_semaine_json_dry_run(workspace, capsys):
    assert cli.main(["semaine", "--json", "--dry-run"]) == 0
    out = json.loads(capsys.readouterr().out)
    assert out["post_status"] is None and out["plan"]["releve"] is None
    assert out["plan"]["a_faire"][0]["genre"] == "relevé" and out["plan"]["messages"]
    assert out["plan"]["releve_a_jour"] is False and "Relevés à jour" not in "\n".join(out["plan"]["messages"])


@pytest.mark.parametrize("as_json", [False, True])
def test_semaine_says_why_sending_failed_and_returns_1(workspace, capsys, monkeypatch, as_json):
    monkeypatch.setattr(reactive, "envoi", lambda *a, **k: (0, "n8n injoignable (connexion refusée)"))
    argv = ["semaine", "--post", "--url", "https://n8n.example/webhook/radar-semaine"] + (["--json"] if as_json else [])
    assert cli.main(argv) == 1
    captured = capsys.readouterr()
    assert "envoi au flux n8n impossible : n8n injoignable (connexion refusée)" in captured.err
    if as_json:
        assert json.loads(captured.out)["post_error"] == "n8n injoignable (connexion refusée)"
    assert (workspace / "semaine").is_dir()


def test_semaine_success_prints_the_status(workspace, capsys, monkeypatch):
    monkeypatch.setattr(reactive, "envoi", lambda *a, **k: (200, None))
    assert cli.main(["semaine", "--post", "--url", "https://n8n.example/webhook/radar-semaine"]) == 0
    assert "Envoyé au flux n8n (HTTP 200)." in capsys.readouterr().out


def test_villes_pair_is_checked_and_tolerates_case_and_accents(workspace, capsys):
    assert cli.main(["villes", "--decalage", "casablanca"]) == 2
    assert "deux-points" in capsys.readouterr().err
    assert cli.main(["villes", "--decalage", "casa:fes"]) == 2
    err = capsys.readouterr().err
    assert "Ville inconnue : casa." in err and "casablanca" in err
    assert cli.main(["villes", "--decalage", "Casablanca:Fès"]) == 0
    assert "Ville inconnue" not in capsys.readouterr().err


def test_produits_fes_uses_the_field_of_the_table(workspace, capsys, monkeypatch):
    rows = [{"produit": "a", "a_saisir_fes": True, "verdict": "x"}, {"produit": "b", "a_saisir_fes": False, "verdict": "x"}]
    monkeypatch.setattr(produits, "snapshot", lambda *a, **k: {"jour": None})
    monkeypatch.setattr(produits, "table", lambda *a, **k: rows)
    assert cli.main(["produits", "--fes", "--json"]) == 0
    assert [r["produit"] for r in json.loads(capsys.readouterr().out)] == ["a"]


def test_scores_rank_shop_items_by_alignment_then_profitability(workspace, capsys, monkeypatch):
    base = {"terme_ar": "", "faisabilite": 50}
    monkeypatch.setattr(assortiment, "table", lambda store: [
        {**base, "terme": "somme haute", "alignement": 40, "rentabilite": 90, "faisabilite": 100},
        {**base, "terme": "aligné, peu rentable", "alignement": 80, "rentabilite": 20},
        {**base, "terme": "aligné, rentable", "alignement": 80, "rentabilite": 60}])
    assert cli.main(["scores", "assortiment", "--json"]) == 0
    order = [r["concept"] for r in json.loads(capsys.readouterr().out)]
    assert order == ["aligné, rentable", "aligné, peu rentable", "somme haute"]


def test_scores_default_scenario_is_the_plan_default(capsys):
    with pytest.raises(SystemExit):
        cli.main(["scores", "-h"])
    assert "profil_ia par défaut" in " ".join(capsys.readouterr().out.split())


def test_unknown_values_give_short_french_messages(workspace, capsys):
    assert cli.main(["initiatives", "--scenario", "inconnu"]) == 2
    assert "inconnu" in capsys.readouterr().err
    assert cli.main(["incitations", "--pays", "XX"]) == 2
    assert "Pays inconnu : XX" in capsys.readouterr().err
    assert cli.main(["assortiment", "--famille", "inconnue"]) in (0, 2)


def test_ledger_json_is_declared_by_the_cli(workspace, capsys):
    assert cli.main(["ledger", "--json"]) == 0
    out = json.loads(capsys.readouterr().out)
    assert out["chain_ok"] is True
    assert cli.main(["ledger"]) == 0
    assert "{" not in capsys.readouterr().out


def test_a_badly_written_season_date_is_a_french_message(workspace, capsys):
    (workspace / "config").mkdir()
    (workspace / "config" / "assortiment.toml").write_text(
        '[[saison]]\nid = "x"\nlabel = "Soldes"\ndebut = "15/01/2027"\nfin = "2027-02-01"\n', encoding="utf-8")
    with pytest.raises(SystemExit) as exc:
        cli.main(["commande"])
    message = str(exc.value)
    assert message.startswith("Réglages illisibles : assortiment.toml, saison « Soldes »") and "2027-01-15" in message
    # Le plan de la semaine, lui, est envoyé quand même, avec la partie en erreur signalée.
    assert cli.main(["semaine", "--json", "--dry-run"]) == 0
    plan = json.loads(capsys.readouterr().out)["plan"]
    assert any("saison « Soldes »" in e for e in plan["erreurs_techniques"])
    assert [a["genre"] for a in plan["a_faire"]][:2] == ["relevé", "erreur"]


def test_a_broken_settings_file_names_the_file(workspace, capsys):
    (workspace / "config").mkdir()
    (workspace / "config" / "assortiment.toml").write_text('city = "fes\n', encoding="utf-8")
    with pytest.raises(SystemExit) as exc:
        cli.main(["assortiment"])
    assert "assortiment.toml" in str(exc.value) and "ligne 1" in str(exc.value)


def test_rules_also_checks_the_shop_calendar_and_manual_locks(workspace, capsys):
    (workspace / "config").mkdir()
    (workspace / "config" / "assortiment.toml").write_text(
        '[[saison]]\nid = "vieille"\nlabel = "Vieille saison"\ndebut = "2020-01-10"\nfin = "2020-01-20"\n', encoding="utf-8")
    assert cli.main(["rules"]) in (0, 1)
    out = " ".join(capsys.readouterr().out.split())
    assert "Calendrier du magasin" in out and "Vieille saison" in out
    assert "verrous à relire à la main : radar rules --detail" in out
    cli.main(["rules", "--detail"])
    assert "À relire à la main" in capsys.readouterr().out


def test_user_settings_are_merged_over_the_plugin_ones(workspace):
    from radar import settings

    assert settings.deep_merge({"a": {"x": 1, "y": 2}, "l": [1, 2]}, {"a": {"y": 3}, "l": [9]}) == \
        {"a": {"x": 1, "y": 3}, "l": [9]}                       # tables fusionnées, listes remplacées
    (workspace / "config").mkdir()
    (workspace / "config" / "reactive.toml").write_text("max_candidates = 2\n[apps]\nmax = 1\n", encoding="utf-8")
    merged = settings.load("reactive")
    assert merged["max_candidates"] == 2 and merged["apps"]["max"] == 1
    assert "max_age_days" in merged["apps"] and merged["exclude_patterns"]          # le reste vient du plugin
