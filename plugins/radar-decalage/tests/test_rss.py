"""Presse métier : analyseur RSS et Atom, collecteur rss_medias, candidats « article_metier »."""

import re
import tomllib
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import pytest

from conftest import FakeClient
from radar import medias
from radar.collectors import BY_NAME
from radar.collectors import rss
from radar.collectors.base import Context
from radar.settings import Zones
from radar.storage import RawStore
from radar.watchlist import Watchlist

FIX = Path(__file__).parent / "fixtures" / "rss"
RSS2 = (FIX / "rss2.xml").read_bytes()
ATOM = (FIX / "atom.xml").read_bytes()
RSS1 = b"""<?xml version="1.0"?>
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/"
         xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel rdf:about="https://old.example.org/"><title>Old</title></channel>
  <item rdf:about="https://old.example.org/a1"><title>Pop-up stores return</title>
    <link>https://old.example.org/a1</link><dc:date>2026-12-01T09:00:00+01:00</dc:date><dc:subject>Retail</dc:subject></item>
</rdf:RDF>"""
NOW = datetime(2026, 12, 4, 6, 0, tzinfo=timezone.utc)
FEED = {"id": "exemple", "label": "Exemple Retail", "url": "https://news.example.com/feed/", "zone": "US",
        "theme": "commerce", "cadence": "daily"}


def ctx(client, cfg, state, now=NOW, tmp_path=None, zone_filter=None):
    return Context(client=client, zones=Zones({"zone": []}), watchlist=Watchlist(tmp_path / "w.json"), terms=[],
                   source_config={"config": cfg}, now=now, state=state, zone_filter=zone_filter)


# ---------------------------------------------------------------- analyseur

def test_parse_rss2_keeps_title_clean_link_date_and_categories():
    items = rss.parse_feed(RSS2)
    assert [i["id"] for i in items] == ["https://news.example.com/?p=1001", "https://news.example.com/?p=1002",
                                        "https://news.example.com/media/streaming-deal/"]
    first = items[0]
    assert first["title"] == "Brands lean on TikTok Shop for holiday gifting"
    assert first["link"] == "https://news.example.com/marketing/tiktok-shop-holiday-gifting/"   # sans utm_
    assert first["published"] == "2026-12-04T05:00:00Z" and first["categories"] == ["Marketing", "Holiday"]
    assert items[1]["title"].endswith("pick-up in store – and what it costs")
    assert items[1]["link"] == "https://news.example.com/operations/pickup-in-store/?id=7"      # autres paramètres gardés
    assert items[2]["published"] is None                                                         # date illisible


def test_parse_atom_handles_html_and_xhtml_titles_and_alternate_links():
    items = rss.parse_feed(ATOM)
    assert items[0]["title"] == "Skincare & beauty subscription box goes local"
    assert items[0]["link"] == "https://shop.example.com/posts/skincare-subscription"            # rel="alternate"
    assert items[0]["published"] == "2026-12-03T17:30:00Z" and items[0]["categories"] == ["Beauty"]
    assert items[1]["title"] == "Gift cards for small shops"
    assert items[1]["link"] == "https://shop.example.com/posts/gift-cards"                      # sans rel
    assert items[1]["published"] == "2026-12-02T08:00:00Z"                                       # repli sur updated


def test_parse_rss1_rdf():
    [item] = rss.parse_feed(RSS1)
    assert item["id"] == "https://old.example.org/a1" and item["title"] == "Pop-up stores return"
    assert item["published"] == "2026-12-01T08:00:00Z" and item["categories"] == ["Retail"]


@pytest.mark.parametrize("body", [b"<html><body>not a feed</body></html>", b"{\"json\": true}", b""])
def test_unreadable_or_unknown_feeds_raise_a_french_error(body):
    with pytest.raises(rss.FeedError):
        rss.parse_feed(body)


def test_parse_date_formats():
    assert rss.parse_date("Thu, 03 Dec 2026 17:55:46 +0000") == "2026-12-03T17:55:46Z"
    assert rss.parse_date("2026-12-03T09:30:00-08:00") == "2026-12-03T17:30:00Z"
    assert rss.parse_date("2026-12-03") == "2026-12-03T00:00:00Z"
    assert rss.parse_date("hier") is None and rss.parse_date(None) is None


# ---------------------------------------------------------------- collecteur

