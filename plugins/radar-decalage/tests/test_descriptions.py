"""Descriptions en français des apps et des produits : fichier livré, saisie dans l'espace, export, catégorie App Store."""

import json
import re

import pytest

from radar import cli, descriptions, export, settings
from radar.collectors.apple import parse_lookup
from radar.storage import RawStore, make_record


def test_shipped_descriptions_are_short_french_sentences():
    raw = settings._read_toml(settings.paths.CONFIG_DIR / "descriptions.toml")
    assert raw["apps"] and raw["produits"]
    for section in ("apps", "produits"):
        for key, text in raw[section].items():
            assert 3 <= len(text) <= descriptions.LONGUEUR_MAX, key
            assert "\n" not in text and not re.search(r"https?://|www\.|\+?\d[\d .]{8,}\d", text), key
            assert text[0].isupper() or text[0] in "«", key
    assert all(k.isdigit() for k in raw["apps"])
    # Ce qui n'est pas un produit est dit comme tel.
    assert "pas un produit" in raw["produits"]["gift nifty"] and "pas un produit" in raw["produits"]["يورو"]


def test_workspace_descriptions_complete_and_replace_the_shipped_ones(workspace):
    n = descriptions.noter({"apps": {"123": "Une app de test."}, "produits": {"  Gift  ": "Cadeau, réécrit."}})
    assert n == {"apps": 1, "produits": 1}
    descriptions.noter({"produits": {"plaid polaire": "Couverture douce en polaire."}})
    d = descriptions.charger()
    assert d["apps"]["123"] == "Une app de test." and d["apps"]["6760173601"].startswith("Assistant personnel")
    assert d["produits"]["gift"] == "Cadeau, réécrit." and d["produits"]["plaid polaire"].startswith("Couverture")
    saved = (workspace / "config" / "descriptions.toml").read_text(encoding="utf-8")
    assert saved.startswith("# Descriptions écrites") and '"123" = "Une app de test."' in saved


@pytest.mark.parametrize("data, msg", [
    ([], "Format attendu"), ({"autre": {}}, "Format attendu"), ({"apps": {"abc": "Une app."}}, "Identifiant d'app"),
    ({"produits": {"plaid": ""}}, "Description vide"), ({"produits": {"plaid": "x" * 300}}, "trop longue"),
    ({"produits": {"plaid": "voir https://exemple.fr"}}, "Pas de lien"),
])
def test_bad_descriptions_are_refused_in_french(workspace, data, msg):
    with pytest.raises(descriptions.DescriptionInvalide, match=msg):
        descriptions.noter(data)
    assert not (workspace / "config" / "descriptions.toml").exists()


def test_rows_get_a_description_and_the_app_store_category(tmp_path, workspace):
    store = RawStore(tmp_path / "data")
    from datetime import date
    store.append("apple_lookup", [make_record("apple_lookup", "CN", "availability", "ios:6745890963", 1,
                                              {"version": "1", "genre_id": 6016}),
                                  make_record("apple_lookup", "CN", "availability", "ios:999", 1, {"genre_id": 6008})],
                 date(2026, 12, 7))
    apps = [{"app": "6745890963", "nom": "红果漫剧"}, {"app": "999", "nom": "Inconnue"}, {"app": "1", "nom": "Sans rien"}]
    descriptions.pour_les_apps(apps, store)
    assert apps[0]["description"].startswith("Hongguo Manju") and apps[0]["categorie"] == "Divertissement"
    assert apps[1] == {"app": "999", "nom": "Inconnue", "description": "", "categorie": "Photo et vidéo"}
    assert apps[2]["description"] == apps[2]["categorie"] == ""
    prods = [{"produit": "ثلاجة صغيرة"}, {"produit": "Kayali"}, {"produit": "inconnu"}]
    descriptions.pour_les_produits(prods)
    assert prods[0]["description"] == "Petit réfrigérateur (mini-frigo)."
    assert prods[1]["description"].startswith("Kayali") and prods[2]["description"] == ""


def test_the_collector_keeps_the_app_store_category():
    payload = {"results": [{"trackId": 42, "trackName": "X", "primaryGenreId": 6024, "primaryGenreName": "购物"}]}
    assert parse_lookup(payload)["42"]["genre_id"] == 6024
    assert descriptions.GENRES_FR[6024] == "Shopping"


def test_cli_lists_what_is_missing_and_records_new_descriptions(workspace, capsys, monkeypatch):
    monkeypatch.setattr(export, "apps", lambda store: [
        {"app": "555", "nom": "新应用", "editeur": "Éditeur", "origine": "Chine n°3", "origine_code": "CN"},
        {"app": "6760173601", "nom": "Muse from Meta", "editeur": "Meta", "origine": "Canada n°1", "origine_code": "CA"}])
    monkeypatch.setattr(export, "produits", lambda store: [
        {"produit": "ضالة كيت", "langue": "arabe", "origine": "Maroc", "exemple": "ثمن ضالة كيت"},
        {"produit": "objet mystère", "langue": "français", "origine": "Maroc", "exemple": "prix objet mystère"}])

    class Fiche:
        ok, status, error = True, 200, None

        def json(self):
            return {"results": [{"primaryGenreId": 6018, "description": "一个阅读应用。\n免费。"}]}

    monkeypatch.setattr("radar.fiche._client", lambda store: type("C", (), {"request": lambda self, url: Fiche()})())
    assert cli.main(["descriptions", "--app-store"]) == 0
    out = capsys.readouterr().out
    assert "Sans description : 1 app(s), 1 produit(s)" in out and "555  新应用" in out and "objet mystère" in out
    assert "App Store : 一个阅读应用。 免费。" in out and "Muse from Meta" not in out
    assert cli.main(["descriptions", "--json"]) == 0
    todo = json.loads(capsys.readouterr().out)
    assert [a["id"] for a in todo["apps"]] == ["555"] and [p["nom"] for p in todo["produits"]] == ["objet mystère"]

    f = workspace / "d.json"
    f.write_text(json.dumps({"apps": {"555": "App de lecture de romans."}, "produits": {"objet mystère": "Un objet."}}),
                 encoding="utf-8")
    assert cli.main(["descriptions", "--noter", str(f)]) == 0
    assert "1 app(s), 1 produit(s)" in capsys.readouterr().out
    assert cli.main(["descriptions"]) == 0
    assert "ont une description en français" in capsys.readouterr().out
    assert cli.main(["descriptions", "--toutes"]) == 0
    assert "App de lecture de romans." in capsys.readouterr().out
    f.write_text("{pas du json", encoding="utf-8")
    assert cli.main(["descriptions", "--noter", str(f)]) == 2
    assert "JSON illisible" in capsys.readouterr().err
