from datetime import date

from radar import series
from radar.storage import RawStore, make_record

D1, D2, D3 = date(2026, 11, 28), date(2026, 11, 29), date(2026, 12, 3)


def rank(app, zone, value):
    return make_record("apple_charts", zone, "rank", f"ios:{app}", value, {"chart": "top-free", "name": app.title()})


def avail(app, zone, value):
    return make_record("apple_lookup", zone, "availability", f"ios:{app}", value)


def test_missing_storefront_is_not_a_drop(tmp_path):
    store = RawStore(tmp_path)
    store.append("apple_charts", [rank("whatnot", "CA", 2), rank("other", "US", 1)], D1)
    # Le 29 novembre, la vitrine canadienne a répondu 502 : aucun rang canadien ce jour-là.
    store.append("apple_charts", [rank("other", "US", 1), rank("x", "GB", 3)], D2)
    store.append("apple_charts", [rank("whatnot", "CA", 46), rank("other", "CA", 1), rank("other", "US", 2)], D3)
    table = series.RankTable(store)
    assert table.points("whatnot", "CA") == [(D1, 2), (D2, None), (D3, 46)]
    # Aux États-Unis, la vitrine est relevée les trois jours : l'app est hors classement.
    assert table.points("whatnot", "US") == [(D1, series.HORS), (D2, series.HORS), (D3, series.HORS)]
    assert table.days_ranked("whatnot", ["CA", "US"], 30) == [D1]
    assert series.charted_zones(store.read("apple_charts", D3)) == {"CA", "US"}


def test_series_are_placed_on_the_calendar_not_on_the_index():
    points = [(D1, 74), (D2, 60), (D3, 7)]
    daily = series.resample(points, D1, D3)
    assert daily == [74, 60, None, None, None, 7]
    # Trois jours sur six sans relevé : pas de pente (plus d'un tiers de trous).
    assert not series.regular(daily)
    assert series.strength_values(points, D1, D3) is None
    weekly = series.resample(points + [(date(2026, 11, 30), series.HORS)], D1, D3, step="semaine")
    assert weekly == [60, 7]  # meilleur rang de chaque semaine ISO
    assert series.movement(points) == "n°74 → n°7 en 5 jours"
    assert series.movement([(D1, series.HORS), (D3, 9)]) == "hors top 100 → n°9 en 5 jours"
    assert series.movement([(D1, None), (D3, 9)]) is None


def test_fill_interpolates_only_regular_series():
    assert series.fill([1.0, None, 3.0]) == [1.0, 2.0, 3.0]
    assert series.fill([None, 1.0, 1.0, 0.5]) == [1.0, 1.0, 1.0, 0.5]
    assert series.fill([1.0, None, None, 3.0]) is None
    assert series.rank_strength(1) == 1.0 and series.rank_strength(series.HORS) == 0.0
    assert series.rank_strength(None) is None


def test_maturity_counts_days_without_data():
    m = series.maturity([D1, D2, D3], date(2026, 12, 4))
    assert m["releves"] == 3 and m["jours_sans_releve"] == 4
    assert not m["force_testable"] and m["force_testable_au_plus_tot"] == "2026-12-07"
    full = series.maturity([date(2026, 12, d) for d in range(1, 11)], date(2026, 12, 10))
    assert full["force_testable"] and full["jours_sans_releve"] == 0


def test_availability_table_and_trailing_negatives(tmp_path):
    store = RawStore(tmp_path)
    store.append("apple_lookup", [avail("a", "FR", 1), avail("a", "MA", 0)], D1)
    store.append("apple_lookup", [avail("a", "FR", 0)], D2)
    store.append("apple_lookup", [avail("a", "FR", 0), avail("a", "MA", 0)], D3)
    table = series.availability_table(store)
    assert table[("ios:a", "MA")] == [(D1, 0), (D3, 0)]
    assert series.trailing_negatives(table[("ios:a", "FR")]) == (2, D2)
    assert series.trailing_negatives([(D1, 1)]) == (0, None)
    assert series.availability_table(store, until=D1)[("ios:a", "FR")] == [(D1, 1)]
