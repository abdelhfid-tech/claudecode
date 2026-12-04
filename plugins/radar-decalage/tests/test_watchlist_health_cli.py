import json
from datetime import date, timedelta

from conftest import FakeClient
from radar import cli, health
from radar.watchlist import Watchlist


def rank(key, value, zone="US", name=None):
    return {"kind": "rank", "key": key, "value": value, "zone": zone, "meta": {"name": name} if name else {}}


def test_observe_ranks_and_selection(tmp_path):
    w = Watchlist(tmp_path / "w.json")
    added = w.observe_ranks([rank("ios:1", 5, name="A"), rank("ios:2", 150), rank("android:com.x", 2, "MA"),
                             rank("weird", 1)], date(2026, 11, 1))
    assert added == 2  # ios:2 est hors du top 100 ; « weird » n'a pas de plateforme
    w.observe_ranks([rank("ios:1", 2, "FR"), rank("ios:3", 50)], date(2026, 11, 28))
    ios = w.data["apps"]["ios"]
    assert ios["1"]["best_rank"] == 2 and ios["1"]["zones"] == ["FR", "US"] and ios["1"]["first_seen"] == "2026-11-01"
    # ios:3 est n°50 aux USA cette semaine : vérifiée en premier ; le rang US de ios:1 date de plus de 7 jours.
    assert w.apps_to_check("ios", date(2026, 11, 28)) == ["3", "1"]
    assert ios["3"]["origin_rank"] == 50 and ios["3"]["origin_seen"] == "2026-11-28"
    assert w.apps_to_check("ios", date(2027, 3, 1), max_age_days=60) == []
    w.save()
    assert Watchlist(tmp_path / "w.json").data == w.data


def entry(day, source, total, ok, errors=None):
    return {"ts": f"{day}T05:00:00Z", "source": source, "units_total": total, "units_ok": ok, "errors": errors or []}


def test_health_report_verdicts():
    entries = [entry(f"2026-11-{d:02d}", "good", 10, 10) for d in range(15, 29)]
    entries += [entry(f"2026-11-{d:02d}", "flaky", 10, 5 if d % 2 else 10, ["HTTP 429"]) for d in range(15, 29)]
    entries += [entry("2026-11-28", "new", 4, 4)]
    rows = {r["source"]: r for r in health.report(entries, date(2026, 11, 28), days=14, cadences={})}
    assert rows["good"]["verdict"] == "maintenue" and rows["good"]["day_rate"] == 1.0
    assert rows["flaky"]["verdict"] == "à revoir" and rows["flaky"]["last_error"] == "HTTP 429"
    assert rows["new"]["verdict"] == "pilote en cours"


def test_cli_collect_end_to_end(workspace, monkeypatch, capsys):
    v2 = {"feed": {"results": [{"id": "111", "name": "Alpha", "artistName": "A", "genres": []}]}}
    lookup = {"results": [{"trackId": 111, "trackName": "Alpha"}]}
    fake = FakeClient({"api/v2/us": (200, json.dumps(v2)), "api/v2/ma": (200, json.dumps({"feed": {"results": []}})),
                       "lookup": (200, json.dumps(lookup))})
    monkeypatch.setattr(cli, "HttpClient", lambda **kw: fake)
    code = cli.main(["collect", "--only", "apple_charts,apple_lookup", "--zones", "US,MA"])
    assert code == 0
    out = capsys.readouterr().out
    assert "[apple_charts]" in out and "[apple_lookup]" in out
    raw = list((workspace / "data" / "raw").rglob("*.jsonl.gz"))
    assert {p.parts[-4] for p in raw} == {"apple_charts", "apple_lookup"}
    watch = json.loads((workspace / "watchlist.json").read_text())
    assert "111" in watch["apps"]["ios"]
    runs = [json.loads(line) for line in (workspace / "data" / "runs").glob("*.jsonl").__next__().read_text().splitlines()]
    assert {r["source"] for r in runs} == {"apple_charts", "apple_lookup"}
    # Classement marocain vide : une unité échouée, signalée
    charts = [r for r in runs if r["source"] == "apple_charts"][0]
    assert charts["units_total"] == 2 and charts["units_ok"] == 1 and len(charts["errors"]) == 1
    assert (workspace / "data" / "state.json").exists()


