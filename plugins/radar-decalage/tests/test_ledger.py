import json
from datetime import date, datetime, timedelta, timezone

import pytest

from radar.ledger import (Ledger, LedgerBusy, LedgerError, brier, brier_skill, date_fr, interval_score, render_board,
                          scoreboard)

T0 = datetime(2026, 11, 28, 12, 0, tzinfo=timezone.utc)
EVENT = {"type": "ios_available", "app": "6760173601", "rule": "disponible dans la vitrine FR sur 3 relevés sur 7"}


class Clock:
    def __init__(self, t):
        self.t = t

    def __call__(self):
        return self.t


def ledger(tmp_path, clock=None):
    return Ledger(tmp_path / "ledger.jsonl", clock=clock or Clock(T0))


def predict(led, prob=0.3, entity="ios:6760173601", zone="FR", cls="C", interval=None, horizon=date(2027, 6, 30)):
    return led.predict(entity=entity, zone=zone, question="Muse disponible en France avant le 30/06/2027 ?",
                       event=EVENT, horizon=horizon, probability=prob, model_version="0.1.0",
                       friction_class=cls, justification="agent IA, droit UE", interval_days=interval)


def test_chain_and_verify(tmp_path):
    clock = Clock(T0)
    led = ledger(tmp_path, clock)
    p = predict(led)
    clock.t = datetime(2027, 7, 1, tzinfo=timezone.utc)
    led.resolve(p["id"], outcome=0, evidence={"checks": 7})
    assert led.verify() == [] and len(list(led.lines())) == 2


def test_tampering_is_detected(tmp_path):
    led = ledger(tmp_path)
    predict(led, 0.3)
    predict(led, 0.6, entity="ios:1")
    lines = (tmp_path / "ledger.jsonl").read_text().splitlines()
    first = json.loads(lines[0])
    first["probability"] = 0.9  # réécriture a posteriori
    lines[0] = json.dumps(first, sort_keys=True, separators=(",", ":"))
    (tmp_path / "ledger.jsonl").write_text("\n".join(lines) + "\n")
    assert any("ligne 1" in p for p in led.verify())


def test_backdating_and_future_dates_are_refused(tmp_path):
    led = ledger(tmp_path)
    with pytest.raises(LedgerError, match="antidaté"):
        led.predict(entity="x", zone="FR", question="?", event=EVENT, horizon=date(2027, 1, 1), probability=0.5,
                    model_version="0", created=T0 - timedelta(days=30))
    with pytest.raises(LedgerError, match="futur"):
        led.predict(entity="x", zone="FR", question="?", event=EVENT, horizon=date(2027, 1, 1), probability=0.5,
                    model_version="0", created=T0 + timedelta(days=2))
    predict(led)
    with pytest.raises(LedgerError, match="antérieur"):
        led.predict(entity="y", zone="FR", question="?", event=EVENT, horizon=date(2027, 1, 1), probability=0.5,
                    model_version="0", created=T0 - timedelta(minutes=2))


def test_no_early_negative_resolution(tmp_path):
    clock = Clock(T0)
    led = ledger(tmp_path, clock)
    p = predict(led, horizon=date(2027, 6, 30))
    clock.t = datetime(2027, 1, 15, tzinfo=timezone.utc)
    with pytest.raises(LedgerError, match="horizon"):
        led.resolve(p["id"], outcome=0, evidence={})
    led.resolve(p["id"], outcome=1, evidence={"seen": "2027-01-14"})  # une arrivée se constate dès qu'elle a lieu


def test_rules_enforced(tmp_path):
    led = ledger(tmp_path)
    with pytest.raises(LedgerError):
        led.predict(entity="x", zone="FR", question="?", event={"type": "ios_available"}, horizon=date(2027, 1, 1),
                    probability=0.5, model_version="0")  # pas de règle de résolution
    with pytest.raises(LedgerError):
        predict(led, prob=1.4)
    with pytest.raises(LedgerError):
        predict(led, horizon=date(2026, 11, 1))  # horizon dans le passé
    with pytest.raises(LedgerError):
        predict(led, interval={"p10": 90, "p50": 30, "p90": 200})
    p = predict(led)
    with pytest.raises(LedgerError):
        predict(led)  # doublon exact
    led.resolve(p["id"], outcome=None, evidence={"reason": "données manquantes"})
    with pytest.raises(LedgerError):
        led.resolve(p["id"], outcome=1, evidence={})


def test_anchors_detect_truncation_and_rewrites(tmp_path):
    led = ledger(tmp_path)
    predict(led, 0.2, entity="ios:a")
    predict(led, 0.4, entity="ios:b")
    anchors = tmp_path / "anchors.jsonl"
    led.anchor(anchors, T0)
    assert led.verify(anchors) == []
    lines = (tmp_path / "ledger.jsonl").read_text().splitlines()
    (tmp_path / "ledger.jsonl").write_text(lines[0] + "\n")  # troncature : la chaîne seule resterait valide
    assert led.verify() == []
    assert any("tronqué" in p for p in led.verify(anchors))


