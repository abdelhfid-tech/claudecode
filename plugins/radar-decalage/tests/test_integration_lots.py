"""Passe d'intégration après la fusion des quatre lots (magasin, collecte, plan du lundi, prédictions).

Chaque test rejoue une suite de la fusion sur des données synthétiques, hors ligne : aucune requête
réseau, aucune donnée réelle.
"""

import argparse
import json
import re
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from conftest import FakeClient

from radar import assortiment, cli, detection, export, fiche, health, incitations, paths, rattrapage, semaine, settings, villes
from radar.collectors import villes as villes_collecteur
from radar.storage import RawStore, RunLog, load_json, make_record, save_json
from test_fiche import CFG as CFG_FICHE
from test_incitations import _both
from test_semaine import CFG, DATA, fake_sources, txt, write_day

PAGE = Path(__file__).resolve().parents[3] / "deploy" / "tableau-de-bord" / "index.html"
GOOGLE = "suggestqueries.google.com"
MONDAY = date(2026, 12, 7)
# La liste du magasin plus des concurrents : des requêtes que le relevé de test n'a jamais posées.
CFG_CONCURRENTS = {**CFG, "ecosysteme": CFG["ecosysteme"] + [{"role": "Concurrents à Fès", "termes": ["bazar"]}]}
SANTE_OK = {"a_jour": True, "alertes": [], "en_retard": []}


# ---------------------------------------------------------------- 1. export.aides : la phrase pour vous

def test_1_dashboard_aids_speak_to_the_project_when_the_card_is_digital(monkeypatch):
    items = [_both("num", ["service_numerique"]), _both("mixte", ["service_numerique", "commerce_local"])]
    monkeypatch.setattr(incitations, "load", lambda: items)
    rows = {r["id"]: r["pour_vous"] for r in export.aides()}
    assert rows == {"num": "Pour le projet (num).", "mixte": "Pour Fès (mixte)."}


# ---------------------------------------------------------------- 2. cli : incitations et aide de « scores »

def test_2_incitations_speak_to_the_chosen_usages(monkeypatch, capsys):
    monkeypatch.setattr(incitations, "load", lambda: [_both("mixte", ["service_numerique", "commerce_local"])])
    assert cli.main(["incitations", "--pour", "service_numerique"]) == 0
    assert "Pour le projet (mixte)." in capsys.readouterr().out
    assert cli.main(["incitations", "--pour", "commerce_local"]) == 0
    assert "Pour Fès (mixte)." in capsys.readouterr().out


def test_2_the_help_of_scores_speaks_of_the_ranking_note():
    line = next(x for x in cli.__doc__.splitlines() if x.strip().startswith("scores "))
    assert "note du classement" in line and "rentabilité, faisabilité, atouts" in line
    parser = cli.build_parser()
    sub = next(a for a in parser._actions if isinstance(a, argparse._SubParsersAction))
    helps = {c.dest: c.help for c in sub._choices_actions}
    assert "note du classement" in helps["scores"]
    assert "alignement, rentabilité et faisabilité sur 100" not in helps["scores"]


# ---------------------------------------------------------------- 3. config/scores.toml

def test_3_every_model_setting_of_scores_toml_is_read():
    read = set(re.findall(r'cfg\.get\("(\w+)"', (paths.PLUGIN_ROOT / "radar" / "scores.py").read_text()))
    assert set(settings.load("scores")["modeles"]) <= read


# ---------------------------------------------------------------- 4 et 5. la note du classement, partout

def test_4_the_model_ranking_exports_the_note_and_its_parts():
    rows = export.classement(["profil_ia"], ["FR-MA"])
    kept = [r for r in rows if r["ecarte"] == "non"]
    assert kept and all({"note", "atouts", "porte", "pourquoi_atouts"} <= set(r) for r in kept)
    assert all("total" not in r for r in rows)
    assert all(r["note"] == r["score_p10"] for r in kept)


def test_5_the_dashboard_sorts_the_models_by_the_ranking_note():
    html = PAGE.read_text(encoding="utf-8")
    start = html.index("dash.draw('modeles-scores',")
    block = html[start:html.index("dash.draw('modeles-scores-detail'", start)]
    assert "score_p10" in block and "alignement" not in block
    head = html[html.index('id="table-modeles-scores"'):]
    head = head[:head.index("</thead>")]
    fields = re.findall(r'data-field="(\w+)"', head)
    assert fields == ["libelle", "note", "rentabilite", "faisabilite", "atouts"]
    detail = html[html.index("dash.draw('modeles-scores-detail'"):]
    detail = detail[:detail.index("</script>")]
    assert "'atouts'" in detail and "trois notes" not in detail


# ---------------------------------------------------------------- 6. santé : consignes de la Console

