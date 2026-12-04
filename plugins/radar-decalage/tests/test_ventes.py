"""Ventes : import d'un export de caisse ou d'un tableur, puis croisement avec le relevé."""

import json
from datetime import date, datetime, timedelta, timezone

import pytest

from radar import cli, commande, paths, ventes
from radar.storage import RawStore

TODAY = date(2026, 12, 4)
CFG = {
    "famille": [
        {"id": "cuisine", "label": "Cuisine", "concepts": [{"fr": "theiere", "ar": "براد"}, {"fr": "plateau"}]},
        {"id": "nuit", "label": "Nuit", "concepts": [{"fr": "plaid"}]},
        {"id": "caisse", "label": "Caisse", "impulsion": True, "concepts": [{"fr": "bonbons"}, {"fr": "porte cle"}]},
    ],
}
RELEVE = [  # lignes de assortiment.table(), réduites aux champs lus
    {"concept": "theiere", "famille": "cuisine", "niveau_fes": 3, "niveau_maroc": 3, "fes": "installé", "maroc": "installé"},
    {"concept": "plateau", "famille": "cuisine", "niveau_fes": 1, "niveau_maroc": 1, "fes": "à peine", "maroc": "à peine"},
    {"concept": "plaid", "famille": "nuit", "niveau_fes": 0, "niveau_maroc": 2, "fes": "absent", "maroc": "en train d'arriver"},
    {"concept": "bonbons", "famille": "caisse", "niveau_fes": 0, "niveau_maroc": 0, "fes": "absent", "maroc": "absent"},
    {"concept": "porte-cle", "famille": "caisse", "niveau_fes": 0, "niveau_maroc": 0, "fes": "absent", "maroc": "absent"},
]


def vente(jours_avant, produit, q, prix=None, canal="magasin", stock=None, famille=""):
    return {"date": TODAY - timedelta(days=jours_avant), "produit": produit, "famille": famille, "quantite": float(q),
            "prix_dh": prix, "canal": canal, "stock": stock, "fichier": ""}


def test_lecture_d_un_export_a_la_francaise(tmp_path):
    f = tmp_path / "caisse.csv"
    f.write_bytes(("\ufeffDate;Article;Qté;Prix unitaire (DH);Canal;Stock\n"
                   "20/11/2026;Théière;2;120;Magasin;\n"
                   "21/11/2026;plaid;1;179,90;WhatsApp;\n"
                   "32/13/2026;plaid;1;;;\n"
                   "22/11/2026;plaid;deux;;;\n"
                   "23/11/2026;;3;;;\n"
                   "\n"
                   "2026-11-24;bonbons;;;;40\n").encode("utf-8"))
    ok, rejets = ventes.lire_csv(f)
    assert [(r["date"], r["produit"], r["quantite"], r["canal"]) for r in ok] == [
        (date(2026, 11, 20), "Théière", 2, "magasin"), (date(2026, 11, 21), "plaid", 1, "en_ligne"),
        (date(2026, 11, 24), "bonbons", 0, "magasin")]
    assert ok[1]["prix_dh"] == 179.9 and ok[2]["stock"] == 40
    assert [(r["ligne"], r["raison"].split(" ")[0]) for r in rejets] == [(4, "date"), (5, "quantité"), (6, "produit")]


def test_colonnes_manquantes_ou_fichier_absent(tmp_path):
    f = tmp_path / "x.csv"
    f.write_text("jour,article\n2026-11-20,theiere\n", encoding="utf-8")
    with pytest.raises(ventes.VentesErreur, match="Colonnes attendues"):
        ventes.lire_csv(f)
    with pytest.raises(ventes.VentesErreur, match="introuvable"):
        ventes.lire_csv(tmp_path / "absent.csv")


