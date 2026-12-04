from dataclasses import replace

import pytest

from radar import initiatives
from radar.initiatives import Profile, TrendInput, evaluate, rank


@pytest.fixture(scope="module")
def cfg():
    return initiatives.load_archetypes()


@pytest.fixture
def profile():
    return Profile(seller_zones=["FR", "MA"], languages=["fr", "ary"], hourly_cost_eur=15, is_default=False)


def test_slow_builds_are_stretched_then_excluded(cfg, profile):
    # 8 h libres par semaine : 208 h sur 6 mois.
    affil = evaluate("tiktok_affiliation", "FR", "FR", replace(profile, run_max_hours_month=100), cfg=cfg)
    assert any("étalée sur 12 mois" in f for f in affil.flags)  # 400 h : construction sur 12 mois
    saas = evaluate("micro_saas", "FR", "FR", profile, cfg=cfg)
    assert saas.excluded and any("plus de 12 mois" in r for r in saas.reasons)  # 500 h


def test_hour_and_capital_gates_come_first(cfg, profile):
    agence = evaluate("agence_automatisation", "FR", "FR", profile, cfg=cfg)
    assert agence.excluded and any("exploitation de 90 h" in r for r in agence.reasons)
    shopify = evaluate("shopify_marque", "FR", "FR", profile, cfg=cfg)
    assert shopify.excluded and any("capital" in r for r in shopify.reasons)


def test_seller_zone_closes_rails(cfg, profile):
    ma = evaluate("tiktok_affiliation", "MA", "MA", replace(profile, run_max_hours_month=100), cfg=cfg)
    assert ma.excluded and ma.gate == 0.0
    fr = evaluate("tiktok_affiliation", "FR", "FR", replace(profile, run_max_hours_month=100), cfg=cfg)
    assert not fr.excluded and fr.gate == 1.0


def test_higher_hourly_cost_never_improves_a_losing_initiative(cfg, profile):
    """Défaut de la grille d'origine, relevé par les deux études complémentaires."""
    loose = replace(profile, run_max_hours_month=100, max_capital_eur=10_000)
    cheap = evaluate("chaine_sans_visage", "FR", "FR", replace(loose, hourly_cost_eur=3), cfg=cfg)
    dear = evaluate("chaine_sans_visage", "FR", "FR", replace(loose, hourly_cost_eur=25), cfg=cfg)
    assert cheap.rate_eur_h["p50"] < cheap_threshold(cheap)
    assert dear.score_p50 <= cheap.score_p50


def cheap_threshold(ev):
    return 25  # un taux horaire implicite sous 25 €/h : initiative perdante ou peu rentable


def test_trend_window_reduces_expected_revenue(cfg, profile):
    base = evaluate("produits_numeriques", "FR", "FR", profile, TrendInput(strength=50), cfg=cfg)
    short = evaluate("produits_numeriques", "FR", "FR", profile, TrendInput(strength=50, window_days=7), cfg=cfg)
    assert short.e24_eur_p50 < base.e24_eur_p50
    assert any("fenêtre" in f for f in short.flags)


def test_trend_strength_is_neutral_until_the_backtest_validates_it(cfg, profile, monkeypatch):
    weak = evaluate("produits_numeriques", "FR", "FR", profile, TrendInput(strength=0), cfg=cfg)
    strong = evaluate("produits_numeriques", "FR", "FR", profile, TrendInput(strength=100), cfg=cfg)
    assert strong.e24_eur_p50 == weak.e24_eur_p50 and strong.chance_12m == weak.chance_12m
    plain = [(e.archetype, e.chance_12m, e.e24_eur_p50) for e in rank("FR", "MA", profile, cfg=cfg)]
    with_trend = [(e.archetype, e.chance_12m, e.e24_eur_p50)
                  for e in rank("FR", "MA", profile, TrendInput(strength=26.6, window_days=None), cfg=cfg)]
    assert with_trend == plain
    monkeypatch.setattr(initiatives, "FORCE_FIABLE", True)     # une fois la force validée, elle compte
    strong = evaluate("produits_numeriques", "FR", "FR", profile, TrendInput(strength=100), cfg=cfg)
    assert strong.e24_eur_p50 > weak.e24_eur_p50


def test_regulated_trend_is_excluded(cfg, profile):
    ev = evaluate("produits_numeriques", "FR", "FR", profile, TrendInput(strength=80, regulatory=["marches_prediction"]),
                  cfg=cfg)
    assert ev.excluded