def test_6_in_the_console_health_says_to_rerun_the_agent(monkeypatch):
    monkeypatch.setenv("RADAR_DEPLOIEMENT", "console")
    lines = health.pour_le_plan([], date(2026, 12, 7), en_cours=False)["alertes"]
    assert lines and "relancez l'agent Radar Décalage depuis la Claude Console" in lines[0]
    assert "radar-run" not in lines[0] and "serveur" not in lines[0]
    monkeypatch.setenv("RADAR_DEPLOIEMENT", "serveur")
    assert "radar-run collect" in health.pour_le_plan([], date(2026, 12, 7), en_cours=False)["alertes"][0]


def test_6_the_plan_no_longer_rewrites_the_health_alerts():
    assert not hasattr(semaine, "_pour_la_console")


# ---------------------------------------------------------------- 7. code de sortie de « semaine »

def test_7_the_semaine_command_itself_fails_when_a_file_is_not_written(workspace, monkeypatch, capsys):
    out = {"plan": {"erreurs_techniques": ["écriture du plan : x non écrit (disque plein)"]},
           "post_status": None, "post_error": None, "erreurs_ecriture": ["écriture du plan : x non écrit (disque plein)"]}
    monkeypatch.setattr(semaine, "run", lambda *a, **k: out)
    monkeypatch.setattr(semaine, "render", lambda plan: "plan")
    args = argparse.Namespace(post_if_set=False, post=False, url=None, dry_run=False, json=False)
    assert cli.cmd_semaine(args) == 1
    assert cli.cmd_semaine(argparse.Namespace(**{**vars(args), "json": True})) == 1
    assert "disque plein" in capsys.readouterr().err
    assert not hasattr(semaine, "_DERNIERE")


# ---------------------------------------------------------------- 8. relevé fait, mais des requêtes jamais relevées

def _store_concurrents(workspace, monkeypatch):
    fake_sources(monkeypatch)
    monkeypatch.setattr(assortiment, "load_config", lambda: CFG_CONCURRENTS)
    monkeypatch.delenv("RADAR_DEPLOIEMENT", raising=False)
    store = RawStore(workspace / "data")
    write_day(store, MONDAY, DATA)            # les requêtes de CFG seulement : « bazar fès » jamais posée
    return store


def test_8_the_plan_does_not_say_up_to_date_when_queries_were_never_surveyed(workspace, monkeypatch):
    store = _store_concurrents(workspace, monkeypatch)
    monkeypatch.setattr(health, "pour_le_plan", lambda *a, **k: SANTE_OK)
    plan = semaine.build(store, MONDAY, entries=[])
    assert plan["releve_etat"]["jamais_relevees"] == ["Concurrents à Fès (1)"]
    text = txt(plan)
    assert "Relevés à jour" not in text
    etat = text[text.index("État du relevé"):]
    assert "Relevés faits, mais 1 requête du plan jamais relevée (Concurrents à Fès (1))." in " ".join(etat.split())


def test_8_no_duplicate_with_the_alert_already_at_the_top():
    plan = {"semaine_du": "2026-12-07", "releve": "2026-12-07", "releve_a_jour": True, "alertes_sante": [],
            "alerte": "Relevé du 2026-12-07 : 125 requêtes du plan jamais relevées (non mesuré) : témoins (10).",
            "alerte_magasin": "Relevé du 2026-12-07 : 125 requêtes du plan jamais relevées (non mesuré) : témoins (10).",
            "releve_etat": {"non_mesurees": 125, "jamais_posees": 125, "jamais_relevees": ["témoins (10)"]}}
    etat = " ".join("\n".join(semaine._bloc_etat(plan)).split())
    assert "Relevés à jour" not in etat and "témoins (10)" not in etat
    assert "Relevés faits, mais 125 requêtes du plan jamais relevées (détail en tête du plan)." in etat
    # Relevé incomplet du magasin (alerte en tête), sans requête jamais posée : pas « à jour » non plus.
    plan = {**plan, "alerte_magasin": "Relevé du 2026-12-07 incomplet : 300 requêtes sur 485.",
            "releve_etat": {"non_mesurees": 0, "jamais_relevees": []}}
    etat = " ".join("\n".join(semaine._bloc_etat(plan)).split())
    assert "Relevés à jour" not in etat and "détail en tête du plan" in etat


def test_8_health_does_not_say_nothing_to_report(workspace, monkeypatch, capsys):
    _store_concurrents(workspace, monkeypatch)
    row = {"source": "autocomplete_assortiment", "libelle": "Assortiment du magasin", "cadence": "weekly",
           "dernier_ok": "2026-12-07", "verdict": "maintenue", "days_good": 1, "days_expected": 1, "days_missing": 0,
           "unit_rate": 1.0, "non_envoyees": 0, "last_error": "", "dernier_releve_bon": True}
    monkeypatch.setattr(health, "report", lambda *a, **k: [row])
    assert cli.main(["health"]) == 0
    out = capsys.readouterr().out
    assert "Rien à signaler" not in out
    assert "relevés faits, mais 1 requête du plan jamais relevée (Concurrents à Fès (1))" in out


