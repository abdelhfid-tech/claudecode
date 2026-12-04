import io
import json
from datetime import date, datetime, timedelta, timezone

from radar import reactive
from radar.storage import RawStore, make_record

NOW = datetime(2026, 11, 28, 6, 47, tzinfo=timezone.utc)
CFG = {"max_candidates": 8, "resend_after_days": 14,
       "exclude_patterns": ["football", "\\bvs\\b"],
       "gtrends": {"days": 2, "min_traffic": 1000},
       "wikimedia": {"min_views": 20000, "lookback_from_days": 3, "lookback_to_days": 8},
       "apps": {"max": 3}}


def trend(zone, title, traffic):
    return make_record("gtrends_daily", zone, "trending", f"q:{title.lower()}", traffic,
                       {"title": title, "news": [{"title": f"article sur {title}"}]})


def page(zone, qid, title, views, data_day, project="en.wikipedia"):
    return make_record("wikimedia_country", zone, "pageviews", f"qid:{qid}", views,
                       {"data_day": data_day, "project": project, "title": title, "page_id": "1"})


def test_trend_candidates_keep_us_only_items_and_drop_noise(tmp_path):
    store = RawStore(tmp_path)
    store.append("gtrends_daily", [trend("US", "Dubai chocolate bar", 20000), trend("US", "uconn football", 50000),
                                   trend("US", "Labubu", 5000), trend("US", "small thing", 200),
                                   trend("FR", "Labubu", 2000)], date(2026, 11, 28))
    out = reactive.build(store, date(2026, 11, 28), CFG)
    assert [c["title"] for c in out] == ["Dubai chocolate bar"]  # football exclu, Labubu déjà en France, trafic faible
    assert out[0]["presence"]["FR"].startswith("absent")


def test_page_candidates_need_history_and_report_threshold(tmp_path):
    store = RawStore(tmp_path)
    store.append("wikimedia_country", [page("US", "Q1", "Old_Page", 90000, "2026-11-20")], date(2026, 11, 21))
    store.append("wikimedia_country", [page("US", "Q1", "Old_Page", 95000, "2026-11-27"),
                                       page("US", "Q2", "New_Format", 40000, "2026-11-27"),
                                       page("US", "Q3", "Tiny", 5000, "2026-11-27"),
                                       page("FR", "Q2", "Nouveau_format", 300, "2026-11-27", "fr.wikipedia")],
                 date(2026, 11, 28))
    out = reactive.build(store, date(2026, 11, 28), CFG)
    assert [c["title"] for c in out] == ["New Format"]  # Q1 déjà dans le top avant, Q3 trop faible
    assert out[0]["presence"] == {"FR": "300 vues", "MA": "sous le seuil de publication (moins de 90 vues)"}


def test_no_history_means_no_page_candidate(tmp_path):
    store = RawStore(tmp_path)
    store.append("wikimedia_country", [page("US", "Q2", "New_Format", 40000, "2026-11-27")], date(2026, 11, 28))
    assert reactive.build(store, date(2026, 11, 28), CFG) == []


def test_already_sent_candidates_are_not_resent_before_the_delay(tmp_path):
    store = RawStore(tmp_path)
    store.append("gtrends_daily", [trend("US", "Dubai chocolate bar", 20000)], date(2026, 11, 28))
    recent = {"trend:dubai chocolate bar": "2026-11-25"}
    old = {"trend:dubai chocolate bar": "2026-11-01"}
    assert reactive.build(store, date(2026, 11, 28), CFG, sent=recent) == []
    assert len(reactive.build(store, date(2026, 11, 28), CFG, sent=old)) == 1