def test_cli_rejects_unknown_source(workspace, capsys):
    assert cli.main(["collect", "--only", "inexistante"]) == 2


def test_cli_dry_run_writes_nothing(workspace, monkeypatch):
    fake = FakeClient({"api/v2": (200, json.dumps({"feed": {"results": []}}))})
    monkeypatch.setattr(cli, "HttpClient", lambda **kw: fake)
    cli.main(["collect", "--only", "apple_charts", "--zones", "MA", "--dry-run"])
    assert not (workspace / "data" / "raw").exists() and not (workspace / "data" / "runs").exists()


def test_cli_refuses_a_second_concurrent_collection(workspace, monkeypatch, capsys):
    from radar.storage import run_lock
    with run_lock(workspace / "data"):
        assert cli.main(["collect", "--only", "apple_charts", "--zones", "MA"]) == 3
    assert "déjà en cours" in capsys.readouterr().err


def test_zones_filter_applies_to_every_source(workspace, monkeypatch):
    fake = FakeClient({"suggestqueries": (200, json.dumps(["x", ["x"]])), "trending/rss": (200, "<rss></rss>")})
    monkeypatch.setattr(cli, "HttpClient", lambda **kw: fake)
    cli.main(["collect", "--only", "autocomplete,gtrends_daily", "--zones", "FR"])
    assert fake.calls and all("gl=fr" in c or "geo=FR" in c for c in fake.calls)


def test_http_delta():
    before = {"a": {"200": 2}}
    after = {"a": {"200": 5, "429": 1}, "b": {"200": 1}}
    assert cli.http_delta(before, after) == {"a": {"200": 3, "429": 1}, "b": {"200": 1}}


def test_modules_can_register_their_own_commands(monkeypatch):
    import argparse
    import types
    import sys
    from radar import cli
    fake = types.ModuleType("radar.zz_essai")
    fake.register = lambda sub: sub.add_parser("essai-extension").set_defaults(func=lambda a: 7)
    monkeypatch.setitem(sys.modules, "radar.zz_essai", fake)
    import pkgutil
    real = pkgutil.iter_modules
    monkeypatch.setattr(pkgutil, "iter_modules", lambda path: list(real(path)) + [pkgutil.ModuleInfo(None, "zz_essai", False)])
    assert cli.main(["essai-extension"]) == 7


# ---------- Liste de suivi : le top 50 d'origine passe avant ----------

def test_an_origin_top_50_app_is_checked_even_with_2000_apps_tracked(tmp_path):
    w = Watchlist(tmp_path / "w.json")
    day = date(2026, 12, 3)
    crowd = [rank(f"ios:{n}", 1 + n % 30, zone=z) for n in range(2000) for z in ("FR",)]
    w.observe_ranks(crowd + [rank("ios:us45", 45, zone="US")], day)
    assert len(w.data["apps"]["ios"]) == 2001
    checked = w.apps_to_check("ios", day, limit=600)
    assert checked[0] == "us45" and len(checked) == 600
    cov = w.coverage("ios", day, limit=600)
    assert cov["prioritaires"] == 1 and cov["verifiees"] == 600 and cov["rang_limite"] == 9
    # Une semaine plus tard sans nouveau classement d'origine, elle reprend sa place ordinaire.
    assert w.apps_to_check("ios", date(2026, 12, 11), limit=600)[0] != "us45"


