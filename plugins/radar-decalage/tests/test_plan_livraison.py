"""Plan du lundi, sa livraison à n8n et l'export du tableau de bord (constats de la revue R4).

Chaque test rejoue un scénario de la revue sur des relevés synthétiques, hors ligne : aucun envoi
réel (faux n8n), aucune donnée réelle.
"""

import json
import urllib.error
from datetime import date, datetime, timedelta, timezone

import pytest

from radar import assortiment, cli, detection, envoi, export, initiatives, instantane, reactive, semaine, termes
from radar.storage import RawStore, make_record
from test_semaine import CFG, DATA, built, fake_sources, txt, write_day

LAST_MONDAY, MONDAY = date(2026, 11, 30), date(2026, 12, 7)
NOW = datetime(2026, 12, 7, 6, 7, tzinfo=timezone.utc)
URL = "https://n8n.example/webhook/radar-semaine"


class Resp:
    status = 200

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


class FauxN8n:
    """Faux flux n8n : connexion refusée tant qu'il est arrêté, sinon il accepte et garde ce qu'il reçoit."""

    def __init__(self, arrete=False):
        self.arrete, self.recus = arrete, []

    def __call__(self, req, timeout=0):
        if self.arrete:
            raise urllib.error.URLError(ConnectionRefusedError(111, "Connection refused"))
        self.recus.append(json.loads(req.data))
        return Resp()


@pytest.fixture
def lundi(workspace, monkeypatch):
    """Un espace avec le relevé de l'assortiment de deux lundis (le second fait monter la théière à Fès)."""
    fake_sources(monkeypatch)
    monkeypatch.setattr(assortiment, "load_config", lambda: CFG)
    monkeypatch.delenv("RADAR_DEPLOIEMENT", raising=False)
    store = RawStore(workspace / "data")
    write_day(store, LAST_MONDAY, {**DATA, "theiere fès": ["theiere fès"]})
    write_day(store, MONDAY, DATA)
    return store


def capture_cli(monkeypatch, status=200, error=None):
    """reactive.envoi remplacé : la commande « envoyer-plan » n'envoie rien pour de vrai."""
    seen = []

    def fake(url, body, token, *a, **k):
        seen.append(body)
        return status, error

    monkeypatch.setattr(reactive, "envoi", fake)
    return seen


# ---------------------------------------------------------------- R4-2 : envoi du lundi raté

def test_r4_2_a_failed_monday_send_is_recorded_warned_and_resent_once(workspace, lundi, monkeypatch, capsys):
    n8n = FauxN8n(arrete=True)
    out = semaine.run(NOW, post_url=URL, opener=n8n, sleep=lambda s: None)
    assert out["post_status"] == 0
    etat = json.loads((workspace / "semaine" / "envoi.json").read_text(encoding="utf-8"))
    assert etat["plan"] == "plan-2026-12-07.json" and etat["accepte"] is False
    assert etat["post_error"] == "n8n injoignable (connexion refusée)" and etat["essais"] == 1

    # Le contenu réactif du jour le signale (nœud « Alerte santé » du flux n8n).
    later = datetime(2026, 12, 7, 6, 47, tzinfo=timezone.utc)
    warnings = reactive.run(later, dry_run=True)["avertissements"]
    assert any(w.startswith("plan du lundi non envoyé") and "connexion refusée" in w for w in warnings), warnings

    # La reprise renvoie le plan écrit, tel quel, une seule fois.
    seen = capture_cli(monkeypatch)
    assert cli.main(["envoyer-plan", "--en-attente", "--url", URL]) == 0
    saved = json.loads((workspace / "semaine" / "plan-2026-12-07.json").read_text(encoding="utf-8"))
    assert len(seen) == 1 and seen[0]["generated_at"] == saved["generated_at"] and seen[0]["messages"]
    etat = json.loads((workspace / "semaine" / "envoi.json").read_text(encoding="utf-8"))
    assert etat["accepte"] is True and etat["essais"] == 2
    assert cli.main(["envoyer-plan", "--en-attente", "--url", URL]) == 0
    assert len(seen) == 1 and "Aucun plan en attente" in capsys.readouterr().out
    assert not any(w.startswith("plan du lundi") for w in reactive.run(later, dry_run=True)["avertissements"])


