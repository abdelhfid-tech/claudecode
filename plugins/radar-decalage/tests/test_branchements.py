"""Branchements entre modules : repérages, presse, journal de prédictions, santé, chaînes de magasins, produits."""

from datetime import date, datetime, timezone

from radar import analysis, assortiment, detection, health, reactive, saisie, watchlist
from radar.collectors.apple import apps_sous_prediction
from radar.ledger import Ledger
from radar.storage import RawStore, make_record
from radar.watchlist import Watchlist
from test_semaine import CFG, DATA, fake_sources, write_day


def test_followed_spottings_enter_the_assortment_and_the_country_terms(workspace):
    saisie.follow([saisie.spotted("Matcha glacé", termes={"en": "iced matcha", "ary": "matcha glacé"})],
                  date(2026, 12, 7), workspace)
    families = [f["id"] for f in assortiment.load_config()["famille"]]
    assert families[-1] == "reperages"
    ids = [t["id"] for t in watchlist.load_terms()]
    # Avant les graines : le plafond de requêtes coupe des graines, pas vos repérages suivis.
    assert ids[0] == "reperage-matcha-glace" and len(ids) == len(set(ids))


def test_without_spotting_the_assortment_config_is_unchanged(workspace):
    assert "reperages" not in [f["id"] for f in assortiment.load_config()["famille"]]


def test_trade_press_titles_become_reactive_candidates(workspace):
    store = RawStore(workspace / "data")
    day = date(2026, 12, 4)
    store.append("rss_medias", [make_record("rss_medias", "US", "article", "exemple:abc", "Retail brands test TikTok Shop gifts",
                                            {"flux": "exemple", "media": "Exemple", "lien": "https://news.example/a",
                                             "publie": "2026-12-04T08:00:00Z", "rubriques": []})], day)
    cands = reactive.build(store, day)
    art = [c for c in cands if c["kind"] == "article_metier"]
    assert art and art[0]["title"].startswith("Retail brands")
    assert "Presse métier" in art[0]["raison"] and "4" in art[0]["raison"]


def test_apps_under_an_open_prediction_are_always_checked(workspace, tmp_path):
    w = Watchlist(tmp_path / "w.json")
    w.data["apps"]["ios"] = {str(i): {"last_seen": "2026-12-01", "best_rank": i} for i in range(1, 6)}
    assert w.apps_to_check("ios", date(2026, 12, 4), limit=3) == ["1", "2", "3"]
    # « 9 » a quitté les classements depuis longtemps, mais une prédiction ouverte la suit.
    assert w.apps_to_check("ios", date(2026, 12, 4), limit=3, pinned=["9", "2"]) == ["9", "2", "1"]
    assert apps_sous_prediction() == []                          # pas de journal : rien d'épinglé
    led = Ledger(workspace / "ledger" / "predictions.jsonl",
                 clock=lambda: datetime(2026, 12, 4, 8, 0, tzinfo=timezone.utc))
    led.predict(entity="ios:9", zone="FR", question="disponible en France ?",
                event={"type": detection.EVENT, "app": "9", "rule": "disponible dans la vitrine FR"},
                horizon=date(2027, 3, 4), probability=0.2,
                model_version="v")
    assert apps_sous_prediction() == ["9"]


def _entry(day, source, total, ok, errors=()):
    return {"ts": f"{day}T05:00:00+00:00", "source": source, "units_total": total, "units_ok": ok, "errors": list(errors)}


def test_a_run_where_nothing_was_due_is_neutral_for_health():
    today = date(2026, 12, 4)
    entries = [_entry("2026-12-01", "rss_medias", 4, 4), _entry("2026-12-02", "rss_medias", 0, 0),
               _entry("2026-12-03", "rss_medias", 4, 4)]
    row = health.report(entries, today, cadences={"rss_medias": "daily"})[0]
    assert row["days_missing"] == 0 and row["days_good"] == 2 and row["days_expected"] == 2
    assert row["dernier_releve"] == "2026-12-03" and row["dernier_releve_bon"] and not row["en_retard"]
    # Un passage 0/0 n'efface pas un échec, et un 0/0 avec erreur reste un échec.
    failing = entries + [_entry("2026-12-03", "rss_medias", 0, 0, ["flux illisible"])]
    assert health.report(failing, today, cadences={"rss_medias": "daily"})[0]["last_error"] == "flux illisible"


def test_on_demand_product_sheets_are_never_late():
    today = date(2026, 12, 10)
    entries = [_entry("2026-12-01", "apple_charts", 10, 10), _entry("2026-12-02", "autocomplete_fiche", 5, 5)]
    rows = {r["source"]: r for r in health.report(entries, today, cadences={"apple_charts": "daily"})}
    fiche = rows["autocomplete_fiche"]
    assert not fiche["en_retard"] and fiche["verdict"] == "à la demande" and fiche["days_missing"] == 0
    assert fiche["libelle"] == "Fiches produits (à la demande)"
    assert rows["apple_charts"]["en_retard"]
    assert not any("Fiches produits" in a for a in health.alertes(list(rows.values()), today))


def test_an_old_assortment_survey_raises_an_alert(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    store = RawStore(tmp_path)
    write_day(store, date(2026, 12, 7), DATA)
    fresh = assortiment.weekly_plan(store, date(2026, 12, 7), CFG)
    assert fresh["age_releve_jours"] == 0 and fresh["alerte"] is None
    old = assortiment.weekly_plan(store, date(2026, 12, 28), CFG)
    assert old["age_releve_jours"] == 21
    assert old["alerte"] == "Relevé de l'assortiment vieux de 21 jours : la collecte du lundi n'a pas tourné."
    assert "Relevé de l'assortiment vieux de 21 jours" in assortiment.render_plan(old)


def test_store_chain_apps_are_not_trends(tmp_path):
    store = RawStore(tmp_path)
    d = date(2026, 12, 4)
    zones = ["US", "GB", "DE", "FR", "MA"]

    def lookup(app, available, release="2026-06-25"):
        return [make_record("apple_lookup", z, "availability", f"ios:{app}", int(z in available),
                            {"release_date": release} if z in available else {}) for z in zones]

    def rank(app, name, artist):
        return make_record("apple_charts", "GB", "rank", f"ios:{app}", 4, {"chart": "top-free", "name": name,
                                                                         "artist": artist})

    store.append("apple_lookup", lookup("1", {"US", "GB", "DE", "FR"}) + lookup("2", {"US", "GB", "DE"}), d)
    store.append("apple_charts", [rank("1", "Lidl Plus", "Lidl Stiftung & Co. KG"),
                                  rank("2", "Muse", "Petit Studio")], d)
    assert [r["name"] for r in analysis.gaps(store, d)] == ["Muse"]
    assert analysis.is_independent("Kaufland Stiftung", analysis.big_publisher_patterns()) is False
    assert analysis.is_independent("Couche-Tard Inc.", analysis.big_publisher_patterns()) is False


def test_without_any_run_the_survey_is_not_up_to_date():
    plan = health.pour_le_plan([], date(2026, 12, 7), cadences={"apple_charts": "daily"})
    assert plan["a_jour"] is False and plan["alertes"][0].startswith("Aucune collecte enregistrée")