def test_origin_rank_keeps_the_best_rank_of_the_week(tmp_path):
    w = Watchlist(tmp_path / "w.json")
    w.observe_ranks([rank("ios:1", 40, "US"), rank("ios:1", 12, "GB"), rank("ios:1", 3, "FR")], date(2026, 12, 1))
    w.observe_ranks([rank("ios:1", 30, "US")], date(2026, 12, 5))
    assert w.data["apps"]["ios"]["1"]["origin_rank"] == 12      # FR n'est pas une vitrine d'origine
    w.observe_ranks([rank("ios:1", 30, "US")], date(2026, 12, 9))
    assert w.data["apps"]["ios"]["1"]["origin_rank"] == 30      # le n°12 a plus de 7 jours


# ---------- Termes : les vôtres d'abord, une graine se retire ----------

def test_user_terms_come_first_and_can_retire_a_seed(workspace):
    from radar.watchlist import load_terms, terms_overview

    (workspace / "config").mkdir()
    (workspace / "config" / "terms.toml").write_text(
        '[[term]]\nid = "kunafa-maison"\nfr = ["kunafa"]\nstatus = "validated"\n\n'
        '[[term]]\nid = "blotato"\nstatus = "retired"\n\n'
        '[[term]]\nid = "labubu"\nfr = ["labubu prix"]\nstatus = "validated"\n\n'
        '[[term]]\nid = "idee"\nfr = ["idée"]\nstatus = "proposed"\n', encoding="utf-8")
    ids = [t["id"] for t in load_terms()]
    assert ids[:2] == ["kunafa-maison", "labubu"] and "blotato" not in ids and "idee" not in ids
    assert ids.count("labubu") == 1 and load_terms()[1]["fr"] == ["labubu prix"]  # votre version l'emporte
    over = terms_overview()
    assert over["retires"] == ["blotato"] and over["en_attente"] == ["idee"] and over["valides"] == ["kunafa-maison", "labubu"]


def test_a_term_without_id_gives_a_french_message(workspace):
    import pytest

    from radar.settings import ErreurConfig
    from radar.watchlist import load_terms

    (workspace / "config").mkdir()
    (workspace / "config" / "terms.toml").write_text('[[term]]\nfr = ["sans id"]\n', encoding="utf-8")
    with pytest.raises(ErreurConfig, match="terms.toml : un terme n'a pas d'identifiant"):
        load_terms()


def test_a_typo_in_a_settings_file_gives_a_french_message_without_trace(workspace, capsys):
    import pytest

    from radar.settings import ErreurConfig

    (workspace / "config").mkdir()
    (workspace / "config" / "sources.toml").write_text('[source.autocomplete]\nmax_queries = \n', encoding="utf-8")
    with pytest.raises(ErreurConfig) as err:
        cli.main(["collect", "--only", "autocomplete", "--dry-run"])
    assert isinstance(err.value, SystemExit)      # arrêt propre : message seul, sans trace Python
    assert "sources.toml à la ligne 2" in str(err.value) and "Traceback" not in str(err.value)


# ---------- Santé : cadence, relevés manquants, alertes ----------

DAILY = {"apple_charts": "daily"}


def test_a_stopped_daily_source_is_late_and_its_missing_days_count():
    entries = [entry(f"2026-11-{d:02d}", "apple_charts", 28, 28) for d in range(10, 26)]
    rows = health.report(entries, date(2026, 11, 30), days=14, cadences=DAILY)
    r = rows[0]
    assert r["days_observed"] == 9 and r["days_missing"] == 4 and r["days_expected"] == 13
    assert r["day_rate"] == round(9 / 13, 3) and r["dernier_ok"] == "2026-11-25"
    assert r["jours_sans_releve"] == 5 and r["en_retard"] and r["verdict"] == "en retard"
    assert r["cadence"] == "daily" and r["libelle"] == "Classements App Store"
    assert health.alertes(rows, date(2026, 11, 30)) == [
        "Classements App Store : aucun relevé complet depuis 5 jours (dernier le 25 novembre)."]