def test_collector_records_only_new_articles(tmp_path):
    state = {}
    client = FakeClient({"news.example.com": (200, RSS2)})
    first = rss.RssMedias().collect(ctx(client, {"flux": [FEED]}, state, tmp_path=tmp_path))
    assert first.units_total == first.units_ok == 1 and len(first.records) == 3
    r0 = first.records[0]
    assert r0["source"] == "rss_medias" and r0["kind"] == "article" and r0["zone"] == "US"
    assert r0["value"] == "Brands lean on TikTok Shop for holiday gifting"
    assert set(r0["meta"]) == {"flux", "media", "theme", "lien", "publie", "rubriques"}   # ni résumé ni texte
    # Le lendemain, le même flux plus un article : un seul relevé.
    newer = RSS2.replace(b"<item>", b"<item><title>New pop-up concept stores</title><guid>n-1</guid></item><item>", 1)
    client = FakeClient({"news.example.com": (200, newer)})
    second = rss.RssMedias().collect(ctx(client, {"flux": [FEED]}, state, now=NOW + timedelta(days=1), tmp_path=tmp_path))
    assert [r["value"] for r in second.records] == ["New pop-up concept stores"]
    assert len(state["rss_medias"]["exemple"]["seen"]) == 4


def test_daily_feeds_are_skipped_between_two_runs_and_hourly_feeds_are_not(tmp_path):
    state = {"rss_medias": {"exemple": {"last": "2026-12-04T01:00:00Z", "seen": []}}}
    client = FakeClient({"news.example.com": (200, RSS2)})
    res = rss.RssMedias().collect(ctx(client, {"flux": [FEED]}, state, tmp_path=tmp_path))
    assert res.units_total == 0 and client.calls == []           # relevé il y a 5 heures : rien à faire
    res = rss.RssMedias().collect(ctx(client, {"flux": [{**FEED, "cadence": "hourly"}]}, state, tmp_path=tmp_path))
    assert res.units_ok == 1 and len(client.calls) == 1
    assert rss.is_due(FEED, "2026-12-03T09:00:00Z", NOW)        # 21 heures plus tôt
    assert rss.is_due(FEED, None, NOW) and rss.is_due(FEED, "illisible", NOW)


def test_collector_failures_count_as_failed_units_and_keep_the_state(tmp_path):
    state = {}
    cfg = {"flux": [FEED, {**FEED, "id": "casse", "url": "https://broken.example.com/feed"},
                    {**FEED, "id": "vide", "url": "https://empty.example.com/feed"},
                    {**FEED, "id": "refus", "url": "https://denied.example.com/feed"},
                    {**FEED, "id": "coupe", "url": "https://off.example.com/feed", "enabled": False},
                    {**FEED, "id": "maroc", "url": "https://ma.example.com/feed", "zone": "MA"}]}
    client = FakeClient({"news.example.com": (200, RSS2), "broken.example.com": (200, "<rss><channel><item>"),
                         "empty.example.com": (200, "<rss version='2.0'><channel></channel></rss>"),
                         "denied.example.com": (403, ""), "ma.example.com": (200, RSS2)})
    res = rss.RssMedias().collect(ctx(client, cfg, state, tmp_path=tmp_path, zone_filter={"US"}))
    assert res.units_total == 4 and res.units_ok == 1
    assert any("XML illisible" in e for e in res.errors) and any("sans article" in e for e in res.errors)
    assert not any("off.example.com" in c or "ma.example.com" in c for c in client.calls)
    assert set(state["rss_medias"]) == {"exemple", "casse", "vide", "refus"}
    assert "last" not in state["rss_medias"]["refus"]           # un échec n'avance pas l'horloge du flux


def test_collector_is_registered_and_off_by_default():
    assert BY_NAME["rss_medias"].cadence == "hourly"
    root = Path(__file__).parent.parent / "config"
    shipped = tomllib.loads((root / "sources.toml").read_text(encoding="utf-8"))
    assert shipped["source"]["rss_medias"]["enabled"] is False
    assert shipped["host"]["www.modernretail.co"]["min_interval"] >= 5
    feeds = tomllib.loads((root / "medias.toml").read_text(encoding="utf-8"))["flux"]
    assert [f["id"] for f in feeds] == ["modern_retail"]           # seuls les flux vérifiés
    assert all(f["cadence"] in ("hourly", "daily") and f["url"].startswith("https://") for f in feeds)


# ---------------------------------------------------------------- lecture

