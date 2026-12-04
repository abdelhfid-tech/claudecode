"""Radar produits : découverte filtrée, risques, comparaison Casablanca / Fès."""

from datetime import date

from radar import produits
from radar.collectors.produits import AutocompleteProduits
from radar.storage import RawStore, make_record

CFG = {
    "top_products": 5,
    "cities": ["casablanca", "fes"],
    "city_ar": {"casablanca": "الدار البيضاء", "fes": "فاس"},
    "city_ar_match": {"casablanca": "الدار البيضاء|كازا", "fes": "فاس"},
    "discovery": [{"prefix": "prix ", "letters": "t", "hl": "fr", "lang": "fr", "require": "\\b(maroc|dh)\\b"},
                  {"prefix": "ثمن ", "letters": "ك", "hl": "ar", "lang": "ar"}],
    "filters": {
        "strip": ["^prix ", "^ثمن ", "\\b(au|en|du|a)? ?maroc\\b", "بالمغرب", "في المغرب", "\\b20[0-9]{2}\\b"],
        "exclude": ["\\b(tesla|toyota|clio)\\b", "كليو", "الذهب"],
    },
    "risks": [{"label": "électronique", "pattern": "كاميرا|كاميرات|\\bcamera\\b"}],
}


def test_discovery_extracts_products_and_drops_cars_and_gold():
    found = [{"query": "prix t", "lang": "fr", "suggestions": ["prix trottinette électrique maroc", "prix tesla maroc",
                                                              "prix trottinette électrique xiaomi maroc", "prix goncourt 2026"]},
             {"query": "ثمن ك", "lang": "ar", "suggestions": ["ثمن كاميرات المراقبة بالمغرب", "ثمن كليو 5 في المغرب 2026",
                                                             "ثمن الذهب بالمغرب"]}]
    out = produits.discover(found, CFG)
    assert [p["cle"] for p in out] == ["trottinette electrique", "trottinette electrique xiaomi", "كاميرات المراقبة"]
    assert out[2]["lang"] == "ar"
    assert produits.risks("كاميرات المراقبة", CFG) == ["électronique"]


def test_casablanca_installed_but_not_yet_in_fes(tmp_path, monkeypatch):
    cities = {"casablanca": {"id": "casablanca", "query": "casablanca", "match": "\\bcasa(blanca)?\\b"},
              "fes": {"id": "fes", "query": "fès", "match": "\\bfes\\b"}}
    monkeypatch.setattr(produits.settings, "load",
                        lambda name, *a, **k: {"source": {"autocomplete_villes": {"cities": list(cities.values())}}})
    store = RawStore(tmp_path)
    d = date(2026, 11, 30)
    store.append("autocomplete_produits", [
        make_record("autocomplete_produits", "MA", "suggest_discovery", "q:prix t", ["prix trottinette électrique maroc"],
                    {"query": "prix t", "lang": "fr"}),
        make_record("autocomplete_produits", "MA", "suggest_product_city", "produit:trottinette electrique|casablanca",
                    ["trottinette electrique casablanca", "trottinette electrique casablanca prix",
                     "magasin trottinette electrique casablanca", "trottinette electrique casablanca derb ghallef"],
                    {"cle": "trottinette electrique", "city": "casablanca", "query": "trottinette electrique casablanca"}),
        make_record("autocomplete_produits", "MA", "suggest_product_city", "produit:trottinette electrique|fes",
                    ["trottinette electrique fes", "trottinette electrique festival"],
                    {"cle": "trottinette electrique", "city": "fes", "query": "trottinette electrique fès"}),
    ], d)
    rows = produits.table(store, cfg=CFG)
    assert len(rows) == 1
    r = rows[0]
    assert r["casablanca"] == "installé" and r["fes"] == "à peine"
    assert r["verdict"] == "Installé à Casablanca, pas encore à Fès" and r["a_saisir_fes"] is True
    assert "derb ghallef" in r["precisions_casablanca"]
    assert "Fès" in produits.render(rows)