def test_monte_carlo_is_reproducible_and_ordered(cfg, profile):
    a = evaluate("produits_numeriques", "FR", "MA", profile, cfg=cfg)
    b = evaluate("produits_numeriques", "FR", "MA", profile, cfg=cfg)
    assert a.score_p10 == b.score_p10 and a.rate_eur_h == b.rate_eur_h
    assert a.rate_eur_h["p10"] <= a.rate_eur_h["p50"] <= a.rate_eur_h["p90"]
    assert a.score_p10 <= a.score_p50


def test_rank_puts_excluded_last(cfg, profile):
    ranked = rank("FR", "FR", profile, cfg=cfg)
    kept = [e for e in ranked if not e.excluded]
    assert kept and all(not e.excluded for e in ranked[: len(kept)])
    assert [e.score_p10 for e in kept] == sorted((e.score_p10 for e in kept), reverse=True)


def test_default_profile_is_flagged(workspace):
    p = initiatives.load_profile()
    assert p.is_default
    ev = evaluate("micro_saas", "FR", "FR", p)
    assert any("profil par défaut" in f for f in ev.flags)


# ------------------------------------------------------------------ honnêteté du classement

import copy  # noqa: E402
from datetime import date  # noqa: E402

from radar import rules as rules_mod  # noqa: E402

LOOSE = dict(run_max_hours_month=200, max_capital_eur=20_000, hours_per_week=40)


def with_archetype(cfg, name, **values):
    """Copie de la configuration avec un modèle de test (valeurs proches de l'atelier n8n)."""
    out = copy.deepcopy(cfg)
    base = dict(out["archetype"]["atelier_n8n"])
    base.update(values)
    out["archetype"][name] = base
    return out


def test_a_model_losing_money_even_in_the_good_case_is_excluded(cfg, profile):
    test_cfg = with_archetype(cfg, "perdant", Rs=50, C=900)
    ev = evaluate("perdant", "FR", "FR", replace(profile, **LOOSE), cfg=test_cfg)
    assert ev.rate_eur_h["p90"] < 0
    assert ev.excluded and any("perd de l'argent même dans le cas favorable" in r for r in ev.reasons)
    assert ev.couvre_votre_heure == "non"
    assert "perdant" not in [e.archetype for e in rank("FR", "FR", replace(profile, **LOOSE), cfg=test_cfg)
                             if not e.excluded]


def test_verdict_says_whether_your_hour_is_paid(cfg, profile):
    assert initiatives.verdict({"p50": 20, "p90": 30}, 15) == "oui"
    assert initiatives.verdict({"p50": 5, "p90": 20}, 15) == "cas favorable seulement"
    assert initiatives.verdict({"p50": -1, "p90": 3}, 15) == "non"
    ev = evaluate("atelier_n8n", "FR", "MA", profile, cfg=cfg)
    assert ev.hourly_cost_eur == 15 and ev.couvre_votre_heure in initiatives.VERDICT_TEXT
    assert "votre heure : 15 €" in initiatives.phrase_heure(ev)


def test_fewer_hours_never_lower_the_score(cfg, profile):
    """Le rendement est compté en euros (temps à votre coût horaire) : moins d'heures ne pénalise jamais."""
    loose = replace(profile, **LOOSE)
    for name in ("donnees_api", "chaine_sans_visage", "atelier_n8n", "communaute_payante"):
        scores = [evaluate(name, "MA", "MA", replace(loose, ai_hours_cut=c), cfg=cfg).score_p50 for c in (0.0, 0.4, 0.6)]
        assert scores == sorted(scores), (name, scores)


def test_flat_regimes_are_taxed_on_revenue_from_the_fiscal_file(cfg, profile):
    fiscal = rules_mod.load_fiscal()
    assert initiatives.tax_rate("FR", "bic_vente", cfg, fiscal) == (0.123, "chiffre_affaires", True)
    assert initiatives.tax_rate("MA", "bnc", cfg, fiscal) == (0.01, "chiffre_affaires", True)
    # Une seule copie : changer fiscal.toml change le calcul.
    changed = copy.deepcopy(fiscal)
    changed["regime"][0]["social_rate"]["vente"] = 0.2
    assert initiatives.tax_rate("FR", "bic_vente", cfg, changed)[0] == 0.2
    shop = evaluate("shopify_marque", "FR", "FR", replace(profile, **LOOSE), cfg=cfg, fiscal=fiscal)
    assert shop.net_month_success == round(8000 * (0.2 - 0.123))   # et non 8000 × 0,2 × (1 − 0,123)