class Resp:
    status = 200

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def test_run_posts_to_the_webhook_with_the_token_and_records_sent_ids(workspace, monkeypatch):
    store = RawStore(workspace / "data")
    store.append("gtrends_daily", [trend("US", "Dubai chocolate bar", 20000)], NOW.date())
    monkeypatch.setattr(reactive.settings, "load", lambda name, *a, **k: CFG if name == "reactive" else {})
    seen = {}

    def opener(req, timeout):
        seen["url"], seen["headers"], seen["body"] = req.full_url, dict(req.headers), json.loads(req.data)
        return Resp()

    out = reactive.run(NOW, post_url="https://n8n.example/webhook/radar-reactif", token="secret", opener=opener)
    assert out["post_status"] == 200
    assert seen["headers"]["X-radar-token"] == "secret"
    assert seen["body"]["candidates"][0]["id"] == "trend:dubai chocolate bar"
    assert "health" in seen["body"]
    sent = json.loads((workspace / "reactive" / "sent.json").read_text())
    assert sent == {"trend:dubai chocolate bar": "2026-11-28"}
    assert (workspace / "reactive" / "candidates-2026-11-28.json").exists()


def test_failed_post_does_not_mark_candidates_as_sent(workspace, monkeypatch):
    import urllib.error

    store = RawStore(workspace / "data")
    store.append("gtrends_daily", [trend("US", "Dubai chocolate bar", 20000)], NOW.date())
    monkeypatch.setattr(reactive.settings, "load", lambda name, *a, **k: CFG if name == "reactive" else {})

    def opener(req, timeout):
        raise urllib.error.HTTPError(req.full_url, 401, "unauthorized", {}, io.BytesIO(b""))

    out = reactive.run(NOW, post_url="https://n8n.example/webhook/x", token="bad", opener=opener)
    assert out["post_status"] == 401
    assert not (workspace / "reactive" / "sent.json").exists()


def test_gulf_trends_are_candidates_too(tmp_path):
    store = RawStore(tmp_path)
    store.append("gtrends_daily", [trend("AE", "Dubai chocolate bar", 20000), trend("US", "Dubai chocolate bar", 5000),
                                   trend("SA", "Pistachio cream", 3000), trend("FR", "Pistachio cream", 2000)],
                 date(2026, 11, 28))
    cfg = {**CFG, "gtrends": {**CFG["gtrends"], "origins": ["US", "AE", "SA"]}}
    out = reactive.build(store, date(2026, 11, 28), cfg)
    assert [c["title"] for c in out] == ["Dubai chocolate bar"]  # une seule fois ; la crème déjà en France
    assert "USA" in out[0]["signal"]["source"] or "Émirats" in out[0]["signal"]["source"]


def test_page_candidates_are_off_when_disabled(tmp_path):
    store = RawStore(tmp_path)
    store.append("wikimedia_country", [page("US", "Q1", "Old_Page", 90000, "2026-11-20")], date(2026, 11, 21))
    store.append("wikimedia_country", [page("US", "Q2", "New_Format", 40000, "2026-11-27")], date(2026, 11, 28))
    cfg = {**CFG, "wikimedia": {**CFG["wikimedia"], "enabled": False}}
    assert reactive.build(store, date(2026, 11, 28), cfg) == []


# ---- Tri sans IA, limite d'âge, envoi robuste ----

REAL = {  # titres de presse réels du relevé du 29 novembre 2026 (tendances bruitées)
    "ayo dosunmu": ["Timberwolves 116-98 Kings (Nov 29, 2026) Game Recap", "Wolves 116, Kings 98: Share the Load"],
    "alexandra daddario": ["Alexandra Daddario Says Becoming a Mom Helped Her Connect with 'Heartbreaking' "
                           "Infertility Storyline in Hershey (Exclusive)"],
    "powerball lottery": ["Ohio Lottery Powerball, Pick 3 Midday winning numbers for Nov. 28, 2026"],
}


def trend_news(zone, title, traffic, news, label=None):
    return make_record("gtrends_daily", zone, "trending", f"q:{title.lower()}", traffic,
                       {"title": title, "traffic_label": label, "news": [{"title": n} for n in news]})


def real_cfg():
    from radar import settings
    return settings.load("reactive")


def test_press_context_drops_the_three_real_noisy_trends_but_keeps_a_camera(tmp_path):
    store = RawStore(tmp_path)
    d = date(2026, 11, 29)
    records = [trend_news("US", t, 2000, news) for t, news in REAL.items()]
    records.append(trend_news("US", "nikon z70", 500,
                              ["Nikon releases the Z70 camera with the fastest continuous shooting in its class"]))
    store.append("gtrends_daily", records, d)
    out = reactive.build(store, d, real_cfg())
    assert [c["title"] for c in out] == ["nikon z70"]   # sous 1 000 mais piste produit ; « shooting » ne l'écarte pas
    assert "piste produit" in out[0]["raison"] and "camera" in out[0]["raison"]


