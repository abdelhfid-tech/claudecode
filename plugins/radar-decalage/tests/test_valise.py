"""Valise : marchandises à prendre dans l'avion et à déclarer à l'arrivée, dans les deux sens."""

import re
import tomllib
from pathlib import Path

import pytest

from radar import valise

ROOT = Path(__file__).resolve().parents[1]
SHIPPED = tomllib.loads((ROOT / "config" / "valise.toml").read_text(encoding="utf-8"))

REG = {"dh_par_euro": 10.0, "seuil_prendre": 40, "seuil_tester": 20}
FR_MA = {"label": "France → Maroc", "devise_achat": "EUR", "devise_vente": "DH", "kg_bagage": 20, "part_bagage": 1.0,
         "prix_bagage": 50, "budget": 300, "taxe_parafiscale": 0.0025, "tva_import": 0.2, "tva_recuperable": False,
         "commission": 0.0, "frais_fixes": 0, "gratuite": "aucune : marchandise à revendre", "etapes": ["déclarer", "payer"]}
MA_FR = {"label": "Maroc → France", "devise_achat": "DH", "devise_vente": "EUR", "kg_bagage": 23, "part_bagage": 1.0,
         "prix_bagage": 0, "budget": 2000, "taxe_parafiscale": 0, "tva_import": 0.2, "tva_recuperable": True,
         "commission": 0.1, "frais_fixes": 0, "gratuite": "droit nul pour l'origine marocaine", "etapes": ["exporter"]}


def produit(nom, sens="france_maroc", achat=10, vente=200, droit=0.3, poids=0.5, **kw):
    return {"sens": sens, "produit": nom, "achat": achat, "vente": vente, "droit": droit, "poids_kg": poids, **kw}


def conf(*produits, fixes=0):
    return {"reglages": REG, "sens": {"france_maroc": {**FR_MA, "frais_fixes": fixes}, "maroc_france": MA_FR},
            "produit": list(produits)}


def test_one_piece_adds_baggage_duty_levy_and_vat_in_the_arrival_currency():
    c = valise.piece(produit("raquette"), FR_MA, REG)
    assert c["achat"] == 100                                   # 10 € × 10 DH
    assert c["bagage"] == pytest.approx(50 * 10 / 20 * 0.5)   # 12,5 DH : part du bagage au poids
    v = 112.5
    assert c["valeur_douane"] == pytest.approx(v)
    assert c["droit_montant"] == pytest.approx(v * 0.3)
    assert c["taxe"] == pytest.approx(v * 0.0025)
    assert c["tva_montant"] == pytest.approx(0.2 * (v + v * 0.3 + v * 0.0025))
    assert c["cout_rendu"] == pytest.approx(v + c["droit_montant"] + c["taxe"] + c["tva_montant"])
    assert c["marge"] == pytest.approx(200 - c["cout_rendu"])


def test_recoverable_vat_is_paid_but_not_counted_as_a_cost():
    c = valise.piece(produit("babouches", "maroc_france", achat=100, vente=40, droit=0), MA_FR, REG)
    assert c["achat"] == pytest.approx(10)                     # 100 DH ÷ 10
    assert c["tva_montant"] == pytest.approx(2)                # payée à l'arrivée, récupérée ensuite
    assert c["cout_rendu"] == pytest.approx(10)
    assert c["commission_montant"] == pytest.approx(4)         # 10 % du canal
    assert c["marge"] == pytest.approx(26)


def test_the_buying_country_vat_is_added_when_no_export_is_declared():
    sans = valise.piece(produit("raquette"), FR_MA, REG)
    avec = valise.piece(produit("raquette"), {**FR_MA, "tva_depart": 0.2}, REG)
    public = valise.piece(produit("raquette", tva_depart=0), {**FR_MA, "tva_depart": 0.2}, REG)
    assert avec["achat"] == pytest.approx(120) and sans["achat"] == public["achat"] == 100
    assert avec["droit_montant"] > sans["droit_montant"]          # la TVA payée entre dans la valeur en douane


