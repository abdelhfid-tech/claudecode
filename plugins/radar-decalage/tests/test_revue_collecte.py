"""Non-régression de la revue R2 (collecte, santé, nouvelles sources) et du constat R4-4 (verrou du lundi).

Chaque test reproduit le scénario du relecteur. Aucune requête réseau réelle : faux « openers » ou faux
serveur local sur 127.0.0.1.
"""

from __future__ import annotations

import http.server
import io
import threading
import urllib.error

import pytest

from radar.net import HttpClient, Robots


class FakeResp:
    def __init__(self, status=200, body=b"ok", headers=None, url=None):
        self.status = status
        self._body = io.BytesIO(body)
        self.headers = headers or {}
        self.url = url

    def read(self, n=-1):
        return self._body.read(n)

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


class Clock:
    def __init__(self):
        self.t = 0.0
        self.sleeps = []

    def now(self):
        return self.t

    def sleep(self, s):
        self.sleeps.append(s)
        self.t += s


def http_error(url, code, headers=None):
    return urllib.error.HTTPError(url, code, "err", headers or {}, io.BytesIO(b""))


def routed_client(route, policies=None, robots=True, cache=None):
    """Client dont chaque appel passe par `route(url) -> réponse ou exception` ; les appels sont notés."""
    clock, calls = Clock(), []

    def opener(req, timeout):
        calls.append(req.full_url)
        item = route(req.full_url)
        if isinstance(item, Exception):
            raise item
        return item

    client = HttpClient(host_policies=policies or {}, opener=opener, sleep=clock.sleep, clock=clock.now,
                        respect_robots=robots, robots_cache_path=cache)
    return client, clock, calls


# ---------------------------------------------------------------- R2-2 : robots.txt mal lu

def test_r2_2_a_robots_file_with_a_bom_is_respected(tmp_path):
    text = "﻿User-agent: *\nDisallow: /\n"
    assert not Robots.parse(text).allowed("https://site.test/page")

    def route(url):
        return FakeResp(200, text.encode("utf-8")) if url.endswith("/robots.txt") else FakeResp(200, b"page")

    client, _, calls = routed_client(route, {"site.test": {"min_interval": 0}}, cache=tmp_path / "robots.json")
    r = client.request("https://site.test/page")
    assert r.status is None and "robots" in r.error
    assert calls == ["https://site.test/robots.txt"]
    # La copie gardée 24 heures ne reprend pas l'erreur.
    again, _, calls = routed_client(route, {"site.test": {"min_interval": 0}}, cache=tmp_path / "robots.json")
    assert "robots" in again.request("https://site.test/page").error and calls == []


@pytest.mark.parametrize("group", ["User-agent:", "User-agent: radar", "User-agent: decalage", "User-agent: a"])
def test_r2_2_a_group_that_does_not_name_us_exactly_does_not_apply(group):
    text = f"User-agent: *\nDisallow: /\n\n{group}\nAllow: /\n"
    assert not Robots.parse(text).allowed("https://site.test/page")


def test_r2_2_our_exact_token_still_selects_our_group():
    text = "User-agent: *\nAllow: /\n\nUser-agent: Radar-Decalage/0.3\nDisallow: /prive\n"
    r = Robots.parse(text)
    assert not r.allowed("https://site.test/prive/x") and r.allowed("https://site.test/public")
    # Une ligne « User-agent: » vide ferme le groupe précédent : ses règles ne s'ajoutent à aucun autre.
    loose = Robots.parse("User-agent: *\nDisallow: /prive\nUser-agent:\nAllow: /prive/ouvert\n")
    assert not loose.allowed("https://site.test/prive/ouvert")


# ---------------------------------------------------------------- R2-4 : redirection vers un autre hôte

ROBOTS_ALL = b"User-agent: *\nAllow: /\n"
ROBOTS_NONE = b"User-agent: *\nDisallow: /\n"


def test_r2_4_a_redirect_to_a_host_whose_robots_forbids_it_is_not_followed():
    def route(url):
        return {
            "https://www.media.test/robots.txt": FakeResp(200, ROBOTS_ALL),
            "https://www.media.test/feed/": http_error(url, 301, {"Location": "https://feeds.tiers.test/media"}),
            "https://feeds.tiers.test/robots.txt": FakeResp(200, ROBOTS_NONE),
        }.get(url, FakeResp(200, b"<rss/>"))

    pol = {"www.media.test": {"min_interval": 0}, "feeds.tiers.test": {"min_interval": 0}}
    client, _, calls = routed_client(route, pol)
    r = client.request("https://www.media.test/feed/")
    assert not r.ok and "robots" in r.error
    assert "https://feeds.tiers.test/media" not in calls
    assert calls == ["https://www.media.test/robots.txt", "https://www.media.test/feed/",
                     "https://feeds.tiers.test/robots.txt"]


