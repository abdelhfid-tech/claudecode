"""« radar sources » : sources prévues et angles morts ; identifiant propre à un seul site."""

import io

from radar import cli, settings
from radar.cli import select_sources
from radar.net import HttpClient


def test_sources_lists_planned_sources_and_blind_spots(workspace, capsys):
    assert cli.main(["sources"]) == 0
    out = capsys.readouterr().out
    assert "veille_verrous" in out and "rss_medias" in out
    assert "Prévues, à essayer ou abandonnées" in out and "jumia_categories" in out and "à essayer depuis le serveur" in out
    assert "Ce que le radar ne voit pas" in out and "TikTok" in out and "Creative Center" in out and "radar saisie" in out


def test_sources_reads_planned_entries_from_the_workspace(workspace, capsys):
    (workspace / "config").mkdir()
    (workspace / "config" / "sources.toml").write_text(
        '[prevue.essai_local]\netat = "abandonnée"\nraison = "essai sur le serveur : 403"\n', encoding="utf-8")
    cli.main(["sources"])
    assert "essai_local" in capsys.readouterr().out


def test_new_sources_stay_off_with_the_shipped_settings(workspace):
    cfg = settings.load("sources")["source"]
    names = {c.name for c in select_sources(cfg, None, "daily")} | {c.name for c in select_sources(cfg, None, "weekly")}
    assert "veille_verrous" not in names and "rss_medias" not in names
    assert {c.name for c in select_sources(cfg, ["veille_verrous"], None)} == {"veille_verrous"}   # --only l'accepte
    jumia = settings.load("sources")["prevue"]["jumia_categories"]
    assert jumia["enabled"] is False and "sans contournement" in jumia["raison"]


class Resp:
    def __init__(self, body=b"ok"):
        self.status, self.headers, self._b = 200, {}, io.BytesIO(body)

    def read(self, n=-1):
        return self._b.read(n)

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def test_a_host_can_get_its_own_identifier_without_changing_the_others(monkeypatch):
    """Contact pour un seul site : [host."…"] user_agent remplace l'identifiant pour cet hôte seulement."""
    monkeypatch.delenv("RADAR_CONTACT", raising=False)
    sent = {}

    def opener(req, timeout):
        sent.setdefault(req.host, []).append(req.get_header("User-agent"))
        return Resp(b"" if req.full_url.endswith("robots.txt") else b"ok")

    policies = {"shop.example.ma": {"user_agent": "radar-decalage/0.1.0 (+contact du site)", "min_interval": 0},
                "other.example.com": {"min_interval": 0}}
    client = HttpClient(host_policies=policies, opener=opener, sleep=lambda s: None)
    assert client.request("https://shop.example.ma/maison/").ok
    assert client.request("https://other.example.com/page").ok
    assert set(sent["shop.example.ma"]) == {"radar-decalage/0.1.0 (+contact du site)"}   # robots.txt compris
    assert sent["other.example.com"] and all("contact" not in ua for ua in sent["other.example.com"])
    assert all(ua.startswith("radar-decalage/") for ua in sent["other.example.com"])
