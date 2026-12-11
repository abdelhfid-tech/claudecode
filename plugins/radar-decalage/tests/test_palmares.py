"""Palmarès Amazon.fr contre Jumia : listes notées à la main, rapprochement des produits, verdicts, plan, tableau."""

import json
from datetime import date, datetime, timedelta, timezone

import pytest

from radar import cli, palmares, semaine
from radar.storage import RawStore

NOW = datetime(2026, 12, 7, 9, 30, tzinfo=timezone.utc)
TODAY = NOW.date()
AMAZON_MAISON = ["bougie parfumée", "plaid polaire", "diffuseur huiles essentielles", "lampe de chevet tactile",
                 "organisateur de tiroir", "couverture chauffante", "boîtes de rangement", "tapis de bain",
                 "horloge murale", "miroir rond"]
JUMIA_MAISON = ["Organisateur tiroir", "Tapis de bain antidérapant", "Couverture chauffante électrique",
                "Rideaux occultants", "Bougies", "Horloge murale", "Draps housse 160x200", "Lampe de chevet",
                "Set de couteaux", "Plaid"]


def test_a_pasted_list_keeps_short_names_in_order():
    pasted = """1. Bougie parfumée | Grande jarre - 24,90 €
    #2 Plaid polaire 150x200 – gris
    3) Diffuseur d'huiles essentielles 19,99 €
    // ligne de commentaire

    4 Bougies parfumées
    5e Lampe de chevet tactile 129 DH"""
    assert palmares.lire_liste(pasted) == ["Bougie parfumée", "Plaid polaire 150x200", "Diffuseur d'huiles essentielles",
                                           "Lampe de chevet tactile"]       # « Bougies parfumées » : doublon du n° 1
    assert palmares.lire_liste("plaid, bougie ; miroir") == ["plaid", "bougie", "miroir"]
    noms = [f"produit {a}{b}" for a in "abcdef" for b in "ghijklmnop"]
    assert len(palmares.lire_liste(", ".join(noms), maxi=30)) == 30
    assert palmares.lire_liste("produit 1, produit 2") == ["produit 1"]       # même produit, autre conditionnement


def test_two_names_are_the_same_product_when_most_words_match():
    m = palmares.mots
    assert m("Les Bougies parfumées 200 ml") == {"bougie", "parfumee"}
    assert palmares.meme_produit(m("bougie parfumée"), m("Bougies"))
    assert palmares.meme_produit(m("organisateur de tiroir"), m("Organisateur tiroir"))
    assert palmares.meme_produit(m("couverture chauffante"), m("Couverture chauffante électrique"))
    assert not palmares.meme_produit(m("sérum vitamine c"), m("sérum acide hyaluronique"))
    assert not palmares.meme_produit(m("diffuseur huiles essentielles"), m("huile d'argan"))
    assert not palmares.meme_produit(m(""), m("plaid"))


def noted(tmp_path, jumia_days_ago=0):
    store = RawStore(tmp_path / "data")
    cfg = palmares.config()
    palmares.noter(store, "amazon", "maison", AMAZON_MAISON, NOW, cfg)
    palmares.noter(store, "jumia", "maison", JUMIA_MAISON, NOW - timedelta(days=jumia_days_ago), cfg)
    palmares.noter(store, "amazon", "beaute", ["sérum vitamine c", "crème solaire"], NOW, cfg)
    return store, cfg


def test_verdicts_compare_amazon_with_jumia(tmp_path):
    store, cfg = noted(tmp_path)
    rows = {r["produit"]: r for r in palmares.comparer(palmares.listes(store, TODAY), cfg)}
    assert {p for p, r in rows.items() if r["verdict"] == palmares.PISTE} == {
        "diffuseur huiles essentielles", "boîtes de rangement", "miroir rond"}
    assert rows["plaid polaire"]["verdict"] == palmares.EN_AVANCE and rows["plaid polaire"]["rang_jumia"] == 10
    assert rows["bougie parfumée"]["verdict"] == palmares.DEJA and rows["bougie parfumée"]["produit_jumia"] == "Bougies"
    assert {p for p, r in rows.items() if r["verdict"] == palmares.MAROC} == {
        "Rideaux occultants", "Draps housse 160x200", "Set de couteaux"}
    # Sans palmarès Jumia pour la beauté, rien n'est une piste : on attend la liste.
    assert rows["sérum vitamine c"]["verdict"] == palmares.ATTENTE


