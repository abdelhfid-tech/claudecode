"""Commande d'une saison : prix conseillé, répartition du budget plafonnée, colis minimum, remboursement."""

import math
import re
from datetime import date

import pytest

from radar import assortiment, cli, commande, paths
from radar.storage import RawStore, make_record

TODAY = date(2026, 12, 4)          # fenêtre de commande du Ramadan ouverte
CFG = {
    "city": "fes", "leader": "casablanca",
    "national": {"fr": "maroc", "ar": "المغرب", "match": "\\bmaroc\\b|المغرب"},
    "city_ar": {}, "city_ar_match": {}, "intents": {"prix": "\\bprix\\b"},
    "saison": [{"id": "ramadan", "label": "Ramadan 2027", "debut": "2027-02-08", "fin": "2027-03-09",
                "prepa_semaines": 10, "commande_semaines": 6},
               {"id": "ete", "label": "Été", "debut": "2027-07-01", "prepa_semaines": 8, "commande_semaines": 4}],
    "famille": [{"id": "cuisine", "label": "Cuisine", "marge": 0.5, "ticket": 150, "sourcing": "fes", "role": "magasin",
                 "saisons": ["ramadan"],
                 "concepts": [{"fr": "theiere"}, {"fr": "plateau"}, {"fr": "nappe de table"}, {"fr": "verres a the"},
                              {"fr": "mug", "saisons": ["ete"]}]}],
    "ecosysteme": [],
}
COUTS = {
    "reglages": {"marge_visee": 0.5},
    "budget": {"ramadan": 10000},
    "produit": {"theiere": {"cout_dh": 60, "colis_min": 6, "prix_concurrent_dh": 110},
                "plateau": {"cout_dh": "90", "colis_min": 4},
                "verres a the": {"cout_dh": "8,5", "colis_min": 24, "marge_visee": "55 %"},
                "dattes en coffret": {"cout_dh": 45, "colis_min": 10, "saisons": ["ramadan"]}},
}


def releve(store):
    data = {"theiere fès": ["theiere fès", "theiere fès prix", "theiere fes medina", "theiere fes cuivre"],
            "plateau fès": ["plateau fès"], "plateau maroc": ["plateau maroc prix", "plateau maroc bois", "plateau maroc cuivre"],
            "nappe de table fès": [], "verres a the maroc": ["verres a the maroc"]}
    recs = [make_record("autocomplete_assortiment", "MA", "suggest_assortment", q["query"], data[q["query"]], q)
            for q in assortiment.plan(CFG) if q["query"] in data]
    store.append("autocomplete_assortiment", recs, date(2026, 11, 30))


def test_prix_conseille_arrondi_au_dessus():
    assert commande.prix_conseille(60, 0.5) == 120
    assert commande.prix_conseille(56, 0.5) == 115
    assert commande.prix_conseille(60, 0.4) == 100          # 60 / 0,6 = 100,000…01 : pas 105
    assert commande.prix_conseille(8, 0.55) == 20
    assert commande.prix_conseille(7, 0.5, arrondi=1) == 14


def test_nombres_ecrits_a_la_francaise():
    assert commande.nombre("1 200 DH") == 1200 and commande.nombre("45,5") == 45.5 and commande.nombre(12) == 12
    assert commande.nombre("1.234,50") == 1234.5
    with pytest.raises(ValueError):
        commande.nombre("abc")
    with pytest.raises(commande.CommandeErreur, match="Budget illisible"):
        commande.lire_budget("quinze mille")
    assert commande.lire_budget("15 000") == 15000


def test_valider_signale_sans_deviner():
    c = commande.valider({"reglages": {"marge_visee": "beaucoup", "inconnu": 1},
                          "produit": {"chapelet": {"cout_dh": "abc"}, "Théière": {"cout_dh": 60, "colis_min": 0},
                                      "verres a the": {"cout_dh": 8, "marge_visee": "55 %"}}})
    assert c["reglages"]["marge_visee"] == 0.5
    assert "chapelet" not in str(list(c["produits"])) and fixe(c["problemes"], "chapelet")
    assert c["produits"]["theiere"]["colis_min"] == 1 and fixe(c["problemes"], "colis_min")
    assert c["produits"]["verre a the"]["marge_visee"] == 0.55
    assert fixe(c["problemes"], "inconnu") and fixe(c["problemes"], "marge_visee")