def test_only_latin_or_arabic_titles_and_product_or_multi_origin_bonus(tmp_path):
    store = RawStore(tmp_path)
    d = date(2026, 11, 29)
    store.append("gtrends_daily", [
        trend_news("US", "날씨", 5000, ["forecast"]),                      # coréen : écarté
        trend_news("SA", "تطبيق سند", 2000, ["إطلاق تطبيق جديد"]),          # arabe, piste produit
        trend_news("US", "plain topic", 3000, ["something happened"]),
        trend_news("US", "matcha latte", 1000, ["a drink"]), trend_news("AE", "matcha latte", 1000, ["a drink"]),
    ], d)
    cfg = {**real_cfg(), "gtrends": {**real_cfg()["gtrends"], "origins": ["US", "AE", "SA"]}}
    out = {c["title"]: c for c in reactive.build(store, d, cfg)}
    assert "날씨" not in out
    assert out["تطبيق سند"]["score"] > out["plain topic"]["score"]          # 3,3 + 1 contre 3,5
    assert out["matcha latte"]["score"] == 3.5 and "vu aussi : Émirats" in out["matcha latte"]["raison"]


def apps_day(store, day, available, charts=(("muse", "US", 3, "Muse"),)):
    from test_analysis import lookup_recs, rank_rec
    recs = []
    for app, zones in available.items():
        recs += lookup_recs(app, zones, "2026-09-08")
    store.append("apple_lookup", recs, day)
    store.append("apple_charts", [rank_rec(a, z, r, n) for a, z, r, n in charts], day)


def test_app_absence_contradicted_by_previous_reading_is_dropped(tmp_path):
    store = RawStore(tmp_path)
    everywhere = {"US", "GB", "CA", "FR", "MA", "BE", "SN", "DE", "JP", "AU"}
    apps_day(store, date(2026, 11, 28), {"muse": everywhere})
    apps_day(store, date(2026, 11, 29), {"muse": everywhere - {"FR"}})   # absent un jour : incident
    assert reactive.build(store, date(2026, 11, 29), real_cfg()) == []


def test_app_absence_seen_once_is_kept_with_a_lower_score(tmp_path):
    store = RawStore(tmp_path)
    limited = {"US", "GB", "CA", "JP", "AU"}
    apps_day(store, date(2026, 11, 29), {"muse": limited})               # premier relevé : à confirmer
    once = reactive.build(store, date(2026, 11, 29), real_cfg())
    assert [c["title"] for c in once] == ["Muse"] and "à confirmer" in once[0]["raison"]
    apps_day(store, date(2026, 11, 30), {"muse": limited})               # deuxième relevé négatif : confirmé
    twice = reactive.build(store, date(2026, 11, 30), real_cfg())
    assert twice[0]["score"] == once[0]["score"] + 1.0


def test_old_readings_give_no_candidate_and_a_warning(tmp_path):
    store = RawStore(tmp_path)
    last = date(2026, 12, 3)
    store.append("gtrends_daily", [trend_news("US", "dubai chocolate bar", 20000, ["a new dessert"])], last)
    apps_day(store, last, {"muse": {"US", "GB", "CA", "JP", "AU"}})
    assert len(reactive.build(store, last + timedelta(days=1), real_cfg())) == 2
    later = last + timedelta(days=30)
    assert reactive.build(store, later, real_cfg()) == []
    warnings = reactive.avertissements(store, later, real_cfg(), sources_cfg={})
    assert "tendances du jour Google : aucun relevé de moins de 3 jours (dernier : 2026-12-03)" in warnings
    assert len(warnings) == 3
    assert reactive.avertissements(store, last, real_cfg(), sources_cfg={}) == []
    off = {"apple_charts": {"enabled": False}, "apple_lookup": {"enabled": False}}
    assert len(reactive.avertissements(store, later, real_cfg(), sources_cfg=off)) == 1


