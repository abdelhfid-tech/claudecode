from datetime import date, datetime, timezone

import pytest

from radar import backtest, cli
from radar.diffusion import Priors
from radar.ledger import Ledger
from radar.storage import RawStore, make_record

NOW = datetime(2026, 12, 4, 9, 0, tzinfo=timezone.utc)


def config(**criteria):
    cfg = backtest.load_config()
    return {**cfg, "criteres": {**cfg["criteres"], **criteria}}


def case(cid, jeu, classe="B", t0=date(2024, 1, 1), **zones):
    return {"id": cid, "nom": cid.title(), "classe": classe, "origine": "US", "t0": t0, "jeu": jeu, **zones}


CASES = [
    case("a1", "ajustement", FR={"delai": 20}, MA={"delai": 200}),
    case("a2", "ajustement", classe="A", FR={"delai": 0}),
    case("t1", "test", FR={"delai": 60}, MA={"absent_au": date(2024, 6, 1)}),
    case("t2", "test", classe="A", FR={"delai": -4}),
    case("t3", "test", classe="D", FR={"arrivee": date(2027, 1, 1)}),
    {**case("t4", "test"), "non_note": "flux inverse"},
]


def test_observations_cover_delays_dates_censoring_and_early_arrivals():
    assert backtest.observation(CASES[0], "FR") == {"delai": 20, "en_avance": False}
    assert backtest.observation(CASES[2], "MA") == {"censure": 152, "en_avance": False}
    assert backtest.observation(CASES[3], "FR") == {"delai": 0, "en_avance": True}
    assert backtest.observation(CASES[4], "FR")["delai"] == (date(2027, 1, 1) - date(2024, 1, 1)).days
    assert backtest.observation(CASES[5], "FR") is None and backtest.observation(CASES[1], "MA") is None


def test_censored_horizons_beyond_the_last_absence_are_not_scored():
    rows = backtest.items(CASES, config(), Priors())
    t1_ma = sorted(r["horizon"] for r in rows if r["cas"] == "t1" and r["zone"] == "MA")
    assert t1_ma == [30, 90]  # absent 152 jours après t0 : l'issue à 365 jours est inconnue
    assert all(r["issue"] == 0 for r in rows if r["cas"] == "t1" and r["zone"] == "MA")
    assert backtest.base_rates(rows)[30] == pytest.approx(2 / 3)  # a1 FR et a2 FR arrivés, a1 MA non


def test_evaluation_scores_references_and_says_when_cases_are_too_few():
    ev = backtest.evaluate(CASES, config(couples_test_min=8), Priors())
    test = ev["jeux"]["test"]
    assert test["horizons"][90]["n"] == 4 and test["horizons"][365]["n"] == 3
    assert test["horizons"][90]["brier_modele"] is not None and test["horizons"][90]["brier_constant"] is not None
    # La classe D en France laisse 35 % « jamais » : pas de P90, intervalle compté à part, jamais noté.
    assert test["delais"]["sans_borne"] == 1
    assert not ev["accepte"] and ev["verdict"].startswith("Trop peu de cas")
    assert ev["cas"]["non_notes"] == [{"id": "t4", "raison": "flux inverse"}]
    loose = backtest.evaluate(CASES, config(couples_test_min=2, couverture_min=0.0, couverture_max=1.0,
                                            intervalles_min=2), Priors())
    assert [c["ok"] for c in loose["criteres"]][0] is True
    assert "pas une validation" in loose["verdict"] or loose["verdict"].startswith("Échec")


def test_ledger_is_written_once_per_version(tmp_path):
    out = backtest.run(NOW, ledger_dir=tmp_path, cfg=config(), cases=CASES, priors=Priors())
    path = tmp_path / f"backtest-{out['version']}.jsonl"
    assert out["journal"]["deja_ecrit"] is False and out["journal"]["chaine_intacte"]
    led = Ledger(path)
    n_items = len(backtest.items(CASES, config(), Priors()))
    assert len(led.predictions()) == n_items and len(led.resolutions()) == n_items
    again = backtest.run(NOW, ledger_dir=tmp_path, cfg=config(), cases=CASES, priors=Priors())
    assert again["journal"]["deja_ecrit"] is True and again["journal"]["lignes"] == 2 * n_items
    changed = [dict(CASES[0], FR={"delai": 21})] + CASES[1:]
    assert backtest.version(config(), changed, Priors().raw) != out["version"]
    dry = backtest.run(NOW, ledger_dir=tmp_path / "essai", cfg=config(), cases=CASES, priors=Priors(), dry_run=True)
    assert dry["journal"] is None and not (tmp_path / "essai").exists()


