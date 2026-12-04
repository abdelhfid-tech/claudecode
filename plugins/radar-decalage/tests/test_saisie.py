"""Saisie des repérages faits à la main : relevé daté, liste collée, suivis du lundi."""

import json
from datetime import date, datetime, timezone

import pytest

from radar import assortiment, cli, saisie
from radar.storage import RawStore

NOW = datetime(2026, 12, 7, 9, 30, tzinfo=timezone.utc)

PASTE = """Rank\tHashtag\tPosts\tViews
1\t#cleantok\t2.3M Posts\t1.1B
2\t#PyjamaSatin\t12K\thttps://www.tiktok.com/tag/pyjamasatin
3.  Matcha glacé  45K posts
3 ingredient cookies
#cleantok
https://www.tiktok.com/@compte/video/123  ;  Coffret naissance personnalisé ; 1,234
// ligne de commentaire

12 345
"""


def test_spotted_validates_in_french():
    it = saisie.spotted("  Pyjama   satin ", "TikTok", "fr", "https://www.tiktok.com/x", None, {"ar": " بيجامة ", "xx": "?"})
    assert it == {"id": "pyjama-satin", "titre": "Pyjama satin", "origine": "tiktok", "zone": "FR",
                  "lien": "https://www.tiktok.com/x", "note": None, "termes": {"ar": "بيجامة"}}
    for args, msg in [(("",), "Titre vide"), (("##",), "Titre vide"), (("x", "snapchat"), "Origine « snapchat » inconnue"),
                      (("x", "tiktok", "Maroc"), "Zone « MAROC » illisible"),
                      (("x", "tiktok", "MA", "www.site.ma"), "doit commencer par http")]:
        with pytest.raises(saisie.SaisieInvalide, match=msg):
            saisie.spotted(*args)


def test_slug_and_term():
    assert saisie.slug("#PyjamaSatin") == "pyjamasatin"
    assert saisie.slug("Matcha glacé !") == "matcha-glace"
    assert saisie.slug("ماتشا مثلج") == "ماتشا-مثلج"
    assert saisie.term_of("#Matcha  Glacé") == "matcha glacé"


def test_parse_list_reads_a_pasted_export():
    rows = saisie.parse_list(PASTE)
    assert [r["titre"] for r in rows] == ["#cleantok", "#PyjamaSatin", "Matcha glacé", "3 ingredient cookies",
                                          "Coffret naissance personnalisé"]
    assert rows[1]["lien"] == "https://www.tiktok.com/tag/pyjamasatin"
    assert rows[4]["lien"] == "https://www.tiktok.com/@compte/video/123"
    assert saisie.parse_list("\n\nRank;Hashtag;Posts\n") == []


def test_record_writes_a_dated_manual_record_and_skips_same_day_duplicates(tmp_path):
    store = RawStore(tmp_path)
    a = saisie.spotted("Pyjama satin", "instagram", "MA", note="vu chez trois comptes")
    added, dup = saisie.record(store, [a, saisie.spotted("pyjama  SATIN")], NOW)
    assert [x["id"] for x in added] == ["pyjama-satin"] and len(dup) == 1
    added, dup = saisie.record(store, [a], NOW)
    assert added == [] and len(dup) == 1
    [rec] = list(store.read("manuel", NOW.date()))
    assert rec["source"] == "manuel" and rec["kind"] == "observation" and rec["zone"] == "MA"
    assert rec["key"] == "reperage:pyjama-satin" and rec["value"] == "Pyjama satin" and rec["ts"] == "2026-12-07T09:30:00Z"
    assert rec["meta"]["origine"] == "instagram" and rec["meta"]["note"] == "vu chez trois comptes"
    # Le lendemain, le même repérage compte de nouveau : c'est un signal (vu deux fois).
    added, _ = saisie.record(store, [a], datetime(2026, 12, 8, 9, 0, tzinfo=timezone.utc))
    assert len(added) == 1


def test_follow_unfollow_and_limit(tmp_path):
    ws = tmp_path
    a = saisie.spotted("Matcha glacé", termes={"ar": "ماتشا"})
    assert saisie.follow([a], date(2026, 12, 7), ws) == ["matcha-glace"]
    assert saisie.follow([a], date(2026, 12, 14), ws) == []                     # déjà suivi : rafraîchi
    entry = saisie.load_followed(ws)["matcha-glace"]
    assert entry["fr"] == "matcha glacé" and entry["ar"] == "ماتشا" and entry["vu"] == 2
    assert entry["depuis"] == "2026-12-07" and entry["dernier"] == "2026-12-14"
    assert json.loads((ws / "reperages.json").read_text(encoding="utf-8"))["version"] == 1
    many = [saisie.spotted(f"idee {i}") for i in range(saisie.MAX_FOLLOWED)]
    with pytest.raises(saisie.SaisieInvalide, match="au plus"):
        saisie.follow(many, date(2026, 12, 7), ws)
    assert saisie.unfollow("Matcha Glacé", ws) and not saisie.unfollow("Matcha glacé", ws)


