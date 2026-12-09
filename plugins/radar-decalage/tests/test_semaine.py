"""Plan de la semaine : saisons, choix des produits à pousser, changements, vue d'ensemble, envoi."""

import json
from datetime import date, datetime, timezone

from radar import assortiment, semaine
from radar.storage import RawStore, make_record

CITIES = [{"id": "casablanca", "label": "Casablanca", "query": "casablanca", "match": "\\bcasa(blanca)?\\b"},
          {"id": "fes", "label": "Fès", "query": "fès", "match": "\\bfes\\b"}]
CFG = {
    "city": "fes", "leader": "casablanca",
    "national": {"fr": "maroc", "ar": "المغرب", "match": "\\bmaroc\\b|المغرب"},
    "intents": {"prix": "\\bprix\\b", "en_ligne": "\\blivraison\\b"},
    "risques": [{"label": "contrefaçon possible", "pattern": "\\bcrocs\\b"}],
    "saison": [{"id": "ramadan", "label": "Ramadan", "debut": "2027-02-08", "fin": "2027-03-09", "prepa_semaines": 10, "commande_semaines": 6},
               {"id": "rentree", "label": "Rentrée", "debut": "2027-08-25", "fin": "2027-09-15", "prepa_semaines": 8, "commande_semaines": 4}],
    "famille": [{"id": "cuisine", "label": "Cuisine", "role": "magasin", "concepts": [{"fr": "theiere", "saisons": ["ramadan"]}, {"fr": "tasse cafe"}]},
                {"id": "nuit", "label": "Nuit", "role": "en_ligne", "concepts": [{"fr": "pyjama satin"}, {"fr": "crocs"}]},
                {"id": "hygiene", "label": "Hygiène", "role": "vision", "concepts": [{"fr": "shampoing"}]}],
    "ecosysteme": [{"role": "Clients professionnels", "termes": [{"terme": "clinique", "coffret": "Naissance"}]}],
}
DATA = {
    "theiere fès": ["theiere fès", "theiere fès prix", "theiere fes magasin", "theiere fès medina"],
    "theiere maroc": ["theiere maroc prix"],
    "tasse cafe fès": [], "tasse cafe maroc": ["tasse cafe maroc"],
    "pyjama satin maroc": ["pyjama satin maroc livraison", "pyjama satin maroc prix"],
    "crocs casablanca": ["crocs casablanca", "crocs casablanca prix", "crocs casa magasin"],
    "shampoing fès": ["shampoing fès prix", "shampoing fes pharmacie"], "shampoing maroc": ["shampoing maroc prix", "shampoing maroc jumia"],
    "clinique fès": ["clinique fès", "clinique fès urgence", "clinique fes maternite", "clinique fès atlas"],
}


def txt(plan):
    """Le texte du plan, espaces insécables remplacées (elles évitent un « : » en début de ligne)."""
    return semaine.render(plan).replace("\u00a0", " ")


def fake_sources(monkeypatch):
    real = assortiment.settings.load

    def load(name, *a, **k):
        if name == "sources":
            data = real(name, *a, **k)
            data.setdefault("source", {}).setdefault("autocomplete_villes", {})["cities"] = CITIES
            return data
        return real(name, *a, **k)
    monkeypatch.setattr(assortiment.settings, "load", load)


def write_day(store, day, data):
    records = [make_record("autocomplete_assortiment", "MA", "suggest_assortment", q["query"], data.get(q["query"], []), q)
               for q in assortiment.plan(CFG)]
    store.append("autocomplete_assortiment", records, day)


def test_seasons_status_says_what_to_do_now():
    st = {s["id"]: s for s in assortiment.seasons_status(CFG, date(2026, 12, 7))}
    assert st["ramadan"]["statut"] == "commander" and st["ramadan"]["date_limite_commande"] == "2026-12-28"
    assert "rentree" not in st          # trop loin dans l'horizon de 14 semaines
    assert {s["id"]: s for s in assortiment.seasons_status(CFG, date(2027, 2, 1))}["ramadan"]["statut"] == "trop tard pour commander"
    assert {s["id"]: s for s in assortiment.seasons_status(CFG, date(2027, 2, 20))}["ramadan"]["statut"] == "en cours"


