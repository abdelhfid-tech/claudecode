"""Scores sur 100 : alignement, rentabilité, faisabilité."""

from types import SimpleNamespace

from radar import scores


def ev(**k):
    base = dict(chance_12m=0.2, net_month_success=2000, e24_eur_p50=8000, hours_24_months=600, excluded=False,
                rate_eur_h={"p10": 2.0, "p50": 7.5, "p90": 20.0}, hourly_cost_eur=15.0, gate=1.0, reasons=[], flags=[],
                score_p10=36.2, gain_24m_eur={"p10": -3202, "p50": -1332, "p90": 751}, premier_revenu_semaine=14,
                sous_notes={"rendement": 0.2236, "delai": 0.3114, "levier": 0.6, "defendabilite": 0.5, "capital": 0.97})
    return SimpleNamespace(**{**base, **k})


def test_model_notes_are_the_parts_of_the_ranking_note():
    """La note affichée est celle du classement (P10) ; rentabilité, faisabilité et atouts en sont les parts."""
    prof = SimpleNamespace(hours_per_week=15, max_capital_eur=2000)
    s = scores.archetype_scores(ev(), {"T1": 6, "C": 300}, prof, {"modeles": {}})
    assert s["note"] == 36.2 and s["porte"] == 1.0
    assert s["rentabilite"] == 22                      # 100 × rendement
    assert s["faisabilite"] == 64                      # délai et capital, à parts égales (15 % chacun)
    assert s["atouts"] == round(100 * (0.15 * 0.6 + 0.20 * 0.5) / 0.35)   # levier de l'IA et défendabilité
    assert 0 < s["alignement"] < 100 and "chance de décoller en 12 mois : 20\u00a0%" in s["pourquoi_alignement"]
    assert scores.archetype_scores(ev(chance_12m=0.4), {"T1": 6, "C": 300}, prof, {"modeles": {}})["alignement"] == 100
    assert "levier de l'IA 0,6 sur 1" in s["pourquoi_atouts"] and "défendabilité 2,5 sur 5" in s["pourquoi_atouts"]
    assert "semaine 14" in s["pourquoi_faisabilite"]   # construction étalée comprise, pas la semaine 6 du modèle


def test_profitability_is_the_gain_once_your_hours_are_paid():
    """50 = le gain sur 24 mois paie vos heures, sans plus ; en dessous, le modèle ne les paie pas."""
    prof = SimpleNamespace(hours_per_week=10, max_capital_eur=1000)
    a = {"T1": 6, "C": 300}
    s = scores.archetype_scores(ev(), a, prof, {})
    assert s["rentabilite"] < 50
    assert "−3\u202f202 € dans le cas prudent" in s["pourquoi_rentabilite"]
    assert "vos heures payées à 15 €" in s["pourquoi_rentabilite"] and "50 = vos heures payées" in s["pourquoi_rentabilite"]
    even = scores.archetype_scores(ev(sous_notes={**ev().sous_notes, "rendement": 0.5}), a, prof, {})
    assert even["rentabilite"] == 50


def test_parts_are_computed_when_the_evaluation_has_none():
    """Une évaluation sans parts (ancienne forme) : mêmes formules que la note, à partir du modèle et du gain."""
    from radar import initiatives

    prof = SimpleNamespace(hours_per_week=10, max_capital_eur=1000)
    a = {"T1": 12, "C": 300, "L": 0.6, "D": 2.5}
    s = scores.archetype_scores(ev(sous_notes={}, premier_revenu_semaine=0), a, prof, {})
    sub = initiatives.sous_notes(a, -3202)
    assert s["rentabilite"] == round(100 * sub["rendement"])
    assert s["faisabilite"] == round(100 * (sub["delai"] + sub["capital"]) / 2)
    assert "semaine 12" in s["pourquoi_faisabilite"]


def test_gate_multiplies_the_note_and_says_why():
    prof = SimpleNamespace(hours_per_week=10, max_capital_eur=1000)
    a = {"T1": 6, "C": 300}
    reason = "Paiement : Paddle, vendeur au Maroc : non vérifié : score × 0,3"
    open_ = scores.archetype_scores(ev(), a, prof, {})
    gated = scores.archetype_scores(ev(gate=0.3, reasons=[reason], score_p10=10.2), a, prof, {})
    assert gated["porte"] == 0.3 and gated["faisabilite"] == open_["faisabilite"]   # la porte n'est comptée qu'une fois
    assert "porte × 0,3" in gated["pourquoi_faisabilite"] and "Paddle" in gated["pourquoi_faisabilite"]
    text = scores.render_modeles([{"rang": 1, "modele": "x", "libelle": "X", **gated}])
    assert "porte × 0,3" in text


def test_excluded_before_any_figure_says_why_instead_of_zeros():
    prof = SimpleNamespace(hours_per_week=10, max_capital_eur=1000)
    out = scores.archetype_scores(ev(excluded=True, hours_24_months=0, chance_12m=0, net_month_success=0, score_p10=0.0,
                                     sous_notes={}, gain_24m_eur={},
                                     reasons=["exploitation de 54 h par mois, au-delà de 25 h"]), {"T1": 3, "C": 600}, prof, {})
    assert out["note"] == 0
    assert out["pourquoi_rentabilite"] == "écarté : exploitation de 54 h par mois, au-delà de 25 h"
    assert "0 h sur 24 mois" not in out["pourquoi_faisabilite"]
    text = scores.render_modeles([{"rang": 3, "modele": "x", "libelle": "X", "ecarte": True, **out}])
    assert "écarté : exploitation de 54 h par mois" in text and "note" not in text.split("X", 1)[1]


