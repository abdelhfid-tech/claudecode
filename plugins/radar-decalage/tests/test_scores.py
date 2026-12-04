"""Scores sur 100 : alignement, rentabilité, faisabilité."""

from types import SimpleNamespace

from radar import scores


def ev(**k):
    base = dict(chance_12m=0.2, net_month_success=2000, e24_eur_p50=8000, hours_24_months=600, excluded=False,
                rate_eur_h={"p10": 2.0, "p50": 7.5, "p90": 20.0}, hourly_cost_eur=15.0, gate=1.0, reasons=[], flags=[])
    return SimpleNamespace(**{**base, **k})


def test_archetype_scores_follow_chance_hourly_gain_and_effort():
    prof = SimpleNamespace(hours_per_week=15, max_capital_eur=2000)
    a = {"T1": 6, "C": 300}
    s = scores.archetype_scores(ev(), a, prof, {"modeles": {}})
    assert 0 < s["alignement"] < 100 and s["rentabilite"] == 50 and s["faisabilite"] > 50
    assert s["total"] == s["alignement"] + s["rentabilite"] + s["faisabilite"]
    better = scores.archetype_scores(ev(chance_12m=0.4), a, prof, {"modeles": {}})
    assert better["alignement"] == 100
    heavy = scores.archetype_scores(ev(hours_24_months=3000), {"T1": 30, "C": 1900}, prof, {"modeles": {}})
    assert heavy["faisabilite"] < s["faisabilite"]
    assert scores.archetype_scores(ev(excluded=True), a, prof, {"modeles": {}})["faisabilite"] <= 20


def test_profitability_is_the_hourly_gain_against_your_hour():
    """100 = le gain médian paie votre heure ; 0 = le modèle perd de l'argent, quel que soit le revenu affiché."""
    prof = SimpleNamespace(hours_per_week=10, max_capital_eur=1000)
    a = {"T1": 6, "C": 300}
    losing = scores.archetype_scores(ev(rate_eur_h={"p50": -2.3}, net_month_success=5000, e24_eur_p50=30000), a, prof, {})
    assert losing["rentabilite"] == 0 and "−2,3 € par heure" in losing["pourquoi_rentabilite"]
    paid = scores.archetype_scores(ev(rate_eur_h={"p50": 40.0}), a, prof, {"modeles": {"heure_pleine": 1.0}})
    assert paid["rentabilite"] == 100
    stricter = scores.archetype_scores(ev(rate_eur_h={"p50": 15.0}), a, prof, {"modeles": {"heure_pleine": 2.0}})
    assert stricter["rentabilite"] == 50


def test_feasibility_includes_the_gate_and_says_why():
    prof = SimpleNamespace(hours_per_week=10, max_capital_eur=1000)
    a = {"T1": 6, "C": 300}
    reason = "Paiement : Paddle, vendeur au Maroc : non vérifié : score × 0,3"
    open_ = scores.archetype_scores(ev(), a, prof, {})
    gated = scores.archetype_scores(ev(gate=0.3, reasons=[reason]), a, prof, {})
    assert gated["faisabilite"] < open_["faisabilite"] / 2
    assert "porte × 0,3" in gated["pourquoi_faisabilite"] and "Paddle" in gated["pourquoi_faisabilite"]


def test_excluded_before_any_figure_says_why_instead_of_zeros():
    prof = SimpleNamespace(hours_per_week=10, max_capital_eur=1000)
    out = scores.archetype_scores(ev(excluded=True, hours_24_months=0, chance_12m=0, net_month_success=0,
                                     reasons=["exploitation de 54 h par mois, au-delà de 25 h"]), {"T1": 3, "C": 600}, prof, {})
    assert out["total"] == 0
    assert out["pourquoi_rentabilite"] == "écarté : exploitation de 54 h par mois, au-delà de 25 h"
    assert "0 h sur 24 mois" not in out["pourquoi_faisabilite"]