def test_unreadable_line_is_reported_not_raised(tmp_path):
    led = ledger(tmp_path)
    predict(led)
    with (tmp_path / "ledger.jsonl").open("a") as fh:
        fh.write("{pas du json\n")
    assert any("illisible" in p for p in led.verify())


def test_scores():
    assert brier([(1.0, 1), (0.0, 0)]) == 0.0
    assert brier([(0.5, 1), (0.5, 0)]) == 0.25
    assert brier([]) is None
    assert abs(brier_skill([(0.5, 1), (0.5, 0)])) < 1e-12
    assert brier_skill([(0.9, 1), (0.1, 0)]) > 0
    assert interval_score(10, 50, 30) == 40
    assert interval_score(10, 50, 60, alpha=0.2) == 40 + 10 * 10


def test_scoreboard_aggregates_censors_and_hides_small_classes(tmp_path):
    clock = Clock(T0)
    led = ledger(tmp_path, clock)
    a = predict(led, 0.8, entity="ios:a", interval={"p10": 10, "p50": 30, "p90": 90})
    b = predict(led, 0.2, entity="ios:b")
    c = predict(led, 0.6, entity="ios:c", interval={"p10": 10, "p50": 20, "p90": 30}, horizon=date(2027, 6, 30))
    predict(led, 0.5, entity="ios:d")
    led.resolve(a["id"], outcome=1, evidence={}, observed_delay_days=40)
    led.resolve(b["id"], outcome=None, evidence={})
    clock.t = datetime(2027, 7, 1, tzinfo=timezone.utc)
    led.resolve(c["id"], outcome=0, evidence={})  # jamais arrivé : délai censuré à l'horizon (214 j)
    board = scoreboard(led, min_per_class=50)
    assert board["predictions"] == 4 and board["resolved"] == 2 and board["cancelled"] == 1 and board["open"] == 1
    assert board["brier"] == pytest.approx(((0.8 - 1) ** 2 + 0.6 ** 2) / 2)
    assert board["by_class"] == {}
    censored = interval_score(10, 30, 214)
    assert board["mean_interval_score"] == pytest.approx((80 + censored) / 2)


def test_anchor(tmp_path):
    led = ledger(tmp_path)
    predict(led)
    entry = led.anchor(tmp_path / "anchors.jsonl", T0)
    assert entry["head"] == led.head() and entry["lines"] == 1


def test_one_open_prediction_per_entity_zone_and_event_whatever_the_model_version(tmp_path):
    clock = Clock(T0)
    led = ledger(tmp_path, clock)
    p = predict(led, 0.3, horizon=date(2027, 3, 1))
    with pytest.raises(LedgerError, match="déjà ouverte"):
        predict(led, 0.4, horizon=date(2027, 4, 1))  # même app, même vitrine, même version
    assert led.open_keys() == {("ios:6760173601", "FR", "ios_available")}
    led.predict(entity="ios:6760173601", zone="MA", question="?", event=EVENT, horizon=date(2027, 3, 1),
                probability=0.2, model_version="0.1.0")  # autre vitrine : permis
    with pytest.raises(LedgerError, match="quelle que soit la version"):
        led.predict(entity="ios:6760173601", zone="FR", question="?", event=EVENT, horizon=date(2027, 3, 1),
                    probability=0.2, model_version="0.2.0")  # autre version du modèle : même question, refusée
    clock.t = datetime(2027, 3, 2, tzinfo=timezone.utc)
    led.resolve(p["id"], outcome=0, evidence={})
    predict(led, 0.1, horizon=date(2027, 6, 1))  # la première est résolue : une nouvelle peut s'ouvrir


def test_interval_without_upper_bound_is_counted_apart(tmp_path):
    clock = Clock(T0)
    led = ledger(tmp_path, clock)
    a = predict(led, 0.3, entity="ios:a", interval={"p10": 20, "p50": 140, "p90": None})
    b = predict(led, 0.1, entity="ios:b", interval={"p10": None, "p50": None, "p90": None})
    with pytest.raises(LedgerError, match="incohérent"):
        predict(led, 0.2, entity="ios:c", interval={"p10": 50, "p50": None, "p90": 10})
    led.resolve(a["id"], outcome=1, evidence={}, observed_delay_days=40)
    clock.t = datetime(2027, 7, 1, tzinfo=timezone.utc)
    led.resolve(b["id"], outcome=0, evidence={})
    board = scoreboard(led)
    assert board["intervals_unbounded"] == 2 and board["mean_interval_score"] is None


def test_lock_keeps_a_single_writer(tmp_path):
    first = ledger(tmp_path)
    second = Ledger(tmp_path / "ledger.jsonl", clock=Clock(T0), lock_timeout=0)
    with first.lock():
        predict(first, 0.3, entity="ios:a")  # le verrou est réentrant pour son détenteur
        with pytest.raises(LedgerBusy):
            predict(second, 0.4, entity="ios:b")
        with pytest.raises(LedgerBusy):
            second.anchor(tmp_path / "anchors.jsonl", T0)
    predict(second, 0.4, entity="ios:b")
    assert first.verify() == [] and len(first.predictions()) == 2


