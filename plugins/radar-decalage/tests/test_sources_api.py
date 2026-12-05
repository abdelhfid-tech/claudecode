"""Sources par API officielle avec clé : YouTube, Google Trends (DataForSEO), Instagram, Pinterest, Meta, Jumia.

Aucun appel réseau : un faux client enregistre les adresses et les en-têtes envoyés.
"""

import base64
import io
import json
import tomllib
from datetime import date, timedelta
from pathlib import Path

from radar import settings, ventes
from radar.cli import select_sources
from radar.collectors import dataforseo, instagram, jumia, meta_ads, pinterest, youtube
from radar.collectors.base import Context
from radar.net import HttpClient, Response
from radar.settings import Zones
from radar.storage import RawStore
from radar.watchlist import Watchlist

ROOT = Path(__file__).resolve().parents[1]
TERMS = [{"id": "zellige", "fr": ["zellige"], "en": ["zellige tile"]}, {"id": "bougie", "en": ["candle"]}]


class Client:
    """Faux client : `routes` associe un fragment d'URL à (statut, corps) ou à une fonction (url, data)."""

    def __init__(self, routes):
        self.routes, self.calls, self.headers, self.bodies = routes, [], [], []
        self.stats, self.blocked = {}, {}

    def request(self, url, data=None, headers=None, method=None):
        self.calls.append(url)
        self.headers.append(dict(headers or {}))
        self.bodies.append(data)
        for fragment, answer in self.routes.items():
            if fragment in url:
                status, body = answer(url, data) if callable(answer) else answer
                body = json.dumps(body).encode() if not isinstance(body, (str, bytes)) else body
                body = body.encode() if isinstance(body, str) else body
                return Response(url, status, body, {}, 0.0, 1, None if status == 200 else f"HTTP {status}")
        return Response(url, 404, b"", {}, 0.0, 1, "HTTP 404")


def ctx(client, now, cfg=None, terms=None, state=None, tmp_path=None):
    return Context(client=client, zones=Zones({"zone": []}), watchlist=Watchlist(tmp_path / "w.json"),
                   terms=terms or [], source_config=cfg or {}, now=now, state=state if state is not None else {})


def texte(records):
    return json.dumps(records, ensure_ascii=False)


# ------------------------------------------------------------------ robots.txt et API officielles

class Resp:
    def __init__(self, body=b"{}"):
        self.status, self.headers, self._b = 200, {}, io.BytesIO(body)

    def read(self, n=-1):
        return self._b.read(n)

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def test_an_official_api_host_is_not_checked_against_robots_txt_but_others_still_are():
    seen = []

    def opener(req, timeout):
        seen.append(req.full_url)
        return Resp(b"User-agent: *\nDisallow: /\n" if req.full_url.endswith("robots.txt") else b"{}")

    client = HttpClient(host_policies={"api.example.com": {"api": True, "min_interval": 0},
                                       "site.example.com": {"min_interval": 0}},
                        opener=opener, sleep=lambda s: None, persist_robots=False)
    assert client.request("https://api.example.com/v1/data").ok
    assert not client.request("https://site.example.com/page").ok          # robots.txt interdit tout
    assert "https://api.example.com/robots.txt" not in seen and "https://site.example.com/robots.txt" in seen


def test_shipped_settings_keep_the_new_sources_off_and_flag_only_their_hosts_as_api():
    raw = settings.load("sources")
    names = {"youtube_tendances", "gtrends_dataforseo", "instagram_hashtags", "pinterest_tendances",
             "meta_publicites", "jumia_ventes"}
    chosen = {c.name for cad in ("daily", "weekly", "hourly") for c in select_sources(raw["source"], None, cad)}
    assert not names & chosen
    assert all(raw["source"][n]["enabled"] is False and raw["source"][n]["publishable"] is False for n in names)
    api = {h for h, p in raw["host"].items() if p.get("api")}
    assert api == {"youtube.googleapis.com", "api.dataforseo.com", "graph.facebook.com", "api.pinterest.com",
                   "vendor-api.jumia.com"}