def store_with_articles(tmp_path, day=date(2026, 12, 4)):
    state = {}
    store = RawStore(tmp_path / "data")
    res = rss.RssMedias().collect(ctx(FakeClient({"news.example.com": (200, RSS2)}), {"flux": [FEED]}, state,
                                      tmp_path=tmp_path))
    store.append("rss_medias", res.records, day)
    gulf = {**FEED, "id": "golfe", "zone": "AE", "url": "https://gulf.example.com/feed"}
    res = rss.RssMedias().collect(ctx(FakeClient({"gulf.example.com": (200, ATOM)}), {"flux": [gulf]}, state,
                                      tmp_path=tmp_path))
    store.append("rss_medias", res.records, day)
    return store


def test_article_candidates_follow_the_reactive_format_and_filters(tmp_path):
    store = store_with_articles(tmp_path)
    cfg = {"candidats": {"jours": 7, "zones": ["US", "AE"], "max": 5, "mots": ["tiktok shop", "retail", "beauty", "gift"]}}
    exclude = [re.compile("earnings", re.I), re.compile("pick-up", re.I)]
    cands = medias.article_candidates(store, date(2026, 12, 4), cfg, patterns=exclude)
    titles = [c["title"] for c in cands]
    assert titles == ["Brands lean on TikTok Shop for holiday gifting", "Skincare & beauty subscription box goes local",
                      "Gift cards for small shops"]
    c = cands[0]
    assert c["kind"] == "article_metier" and c["id"].startswith("article:exemple:")
    assert set(c) == {"id", "kind", "title", "signal", "presence", "context", "score"}
    assert c["presence"] == {"FR": "non mesurée", "MA": "non mesurée"}
    assert c["context"][0] == "https://news.example.com/marketing/tiktok-shop-holiday-gifting/"
    assert c["score"] == 3.5 and cands[2]["score"] == pytest.approx(2.9)   # publié deux jours plus tôt
    # Zone hors liste et fenêtre dépassée : rien.
    assert medias.article_candidates(store, date(2026, 12, 4), {"candidats": {"zones": ["FR"]}}, patterns=[]) == []
    assert medias.article_candidates(store, date(2026, 12, 20), cfg, patterns=[]) == []


def test_article_candidates_use_the_reactive_exclusions_by_default(workspace, tmp_path):
    store = store_with_articles(tmp_path)
    cands = medias.article_candidates(store, date(2026, 12, 4), {"candidats": {"max": 10, "mots": []}})
    assert "Quarterly earnings: a sports league signs a new streaming deal" in [c["title"] for c in cands]
    cands = medias.article_candidates(store, date(2026, 12, 4), {"candidats": {"max": 10, "mots": []}},
                                      patterns=[re.compile("sports", re.I)])
    assert all("sports" not in c["title"] for c in cands)


def test_first_mentions_and_plan(workspace, tmp_path):
    store = store_with_articles(tmp_path)
    terms = [{"id": "tiktok-shop", "en": ["tiktok shop"], "fr": ["tiktok shop"]},
             {"id": "cartes", "en": ["gift cards"]}, {"id": "absent", "fr": ["matcha"]}]
    first = medias.first_mentions(store, terms)
    assert first == {"tiktok-shop": {"US": "2026-12-04"}, "cartes": {"AE": "2026-12-02"}}
    assert medias.first_mentions(store, terms, today=date(2026, 12, 3)) == {}
    plan = medias.pour_le_plan(store, date(2026, 12, 4))
    titles = [a["titre"] for a in plan["articles"]]
    assert plan["flux_suivis"] == 1 and len(titles) == 5
    # Le plus récent d'abord ; un article sans date prend l'heure du relevé.
    assert titles[:2] == ["Quarterly earnings: a sports league signs a new streaming deal",
                          "Brands lean on TikTok Shop for holiday gifting"]
    assert set(plan["articles"][0]) == {"titre", "media", "zone", "lien", "publie"}


def test_cli_collect_keeps_the_seen_articles_between_runs(workspace, monkeypatch, capsys):
    from radar import cli
    (workspace / "config").mkdir()
    (workspace / "config" / "medias.toml").write_text(
        '[[flux]]\nid = "essai"\nlabel = "Essai"\n'
        'url = "https://news.example.com/feed/"\nzone = "US"\ncadence = "hourly"\n', encoding="utf-8")
    fake = FakeClient({"news.example.com": (200, RSS2)})
    monkeypatch.setattr(cli, "HttpClient", lambda **kw: fake)
    assert cli.main(["collect", "--only", "rss_medias"]) == 0
    assert "[rss_medias] unités réussies 1/1, 3 enregistrements" in capsys.readouterr().out
    assert cli.main(["collect", "--only", "rss_medias"]) == 0
    assert "[rss_medias] unités réussies 1/1, 0 enregistrements" in capsys.readouterr().out
    assert not any("modernretail" in c for c in fake.calls)