def test_a_new_list_replaces_the_previous_one_for_that_site_and_rayon(tmp_path):
    store, cfg = noted(tmp_path)
    palmares.noter(store, "amazon", "maison", ["miroir rond", "plaid"], NOW + timedelta(minutes=5), cfg)
    later = palmares.listes(store, TODAY)
    assert [p["produit"] for p in later[("amazon", "maison")]["produits"]] == ["miroir rond", "plaid"]
    assert len(later[("jumia", "maison")]["produits"]) == 10                 # l'autre site garde sa liste
    # Le relevé reste daté : vu au 6 décembre, il n'y avait rien.
    assert palmares.listes(store, TODAY - timedelta(days=1)) == {}


def test_plan_and_dashboard_rows(tmp_path):
    store, cfg = noted(tmp_path, jumia_days_ago=20)
    plan = palmares.pour_le_plan(store, TODAY, cfg=None)
    assert plan["releve"] == "2026-12-07" and plan["ancien"] and not plan["a_jour"]
    assert [p["produit"] for p in plan["pistes"]] == ["diffuseur huiles essentielles", "boîtes de rangement", "miroir rond"]
    assert plan["en_avance"][0]["produit"] == "plaid polaire"
    assert plan["manque"] == ["Beauté (Jumia Maroc)", "Cadeaux (Amazon.fr, Jumia Maroc)"]

    rows = palmares.pour_le_tableau(store, TODAY)
    assert all(set(r) == set(palmares.COLONNES) for r in rows)
    rayons = [r for r in rows if r["genre"] == "rayon"]
    assert [r["categorie"] for r in rayons] == ["maison", "beaute", "cadeaux"]
    assert rayons[0]["ancien"] == "oui" and rayons[0]["releve_jumia"] == "2026-11-17"
    assert "à relever : Amazon.fr, Jumia Maroc" in rayons[2]["detail"] and rayons[2]["ou_amazon"]
    produits = [r for r in rows if r["genre"] == "produit"]
    assert produits[0]["verdict"] == palmares.PISTE and produits[0]["rang_jumia"] == ""
    assert json.dumps(rows, ensure_ascii=False)                              # sérialisable tel quel


def test_monday_plan_shows_the_palmares_and_asks_for_the_hand_survey(tmp_path, monkeypatch):
    monkeypatch.setenv("RADAR_WORKSPACE", str(tmp_path))
    store, _ = noted(tmp_path)
    vue = {"palmares": palmares.pour_le_plan(store, TODAY)}
    line = semaine._ligne_palmares(vue["palmares"])
    assert line.startswith("Palmarès Amazon.fr contre Jumia (relevé du")
    assert "pistes, en tête en France et absentes de Jumia : diffuseur huiles essentielles" in line
    assert "en avance en France : plaid polaire" in line
    calme = {"releve": True, "age_releve_jours": 0, "vision": vue}
    todo = [a["action"] for a in semaine.actions(calme, TODAY)]
    assert semaine.action_a_la_main(vue["palmares"]["rayons"]) in todo       # listes à compléter : relevé complet
    assert any(a.startswith("demander un prix d'achat pour diffuseur huiles essentielles") for a in todo)
    a_jour = {**calme, "vision": {"palmares": {**vue["palmares"], "a_jour": True, "pistes": []}}}
    assert semaine.ACTION_TIKTOK in [a["action"] for a in semaine.actions(a_jour, TODAY)]
    assert "aucune liste notée" in semaine._ligne_palmares({"releve": None})


def test_cli_palmares(workspace, capsys):
    assert cli.main(["palmares"]) == 0
    assert "Aucun palmarès noté" in capsys.readouterr().out
    assert cli.main(["palmares", "--rayons"]) == 0
    assert "Beauté (beaute)" in capsys.readouterr().out
    assert cli.main(["palmares", "Amazon.fr", "Maison", ", ".join(AMAZON_MAISON)]) == 0
    out = capsys.readouterr().out
    assert "10 produits notés pour Amazon.fr, rayon Maison" in out and "radar palmares jumia maison" in out
    assert cli.main(["palmares", "jumia", "beauté", "sérum"]) == 0
    assert "Conseil : notez les 10 premiers" in capsys.readouterr().out
    assert cli.main(["palmares", "jumia", "maison", ", ".join(JUMIA_MAISON)]) == 0
    assert "Comparaison : radar palmares" in capsys.readouterr().out
    assert cli.main(["palmares"]) == 0
    out = capsys.readouterr().out
    assert "Pistes (en tête sur Amazon.fr, absentes de Jumia) : diffuseur huiles essentielles (3e en France)" in out
    assert "plaid polaire (2e en France, 10e sur Jumia)" in out
    assert cli.main(["palmares", "--json"]) == 0
    assert any(r["verdict"] == "piste" for r in json.loads(capsys.readouterr().out))
    for argv, msg in [(["palmares", "ebay", "maison", "x"], "Site « ebay » inconnu"),
                      (["palmares", "amazon", "salon", "plaid"], "Rayon « salon » inconnu"),
                      (["palmares", "amazon"], "Donnez le rayon"),
                      (["palmares", "amazon", "maison"], "Écrivez la liste"),
                      (["palmares", "amazon", "maison", "x"], "Liste vide")]:
        assert cli.main(argv) == 2
        assert msg in capsys.readouterr().err