def test_r2_4_a_redirect_respects_the_delay_and_the_refusal_of_the_arrival_host():
    def route(url):
        if url.endswith("/robots.txt"):
            return FakeResp(200, ROBOTS_ALL)
        if url == "https://a.test/go":
            return http_error(url, 302, {"Location": "https://b.test/z"})
        if url == "https://b.test/refus":
            return http_error(url, 403)
        return FakeResp(200, b"ok")

    pol = {"a.test": {"min_interval": 0}, "b.test": {"min_interval": 5.0}}
    client, clock, calls = routed_client(route, pol)
    assert client.request("https://b.test/x").ok
    r = client.request("https://a.test/go")
    assert r.ok and r.url == "https://b.test/z" and 5.0 in clock.sleeps   # délai de b.test respecté
    client.request("https://b.test/refus")                                 # b.test refuse : hôte coupé
    n = len(calls)
    r = client.request("https://a.test/go")
    assert r.status is None and "coupé" in r.error and len(calls) == n + 1  # a.test seulement


def test_r2_4_a_same_host_redirect_to_a_forbidden_path_is_not_followed():
    def route(url):
        if url.endswith("/robots.txt"):
            return FakeResp(200, b"User-agent: *\nDisallow: /prive\n")
        if url == "https://a.test/ouvert":
            return http_error(url, 301, {"Location": "/prive/page"})
        return FakeResp(200, b"secret")

    client, _, calls = routed_client(route, {"a.test": {"min_interval": 0}})
    r = client.request("https://a.test/ouvert")
    assert not r.ok and "robots" in r.error and "https://a.test/prive/page" not in calls


class _Site(http.server.BaseHTTPRequestHandler):
    """Deux noms pour le même serveur local : 127.0.0.1 accepte tout, localhost interdit tout."""
    log: list[str] = []

    def do_GET(self):
        host = self.headers.get("Host", "").split(":")[0]
        self.log.append(f"{host}{self.path}")
        port = self.server.server_address[1]
        if self.path == "/robots.txt":
            body = ROBOTS_ALL if host == "127.0.0.1" else ROBOTS_NONE
            self.send_response(200)
            self.end_headers()
            self.wfile.write(body)
        elif self.path == "/feed":
            self.send_response(301)
            self.send_header("Location", f"http://localhost:{port}/media")
            self.end_headers()
        else:
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"contenu interdit")

    def log_message(self, *args):
        pass


def test_r2_4_the_default_client_does_not_follow_redirects_on_its_own(monkeypatch):
    for name in ("http_proxy", "HTTP_PROXY", "https_proxy", "HTTPS_PROXY", "all_proxy", "ALL_PROXY"):
        monkeypatch.delenv(name, raising=False)
    server = http.server.HTTPServer(("127.0.0.1", 0), _Site)
    _Site.log = []
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        port = server.server_address[1]
        client = HttpClient(host_policies={"127.0.0.1": {"min_interval": 0, "max_retries": 0},
                                           "localhost": {"min_interval": 0, "max_retries": 0}})
        r = client.request(f"http://127.0.0.1:{port}/feed")
    finally:
        server.shutdown()
        server.server_close()
    assert not r.ok and "robots" in r.error
    assert "localhost/media" not in _Site.log and "localhost/robots.txt" in _Site.log


# ---------------------------------------------------------------- R2-5 : disjoncteur sur délais et 5xx

@pytest.mark.parametrize("failure", [TimeoutError("The read operation timed out"), "503"])
def test_r2_5_a_host_that_keeps_failing_is_cut_for_the_run(failure):
    def route(url):
        return http_error(url, 503) if failure == "503" else failure

    client, _, calls = routed_client(route, {"x.test": {"min_interval": 0, "max_retries": 2, "backoff": 0}},
                                     robots=False)
    results = [client.request(f"https://x.test/{n}") for n in range(28)]
    assert len(calls) == 4 * 3                  # 4 adresses de suite, 3 tentatives chacune, puis plus rien
    assert "x.test" in client.blocked and "x.test" not in client.refused   # une panne n'est pas un refus
    assert all(r.status is None and "coupé" in r.error for r in results[4:])


def test_r2_5_a_success_resets_the_failure_count():
    seq = iter([TimeoutError("t"), TimeoutError("t"), TimeoutError("t"), FakeResp(200), TimeoutError("t"),
                TimeoutError("t"), TimeoutError("t"), FakeResp(200)])
    client, _, calls = routed_client(lambda url: next(seq), {"x.test": {"min_interval": 0, "max_retries": 0}},
                                     robots=False)
    for n in range(8):
        client.request(f"https://x.test/{n}")
    assert len(calls) == 8 and not client.blocked


# ---------------------------------------------------------------- R2-10 : Retry-After hors 429 de la requête