def test_r4_2_an_accepted_plan_is_never_resent_and_an_old_one_is_dropped(workspace, lundi, monkeypatch):
    n8n = FauxN8n()
    assert semaine.run(NOW, post_url=URL, opener=n8n)["post_status"] == 200
    assert len(n8n.recus) == 1
    real = reactive.envoi
    seen = capture_cli(monkeypatch)
    assert cli.main(["envoyer-plan", "--en-attente", "--url", URL]) == 0
    assert seen == []
    monkeypatch.setattr(reactive, "envoi", real)
    # Un nouveau calcul du plan, raté, attend ; raté il y a une semaine ou plus, il ne part plus.
    semaine.run(NOW + timedelta(hours=2), post_url=URL, opener=FauxN8n(arrete=True), sleep=lambda s: None)
    folder = workspace / "semaine"
    assert envoi.en_attente(folder, MONDAY + timedelta(days=6)) is not None
    assert envoi.en_attente(folder, MONDAY + timedelta(days=7)) is None
    assert envoi.avertissement(MONDAY + timedelta(days=7), folder) == []


def test_r4_2_without_a_pending_plan_the_resume_is_quiet_even_without_address(workspace, monkeypatch, capsys):
    monkeypatch.delenv("RADAR_N8N_SEMAINE_WEBHOOK", raising=False)
    seen = capture_cli(monkeypatch)
    assert cli.main(["envoyer-plan", "--en-attente"]) == 0
    assert seen == [] and "Aucun plan en attente" in capsys.readouterr().out
    assert cli.main(["envoyer-plan"]) == 2
    assert "--en-attente" in capsys.readouterr().err


def test_r4_2_a_manual_send_of_the_last_plan_counts(workspace, lundi, monkeypatch):
    semaine.run(NOW, post_url=URL, opener=FauxN8n(arrete=True), sleep=lambda s: None)
    seen = capture_cli(monkeypatch)
    plan_file = workspace / "semaine" / "plan-2026-12-07.json"
    assert cli.main(["envoyer-plan", str(plan_file), "--url", URL]) == 0
    assert len(seen) == 1
    assert envoi.en_attente(workspace / "semaine", MONDAY) is None          # déjà parti : pas de reprise


# ---------------------------------------------------------------- R4-3 : plan impossible à écrire

def test_r4_3_a_plan_that_cannot_be_written_is_still_sent_and_the_command_fails(workspace, lundi, monkeypatch, capsys):
    (workspace / "semaine").write_text("un fichier à la place du dossier", encoding="utf-8")
    seen = capture_cli(monkeypatch)
    assert cli.main(["semaine", "--post", "--url", URL]) == 1
    err = capsys.readouterr().err
    assert "écriture du plan" in err and "Traceback" not in err
    assert len(seen) == 1
    assert any(e.startswith("écriture du plan : ") for e in seen[0]["erreurs_techniques"])
    assert "écriture du plan" in "\n".join(seen[0]["messages"])
    out = semaine.run(NOW, post_url=URL, opener=FauxN8n())                  # ne lève pas
    assert out["post_status"] == 200 and out["erreurs_ecriture"]


# ---------------------------------------------------------------- R4-5 : en rayon, comme le plan

def test_r4_5_the_dashboard_puts_on_the_shelf_what_the_plan_does(lundi):
    plan = assortiment.weekly_plan(lundi, MONDAY, CFG)
    assert [i["terme"] for i in plan["a_pousser"]] != [i["terme"] for i in plan["magasin"]]   # le cas de la revue
    mag = export.magasin(lundi, MONDAY, CFG)
    shelf = [p["produit"] for p in mag["pousser"] if p["liste"] == "magasin"]
    online = [p["produit"] for p in mag["pousser"] if p["liste"] == "en_ligne"]
    assert shelf == [i["terme"] for i in plan["magasin"]]
    assert not set(shelf) & set(online)
    rows = export.semaine(mag, [], [])
    assert [r["titre"] for r in rows if r["rubrique"] == "En rayon"] == shelf[:3]
    assert not {r["titre"] for r in rows if r["rubrique"] == "En rayon"} & {r["titre"] for r in rows if r["rubrique"] == "En ligne"}
    weekly = semaine.build(lundi, MONDAY, entries=[])
    rayon = next(a for a in weekly["a_faire"] if a["genre"] == "rayon")
    assert all(t in rayon["action"] for t in shelf[:3])