def fixe(problemes, mot):
    return any(mot in p for p in problemes)


def test_fichier_absent_ou_illisible(tmp_path):
    assert commande.charger_couts(tmp_path / "couts.toml") is None
    bad = tmp_path / "couts.toml"
    bad.write_text("[produit.theiere]\ncout_dh 60\n", encoding="utf-8")
    with pytest.raises(commande.CommandeErreur, match="ligne 2"):
        commande.charger_couts(bad)


def test_modele_generique_lisible_et_vide():
    example = paths.CONFIG_DIR / "couts.example.toml"
    c = commande.charger_couts(example)
    assert c["produits"] == {} and c["problemes"] == [] and c["reglages"]["part_max_autre"] == 0.10
    text = example.read_text(encoding="utf-8")
    uncommented = re.sub(r"(?m)^# (\[produit|cout_dh|colis_min|prix_concurrent|marge_visee|saisons|ramadan)", r"\1", text)
    c = commande.valider(__import__("tomllib").loads(uncommented))
    assert c["problemes"] == [] and set(c["produits"]) == {"theiere", "verre a the", "datte en coffret"}
    assert c["produits"]["datte en coffret"]["saisons"] == ["ramadan"] and c["budget"] == {"ramadan": 15000}


def test_repartition_plafonnee_avec_colis_minimum():
    lignes = [
        {"terme": "a", "poids": 100, "part_max": 0.25, "cout_dh": 50, "colis_min": 6, "prix_conseille_dh": 100},
        {"terme": "b", "poids": 80, "part_max": 0.10, "cout_dh": 20, "colis_min": 10, "prix_conseille_dh": 40},
        {"terme": "c", "poids": 20, "part_max": 0.10, "cout_dh": 400, "colis_min": 5, "prix_conseille_dh": 800},
    ]
    commande.repartir(lignes, 5000)
    a, b, c = lignes
    assert a["montant_dh"] <= 0.25 * 5000 and b["montant_dh"] <= 0.10 * 5000
    assert c["pieces"] == 0 and "colis minimum trop cher" in c["note"]     # 5 × 400 = 2 000 DH > 10 %
    assert sum(l["montant_dh"] for l in lignes) <= 5000
    assert a["pieces_pour_rembourser"] == math.ceil(a["montant_dh"] / 100)


def test_les_colis_arrondis_ne_depassent_jamais_le_budget():
    lignes = [{"terme": t, "poids": w, "part_max": 0.5, "cout_dh": 100, "colis_min": 4, "prix_conseille_dh": 200}
              for t, w in (("a", 90), ("b", 50), ("c", 10))]
    commande.repartir(lignes, 1000)
    assert sum(l["montant_dh"] for l in lignes) <= 1000
    assert lignes[0]["pieces"] >= 4 and lignes[2]["pieces"] == 0 and "retiré" in lignes[2]["note"]


def test_sans_fichier_de_couts_dit_ce_qui_manque(workspace):
    c = commande.preparer(RawStore(workspace / "data"), TODAY, "ramadan", 15000, CFG, None)
    assert "couts.toml" in c["message"] and "cout_dh" in c["message"] and "colis_min" in c["message"]
    assert c["produits"] == ["theiere", "plateau", "nappe de table", "verres a the"]
    assert "Produits de cette saison : theiere" in commande.render(c)


def test_commande_de_saison(workspace):
    store = RawStore(workspace / "data")
    releve(store)
    c = commande.preparer(store, TODAY, "ramadan", 10000, CFG, commande.valider(COUTS))
    lignes = {l["terme"]: l for l in c["lignes"]}
    assert set(lignes) == {"theiere", "plateau", "verres a the", "dattes en coffret"}
    assert c["sans_cout"] == ["nappe de table"]
    assert lignes["theiere"]["part_max"] == 0.25 and lignes["theiere"]["recherche"].startswith("cherché à Fès")
    assert lignes["plateau"]["part_max"] == 0.10 and lignes["dattes en coffret"]["recherche"] == "pas dans le relevé"
    assert lignes["theiere"]["prix_conseille_dh"] == 120 and lignes["theiere"]["comparaison"] == "au-dessus du concurrent"
    assert lignes["verres a the"]["prix_conseille_dh"] == 20
    for l in c["lignes"]:
        assert l["montant_dh"] <= l["part_max"] * 10000 + 1e-6
        assert l["pieces"] == 0 or l["pieces"] >= l["colis_min"]
    assert c["engage_dh"] + c["reserve_dh"] == pytest.approx(10000)
    text = commande.render(c)
    assert "remboursé après" in text and "hypothèse" in text and "Sans coût dans couts.toml : nappe de table" in text