def test_r2_10_a_503_asking_to_come_back_in_an_hour_pauses_the_host():
    client, clock, calls = routed_client(lambda url: http_error(url, 503, {"Retry-After": "3600"}),
                                         {"x.test": {"min_interval": 3.0, "max_retry_after": 60}}, robots=False)
    results = [client.request(f"https://x.test/lookup?id=lot{n}") for n in range(6)]
    assert len(calls) == 1 and results[0].status == 503
    assert all(r.status is None and "attendre" in r.error for r in results[1:])
    clock.t += 3601                              # l'heure demandée est passée : le site est de nouveau interrogé
    client.request("https://x.test/lookup?id=lot9")
    assert len(calls) == 2


def test_r2_10_a_429_on_robots_txt_stops_the_host(tmp_path):
    cache = tmp_path / "robots.json"
    cache.write_text('{"x.test": {"text": "", "fetched": "2026-11-01T00:00:00+00:00"}}')
    client, _, calls = routed_client(lambda url: http_error(url, 429, {"Retry-After": "3600"}),
                                     {"x.test": {"min_interval": 0}}, cache=cache)
    r = client.request("https://x.test/complete/search?q=a")
    assert r.status is None
    assert calls == ["https://x.test/robots.txt"]          # pas de requête à la page après le refus
    assert "x.test" in client.refused
    client2, _, calls2 = routed_client(lambda url: http_error(url, 429), {"x.test": {"min_interval": 0,
                                                                                    "backoff": 0}}, cache=cache)
    client2.request("https://x.test/a")
    assert all(u.endswith("/robots.txt") for u in calls2) and "x.test" in client2.refused


def test_r2_10_refusals_are_told_apart_from_outages():
    client, _, _ = routed_client(lambda url: http_error(url, 403), {"x.test": {"min_interval": 0}}, robots=False)
    client.request("https://x.test/a")
    assert client.refused == {"x.test": "refus 403"}


# ---------------------------------------------------------------- santé : le lundi, les passages, les semaines

from datetime import date, datetime, timedelta, timezone  # noqa: E402

from radar import health  # noqa: E402

UTC = timezone.utc


def run(ts, source, ok=10, total=10, **extra):
    errors = [] if ok == total else ["erreur"]
    return {"ts": ts, "source": source, "units_total": total, "units_ok": ok, "errors": errors, **extra}


LUNDI = {"autocomplete_assortiment": "weekly", "autocomplete_villes": "weekly", "apple_charts": "daily"}


def _semaine_ratee():
    """Lundi 7 décembre : le serveur était arrêté à 04:23, le relevé de la semaine n'a pas eu lieu."""
    entries = [run("2026-11-30T04:23:00Z", "autocomplete_assortiment"), run("2026-11-30T04:23:00Z", "autocomplete_villes")]
    return entries + [run(f"2026-12-0{d}T05:17:00Z", "apple_charts") for d in range(1, 8)]


def test_r2_3_on_monday_a_missed_weekly_survey_is_late_from_the_cron_hour():
    entries = _semaine_ratee()
    plan = health.pour_le_plan(entries, date(2026, 12, 7), cadences=LUNDI, en_cours=False)
    assert not plan["a_jour"]
    assert set(plan["en_retard"]) == {"Assortiment du magasin", "Relevé ville par ville"}
    assert any(a.startswith("Assortiment du magasin : aucun relevé complet depuis 7 jours") for a in plan["alertes"])
    before = [e for e in entries if e["ts"] < "2026-12-07"]
    rows = {r["source"]: r for r in health.report(before, datetime(2026, 12, 7, 3, 0, tzinfo=UTC), cadences=LUNDI)}
    assert not rows["autocomplete_assortiment"]["en_retard"]          # avant 04:23 : pas encore dû
    rows = {r["source"]: r for r in health.report(entries, datetime(2026, 12, 7, 6, 7, tzinfo=UTC), cadences=LUNDI)}
    assert rows["autocomplete_assortiment"]["en_retard"] and rows["autocomplete_assortiment"]["jours_sans_releve"] == 7
    assert {"cadence", "dernier_ok", "jours_sans_releve", "en_retard"} <= set(rows["autocomplete_villes"])


def test_r2_3_a_daily_survey_that_did_not_run_this_morning_is_an_alert():
    entries = [run(f"2026-12-0{d}T05:17:00Z", "apple_charts") for d in range(1, 7)]   # rien le lundi 7
    cad = {"apple_charts": "daily"}
    rows = health.report(entries, datetime(2026, 12, 7, 6, 7, tzinfo=UTC), cadences=cad)
    assert not rows[0]["en_retard"] and rows[0]["jours_sans_releve"] == 1
    assert health.alertes(rows, date(2026, 12, 7)) == [
        "Classements App Store : pas de relevé aujourd'hui (dernier relevé complet hier)."]
    early = health.report(entries, datetime(2026, 12, 7, 5, 0, tzinfo=UTC), cadences=cad)
    assert health.alertes(early, date(2026, 12, 7)) == []                 # avant 05:17 : pas encore dû