def test_status_ceiling_shows_the_company_income(cfg, profile):
    big = replace(profile, **LOOSE)
    ev = evaluate("ia_verticale_tpe", "FR", "MA", big, cfg=cfg)
    flag = next(f for f in ev.flags if "plafond" in f)
    assert "Auto-entrepreneur (Maroc)" in flag and "une fois en société" in flag and "IS seul" in flag
    assert "statut société  impôt" not in flag
    assert ev.net_month_societe == round(4000 * 0.75 * (1 - 0.20))
    company = evaluate("ia_verticale_tpe", "FR", "MA", replace(big, structures={"MA": "societe"}), cfg=cfg)
    assert company.net_month_success == round(4000 * 0.75 * 0.8) and any("statut : société" in f for f in company.flags)
    assert any("statut supposé : Auto-entrepreneur (Maroc)" in f for f in ev.flags)


def test_vat_franchise_and_withholding_flags(cfg, profile):
    big = replace(profile, **LOOSE)
    geo = evaluate("geo_visibilite", "FR", "FR", big, cfg=cfg)          # 60 000 € par an de services
    assert any("franchise de TVA" in f for f in geo.flags)
    local = evaluate("ia_verticale_tpe", "MA", "MA", big, cfg=cfg)      # clients professionnels marocains
    assert any("retient 30" in f for f in local.flags)
    shop = evaluate("modeles_notion_canva", "MA", "MA", big, cfg=cfg)   # vente aux particuliers
    assert not any("retient" in f for f in shop.flags)


def test_default_scenario_keeps_the_profile_limits(cfg, profile):
    shipped = initiatives.load_scenarios()
    assert initiatives.SCENARIO_DEFAUT in shipped
    p = initiatives.apply_scenario(profile, initiatives.SCENARIO_DEFAUT, shipped)
    assert (p.hours_per_week, p.max_capital_eur, p.ai_hours_cut) == (profile.hours_per_week, profile.max_capital_eur, 0.4)
    assert p.limites_profil == {}
    assert "(10 h par semaine, 1 000 €)" in initiatives.describe_scenario(p)


def test_wider_scenario_marks_what_exceeds_your_limits(cfg, profile):
    p = initiatives.apply_scenario(profile, "petit_ia")
    assert p.limites_profil["max_capital_eur"] == 1000 and p.limites_profil["hours_per_week"] == 10
    ev = evaluate("donnees_api", "MA", "MA", p, cfg=cfg)
    assert any("demande 1 500 € de capital, au-delà de vos 1 000 €" in f for f in ev.flags)
    assert "au-delà de vos limites" in initiatives.describe_scenario(p)


def test_demand_test_budget_is_applied(cfg, profile):
    ok = evaluate("atelier_n8n", "FR", "MA", profile, cfg=cfg)
    assert ok.test == {"heures": 8, "euros": 30, "au_dela": False, "max_heures": 20, "max_euros": 150}
    heavy_cfg = with_archetype(cfg, "lourd", test={"h": 30, "eur": 400})
    heavy = evaluate("lourd", "FR", "MA", profile, cfg=heavy_cfg)
    assert heavy.test["au_dela"] and any("test de demande : 30 h et 400 €, au-delà de vos 20 h et 150 €" in f
                                         for f in heavy.flags)


def test_audience_models_need_a_declared_channel(cfg, profile):
    alone = evaluate("communaute_payante", "FR", "FR", replace(profile, **LOOSE), cfg=cfg)
    known = evaluate("communaute_payante", "FR", "FR", replace(profile, **LOOSE, channels=[{"channel": "linkedin"}]), cfg=cfg)
    assert alone.chance_12m == pytest.approx(known.chance_12m * cfg["audience_sans_canal"])
    assert any("aucune audience déclarée" in f for f in alone.flags)


def test_stretch_is_only_flagged_from_one_extra_month(cfg, profile):
    # 8 h libres par semaine : 208 h sur 6 mois ; 220 h font 6,3 mois.
    small = evaluate("tiny", "FR", "FR", profile, cfg=with_archetype(cfg, "tiny", h=220))
    assert not any("étalée" in f for f in small.flags)


