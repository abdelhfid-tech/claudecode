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