@pytest.mark.parametrize("rayon", ["maison", "beaute", "cadeaux"])
def test_each_rayon_says_where_to_look_on_both_sites(rayon):
    r = palmares.config()["rayons"][rayon]
    assert r["amazon"].startswith("Meilleures ventes d'Amazon.fr") and r["jumia"].startswith("Jumia Maroc")


def _base_de_suivi():
    """La réponse de suivi.tout() (page Suivi, base Supabase) : la dernière liste de chaque site et rayon."""
    lignes = [{"id": i, "site": "amazon", "rayon": "maison", "rang": i, "produit": p, "releve_le": "2026-12-06",
               "saisi_le": "2026-12-07T08:12:40.511822+00:00"} for i, p in enumerate(AMAZON_MAISON, start=1)]
    lignes += [{"id": 100 + i, "site": "jumia", "rayon": "maison", "rang": i, "produit": p, "releve_le": "2026-12-07",
                "saisi_le": "2026-12-07T08:20:03.004+00:00"} for i, p in enumerate(reversed(JUMIA_MAISON), start=1)]
    return {"pistes": [], "journal": [], "appels": [], "ventes": [], "palmares": lignes, "lu_le": "2026-12-07T09:00:00+00:00"}


def test_lists_from_the_tracking_base_are_imported_once(tmp_path):
    store, cfg = RawStore(tmp_path / "data"), palmares.config()
    data = _base_de_suivi()
    data["palmares"].sort(key=lambda r: -r["rang"])                     # l'ordre des lignes ne compte pas
    assert palmares.importer(store, data, cfg) == {"listes": 2, "deja": 0, "produits": 20}
    assert palmares.importer(store, data, cfg) == {"listes": 0, "deja": 2, "produits": 0}
    ls = palmares.listes(store, TODAY)
    assert [p["produit"] for p in ls[("amazon", "maison")]["produits"]] == AMAZON_MAISON
    assert ls[("amazon", "maison")]["jour"] == date(2026, 12, 6)          # le jour du relevé, pas celui de la saisie
    assert ls[("jumia", "maison")]["produits"][0]["produit"] == "Plaid"
    # Une liste plus récente notée dans la page remplace la précédente ; la copie complète passe aussi.
    data["palmares"] = [dict(r, saisi_le="2026-12-07T10:00:00Z", produit=r["produit"].upper())
                        for r in data["palmares"] if r["site"] == "amazon"] + data["palmares"]
    assert palmares.importer(store, data["palmares"], cfg) == {"listes": 1, "deja": 2, "produits": 10}
    assert palmares.listes(store, TODAY)[("amazon", "maison")]["produits"][0]["produit"] == "BOUGIE PARFUMÉE"


def test_cli_palmares_importer(workspace, capsys):
    f = workspace / "suivi.json"
    f.write_text(json.dumps(_base_de_suivi()), encoding="utf-8")
    assert cli.main(["palmares", "--importer", str(f)]) == 0
    assert "2 listes reprises de la base de suivi (20 produits). Comparaison : radar palmares" in capsys.readouterr().out
    assert cli.main(["palmares", "--importer", str(f), "--json"]) == 0
    assert json.loads(capsys.readouterr().out) == {"listes": 0, "deja": 2, "produits": 0}
    f.write_text('{"palmares": [{"site": "ebay", "rayon": "maison", "rang": 1, "produit": "x", "saisi_le": "2026-12-07T08:00:00Z"}]}',
                 encoding="utf-8")
    assert cli.main(["palmares", "--importer", str(f)]) == 2
    assert "Site « ebay » inconnu" in capsys.readouterr().err
    f.write_text("pas du json", encoding="utf-8")
    assert cli.main(["palmares", "--importer", str(f)]) == 2
    assert "Fichier JSON illisible" in capsys.readouterr().err
    assert cli.main(["palmares", "--importer", str(workspace / "absent.json")]) == 2
    assert "Fichier introuvable" in capsys.readouterr().err