def test_the_duty_without_proof_of_origin_is_reported_next_to_the_preferential_one():
    c = conf(produit("babouches", "maroc_france", achat=90, vente=39, droit=0, droit_sans_preuve=0.08))
    r = valise.plan(c, sens_id="maroc_france")[0]
    assert r["droit_pct"] == 0 and r["droit_sans_preuve_pct"] == 8
    assert valise.plan(conf(produit("raquette")), sens_id="france_maroc")[0]["droit_sans_preuve_pct"] is None


def test_a_fixed_fee_per_sale_adds_to_the_channel_commission():
    c = valise.piece(produit("babouches", "maroc_france", achat=100, vente=40, droit=0), {**MA_FR, "frais_vente": 0.99}, REG)
    assert c["commission_montant"] == pytest.approx(4.99)      # 10 % de 40 € + 0,99 €


def test_verdict_follows_the_thresholds_and_a_rule_blocks_whatever_the_margin():
    assert valise.verdict({}, 55, REG)[0] == "à prendre"
    assert valise.verdict({}, 30, REG) == ("à tester", "marge de 30 % : un petit lot d'abord")
    assert valise.verdict({}, 10, REG)[0] == "à éviter"
    v, why = valise.verdict({"bloque": "cosmétique : enregistrement obligatoire"}, 80, REG)
    assert v == "à éviter" and "cosmétique" in why


def test_quantities_share_the_budget_and_the_baggage_weight_and_skip_blocked_products():
    c = conf(produit("raquette", achat=30, vente=800, poids=0.4), produit("tote bag", achat=5, poids=0.2, qte_max=8),
             produit("musc", achat=2, vente=100, droit=0.025, poids=0.05, bloque="cosmétique"))
    lignes = {r["produit"]: r for r in valise.plan(c, sens_id="france_maroc")}
    assert lignes["musc"]["qte"] == 0 and lignes["musc"]["verdict"] == "à éviter"
    assert lignes["raquette"]["qte"] == 5                      # 300 € ÷ 2 produits ÷ 30 €
    assert lignes["tote bag"]["qte"] == 8                      # plafonné par qte_max
    assert sum(r["poids_total_kg"] for r in lignes.values()) <= FR_MA["kg_bagage"]
    assert sum(r["achat_total"] for r in lignes.values()) <= FR_MA["budget"]


def test_fixed_trip_fees_are_spread_over_the_pieces_and_lower_the_margin():
    sans = valise.plan(conf(produit("raquette", achat=30, vente=800)), sens_id="france_maroc")[0]
    avec = valise.plan(conf(produit("raquette", achat=30, vente=800), fixes=500), sens_id="france_maroc")[0]
    assert avec["qte"] == 10                                   # 300 € ÷ 30 €
    assert avec["frais_fixes_piece"] == pytest.approx(500 / avec["qte"], abs=0.01)
    assert avec["marge"] == pytest.approx(sans["marge"] - avec["frais_fixes_piece"], abs=0.02)


def test_a_product_sold_below_its_landed_cost_gets_no_piece():
    r = valise.plan(conf(produit("gourde", achat=45, vente=650, poids=0.6)), sens_id="france_maroc")[0]
    assert r["marge"] < 0 and r["qte"] == 0 and r["verdict"] == "à éviter" and r["frais_fixes_piece"] == 0


def test_a_product_under_the_test_threshold_takes_no_room_in_the_bag():
    c = conf(produit("bijoux", achat=1.5, vente=79, droit=0.025, poids=0.02), produit("gourde", achat=45, vente=650, droit=0.025, poids=0.6))
    lignes = {r["produit"]: r for r in valise.plan(c, sens_id="france_maroc")}
    assert lignes["gourde"]["verdict"] == "à éviter" and lignes["gourde"]["qte"] == 0
    assert lignes["bijoux"]["qte"] > 0