def test_r2_3_the_plan_says_when_a_collection_is_still_running(workspace):
    from radar.storage import run_lock

    entries = [run("2026-12-07T05:17:00Z", "apple_charts")]
    with run_lock(workspace / "data"):
        plan = health.pour_le_plan(entries, date(2026, 12, 7), cadences={"apple_charts": "daily"})
    assert not plan["a_jour"] and plan["alertes"][0].startswith("Une collecte tournait encore")
    assert health.pour_le_plan(entries, date(2026, 12, 7), cadences={"apple_charts": "daily"})["a_jour"]


def _gtrends_du_lundi():
    day = "2026-12-07"
    entries = [run("2026-12-06T22:41:00Z", "gtrends_daily", 5, 5), run(f"{day}T00:41:00Z", "gtrends_daily", 0, 5),
               run(f"{day}T02:41:00Z", "gtrends_daily", 0, 5), run(f"{day}T05:17:00Z", "gtrends_daily", 5, 5)]
    return entries + [run(f"{day}T{h:02d}:41:00Z", "gtrends_daily", 5, 5) for h in (4, 6, 8, 10, 12, 14, 16)]


def test_r2_8_an_hourly_source_is_judged_on_its_passages_not_on_the_day_total():
    cad = {"gtrends_daily": "hourly", "rss_medias": "hourly"}
    rows = health.report(_gtrends_du_lundi(), datetime(2026, 12, 7, 17, 0, tzinfo=UTC), cadences=cad)
    row = next(r for r in rows if r["source"] == "gtrends_daily")
    assert row["dernier_ok"] == "2026-12-07" and row["dernier_releve_bon"] and row["dernier_releve_unites"] == "5/5"
    assert not row["en_retard"]
    # Presse métier : une erreur passagère à 00:41, lu à 02:41, puis des passages où rien n'était dû.
    day = "2026-12-07"
    press = [run("2026-12-06T04:41:00Z", "rss_medias", 1, 1), run(f"{day}T00:41:00Z", "rss_medias", 0, 1),
             run(f"{day}T02:41:00Z", "rss_medias", 1, 1)]
    press += [{"ts": f"{day}T{h:02d}:41:00Z", "source": "rss_medias", "units_total": 0, "units_ok": 0, "errors": []}
              for h in (4, 6, 8)]
    rows = health.report(press, datetime(2026, 12, 7, 9, 0, tzinfo=UTC), cadences={"rss_medias": "hourly"})
    assert health.alertes(rows, date(2026, 12, 7)) == []
    rows = health.report(_gtrends_du_lundi(), datetime(2026, 12, 7, 17, 0, tzinfo=UTC),
                         cadences={"gtrends_daily": "hourly"})
    assert health.alertes(rows, date(2026, 12, 7)) == []          # et non « relevé incomplet (40/50) »


def test_r2_8_a_broken_two_hour_cron_is_visible():
    start = date(2026, 11, 23)
    entries = [run(f"{start + timedelta(days=k)}T05:17:00Z", "gtrends_daily", 5, 5) for k in range(15)]
    cad = {"gtrends_daily": "hourly"}
    rows = health.report(entries, datetime(2026, 12, 7, 9, 0, tzinfo=UTC), cadences=cad)
    assert rows[0]["passages_hier"] == 1 and not rows[0]["en_retard"]
    assert health.alertes(rows, date(2026, 12, 7)) == [
        "Tendances Google du jour : 1 passage hier au lieu de 12 : la tâche des 2 heures ne tourne peut-être plus."]
    rows = health.report(entries, datetime(2026, 12, 7, 12, 0, tzinfo=UTC), cadences=cad)
    assert rows[0]["en_retard"] and rows[0]["verdict"] == "en retard"
    assert health.alertes(rows, date(2026, 12, 7)) == [
        "Tendances Google du jour : aucun passage complet depuis 6 heures (dernier aujourd'hui à 05:17)."]
    assert not health.pour_le_plan(entries, datetime(2026, 12, 7, 12, 0, tzinfo=UTC), cadences=cad,
                                   en_cours=False)["a_jour"]


def test_r2_8_a_cancelled_run_counts_no_unit():
    cancelled = {"ts": "2026-12-07T04:41:00Z", "source": "apple_charts", "units_total": 1, "units_ok": 0,
                 "annulee": True, "errors": ["collecte annulée : une autre collecte tournait encore"]}
    rows = health.report([cancelled, run("2026-12-07T05:17:00Z", "apple_charts", 9, 10)],
                         datetime(2026, 12, 7, 12, 0, tzinfo=UTC), cadences={"apple_charts": "daily"})
    assert rows[0]["dernier_releve_bon"] and rows[0]["dernier_releve_unites"] == "9/10" and rows[0]["unit_rate"] == 0.9


