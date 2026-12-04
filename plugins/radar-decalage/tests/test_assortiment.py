"""Relevé assortiment : plan des requêtes, niveaux par lieu, verdicts, familles, écosystème."""

from datetime import date

from radar import assortiment
from radar.collectors.assortiment import AutocompleteAssortiment
from radar.storage import RawStore, make_record

CITIES = [{"id": "casablanca", "query": "casablanca", "match": "\\bcasa(blanca)?\\b"},
          {"id": "fes", "query": "fès", "match": "\\bfes\\b"}]
CFG = {
    "city": "fes", "leader": "casablanca",
    "national": {"fr": "maroc", "ar": "المغرب", "match": "\\bmaroc\\b|المغرب"},
    "city_ar": {"fes": "فاس"}, "city_ar_match": {"fes": "فاس"},
    "intents": {"prix": "\\bprix\\b", "en_ligne": "\\blivraison\\b"},
    "famille": [{"id": "nuit", "label": "Nuit", "concepts": [{"fr": "pyjama satin", "ar": "بيجامة"}, {"fr": "plaid"}]},
                {"id": "caisse", "label": "Caisse", "impulsion": True, "concepts": [{"fr": "bonbons"}]}],
    "ecosysteme": [{"role": "Clients professionnels", "termes": ["riad"]}],
}


def fake_sources(monkeypatch):
    monkeypatch.setattr(assortiment.settings, "load",
                        lambda name, *a, **k: {"source": {"autocomplete_villes": {"cities": CITIES}}})


def test_plan_crosses_concepts_with_places_and_languages(monkeypatch):
    fake_sources(monkeypatch)
    queries = [q["query"] for q in assortiment.plan(CFG)]
    assert queries[:5] == ["pyjama satin fès", "pyjama satin casablanca", "pyjama satin maroc", "بيجامة فاس", "بيجامة المغرب"]
    assert "bonbons maroc" in queries and queries[-1] == "riad fès"
    assert len(queries) == 5 + 3 + 3 + 1