def test_r4_5_without_fes_demand_the_shelf_falls_back_like_the_plan():
    plan = {"magasin": [], "a_pousser": [{"terme": "a"}, {"terme": "b"}, {"terme": "c"}],
            "en_ligne": [{"terme": "b"}, {"terme": "d"}]}
    shelf, online = semaine.rayon_et_en_ligne(plan)
    assert [i["terme"] for i in shelf] == ["a", "b"] and [i["terme"] for i in online] == ["d"]


# ---------------------------------------------------------------- R4-6 : scénario et heure payée

def test_r4_6_the_dashboard_opens_on_the_plan_scenario_and_says_if_the_hour_is_paid():
    assert export.SCENARIO_DEFAUT == initiatives.SCENARIO_DEFAUT
    defaults = [r["id"] for r in export.libelles() if r["genre"] == "scenario" and r["defaut"] == "oui"]
    assert defaults == [initiatives.SCENARIO_DEFAUT]
    ini = initiatives.pour_le_plan(initiatives.load_profile(), MONDAY)
    rows = {r["rubrique"]: r for r in export.semaine({"saisons": [], "pousser": [], "pros": []}, [], [], initiatives_plan=ini)}
    for key, rubrique in (("initiatives_maroc", "Initiative pour le Maroc"), ("initiatives_france", "Initiative pour la France")):
        cell = ini[key]
        best = cell["candidat"] or cell["moins_mauvaise"]
        assert rows[rubrique]["titre"] == best["initiative"]                 # le choix du plan, pas un autre
        verdict = initiatives.VERDICT_TEXT[best["couvre_votre_heure"]]
        assert verdict in rows[rubrique]["pourquoi"]
        if not cell["candidat"]:
            assert "ne paie pas votre heure" in rows[rubrique]["pourquoi"]


# ---------------------------------------------------------------- R4-7 : historique d'une semaine à l'autre

def test_r4_7_semaine_writes_the_week_snapshot_and_compares(workspace, lundi):
    first = semaine.run(datetime(2026, 11, 30, 6, 7, tzinfo=timezone.utc))
    assert (workspace / "instantanes" / "instantane-2026-11-30.json").exists()
    assert "pas encore d'historique" in txt(first["plan"])
    # Essai : l'instantané de la semaine est calculé et comparé, mais rien n'est écrit.
    dry = semaine.run(NOW, dry_run=True)
    assert not (workspace / "instantanes" / "instantane-2026-12-07.json").exists()
    assert dry["plan"]["vision"]["changements"]["changements"]
    second = semaine.run(NOW)
    assert (workspace / "instantanes" / "instantane-2026-12-07.json").exists()
    ch = second["plan"]["vision"]["changements"]
    assert ch["depuis"] == "2026-11-30" and any("theiere" in c for c in ch["changements"])
    assert "Changé depuis la semaine du 30 novembre" in txt(second["plan"]).replace("\n  ", " ")


def test_r4_7_an_export_snapshot_of_the_week_is_kept_and_equals_the_semaine_one(workspace, lundi):
    snap = export.instantane_de_la_semaine(lundi, MONDAY)
    path = instantane.ecrire(workspace / "instantanes", snap)
    before = path.read_bytes()
    semaine.run(NOW)
    assert path.read_bytes() == before                                     # déjà là : pas réécrit
    full = export.build(lundi, MONDAY, [], None, scenarios=["profil_ia"], cellules=["MA-MA"])
    assert full["instantane"] == snap


def test_r4_7_no_snapshot_is_written_for_an_empty_workspace(workspace):
    out = semaine.run(NOW)
    assert not list((workspace / "instantanes").glob("*.json"))
    assert "pas encore d'historique" in txt(out["plan"])


# ---------------------------------------------------------------- R4-7 et R4-8 : mémoire de la Console