def test_weekly_plan_pushes_fes_demand_and_season_and_skips_counterfeit(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    store = RawStore(tmp_path)
    write_day(store, date(2026, 11, 30), {**DATA, "theiere fès": ["theiere fès"]})
    write_day(store, date(2026, 12, 7), DATA)
    plan = assortiment.weekly_plan(store, date(2026, 12, 7), CFG)
    picks = [p["terme"] for p in plan["a_pousser"]]
    assert picks[0] == "theiere" and "crocs" not in picks and "pyjama satin" in picks
    assert "Ramadan : commander" in plan["a_pousser"][0]["pourquoi"]
    assert plan["changements"]["monte"][0]["terme"] == "theiere"
    assert plan["pros"][0]["coffret"] == "Naissance"
    assert plan["hors_rayon"][0]["terme"] == "shampoing"
    assert "contrefaçon possible" in plan["alertes"]
    text = assortiment.render_plan(plan)
    assert "À pousser cette semaine" in text and "Hors rayon" in text


def test_semaine_adds_the_big_picture_and_posts(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    store = RawStore(tmp_path)
    write_day(store, date(2026, 12, 7), DATA)
    monkeypatch.setattr(semaine.assortiment, "load_config", lambda: CFG)
    plan = semaine.build(store, date(2026, 12, 7))
    assert set(plan["vision"]) >= {"tendances", "apps_absentes", "produits_casablanca_avant_fes", "casablanca_vers_fes",
                                  "paris_vers_casablanca", "initiatives_france", "initiatives_maroc", "predictions",
                                  "termes", "demande_maroc", "presse", "reperages", "regles", "verrous", "changements",
                                  "initiatives", "erreurs", "erreurs_techniques"}
    assert plan["erreurs_techniques"] == [] and plan["vision"]["erreurs_techniques"] == []
    assert plan["vision"]["initiatives_france"], plan["vision"]["erreurs"]
    assert plan["vision"]["initiatives"]["scenario"] == "profil_ia"
    text = txt(plan)
    for title in ("Cette semaine", "Magasin", "Vue d'ensemble", "Initiatives digitales", "État du relevé"):
        assert title in text, title
    assert max(len(line) for line in text.splitlines()) <= semaine.LARGEUR

    sent = {}

    class Resp:
        status = 200

        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

    def opener(req, timeout=0):
        sent["url"], sent["token"] = req.full_url, req.headers.get("X-radar-token")
        return Resp()

    monkeypatch.setattr(semaine.paths, "data_dir", lambda: tmp_path)
    monkeypatch.setattr(semaine.paths, "workspace", lambda: tmp_path / "ws")
    out = semaine.run(datetime(2026, 12, 7, 6, 7, tzinfo=timezone.utc), post_url="https://n8n.example/webhook/radar-semaine",
                      token="t", opener=opener)
    assert out["post_status"] == 200 and out["post_error"] is None
    assert sent["url"].endswith("radar-semaine") and sent["token"] == "t"
    assert (tmp_path / "ws" / "semaine" / "plan-2026-12-07.json").exists()


def test_evolution_names_the_place_that_moved():
    from radar.assortiment import _evolution
    maroc_seul = {"avant": "absent", "maintenant": "absent", "maroc_avant": "en train d'arriver", "maroc_maintenant": "installé"}
    assert _evolution(maroc_seul) == "Maroc en train d'arriver → installé"
    fes = {"avant": "à peine", "maintenant": "installé", "maroc_avant": "installé", "maroc_maintenant": "installé"}
    assert _evolution(fes) == "Fès à peine → installé"


# ---------------------------------------------------------------- radar complet du lundi

def built(tmp_path, monkeypatch, day=date(2026, 12, 7), **kw):
    fake_sources(monkeypatch)
    monkeypatch.setattr(semaine.assortiment, "load_config", lambda: CFG)
    store = RawStore(tmp_path / "data")
    write_day(store, date(2026, 11, 30), {**DATA, "theiere fès": ["theiere fès"]})
    write_day(store, date(2026, 12, 7), DATA)
    return store, semaine.build(store, day, entries=[], **kw)


def test_the_plan_opens_with_three_to_five_dated_actions(tmp_path, monkeypatch):
    _, plan = built(tmp_path, monkeypatch)
    actions = plan["a_faire"]
    assert 3 <= len(actions) <= 5
    assert actions[0]["genre"] == "commander" and actions[0]["echeance"] == "2026-12-28"
    assert "theiere" in actions[0]["action"]
    assert all(date.fromisoformat(a["quand"]).weekday() != 6 for a in actions)      # jamais un dimanche
    assert {"rayon", "en ligne", "appeler"} <= {a["genre"] for a in actions}
    head = txt(plan).split("\n\nMagasin")[0]
    assert "1. Avant le 28 décembre : commander pour Ramadan" in head
    assert "Mardi 8 décembre" in head


def test_a_crash_is_reported_as_an_error_not_as_a_missing_survey(tmp_path, monkeypatch):
    from radar import villes

    def boom(*a, **k):
        raise KeyError("label")
    monkeypatch.setattr(villes, "table", boom)
    _, plan = built(tmp_path, monkeypatch)
    errors = plan["erreurs_techniques"]
    assert len(errors) == 1 and errors[0].startswith("villes : KeyError 'label' (test_semaine.py:")
    assert not any("villes" in e for e in plan["vision"]["erreurs"])
    assert "Parties du plan en erreur, à signaler : villes." in plan["alerte"]
    text = txt(plan)
    assert "Parties du plan en erreur, à signaler : villes : KeyError" in text
    assert plan["vision"]["initiatives_france"]          # le reste du plan est là


def test_an_unreadable_settings_file_is_a_clear_error(tmp_path, monkeypatch, workspace):
    (workspace / "config").mkdir()
    (workspace / "config" / "reactive.toml").write_text('exclude_patterns = ["oubli\n', encoding="utf-8")
    _, plan = built(tmp_path, monkeypatch)
    assert any(e.startswith("réglages du contenu réactif : Réglages illisibles") for e in plan["erreurs_techniques"])
    assert plan["a_faire"] and plan["releve"]


def test_parts_without_survey_say_so(tmp_path, monkeypatch):
    _, plan = built(tmp_path, monkeypatch)
    v = plan["vision"]
    assert "produits recherchés au Maroc : pas encore de relevé" in v["erreurs"]
    assert "relevé ville par ville : pas encore de relevé" in v["erreurs"]
    text = txt(plan)
    assert "Presse métier : source pas encore activée." in text
    assert "Sans relevé ou trop vieux :" in text


def test_apps_list_drops_excluded_topics_and_keeps_app_names_with_a_dash(tmp_path, monkeypatch):
    from radar import detection, reactive

    real = detection.pour_le_plan

    def fake(store, today, *a, **k):
        out = real(store, today, *a, **k)
        app = {"absente_en": ["FR", "MA"], "statuts": {}, "force": "provisoire", "mouvement": ""}
        out["apps_absentes"] = [{**app, "app": "Election Night Live", "origine": "US n°2"},
                                {**app, "app": "PineDrama - Short Dramas", "origine": "US n°11"}]
        return out
    monkeypatch.setattr(detection, "pour_le_plan", fake)
    monkeypatch.setattr(reactive, "build", lambda store, today, cfg=None, sent=None: [
        {"id": "app:1", "kind": "app", "title": "Muse", "presence": {}, "signal": {}},
        {"id": "trend:x", "kind": "tendance_recherche", "title": "nikon z70", "presence": {}, "signal": {}}])
    _, plan = built(tmp_path, monkeypatch)
    assert [a["app"] for a in plan["vision"]["apps_absentes"]] == ["PineDrama - Short Dramas"]
    assert [t["titre"] for t in plan["vision"]["tendances"]] == ["nikon z70"]      # les apps ont leur liste
    assert "PineDrama (n°11 aux États-Unis, absente en France et au Maroc)" in txt(plan).replace("\n  ", " ")


def test_messages_fit_telegram_and_lose_nothing(tmp_path, monkeypatch):
    _, plan = built(tmp_path, monkeypatch)
    plan["en_ligne"] = [{**plan["en_ligne"][0], "terme": f"produit {i}"} for i in range(400)]
    plan["alertes"] = [f"vérification {i} " + "x" * 60 for i in range(80)]
    msgs = semaine.messages(plan)
    assert len(msgs) >= 2 and all(len(m) <= semaine.LIMITE_MESSAGE for m in msgs)
    assert "\n\n".join(msgs).replace("\n\n", "\n") == semaine.render(plan).replace("\n\n", "\n")
    assert msgs == semaine.messages(plan)
    assert plan["messages"] and all(len(m) <= semaine.LIMITE_MESSAGE for m in plan["messages"])


def test_the_previous_plan_feeds_the_initiatives(tmp_path, monkeypatch, workspace):
    _, first = built(tmp_path, monkeypatch, day=date(2026, 12, 7))
    folder = workspace / "semaine"
    folder.mkdir()
    first["vision"]["initiatives"]["date"] = "2026-11-30"
    (folder / "plan-2026-11-30.json").write_text(json.dumps(first, ensure_ascii=False), encoding="utf-8")
    (folder / "plan-2026-12-14.json").write_text("{}", encoding="utf-8")            # plus récent : ignoré
    assert semaine.plan_precedent(folder, date(2026, 12, 7))["vision"]["initiatives"]["date"] == "2026-11-30"
    _, plan = built(tmp_path / "b", monkeypatch, day=date(2026, 12, 7))
    assert plan["vision"]["initiatives"]["inchange_depuis"] == "2026-11-30"
    assert "Choix inchangé depuis le 30 novembre." in txt(plan)


def test_without_survey_the_plan_is_still_sent_with_health_and_an_alert(tmp_path, monkeypatch):
    from urllib.error import URLError

    monkeypatch.setattr(semaine.paths, "data_dir", lambda: tmp_path / "data")
    monkeypatch.setattr(semaine.paths, "workspace", lambda: tmp_path / "ws")
    RunLog = semaine.RunLog
    RunLog(tmp_path / "data").append({"ts": "2026-12-01T05:00:00+00:00", "source": "apple_charts", "units_total": 4,
                                      "units_ok": 4, "errors": []})
    sent = {}

    class Resp:
        status = 204

        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

    def opener(req, timeout=0):
        sent["body"] = json.loads(req.data)
        return Resp()
    now = datetime(2026, 12, 7, 6, 7, tzinfo=timezone.utc)
    out = semaine.run(now, post_url="https://n8n.example/webhook/radar-semaine", opener=opener)
    body = sent["body"]
    assert out["post_status"] == 204 and body["releve"] is None
    assert body["alerte"].startswith("Pas de relevé de l'assortiment")
    assert body["sante"] and body["alertes_sante"] and body["a_faire"][0]["genre"] == "relevé"
    assert body["messages"] and "Classements App Store" in "\n".join(body["messages"])
    saved = json.loads((tmp_path / "ws" / "semaine" / "plan-2026-12-07.json").read_text(encoding="utf-8"))
    assert saved["semaine_du"] == "2026-12-07"
    assert not list((tmp_path / "ws" / "semaine").glob(".*tmp"))                     # écriture atomique

    def down(req, timeout=0):
        raise URLError(ConnectionRefusedError())
    out = semaine.run(now, post_url="https://n8n.example/webhook/radar-semaine", opener=down, sleep=lambda s: None)
    assert out["post_status"] == 0 and out["post_error"] == "n8n injoignable (connexion refusée)"


def test_the_plan_reminds_to_check_tiktok_once_a_week(tmp_path, monkeypatch):
    """TikTok n'a pas d'API de tendances : le lundi, 5 minutes sur le Creative Center, puis « radar saisie »."""
    _, plan = built(tmp_path, monkeypatch)
    assert "Rappel TikTok (5 minutes)" in txt(plan) and "radar saisie" in txt(plan)
    calme = {"releve": True, "age_releve_jours": 0}
    todo = [a["action"] for a in semaine.actions(calme, date(2026, 12, 7))]
    assert semaine.action_a_la_main() in todo and "TikTok" in semaine.action_a_la_main()
    assert "Palmarès Amazon.fr contre Jumia : aucune liste notée" in txt(plan)
