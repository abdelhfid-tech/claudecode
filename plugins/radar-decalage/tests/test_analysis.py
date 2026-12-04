from datetime import date

from radar import analysis
from radar.storage import RawStore, make_record

ZONES = ["US", "GB", "CA", "FR", "MA", "BE", "SN", "DE", "JP", "AU"]


def put(store, day, source, recs):
    store.append(source, recs, day)


def lookup_recs(app, available_in, release="2026-06-01", zones=ZONES):
    out = []
    for z in zones:
        v = 1 if z in available_in else 0
        meta = {"release_date": release, "version": "1"} if v else {}
        out.append(make_record("apple_lookup", z, "availability", f"ios:{app}", v, meta))
    return out


def rank_rec(app, zone, rank, name):
    return make_record("apple_charts", zone, "rank", f"ios:{app}", rank, {"chart": "top-free", "name": name,
                                                                           "genres": ["Lifestyle"]})


def test_gaps_keep_new_limited_apps_and_drop_national_services(tmp_path):
    store = RawStore(tmp_path)
    d = date(2026, 11, 28)
    put(store, d, "apple_lookup",
        lookup_recs("muse", {"US", "CA", "GB", "JP", "AU"}, "2026-09-08")
        + lookup_recs("walmart", {"US"}, "2009-11-02")
        + lookup_recs("chatgpt", set(ZONES), "2023-05-18")
        + lookup_recs("whatnot", {"US", "GB", "CA", "FR", "BE", "DE", "AU"}, "2019-12-06"))
    put(store, d, "apple_charts", [rank_rec("muse", "US", 3, "Muse"), rank_rec("walmart", "US", 13, "Walmart"),
                                   rank_rec("chatgpt", "US", 6, "ChatGPT"), rank_rec("whatnot", "US", 5, "Whatnot")])
    rows = analysis.gaps(store, d)
    assert [r["name"] for r in rows] == ["Muse"]  # Walmart : service national ; ChatGPT : partout ; Whatnot : établie
    muse = rows[0]
    assert muse["missing_targets"] == ["FR", "MA"] and muse["class"] == "récente"
    table = analysis.render_gaps(rows)
    assert "Muse" in table and "indisponible" in table
    # Les absences structurelles (apps établies) ne sortent qu'à la demande ; jamais les services nationaux.
    full = analysis.gaps(store, d, include_established=True)
    assert [r["name"] for r in full] == ["Muse", "Whatnot"]
    whatnot = full[1]
    assert whatnot["missing_targets"] == ["MA"] and whatnot["class"] == "établie"


def test_release_date_only_trusted_from_us_storefront():
    assert analysis.age_days({"meta_zone": "MA", "release_date": "2020-04-09"}, date(2026, 11, 28)) is None
    assert analysis.age_days({"meta_zone": "US", "release_date": "2026-09-08"}, date(2026, 11, 28)) == 81
    assert analysis.age_days({"meta_zone": "DE", "release_date": "2026-09-08"}, date(2026, 11, 28)) == 81
    # Seules les vitrines du Maroc et de Côte d'Ivoire ont des dates tronquées à avril 2020 ;
    # le Sénégal, l'Algérie et la Tunisie ont des dates plus anciennes, donc fiables.
    assert analysis.age_days({"meta_zone": "CI", "release_date": "2020-04-09"}, date(2026, 11, 28)) is None
    assert analysis.age_days({"meta_zone": "SN", "release_date": "2018-04-23"}, date(2026, 11, 28)) == 3141
    assert analysis.TRUNCATED_STOREFRONTS == {"MA", "CI"}


def test_reward_apps_and_single_storefront_are_flagged(tmp_path):
    store = RawStore(tmp_path)
    d = date(2026, 11, 28)
    put(store, d, "apple_lookup", lookup_recs("rw", {"US"}, "2026-06-01"))
    put(store, d, "apple_charts", [rank_rec("rw", "US", 1, "Playful Rewards: Earn Cash")])
    flags = analysis.gaps(store, d)[0]["flags"]
    assert any("récompenses" in f for f in flags) and any("une seule vitrine" in f for f in flags)


