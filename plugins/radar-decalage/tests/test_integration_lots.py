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

from radar import (analysis, assortiment, cli, detection, export, fiche, health, incitations, instantane, paths, produits,
                   rattrapage, semaine, settings, villes)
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


# ---------------------------------------------------------------- 12. fiche : état de refus commun

def _google(refuse=False):
    client = FakeClient({})
    client.refused = {}

    def route(url, data):
        if refuse:
            client.blocked[GOOGLE] = client.refused[GOOGLE] = "refus 403"
            return 403, ""
        return 200, json.dumps(["q", []])
    client.routes = {GOOGLE: route}
    return client


NOW = datetime(2026, 12, 4, 9, 0, tzinfo=timezone.utc)      # vendredi ; le lundi : 30 novembre


def test_12_a_sheet_does_not_ask_a_host_that_refused_since_monday(workspace):
    store = RawStore(workspace / "data")
    RunLog(store.root).append({"ts": "2026-12-01T05:17:00Z", "source": "autocomplete", "units_total": 10,
                               "units_ok": 4, "errors": [], "refus": {GOOGLE: "refus 403"}})
    client = _google()
    f = fiche.construire(store, "pistache", now=NOW, client=client, cfg=CFG_FICHE)
    assert client.calls == []
    assert any("a refusé le 1er décembre" in a for a in f["avertissements"])
    # Un refus de la semaine passée ne compte plus.
    later = _google()
    fiche.construire(store, "pistache", now=NOW + timedelta(days=7), client=later, cfg=CFG_FICHE)
    assert later.calls


def test_12_a_refusal_seen_by_a_sheet_holds_until_monday_and_is_shared(workspace):
    store = RawStore(workspace / "data")
    fiche.construire(store, "pistache", now=NOW, client=_google(refuse=True), cfg=CFG_FICHE)
    etat, _ = load_json(store.root / fiche.ETAT, {})
    assert GOOGLE in etat["refus"] and etat["refus_hotes"] == {GOOGLE: "2026-12-04"}
    saturday = NOW + timedelta(days=1)
    client = _google()
    f = fiche.construire(store, "noix", now=saturday, client=client, cfg=CFG_FICHE)
    assert client.calls == [] and any("relevé de lundi" in a for a in f["avertissements"])
    assert rattrapage.refus_des_fiches(store.root) == {GOOGLE: "2026-12-04"}
    monday = _google()
    fiche.construire(store, "noix", now=datetime(2026, 12, 7, 9, 0, tzinfo=timezone.utc), client=monday, cfg=CFG_FICHE)
    assert monday.calls


def test_12_an_outage_is_not_a_refusal(workspace):
    store = RawStore(workspace / "data")
    client = FakeClient({GOOGLE: (500, "")})
    client.refused = {}
    client.blocked[GOOGLE] = "panne : 4 échecs de suite"
    fiche.construire(store, "pistache", now=NOW, client=client, cfg=CFG_FICHE)
    assert rattrapage.refus_des_fiches(store.root) == {}
    again = _google()
    fiche.construire(store, "noix", now=NOW, client=again, cfg=CFG_FICHE)
    assert again.calls


def test_12_rattrapage_still_reads_an_old_sheet_state(workspace):
    save_json(workspace / "data" / fiche.ETAT, {"jour": "2026-12-02", "fiches": 1, "refus": f"{GOOGLE} : refus 403"})
    assert rattrapage.refus_des_fiches(workspace / "data") == {GOOGLE: "2026-12-02"}
    store = RawStore(workspace / "data")
    client = _google()
    fiche.construire(store, "pistache", now=NOW, client=client, cfg=CFG_FICHE)
    assert client.calls == []                       # refus du mercredi, noté à l'ancienne : toujours tenu


# ---------------------------------------------------------------- 13. contre-essai sur les vraies données

def _produit(nom, casa, fes, mesure_fes):
    return {"produit": nom, "casablanca": "x", "fes": "y", "niveau_casablanca": casa, "niveau_fes": fes,
            "mesure_fes": mesure_fes}


