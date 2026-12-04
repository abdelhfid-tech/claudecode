import argparse
import json
from datetime import date, datetime, timezone

from radar import cli, rattrapage, termes
from radar.storage import RawStore, RunLog, make_record


def entry(day, source, total, ok):
    return {"ts": f"{day}T05:00:00Z", "source": source, "units_total": total, "units_ok": ok, "errors": []}


WEEKLY = {"autocomplete_villes": "weekly", "autocomplete_produits": "weekly", "apple_charts": "daily"}


# ---------- Rattrapage des relevés de la semaine ----------

def test_a_missed_monday_is_due_the_next_day_but_not_twice_the_same_day():
    log = [entry("2026-11-23", "autocomplete_villes", 252, 252), entry("2026-11-30", "autocomplete_produits", 170, 170),
           entry("2026-11-23", "apple_charts", 28, 0)]
    # Mardi 1er décembre : le relevé ville par ville du lundi 30 manque ; produits est à jour.
    assert rattrapage.due_sources(log, date(2026, 12, 1), WEEKLY) == ["autocomplete_villes"]
    # Le lundi même, après un échec (essai du jour), on ne relance pas : on attend le lendemain.
    failed = log + [entry("2026-11-30", "autocomplete_villes", 252, 10)]
    assert rattrapage.due_sources(failed, date(2026, 11, 30), WEEKLY) == []
    assert rattrapage.due_sources(failed, date(2026, 12, 1), WEEKLY) == ["autocomplete_villes"]
    # Une source jamais relevée est due ; une source quotidienne ne l'est jamais ici.
    assert rattrapage.due_sources([], date(2026, 12, 1), WEEKLY) == ["autocomplete_villes", "autocomplete_produits"]


def test_rattrapage_command_collects_only_the_late_weekly_sources(workspace, monkeypatch, capsys):
    RunLog(workspace / "data").append(entry("2026-01-05", "autocomplete_villes", 252, 252))
    seen = []
    monkeypatch.setattr(cli, "cmd_collect", lambda args: seen.append(args) or 0)
    assert cli.main(["rattrapage", "--dry-run"]) == 0       # essai à blanc : rien n'est interrogé
    assert seen == [] and "à reprendre" in capsys.readouterr().out
    assert cli.main(["rattrapage"]) == 0
    assert seen and not seen[0].dry_run and set(seen[0].only.split(",")) == {
        "autocomplete_villes", "autocomplete_produits", "autocomplete_assortiment"}
    assert "repris maintenant" in capsys.readouterr().out
    today = datetime.now(timezone.utc).date().isoformat()
    for source in ("autocomplete_villes", "autocomplete_produits", "autocomplete_assortiment"):
        RunLog(workspace / "data").append(entry(today, source, 10, 10))
    seen.clear()
    assert cli.main(["rattrapage"]) == 0 and seen == []
    assert "Rien à rattraper" in capsys.readouterr().out


# ---------- Lecteur des termes suivis ----------

TERMS = [{"id": "kunafa", "fr": ["chocolat kunafa"], "en": ["kunafa chocolate"], "origine": "Golfe"},
         {"id": "padel", "fr": ["padel"], "en": ["padel"], "origine": "Europe"},
         {"id": "rien", "fr": ["rien du tout"], "en": ["nothing at all"], "origine": "US"}]


def suggest(zone, term, values, engine="google"):
    return make_record("autocomplete", zone, "suggest", f"term:{term}", values, {"engine": engine, "lang": "fr"},
                       ts=datetime(2026, 12, 1, 5, tzinfo=timezone.utc))


def store_with_two_days(tmp_path):
    store = RawStore(tmp_path / "data")
    for d, padel_ma in ((date(2026, 11, 30), ["padel", "padel club"]), (date(2026, 12, 1), ["padel", "padel casablanca"])):
        store.append("autocomplete", [
            suggest("AE", "kunafa", [f"kunafa chocolate {i}" for i in range(8)]),
            suggest("US", "kunafa", ["kunafa chocolate", "kunafa chocolate near me"]),
            suggest("MA", "kunafa", ["chocolat kunafa"]),
            suggest("MA", "kunafa", ["chocolat kunafa prix maroc"], engine="youtube"),  # YouTube n'est pas lu
            suggest("AE", "padel", ["padel", "padel dubai"]),
            suggest("MA", "padel", padel_ma),
            suggest("US", "rien", ["nothing at all"]), suggest("MA", "rien", []),
        ], d)
    return store


def test_terms_table_tells_where_each_term_is_searched(tmp_path):
    data = termes.table(store_with_two_days(tmp_path), date(2026, 12, 2), TERMS)
    rows = {r["id"]: r for r in data["termes"]}
    assert data["jour"] == "2026-12-01"
    assert rows["kunafa"]["statut"] == "en avance ailleurs" and rows["kunafa"]["cherche_a"] == ["AE", "US"]
    assert rows["padel"]["statut"] == "installé au Maroc" and rows["padel"]["depuis"] == "2026-12-01"
    assert rows["padel"]["precision_maroc"] == "padel casablanca"
    assert rows["rien"]["statut"] == "à réexaminer"
    plan = termes.pour_le_plan(store_with_two_days(tmp_path), date(2026, 12, 2), TERMS)
    assert plan == {"jour": "2026-12-01", "ancien": False,
                    "lignes": ["chocolat kunafa (Golfe) : cherché à Dubaï et USA, sans précision locale au Maroc (prix, ville, « maroc »)"]}
    assert termes.pour_le_plan(store_with_two_days(tmp_path), date(2026, 12, 9), TERMS)["ancien"]


def test_terms_command(workspace, capsys):
    assert cli.main(["termes"]) == 0
    assert "Aucun relevé d'autocomplétion" in capsys.readouterr().out
    store = RawStore(workspace / "data")
    store.append("autocomplete", [suggest("AE", "labubu", [f"labubu {i}" for i in range(5)])],
                 datetime.now(timezone.utc).date())
    assert cli.main(["termes"]) == 0
    out = capsys.readouterr().out
    assert "Cherchés à Dubaï ou aux USA" in out and "labubu (Chine) : Dubaï 5 suggestions" in out
    assert cli.main(["termes", "--json", "--statut", "en avance ailleurs"]) == 0
    assert [r["id"] for r in json.loads(capsys.readouterr().out)["termes"]] == ["labubu"]


def test_new_commands_are_registered_without_touching_build_parser():
    parser = cli.build_parser()
    assert parser.parse_args(["rattrapage"]).func is rattrapage.cmd_rattrapage
    assert parser.parse_args(["termes"]).func is termes.cmd_termes
    assert isinstance(parser.parse_args(["termes", "--json"]), argparse.Namespace)