def test_un_produit_qui_se_vend_peut_recevoir_plus(workspace):
    store = RawStore(workspace / "data")
    releve(store)
    ventes = {"plateau": {"pieces_4s": 12, "classe": "réassortir", "reassort_pieces": 20}}
    c = commande.preparer(store, TODAY, "ramadan", 10000, CFG, commande.valider(COUTS), ventes=ventes)
    plateau = next(l for l in c["lignes"] if l["terme"] == "plateau")
    assert plateau["part_max"] == 0.25 and plateau["ventes_4s"] == 12
    assert plateau["pieces"] >= 20 and "réassort 20 pièces" in commande.render(c)


def test_le_reassort_reste_sous_le_plafond():
    ligne = {"terme": "a", "poids": 10, "part_max": 0.10, "cout_dh": 10, "colis_min": 5, "prix_conseille_dh": 20,
             "reassort_pieces": 500}
    commande.repartir([ligne], 1000)
    assert ligne["pieces"] == 10 and ligne["montant_dh"] == 100      # 10 % de 1 000 DH, pas 500 pièces


def test_saison_inconnue_et_sans_budget(workspace):
    store = RawStore(workspace / "data")
    with pytest.raises(commande.CommandeErreur, match="Saison inconnue « noel »"):
        commande.preparer(store, TODAY, "noel", 1000, CFG, None)
    c = commande.preparer(store, TODAY, "ramadan", None, CFG, commande.valider(COUTS))
    assert all(l["pieces"] is None for l in c["lignes"]) and any("Budget non précisé" in a for a in c["avertissements"])


def test_pour_le_plan(workspace):
    store = RawStore(workspace / "data")
    releve(store)
    p = commande.pour_le_plan(store, TODAY, CFG, couts=None)
    assert p["couts"] == "absent" and "couts.toml" in p["message"] and p["saisons"][0]["saison"]["id"] == "ramadan"
    p = commande.pour_le_plan(store, TODAY, CFG, couts=commande.valider(COUTS))
    s = p["saisons"][0]
    assert p["couts"] == "présent" and s["budget_dh"] == 10000 and s["engage_dh"] <= 10000 and p["message"] is None
    assert any("theiere" in line for line in commande.resume(p))
    assert commande.pour_le_plan(store, date(2026, 6, 1), CFG, couts=None)["saisons"] == []


def test_cli_commande(workspace, monkeypatch, capsys):
    monkeypatch.setattr(commande, "aujourdhui", lambda: TODAY)
    assert cli.main(["commande"]) == 0
    assert "radar commande --saison" in capsys.readouterr().out
    assert cli.main(["commande", "--saison", "ramadan", "--budget", "15000"]) == 1
    assert "couts.toml" in capsys.readouterr().out
    assert cli.main(["commande", "--saison", "noel"]) == 2
    assert "Saison inconnue" in capsys.readouterr().err
    (workspace / "config").mkdir()
    (workspace / "config" / "couts.toml").write_text('[produit.theiere]\ncout_dh = 60\ncolis_min = 6\n', encoding="utf-8")
    assert cli.main(["commande", "--saison", "ramadan", "--budget", "15 000"]) == 0
    out = capsys.readouterr().out
    assert "theiere : " in out and "Budget 15" in out
    (workspace / "config" / "couts.toml").write_text("[produit.theiere\n", encoding="utf-8")
    assert cli.main(["commande", "--saison", "ramadan", "--budget", "15000"]) == 2
    assert "illisible à la ligne 1" in capsys.readouterr().err


# ---- revue de la chaîne du magasin (R1)