def test_collector_discovers_then_checks_cities(monkeypatch):
    from types import SimpleNamespace

    import json as _json

    answers = {
        "prix%20t": ["prix trottinette électrique maroc", "prix tesla maroc"],
        "%D8%AB%D9%85%D9%86%20%D9%83": ["ثمن كاميرات المراقبة بالمغرب"],
    }

    class Client:
        def __init__(self):
            self.urls = []

        def request(self, url, *a, **k):
            self.urls.append(url)
            q = url.split("&q=")[1]
            body = _json.dumps([q, answers.get(q, [])]).encode()
            return SimpleNamespace(ok=True, body=body, status=200, error=None)

    monkeypatch.setattr("radar.collectors.produits.settings.load",
                        lambda name, *a, **k: {"source": {"autocomplete_villes": {"cities": [
                            {"id": "casablanca", "query": "casablanca"}, {"id": "fes", "query": "fès"}]}}})
    client = Client()
    ctx = SimpleNamespace(client=client, source_config={"config": CFG}, now=None, zone_ok=lambda z: True)
    res = AutocompleteProduits().collect(ctx)
    kinds = [r["kind"] for r in res.records]
    assert kinds.count("suggest_discovery") == 2 and kinds.count("suggest_product_city") == 4
    city_queries = [r["meta"]["query"] for r in res.records if r["kind"] == "suggest_product_city"]
    assert "trottinette electrique fès" in city_queries and "كاميرات المراقبة فاس" in city_queries


def test_real_config_excludes_medical_acts_and_car_fluids():
    from radar import produits
    cfg = produits.load_config()
    for item in ("زراعة الاسنان", "adblue", "implant dentaire"):
        assert produits.excluded(produits.norm_u(item), cfg), item
    assert not produits.excluded(produits.norm_u("theiere"), cfg)


# ---------------------------------------------------------------- produits invendables, seuils, Golfe (lot B)

import json  # noqa: E402
from types import SimpleNamespace  # noqa: E402

from radar.storage import RunLog  # noqa: E402

CITIES = [{"id": "casablanca", "query": "casablanca", "match": "\\bcasa(blanca)?\\b"},
          {"id": "fes", "query": "fès", "match": "\\bfes\\b"}]


def fake_cities(monkeypatch):
    monkeypatch.setattr(produits.settings, "load", lambda name, *a, **k: {"source": {"autocomplete_villes": {"cities": CITIES}}})


def test_real_config_drops_unsellable_products_before_scoring():
    cfg = produits.load_config()
    for item in ("volvo xc60", "visite technique", "fucidine", "mebo", "ultra levure 30", "comparison", "جاك دانيال",
                 "نقرة 925", "price tag", "gift card", "jack daniels", "ويسكي"):
        assert produits.excluded(produits.norm_u(item), cfg), item
    for item in ("plaid", "lattafa khamrah", "kunafa chocolate", "bougie parfumee"):
        assert not produits.excluded(produits.norm_u(item), cfg), item


def test_real_config_risks_phones_but_not_any_ultra():
    cfg = produits.load_config()
    assert any("électronique" in r for r in produits.risks("z fold 8", cfg))
    assert any("électronique" in r for r in produits.risks("huawei pura x", cfg))
    assert any("électronique" in r for r in produits.risks("samsung s26 ultra", cfg))
    assert not any("électronique" in r for r in produits.risks("creme ultra hydratante", cfg))
    assert any("contrefaçon" in r for r in produits.risks("ugg", cfg))
    assert produits.family_of("lattafa khamrah", cfg) == "soin"
    assert produits.family_of("lave vaisselle", cfg) == ""


def test_installed_in_casablanca_needs_three_precisions_and_fes_must_answer():
    assert produits.verdict(3, 1) == produits.V_CASA
    assert produits.verdict(2, 0) == produits.V_ARRIVE                      # une ou deux précisions : ça arrive
    assert produits.verdict(3, 0, mesure_fes=False) == produits.V_NON_MESURE  # Google muet à Fès
    assert produits.verdict(0, 0, maroc=0, foreign=True) == produits.V_ETRANGER
    assert produits.verdict(1, 3) == produits.V_FES