def test_the_shipped_settings_hold_no_key_and_no_account_id():
    text = (ROOT / "config" / "sources.toml").read_text(encoding="utf-8")
    cfg = tomllib.loads(text)["source"]
    assert "ig_user_id" not in cfg["instagram_hashtags"]
    for bad in ("AIza", "Bearer ", "Basic ", "refresh_token =", "access_token", "client_secret ="):
        assert bad not in text, bad


# ------------------------------------------------------------------ YouTube

SEARCH = {"items": [{"id": {"videoId": "v1"}}, {"id": {"videoId": "v2"}}]}
VIDEOS = {"items": [
    {"id": "v1", "snippet": {"title": "Zellige chez moi #deco #zellige", "channelTitle": "Chaîne de quelqu'un",
                             "tags": ["Zellige", "salle de bain"]},
     "statistics": {"viewCount": "1200", "likeCount": "30"}},
    {"id": "v2", "snippet": {"title": "Pose de zellige #deco", "channelTitle": "Autre chaîne", "tags": ["salle de bain"]},
     "statistics": {"viewCount": "300"}},
]}


def test_youtube_searches_the_terms_then_reads_the_counters_without_channel_names(now, tmp_path, monkeypatch):
    monkeypatch.setenv("RADAR_YOUTUBE_KEY", "cle-de-test")
    client = Client({"/search?": (200, SEARCH), "/videos?": (200, VIDEOS)})
    res = youtube.YoutubeTendances().collect(ctx(client, now, {"regions": ["MA"], "mots": []}, TERMS, tmp_path=tmp_path))
    assert res.units_ok == 2 and not res.errors
    assert all(h.get("X-Goog-Api-Key") == "cle-de-test" for h in client.headers)
    assert all("youtube.googleapis.com" in c for c in client.calls)
    assert "regionCode=MA" in client.calls[0] and "publishedAfter=" in client.calls[0]
    rec = res.records[0]
    assert rec["key"] == "q:zellige" and rec["value"] == 1500 and rec["meta"]["videos"] == 2
    assert ["salle de bain", 2] in rec["meta"]["mots"] and ["deco", 2] in rec["meta"]["mots"]
    assert rec["meta"]["exemples"][0]["vues"] == 1200
    assert "chaîne" not in texte(res.records).lower() and "channel" not in texte(res.records)


def test_youtube_sends_no_key_header_when_the_proxy_adds_it_and_stops_on_a_refused_key(now, tmp_path, monkeypatch):
    monkeypatch.delenv("RADAR_YOUTUBE_KEY", raising=False)
    client = Client({"/search?": (403, {"error": {"errors": [{"reason": "keyInvalid"}]}})})
    res = youtube.YoutubeTendances().collect(ctx(client, now, {"regions": ["FR", "MA"], "mots": ["a", "b"]},
                                                 tmp_path=tmp_path))
    assert client.headers[0] == {} and len(client.calls) == 1        # le proxy ajoute la clé ; arrêt au refus
    assert "403" in res.errors[0] and "keyInvalid" in res.errors[0]


def test_youtube_keeps_the_daily_search_quota_and_notes_what_was_left_out(now, tmp_path):
    client = Client({"/search?": (200, {"items": []})})
    cfg = {"regions": ["FR", "MA"], "mots": [f"mot {i}" for i in range(60)], "max_recherches": 500}
    res = youtube.YoutubeTendances().collect(ctx(client, now, cfg, tmp_path=tmp_path))
    assert len(client.calls) == 90 and res.non_envoyees["nombre"] == 30      # 100 recherches par jour au plus


# ------------------------------------------------------------------ Google Trends (DataForSEO)

def graph(keywords, rows):
    return {"status_code": 20000, "tasks": [{"status_code": 20000, "result": [{"items": [
        {"type": "google_trends_graph", "keywords": keywords,
         "data": [{"date_from": f"2026-09-{i + 1:02d}", "values": v, "missing_data": False} for i, v in enumerate(rows)]}]}]}]}