def test_model_lines_show_the_ranking_note_first():
    prof = SimpleNamespace(hours_per_week=10, max_capital_eur=1000)
    s = scores.archetype_scores(ev(), {"T1": 6, "C": 300}, prof, {})
    text = scores.render_modeles([{"rang": 1, "modele": "atelier", "libelle": "Atelier", "couvre_votre_heure": "non", **s}])
    lines = text.splitlines()
    row = next(i for i, line in enumerate(lines) if line == "1. Atelier")
    assert lines[row + 1] == "   note 36,2 · rentabilité 22 · faisabilité 64 · atouts 54"
    assert lines[row + 2].startswith("   chance 20\u00a0%")
    assert "c'est elle qui classe" in " ".join(text.split())
    late = scores.archetype_scores(ev(excluded=True, reasons=["perd de l'argent même dans le cas favorable"]),
                                   {"T1": 6, "C": 300}, prof, {})
    text = scores.render_modeles([{"rang": 20, "modele": "kdp", "libelle": "KDP", "ecarte": True, **late}])
    assert "note 36,2" in text and "écarté : perd de l'argent même dans le cas favorable" in " ".join(text.split())
    assert all(len(line) <= 60 for line in lines)


def test_notes_never_contradict_the_ranking(workspace):
    """Sur la configuration livrée : aucun modèle retenu n'est classé derrière un autre qu'il bat ou égale
    sur toutes les notes affichées (rentabilité, faisabilité, atouts), à porte égale."""
    from radar import initiatives

    cfg = initiatives.load_archetypes()
    profile = initiatives.apply_scenario(initiatives.load_profile(), initiatives.SCENARIO_DEFAUT)
    checked = 0
    for buyer, seller in (("FR", "MA"), ("MA", "MA"), ("FR", "FR")):
        rows = []
        for e in initiatives.rank(buyer, seller, profile, cfg=cfg):
            if e.excluded:
                continue
            n = scores.archetype_scores(e, cfg["archetype"][e.archetype], profile)
            assert n["note"] == e.score_p10
            rows.append((e.archetype, n["porte"], n["rentabilite"], n["faisabilite"], n["atouts"]))
        for i, ahead in enumerate(rows):
            for behind in rows[i + 1:]:
                if behind[1] != ahead[1]:
                    continue
                checked += 1
                dominates = all(b >= a for a, b in zip(ahead[2:], behind[2:])) and behind[2:] != ahead[2:]
                assert not dominates, (buyer, seller, ahead, behind)
    assert checked > 50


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


def test_cosmetics_bought_in_morocco_weigh_less_than_imported_ones():
    row = {"niveau_fes": 1, "niveau_maroc": 2, "niveau_casablanca": 2, "fes": "à peine", "maroc": "en train d'arriver",
           "casablanca": "en train d'arriver", "intentions": [], "saisons": [], "risques": []}
    cosm = {**row, "risques": ["cosmétique : enregistrement à l'AMMPS"]}
    fam = {"role": "en_ligne", "marge": 0.4, "ticket": 110, "sourcing": "casablanca"}
    plain, local = scores.concept_scores(row, fam, set()), scores.concept_scores(cosm, fam, set())
    imported = scores.concept_scores(cosm, {**fam, "sourcing": "import"}, set())
    plain_import = scores.concept_scores(row, {**fam, "sourcing": "import"}, set())
    assert plain["faisabilite"] > local["faisabilite"] > imported["faisabilite"]
    assert plain["faisabilite"] - local["faisabilite"] <= 6               # revendre : vérifier le fournisseur
    assert plain_import["faisabilite"] - imported["faisabilite"] >= 20     # importer : tout enregistrer
    assert "celui du fournisseur" in local["pourquoi_faisabilite"]
    assert "enregistrement de chaque produit" in imported["pourquoi_faisabilite"]


def test_shipped_cosmetics_are_named_and_flagged():
    import tomllib

    from radar import assortiment, paths

    cfg = tomllib.loads((paths.CONFIG_DIR / "assortiment.toml").read_text(encoding="utf-8"))   # la liste livrée
    labels = {f["id"]: f["label"] for f in cfg["famille"]}
    assert all("Cosmétiques" in labels[f] for f in ("soin", "beaute", "hygiene"))
    cosmetics = [c["fr"] for f in cfg["famille"] if f["id"] in ("soin", "beaute") for c in f["concepts"]]
    assert len(cosmetics) >= 24
    flagged = [c for f in cfg["famille"] if f["id"] in ("soin", "beaute") for c in f["concepts"]
               if any("cosmétique" in r for r in assortiment.risks(f"{c['fr']} {c.get('ar', '')}", cfg))]
    assert {"organisateur maquillage", "trousse de toilette"} & {c["fr"] for c in flagged} == set()
    assert {"mascara", "eau de rose", "henne", "creme solaire", "huile de romarin"} <= {c["fr"] for c in flagged}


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