def test_arrivals_need_a_confirmed_absence_first(tmp_path):
    store = RawStore(tmp_path)
    put(store, date(2026, 11, 26), "apple_lookup", lookup_recs("muse", {"US"}) + lookup_recs("old", {"US", "FR"}))
    put(store, date(2026, 11, 27), "apple_lookup", lookup_recs("muse", {"US"}) + lookup_recs("old", {"US"}))
    put(store, date(2026, 11, 28), "apple_lookup", lookup_recs("muse", {"US", "FR"}) + lookup_recs("old", {"US", "FR"}))
    arr = analysis.arrivals(store)
    # muse : absente deux jours de suite en France, puis présente : arrivée datée.
    # old : un seul relevé négatif (incident ou réponse vide) : pas de fausse arrivée.
    assert arr[("ios:muse", "FR")] == "2026-11-28"
    assert ("ios:old", "FR") not in arr


def test_single_negative_snapshot_is_flagged_as_unconfirmed(tmp_path):
    store = RawStore(tmp_path)
    d = date(2026, 11, 28)
    put(store, d, "apple_lookup", lookup_recs("muse", {"US", "CA", "GB", "JP", "AU"}, "2026-09-08"))
    put(store, d, "apple_charts", [rank_rec("muse", "US", 3, "Muse")])
    assert any("non confirmée" in f for f in analysis.gaps(store, d)[0]["flags"])
    d2 = date(2026, 11, 29)
    put(store, d2, "apple_lookup", lookup_recs("muse", {"US", "CA", "GB", "JP", "AU"}, "2026-09-08"))
    put(store, d2, "apple_charts", [rank_rec("muse", "US", 3, "Muse")])
    assert not any("non confirmée" in f for f in analysis.gaps(store, d2)[0]["flags"])


def test_no_data_means_no_gap(tmp_path):
    assert analysis.gaps(RawStore(tmp_path)) == []
    assert "Aucun écart" in analysis.render_gaps([])


def test_france_to_morocco_corridor_needs_relay_and_has_no_age_filter(tmp_path):
    store = RawStore(tmp_path)
    for d in (date(2026, 11, 29), date(2026, 12, 3)):
        put(store, d, "apple_lookup",
            lookup_recs("wero", {"FR", "BE", "DE"}, "2026-09-05")
            + lookup_recs("vinted", {"FR", "BE", "DE", "GB", "US"}, "2012-10-01")
            + lookup_recs("laposte", {"FR"}, "2012-01-01"))
        put(store, d, "apple_charts", [rank_rec("wero", "FR", 12, "Wero"), rank_rec("vinted", "FR", 2, "Vinted"),
                                       rank_rec("laposte", "FR", 20, "La Poste")])
    d = date(2026, 12, 3)
    # Par défaut, rien : aucune de ces apps n'est classée dans un pays d'origine.
    assert analysis.gaps(store, d) == []
    rows = analysis.gaps(store, d, max_origin_rank=30, targets=("MA",), relay_origins=("FR",))
    by = {r["name"]: r for r in rows}
    # Vinted est établie (plus de 3 ans) mais passe par le couloir ; La Poste est un service national.
    assert set(by) == {"Wero", "Vinted"}
    assert by["Vinted"]["relais"] == {"FR": 2} and by["Vinted"]["missing_targets"] == ["MA"]
    assert any("couloir relais" in f for f in by["Vinted"]["flags"])
    assert by["Vinted"]["adopte"] == {"FR": 2}
    # Disponible en France et en Belgique, pas aux États-Unis : en avance sur l'origine.
    assert by["Wero"]["en_avance"] == ["FR", "BE"]


def test_switches_separate_confirmed_arrivals_from_single_negative(tmp_path):
    store = RawStore(tmp_path)
    put(store, date(2026, 11, 28), "apple_lookup", lookup_recs("didi", {"US", "MA"}) + lookup_recs("muse", {"US"}))
    put(store, date(2026, 11, 29), "apple_lookup", lookup_recs("muse", {"US"}))  # didi non relevée ce jour-là
    put(store, date(2026, 12, 3), "apple_lookup", lookup_recs("didi", {"US", "MA", "FR"})
        + lookup_recs("muse", {"US", "FR"}))
    out = analysis.switches(store)
    assert [(s["key"], s["zone"], s["date"]) for s in out["confirmees"]] == [("ios:muse", "FR", "2026-12-03")]
    unconfirmed = {(s["key"], s["zone"]) for s in out["a_verifier"]}
    # didi : un seul relevé négatif en France avant la bascule : à vérifier, pas une arrivée.
    assert ("ios:didi", "FR") in unconfirmed and ("ios:muse", "FR") not in unconfirmed
    assert analysis.arrivals(store) == {("ios:muse", "FR"): "2026-12-03"}
    assert analysis.switches(store, until=date(2026, 11, 29)) == {"confirmees": [], "a_verifier": [], "retours": []}