def test_fichiers_abimes_messages_en_francais(workspace, tmp_path, monkeypatch, capsys):
    f = tmp_path / "pas-un-csv.csv"      # un champ démesuré : le module csv refuse le fichier
    f.write_bytes(b'date;produit;quantite\n2026-11-20;"' + b"a" * 200_000 + b'";2\n')
    with pytest.raises(ventes.VentesErreur, match="CSV lisible"):
        ventes.lire_csv(f)
    (workspace / "ventes").mkdir()
    (workspace / "ventes" / "ventes.csv").write_bytes(b"date,produit\n\xff\xfe\x00")
    monkeypatch.setattr(ventes, "maintenant", lambda: datetime(2026, 12, 4, tzinfo=timezone.utc))
    assert cli.main(["ventes"]) == 2
    assert "abîmé" in capsys.readouterr().err
    plan = ventes.pour_le_plan(RawStore(workspace / "data"), TODAY, cfg=CFG)
    assert "abîmé" in plan["message"] and plan["reassortir"] == []


def test_importer_remplace_les_memes_jours_et_canal(workspace, tmp_path):
    dossier = workspace / "ventes"
    a = tmp_path / "a.csv"
    a.write_text("date,produit,quantite,canal\n2026-11-20,theiere,2,magasin\n2026-11-21,theiere,3,magasin\n", encoding="utf-8")
    b = tmp_path / "b.csv"
    b.write_text("date,produit,quantite,canal\n2026-11-20,theiere,5,magasin\n2026-11-20,theiere,1,en ligne\n", encoding="utf-8")
    now = datetime(2026, 12, 4, 9, tzinfo=timezone.utc)
    r = ventes.importer(a, dossier, now)
    assert r["importees"] == 2 and r["remplacees"] == 0
    r = ventes.importer(b, dossier, now)
    assert r["remplacees"] == 1           # le 20 novembre en magasin est remplacé, le 21 est gardé
    rows = ventes.charger(dossier)
    assert sorted((x["date"].day, x["canal"], x["quantite"]) for x in rows) == [
        (20, "en_ligne", 1), (20, "magasin", 5), (21, "magasin", 3)]
    ventes.importer(b, dossier, now)       # réimporter le même fichier ne compte rien deux fois
    assert sum(x["quantite"] for x in ventes.charger(dossier)) == 9
    assert len(list((dossier / "imports").iterdir())) == 3
    assert not (paths.PLUGIN_ROOT / "ventes").exists()


def test_croisement_avec_le_releve():
    rows = ([vente(d, "theiere", q, 120) for d, q in ((25, 1), (18, 1), (10, 4), (3, 4))]
            + [vente(2, "theiere", 0, stock=3)]
            + [vente(5, "plaid", 1, 180)]
            + [vente(d, "bonbons", 10, 5) for d in (2, 9, 16)]
            + [vente(50, "vase ceramique", 2, 90)]
            + [vente(4, "Porte-clés", 1, 15)])
    t = ventes.analyser(rows, TODAY, RELEVE, CFG)
    p = {x["produit"]: x for x in t["produits"]}
    assert p["theiere"]["classe"] == "réassortir" and p["theiere"]["pieces_4s"] == 10
    assert p["theiere"]["tendance"] == "en hausse" and p["theiere"]["reassort_pieces"] == 7    # 10 vendues, 3 en stock
    assert p["theiere"]["ca_4s_dh"] == 1200 and p["theiere"]["semaines_de_stock"] == 1.2
    assert p["plaid"]["classe"] == "revoir prix ou place" and p["plaid"]["recherche"].startswith("cherché au Maroc")
    assert p["bonbons"]["classe"] == "impulsion à garder"
    assert p["vase ceramique"]["classe"] == "à sortir" and p["vase ceramique"]["recherche"] == "pas dans le relevé"
    assert p["porte cle"]["classe"] == "à surveiller"            # « Porte-clés » rattaché au produit de la liste
    assert [x["classe"] for x in t["produits"]] == sorted((x["classe"] for x in t["produits"]), key=ventes.CLASSES.index)
    text = ventes.render(t)
    assert "Réassortir" in text and "réassortir 7 pièces" in text and "À sortir" in text


