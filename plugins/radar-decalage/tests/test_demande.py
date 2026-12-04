"""Ce que les gens cherchent au Maroc : signaux, sujets écartés, remarques datées, nouvelles recherches."""

import json
from datetime import date

import pytest

from radar import cli, demande
from radar.storage import RawStore, make_record

CFG = {
    "source": "autocomplete", "moteur": "google", "zone": "MA", "jours": 28,
    "exclure_sujets": ["glp-1"],
    "signal": [
        {"id": "argent", "label": "Gagner de l'argent en ligne", "motif": "\\b(affiliate|seller|freelance)\\b"},
        {"id": "lieu_prix", "label": "Lieu ou prix au Maroc", "motif": "\\b(maroc|casablanca|f[eè]s|dh)\\b"},
        {"id": "apprendre", "label": "Apprendre", "motif": "(formation|c'est quoi)"},
    ],
    "plateformes": {"tiktok shop": "tiktok_shop", "vinted": "vinted"},
}
RULES = {"platforms": [{"id": "tiktok_shop", "label": "TikTok Shop", "as_of": "2026-11-28", "status": {"MA": "non", "FR": "oui"}}],
         "payments": [], "regulatory": []}


def suggest(query, suggestions, zone="MA", engine="google"):
    return make_record("autocomplete", zone, "suggest", f"term:{query}", suggestions,
                       {"engine": engine, "query": query, "lang": "fr", "hl": "fr", "gl": zone.lower()})


def test_first_matching_signal_wins_and_noise_is_dropped(tmp_path):
    store = RawStore(tmp_path)
    store.append("autocomplete", [
        suggest("tiktok shop", ["tiktok shop", "tiktok shop seller", "tiktok shop maroc", "tiktok shop logo"]),
        suggest("labubu", ["labubu prix maroc", "labubu formation fès", "labubu festival"]),
        suggest("glp-1", ["glp-1 prix maroc"]),                                   # médicament : sujet écarté
        suggest("labubu", ["labubu prix maroc ailleurs"], zone="FR"),             # autre pays
        suggest("labubu", ["labubu maroc youtube"], engine="youtube"),            # autre moteur
    ], date(2026, 12, 3))
    rows = demande.table(store, cfg=CFG, rules=RULES)
    got = {r["suggestion"]: r["signal_id"] for r in rows}
    assert got == {"tiktok shop seller": "argent", "tiktok shop maroc": "lieu_prix",
                   "labubu prix maroc": "lieu_prix", "labubu formation fès": "lieu_prix"}   # le lieu passe avant « apprendre »
    assert "labubu festival" not in got and "tiktok shop logo" not in got   # « fès » en mot entier ; sans signal


def test_platform_remark_comes_from_dated_rules_only(tmp_path):
    store = RawStore(tmp_path)
    store.append("autocomplete", [suggest("tiktok shop", ["tiktok shop seller"]), suggest("vinted", ["vinted maroc"])],
                 date(2026, 12, 3))
    rows = {r["sujet"]: r for r in demande.table(store, cfg=CFG, rules=RULES)}
    assert rows["tiktok shop"]["remarque"] == "TikTok Shop : pas ouvert (Maroc, règle du 2026-11-28)"
    assert rows["vinted"]["remarque"] == ""        # aucune règle datée pour Vinted : pas de remarque inventée
    open_rules = {**RULES, "platforms": [{**RULES["platforms"][0], "status": {"MA": "oui"}}]}
    assert demande.table(store, cfg=CFG, rules=open_rules)[0]["remarque"] == ""


def test_first_and_last_seen_and_new_searches_come_first(tmp_path):
    store = RawStore(tmp_path)
    store.append("autocomplete", [suggest("whatnot", ["whatnot c'est quoi"])], date(2026, 11, 28))
    store.append("autocomplete", [suggest("whatnot", ["whatnot c'est quoi", "whatnot maroc"])], date(2026, 12, 3))
    store.append("autocomplete", [suggest("whatnot", ["whatnot seller"])], date(2026, 10, 1))   # hors fenêtre de 28 jours
    rows = demande.table(store, cfg=CFG, rules=RULES)
    assert [(r["suggestion"], r["nouvelle"]) for r in rows] == [("whatnot maroc", True), ("whatnot c'est quoi", False)]
    old = rows[1]
    assert (old["premier_vu"], old["dernier_vu"]) == ("2026-11-28", "2026-12-03")
    # Un jour donné cache les relevés suivants ; un seul jour relevé : rien n'est « nouveau ».
    first = demande.table(store, day=date(2026, 11, 30), cfg={**CFG, "jours": 3}, rules=RULES)
    assert [(r["suggestion"], r["nouvelle"]) for r in first] == [("whatnot c'est quoi", False)]


def test_plan_gets_a_short_list_and_render_speaks_french(tmp_path, monkeypatch):
    monkeypatch.setattr(demande, "load_config", lambda: CFG)
    monkeypatch.setattr(demande.rules_mod, "load_rules", lambda: RULES)
    store = RawStore(tmp_path)
    assert demande.pour_le_plan(store, date(2026, 12, 3)) == []
    assert "Aucune recherche" in demande.render([])
    store.append("autocomplete", [suggest("n8n", [f"n8n formation {i}" for i in range(8)])], date(2026, 12, 3))
    plan = demande.pour_le_plan(store, date(2026, 12, 3), limit=5)
    assert len(plan) == 5 and set(plan[0]) == {"sujet", "suggestion", "signal", "remarque", "nouvelle"}
    assert "Apprendre" in demande.render(demande.table(store))


def test_cli_demande_json_and_clear_message_for_a_bad_date(workspace, capsys):
    store = RawStore(workspace / "data")
    store.append("autocomplete", [suggest("labubu", ["labubu prix maroc"])], date(2026, 12, 3))
    assert cli.main(["demande", "--json", "--jour", "2026-12-04"]) == 0
    rows = json.loads(capsys.readouterr().out)
    assert rows[0]["suggestion"] == "labubu prix maroc" and rows[0]["signal"] == "Lieu ou prix au Maroc"
    with pytest.raises(SystemExit) as exc:
        cli.main(["demande", "--jour", "4 décembre"])
    assert exc.value.code == 2
    assert "n'est pas une date" in capsys.readouterr().err