def test_verdicts_families_and_ecosystem(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    store = RawStore(tmp_path)
    day = date(2026, 11, 30)
    data = {
        "pyjama satin fès": ["pyjama satin fès", "pyjama satin fès prix", "pyjama satin femme fès", "pyjama satin fes magasin"],
        "pyjama satin casablanca": ["pyjama satin casablanca prix"],
        "pyjama satin maroc": ["pyjama satin maroc livraison", "pyjama satin maroc prix"],
        # Google répond à Fès (« plaid fes ikea » ne parle pas de plaid ici : autre suggestion sur Fès)
        "plaid fès": ["coussin fes"], "plaid casablanca": ["plaid casablanca", "plaid casablanca prix", "plaid casa magasin",
                                                          "plaid casablanca laine"],
        "plaid maroc": ["plaid maroc"],
        "bonbons fès": [], "bonbons casablanca": [], "bonbons maroc": [],
        "riad fès": ["riad fès", "riad fès medina", "riad fès pas cher", "riad fès avec piscine"],
    }
    records = []
    for q in assortiment.plan(CFG):
        if q["query"] in data:
            records.append(make_record("autocomplete_assortiment", "MA", "suggest_assortment", q["query"], data[q["query"]], q))
    store.append("autocomplete_assortiment", records, day)
    rows = {r["concept"]: r for r in assortiment.table(store, cfg=CFG)}
    assert rows["pyjama-satin"]["verdict"] == "Demandé à Fès" and rows["pyjama-satin"]["niveau_fes"] == 3
    assert set(rows["pyjama-satin"]["intentions"]) == {"prix", "en_ligne"}
    assert rows["plaid"]["verdict"] == "En avance à Casablanca"
    assert rows["bonbons"]["verdict"] == "Peu cherché sur Google"
    fams = {f["famille"]: f for f in assortiment.families(list(rows.values()), CFG)}
    assert fams["nuit"]["direction"] == "Renforcer en magasin"   # 1 concept sur 2 demandé à Fès
    assert fams["caisse"]["direction"].startswith("Achat d'impulsion")
    eco = assortiment.ecosystem(store, cfg=CFG)
    assert eco[0]["terme"] == "riad" and eco[0]["niveau"] == 3 and "medina" in eco[0]["precisions"]
    assert "Renforcer en magasin" in assortiment.render(list(rows.values()), list(fams.values()), eco)


def test_collector_records_each_query(monkeypatch):
    fake_sources(monkeypatch)

    class Resp:
        ok, status, error = True, 200, None
        body = '["x",["pyjama satin fès prix"]]'.encode()

    class Client:
        def __init__(self):
            self.urls = []

        def request(self, url):
            self.urls.append(url)
            return Resp()

    class Ctx:
        client = Client()
        source_config = {"config": CFG}
        now = None

        def zone_ok(self, z):
            return True

    res = AutocompleteAssortiment().collect(Ctx())
    assert len(res.records) == 12 and len(Ctx.client.urls) == 12
    assert res.records[0]["meta"]["place"] == "fes"


def test_family_demanded_elsewhere_is_tested_and_pushed_online():
    rows = [{"famille": "nuit", "verdict": v, "intentions": [], "terme": t, "terme_ar": ""}
            for v, t in [("En avance à Casablanca", "a"), ("Demandé au Maroc, peu localisé", "b"),
                         ("Demandé au Maroc, peu localisé", "c"), ("Peu cherché sur Google", "d"), ("Cherché, sans précision", "e")]]
    cfg = {"famille": [{"id": "nuit", "label": "Nuit"}]}
    assert assortiment.families(rows, cfg)[0]["direction"] == "Tester en magasin, pousser en ligne"
    weak = [{**r, "verdict": "Peu cherché sur Google"} for r in rows]
    assert assortiment.families(weak, cfg)[0]["direction"] == "Réduire : peu de demande visible"


def test_real_config_matches_fes_in_arabic_as_a_whole_word_only():
    import re
    from radar import settings
    cfg = settings.load("assortiment")
    fes = re.compile(cfg["city_ar_match"]["fes"])
    for s in ("اواني ريان فاس", "محلات الديكور بفاس", "زليج فاس"):
        assert fes.search(s), s
    for s in ("بخور فاسي", "صينية فاسية", "بخور فاسوخ", "ديكور فاست فود", "عطر فاسيو", "فانوس فاستر"):
        assert not fes.search(s), s


# ---------------------------------------------------------------- signal local juste (lot B)

from datetime import datetime, timezone  # noqa: E402

from radar import idees, saisons  # noqa: E402
from radar import settings as _settings  # noqa: E402

REAL = _settings.load("assortiment")


def write(store, cfg, day, data, only=None):
    """Écrit un relevé : une réponse par requête du plan (liste vide si absente de `data`)."""
    recs = [make_record("autocomplete_assortiment", "MA", "suggest_assortment", q["query"], data.get(q["query"], []), q)
            for q in assortiment.plan(cfg) if only is None or q["query"] in only]
    store.append("autocomplete_assortiment", recs, day)


def cfg_with(concepts, **extra):
    base = {**CFG, "famille": [{"id": "maison", "label": "Maison", "role": "magasin", "concepts": concepts}],
            "ecosysteme": []}
    return {**base, **extra}


def test_real_config_matches_morocco_in_arabic_as_a_whole_word_only():
    import re
    nat = re.compile(REAL["national"]["match"])
    for s in ("كيس الحمام المغرب", "صينية بالمغرب", "زربية فالمغرب", "صينية في المغرب", "زيت اركان للمغرب", "plaid maroc"):
        assert nat.search(s), s
    for s in ("كيس الحمام المغربي", "صينية مغربية", "ديكور المغربي", "كرة سلة المغربية", "بخور احمد المغربي", "plaid marocain"):
        assert not nat.search(s), s


def test_empty_and_inverted_precisions_only_count_as_a_bare_search(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    cfg = cfg_with([{"fr": "vaisselle"}])
    store = RawStore(tmp_path)
    write(store, cfg, date(2026, 12, 3), {"vaisselle fès": ["vaisselle fès", "vaisselle fes maroc", "fes vaisselle"]})
    row = assortiment.table(store, cfg=cfg)[0]
    assert row["niveau_fes"] == 1 and row["fes"] == "à peine" and row["verdict"] != "Demandé à Fès"


def test_other_meanings_of_a_word_are_excluded_per_concept_and_per_city(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    monkeypatch.setattr(assortiment.settings, "load", lambda name, *a, **k: {"source": {"autocomplete_villes": {"cities": [
        {"id": "casablanca", "query": "casablanca", "match": "\\bcasa(blanca)?\\b", "exclude": "\\b(hitam|biru|putih)\\b"},
        {"id": "fes", "query": "fès", "match": "\\bfes\\b"}]}}})
    cfg = cfg_with([{"fr": "plateau", "ar": "صينية", "sauf": "\\bbureau\\b|سيار"},
                    {"fr": "decoration maison", "ar": "ديكور", "sauf": "مهندس"},
                    {"fr": "matcha", "sauf": "\\b(cafe|ouvert)\\b"},
                    {"fr": "deodorant"}])
    store = RawStore(tmp_path)
    write(store, cfg, date(2026, 12, 3), {
        "plateau fès": ["plateau fes", "plateau bureau fès"],
        "صينية المغرب": ["صينية المغرب", "سيارات صينية المغرب"],
        "ديكور فاس": ["ديكور فاس", "مهندس ديكور فاس"],
        "matcha casablanca": ["matcha casablanca cafe", "matcha casablanca ouvert", "matcha casablanca prix"],
        "deodorant casablanca": ["deodorant casablanca hitam", "deodorant casablanca biru", "deodorant casablanca putih"],
    })
    rows = {r["concept"]: r for r in assortiment.table(store, cfg=cfg)}
    assert rows["plateau"]["niveau_fes"] == 1 and rows["plateau"]["niveau_maroc"] == 1
    assert rows["decoration-maison"]["niveau_fes"] == 1          # « مهندس ديكور » : un métier, pas un achat
    assert rows["matcha"]["niveau_casablanca"] == 2              # les cafés ne comptent pas, le prix oui
    assert rows["deodorant"]["niveau_casablanca"] == 0           # la marque Casablanca, pas la ville


def test_failed_or_silent_fes_is_not_measured_and_never_behind_casablanca(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    cfg = cfg_with([{"fr": "vaisselle"}, {"fr": "chaussettes"}, {"fr": "plaid"}])
    casa3 = lambda t: [f"{t} casablanca prix", f"magasin {t} casablanca", f"{t} casablanca maarif"]  # noqa: E731
    data = {"vaisselle casablanca": casa3("vaisselle"), "chaussettes casablanca": casa3("chaussettes"),
            "plaid casablanca": casa3("plaid"), "plaid fès": ["coussin fes"], "chaussettes fès": ["chaussettes festival"]}
    store = RawStore(tmp_path)
    # « vaisselle fès » a échoué : aucun enregistrement ; « chaussettes fès » : Google ne cite pas Fès.
    write(store, cfg, date(2026, 12, 3), data, only=[q["query"] for q in assortiment.plan(cfg) if q["query"] != "vaisselle fès"])
    rows = {r["concept"]: r for r in assortiment.table(store, cfg=cfg)}
    for cid in ("vaisselle", "chaussettes"):
        assert rows[cid]["fes"] == "non mesuré" and not rows[cid]["mesure_fes"]
        assert rows[cid]["verdict"] == "Cherché à Casablanca, Fès non mesuré"
    assert rows["plaid"]["fes"] == "absent" and rows["plaid"]["verdict"] == "En avance à Casablanca"
    plan = assortiment.weekly_plan(store, date(2026, 12, 7), cfg)
    reasons = " ".join(i["pourquoi"] for i in plan["en_ligne"] if i["concept"] in ("vaisselle", "chaussettes"))
    assert "pas encore à Fès" not in reasons and "Fès non mesuré" in reasons


def test_a_cut_survey_is_completed_from_the_previous_one_and_says_so(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    cfg = {**CFG, "ecosysteme": [{"role": "Clients professionnels", "termes": ["riad", "clinique", "hammam"]}]}
    full = {q["query"]: [f"{q['query']} prix", f"{q['query']} magasin", f"{q['query']} medina"] for q in assortiment.plan(cfg)}
    store = RawStore(tmp_path)
    write(store, cfg, date(2026, 11, 30), full)
    queries = [q["query"] for q in assortiment.plan(cfg)]
    write(store, cfg, date(2026, 12, 7), full, only=queries[:len(queries) * 6 // 10])     # coupé à 60 %
    rel = assortiment.releve_state(store, None, cfg)
    assert rel.couverture < 0.9 and rel.reprises == {"2026-11-30": len(queries) - len(queries) * 6 // 10}
    plan = assortiment.weekly_plan(store, date(2026, 12, 7), cfg)
    assert {p["secteur"] for p in plan["pros"]} == {"riad", "clinique", "hammam"}
    assert any("incomplet" in w and "2026-11-30" in w for w in plan["avertissements"])
    assert "Attention : Relevé du 2026-12-07 incomplet" in assortiment.render_plan(plan)
    rows = assortiment.table(store, cfg=cfg)
    assert len(rows) == 3 and any(r["repris_du"] == "2026-11-30" for r in rows)


def test_new_queries_do_not_make_a_survey_incomplete(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    store = RawStore(tmp_path)
    old = {**CFG, "famille": CFG["famille"][:1]}
    write(store, old, date(2026, 11, 30), {})
    write(store, old, date(2026, 12, 7), {})
    assert assortiment.releve_state(store, None, CFG).couverture == 1.0      # concepts ajoutés depuis


def test_fes_makes_zellige_people_look_for_provenance_not_a_shop(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    cfg = cfg_with([{"fr": "zellige", "provenance": True}, {"fr": "poterie", "provenance": True}],
                   provenance=REAL["provenance"], saison=[])
    store = RawStore(tmp_path)
    write(store, cfg, date(2026, 12, 3), {
        "zellige fès": ["zellige fès unesco", "atelier zellige fès", "zellige fes prix", "zellige beldi fès"],
        "poterie fès": ["poterie fès prix", "magasin poterie fès", "poterie fes boutique", "poterie fès atelier"],
    })
    rows = {r["concept"]: r for r in assortiment.table(store, cfg=cfg)}
    assert rows["zellige"]["verdict"] == "Fabriqué à Fès : fournisseurs et tourisme" and rows["zellige"]["niveau_fes"] == 3
    assert rows["zellige"]["niveau_demande_fes"] == 0
    assert rows["poterie"]["verdict"] == "Demandé à Fès"         # deux précisions d'achat sans mot d'atelier
    plan = assortiment.weekly_plan(store, date(2026, 12, 7), cfg)
    assert "zellige" not in [i["terme"] for i in plan["a_pousser"] + plan["magasin"]]
    assert plan["fabrique_a_fes"] == ["zellige"]
    fams = assortiment.families(list(rows.values()), cfg)
    assert fams[0]["fabrique_a_fes"] == ["zellige"] and fams[0]["Demandé à Fès"] == 1


def test_fassi_style_is_counted_apart_from_demand_in_fes(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    cfg = cfg_with([{"fr": "theiere", "ar": "براد"}], style=REAL["style"],
                   city_ar_match={"fes": REAL["city_ar_match"]["fes"]})
    store = RawStore(tmp_path)
    write(store, cfg, date(2026, 12, 3), {"براد فاس": ["براد فاسي", "براد اتاي فاسي", "براد فاس"]})
    row = assortiment.table(store, cfg=cfg)[0]
    assert row["niveau_fes"] == 1 and row["style_fes"] == ["براد فاسي", "براد اتاي فاسي"]
    assert "style fassi cherché" in assortiment._reason(row, {})


def test_intentions_come_from_what_people_add_not_from_the_concept_name(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    cfg = cfg_with([{"fr": "cadeau anniversaire"}], intents={"cadeau": "\\bcadeau\\b", "en_ligne": "\\blivraison\\b"})
    store = RawStore(tmp_path)
    write(store, cfg, date(2026, 12, 3), {"cadeau anniversaire maroc": ["cadeau anniversaire maroc",
                                                                        "livraison cadeau anniversaire maroc"]})
    assert assortiment.table(store, cfg=cfg)[0]["intentions"] == ["en_ligne"]


def plan_rows(**k):
    base = {"famille": "maison", "famille_label": "Maison", "role": "magasin", "impulsion": False, "saisons": [],
            "risques": [], "intentions": [], "niveau_fes": 0, "niveau_casablanca": 0, "niveau_maroc": 0,
            "fes": "absent", "casablanca": "absent", "maroc": "absent", "mesure_fes": True, "style_fes": [],
            "precisions_fes": "", "precisions_maroc": "", "precisions_casablanca": "", "terme_ar": "",
            "alignement": 0, "rentabilite": 0, "faisabilite": 0, "niveau_demande_fes": 0, "releve": "2026-12-07"}
    return {**base, **k}


def test_shelf_needs_real_precisions_in_fes_and_online_is_capped_per_family(tmp_path, monkeypatch):
    rows = [plan_rows(concept="bakhour", terme="bakhour", niveau_fes=1, fes="à peine", verdict="Cherché, sans précision"),
            plan_rows(concept="vaisselle", terme="vaisselle", niveau_fes=3, niveau_demande_fes=3, fes="installé",
                      verdict="Demandé à Fès")]
    rows += [plan_rows(concept=f"nuit-{i}", terme=f"nuit {i}", famille="nuit", famille_label="Nuit", role="en_ligne",
                       niveau_maroc=3, niveau_casablanca=3, verdict="En avance à Casablanca") for i in range(4)]
    rows += [plan_rows(concept="crocs", terme="crocs", famille="soin", famille_label="Soin", niveau_casablanca=3,
                       niveau_maroc=3, verdict="En avance à Casablanca", risques=["contrefaçon possible"]),
             plan_rows(concept="serum", terme="serum", famille="soin", famille_label="Soin", niveau_maroc=2,
                       verdict="Demandé au Maroc, peu localisé")]
    monkeypatch.setattr(assortiment, "table", lambda *a, **k: rows)
    monkeypatch.setattr(assortiment, "ecosystem", lambda *a, **k: [])
    monkeypatch.setattr(assortiment, "changes", lambda *a, **k: {"monte": [], "baisse": []})
    plan = assortiment.weekly_plan(RawStore(tmp_path), date(2026, 12, 7), {"famille": [], "saison": []})
    assert [i["terme"] for i in plan["magasin"]] == ["vaisselle"]
    assert "bakhour" not in [i["terme"] for i in plan["a_pousser"]]
    online = [i["terme"] for i in plan["en_ligne"]]
    assert sum(t.startswith("nuit") for t in online) == 2 and "serum" in online and "crocs" not in online
    assert plan["ecartes"] == [{"terme": "crocs", "risques": ["contrefaçon possible"]}]
    assert "contrefaçon possible" in plan["alertes"]


def test_pros_are_not_cut_alphabetically_and_seasonal_sectors_come_first(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    names = ["centre d'appel", "clinique", "creche", "ecole privee", "hammam", "hotel", "maison d'hote", "negafa",
             "riad", "salle de sport", "salle des fetes", "spa", "traiteur"]
    termes = [{"terme": t, "coffret": "X", "saisons": ["ramadan"] if t == "traiteur" else []} for t in names]
    cfg = {**CFG, "ecosysteme": [{"role": "Clients professionnels", "termes": termes}],
           "saison": [{"id": "ramadan", "label": "Ramadan", "debut": "2027-02-08", "fin": "2027-03-09",
                       "prepa_semaines": 10, "commande_semaines": 6}],
           "noms": REAL["noms"]}
    data = {f"{t} fès": [f"{t} fès prix", f"{t} fès pas cher", f"{t} fès medina"] for t in names}
    data["spa fès"] = [f"spa fès {x}" for x in ("prix", "femme", "homme", "narjiss", "centre ville", "saada", "zen", "24 24", "maroc")]
    data["clinique fès"] = ["clinique fès recrutement", "clinique fes akdital", "clinique fes kawtar", "clinique fes ibn sina",
                            "clinique fès atlas", "clinique fes les mieux notés"]
    store = RawStore(tmp_path)
    write(store, cfg, date(2026, 12, 3), data)
    plan = assortiment.weekly_plan(store, date(2026, 12, 7), cfg)
    sectors = [p["secteur"] for p in plan["pros"]]
    assert plan["pros_total"] == 13 == len(sectors)                  # aucune coupe silencieuse
    assert sectors[0] == "traiteur"                                   # saison Ramadan à commander
    assert sectors.index("spa") < sectors.index("creche")             # 9 précisions avant 3
    clinique = next(p for p in plan["pros"] if p["secteur"] == "clinique")
    assert clinique["noms"][:3] == ["akdital", "kawtar", "ibn sina"]  # quartiers et mots génériques retirés
    assert plan["pros_semaine"][0]["secteur"] == "traiteur" and len(plan["pros_semaine"]) == 3
    other_week = assortiment.pros_of_the_week([{"terme": t, "saisons": []} for t in "abcdef"], set(), date(2026, 12, 14))
    this_week = assortiment.pros_of_the_week([{"terme": t, "saisons": []} for t in "abcdef"], set(), date(2026, 12, 7))
    assert other_week != this_week                                    # la liste tourne d'une semaine à l'autre
    text = assortiment.render_plan(plan)
    assert "traiteur" in text and "Ramadan : commander" in text and "autres secteurs (10)" in text
    plan["pros_semaine"] = [clinique]
    assert "à appeler : akdital, kawtar, ibn sina" in assortiment.render_plan(plan)


def test_shops_seen_in_local_suggestions_are_exposed_as_competitors(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    cfg = cfg_with([{"fr": "vaisselle", "ar": "اواني"}], noms=REAL["noms"], concurrence=REAL["concurrence"],
                   city_ar_match={"fes": REAL["city_ar_match"]["fes"]}, national=REAL["national"])
    store = RawStore(tmp_path)
    write(store, cfg, date(2026, 12, 3), {
        "اواني فاس": ["اواني فاس", "اواني ريان فاس", "اواني منزلية فاس", "اواني الريفي فاس"],
        "اواني المغرب": ["اواني منزلية المغرب"],
        "vaisselle fès": ["vaisselle fes ikea", "vaisselle fes prix"],
        "vaisselle maroc": ["vaisselle maroc inox", "vaisselle maroc ikea"],
    })
    row = assortiment.table(store, cfg=cfg)[0]
    assert row["concurrents"][0] == "ikea" and "ريان" in row["concurrents"] and "الريفي" in row["concurrents"]
    assert "منزلية" not in row["concurrents"]                         # une variante vue ailleurs, pas un magasin
    assert row["enseignes"] == ["ikea"] and "inox" in row["variantes"]


def test_weekly_plan_reads_the_store_once_per_survey_day(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    store = RawStore(tmp_path)
    write(store, CFG, date(2026, 11, 30), {})
    write(store, CFG, date(2026, 12, 7), {})
    calls = []
    real = assortiment._read_day
    monkeypatch.setattr(assortiment, "_read_day", lambda st, d: calls.append(d) or real(st, d))
    assortiment.weekly_plan(store, date(2026, 12, 7), CFG)
    assert calls.count(date(2026, 12, 7)) == 1                      # avant : table() trois fois par plan


def test_every_family_shows_up_in_the_monday_plan(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    fams = [{"id": f, "label": f.title(), "role": "magasin", "concepts": [{"fr": f"{f} produit"}]}
            for f in ("enfants", "soin", "cuisine")]
    fams.append({"id": "cadeaux", "label": "Cadeaux", "role": "pros", "concepts": [{"fr": "coffret cadeau"}]})
    cfg = {**CFG, "famille": fams, "ecosysteme": []}
    store = RawStore(tmp_path)
    write(store, cfg, date(2026, 12, 3), {"coffret cadeau maroc": ["coffret cadeau maroc prix"]})
    plan = assortiment.weekly_plan(store, date(2026, 12, 7), cfg)
    assert [f["famille"] for f in plan["familles"]] == ["Enfants", "Soin", "Cuisine", "Cadeaux"]
    assert plan["coffrets"][0]["terme"] == "coffret cadeau"
    assert "Par famille" in assortiment.render_plan(plan) and "Coffrets et cadeaux" in assortiment.render_plan(plan)


def test_detection_floor_warns_when_google_barely_answers_in_fes(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    cfg = {**CFG, "temoins": {"termes": ["pyjama", "matelas", "parfum"], "seuil": 2}}
    data = {f"{t} casablanca": [f"{t} casablanca prix", f"{t} casablanca magasin"] for t in ("pyjama", "matelas", "parfum")}
    data["matelas fès"] = ["matelas fès prix"]
    store = RawStore(tmp_path)
    write(store, cfg, date(2026, 12, 3), data)
    det = assortiment.detection(assortiment.releve_state(store, None, cfg), cfg)
    assert det["fes"] == {"temoins": 3, "localises": 1, "cherches": 1} and det["casablanca"]["localises"] == 3
    assert det["faible_a_fes"] and "non mesuré" in det["message"]
    assert "temoin" in {q["kind"] for q in assortiment.plan(cfg)}


# ---------------------------------------------------------------- calendrier des saisons

def statuses(cfg, day):
    return {s["id"]: s for s in assortiment.seasons_status(cfg, day)}


def test_calendar_does_not_stop_in_2027():
    for day in (date(2027, 10, 4), date(2028, 3, 6), date(2029, 11, 15), date(2030, 10, 1)):
        assert statuses(REAL, day), day
    oct27 = statuses(REAL, date(2027, 10, 11))
    assert {"hiver", "fin_annee"} <= set(oct27) and oct27["fin_annee"]["statut"] == "commander"
    for year in range(2027, 2031):                                # Ramadan chaque année, toujours approximatif
        ram = [s for d in (date(year, m, 1) for m in range(1, 13)) for s in assortiment.seasons_status(REAL, d)
               if s["id"] == "ramadan"]
        assert ram and all(s["approximatif"] for s in ram), year
    assert statuses(REAL, date(2027, 12, 6))["ramadan"]["label"] == "Ramadan 2028"


def test_lunar_feasts_follow_the_hijri_calendar_within_a_day():
    known = {(1448, 9, 1): date(2027, 2, 8), (1448, 10, 1): date(2027, 3, 10), (1449, 9, 1): date(2028, 1, 28),
             (1447, 9, 1): date(2026, 2, 18), (1449, 1, 10): date(2027, 6, 15)}
    for (y, m, d), expected in known.items():
        assert abs((saisons.hijri_to_date(y, m, d) - expected).days) <= 1
    assert saisons.hijri_year(date(2026, 12, 4)) == 1448


def test_achoura_and_mothers_day_are_on_the_calendar():
    may = statuses(REAL, date(2027, 5, 1))
    assert may["fete_des_meres"]["debut"] == "2027-05-30" and may["fete_des_meres"]["statut"] == "commander"
    assert may["fete_des_meres"]["approximatif"] and "confirmer" in may["fete_des_meres"]["note"]
    assert may["achoura"]["statut"] == "commander" and may["achoura"]["approximatif"]
    assert statuses(REAL, date(2027, 10, 20))["black_friday"]["debut"] == "2027-11-26"
    jan = statuses(REAL, date(2027, 1, 20))
    assert jan["hiver"]["fin"] == "2027-02-28" and jan["hiver"]["statut"] == "en cours"


def test_season_concepts_follow_their_season_every_year(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    cfg = {**CFG, "saison": REAL["saison"],
           "famille": [{"id": "ramadan", "label": "Ramadan", "role": "saison", "concepts": [{"fr": "bakhour", "saisons": ["ramadan"]}]}],
           "ecosysteme": []}
    store = RawStore(tmp_path)
    write(store, cfg, date(2027, 11, 29), {"bakhour maroc": ["bakhour maroc prix", "bakhour maroc magasin"]})
    plan = assortiment.weekly_plan(store, date(2027, 12, 6), cfg)
    assert plan["saisons_produits"]["ramadan"] == ["bakhour"]
    assert "Ramadan 2028 : commander" in plan["en_ligne"][0]["pourquoi"]


def test_calendar_check_reports_orphans_and_unknown_seasons():
    cfg = {"saison": [{"id": "ramadan", "label": "Ramadan", "debut": "2026-02-18", "fin": "2026-03-19"},
                      {"id": "hiver", "label": "Hiver", "debut": "12-01", "fin": "02-28"}],
           "famille": [{"id": "x", "concepts": [{"fr": "a", "saisons": ["ramadan", "achoura"]}]}]}
    problems = saisons.check(cfg, date(2026, 12, 4))
    assert any("Ramadan" in p and "aucune date" in p for p in problems)
    assert any("Hiver" in p and "aucun produit" in p for p in problems)
    assert any("achoura" in p and "absente du calendrier" in p for p in problems)
    assert saisons.check(REAL, date(2026, 12, 4)) == []          # le calendrier livré est complet


def test_real_config_has_arabic_terms_for_ramadan_and_winter_items():
    concepts = {c["fr"]: c for f in REAL["famille"] for c in f["concepts"]}
    for fr in ("chaussettes", "plaid", "pyjama polaire", "nappe de table"):
        assert concepts[fr].get("ar"), fr


# ---------------------------------------------------------------- idées du commerçant

def test_ideas_become_a_family_surveyed_the_following_monday(tmp_path, monkeypatch):
    fake_sources(monkeypatch)
    path = tmp_path / "idees.jsonl"
    idees.add_idea("Bougie sculptée", ar="شمعة", note="vu sur TikTok", path=path,
                         now=datetime(2026, 12, 4, tzinfo=timezone.utc))
    idees.add_idea("plaid", path=path)                         # déjà suivi : pas de doublon
    path.write_text(path.read_text(encoding="utf-8") + "ligne abîmée\n", encoding="utf-8")
    ideas = idees.load_ideas(path)
    assert [i["terme"] for i in ideas] == ["Bougie sculptée", "plaid"]
    cfg = idees.with_ideas(CFG, ideas)
    fam = cfg["famille"][-1]
    assert fam["id"] == "idees" and fam["concepts"] == [{"fr": "bougie sculptee", "ar": "شمعة"}]
    assert "bougie sculptee fès" in [q["query"] for q in assortiment.plan(cfg)]
    store = RawStore(tmp_path)
    write(store, cfg, date(2026, 12, 7), {"bougie sculptee maroc": ["bougie sculptee maroc prix"]})
    plan = assortiment.weekly_plan(store, date(2026, 12, 7), cfg)
    assert plan["idees"][0]["terme"] == "bougie sculptee" and "Vos idées, vérifiées" in assortiment.render_plan(plan)


def test_idea_command_says_what_happens_next(workspace, capsys):
    from radar.cli import main
    assert main(["idee", "bougie", "sculptee", "--note", "TikTok"]) == 0
    assert "prochain relevé du lundi" in capsys.readouterr().out
    assert main(["idee", "x"]) == 2 and "trop courte" in capsys.readouterr().out
    assert main(["idee"]) == 0 and "bougie sculptee" in capsys.readouterr().out


def test_a_silent_witness_city_means_city_size_not_a_lag(tmp_path, monkeypatch):
    monkeypatch.setattr(assortiment.settings, "load", lambda name, *a, **k: {"source": {"autocomplete_villes": {"cities":
                        CITIES + [{"id": "tanger", "query": "tanger", "match": "\\btanger\\b"}]}}})
    cfg = cfg_with([{"fr": "peignoir"}, {"fr": "plaid"}], ville_temoin="tanger")
    assert "peignoir tanger" in [q["query"] for q in assortiment.plan(cfg)]
    casa3 = lambda t: [f"{t} casablanca prix", f"magasin {t} casablanca", f"{t} casablanca maarif"]  # noqa: E731
    store = RawStore(tmp_path)
    write(store, cfg, date(2026, 12, 3), {
        "peignoir casablanca": casa3("peignoir"), "peignoir fès": ["serviette fes"], "peignoir tanger": [],
        "plaid casablanca": casa3("plaid"), "plaid fès": ["coussin fes"], "plaid tanger": ["plaid tanger prix", "plaid tanger"],
    })
    rows = {r["concept"]: r for r in assortiment.table(store, cfg=cfg)}
    assert rows["peignoir"]["verdict"] == "Cherché à Casablanca, Fès non mesuré" and rows["peignoir"]["taille_de_ville"]
    assert "la taille de la ville" in assortiment._reason(rows["peignoir"], {})
    assert rows["plaid"]["verdict"] == "En avance à Casablanca" and rows["plaid"]["niveau_temoin"] == 2


def test_assortiment_command_warns_and_explains_a_typo(workspace, capsys):
    from radar.cli import main
    store = RawStore(workspace / "data")
    cfg = assortiment.load_config()
    q = next(e for e in assortiment.plan(cfg) if e["query"] == "theiere fès")
    store.append("autocomplete_assortiment", [make_record("autocomplete_assortiment", "MA", "suggest_assortment",
                                                          q["query"], ["theiere fes prix"], q)], date(2026, 12, 3))
    assert main(["assortiment", "--famille", "cusine"]) == 2
    assert "Famille inconnue : « cusine »" in capsys.readouterr().err
    assert main(["assortiment", "--famille", "cuisine"]) == 0
    out = capsys.readouterr().out
    assert "theiere" in out and "Demandé à Fès" in out