def test_pas_de_sortie_sans_6_semaines_d_historique():
    t = ventes.analyser([vente(30, "plaid", 1), vente(2, "theiere", 1)], TODAY, RELEVE, CFG)
    assert all(x["classe"] != "à sortir" for x in t["produits"])
    assert any("Moins de 6 semaines" in a for a in t["avertissements"])


def test_vente_par_famille_et_lignes_futures():
    rows = [vente(3, "", 12, famille="Caisse"), vente(-2, "theiere", 5)]
    t = ventes.analyser(rows, TODAY, RELEVE, CFG)
    assert [x["cle"] for x in t["produits"]] == ["famille:caisse"]
    assert t["produits"][0]["classe"] == "impulsion à garder" and t["produits"][0]["recherche"].startswith("achat d'impulsion")
    assert any("après le 2026-12-04" in a for a in t["avertissements"])


def test_modele_d_exemple_s_importe_sans_rejet():
    ok, rejets = ventes.lire_csv(paths.CONFIG_DIR / "ventes.example.csv")
    assert rejets == [] and len(ok) == 12


def test_pour_le_plan_et_commande(workspace, tmp_path):
    store = RawStore(workspace / "data")
    p = ventes.pour_le_plan(store, TODAY, cfg=CFG)
    assert p["message"].startswith("Aucune vente") and p["reassortir"] == [] and ventes.resume(p) == [p["message"]]
    f = tmp_path / "v.csv"
    f.write_text("date;produit;quantite\n2026-11-20;bonbons;8\n2026-12-01;bonbons;6\n", encoding="utf-8")
    ventes.importer(f, now=datetime(2026, 12, 4, tzinfo=timezone.utc))
    p = ventes.pour_le_plan(store, TODAY, cfg=CFG)
    assert p["impulsion_a_garder"][0]["produit"] == "bonbons" and p["message"] is None
    assert ventes.resume(p) == ["Achat d'impulsion, à garder : bonbons"]
    assert ventes.resume_par_cle(store, TODAY, cfg=CFG)["bonbon"]["classe"] == "impulsion à garder"
    assert commande._ventes(store, TODAY, CFG)["bonbon"]["pieces_4s"] == 14


def test_cli_ventes(workspace, monkeypatch, capsys, tmp_path):
    monkeypatch.setattr(ventes, "maintenant", lambda: datetime(2026, 12, 4, 9, tzinfo=timezone.utc))
    assert cli.main(["ventes"]) == 0
    assert "Aucune vente enregistrée" in capsys.readouterr().out
    assert cli.main(["ventes", "--importer", str(tmp_path / "absent.csv")]) == 2
    assert "Fichier introuvable" in capsys.readouterr().err
    f = tmp_path / "v.csv"
    f.write_text("date;produit;quantite\n2026-11-20;theiere;3\n2026-11-21;theiere;trois\n", encoding="utf-8")
    assert cli.main(["ventes", "--importer", str(f)]) == 1       # une ligne refusée : signalée
    out = capsys.readouterr().out
    assert "1 ligne(s) importée(s)" in out and "ligne 3 : quantité illisible « trois »" in out
    assert (workspace / "ventes" / "ventes.csv").exists()
    assert cli.main(["ventes", "--json"]) == 0
    assert json.loads(capsys.readouterr().out)["produits"][0]["produit"] == "theiere"


# ---- revue de la chaîne du magasin (R1)