def test_failed_fes_check_reads_as_not_measured(tmp_path, monkeypatch):
    fake_cities(monkeypatch)
    store = RawStore(tmp_path)
    store.append("autocomplete_produits", [
        make_record("autocomplete_produits", "MA", "suggest_discovery", "q:prix t", ["prix trottinette électrique maroc"],
                    {"query": "prix t", "lang": "fr"}),
        make_record("autocomplete_produits", "MA", "suggest_product_city", "produit:trottinette electrique|casablanca",
                    ["trottinette electrique casablanca prix", "magasin trottinette electrique casablanca",
                     "trottinette electrique casablanca derb ghallef"],
                    {"cle": "trottinette electrique", "city": "casablanca", "query": "trottinette electrique casablanca"}),
    ], date(2026, 12, 7))
    r = produits.table(store, cfg=CFG)[0]
    assert r["fes"] == "non mesuré" and r["verdict"] == produits.V_NON_MESURE


def test_gulf_entries_reach_city_checks_through_their_quota_and_keep_their_family():
    cfg = {**CFG, "top_products": 2,
           "discovery": CFG["discovery"] + [{"prefix": "perfume ", "letters": "k", "hl": "en", "gl": "ae", "lang": "en",
                                             "origin": "Dubaï", "famille": "soin", "quota": 1}],
           "filters": {**CFG["filters"], "strip": CFG["filters"]["strip"] + ["^perfume "]}}
    found = [{"query": "prix t", "lang": "fr", "gl": "ma", "suggestions": ["prix tapis maroc", "prix tapis maroc", "prix tente maroc",
                                                                           "prix tente maroc", "prix tasse maroc"]},
             {"query": "perfume k", "lang": "en", "gl": "ae", "origin": "Dubaï", "suggestions": ["perfume kayali vanilla"]}]
    picked = produits.select(produits.discover(found, cfg), cfg)
    assert [p["produit"] for p in picked] == ["kayali vanilla", "tapis"]
    assert picked[0]["famille"] == "soin"


def test_collector_checks_foreign_products_in_morocco_first(monkeypatch):
    answers = {"perfume%20k": ["perfume kayali vanilla", "perfume khamrah lattafa"],
               "kayali%20vanilla%20maroc": ["kayali vanilla maroc prix"], "khamrah%20lattafa%20maroc": []}
    cfg = {**CFG, "discovery": [{"prefix": "perfume ", "letters": "k", "hl": "en", "gl": "ae", "lang": "en",
                                 "origin": "Dubaï", "famille": "soin"}],
           "filters": {"strip": ["^perfume "], "exclude": []}}

    class Client:
        def __init__(self):
            self.queries = []

        def request(self, url, *a, **k):
            q = url.split("&q=")[1]
            self.queries.append(q)
            return SimpleNamespace(ok=True, body=json.dumps([q, answers.get(q, [])]).encode(), status=200, error=None)

    monkeypatch.setattr("radar.collectors.produits.settings.load",
                        lambda name, *a, **k: {"source": {"autocomplete_villes": {"cities": CITIES}}})
    client = Client()
    AutocompleteProduits().collect(SimpleNamespace(client=client, source_config={"config": cfg}, now=None, zone_ok=lambda z: True))
    assert "kayali%20vanilla%20maroc" in client.queries and "kayali%20vanilla%20f%C3%A8s" in client.queries
    assert "khamrah%20lattafa%20maroc" in client.queries
    assert not any(q.startswith("khamrah%20lattafa%20casablanca") for q in client.queries)   # pas d'écho au Maroc