QUERIES = {"status_code": 20000, "tasks": [{"status_code": 20000, "result": [{"items": [
    {"type": "google_trends_queries_list", "keywords": ["zellige"],
     "data": {"top": [{"query": "zellige salle de bain", "value": 100}],
              "rising": [{"query": "zellige vert", "value": 250}]}}]}]}]}


def test_dataforseo_compares_five_words_per_request_and_asks_related_queries_one_word_at_a_time(now, tmp_path, monkeypatch):
    monkeypatch.setenv("RADAR_DATAFORSEO_LOGIN", "login")
    monkeypatch.setenv("RADAR_DATAFORSEO_PASSWORD", "secret")
    mots = ["zellige", "bougie", "tajine", "pouf", "panier", "lanterne"]

    def answer(url, data):
        task = json.loads(data)[0]
        if task["item_types"] == ["google_trends_queries_list"]:
            return 200, QUERIES
        return 200, graph(task["keywords"], [[10 * (i + 1)] * len(task["keywords"]) for i in range(8)])

    client = Client({"google_trends/explore/live": answer})
    cfg = {"zones": ["MA"], "mots": mots, "max_requetes": 3, "associees_max": 2}
    res = dataforseo.GoogleTrendsDataForSeo().collect(ctx(client, now, cfg, tmp_path=tmp_path))
    tasks = [json.loads(b)[0] for b in client.bodies]
    assert [t["keywords"] for t in tasks] == [mots[:5], ["lanterne"], ["zellige"]]
    assert all(t["location_code"] == 2504 for t in tasks)
    assert res.non_envoyees == {"nombre": 1, "sujets": ["bougie"]}           # plafond : la dépense est bornée
    auth = client.headers[0]["Authorization"]
    assert base64.b64decode(auth.split()[1]).decode() == "login:secret"
    interet = {r["key"]: r for r in res.records if r["kind"] == "interet"}
    assert interet["q:zellige"]["value"] == 80 and interet["q:zellige"]["meta"]["pente_pct"] > 0
    montantes = [r for r in res.records if r["kind"] == "montante"]
    assert montantes[0]["key"] == "q:zellige vert" and montantes[0]["value"] == 250


def test_dataforseo_reads_followed_terms_and_reports_task_errors(now, tmp_path):
    assert dataforseo.mots_a_suivre({"mots": ["Zellige"]}, TERMS) == ["zellige", "candle"]
    client = Client({"explore/live": (200, {"status_code": 20000, "tasks": [{"status_code": 40501,
                                                                            "status_message": "Invalid Field"}]})})
    res = dataforseo.GoogleTrendsDataForSeo().collect(ctx(client, now, {"zones": ["FR"], "mots": ["a"]}, tmp_path=tmp_path))
    assert res.units_ok == 0 and "40501" in res.errors[0]


def test_dataforseo_slope_needs_eight_points():
    assert dataforseo.pente([1, 2, 3]) is None
    assert dataforseo.pente([10, 10, 10, 10, 20, 20, 20, 20]) == 100.0


# ------------------------------------------------------------------ Instagram

MEDIAS = {"data": [
    {"id": "1", "like_count": 100, "comments_count": 5, "caption": "Mon salon #zellige #decomaroc @quelquun",
     "timestamp": "2026-11-27T10:00:00+0000", "media_type": "IMAGE", "permalink": "https://instagram.com/p/x",
     "username": "quelquun"},
    {"id": "2", "comments_count": 1, "caption": "#Zellige #riad", "timestamp": "2026-10-01T10:00:00+0000",
     "media_type": "VIDEO"},
]}


def test_instagram_needs_the_business_account_id_and_sends_nothing_without_it(now, tmp_path, monkeypatch):
    monkeypatch.delenv("RADAR_IG_USER_ID", raising=False)
    client = Client({})
    res = instagram.InstagramHashtags().collect(ctx(client, now, {"hashtags": ["zellige"]}, tmp_path=tmp_path))
    assert not client.calls and "ig_user_id" in res.errors[0]


