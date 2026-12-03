"""Plan de la semaine : saisons, choix des produits à pousser, changements, vue d'ensemble, envoi."""

from datetime import date, datetime, timezone

from radar import assortiment, semaine
from radar.storage import RawStore, make_record

CITIES = [{"id": "casablanca", "query": "casablanca", "match": "\\bcasa(blanca)?\\b"},
          {"id": "fes", "query": "fès", "match": "\\bfes\\b"}]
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
                                  "paris_vers_casablanca", "initiatives_france", "initiatives_maroc"}
    assert plan["vision"]["initiatives_france"], plan["vision"]["erreurs"]
    assert "Vue d'ensemble" in semaine.render(plan)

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
    assert out["post_status"] == 200 and sent["url"].endswith("radar-semaine") and sent["token"] == "t"
    assert (tmp_path / "ws" / "semaine" / "plan-2026-12-07.json").exists()


def test_evolution_names_the_place_that_moved():
    from radar.assortiment import _evolution
    maroc_seul = {"avant": "absent", "maintenant": "absent", "maroc_avant": "en train d'arriver", "maroc_maintenant": "installé"}
    assert _evolution(maroc_seul) == "Maroc en train d'arriver → installé"
    fes = {"avant": "à peine", "maintenant": "installé", "maroc_avant": "installé", "maroc_maintenant": "installé"}
    assert _evolution(fes) == "Fès à peine → installé"