def test_foreign_product_without_echo_in_morocco_is_an_import_idea(tmp_path, monkeypatch):
    fake_cities(monkeypatch)
    store = RawStore(tmp_path)
    store.append("autocomplete_produits", [
        make_record("autocomplete_produits", "AE", "suggest_discovery", "q:ae:perfume k", ["perfume khamrah lattafa"],
                    {"query": "perfume k", "lang": "en", "origin": "Dubaï"}),
        make_record("autocomplete_produits", "MA", "suggest_product_city", "produit:khamrah lattafa|maroc", ["lattafa maroc"],
                    {"cle": "khamrah lattafa", "city": "maroc", "query": "khamrah lattafa maroc"}),
    ], date(2026, 12, 7))
    cfg = {**CFG, "filters": {"strip": ["^perfume "], "exclude": []},
           "discovery": [{"prefix": "perfume ", "letters": "k", "hl": "en", "gl": "ae", "lang": "en", "origin": "Dubaï"}]}
    r = produits.table(store, cfg=cfg)[0]
    assert r["verdict"] == produits.V_ETRANGER and r["niveau_maroc"] == 0
    plan = produits.pour_le_plan(store, date(2026, 12, 7), cfg=cfg)
    assert plan["etranger"][0]["produit"] == "khamrah lattafa"


def test_plan_list_skips_phones_and_counterfeits(tmp_path, monkeypatch):
    fake_cities(monkeypatch)
    cfg = {**CFG, "risks": [{"label": "électronique", "pattern": "\\biphone\\b"},
                            {"label": "contrefaçon possible", "pattern": "\\bugg\\b"}],
           "familles": {"maison": "\\bplaid\\b"}}
    recs = [make_record("autocomplete_produits", "MA", "suggest_discovery", "q:prix t",
                        ["prix iphone maroc", "prix ugg maroc", "prix plaid maroc", "prix tente maroc"], {"query": "prix t", "lang": "fr"})]
    for p in ("iphone", "ugg", "plaid", "tente"):
        recs.append(make_record("autocomplete_produits", "MA", "suggest_product_city", f"produit:{p}|casablanca",
                                [f"{p} casablanca prix", f"{p} casablanca magasin", f"{p} casablanca maarif"],
                                {"cle": p, "city": "casablanca", "query": f"{p} casablanca"}))
        recs.append(make_record("autocomplete_produits", "MA", "suggest_product_city", f"produit:{p}|fes", [f"{p} fes"],
                                {"cle": p, "city": "fes", "query": f"{p} fès"}))
    store = RawStore(tmp_path)
    store.append("autocomplete_produits", recs, date(2026, 12, 7))
    plan = produits.pour_le_plan(store, date(2026, 12, 7), cfg=cfg)
    assert [p["produit"] for p in plan["produits"]] == ["plaid", "tente"] and plan["ecartes"] == 2
    rows = {r["produit"]: r for r in produits.table(store, cfg=cfg)}
    assert rows["tente"]["faisabilite"] == 50 and rows["tente"]["pourquoi_faisabilite"] == "catégorie inconnue, à vérifier"
    assert rows["plaid"]["faisabilite"] == 100


def test_a_cut_product_survey_is_completed_from_the_previous_week(tmp_path, monkeypatch):
    fake_cities(monkeypatch)
    store = RawStore(tmp_path)

    def day(d, with_checks):
        recs = [make_record("autocomplete_produits", "MA", "suggest_discovery", "q:prix t", ["prix tente maroc"],
                            {"query": "prix t", "lang": "fr"})]
        if with_checks:
            recs.append(make_record("autocomplete_produits", "MA", "suggest_product_city", "produit:tente|casablanca",
                                    ["tente casablanca prix", "tente casablanca magasin", "tente casablanca decathlon"],
                                    {"cle": "tente", "city": "casablanca", "query": "tente casablanca"}))
        store.append("autocomplete_produits", recs, d)

    day(date(2026, 11, 30), True)
    day(date(2026, 12, 7), False)
    RunLog(tmp_path).append({"ts": "2026-12-07T05:00:00Z", "source": "autocomplete_produits", "units_total": 4, "units_ok": 1})
    snap = produits.snapshot(store, None, CFG)
    assert snap["couverture"] == 0.25 and "incomplet" in snap["avertissement"] and "2026-11-30" in snap["avertissement"]
    r = produits.table(store, cfg=CFG)[0]
    assert r["casablanca"] == "installé" and r["repris_du"] == "2026-11-30"