def test_instagram_keeps_counts_and_co_hashtags_only(now, tmp_path):
    client = Client({"ig_hashtag_search": (200, {"data": [{"id": "1784"}]}), "/top_media": (200, MEDIAS),
                     "/recent_media": (200, {"data": []})})
    state = {}
    cfg = {"hashtags": ["#Zellige"], "ig_user_id": "1789"}
    res = instagram.InstagramHashtags().collect(ctx(client, now, cfg, state=state, tmp_path=tmp_path))
    assert res.units_ok == 1 and "/v27.0/" in client.calls[0]
    rec = res.records[0]
    assert rec["key"] == "h:zellige" and rec["value"] == 106
    m = rec["meta"]
    assert m["publications"] == 2 and m["de_la_semaine"] == 1 and m["recentes_24h"] == 0
    assert m["co_hashtags"] == [["decomaroc", 1], ["riad", 1]]
    dump = texte(res.records)
    assert "quelquun" not in dump and "salon" not in dump and "instagram.com" not in dump
    client2 = Client({"/top_media": (200, MEDIAS), "/recent_media": (200, {"data": []})})
    instagram.InstagramHashtags().collect(ctx(client2, now, cfg, state=state, tmp_path=tmp_path))
    assert not any("ig_hashtag_search" in c for c in client2.calls)      # id déjà connu : pas de nouvelle recherche


def test_instagram_stays_under_meta_weekly_limit(now, tmp_path):
    client = Client({"ig_hashtag_search": (200, {"data": []})})
    cfg = {"hashtags": [f"tag{i}" for i in range(40)], "ig_user_id": "1", "max_hashtags": 99}
    res = instagram.InstagramHashtags().collect(ctx(client, now, cfg, tmp_path=tmp_path))
    assert len(client.calls) == 30 and res.non_envoyees["nombre"] == 10


# ------------------------------------------------------------------ Pinterest

TRENDS = {"trends": [{"keyword": "Zellige Bathroom", "pct_growth_wow": 30, "pct_growth_mom": 120, "pct_growth_yoy": 10001,
                      "time_series": {"2026-11-29": 80, "2026-11-22": 61}}]}


def test_pinterest_reads_growing_keywords_for_france(now, tmp_path, monkeypatch):
    for v in ("RADAR_PINTEREST_CLIENT_ID", "RADAR_PINTEREST_CLIENT_SECRET", "RADAR_PINTEREST_REFRESH_TOKEN"):
        monkeypatch.delenv(v, raising=False)
    monkeypatch.setenv("RADAR_PINTEREST_TOKEN", "jeton")
    client = Client({"/v5/trends/keywords/FR/top/growing": (200, TRENDS)})
    res = pinterest.PinterestTendances().collect(ctx(client, now, {"types": ["growing"], "interets": ["home_decor"]},
                                                     tmp_path=tmp_path))
    assert res.units_ok == 1 and "interests=home_decor" in client.calls[0]
    assert client.headers[0]["Authorization"] == "Bearer jeton"
    rec = res.records[0]
    assert rec["key"] == "q:zellige bathroom" and rec["value"] == 120
    assert rec["meta"]["annee_pct"] == 10001 and rec["meta"]["serie"] == [61, 80]       # dates dans l'ordre


def test_pinterest_renews_its_token_when_the_refresh_variables_exist(now, tmp_path, monkeypatch):
    monkeypatch.setenv("RADAR_PINTEREST_CLIENT_ID", "id")
    monkeypatch.setenv("RADAR_PINTEREST_CLIENT_SECRET", "sec")
    monkeypatch.setenv("RADAR_PINTEREST_REFRESH_TOKEN", "refresh")
    client = Client({"/v5/oauth/token": (200, {"access_token": "neuf"}), "/trends/": (200, TRENDS)})
    pinterest.PinterestTendances().collect(ctx(client, now, {"types": ["growing"], "interets": ["beauty"]},
                                               tmp_path=tmp_path))
    assert b"grant_type=refresh_token" in client.bodies[0]
    assert client.headers[1]["Authorization"] == "Bearer neuf"


# ------------------------------------------------------------------ Meta