# ---------------------------------------------------------------- 9. concurrents : relevé coupé

def test_9_competitors_cut_off_by_the_survey_are_not_called_not_yet_surveyed(workspace, monkeypatch):
    fake_sources(monkeypatch)
    monkeypatch.setattr(assortiment, "load_config", lambda: CFG_CONCURRENTS)
    store = RawStore(workspace / "data")
    queries = assortiment.plan(CFG_CONCURRENTS)
    kept = [q for q in queries if not q["query"].startswith("bazar")]
    # Le relevé a tenté toutes les requêtes du plan (journal), Google a refusé avant les concurrents.
    store.append("autocomplete_assortiment", [make_record("autocomplete_assortiment", "MA", "suggest_assortment",
                                                          q["query"], DATA.get(q["query"], []), q) for q in kept], MONDAY)
    RunLog(store.root).append({"ts": f"{MONDAY}T04:23:00Z", "source": "autocomplete_assortiment",
                               "units_total": len(queries), "units_ok": len(kept), "errors": ["refus 403"]})
    plan = assortiment.weekly_plan(store, MONDAY, CFG_CONCURRENTS)
    assert plan["concurrents_releves"] == 0 < plan["concurrents_attendus"] and plan["concurrents_poses"] == 1
    text = " ".join("\n".join(semaine._bloc_magasin(plan)).split())
    assert "relevé coupé avant les concurrents" in text and "pas encore de relevé" not in text


def test_9_competitors_never_asked_are_still_not_yet_surveyed(workspace, monkeypatch):
    store = _store_concurrents(workspace, monkeypatch)
    plan = assortiment.weekly_plan(store, MONDAY, CFG_CONCURRENTS)
    assert plan["concurrents_poses"] == 0
    text = " ".join("\n".join(semaine._bloc_magasin(plan)).split())
    assert "Concurrents à Fès : pas encore de relevé" in text


# ---------------------------------------------------------------- 10. detection : case non mesurée

def test_10_an_unmeasured_city_is_not_followed_as_absent(monkeypatch):
    days = [date(2026, 9, 7) + timedelta(weeks=k) for k in range(16)]

    class Store:
        def days(self, source):
            return days

    def table(store, d):
        return [{"sujet": "padel", "ville_id": "casablanca", "niveau": 3, "mesure": True},
                {"sujet": "padel", "ville_id": "fes", "niveau": 0, "mesure": False}]
    monkeypatch.setattr(villes, "table", table)
    out = detection.city_transitions(Store(), days[-1], "casablanca", "fes")
    assert out["suivis"] == 0


# ---------------------------------------------------------------- 11. villes : plafond

def test_11_the_city_survey_cap_holds_the_whole_list():
    cfg = settings.load("sources")["source"]["autocomplete_villes"]
    assert int(cfg["max_queries"]) >= 48 * len(cfg["cities"])
    doc = villes_collecteur.__doc__
    assert "250" not in doc and "340" in doc


def test_11_cut_subjects_are_named_in_health_the_plan_and_villes(workspace, monkeypatch, capsys):
    rows = [{"source": "autocomplete_villes", "libelle": "Relevé ville par ville", "cadence": "weekly",
             "non_envoyees": 21, "non_envoyees_sujets": ["pop mart", "miniso", "squishy"]}]
    line = next(x for x in health.alertes(rows, MONDAY) if "plafond" in x)
    assert "pop mart" in line and "squishy" in line
    entries = [{"ts": f"{MONDAY}T04:23:00Z", "source": "autocomplete_villes", "units_total": 10, "units_ok": 10,
                "errors": [], "non_envoyees": {"nombre": 21, "sujets": ["miniso", "pop mart", "squishy"]}}]
    assert health.report(entries, MONDAY, cadences={"autocomplete_villes": "weekly"})[0]["non_envoyees_sujets"] == \
        ["miniso", "pop mart", "squishy"]
    store = RawStore(workspace / "data")
    RunLog(store.root).append(entries[0])
    store.append("autocomplete_villes", [make_record("autocomplete_villes", "MA", "suggest_city", "tendance:padel|fes",
                                                     ["padel fes prix"], {"city": "fes", "subject": "padel",
                                                                          "kind": "tendance", "query": "padel fès"})], MONDAY)
    assert cli.main(["villes"]) == 0
    out = capsys.readouterr().out
    assert "miniso" in out and "pop mart" in out and "plafond" in out