def test_r2_11_a_weekly_survey_taken_again_on_tuesday_is_a_good_week():
    entries = [run("2026-11-23T04:23:00Z", "autocomplete_villes", 260, 260),
               run("2026-11-30T04:23:00Z", "autocomplete_villes", 200, 260),
               run("2026-12-01T05:40:00Z", "autocomplete_villes", 260, 260),
               run("2026-12-07T04:23:00Z", "autocomplete_villes", 200, 260),
               run("2026-12-08T05:40:00Z", "autocomplete_villes", 260, 260)]
    r = health.report(entries, date(2026, 12, 13), cadences={"autocomplete_villes": "weekly"})[0]
    assert (r["days_good"], r["days_expected"], r["days_missing"]) == (2, 2, 0)
    assert r["verdict"] == "maintenue" and not r["en_retard"]
    # Une semaine sans aucun passage compte comme une semaine manquante.
    r = health.report(entries[:3], date(2026, 12, 13), cadences={"autocomplete_villes": "weekly"})[0]
    assert (r["days_good"], r["days_expected"], r["days_missing"]) == (1, 2, 1) and r["en_retard"]


# ---------------------------------------------------------------- R2-6 et R4-4 : verrou de la collecte

import json  # noqa: E402
import time  # noqa: E402

from conftest import FakeClient  # noqa: E402

from radar import cli, storage  # noqa: E402
from radar.storage import RunLog, run_lock  # noqa: E402


@pytest.fixture
def fast_locks(monkeypatch):
    monkeypatch.setattr(storage, "LOCK_POLL_S", 0.01)
    monkeypatch.setattr(storage, "LECTURE_GRACE_S", 0.2)


def _hold(root, seconds, started=None, done=None, attente=0.0):
    def target():
        with run_lock(root, attente=attente):
            if started is not None:
                started.set()
            time.sleep(seconds)
        if done is not None:
            done.append(time.monotonic())
    t = threading.Thread(target=target)
    t.start()
    return t


def test_r2_6_a_collection_waits_for_the_running_one_instead_of_losing_the_day(workspace, monkeypatch, capsys,
                                                                                 fast_locks):
    fake = FakeClient({"api/v2": (200, json.dumps({"feed": {"results": []}}))})
    monkeypatch.setattr(cli, "HttpClient", lambda **kw: fake)
    started = threading.Event()
    t = _hold(workspace / "data", 0.3, started)
    started.wait(2)
    assert cli.main(["collect", "--only", "apple_charts", "--zones", "MA", "--attendre", "1"]) == 0
    t.join()
    assert fake.calls and "attend" in capsys.readouterr().err
    runs = list(RunLog(workspace / "data").entries())
    assert [r["source"] for r in runs] == ["apple_charts"] and not runs[0].get("annulee")


def test_r2_6_a_cancelled_collection_is_written_without_any_unit(workspace, capsys):
    with run_lock(workspace / "data"):
        assert cli.main(["collect", "--only", "apple_charts"]) == 3
    run_ = next(RunLog(workspace / "data").entries())
    assert run_["annulee"] and run_["units_total"] == 0 and run_["units_ok"] == 0


def _reader(monkeypatch, workspace, seen):
    from radar import detection

    def fake_detecter(args):
        seen.append({"at": time.monotonic(), "en_cours": storage.collecte_en_cours(workspace / "data")})
        try:
            with run_lock(workspace / "data"):
                seen[-1]["collecte_possible"] = True
        except storage.AlreadyRunning:
            seen[-1]["collecte_possible"] = False
        return 0

    monkeypatch.setattr(detection, "cmd_detecter", fake_detecter)


def test_r4_4_the_plan_commands_wait_for_the_running_collection(workspace, monkeypatch, capsys, fast_locks):
    seen, done = [], []
    _reader(monkeypatch, workspace, seen)
    started = threading.Event()
    t = _hold(workspace / "data", 0.3, started, done)
    started.wait(2)
    assert cli.main(["detecter"]) == 0
    t.join()
    assert seen[0]["at"] >= done[0] and not seen[0]["en_cours"]
    assert seen[0]["collecte_possible"] is False          # pendant la lecture, aucune collecte ne commence
    assert "attend" in capsys.readouterr().err


def test_r4_4_after_the_maximum_wait_the_command_runs_with_a_warning(workspace, monkeypatch, capsys, fast_locks):
    seen = []
    _reader(monkeypatch, workspace, seen)
    monkeypatch.setattr(storage, "LECTURE_ATTENTE_S", 0.2)
    with run_lock(workspace / "data"):
        assert cli.main(["detecter"]) == 0
    assert seen and seen[0]["en_cours"]
    err = capsys.readouterr().err
    assert "la collecte tourne encore" in err and "peuvent manquer" in err


def test_r4_4_the_catch_up_chained_after_the_daily_collection_goes_before_detection(workspace, monkeypatch,
                                                                                   fast_locks):
    seen, done_daily, done_catch_up = [], [], []
    _reader(monkeypatch, workspace, seen)
    started = threading.Event()
    daily = _hold(workspace / "data", 0.3, started, done_daily)
    started.wait(2)
    catch_up = _hold(workspace / "data", 0.3, None, done_catch_up, attente=5)   # rattrapage, même ligne du cron
    time.sleep(0.05)
    assert cli.main(["detecter"]) == 0
    daily.join()
    catch_up.join()
    assert seen[0]["at"] >= done_catch_up[0] >= done_daily[0]


