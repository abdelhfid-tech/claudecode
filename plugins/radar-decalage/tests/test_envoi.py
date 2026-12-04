"""Liaison avec n8n : message d'essai et envoi d'un plan déjà calculé (agent de la Claude Console)."""

import json

from radar import cli, envoi, reactive


def capture(monkeypatch, status=200, error=None):
    seen = []

    def fake(url, body, token, *a, **k):
        seen.append({"url": url, "body": body, "token": token})
        return status, error

    monkeypatch.setattr(reactive, "envoi", fake)
    return seen


def test_liaison_sends_a_test_to_the_right_flow(monkeypatch, capsys):
    seen = capture(monkeypatch)
    monkeypatch.setenv("RADAR_N8N_WEBHOOK", "https://n8n.example/webhook/radar-reactif")
    monkeypatch.setenv("RADAR_N8N_SEMAINE_WEBHOOK", "https://n8n.example/webhook/radar-semaine")
    monkeypatch.setenv("RADAR_N8N_TOKEN", "jeton")
    assert cli.main(["liaison"]) == 0
    assert cli.main(["liaison", "--semaine"]) == 0
    assert [s["url"].rsplit("/", 1)[1] for s in seen] == ["radar-reactif", "radar-semaine"]
    assert seen[0]["body"]["test"] is True and seen[0]["body"]["candidates"] == [] and seen[0]["token"] == "jeton"
    assert "Liaison OK" in capsys.readouterr().out


def test_liaison_without_address_or_with_a_failure(monkeypatch, capsys):
    monkeypatch.delenv("RADAR_N8N_WEBHOOK", raising=False)
    assert cli.main(["liaison"]) == 2
    assert "RADAR_N8N_WEBHOOK" in capsys.readouterr().err
    capture(monkeypatch, 0, "n8n injoignable (connexion refusée)")
    assert cli.main(["liaison", "--url", "https://n8n.example/x"]) == 1
    assert "n8n injoignable (connexion refusée)" in capsys.readouterr().err


def test_envoyer_plan_adds_the_summary_and_accepts_both_shapes(tmp_path, monkeypatch):
    seen = capture(monkeypatch)
    plan = {"version": 1, "kind": "plan_semaine", "releve": "2026-12-07", "semaine_du": "2026-12-07", "saisons": []}
    (tmp_path / "plan.json").write_text(json.dumps({"plan": plan, "post_status": None}), encoding="utf-8")
    (tmp_path / "seul.json").write_text(json.dumps(plan), encoding="utf-8")
    (tmp_path / "resume.txt").write_text("  3 actions cette semaine.\n", encoding="utf-8")
    url = ["--url", "https://n8n.example/webhook/radar-semaine"]
    assert cli.main(["envoyer-plan", str(tmp_path / "plan.json"), "--resume", str(tmp_path / "resume.txt"), *url]) == 0
    assert cli.main(["envoyer-plan", str(tmp_path / "seul.json"), *url]) == 0
    assert seen[0]["body"]["resume"] == "3 actions cette semaine." and seen[0]["body"]["releve"] == "2026-12-07"
    assert "resume" not in seen[1]["body"] and seen[1]["body"]["semaine_du"] == "2026-12-07"


def test_envoyer_plan_says_what_is_wrong_in_french(tmp_path, monkeypatch, capsys):
    capture(monkeypatch)
    url = ["--url", "https://n8n.example/x"]
    assert cli.main(["envoyer-plan", str(tmp_path / "absent.json"), *url]) == 2
    assert "fichier introuvable" in capsys.readouterr().err
    (tmp_path / "vide.json").write_text("", encoding="utf-8")
    assert cli.main(["envoyer-plan", str(tmp_path / "vide.json"), *url]) == 2
    assert "fichier illisible" in capsys.readouterr().err
    (tmp_path / "autre.json").write_text(json.dumps({"kind": "candidats"}), encoding="utf-8")
    assert cli.main(["envoyer-plan", str(tmp_path / "autre.json"), *url]) == 2
    assert "ne contient pas un plan" in capsys.readouterr().err
    capture(monkeypatch, 401, "n8n a répondu 401 (jeton refusé)")
    (tmp_path / "plan.json").write_text(json.dumps({"kind": "plan_semaine", "releve": None}), encoding="utf-8")
    assert cli.main(["envoyer-plan", str(tmp_path / "plan.json"), *url]) == 1
    assert "jeton refusé" in capsys.readouterr().err


def test_plan_body_cuts_a_long_summary():
    body = envoi.plan_body({"kind": "plan_semaine"}, "x" * 5000)
    assert len(body["resume"]) == envoi.RESUME_MAX