def test_today_is_not_yet_due_and_yesterday_is_not_late():
    entries = [entry(f"2026-11-{d:02d}", "apple_charts", 28, 28) for d in range(1, 29)]
    r = health.report(entries, date(2026, 11, 29), cadences=DAILY)[0]
    assert r["days_missing"] == 0 and r["verdict"] == "maintenue" and not r["en_retard"]
    r = health.report(entries, date(2026, 12, 1), cadences=DAILY)[0]
    assert r["days_missing"] == 2 and r["jours_sans_releve"] == 3 and r["en_retard"]


def test_weekly_sources_get_a_verdict_and_an_alert():
    mondays = [date(2026, 9, 7) + timedelta(days=7 * k) for k in range(12)]   # 7 septembre … 23 novembre
    perfect = [entry(d.isoformat(), "autocomplete_villes", 252, 252) for d in mondays]
    broken = [entry(d.isoformat(), "autocomplete_assortiment", 362, 0, ["HTTP 429"]) for d in mondays]
    cad = {"autocomplete_villes": "weekly", "autocomplete_assortiment": "weekly"}
    rows = {r["source"]: r for r in health.report(perfect + broken, date(2026, 11, 26), cadences=cad)}
    assert rows["autocomplete_villes"]["verdict"] == "maintenue" and rows["autocomplete_villes"]["days_expected"] == 2
    assert rows["autocomplete_assortiment"]["en_retard"]          # jamais un relevé complet
    rows = {r["source"]: r for r in health.report(perfect, date(2026, 11, 29), cadences=cad)}
    assert rows["autocomplete_villes"]["days_missing"] == 0 and not rows["autocomplete_villes"]["en_retard"]
    assert rows["autocomplete_assortiment"]["dernier_ok"] is None  # source active jamais relevée : listée
    rows = health.report(perfect, date(2026, 12, 2), cadences={"autocomplete_villes": "weekly"})
    assert rows[0]["jours_sans_releve"] == 9 and rows[0]["en_retard"] and rows[0]["days_missing"] == 1
    assert "Relevé ville par ville : aucun relevé complet depuis 9 jours" in health.alertes(rows, date(2026, 12, 2))[0]


def test_alerts_only_say_what_is_current():
    old_bad = [entry("2026-11-20", "apple_charts", 28, 20, ["PT top-free : TimeoutError"])]
    good = [entry(f"2026-11-{d:02d}", "apple_charts", 28, 27, ["PT top-free : TimeoutError"]) for d in range(21, 29)]
    rows = health.report(old_bad + good, date(2026, 11, 28), cadences=DAILY)
    assert health.alertes(rows, date(2026, 11, 28)) == []          # incident ancien, déjà suivi de bons relevés
    partial = good + [entry("2026-11-29", "apple_charts", 28, 20, ["US top-free : 502"])]
    rows = health.report(partial, date(2026, 11, 29), cadences=DAILY)
    assert health.alertes(rows, date(2026, 11, 29)) == ["Classements App Store : relevé incomplet aujourd'hui (20/28 réussis)."]


def test_capped_queries_and_cancelled_runs_are_alerts():
    capped = entry("2026-11-28", "autocomplete", 400, 400)
    capped["non_envoyees"] = {"nombre": 34, "sujets": ["blotato"]}
    cancelled = {**entry("2026-11-28", "apple_charts", 1, 0, ["collecte annulée : une autre collecte tournait encore"]),
                 "annulee": True}
    rows = health.report([capped, cancelled], date(2026, 11, 28), cadences={"autocomplete": "daily", "apple_charts": "daily"})
    assert health.alertes(rows, date(2026, 11, 28)) == [
        "Classements App Store : collecte annulée aujourd'hui, une autre collecte tournait encore.",
        "Recherches Google par pays : 34 requêtes non envoyées au dernier relevé (plafond atteint) : blotato."]
    plan = health.pour_le_plan([capped, cancelled], date(2026, 11, 28), cadences={"autocomplete": "daily"})
    assert not plan["a_jour"] and len(plan["alertes"]) == 2 and plan["en_retard"] == []