def test_the_plan_keeps_each_direction_apart_and_sorts_by_verdict():
    c = conf(produit("raquette", achat=5, vente=200), produit("faible", achat=15, vente=200),
             produit("babouches", "maroc_france", achat=150, vente=45, droit=0, tva=0.2))
    lignes = valise.plan(c)
    assert [r["sens"] for r in lignes] == ["france_maroc", "france_maroc", "maroc_france"]
    assert lignes[0]["produit"] == "raquette" and lignes[0]["verdict"] == "à prendre"
    assert lignes[1]["verdict"] in ("à tester", "à éviter")
    assert lignes[2]["devise"] == "EUR" and lignes[2]["devise_achat"] == "DH"
    assert valise.plan(c, sens_id="maroc_france")[0]["produit"] == "babouches"


def test_the_radar_signal_is_shown_when_the_survey_measures_the_product():
    villes = [{"sujet": "pickleball", "ville_id": "paris", "statut": "installé"},
              {"sujet": "pickleball", "ville_id": "fes", "statut": "absent"}]
    concepts = [{"produit": "theiere", "verdict": "Demandé à Fès", "fes": "installé"}]
    assert valise.signal({"tendance": "pickleball"}, villes, concepts) == "« pickleball » : Paris installé, Fès absent"
    assert valise.signal({"concept": "theiere"}, villes, concepts) == "« theiere » : demandé à Fès (Fès installé)"
    assert valise.signal({"tendance": "inconnu"}, villes, concepts) == "pas mesuré par le radar"


def test_dataset_rows_start_with_each_direction_then_products_then_steps():
    out = valise.rows(conf(produit("raquette")), [], [])
    genres = [r["genre"] for r in out]
    assert genres[:2] == ["sens", "sens"] and genres[-1] == "étape"
    assert genres.index("produit") < genres.index("étape")
    etapes = [r for r in out if r["genre"] == "étape" and r["sens"] == "france_maroc"]
    assert [e["ordre"] for e in etapes] == [1, 2]
    assert out[1]["tva_recuperable"] == "oui"


def test_render_says_so_when_there_is_nothing():
    assert "Aucun produit" in valise.render({"sens": {}}, [])
    text = valise.render(conf(produit("raquette")), valise.plan(conf(produit("raquette"))))
    assert "France → Maroc" in text and "raquette" in text and "1. déclarer" in text


# ------------------------------------------------------------------ réglages livrés

def test_the_shipped_settings_cover_both_directions_with_sources():
    assert set(SHIPPED["sens"]) == {"france_maroc", "maroc_france"}
    for sid, s in SHIPPED["sens"].items():
        assert s["gratuite"] and s["etapes"], sid
        assert {p["sens"] for p in SHIPPED["produit"]} >= {sid}
    for p in SHIPPED["produit"]:
        assert p["sens"] in SHIPPED["sens"], p["produit"]
        assert p.get("sources"), f"{p['produit']} : source manquante"
        assert 0 <= p["droit"] <= 1 and p["poids_kg"] > 0 and p["achat"] > 0 and p["vente"] > 0


def test_blocked_shipped_products_are_never_recommended():
    lignes = valise.plan(SHIPPED)
    for r in lignes:
        p = next(x for x in SHIPPED["produit"] if x["produit"] == r["produit"] and x["sens"] == r["sens"])
        if p.get("bloque"):
            assert r["verdict"] == "à éviter" and r["qte"] == 0
    for sid, s in SHIPPED["sens"].items():
        mine = [r for r in lignes if r["sens"] == sid]
        assert sum(r["poids_total_kg"] for r in mine) <= s["kg_bagage"] * s.get("part_bagage", 1) + 1e-6
        assert sum(r["achat_total"] for r in mine) <= s["budget"] + 1e-6


def test_the_shipped_settings_hold_no_personal_data():
    text = (ROOT / "config" / "valise.toml").read_text(encoding="utf-8").lower()
    assert not any(k in text for k in ("sarl", "téléphone", "@", "claude.ai/artifact"))
    assert not re.search(r"\+212|\+33|\b0[5-7](?:[ .]?\d{2}){4}\b", text)     # aucun numéro de téléphone