def test_meta_counts_active_ads_in_france_without_keeping_who_runs_them(now, tmp_path):
    ads = {"data": [
        {"page_id": "p1", "ad_delivery_start_time": "2026-11-25", "eu_total_reach": 1000, "page_name": "Boutique X"},
        {"page_id": "p1", "ad_delivery_start_time": "2026-11-10", "eu_total_reach": 500},
        {"page_id": "p2", "ad_delivery_start_time": "2026-06-01"},
    ], "paging": {"next": "https://graph.facebook.com/next"}}
    client = Client({"/ads_archive?": (200, ads)})
    res = meta_ads.MetaPublicites().collect(ctx(client, now, {"pays": ["FR", "MA"], "mots": ["zellige"]},
                                                tmp_path=tmp_path))
    assert len(client.calls) == 1 and "ad_reached_countries=%5B%22FR%22%5D" in client.calls[0]   # le Maroc n'est pas couvert
    m = res.records[0]["meta"]
    assert m == {"publicites": 3, "au_moins": True, "annonceurs": 2, "nouvelles_7j": 1, "nouvelles_30j": 2,
                 "portee_ue": 1500}
    assert "Boutique" not in texte(res.records) and "p1" not in texte(res.records)


# ------------------------------------------------------------------ Jumia

ORDERS = {"orders": [{"id": "o1", "createdAt": "2026-11-26T10:00:00Z", "customer": {"firstName": "X"}},
                     {"id": "o2", "createdAt": "2026-11-26T15:00:00Z", "address": "rue Y"}], "isLastPage": True}
ITEMS = {"o1": {"items": [{"status": "DELIVERED", "product": {"sellerSku": "BG-01", "name": "Bougie ambre"},
                           "paidPrice": 120, "customerName": "X"}]},
         "o2": {"items": [{"status": "SHIPPED", "product": {"sellerSku": "BG-01", "name": "Bougie ambre"}, "paidPrice": 100},
                          {"status": "CANCELED", "product": {"sellerSku": "PL-02", "name": "Plateau"}, "paidPrice": 90}]}}


def jumia_client():
    return Client({"/token": (200, {"access_token": "acces", "expires_in": 43200}),
                   "/orders/items?orderId=": lambda url, data: (200, ITEMS[url.rsplit("=", 1)[1]]),
                   "/orders?": (200, ORDERS)})


def test_jumia_sends_nothing_without_credentials(now, tmp_path, monkeypatch):
    monkeypatch.delenv("RADAR_JUMIA_CLIENT_ID", raising=False)
    monkeypatch.delenv("RADAR_JUMIA_REFRESH_TOKEN", raising=False)
    client = Client({})
    res = jumia.JumiaVentes().collect(ctx(client, now, tmp_path=tmp_path))
    assert not client.calls and "RADAR_JUMIA_CLIENT_ID" in res.errors[0]


def test_jumia_keeps_daily_totals_per_product_and_nothing_about_customers(now, tmp_path, monkeypatch):
    monkeypatch.setenv("RADAR_JUMIA_CLIENT_ID", "cid")
    monkeypatch.setenv("RADAR_JUMIA_REFRESH_TOKEN", "ref")
    client = jumia_client()
    res = jumia.JumiaVentes().collect(ctx(client, now, {"jours": 10}, tmp_path=tmp_path))
    assert b"grant_type=refresh_token" in client.bodies[0] and client.headers[1]["Authorization"] == "Bearer acces"
    assert "createdAfter=2026-11-18" in client.calls[1]
    assert not any(m in c for c in client.calls for m in ("cancel", "/catalog", "PUT"))     # lecture seule
    by = {r["key"]: r for r in res.records}
    assert by["p:BG-01"]["value"] == 2 and by["p:BG-01"]["meta"]["prix_dh"] == 110.0
    assert by["p:PL-02"]["value"] == 0 and by["p:PL-02"]["meta"]["statuts"] == {"CANCELED": 1}
    dump = texte(res.records)
    assert "rue Y" not in dump and "customer" not in dump.lower() and '"X"' not in dump