class Boom:
    """Opener de test : lève les exceptions données, une par appel, puis répond 200."""

    def __init__(self, *errors):
        self.errors, self.calls = list(errors), 0

    def __call__(self, req, timeout):
        self.calls += 1
        if self.errors:
            raise self.errors.pop(0)
        return Resp()


def test_post_never_raises_and_says_why_in_french():
    import socket
    import urllib.error

    naps = []
    refused = urllib.error.URLError(ConnectionRefusedError(111, "Connection refused"))
    status, error = reactive.envoi("https://n8n.example/x", {}, None, Boom(refused, refused), sleep=naps.append)
    assert (status, error) == (0, "n8n injoignable (connexion refusée)") and naps == [30.0]
    opener = Boom(TimeoutError("timed out"))
    assert reactive.envoi("https://n8n.example/x", {}, None, opener, sleep=naps.append) == (200, None)
    assert opener.calls == 2                                              # seconde tentative réussie
    dns = urllib.error.URLError(socket.gaierror(-2, "Name or service not known"))
    assert reactive.envoi("https://n8n.example/x", {}, None, Boom(dns, dns), sleep=naps.append)[1] == \
        "n8n injoignable (nom de serveur introuvable)"
    assert reactive.envoi("n8n.example/x", {}, None, Boom())[1].startswith("adresse du webhook invalide")


def test_post_retries_a_5xx_but_not_a_refused_token():
    import urllib.error

    def http(code):
        return urllib.error.HTTPError("https://n8n.example/x", code, "x", {}, io.BytesIO(b""))

    naps = []
    assert reactive.envoi("https://n8n.example/x", {}, "t", Boom(http(502)), sleep=naps.append) == (200, None)
    opener = Boom(http(401), http(401))
    status, error = reactive.envoi("https://n8n.example/x", {}, "t", opener, sleep=naps.append)
    assert status == 401 and "jeton refusé" in error and opener.calls == 1


def test_run_reports_the_post_error_and_marks_nothing(workspace, monkeypatch):
    import urllib.error

    store = RawStore(workspace / "data")
    store.append("gtrends_daily", [trend("US", "Dubai chocolate bar", 20000)], NOW.date())
    monkeypatch.setattr(reactive.settings, "load", lambda name, *a, **k: CFG if name == "reactive" else {})
    refused = urllib.error.URLError(ConnectionRefusedError(111, "refused"))
    out = reactive.run(NOW, post_url="https://n8n.example/x", opener=Boom(refused, refused), sleep=lambda s: None)
    assert out["post_status"] == 0 and out["post_error"] == "n8n injoignable (connexion refusée)"
    assert not (workspace / "reactive" / "sent.json").exists()
    saved = json.loads((workspace / "reactive" / "candidates-2026-11-28.json").read_text())
    assert saved["avertissements"] == out["avertissements"]


def test_cli_reactive_fails_with_a_french_message_even_with_json(workspace, monkeypatch, capsys):
    from radar import cli

    monkeypatch.setattr(reactive, "envoi", lambda *a, **k: (0, "n8n injoignable (connexion refusée)"))
    assert cli.main(["reactive", "--post", "--url", "https://n8n.example/x", "--json"]) == 1
    captured = capsys.readouterr()
    assert json.loads(captured.out)["post_error"] == "n8n injoignable (connexion refusée)"
    assert "envoi au flux n8n impossible : n8n injoignable (connexion refusée)" in captured.err
    assert cli.main(["reactive", "--post", "--url", "https://n8n.example/x"]) == 1
    monkeypatch.setattr(reactive, "envoi", lambda *a, **k: (200, None))
    assert cli.main(["reactive", "--post", "--url", "https://n8n.example/x", "--json"]) == 0
    assert cli.main(["reactive", "--dry-run", "--json"]) == 0


def test_cli_post_if_set_without_address_sends_nothing(workspace, monkeypatch):
    from radar import cli

    calls = []
    monkeypatch.delenv("RADAR_N8N_WEBHOOK", raising=False)
    monkeypatch.setattr(reactive, "envoi", lambda *a, **k: calls.append(a) or (200, None))
    assert cli.main(["reactive", "--post-if-set", "--json"]) == 0
    assert calls == []
    assert cli.main(["reactive", "--post"]) == 2      # --post sans adresse : erreur claire