@pytest.mark.parametrize("argv,reads", [(["semaine", "--dry-run"], True), (["rules"], True),
                                        (["ledger", "--anchor"], True), (["ledger"], False), (["health"], False)])
def test_r4_4_which_commands_wait(argv, reads):
    args = cli.build_parser().parse_args(argv)
    assert cli.lit_le_releve(args) is reads


# ---------------------------------------------------------------- R2-7 : faute de réglage propre à une source

def test_r2_7_a_typo_in_one_source_settings_does_not_stop_the_others(workspace, monkeypatch, capsys):
    (workspace / "config").mkdir()
    (workspace / "config" / "medias.toml").write_text("[[flux]]\nid = \n", encoding="utf-8")
    fake = FakeClient({"trending/rss": (200, "<rss><channel></channel></rss>")})
    monkeypatch.setattr(cli, "HttpClient", lambda **kw: fake)
    assert cli.main(["collect", "--only", "rss_medias,gtrends_daily", "--zones", "FR"]) == 1
    runs = {r["source"]: r for r in RunLog(workspace / "data").entries()}
    assert set(runs) == {"rss_medias", "gtrends_daily"}
    assert "medias.toml" in runs["rss_medias"]["errors"][0] and runs["rss_medias"]["units_ok"] == 0
    assert "rss_medias" in capsys.readouterr().err


def test_r2_7_a_typo_in_the_terms_stops_only_the_sources_that_use_them(workspace, monkeypatch, capsys):
    (workspace / "config").mkdir()
    (workspace / "config" / "terms.toml").write_text('[[term]]\nfr = ["sans id"]\n', encoding="utf-8")
    fake = FakeClient({"api/v2": (200, json.dumps({"feed": {"results": []}})),
                       "suggestqueries": (200, json.dumps(["x", ["x"]]))})
    monkeypatch.setattr(cli, "HttpClient", lambda **kw: fake)
    assert cli.main(["collect", "--only", "apple_charts", "--zones", "MA"]) == 0     # termes non lus
    assert cli.main(["collect", "--only", "apple_charts,autocomplete", "--zones", "MA"]) == 1
    runs = [r for r in RunLog(workspace / "data").entries() if r["source"] == "autocomplete"]
    assert runs and "terms.toml" in runs[0]["errors"][0]
    assert not any("suggestqueries" in c for c in fake.calls)


# ---------------------------------------------------------------- R2-1, R2-6, R2-14 : rattrapage

from radar import rattrapage  # noqa: E402

GOOGLE = "suggestqueries.google.com"
HOSTS = {"veille_verrous": {"www.paddle.com"}, "autocomplete_villes": {GOOGLE}, "autocomplete_produits": {GOOGLE},
         "autocomplete": {GOOGLE}, "apple_charts": {"rss.marketingtools.apple.com"}}


def test_r2_1_a_weekly_source_below_90_percent_is_taken_again_once_a_week_only():
    entries = []
    lundi = date(2026, 11, 30)
    for k in range(14):
        today = lundi + timedelta(days=k)
        if today.weekday() == 0:   # cron du lundi
            entries.append(run(f"{today}T04:23:00Z", "veille_verrous", 6, 7))
        if rattrapage.due_sources(entries, today, {"veille_verrous": "weekly"}, hosts=HOSTS):
            entries.append(run(f"{today}T05:40:00Z", "veille_verrous", 6, 7, rattrapage=True))
    days = [e["ts"][:10] for e in entries]
    assert days == ["2026-11-30", "2026-12-01", "2026-12-07", "2026-12-08"]   # 28 requêtes au lieu de 98


def test_r2_1_a_host_that_refused_is_never_taken_again():
    cad = {"autocomplete_villes": "weekly", "autocomplete": "daily"}
    # 403 de Google à 05:17 sur la collecte du jour : le rattrapage de 05:40 ne relance pas le relevé ville par ville.
    entries = [run("2026-11-30T04:23:00Z", "autocomplete_villes", 0, 260, refus={GOOGLE: "refus 403"})]
    assert rattrapage.due_sources(entries, date(2026, 12, 1), cad, hosts=HOSTS) == []
    entries = [run("2026-11-23T04:23:00Z", "autocomplete_villes", 260, 260),
               run("2026-12-02T05:17:00Z", "autocomplete", 0, 324, http={GOOGLE: {"403": 1}})]   # ancienne ligne
    due, held = rattrapage.plan(entries, date(2026, 12, 2), cad, hosts=HOSTS)
    assert due == [] and "a refusé" in held["autocomplete_villes"]
    # Le lundi suivant, la semaine repart : le relevé prévu du lundi tourne, le rattrapage aussi au besoin.
    assert rattrapage.due_sources(entries, date(2026, 12, 8), cad, hosts=HOSTS) == ["autocomplete_villes"]
    # Un refus vu par une fiche en direct compte aussi.
    assert rattrapage.due_sources(entries[:1], date(2026, 12, 2), cad, hosts=HOSTS,
                                  refus={GOOGLE: "2026-12-01"}) == []