def test_jumia_reports_an_unknown_format_by_field_names_only(now, tmp_path, monkeypatch):
    monkeypatch.setenv("RADAR_JUMIA_CLIENT_ID", "cid")
    monkeypatch.setenv("RADAR_JUMIA_REFRESH_TOKEN", "ref")
    client = Client({"/token": (200, {"access_token": "a"}), "/orders?": (200, {"pageInfo": {}, "client": "Nom Client"})})
    res = jumia.JumiaVentes().collect(ctx(client, now, tmp_path=tmp_path))
    assert "client, pageInfo" in res.errors[0] and "Nom Client" not in res.errors[0]


def test_ventes_jumia_imports_the_totals_once_even_when_run_twice(now, tmp_path, monkeypatch):
    monkeypatch.setenv("RADAR_JUMIA_CLIENT_ID", "cid")
    monkeypatch.setenv("RADAR_JUMIA_REFRESH_TOKEN", "ref")
    res = jumia.JumiaVentes().collect(ctx(jumia_client(), now, tmp_path=tmp_path))
    store = RawStore(tmp_path / "data")
    store.append("jumia_ventes", res.records, now.date())
    dossier = tmp_path / "ventes"
    first = ventes.importer_jumia(store, now.date(), dossier, now=now)
    second = ventes.importer_jumia(store, now.date(), dossier, now=now + timedelta(seconds=1))
    lignes = ventes.charger(dossier)
    assert first["importees"] == second["importees"] == 2 and second["remplacees"] == 2
    bougie = [l for l in lignes if l["produit"] == "Bougie ambre"]
    assert len(bougie) == 1 and bougie[0]["quantite"] == 2 and bougie[0]["canal"] == "jumia"
    assert bougie[0]["date"] == date(2026, 11, 26)


def test_ventes_jumia_says_so_when_the_source_has_not_run(now, tmp_path):
    r = ventes.importer_jumia(RawStore(tmp_path / "data"), now.date(), tmp_path / "ventes", now=now)
    assert r["importees"] == 0 and "jumia_ventes" in r["jumia"]


# ------------------------------------------------------------------ jeu « signaux » du tableau de bord

def test_signals_list_every_source_to_plug_in_then_tiktok_then_the_strongest_signals(now, tmp_path):
    from radar import signaux

    store = RawStore(tmp_path / "data")
    store.append("pinterest_tendances", [
        {"ts": "2026-11-28T12:00:00+00:00", "source": "pinterest_tendances", "zone": "FR", "kind": "tendance",
         "key": f"q:mot {i}", "value": i * 10, "meta": {"interet": "home_decor", "semaine_pct": 5}} for i in range(8)],
        now.date())
    store.append("jumia_ventes", [{"ts": "2026-11-28T12:00:00+00:00", "source": "jumia_ventes", "zone": "MA",
                                   "kind": "ventes", "key": "p:BG-01", "value": 3, "meta": {"produit": "Bougie"}}],
                 now.date())
    cfg = {"pinterest_tendances": {"enabled": True}, "jumia_ventes": {"enabled": True}}
    rows = signaux.pour_le_tableau(store, cfg)
    etats = {r["source"]: r for r in rows if r["genre"] == "source"}
    assert set(etats) == set(signaux.SOURCES)
    assert etats["youtube_tendances"]["etat"] == "à brancher" and "clé" in etats["youtube_tendances"]["pour_brancher"]
    assert etats["pinterest_tendances"]["etat"] == "branchée" and etats["pinterest_tendances"]["pour_brancher"] == ""
    assert [r["genre"] for r in rows].index("rappel") == len(signaux.SOURCES)
    sig = [r for r in rows if r["genre"] == "signal"]
    assert [r["terme"] for r in sig] == ["mot 7", "mot 6", "mot 5", "mot 4", "mot 3"]     # les 5 plus forts
    assert not any(r["source"] == "jumia_ventes" for r in sig) and "Bougie" not in texte(rows)   # ventes privées
    assert all(set(r) == set(signaux.COLONNES) for r in rows)