def test_board_in_plain_french(tmp_path):
    led = ledger(tmp_path)
    board = scoreboard(led)
    assert render_board(board, []).splitlines() == ["Journal intact.", "0 prévision ouverte, 0 résolue, 0 annulée.",
                                                  "Pas encore de score : aucune prévision écrite."]
    predict(led, 0.3, horizon=date(2027, 3, 3))
    text = render_board(scoreboard(led), [])
    assert "1 prévision ouverte" in text and "Premier bilan le 3 mars 2027." in text
    assert render_board(scoreboard(led), ["ligne 2 : maillon précédent inattendu"]).startswith("Journal abîmé")
    assert date_fr("2027-03-03") == "3 mars 2027"


def test_ledger_command_speaks_french_and_keeps_json(workspace, capsys):
    from radar import cli

    assert cli.main(["ledger"]) == 0
    assert "Journal intact." in capsys.readouterr().out
    assert cli.main(["ledger", "--json"]) == 0
    assert json.loads(capsys.readouterr().out)["chain_ok"] is True


def test_backdating_tolerance_is_a_few_minutes_not_a_day(tmp_path):
    """Revue R3-11 : 23 h d'antidatage passaient ; quelques minutes d'horloge, pas davantage."""
    led = ledger(tmp_path)
    with pytest.raises(LedgerError, match="antidaté"):
        led.predict(entity="x", zone="FR", question="?", event=EVENT, horizon=date(2027, 1, 1), probability=0.5,
                    model_version="0", created=T0 - timedelta(hours=23))
    with pytest.raises(LedgerError, match="antidaté"):
        led.predict(entity="x", zone="FR", question="?", event=EVENT, horizon=date(2027, 1, 1), probability=0.5,
                    model_version="0", created=T0 - timedelta(minutes=10))
    led.predict(entity="x", zone="FR", question="?", event=EVENT, horizon=date(2027, 1, 1), probability=0.5,
                model_version="0", created=T0 - timedelta(minutes=2))   # décalage d'horloge toléré
    # Le journal du backtest, lui, reste antidaté par construction.
    old = Ledger(tmp_path / "backtest.jsonl", clock=Clock(T0), allow_backdate=True)
    old.predict(entity="x", zone="FR", question="?", event=EVENT, horizon=date(2027, 1, 1), probability=0.5,
                model_version="0", created=T0 - timedelta(days=400))


def test_a_line_without_type_is_reported_not_raised(tmp_path, workspace, capsys):
    """Revue R3-6 : une ligne JSON sans « type » (ou qui n'est pas un objet) faisait planter ledger et detecter."""
    from radar import cli, detection

    path = workspace / "ledger" / "predictions.jsonl"
    led = Ledger(path, clock=Clock(T0))
    predict(led, entity="ios:a")
    with path.open("a") as fh:
        fh.write('{"note": "ajout à la main"}\n[1, 2]\n{"type": "prediction", "entity": "ios:b"}\n'
                 '{"type": "resolution"}\n')
    predict(led, entity="ios:c")
    assert set(p["entity"] for p in led.predictions().values()) == {"ios:a", "ios:c"}
    assert led.resolutions() == {} and len(led.open_predictions()) == 2
    board = scoreboard(led)
    assert board["predictions"] == 2 and board["open"] == 2
    problems = led.verify()
    text = " ; ".join(problems)
    assert "ligne 2 : type manquant" in text and "ligne 3 : illisible" in text
    assert "ligne 4 : prédiction incomplète" in text and "ligne 5 : résolution incomplète" in text
    assert cli.main(["ledger"]) == 1
    assert capsys.readouterr().out.startswith("Journal abîmé")
    assert cli.main(["detecter", "--dry-run"]) == 0
    assert detection.apps_a_garder(led) == ["6760173601"]   # les lignes abîmées sont ignorées


def test_censored_non_arrival_is_never_penalised_below_p10(tmp_path):
    """Revue R3-9 : une non-arrivée à 90 jours ne dit pas que le délai est sous le P10 (120 jours)."""
    clock = Clock(T0)
    led = ledger(tmp_path, clock)
    a = predict(led, 0.2, entity="ios:a", interval={"p10": 120, "p50": 300, "p90": 900},
                horizon=(T0 + timedelta(days=90)).date())
    clock.t = T0 + timedelta(days=91)
    led.resolve(a["id"], outcome=0, evidence={})
    assert scoreboard(led)["mean_interval_score"] == pytest.approx(780)   # largeur seule, pas 1 080
    # Au-delà du P90, la non-arrivée est un délai manqué : pénalité au-dessus de la borne haute.
    b = predict(led, 0.6, entity="ios:b", interval={"p10": 10, "p50": 20, "p90": 30},
                horizon=(clock.t + timedelta(days=60)).date())
    clock.t += timedelta(days=61)
    led.resolve(b["id"], outcome=0, evidence={})
    assert scoreboard(led)["mean_interval_score"] == pytest.approx((780 + interval_score(10, 30, 60)) / 2)