def test_r2_6_a_daily_source_cancelled_today_is_taken_again():
    cad = {"apple_charts": "daily", "autocomplete": "daily"}
    cancelled = {"ts": "2026-12-03T05:17:00Z", "source": "apple_charts", "units_total": 0, "units_ok": 0,
                 "annulee": True, "errors": ["collecte annulée : une autre collecte tournait encore"]}
    assert rattrapage.due_sources([cancelled], date(2026, 12, 3), cad, hosts=HOSTS) == ["apple_charts"]
    assert rattrapage.due_sources([cancelled], date(2026, 12, 4), cad, hosts=HOSTS) == []   # le cron du jour s'en charge
    done = [cancelled, run("2026-12-03T05:50:00Z", "apple_charts", 28, 28)]
    assert rattrapage.due_sources(done, date(2026, 12, 3), cad, hosts=HOSTS) == []


def test_r2_14_rattrapage_dry_run_sends_nothing(workspace, monkeypatch, capsys):
    RunLog(workspace / "data").append(run("2026-01-05T04:23:00Z", "autocomplete_villes", 252, 252))
    seen = []
    monkeypatch.setattr(cli, "cmd_collect", lambda args: seen.append(args) or 0)
    assert cli.main(["rattrapage", "--dry-run"]) == 0
    out = capsys.readouterr().out
    assert seen == [] and "autocomplete_villes" in out and "Rien n'est interrogé" in out
    assert cli.main(["rattrapage"]) == 0
    assert seen and seen[0].rattrapage and not seen[0].dry_run and seen[0].attendre == 30
    assert "autocomplete_villes" in seen[0].only.split(",")


def test_r2_1_rattrapage_reads_the_refusal_of_a_live_product_sheet(workspace, monkeypatch, capsys):
    from radar.storage import save_json

    today = datetime.now(UTC).date()
    RunLog(workspace / "data").append(run("2026-01-05T04:23:00Z", "autocomplete_villes", 252, 252))
    save_json(workspace / "data" / "fiche_etat.json", {"jour": today.isoformat(), "fiches": 2,
                                                       "refus": f"{GOOGLE} : refus 403"})
    seen = []
    monkeypatch.setattr(cli, "cmd_collect", lambda args: seen.append(args) or 0)
    assert cli.main(["rattrapage"]) == 0
    assert all(s not in (seen[0].only.split(",") if seen else []) for s in
               ("autocomplete_villes", "autocomplete_produits", "autocomplete_assortiment"))
    assert "a refusé" in capsys.readouterr().out


def test_r2_1_a_refusal_only_written_in_the_errors_still_counts():
    """Ligne de journal sans site noté : le texte de l'erreur suffit, avec les sites connus du collecteur."""
    cad = {"autocomplete_villes": "weekly", "autocomplete": "daily"}
    entries = [run("2026-12-07T04:23:00Z", "autocomplete_villes", 0, 260,
                   errors=["google MA « riad fès »: hôte coupé pour cette exécution : refus 403"])]
    assert rattrapage.due_sources(entries, date(2026, 12, 8), cad) == []
    entries = [run("2026-12-07T04:23:00Z", "autocomplete_villes", 0, 260,
                   errors=["google MA « riad fès »: hôte coupé : 4 adresses de suite sans réponse"])]
    assert rattrapage.due_sources(entries, date(2026, 12, 8), cad) == ["autocomplete_villes"]   # panne : une reprise


def test_r2_1_an_anti_robot_page_is_a_refusal_written_to_the_run_log():
    """Page « Just a moment… » : la source n'insiste pas sur ce site, et le refus est noté pour le rattrapage."""
    from radar.collectors.base import Context
    from radar.collectors.verrous import VeilleVerrous

    control = b"<html><title>Just a moment...</title><body>Checking your browser before accessing.</body></html>"
    pages = [{"id": f"p{i}", "url": f"https://www.example.org/page{i}", "sentinelles": {}} for i in (1, 2)]
    client, _, calls = routed_client(lambda url: FakeResp(body=control, url=url), robots=False)
    ctx = Context(client=client, zones=None, watchlist=None, terms=[], source_config={"config": {"page": pages}},
                  now=datetime(2026, 12, 7, 4, 23, tzinfo=UTC))
    res = VeilleVerrous().collect(ctx)
    assert res.units_ok == 0 and "anti-robot" in res.errors[0]
    assert calls == ["https://www.example.org/page1"]          # la seconde page du même site n'est pas demandée
    assert "anti-robot" in client.refused["www.example.org"]


