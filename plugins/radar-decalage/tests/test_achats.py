"""Achats : produits gagnants, pièces pour Jumia et pour le magasin, coût, lieu d'achat."""

import tomllib
from pathlib import Path

from radar import achats

ROOT = Path(__file__).resolve().parents[1]
CONF = tomllib.loads((ROOT / "config" / "achats.toml").read_text(encoding="utf-8"))

ASSORT = {"famille": [
    {"id": "cuisine", "label": "Cuisine", "role": "magasin", "sourcing": "fes", "marge": 0.5, "ticket": 150, "fragile": True},
    {"id": "nuit", "label": "Nuit", "role": "en_ligne", "sourcing": "casablanca", "marge": 0.45, "ticket": 180},
    {"id": "soin", "label": "Soin", "role": "magasin", "sourcing": "maroc", "marge": 0.45, "ticket": 120},
    {"id": "caisse", "label": "Caisse", "role": "magasin", "sourcing": "casablanca", "impulsion": True, "ticket": 30},
    {"id": "loisirs", "label": "Loisirs", "role": "vision", "sourcing": "import", "ticket": 300},
]}


def concept(nom, famille, total=200, verdict="Demandé à Fès", faisabilite=80, risques=""):
    return {"concept": nom.replace(" ", "-"), "produit": nom, "famille": famille, "verdict": verdict, "total": total,
            "faisabilite": faisabilite, "risques": risques}


def test_winners_skip_impulse_vision_weak_demand_counterfeit_and_hard_products():
    rows = [concept("theiere", "cuisine", 250), concept("bonbons", "caisse", 290), concept("drone", "loisirs", 280),
            concept("plateau", "cuisine", 240, verdict="Peu cherché sur Google"),
            concept("crocs", "nuit", 260, risques="contrefaçon possible"),
            concept("pyjama satin", "nuit", 230, faisabilite=40), concept("pyjama femme", "nuit", 210)]
    retenus, ecartes = achats.gagnants(rows, set(), ASSORT, CONF)
    assert [r["produit"] for r in retenus] == ["theiere", "pyjama femme"]
    raisons = {r["produit"]: r["raison_ecart"] for r in ecartes}
    assert "impulsion" in raisons["bonbons"]
    assert "drone" not in raisons                                  # famille hors rayon : ni retenue ni listée
    assert "demande trop faible" in raisons["plateau"]
    assert raisons["crocs"] == "contrefaçon possible"
    assert raisons["pyjama satin"].startswith("faisabilité 40")


def test_a_product_pushed_by_the_weekly_plan_moves_up_and_families_are_capped():
    rows = [concept(f"article {i}", "cuisine", 250 - i) for i in range(5)] + [concept("pyjama femme", "nuit", 230)]
    retenus, ecartes = achats.gagnants(rows, {"pyjama-femme"}, ASSORT, CONF)
    assert retenus[0]["produit"] == "pyjama femme" and retenus[0]["pousse"]
    assert sum(r["famille"] == "cuisine" for r in retenus) == CONF["reglages"]["max_par_famille"]
    assert any("déjà" in r["raison_ecart"] for r in ecartes)


def test_jumia_share_follows_the_family_role_the_verdict_and_fragility():
    fams = {f["id"]: f for f in ASSORT["famille"]}
    en_ligne, why = achats.part_jumia(concept("pyjama femme", "nuit", verdict="Demandé au Maroc, peu localisé"), fams["nuit"], CONF)
    rayon, _ = achats.part_jumia(concept("musc", "soin", verdict="Demandé à Fès"), fams["soin"], CONF)
    fragile, why_fragile = achats.part_jumia(concept("theiere", "cuisine", verdict="En avance à Casablanca"), fams["cuisine"], CONF)
    assert en_ligne == 0.9 and "en ligne" in why                  # borné à 90 %
    assert rayon < 0.5
    assert fragile < rayon + 0.1 and "fragile" in why_fragile
    assert all(0.1 <= p <= 0.9 for p in (en_ligne, rayon, fragile))


def test_a_product_banned_on_jumia_goes_to_the_store_only():
    fams = {f["id"]: f for f in ASSORT["famille"]}
    row = concept("patch bouton", "soin", verdict="Demandé au Maroc, peu localisé",
                  risques="cosmétique : enregistrement à l'AMMPS ; Jumia : produit anti-acné ou éclaircissant interdit à la vente")
    p, why = achats.part_jumia(row, fams["soin"], CONF)
    assert p == 0 and "interdit" in why
    assert achats._quantites(12, p, 2) == (0, 12)


def test_jumia_margin_takes_the_category_commission_and_the_handling_fee():
    rows = [concept("pyjama femme", "nuit", 230)]
    r = achats.plan(rows, [], ASSORT, CONF, capital_eur=1200)["lignes"][0]
    assert r["commission_jumia_pct"] == 17 and r["frais_jumia_dh"] == CONF["jumia"]["frais_defaut"]
    assert r["marge_jumia_pct"] == round(100 * (180 * 0.83 - r["frais_jumia_dh"] - r["cout_dh"]) / 180)


def test_quantities_keep_a_minimum_per_channel_or_go_to_one_channel():
    assert achats._quantites(12, 0.5, 2) == (6, 6)
    assert achats._quantites(12, 0.9, 2) == (10, 2)              # au moins 2 pièces au magasin
    assert achats._quantites(3, 0.7, 2) == (3, 0)                # trop peu pour deux canaux : tout sur le principal
    assert achats._quantites(3, 0.3, 2) == (0, 3)
    assert achats._quantites(0, 0.5, 2) == (0, 0)