def test_disabled_sources_are_not_listed():
    entries = [entry("2026-11-28", "wikimedia_country", 9, 9), entry("2026-11-28", "apple_charts", 28, 28)]
    rows = health.report(entries, date(2026, 12, 10), cadences=DAILY, inactive={"wikimedia_country"})
    assert [r["source"] for r in rows] == ["apple_charts"]


# ---------- CLI : collecte quotidienne par défaut, annulation, plafond, santé ----------

def _record_sources(monkeypatch):
    from radar.collectors import REGISTRY
    from radar.collectors.base import Result

    ran = []
    for cls in REGISTRY:
        monkeypatch.setattr(cls, "collect", lambda self, ctx, n=cls.name: ran.append(n) or Result())
    return ran


def test_collect_without_option_runs_only_the_daily_sources(workspace, monkeypatch):
    import argparse

    monkeypatch.setattr(cli, "HttpClient", lambda **kw: FakeClient({}))
    ran = _record_sources(monkeypatch)
    assert cli.main(["collect", "--dry-run"]) == 0
    assert ran == ["apple_charts", "apple_lookup", "gtrends_daily", "autocomplete"]
    ran.clear()  # même si l'option arrive vide (appel depuis un autre module)
    cli.cmd_collect(argparse.Namespace(only=None, cadence=None, zones=None, dry_run=True))
    assert ran == ["apple_charts", "apple_lookup", "gtrends_daily", "autocomplete"]


def test_a_cancelled_collection_leaves_a_trace_in_the_run_log(workspace, monkeypatch, capsys):
    from radar.storage import RunLog, run_lock

    with run_lock(workspace / "data"):
        assert cli.main(["collect", "--cadence", "weekly"]) == 3
    err = capsys.readouterr().err
    assert "annulée" in err and "autocomplete_villes" in err
    runs = list(RunLog(workspace / "data").entries())
    assert {r["source"] for r in runs} == {"autocomplete_villes", "autocomplete_produits", "autocomplete_assortiment"}
    assert all(r["annulee"] and r["units_ok"] == 0 for r in runs)


def test_collect_logs_queries_left_out_by_the_cap(workspace, monkeypatch, capsys):
    (workspace / "config").mkdir()
    (workspace / "config" / "sources.toml").write_text("[source.autocomplete]\nmax_queries = 3\n", encoding="utf-8")
    fake = FakeClient({"suggestqueries": (200, json.dumps(["x", ["x y"]]))})
    monkeypatch.setattr(cli, "HttpClient", lambda **kw: fake)
    assert cli.main(["collect", "--only", "autocomplete"]) == 0
    assert "plafond atteint" in capsys.readouterr().out
    run = json.loads(next((workspace / "data" / "runs").glob("*.jsonl")).read_text().splitlines()[0])
    assert run["units_total"] == 3 and run["non_envoyees"]["nombre"] > 0 and "latence" in run
    assert cli.main(["health"]) == 0
    out = capsys.readouterr().out
    assert "Recherches Google par pays" in out and "requêtes non envoyées" in out


def test_health_and_watchlist_commands_speak_french(workspace, capsys):
    from radar.storage import RunLog

    assert cli.main(["health"]) == 0 and "Aucune exécution" in capsys.readouterr().out
    RunLog(workspace / "data").append(entry("2026-01-05", "apple_charts", 28, 28))
    assert cli.main(["health"]) == 0
    out = capsys.readouterr().out
    assert "Classements App Store" in out and "À surveiller" in out and "aucun relevé complet depuis" in out
    assert cli.main(["health", "--json"]) == 0
    rows = json.loads(capsys.readouterr().out)
    assert {"cadence", "dernier_ok", "jours_sans_releve", "en_retard", "verdict"} <= set(rows[0])
    assert cli.main(["watchlist"]) == 0
    out = capsys.readouterr().out
    assert "ios : 0 apps suivies" in out and "termes interrogés : 47" in out
