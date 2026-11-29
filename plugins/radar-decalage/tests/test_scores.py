"""Scores sur 100 : alignement, rentabilité, faisabilité."""

from types import SimpleNamespace

from radar import scores


def ev(**k):
    base = dict(chance_12m=0.2, net_month_success=2000, e24_eur_p50=8000, hours_24_months=600, excluded=False)
    return SimpleNamespace(**{**base, **k})


def test_archetype_scores_follow_chance_money_and_effort():
    prof = SimpleNamespace(hours_per_week=15, max_capital_eur=2000)
    a = {"T1": 6, "C": 300}
    s = scores.archetype_scores(ev(), a, prof, {"modeles": {}})
    assert 0 < s["alignement"] < 100 and s["rentabilite"] > 50 and s["faisabilite"] > 50
    better = scores.archetype_scores(ev(chance_12m=0.4), a, prof, {"modeles": {}})
    assert better["alignement"] == 100
    heavy = scores.archetype_scores(ev(hours_24_months=3000), {"T1": 30, "C": 1900}, prof, {"modeles": {}})
    assert heavy["faisabilite"] < s["faisabilite"]
    assert scores.archetype_scores(ev(excluded=True), a, prof, {"modeles": {}})["faisabilite"] <= 20


def test_concept_scores_reward_fes_demand_season_and_penalise_risks():
    row = {"niveau_fes": 3, "niveau_maroc": 2, "niveau_casablanca": 2, "fes": "installé", "maroc": "en train d'arriver",
           "casablanca": "en train d'arriver", "intentions": ["prix"], "saisons": ["ramadan"], "risques": []}
    fam = {"role": "magasin", "marge": 0.5, "ticket": 150, "sourcing": "fes"}
    s = scores.concept_scores(row, fam, {"ramadan"})
    weak = scores.concept_scores({**row, "niveau_fes": 0, "saisons": []}, fam, {"ramadan"})
    assert s["alignement"] > weak["alignement"]
    risky = scores.concept_scores({**row, "risques": ["contrefaçon possible", "cosmétique : AMMPS"]}, fam, set())
    assert risky["faisabilite"] < s["faisabilite"]
    low = scores.concept_scores(row, {**fam, "marge": 0.25, "ticket": 40, "role": "vision"}, set())
    assert low["rentabilite"] < s["rentabilite"] and low["alignement"] < s["alignement"]


def test_product_scores_penalise_electronics():
    cfg = scores.load_config()
    base = {"niveau_casablanca": 3, "niveau_fes": 0, "citations": 2, "casablanca": "installé", "fes": "absent", "risques": ""}
    phone = scores.product_scores({**base, "risques": "électronique : garantie, pannes et retours"}, cfg)
    plain = scores.product_scores(base, cfg)
    assert phone["faisabilite"] < plain["faisabilite"] and phone["rentabilite"] < plain["rentabilite"]