def test_every_model_has_a_label_a_use_and_a_test(cfg):
    for name, a in cfg["archetype"].items():
        assert a["libelle"] and "_" not in a["libelle"], name
        assert a["usage"] in {"digital", "ecommerce", "export", "concept", "local"}, name
        assert set(a["test"]) == {"h", "eur"}, name
    assert initiatives.label("atelier_n8n", cfg) == "Atelier en ligne n8n et IA"
    assert initiatives.label("inconnu_ici", cfg) == "inconnu ici"


def test_local_cash_on_delivery_shop_is_provisional_and_only_for_morocco(cfg, profile):
    a = cfg["archetype"]["ecommerce_local_cod"]
    assert a["provisoire"] and a["regime"] == "bic_vente" and a["buyer_zones"] == ["MA"]
    ma = evaluate("ecommerce_local_cod", "MA", "MA", profile, cfg=cfg)
    assert any("chiffres provisoires" in f for f in ma.flags)
    assert any("marchand importateur" in f for f in ma.flags)
    fr = evaluate("ecommerce_local_cod", "FR", "MA", profile, cfg=cfg)
    assert fr.excluded and fr.reasons == ["modèle prévu pour des clients au Maroc"]


def test_reasons_and_flags_are_readable(cfg, profile):
    for buyer, seller in (("MA", "MA"), ("FR", "MA"), ("FR", "FR")):
        for e in rank(buyer, seller, profile, cfg=cfg):
            assert all("_" not in r for r in e.reasons), (e.archetype, e.reasons)
            assert all("_" not in f for f in e.flags), (e.archetype, e.flags)


def test_rendering_fits_a_phone_screen(cfg, profile):
    p = initiatives.apply_scenario(profile, "profil_ia")
    ranked = rank("FR", "MA", p, cfg=cfg)
    text = initiatives.render_rank(ranked, p, "FR", "MA")
    assert max(len(line) for line in text.splitlines()) <= 60
    assert text.count("heures réduites de 40") == 1          # remarque commune dite une fois
    assert "Écartés" in text and "perd de l'argent" in text


# ------------------------------------------------------------------ plan de la semaine

def test_plan_shows_at_most_one_candidate_that_pays_your_hour(cfg, profile, workspace):
    out = initiatives.pour_le_plan(profile, date(2026, 12, 7), cfg=cfg)
    assert out["scenario"] == "profil_ia" and out["mention"]
    for key in ("initiatives_maroc", "initiatives_france"):
        cell = out[key]
        assert set(cell) == {"titre", "acheteur", "vendeur", "candidat", "moins_mauvaise", "phrase"}
        cand = cell["candidat"]
        if cand:
            assert cand["couvre_votre_heure"] in ("oui", "cas favorable seulement")
            assert cand["gain_par_heure"]["p90"] >= 0 and len(cand["freins"]) <= 3
            assert cand["test"]["phrase"].startswith("test de demande")
        else:
            assert cell["phrase"].startswith("Aucune initiative")
    lines = initiatives.texte_pour_le_plan(out)
    assert lines and all(len(line) <= 60 for line in lines)


def test_plan_says_when_nothing_pays_your_hour_and_keeps_morocco_local(cfg, profile, workspace):
    dear = replace(profile, hourly_cost_eur=500)
    out = initiatives.pour_le_plan(dear, date(2026, 12, 7), cfg=cfg)
    for key in ("initiatives_maroc", "initiatives_france"):
        assert out[key]["candidat"] is None
        assert out[key]["phrase"].startswith("Aucune initiative ne paie votre heure (500 €) ; la moins mauvaise : ")
    worst = out["initiatives_maroc"]["moins_mauvaise"]
    assert worst and cfg["archetype"][worst["id"]]["orient"] == "local"   # pas de modèle d'export dans la liste Maroc


def test_plan_notices_an_unchanged_choice(cfg, profile, workspace):
    first = initiatives.pour_le_plan(profile, date(2026, 12, 7), cfg=cfg)
    second = initiatives.pour_le_plan(profile, date(2026, 12, 14), cfg=cfg, precedent=first)
    assert second["inchange_depuis"] == "2026-12-07"
    third = initiatives.pour_le_plan(profile, date(2026, 12, 21), cfg=cfg, precedent=second)
    assert third["inchange_depuis"] == "2026-12-07"
    assert any("inchangé depuis le 07/12/2026" in line for line in initiatives.texte_pour_le_plan(third))
    other = initiatives.pour_le_plan(profile, date(2026, 12, 21), cfg=cfg, precedent={**second, "signature": {}})
    assert other["inchange_depuis"] is None