def test_un_point_suivi_de_trois_chiffres_separe_les_milliers():
    assert commande.nombre("15.000") == 15000 and commande.nombre("1.234.567 DH") == 1234567
    assert commande.nombre("15.5") == 15.5 and commande.nombre("0.500") == 0.5 and commande.nombre("1.234,50") == 1234.5
    assert commande.lire_budget("15.000") == 15000
    assert commande.valider({"budget": {"ramadan": "15.000"}})["budget"]["ramadan"] == 15000


def _cfg_ar():
    fam = {**CFG["famille"][0], "concepts": [{"fr": "theiere", "ar": "براد"}, {"fr": "plateau"},
                                            {"fr": "mug", "saisons": ["ete"]}]}
    return {**CFG, "famille": [fam]}


def _releve_ar(store, cfg):
    data = {"theiere fès": ["theiere fès", "theiere fès prix", "theiere fes medina", "theiere fes cuivre"],
            "mug fès": ["mug fès", "mug fes prix", "mug fes photo"], "mug maroc": ["mug maroc prix"]}
    recs = [make_record("autocomplete_assortiment", "MA", "suggest_assortment", q["query"], data[q["query"]], q)
            for q in assortiment.plan(cfg) if q["query"] in data]
    store.append("autocomplete_assortiment", recs, date(2026, 11, 30))


def test_un_cout_saisi_en_arabe_ou_par_sa_saison_reste_rattache_au_produit_de_la_liste(workspace):
    from datetime import datetime, timezone
    from radar import fiche
    cfg, store = _cfg_ar(), RawStore(workspace / "data")
    _releve_ar(store, cfg)
    couts = commande.valider({"produit": {"براد": {"cout_dh": 60, "colis_min": 6},
                                          "mug": {"cout_dh": 20, "colis_min": 12, "saisons": ["ramadan"]}}})
    c = commande.preparer(store, TODAY, "ramadan", 10000, cfg, couts)
    lignes = {l["terme"]: l for l in c["lignes"]}
    rows = {r["concept"]: r for r in assortiment.table(store, None, cfg, TODAY)}
    assert set(lignes) == {"theiere", "mug"} and c["sans_cout"] == ["plateau"]      # une seule ligne de théière
    assert lignes["theiere"]["poids"] == rows["theiere"]["alignement"] and lignes["theiere"]["cout_dh"] == 60
    assert lignes["theiere"]["recherche"].startswith("cherché à Fès")
    assert lignes["mug"]["concept"] == "mug" and lignes["mug"]["famille"] == "Cuisine"
    assert lignes["mug"]["poids"] == rows["mug"]["alignement"] and lignes["mug"]["recherche"] != "pas dans le relevé"
    assert c["produits"].count("theiere") == 1 and c["produits"].count("mug") == 1
    now = datetime(2026, 12, 4, 9, tzinfo=timezone.utc)
    assert fiche.construire(store, "theiere", hors_ligne=True, now=now, cfg=cfg, couts=couts)["prix"]["cout_dh"] == 60
    # Le même produit saisi deux fois (en français et en arabe) : une ligne, et on le dit.
    deux = commande.valider({"produit": {"theiere": {"cout_dh": 60}, "براد": {"cout_dh": 70}}})
    c = commande.preparer(store, TODAY, "ramadan", 10000, cfg, deux)
    assert [l["terme"] for l in c["lignes"]].count("theiere") == 1
    assert any("براد" in a and "theiere" in a for a in c["avertissements"])


def test_fabrique_a_fes_ne_recoit_pas_la_part_d_un_produit_cherche(workspace):
    rows = [{"concept": "theiere", "famille": "cuisine", "niveau_fes": 3, "niveau_demande_fes": 0, "niveau_maroc": 1,
             "niveau_casablanca": 1, "fes": "installé", "maroc": "à peine", "casablanca": "à peine",
             "verdict": assortiment.VERDICTS[6], "alignement": 30}]
    c = commande.preparer(RawStore(workspace / "data"), TODAY, "ramadan", 10000, CFG, commande.valider(COUTS),
                          ventes={}, rows=rows)
    theiere = next(l for l in c["lignes"] if l["terme"] == "theiere")
    assert theiere["part_max"] == 0.10 and theiere["recherche"].startswith("fabriqué à Fès (provenance)")