def test_13_detection_never_says_not_yet_in_fes_when_fes_did_not_answer(monkeypatch, workspace):
    """« radar produits » dit « Fès non mesuré » : « radar detecter » ne dit pas « pas encore à Fès »."""
    monkeypatch.setattr(produits, "table", lambda store, today: [_produit("mesuré", 3, 1, True),
                                                                  _produit("muet", 2, 0, False)])
    monkeypatch.setattr(villes, "table", lambda store, today: [])
    monkeypatch.setattr(detection, "city_transitions", lambda *a: {"releves": 0, "releves_min": 12, "mesurable": False})
    view = detection.fes_view(RawStore(workspace / "data"), date(2026, 12, 4), {})
    assert [p["produit"] for p in view["produits"]] == ["mesuré"]


def _app(i):
    return {"name": f"App {i}", "best_origin": f"FR n°{i}"}


def test_13_one_more_is_singular():
    """« et 1 autres » : le reste se dit au singulier quand il n'en reste qu'un."""
    out = {"maturite": {"releves": 0}, "candidats": [_app(i) for i in range(5)],
           "couloir_france_maroc": [_app(i) for i in range(5)], "arrivees": {"cette_semaine": [], "a_verifier": []},
           "journal": {"bilan": None, "a_ecrire": []}, "sans_releve_disponibilite": 0,
           "fes": {"mesure": {"mesurable": False, "releves": 1, "releves_min": 12},
                   "sujets": [{"sujet": f"s{i}"} for i in range(7)], "produits": []}}
    text = "\n".join(detection.lines(out))
    assert "1 autres" not in text and text.count("et 1 autre") == 3
    pros = semaine._bloc_magasin({"releve": "2026-11-30", "pros_semaine": [{"secteur": "clinique"}], "pros_total": 2})
    assert "1 autre secteur la semaine suivante" in re.sub(r"\s+", " ", " ".join(pros))
    gaps = analysis.render_gaps([{"name": f"A{i}", "available_count": 1, "target_status": {}, "age_days": None,
                                  "class": "", "best_origin": "US n°1"} for i in range(2)], limit=1)
    assert "1 autre écart non affiché." in gaps
    changes = [{"depuis": "2026-11-30", "sens": "nouveau", "libelle": f"q{i}", "jeu": "apps"}
               for i in range(2)]
    assert instantane.rendre(changes, limite=1).endswith("… et 1 autre")


def test_13_one_more_product_is_singular(monkeypatch):
    concepts = [{"famille": "f", "concept": f"c{i}", "terme": f"t{i}", "query": f"q{i}", "lang": "fr", "place": "fes"}
                for i in range(7)]
    monkeypatch.setattr(assortiment, "concept_entries", lambda cfg: concepts)
    monkeypatch.setattr(assortiment, "eco_entries", lambda cfg: [])
    monkeypatch.setattr(assortiment, "temoin_entries", lambda cfg: [])
    out = assortiment._non_releves({f"q{i}" for i in range(6)}, {"famille": [{"id": "f", "label": "F"}]})
    assert out[-1] == "1 autre produit"


def test_13_catch_up_does_not_say_up_to_date_when_store_queries_were_never_asked(monkeypatch, workspace, capsys):
    """« radar rattrapage » : « à jour » contredisait « relevés faits, mais … » de « radar health »."""
    monkeypatch.setattr(rattrapage, "plan", lambda *a, **k: ([], {}))
    monkeypatch.setattr(cli, "_releve_du_magasin",
                        lambda: (True, "relevés faits, mais 2 requêtes du plan jamais relevées (a · b)."))
    assert rattrapage.cmd_rattrapage(argparse.Namespace(dry_run=True)) == 0
    out = capsys.readouterr().out
    assert "à jour" not in out
    assert "Assortiment du magasin : relevés faits, mais 2 requêtes du plan jamais relevées (a · b)." in out
    monkeypatch.setattr(cli, "_releve_du_magasin", lambda: None)
    rattrapage.cmd_rattrapage(argparse.Namespace(dry_run=True))
    assert "Rien à rattraper : les relevés de la semaine sont à jour." in capsys.readouterr().out