def test_committed_cases_are_well_formed():
    cases = backtest.load_cases()
    assert len(cases) == 20 and len({c["id"] for c in cases}) == 20
    assert {c["jeu"] for c in cases} == {"ajustement", "test"}
    assert sum(c["jeu"] == "test" for c in cases) == 10
    for c in cases:
        assert c["classe"] in "ABCDEF"
        if not c.get("non_note"):
            assert any(backtest.observation(c, z) for z in ("FR", "MA")), c["id"]


def test_apple_cohort_is_descriptive_and_labelled_as_a_floor(tmp_path):
    store = RawStore(tmp_path)
    recs = []
    for i, (fr, ma) in enumerate([("2024-01-01", None), ("2024-02-15", "2024-01-01"), (None, None),
                                  ("2024-06-01", None)]):
        recs.append(make_record("apple_lookup", "US", "availability", f"ios:{i}", 1, {"release_date": "2024-01-01"}))
        for zone, rel in (("FR", fr), ("MA", ma)):
            recs.append(make_record("apple_lookup", zone, "availability", f"ios:{i}", int(rel is not None),
                                    {"release_date": rel} if rel else {}))
    store.append("apple_lookup", recs, date(2026, 12, 3))
    co = backtest.cohort(store, date(2026, 12, 4), config())
    fr = co["zones"]["FR"]
    assert (fr["apps"], fr["meme_jour_ou_avant"], fr["plus_tard"], fr["absentes"]) == (4, 1, 2, 1)
    # Encore absentes après 30 jours : l'app 1 (+45 j) arrive dans les 90 jours suivants, pas l'app 3 (+152 j).
    assert fr["arrivees_tardives"]["30"] == {"arrivees": 1, "encore_absentes": 3}
    text = backtest.render({**backtest.run(NOW, store, cfg=config(), cases=CASES, priors=Priors(), dry_run=True)})
    assert "au moins 1 sur 3" in text and "sous-estimées" in text


def test_backtest_command(workspace, capsys):
    assert cli.main(["backtest", "--dry-run"]) == 0
    out = capsys.readouterr().out
    assert "Backtest pré-enregistré" in out and "Verdict" in out
    assert not (workspace / "ledger").exists()


def test_coverage_is_not_testable_on_a_handful_of_intervals():
    """Revue R3-10 : 2 délais notés (1 dedans, 1 dehors) ne valident pas une couverture de 80 %."""
    loose = dict(couples_test_min=2, couverture_min=0.0, couverture_max=1.0)
    ev = backtest.evaluate(CASES, config(**loose), Priors())
    cov = next(c for c in ev["criteres"] if "couverture" in c["critere"])
    assert ev["jeux"]["test"]["delais"]["couverts"] + ev["jeux"]["test"]["delais"]["manques"] == 2
    assert cov["ok"] is False and cov["testable"] is False
    assert not ev["accepte"] and "non testable" in ev["verdict"]
    text = backtest.render({**ev, "version": "bt-x", "couples_notes": 4, "journal": None, "annexe_cohorte": None})
    assert "non testable : 2 délais notés, 8 au minimum" in text
    enough = backtest.evaluate(CASES, config(**loose, intervalles_min=2), Priors())
    cov = next(c for c in enough["criteres"] if "couverture" in c["critere"])
    assert cov["testable"] is True and cov["ok"] is True


def test_shipped_criteria_ask_for_eight_scored_intervals():
    assert backtest.load_config()["criteres"]["intervalles_min"] == 8
    ev = backtest.evaluate(backtest.load_cases(), backtest.load_config(), Priors())
    cov = next(c for c in ev["criteres"] if "couverture" in c["critere"])
    assert cov["testable"] is False and not ev["accepte"]   # 4 délais notés au 4 décembre 2026