def test_un_inventaire_n_efface_pas_les_ventes_du_meme_jour(workspace, tmp_path):
    dossier = workspace / "ventes"
    now = datetime(2026, 12, 4, 9, tzinfo=timezone.utc)
    caisse = tmp_path / "caisse.csv"
    caisse.write_text("date,produit,quantite,canal\n2026-11-20,theiere,2,magasin\n2026-11-20,plaid,1,magasin\n",
                      encoding="utf-8")
    inventaire = tmp_path / "inventaire.csv"
    inventaire.write_text("date,produit,stock\n2026-11-20,theiere,7\n", encoding="utf-8")
    ventes.importer(caisse, dossier, now)
    r = ventes.importer(inventaire, dossier, now)
    assert r["remplacees"] == 0
    rows = sorted((x["produit"], x["quantite"], x["stock"]) for x in ventes.charger(dossier))
    assert rows == [("plaid", 1, None), ("theiere", 0, 7), ("theiere", 2, None)]
    # Un export de caisse corrigé pour la théière ne touche ni le plaid ni l'inventaire.
    corrige = tmp_path / "corrige.csv"
    corrige.write_text("date,produit,quantite,canal\n2026-11-20,Théière,3,magasin\n", encoding="utf-8")
    assert ventes.importer(corrige, dossier, now)["remplacees"] == 1
    rows = sorted((x["produit"], x["quantite"], x["stock"]) for x in ventes.charger(dossier))
    assert rows == [("Théière", 3, None), ("plaid", 1, None), ("theiere", 0, 7)]
    ventes.importer(inventaire, dossier, now)            # le même inventaire deux fois : une seule note
    assert sum(x["stock"] is not None for x in ventes.charger(dossier)) == 1


def test_le_stock_note_baisse_avec_les_ventes_suivantes():
    rows = ([vente(20, "theiere", 0, stock=12)]
            + [vente(d, "theiere", q, 120) for d, q in ((15, 3), (8, 4), (2, 3))])
    p = {x["produit"]: x for x in ventes.analyser(rows, TODAY, RELEVE, CFG)["produits"]}
    assert p["theiere"]["stock"] == 2 and p["theiere"]["stock_note"] == 12            # 12 notées − 10 vendues
    assert p["theiere"]["stock_date"] == (TODAY - timedelta(days=20)).isoformat()
    assert p["theiere"]["classe"] == "réassortir" and p["theiere"]["reassort_pieces"] == 8
    # Assez de stock : pas de « réassortir 0 pièces ».
    rows = [vente(3, "theiere", 0, stock=40)] + [vente(d, "theiere", q, 120) for d, q in ((10, 4), (5, 4))]
    p = {x["produit"]: x for x in ventes.analyser(rows, TODAY, RELEVE, CFG)["produits"]}
    assert p["theiere"]["classe"] == "à surveiller" and p["theiere"]["reassort_pieces"] is None
    assert "stock suffisant" in p["theiere"]["conseil"] and p["theiere"]["vendu"]
    assert "réassortir 0" not in ventes.render(ventes.analyser(rows, TODAY, RELEVE, CFG))


def test_fabrique_a_fes_n_est_pas_cherche_a_fes(workspace):
    releve = RELEVE + [{"concept": "babouche", "famille": "cuisine", "niveau_fes": 3, "niveau_demande_fes": 0,
                        "niveau_maroc": 1, "niveau_casablanca": 1, "fes": "installé", "maroc": "à peine",
                        "casablanca": "à peine", "verdict": "Fabriqué à Fès : fournisseurs et tourisme",
                        "alignement": 30}]
    cfg = {"famille": [{**CFG["famille"][0], "concepts": CFG["famille"][0]["concepts"] + [{"fr": "babouche"}]}]
           + CFG["famille"][1:]}
    rows = [vente(d, "babouche", 2, 150) for d in (3, 10, 17)]
    p = {x["produit"]: x for x in ventes.analyser(rows, TODAY, releve, cfg)["produits"]}
    assert p["babouche"]["cherche"] is False and p["babouche"]["recherche"].startswith("fabriqué à Fès (provenance)")
    assert p["babouche"]["classe"] == "impulsion à garder"
    assert commande._recherche(releve[-1]).startswith("fabriqué à Fès (provenance)")