@pytest.fixture
def historique():
    import importlib.util

    from radar import paths

    spec = importlib.util.spec_from_file_location("historique", paths.PLUGIN_ROOT.parents[1] / "deploy" / "console" / "historique.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _inst(jour, **jeux):
    return instantane.prendre({j: rows for j, rows in jeux.items()}, jour, {j: jour.isoformat() for j in jeux})


def test_r4_7_the_console_puts_the_memory_snapshot_back_and_semaine_compares(workspace, lundi, historique, tmp_path):
    memoire = tmp_path / "memoire"
    memoire.mkdir()
    last = export.instantane_de_la_semaine(lundi, LAST_MONDAY)
    (memoire / "instantane.json").write_text(json.dumps(last), encoding="utf-8")
    import shutil

    old_days = list((workspace / "data" / "raw").glob("*/2026/2026-11-30"))
    assert old_days
    for d in old_days:                                            # conteneur neuf : seul le relevé du lundi
        shutil.rmtree(d)
    assert historique.main(["remet-instantane", str(memoire / "instantane.json")]) == 0
    assert (workspace / "instantanes" / "instantane-2026-11-30.json").exists()
    out = semaine.run(NOW)
    assert out["plan"]["vision"]["changements"]["depuis"] == "2026-11-30"
    assert historique.main(["remet-instantane", str(memoire / "absent.json")]) == 0   # rien à remettre : pas d'erreur


def test_r4_8_memory_is_never_replaced_by_an_empty_or_less_complete_snapshot(workspace, historique, tmp_path, capsys):
    memoire = tmp_path / "instantane.json"
    concepts = [{"concept": "theiere", "produit": "theiere", "fes": "installé", "casablanca": "", "maroc": ""}]
    apps = [{"app": "ios:1", "nom": "Muse", "france": "indisponible", "maroc": "indisponible"}]
    old = _inst(LAST_MONDAY, concepts=concepts, apps=apps)
    memoire.write_text(json.dumps(old), encoding="utf-8")
    folder = workspace / "instantanes"

    # Un instantané vide (collecte ratée) : la mémoire reste celle de la semaine passée.
    instantane.ecrire(folder, instantane.prendre({}, MONDAY))
    assert historique.main(["garde-instantane", str(memoire)]) == 0
    assert json.loads(memoire.read_text(encoding="utf-8")) == old
    assert "gardée" in capsys.readouterr().out

    # Moins complet (les apps manquent cette semaine) : le jeu manquant est repris de l'ancien.
    new_concepts = [{**concepts[0], "fes": "à peine"}]
    instantane.ecrire(folder, _inst(MONDAY, concepts=new_concepts))
    assert historique.main(["garde-instantane", str(memoire)]) == 0
    kept = json.loads(memoire.read_text(encoding="utf-8"))
    assert kept["semaine"] == "2026-12-07" and kept["jeux"] == ["apps", "concepts"]
    assert kept["repris"] == {"apps": "2026-11-30"}
    assert {r["jeu"]: r["valeurs"] for r in kept["rows"]}["concepts"]["fes"] == "à peine"

    # La semaine suivante, un changement d'app se date de la semaine où le jeu a été relevé.
    ch = instantane.comparer(kept, _inst(MONDAY + timedelta(days=7), concepts=new_concepts,
                                         apps=[{**apps[0], "maroc": "disponible"}]))
    assert [(c["jeu"], c["sens"], c["depuis"]) for c in ch] == [("apps", "monte", "2026-11-30")]


def test_r4_8_an_older_snapshot_does_not_replace_a_newer_memory(tmp_path):
    concepts = [{"concept": "theiere", "produit": "theiere", "fes": "installé"}]
    new, old = _inst(MONDAY, concepts=concepts), _inst(LAST_MONDAY, concepts=concepts)
    assert instantane.fusionner(new, old) == new
    assert instantane.fusionner(None, new) == new and instantane.fusionner(new, None) == new
    assert instantane.fusionner(None, instantane.prendre({}, MONDAY)) is None


# ---------------------------------------------------------------- R4-9 : consignes de la Console

def test_r4_9_in_the_console_the_plan_says_to_rerun_the_agent(tmp_path, monkeypatch):
    monkeypatch.setenv("RADAR_DEPLOIEMENT", "console")
    plan = semaine.build(RawStore(tmp_path / "vide"), MONDAY, entries=[])
    text = txt(plan)
    assert "radar-run" not in text and "sur le serveur" not in text
    assert "Claude Console" in plan["a_faire"][0]["action"]
    assert plan["alertes_sante"] and not any("radar-run" in a for a in plan["alertes_sante"])
    monkeypatch.setenv("RADAR_DEPLOIEMENT", "serveur")
    plan = semaine.build(RawStore(tmp_path / "vide"), MONDAY, entries=[])
    assert "radar-run collect --cadence weekly" in plan["a_faire"][0]["action"]


def test_r4_9_an_old_survey_in_the_console(tmp_path, monkeypatch):
    monkeypatch.setenv("RADAR_DEPLOIEMENT", "console")
    plan = {"releve": "2026-11-23", "age_releve_jours": 14, "deploiement": "console"}
    first = semaine.actions(plan, MONDAY)[0]
    assert "Claude Console" in first["action"] and "radar-run" not in first["action"]


# ---------------------------------------------------------------- R4-10 : export d'un jour passé

def test_r4_10_an_export_of_a_past_day_keeps_a_newer_snapshot(tmp_path):
    rows = {"concepts": [{"concept": "theiere", "produit": "theiere", "fes": "installé"}]}
    old = {"concepts": [{"concept": "theiere", "produit": "theiere", "fes": "absent"}]}
    path = instantane.ecrire(tmp_path, instantane.prendre(rows, date(2026, 12, 3)))
    assert instantane.ecrire(tmp_path, instantane.prendre(old, date(2026, 12, 1))) == path
    kept = json.loads(path.read_text(encoding="utf-8"))
    assert kept["jour"] == "2026-12-03" and kept["rows"][0]["valeurs"]["fes"] == "installé"
    instantane.ecrire(tmp_path, instantane.prendre(old, date(2026, 12, 4)))      # plus récent : remplace
    assert json.loads(path.read_text(encoding="utf-8"))["jour"] == "2026-12-04"


def test_r4_10_the_export_command_says_it_kept_the_newer_snapshot(workspace, lundi, capsys):
    instantane.ecrire(workspace / "instantanes", export.instantane_de_la_semaine(lundi, date(2026, 12, 9)))
    assert cli.main(["export", str(workspace / "export"), "--jour", "2026-12-08"]) == 0
    assert "plus récent" in capsys.readouterr().out
    kept = json.loads((workspace / "instantanes" / "instantane-2026-12-07.json").read_text(encoding="utf-8"))
    assert kept["jour"] == "2026-12-09"


# ---------------------------------------------------------------- R4-11 : phrases justes

def test_r4_11a_followed_terms_say_no_local_precision_in_morocco(tmp_path, monkeypatch):
    store = RawStore(tmp_path / "data")
    recs = [make_record("autocomplete", z, "suggest", "term:mocktail", vals, {"engine": "google"})
            for z, vals in (("US", ["mocktail", "mocktail recipe", "mocktail bar"]), ("AE", ["mocktail dubai", "mocktail"]),
                            ("MA", ["mocktail"]))]
    store.append("autocomplete", recs, MONDAY)
    out = termes.pour_le_plan(store, MONDAY, terms=[{"id": "mocktail", "fr": ["mocktail"]}])
    assert out["lignes"] == ["mocktail : cherché à USA et Dubaï, sans précision locale au Maroc (prix, ville, « maroc »)"] \
        or out["lignes"] == ["mocktail : cherché à Dubaï et USA, sans précision locale au Maroc (prix, ville, « maroc »)"]
    _, plan = built(tmp_path, monkeypatch)
    plan["vision"]["termes"] = {**out, "ancien": False}
    text = txt(plan).replace("\n  ", " ")
    assert "sans précision locale au Maroc (prix, ville, « maroc ») : mocktail." in text
    assert "pas encore au Maroc" not in text


def test_r4_11b_the_number_of_other_apps_is_the_real_one(tmp_path, monkeypatch):
    real = detection.pour_le_plan

    def fake(store, today, *a, **k):
        out = real(store, today, *a, **k)
        app = {"absente_en": ["FR", "MA"], "statuts": {}, "force": "provisoire", "mouvement": ""}
        out["apps_absentes"] = [{**app, "app": f"App {i}", "origine": "US n°1"} for i in range(6)]
        out["apps_absentes_total"] = 8
        return out
    monkeypatch.setattr(detection, "pour_le_plan", fake)
    _, plan = built(tmp_path, monkeypatch)
    assert plan["vision"]["apps_absentes_total"] == 8
    assert "et 5 autres." in txt(plan).replace("\n  ", " ")


def test_r4_11b_detection_gives_the_total_before_cutting(workspace):
    st = RawStore(workspace / "data")
    for d in (date(2026, 12, 2), date(2026, 12, 3)):
        st.append("apple_charts", [make_record("apple_charts", "US", "rank", f"ios:{i}", i, {"chart": "top-free", "name": f"App {i}"})
                                   for i in range(1, 10)], d)
        st.append("apple_lookup", [make_record("apple_lookup", z, "availability", f"ios:{i}", int(z in ("US", "GB")),
                                               {"release_date": "2026-09-08"} if z in ("US", "GB") else {})
                                   for i in range(1, 10) for z in ("US", "GB", "FR", "MA")], d)
    plan = detection.pour_le_plan(st, date(2026, 12, 4))
    assert len(plan["apps_absentes"]) == 6 and plan["apps_absentes_total"] == 9
    assert "couloir_france_maroc_total" in plan


def test_r4_11c_an_old_demand_survey_shows_nothing_new(tmp_path, monkeypatch):
    from radar import demande

    _, plan = built(tmp_path, monkeypatch)
    plan["vision"]["demande_maroc"] = [{"sujet": "padel", "suggestion": "padel fès", "signal": "", "remarque": "",
                                        "nouvelle": True}]
    plan["vision"]["demande_ancien"] = True
    text = txt(plan).replace("\n  ", " ")
    assert "padel fès (relevé ancien)." in text and "(nouveau)" not in text
    store = RawStore(tmp_path / "d2")
    store.append("autocomplete", [make_record("autocomplete", "MA", "suggest", "term:padel", ["padel fès"],
                                              {"engine": "google", "query": "padel"})], date(2026, 12, 1))
    monkeypatch.setattr(demande, "pour_le_plan", lambda store, today, limit=5: plan["vision"]["demande_maroc"])
    v = semaine.vision(store, MONDAY)
    assert v["demande_ancien"] is True


# ---------------------------------------------------------------- R4-12 : actions du jour d'abord

def test_r4_12_today_actions_come_first_and_are_not_cut(tmp_path, monkeypatch):
    from radar import ventes, villes

    def boom(*a, **k):
        raise KeyError("label")
    monkeypatch.setattr(villes, "table", boom)
    monkeypatch.setattr(ventes, "pour_le_plan", lambda *a, **k: {"reassortir": [{"produit": "theiere", "reassort_pieces": 6}]})
    _, plan = built(tmp_path, monkeypatch)
    genres = [a["genre"] for a in plan["a_faire"]]
    assert genres[:2] == ["commander", "erreur"] and len(genres) == 5
    assert [a["quand"] for a in plan["a_faire"]] == sorted(a["quand"] for a in plan["a_faire"])
    head = txt(plan).split("\n\nMagasin")[0]
    assert head.index("1. Avant le 28 décembre") < head.index("2. Aujourd'hui : corriger")


def test_r4_12_an_old_survey_stays_first():
    plan = {"releve": "2026-11-23", "age_releve_jours": 14, "erreurs_techniques": ["villes : KeyError"],
            "saisons": [{"id": "r", "label": "Ramadan", "statut": "commander", "date_limite_commande": "2026-12-28"}]}
    genres = [a["genre"] for a in semaine.actions(plan, MONDAY)]
    assert genres[:3] == ["relevé", "commander", "erreur"]


# ---------------------------------------------------------------- R4-13 : ligne trop longue

def test_r4_13_a_too_long_line_keeps_its_place_and_is_cut_at_a_space(monkeypatch):
    long_line = " ".join(f"mot{i}" for i in range(900))
    monkeypatch.setattr(semaine, "blocs", lambda plan: ["Titre\nligne courte\n" + long_line + "\nfin du bloc", "Autre bloc"])
    msgs = semaine.messages({}, limite=1000)
    text = "\n".join(msgs)
    assert all(len(m) <= 1000 for m in msgs)
    assert text.index("ligne courte") < text.index("mot0 ") < text.index("mot899") < text.index("fin du bloc")
    words = [w for m in msgs for w in m.split()]
    assert [w for w in words if w.startswith("mot")] == [f"mot{i}" for i in range(900)]   # aucun mot coupé ni perdu


# ---------------------------------------------------------------- semaine --fichier (docs du plugin)

def test_semaine_fichier_prints_the_last_plan_written(workspace, lundi, capsys):
    assert cli.main(["semaine", "--fichier"]) == 1
    assert "aucun plan" in capsys.readouterr().err
    semaine.run(datetime(2026, 11, 30, 6, 7, tzinfo=timezone.utc))
    semaine.run(NOW)
    (workspace / "semaine" / "plan-brouillon.json").write_text("{}", encoding="utf-8")   # pas un plan daté : ignoré
    assert cli.main(["semaine", "--fichier"]) == 0
    printed = capsys.readouterr().out.strip()
    assert printed == str(workspace / "semaine" / "plan-2026-12-07.json")