def test_scores_follow_the_initiative_ranking_and_limit_applies_to_json(workspace, capsys):
    import json

    from radar import cli, initiatives

    assert cli.main(["scores", "modeles", "--buyer", "MA", "--seller", "MA", "--scenario", "profil_ia",
                     "--limit", "4", "--json"]) == 0
    rows = json.loads(capsys.readouterr().out)
    profile = initiatives.apply_scenario(initiatives.load_profile(), "profil_ia")
    expected = [e.archetype for e in initiatives.rank("MA", "MA", profile)][:4]
    assert [r["modele"] for r in rows] == expected and [r["rang"] for r in rows] == [1, 2, 3, 4]
    assert all(r["libelle"] and "_" not in r["libelle"] for r in rows)
    # Sans --scenario : le défaut du plan de la semaine (vos limites, avec l'IA).
    assert cli.main(["scores", "modeles", "--buyer", "MA", "--seller", "MA", "--limit", "3"]) == 0
    text = " ".join(capsys.readouterr().out.split())
    assert initiatives.SCENARIO_DEFAUT == "profil_ia"
    assert "Scénario : Vos limites (profil), avec l'IA" in text and "au-delà de vos limites" not in text
    assert cli.main(["scores", "modeles", "--buyer", "MA", "--seller", "MA", "--limit", "3", "--scenario", "petit_ia"]) == 0
    text = " ".join(capsys.readouterr().out.split())
    assert "au-delà de vos limites (10 h par semaine, 1 000 €)" in text   # petit_ia : 15 h et 2 000 €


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


def test_product_absent_in_fes_only_counts_when_casablanca_searches_it():
    cfg = scores.load_config()
    nowhere = {"niveau_casablanca": 0, "niveau_fes": 0, "citations": 0, "casablanca": "absent", "fes": "absent", "risques": ""}
    casa = {**nowhere, "niveau_casablanca": 3, "casablanca": "installé"}
    assert scores.product_scores(nowhere, cfg)["alignement"] == 0
    assert scores.product_scores(casa, cfg)["alignement"] == 65


def test_fes_not_measured_is_not_the_widest_gap():
    # Google ne dit rien de Fès : on ne sait pas si le produit y manque, l'écart ne compte pas.
    cfg = scores.load_config()
    casa = {"niveau_casablanca": 3, "niveau_fes": 0, "citations": 0, "casablanca": "installé", "fes": "non mesuré",
            "risques": ""}
    blind = scores.product_scores({**casa, "mesure_fes": False}, cfg)
    assert blind["alignement"] == 40 and "Fès non mesuré" in blind["pourquoi_alignement"]
    assert scores.product_scores({**casa, "mesure_fes": True, "fes": "absent"}, cfg)["alignement"] == 65


def test_unknown_product_category_is_not_a_free_hundred():
    cfg = scores.load_config()
    base = {"niveau_casablanca": 3, "niveau_fes": 0, "citations": 2, "casablanca": "installé", "fes": "absent", "risques": ""}
    unknown = scores.product_scores({**base, "famille": ""}, cfg)
    home = scores.product_scores({**base, "famille": "maison"}, cfg)
    assert unknown["faisabilite"] == 50 and unknown["pourquoi_faisabilite"] == "catégorie inconnue, à vérifier"
    assert home["faisabilite"] == 100 and home["pourquoi_faisabilite"] == "aucun risque repéré"


def test_concept_made_in_fes_is_not_scored_as_buyer_demand():
    row = {"niveau_fes": 3, "niveau_maroc": 1, "niveau_casablanca": 1, "fes": "installé", "maroc": "à peine",
           "casablanca": "à peine", "intentions": [], "saisons": [], "risques": []}
    fam = {"role": "magasin", "marge": 0.45, "ticket": 220, "sourcing": "fes"}
    demand = scores.concept_scores(row, fam)
    made = scores.concept_scores({**row, "niveau_demande_fes": 0}, fam)
    assert made["alignement"] < demand["alignement"] and "provenance" in made["pourquoi_alignement"]