def test_followed_items_become_monday_queries_in_fes_casablanca_and_morocco(workspace, tmp_path):
    saisie.follow([saisie.spotted("Matcha glacé", termes={"ar": "ماتشا مثلج"}),
                   saisie.spotted("Pyjama enfant")], date(2026, 12, 7), tmp_path)
    cfg = {"city": "fes", "leader": "casablanca", "national": {"fr": "maroc", "ar": "المغرب"},
           "city_ar": {"fes": "فاس"},
           "famille": [{"id": "enfants", "role": "magasin", "concepts": [{"fr": "pyjama enfant"}]}]}
    merged = saisie.config_avec_reperages(cfg, tmp_path)
    assert cfg["famille"][-1]["id"] == "enfants"                                  # l'original n'est pas modifié
    fam = merged["famille"][-1]
    assert fam["id"] == "reperages" and fam["role"] == "vision"
    assert fam["concepts"] == [{"fr": "matcha glacé", "ar": "ماتشا مثلج"}]        # « pyjama enfant » existe déjà
    queries = {q["query"] for q in assortiment.plan(merged) if q["famille"] == "reperages"}
    assert {"matcha glacé fès", "matcha glacé casablanca", "matcha glacé maroc", "ماتشا مثلج فاس",
            "ماتشا مثلج المغرب"} <= queries
    assert saisie.config_avec_reperages(cfg, tmp_path / "vide") is cfg            # aucun suivi : inchangé


def test_only_items_with_en_fr_and_ary_reach_the_country_terms(tmp_path):
    saisie.follow([saisie.spotted("Matcha glacé", termes={"en": "iced matcha", "ary": "matcha glacé"}),
                   saisie.spotted("Cleantok", termes={"en": "cleantok"})], date(2026, 12, 7), tmp_path)
    terms = saisie.termes_suivis(tmp_path)
    assert terms == [{"id": "reperage-matcha-glace", "niche": "reperage", "status": "validated",
                      "en": ["iced matcha"], "fr": ["matcha glacé"], "ary": ["matcha glacé"]}]


def test_plan_view(tmp_path):
    store = RawStore(tmp_path / "data")
    saisie.record(store, [saisie.spotted("Pyjama satin", zone="FR", lien="https://x.example/v")], NOW)
    saisie.record(store, [saisie.spotted("Vieux repérage")], datetime(2026, 11, 20, tzinfo=timezone.utc))
    saisie.follow([saisie.spotted("Matcha glacé")], date(2026, 12, 1), tmp_path)
    plan = saisie.pour_le_plan(store, date(2026, 12, 7), tmp_path)
    assert [r["titre"] for r in plan["reperages_semaine"]] == ["Pyjama satin"]
    assert plan["reperages_semaine"][0] == {"titre": "Pyjama satin", "origine": "tiktok", "zone": "FR",
                                            "lien": "https://x.example/v", "date": "2026-12-07", "suivi": False}
    assert plan["suivis"] == [{"titre": "Matcha glacé", "terme": "matcha glacé", "depuis": "2026-12-01",
                               "origine": "tiktok", "zone": "MA"}]


# ---------------------------------------------------------------- commande

def raw_files(ws):
    return sorted((ws / "data" / "raw" / "manuel").rglob("*.jsonl.gz")) if (ws / "data" / "raw" / "manuel").exists() else []


def test_cli_saisie_records_follows_and_lists(workspace, capsys):
    assert cli.main(["saisie"]) == 0
    assert "Aucun repérage" in capsys.readouterr().out
    assert cli.main(["saisie", "Pyjama satin", "--origine", "instagram", "--zone", "FR", "--suivre", "--ar", "بيجامة ساتان"]) == 0
    out = capsys.readouterr().out
    assert "1 repérage noté." in out and "Suivi chaque lundi" in out
    assert len(raw_files(workspace)) == 1
    followed = json.loads((workspace / "reperages.json").read_text(encoding="utf-8"))["reperages"]
    assert followed["pyjama-satin"]["ar"] == "بيجامة ساتان"
    assert cli.main(["saisie", "pyjama SATIN"]) == 0
    assert "0 repérages notés, 1 déjà noté aujourd'hui." in capsys.readouterr().out
    assert len(raw_files(workspace)) == 1                                    # rien écrit pour un doublon
    assert cli.main(["saisie"]) == 0
    out = capsys.readouterr().out
    assert "Pyjama satin" in out and "(suivi)" in out and "pyjama satin  (depuis le" in out
    assert cli.main(["saisie", "--ne-plus-suivre", "Pyjama satin"]) == 0
    assert cli.main(["saisie", "--ne-plus-suivre", "Pyjama satin"]) == 1
    assert "n'est pas dans vos suivis" in capsys.readouterr().err


def test_cli_saisie_reads_a_list_from_a_file_or_the_keyboard(workspace, capsys, monkeypatch, tmp_path):
    f = tmp_path / "export.txt"
    f.write_text(PASTE, encoding="utf-8")
    assert cli.main(["saisie", "--liste", str(f), "--zone", "US", "--json"]) == 0
    out = json.loads(capsys.readouterr().out)
    assert len(out["notes"]) == 5 and out["doublons"] == [] and out["notes"][0]["zone"] == "US"
    import io
    monkeypatch.setattr("sys.stdin", io.StringIO("Bougie parfumée\n#cleantok\n"))
    assert cli.main(["saisie", "--liste", "--zone", "US"]) == 0
    assert "1 repérage noté, 1 déjà noté aujourd'hui." in capsys.readouterr().out


@pytest.mark.parametrize("argv, message", [
    (["saisie", "x", "--origine", "snapchat"], "Origine « snapchat » inconnue"),
    (["saisie", "x", "--zone", "Maroc"], "Zone « MAROC » illisible"),
    (["saisie", "--liste", "/chemin/absent.txt"], "Fichier introuvable"),
    (["saisie", "x", "--liste", "/chemin/absent.txt"], "un titre ou une liste, pas les deux"),
])
def test_cli_saisie_input_errors_are_short_french_messages(workspace, capsys, argv, message):
    assert cli.main(argv) == 2
    captured = capsys.readouterr()
    assert message in captured.err and "Traceback" not in captured.err
    assert raw_files(workspace) == []