def test_r2_9_subjects_cut_by_the_city_cap_reach_health(workspace, monkeypatch, capsys):
    """Plafond ville par ville : les sujets coupés se voient dans « health », comme pour l'autocomplétion."""
    from radar.collectors.villes import AutocompleteVilles

    def fake_collect(self, ctx):
        from radar.collectors.base import Result

        res = Result()
        res.unit(True)
        res.noter_non_envoyees(22, ["padel", "matcha"])
        return res

    monkeypatch.setattr(AutocompleteVilles, "collect", fake_collect)
    assert cli.main(["collect", "--only", "autocomplete_villes"]) == 0
    line = [e for e in RunLog(workspace / "data").entries() if e["source"] == "autocomplete_villes"][-1]
    assert line["non_envoyees"]["nombre"] == 22 and not line["errors"]
    rows = health.report(list(RunLog(workspace / "data").entries()), datetime.now(UTC),
                         cadences={"autocomplete_villes": "weekly"})
    assert any("22 requêtes non envoyées" in a for a in health.alertes(rows, datetime.now(UTC).date()))


# ---------------------------------------------------------------- R2-12 : repérages suivis et plafond


def test_r2_12_followed_spottings_pass_before_the_seeds_under_the_cap(workspace):
    from radar import saisie, settings
    from radar.collectors.autocomplete import plan
    from radar.watchlist import load_terms

    items = [saisie.spotted(f"tendance tiktok {i}", "tiktok", "MA",
                            termes={"en": f"tiktok trend {i}", "ary": f"trend {i} f lmghrib"}) for i in range(10, 30)]
    saisie.follow(items, date(2026, 12, 4), workspace)
    (workspace / "config").mkdir(exist_ok=True)
    (workspace / "config" / "terms.toml").write_text('[[term]]\nid = "kunafa-maison"\nfr = ["kunafa"]\n',
                                                     encoding="utf-8")
    ids = [t["id"] for t in load_terms()]
    first_seed = next(i for i, t in enumerate(ids) if t != "kunafa-maison" and not t.startswith("reperage-"))
    assert ids[0] == "kunafa-maison"                                       # vos termes d'abord
    assert all(t.startswith("reperage-") for t in ids[1:first_seed]) and first_seed == 21   # puis les 20 suivis
    cfg = settings.load("sources")["source"]["autocomplete"]
    _, over = plan(load_terms(), cfg["pairs"], int(cfg["max_queries"]))
    assert over and not any(o["term"].startswith("reperage-") for o in over)   # le plafond coupe des graines


# ---------------------------------------------------------------- R2-13 : repère de liste disparu


def test_r2_13_a_missing_list_marker_gives_only_the_form_alert(tmp_path):
    """La page renomme le titre de sa liste : toute la page est lue, « Morocco » des versements apparaît.
    Pas de fausse fermeture ni de contradiction : seulement l'alerte « forme »."""
    from radar import verrous
    from radar.collectors.verrous import analyse
    from radar.storage import RawStore

    page = {"id": "paddle", "label": "Paddle", "url": "https://www.paddle.com/help/x", "liste": "exclusion",
            "regles": ["payments:paddle"], "debut": "Unsupported Countries", "fin": "This list is subject to change",
            "sentinelles": {"MA": ["Morocco"]}}
    filler = " Paddle lets you sell software worldwide. " * 10
    v1 = (f"<html><body><p>{filler}</p><h2>Unsupported Countries</h2><ul><li>Cuba</li><li>Iran</li></ul>"
          "<p>This list is subject to change.</p><p>Payouts are available to sellers in Morocco.</p></body></html>")
    v2 = v1.replace("Unsupported Countries", "Restricted countries")
    rules_data = {"payments": [{"id": "paddle", "status": {"MA": "non_verifie"}}]}

    def rec(html, ts):
        out = analyse(html, page)
        return {"ts": ts, "source": "veille_verrous", "zone": "ALL", "kind": "veille_page", "key": "page:paddle",
                "value": out["fingerprint"], "meta": {
                    "url": page["url"], "label": "Paddle", "liste": "exclusion", "regles": page["regles"],
                    "presences": out["presences"], "repere_manquant": out["missing_marker"]}}

    a, b, c = rec(v1, "2026-11-30T04:23:00Z"), rec(v2, "2026-12-07T04:23:00Z"), rec(v1, "2026-12-14T04:23:00Z")
    assert b["meta"]["presences"] == {"MA": ["Morocco"]} and b["meta"]["repere_manquant"]
    assert verrous.changes(a, b, rules_data) == []
    assert verrous.changes(b, c, rules_data) == []         # le repère revient : pas de fausse « ouverture »
    store = RawStore(tmp_path)
    store.append("veille_verrous", [a], date(2026, 11, 30))
    store.append("veille_verrous", [b], date(2026, 12, 7))
    st = verrous.state(store, date(2026, 12, 7), {"page": [page]}, rules_data)
    assert [x["type"] for x in st["alertes"]] == ["forme"]
