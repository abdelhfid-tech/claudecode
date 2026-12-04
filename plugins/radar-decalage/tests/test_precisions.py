"""Lecture des suggestions « sujet + lieu » : précisions, vides, autres sens, non mesuré (lot B)."""

import re
from datetime import date

from radar import assortiment
from radar.precisions import classify, is_empty, norm_u, residual
from radar.storage import RawStore, make_record

FES = re.compile(r"\bfes\b|(?<!\w)[وبل]?فاس(?!\w)")


def test_reading_of_a_query_separates_each_kind_of_suggestion():
    lec = classify("vaisselle", "vaisselle fès",
                   ["vaisselle fès", "vaisselle fes maroc", "fes vaisselle", "lave vaisselle fes", "vaisselle fes prix",
                    "vaisselle festival", "assiette fes"],
                   FES, sauf=re.compile(r"\blave\b"))
    assert lec.nues == ["vaisselle fès"] and lec.vides == ["vaisselle fes maroc", "fes vaisselle"]
    assert lec.precisions == ["vaisselle fes prix"] and lec.ecartees == [("lave vaisselle fes", "autre sens du mot")]
    assert lec.niveau == 2 and lec.mesuree
    assert lec.autres == ["vaisselle festival", "assiette fes"]


def test_a_query_without_any_suggestion_naming_the_place_is_not_measured():
    assert not classify("shampoing", "شامبو فاس", ["شامبو فاست", "شامبو فاست كير"], FES).mesuree
    assert not classify("plaid", "plaid fès", [], FES).mesuree
    absent = classify("jeux educatifs", "jeux educatifs fès", ["jeux enfant fes"], FES)
    assert absent.mesuree and absent.niveau == 0                    # Google répond pour Fès, pas pour ce produit


def test_empty_precisions_ignore_order_filler_words_and_plurals():
    assert is_empty("fes chatgpt", "chatgpt fes") and is_empty("matcha fes maroc", "matcha fes")
    assert is_empty("verre a the casa", "verres a the casa")
    assert not is_empty("running club fes", "run club fes")


def test_residual_keeps_what_people_add_to_the_subject():
    assert residual("cadeau anniversaire", "livraison cadeau anniversaire casablanca") == "livraison casablanca"
    assert norm_u("Théière Marocaine — Fès") == "theiere marocaine fes"


def test_precisions_command_shows_kept_and_dropped_suggestions(workspace, capsys, monkeypatch):
    from radar.cli import main
    store = RawStore(workspace / "data")
    cfg = assortiment.load_config()
    q = next(e for e in assortiment.concept_entries(cfg) if e["concept"] == "plateau" and e["place"] == "fes")
    store.append("autocomplete_assortiment", [make_record("autocomplete_assortiment", "MA", "suggest_assortment",
                                                          q["query"], ["plateau fes", "plateau bureau fès"], q)], date(2026, 12, 3))
    assert main(["precisions", "plateau", "--lieu", "fes"]) == 0
    out = capsys.readouterr().out
    assert "- plateau bureau fès  (autre sens du mot)" in out and "= recherche nue" in out
    assert main(["precisions", "inconnu"]) == 1


def test_arabic_spellings_with_heh_or_alef_maqsura_and_tatweel_count_for_the_subject():
    # « سلة » s'écrit aussi « سله » ; la tatweel (« ســلة ») ne change pas le mot. Sans ça : faux « absent ».
    lec = classify("سلة", "سلة فاس", ["فاس سله", "سله فاس ثمن", "ســلة فاس"], FES)
    assert lec.nues == ["ســلة فاس"] and lec.vides == ["فاس سله"] and lec.precisions == ["سله فاس ثمن"]
    assert lec.niveau == 2
    assert classify("مقهى", "مقهى فاس", ["مقهي فاس جديد"], FES).precisions == ["مقهي فاس جديد"]
    assert residual("سلة", "سله فاس ثمن") == "فاس ثمن"
    assert norm_u("هدية") == "هدية"        # la ة reste : les motifs de la configuration l'écrivent
    from radar import fiche
    assert fiche.cle("سلة") == fiche.cle("سله") and fiche.cle("مقهى") == fiche.cle("مقهي")
    assert fiche.precision_vide("فاس سله", "سلة فاس")