def test_ranked_apps_without_availability_are_counted(tmp_path):
    store = RawStore(tmp_path)
    d = date(2026, 12, 3)
    put(store, d, "apple_lookup", lookup_recs("muse", {"US"}))
    put(store, d, "apple_charts", [rank_rec("muse", "US", 3, "Muse"), rank_rec("cash", "US", 8, "Cash App"),
                                   rank_rec("far", "US", 90, "Far"), rank_rec("fr", "FR", 1, "Locale")])
    rows = analysis.ranked_without_availability(store, d, max_rank=50)
    assert [r["name"] for r in rows] == ["Cash App"]


def test_gaps_command_shows_the_corridor_and_unchecked_apps(workspace, capsys):
    from radar import cli

    store = RawStore(workspace / "data")
    for d in (date(2026, 11, 29), date(2026, 12, 3)):
        put(store, d, "apple_lookup", lookup_recs("vinted", {"FR", "BE", "DE", "GB", "US"}, "2012-10-01"))
        put(store, d, "apple_charts", [rank_rec("vinted", "FR", 2, "Vinted"), rank_rec("cash", "US", 8, "Cash App")])
    assert cli.main(["gaps"]) == 0
    out = capsys.readouterr().out
    assert "Classées en France, absentes au Maroc" in out and "Vinted" in out
    assert "1 app classée au rang 50 ou mieux sans relevé de disponibilité" in out and "Cash App" in out
    assert cli.main(["gaps", "--json"]) == 0
    assert capsys.readouterr().out.strip() == "[]"  # le JSON reste la liste des écarts, sans le couloir


def test_big_groups_seen_in_the_survey_are_not_small_publishers():
    """Revue R3-14 : éditeurs relevés le 3 décembre 2026, marqués à tort « petit éditeur »."""
    big = analysis.big_publisher_patterns()
    for publisher in ("Shopify Inc.", "Edenred", "Trade Republic Bank GmbH", "LBC France",
                      "European Payments Initiative", "AMP Services Limited"):
        assert analysis.is_independent(publisher, big) is False, publisher
    # Une chaîne de drogueries japonaise : son app suit ses magasins, pas une tendance.
    chain = "株式会社マツキヨココカラ&カンパニー"
    assert analysis.is_chain(chain, "マツキヨココカラ公式アプリ", analysis.chain_patterns())
    assert analysis.is_independent("Petit Studio", big) is True
    assert analysis.is_independent("Ampère Studio", big) is True   # « amp » seul ne suffit pas


def test_an_app_coming_back_is_a_return_not_an_arrival(tmp_path):
    """Revue R3-3 : présente, retirée deux relevés, puis revenue (1, 0, 0, 1) : un retour, pas une arrivée."""
    store = RawStore(tmp_path)
    days = [date(2026, 11, 28), date(2026, 11, 29), date(2026, 11, 30), date(2026, 12, 1)]
    fr = {"retour": [1, 0, 0, 1], "incident": [1, 0, 1, 1], "neuve": [0, 0, 1, 1]}
    for i, d in enumerate(days):
        put(store, d, "apple_lookup", [make_record("apple_lookup", "FR", "availability", f"ios:{app}", values[i])
                                       for app, values in fr.items()])
    out = analysis.switches(store)
    assert [s["key"] for s in out["confirmees"]] == ["ios:neuve"]
    assert [(s["key"], s["date"]) for s in out["retours"]] == [("ios:retour", "2026-12-01")]
    # Déjà présente avant un seul relevé négatif : un incident de relevé, rien à vérifier.
    assert out["a_verifier"] == []
    assert analysis.arrivals(store) == {("ios:neuve", "FR"): "2026-11-30"}