def test_agency_scenario_measures_your_build_time_with_your_own_hours(cfg, profile):
    """Revue R3-7 : le scénario agence comptait ses propres heures de radar et de maintenance (2 + 3)
    pour vos 10 h : fausse alerte « plus de 12 mois » sur un modèle de 300 h."""
    p = initiatives.apply_scenario(profile, "agence")
    assert p.limites_profil["radar_hours_per_week"] == 1 and p.limites_profil["maintenance_hours_per_week"] == 1
    over = "plus de 12 mois à vos 10 h par semaine (scénario élargi)"
    for name in ("seo_prog_annuaire", "donnees_api", "communaute_payante"):   # 300 à 400 h : 208 h × 2 suffisent
        assert not any(over in f for f in evaluate(name, "FR", "FR", p, cfg=cfg).flags), name
    assert any(over in f for f in evaluate("micro_saas", "FR", "FR", p, cfg=cfg).flags)   # 500 h : au-delà
    # Un scénario qui ne touche pas vos heures n'ajoute rien à vos limites.
    assert initiatives.apply_scenario(profile, "profil_ia").limites_profil == {}


def test_initiatives_command_uses_the_plan_scenario_by_default(workspace, capsys):
    """Revue R3-4 : « initiatives » sans --scenario prenait le profil brut, « scores » et le plan profil_ia."""
    import json

    from radar import cli

    assert cli.main(["initiatives", "--buyer", "FR", "--seller", "MA", "--json"]) == 0
    ranked = [e["archetype"] for e in json.loads(capsys.readouterr().out)]
    assert cli.main(["scores", "modeles", "--buyer", "FR", "--seller", "MA", "--json"]) == 0
    assert ranked == [r["modele"] for r in json.loads(capsys.readouterr().out)]
    assert cli.main(["initiatives", "--buyer", "FR", "--seller", "MA"]) == 0
    assert "Scénario : Vos limites (profil), avec l'IA" in " ".join(capsys.readouterr().out.split())
    # Le profil tel quel : --scenario solo.
    assert cli.main(["initiatives", "--buyer", "FR", "--seller", "MA", "--scenario", "solo", "--json"]) == 0
    solo = json.loads(capsys.readouterr().out)
    assert not any("réduites de 40 % par l'IA" in f for e in solo for f in e["flags"])


def test_initiatives_and_scores_default_to_the_plan_countries():
    """« initiatives » prenait FR → FR par défaut, « scores modeles » et la ligne digitale du plan FR → MA."""
    from radar import cli

    p = cli.build_parser()
    plan = initiatives.CELLULES_PLAN["initiatives_france"][:2]
    for argv in (["initiatives"], ["scores", "modeles"]):
        a = p.parse_args(argv)
        assert (a.buyer, a.seller) == plan, argv


def test_least_bad_initiative_is_the_same_in_the_plan_and_in_the_ranking(cfg, profile):
    """« radar initiatives » et le plan du lundi nomment la même « moins mauvaise » ; au Maroc,
    seulement parmi les modèles « local », comme le plan."""
    from datetime import date

    cher = replace(profile, hourly_cost_eur=60)          # aucune initiative ne paie une heure à 60 €
    plan = initiatives.pour_le_plan(cher, date(2026, 12, 7), scenario=None, cfg=cfg)
    for key, (buyer, seller, _t) in initiatives.CELLULES_PLAN.items():
        cell = plan[key]
        assert cell["candidat"] is None and cell["moins_mauvaise"], key
        text = " ".join(initiatives.render_rank(rank(buyer, seller, cher, cfg=cfg), cher, buyer, seller).split())
        assert cell["phrase"] in text, key
    maroc = [e for e in rank("MA", "MA", cher, cfg=cfg) if not e.excluded]
    least = initiatives.moins_mauvaise(initiatives.pour_ces_clients(maroc, "MA", "MA"))
    assert least.orient == "local" and plan["initiatives_maroc"]["moins_mauvaise"]["id"] == least.archetype