def test_aubervilliers_is_refused_for_cosmetics_and_pointless_for_moroccan_families():
    fams = {f["id"]: f for f in ASSORT["famille"]}
    v, txt = achats.aubervilliers(concept("musc", "soin", risques="cosmétique : enregistrement à l'AMMPS"), fams["soin"], CONF)
    assert v == "non" and "AMMPS" in txt
    v, _ = achats.aubervilliers(concept("theiere", "cuisine"), fams["cuisine"], CONF)
    assert v == "inutile"
    v, txt = achats.aubervilliers(concept("pyjama femme", "nuit"), fams["nuit"], CONF)
    assert v == "limité" and "Casablanca" in txt and "1,56" in txt and "par envoi" in txt
    v, txt = achats.aubervilliers(concept("pince cheveux", "accessoires"), {"id": "accessoires", "sourcing": "casablanca"}, CONF)
    assert v == "possible" and "× 1,56" in txt and "droit de 30 %" in txt
    v, txt = achats.aubervilliers(concept("mascara", "beaute"), {"id": "beaute", "sourcing": "casablanca"}, CONF)
    assert v == "possible" and "droit de 2,5 %" in txt               # sans le risque « cosmétique », le taux reste juste
    assert achats._zones(fams["nuit"], CONF, "limité") == ["Casablanca", "Aubervilliers"]
    assert "Aubervilliers" not in achats._zones({"sourcing": "import"}, CONF, "non")
    assert achats._zones(fams["cuisine"], CONF, "inutile")[0] == "Fès"


def test_the_plan_stays_within_the_stock_budget_and_keeps_a_reserve():
    rows = [concept("theiere", "cuisine", 250), concept("pyjama femme", "nuit", 230, verdict="Demandé au Maroc, peu localisé"),
            concept("musc", "soin", 220, risques="cosmétique : enregistrement à l'AMMPS")]
    p = achats.plan(rows, [], ASSORT, CONF, capital_eur=1200)
    assert p["capital_dh"] == round(1200 * CONF["reglages"]["dh_par_euro"])
    assert p["budget_dh"] == round(p["capital_dh"] * CONF["reglages"]["part_stock"])
    assert 0 < p["depense_dh"] <= p["budget_dh"]
    assert p["reserve_dh"] == p["capital_dh"] - p["depense_dh"]
    for r in p["lignes"]:
        assert r["qte"] == r["qte_jumia"] + r["qte_magasin"]
        assert r["cout_source"] == "hypothèse de la famille"
        assert r["marge_jumia_pct"] < r["marge_pct"]               # la commission Jumia réduit la marge
        assert r["montant_dh"] <= CONF["reglages"]["part_max_produit"] * p["budget_dh"] + r["cout_dh"]
    pyjama = next(r for r in p["lignes"] if r["produit"] == "pyjama femme")
    theiere = next(r for r in p["lignes"] if r["produit"] == "theiere")
    assert pyjama["qte_jumia"] > pyjama["qte_magasin"] and theiere["qte_magasin"] > theiere["qte_jumia"]


def test_a_product_price_replaces_a_family_average_that_does_not_fit():
    fams = {f["id"]: f for f in ASSORT["famille"]}
    c = achats.cout(concept("chaussettes", "nuit"), fams["nuit"], CONF, {})
    assert c["prix_dh"] == CONF["prix"]["chaussettes"]["prix"] and c["cout_source"] == "hypothèse du produit"
    assert achats.cout(concept("pyjama femme", "nuit"), fams["nuit"], CONF, {})["prix_dh"] == 180


def test_your_own_costs_replace_the_family_hypothesis():
    rows = [concept("theiere", "cuisine", 250)]
    couts = {"theiere": {"cout_dh": 40, "colis_min": 4, "marge_visee": 0.6}}
    r = achats.plan(rows, [], ASSORT, CONF, capital_eur=1200, couts=couts, budget_dh=2000)["lignes"][0]
    assert r["cout_source"] == "vos coûts" and r["cout_dh"] == 40 and r["colis"] == 4
    assert r["prix_dh"] == 100                                     # 40 / (1 − 0,6), arrondi à 5 DH


def test_dataset_rows_list_kept_products_then_set_aside_ones_with_a_reason():
    rows = [concept("theiere", "cuisine", 250), concept("bonbons", "caisse", 290)]
    out = achats.rows(achats.plan(rows, [], ASSORT, CONF, capital_eur=1200))
    assert [r["statut"] for r in out] == ["retenu", "écarté"]
    assert out[0]["rang"] == 1 and out[0]["pousse"] == "non" and out[1]["raison_ecart"]
    assert all(r["budget_dh"] == out[0]["budget_dh"] for r in out)


def test_no_survey_gives_no_plan_and_says_so():
    p = achats.plan([], [], ASSORT, CONF, capital_eur=1200)
    assert p["lignes"] == [] and p["depense_dh"] == 0
    assert achats.rows(p) == []
    assert "Aucun produit retenu" in achats.render(p)


def test_the_shipped_settings_hold_no_supplier_name():
    text = (ROOT / "config" / "achats.toml").read_text(encoding="utf-8")
    assert "fournisseurs.json" in text                             # les noms vivent dans l'espace, pas ici
    assert not any(k in text.lower() for k in ("sarl", "s.a.r.l", "téléphone", "whatsapp", "@"))
