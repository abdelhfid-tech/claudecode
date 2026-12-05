"""Scénarios (seul, petit et amplifié par l'IA, agence), lecture des revenus, plafonds de statut,
suivi ville par ville et petits éditeurs d'apps."""

import re
from dataclasses import replace
from datetime import date

import pytest

from radar import analysis, initiatives, villes
from radar.cli import select_sources
from radar.collectors import REGISTRY
from radar.collectors.villes import plan_city_queries
from radar.initiatives import Profile, evaluate
from radar.storage import RawStore, make_record

FISCAL = {
    "regime": [
        {"id": "fr_micro", "country": "FR", "label": "Micro-entreprise (France)",
         "revenue_cap_eur": {"services": 83_600, "vente": 203_100}},
        {"id": "ma_ae", "country": "MA", "label": "Auto-entrepreneur (Maroc)",
         "revenue_cap_mad": {"services": 200_000, "commerce": 500_000}},
    ],
    "exchange": [{"id": "fx", "country": "MA", "fx_eur_mad": 10.0}],
}


@pytest.fixture(scope="module")
def cfg():
    return initiatives.load_archetypes()


@pytest.fixture
def profile():
    return Profile(seller_zones=["FR", "MA"], languages=["fr", "ary"], hourly_cost_eur=15, is_default=False)


def test_success_figures_explain_the_average(cfg, profile):
    e = evaluate("atelier_n8n", "FR", "MA", profile, cfg=cfg, fiscal=FISCAL)
    a = cfg["archetype"]["atelier_n8n"]
    assert e.chance_12m == pytest.approx(a["p12"])
    assert e.revenue_month_success == a["Rs"]
    assert e.net_month_success < e.revenue_month_success
    # La moyenne sur 24 mois mélange échecs et réussites : bien en dessous du total si ça marche.
    assert e.total_24m_success > e.e24_eur_p50 > 0
    assert e.e24_eur_p50 == pytest.approx(e.chance_12m * e.total_24m_success, rel=0.25)


def test_ai_hours_cut_brings_specialised_offer_within_reach(cfg, profile):
    alone = evaluate("ia_verticale_tpe", "FR", "MA", replace(profile, max_capital_eur=2000), cfg=cfg, fiscal=FISCAL)
    assert alone.excluded and any("exploitation de 40 h" in r for r in alone.reasons)
    helped = evaluate("ia_verticale_tpe", "FR", "MA",
                      replace(profile, max_capital_eur=2000, hours_per_week=15, ai_hours_cut=0.4), cfg=cfg, fiscal=FISCAL)
    assert not helped.excluded
    assert any("hypothèse à mesurer" in f for f in helped.flags)
    # Même avec 60 % de travail en moins, l'agence généraliste dépasse 25 h de suivi par mois.
    agency = evaluate("agence_automatisation", "FR", "MA", replace(profile, ai_hours_cut=0.6), cfg=cfg, fiscal=FISCAL)
    assert agency.excluded and any("exploitation de 36 h" in r for r in agency.reasons)


def test_status_ceiling_is_flagged_when_success_outgrows_it(cfg, profile):
    agence = replace(profile, hours_per_week=100, run_max_hours_month=200, max_capital_eur=15000)
    ma = evaluate("agence_automatisation", "FR", "MA", agence, cfg=cfg, fiscal=FISCAL)
    assert any("plafond Auto-entrepreneur (Maroc)" in f and "20 000 €" in f for f in ma.flags)
    small = evaluate("atelier_n8n", "FR", "FR", profile, cfg=cfg, fiscal=FISCAL)
    assert not any("plafond" in f for f in small.flags)  # 1 500 € par mois : sous le plafond français


def test_scenarios_override_only_known_profile_fields(profile):
    scenarios = {"petit_ia": {"label": "x", "hours_per_week": 15, "ai_hours_cut": 0.4, "inconnu": 1}}
    p = initiatives.apply_scenario(profile, "petit_ia", scenarios)
    assert p.hours_per_week == 15 and p.ai_hours_cut == 0.4 and p.seller_zones == profile.seller_zones
    with pytest.raises(KeyError):
        initiatives.apply_scenario(profile, "absent", scenarios)
    shipped = initiatives.load_scenarios()
    assert {"solo", "petit_ia", "petit_ia_fort", "agence"} <= set(shipped)


def test_weekly_sources_run_only_on_the_weekly_cadence():
    cfg = {}
    daily = {c.name for c in select_sources(cfg, None, "daily")}
    weekly = {c.name for c in select_sources(cfg, None, "weekly")}
    assert "autocomplete_villes" not in daily and weekly == {"autocomplete_villes", "autocomplete_produits", "autocomplete_assortiment",
                                                         "veille_verrous", "youtube_tendances", "gtrends_dataforseo",
                                                         "instagram_hashtags", "pinterest_tendances", "meta_publicites"}
    assert "autocomplete_villes" in {c.name for c in REGISTRY}


CITIES = [
    {"id": "casablanca", "label": "Casablanca", "zone": "MA", "gl": "ma", "query": "casablanca", "match": r"\bcasa(blanca)?\b",
     "exclude": r"\b(t ?shirt|shirt|pull)\b"},
    {"id": "fes", "label": "Fès", "zone": "MA", "gl": "ma", "query": "fès", "match": r"\bfes\b"},
]


def test_city_queries_put_trades_first_and_never_cut_a_subject_silently():
    terms = [{"id": "padel", "fr": ["padel"]}, {"id": "us_only", "en": ["x"]}, {"id": "blotato", "fr": ["blotato"]}]
    q = plan_city_queries(terms, ["riad"], CITIES, 10)
    assert [x["query"] for x in q] == ["riad casablanca", "riad fès", "padel casablanca", "padel fès",
                                       "blotato casablanca", "blotato fès"]
    assert q[0]["kind"] == "metier" and q[0]["id"] == "metier-riad"
    dropped = []
    capped = plan_city_queries(terms, ["riad"], CITIES, 3, dropped=dropped)
    assert [x["query"] for x in capped] == ["riad casablanca", "riad fès"]   # un sujet entier ou rien
    assert dropped == ["padel", "blotato"]
    assert "blotato" not in {x["label"] for x in plan_city_queries(terms, ["riad"], CITIES, 10, skip=["blotato"])}


def test_collector_reports_what_the_cap_left_out(monkeypatch):
    from types import SimpleNamespace

    from radar.collectors.villes import AutocompleteVilles

    client = SimpleNamespace(request=lambda url: SimpleNamespace(ok=True, body=b'["q",[]]', status=200, error=None))
    ctx = SimpleNamespace(client=client, terms=[{"id": "padel", "fr": ["padel"]}], zone_ok=lambda z: True, now=None,
                          source_config={"cities": CITIES, "trades": ["riad"], "max_queries": 2})
    res = AutocompleteVilles().collect(ctx)
    assert res.units_total == 2 and res.units_ok == 2
    # Noté comme requêtes non envoyées (vu par « health » et le plan), pas comme une erreur.
    assert res.non_envoyees == {"nombre": 2, "sujets": ["padel"]} and res.errors == []


def city_rec(subject, city, query, suggestions, kind="tendance"):
    return make_record("autocomplete_villes", "MA", "suggest_city", f"{kind}:{subject}|{city}", suggestions,
                       {"city": city, "subject": subject, "kind": kind, "query": query})


def test_city_status_ignores_false_friends_and_reads_the_lag(tmp_path):
    store = RawStore(tmp_path)
    d = date(2026, 11, 30)
    store.append("autocomplete_villes", [
        city_rec("pilates reformer", "casablanca", "pilates reformer casablanca",
                 ["pilates reformer casablanca", "pilates reformer casablanca prix", "studio pilates reformer casablanca",
                  "formation pilates reformer casablanca"]),
        city_rec("pilates reformer", "fes", "pilates reformer fès",
                 ["pilates reformer fes", "pilates reformer fessier", "reformer pilates festival city"]),
        city_rec("matcha", "fes", "matcha fès", ["match fès aujourd hui", "matcha fes", "matcha fes maroc"]),
        city_rec("matcha", "casablanca", "matcha casablanca", ["matcha casablanca", "matcha casablanca prix"]),
        city_rec("agence ia", "fes", "agence ia fès", ["agence immobiliere a fes"], kind="metier"),
        city_rec("vinted", "casablanca", "vinted casablanca",
                 ["vinted casablanca", "vinted casablanca t shirt", "pull casablanca vinted"]),
    ], d)
    cfg = {"cities": CITIES}
    rows = {(r["sujet"], r["ville_id"]): r for r in villes.table(store, cfg=cfg)}
    assert rows[("pilates reformer", "casablanca")]["statut"] == "installée"
    assert rows[("pilates reformer", "fes")]["statut"] == "à peine"          # « fessier », « festival » écartés
    assert rows[("matcha", "fes")]["statut"] == "à peine"                    # « match fès » écarté, « fes maroc » vide
    assert rows[("matcha", "casablanca")]["statut"] == "en train d'arriver"
    assert rows[("agence ia", "fes")]["statut"] == "absente"                 # agence immobilière ≠ agence IA
    assert rows[("agence ia", "fes")]["type"] == "Métier local"
    assert rows[("vinted", "casablanca")]["statut"] == "à peine"            # la marque Casablanca, pas la ville
    lag = villes.lags(list(rows.values()), "casablanca", "fes")
    assert [x["sujet"] for x in lag] == ["pilates reformer"]
    assert "●●●" in villes.render(list(rows.values()))


def test_gaps_mark_small_publishers(tmp_path):
    store = RawStore(tmp_path)
    d = date(2026, 11, 28)
    zones = ["US", "GB", "CA", "FR", "MA", "BE", "SN", "DE", "JP", "AU"]

    def lookup(app, avail):
        return [make_record("apple_lookup", z, "availability", f"ios:{app}", 1 if z in avail else 0,
                            {"release_date": "2026-06-01", "version": "1"} if z in avail else {}) for z in zones]

    def rank(app, name, artist):
        return make_record("apple_charts", "US", "rank", f"ios:{app}", 4, {"chart": "top-free", "name": name,
                                                                            "genres": [], "artist": artist})

    store.append("apple_lookup", lookup("muse", {"US", "CA", "GB"}) + lookup("tiny", {"US", "CA", "GB"}), d)
    store.append("apple_charts", [rank("muse", "Muse", "Meta Platforms, Inc."), rank("tiny", "Tiny Habit", "Jane Doe")], d)
    rows = {r["name"]: r for r in analysis.gaps(store, d)}
    assert rows["Muse"]["independent"] is False and rows["Tiny Habit"]["independent"] is True
    assert rows["Muse"]["publisher"] == "Meta Platforms, Inc."
    only = analysis.gaps(store, d, independent_only=True)
    assert [r["name"] for r in only] == ["Tiny Habit"]


def test_short_words_must_be_whole_words_and_plurals_are_tolerated():
    pat = re.compile(r"\bcasa(blanca)?\b")
    assert villes.local_suggestions("agence ia", pat, ["agence iam casablanca", "agence ia casablanca prix"]) == \
        ["agence ia casablanca prix"]
    assert villes.local_suggestions("formation ia", re.compile(r"\blyon\b"), ["formation iae lyon"]) == []
    assert villes.status("chatgpt", "chatgpt fès", ["fes chatgpt", "chatgpt fes maroc"]) == ("à peine", [])
    from radar.precisions import classify
    lec = classify("verres a the", "verres a the casablanca", ["verre a the casablanca", "theiere casablanca"], pat)
    assert lec.niveau == 1 and lec.vides == ["verre a the casablanca"]       # le singulier compte, « theiere » non


def test_a_cut_city_survey_reuses_last_week_and_warns(tmp_path):
    from radar.storage import RunLog
    store = RawStore(tmp_path)
    week1 = [city_rec(s, c, f"{s} {c}", [f"{s} {c} prix", f"{s} {c} club", f"{s} {c} avis"])
             for s in ("padel", "hyrox") for c in ("casablanca", "fes")]
    store.append("autocomplete_villes", week1, date(2026, 11, 30))
    store.append("autocomplete_villes", week1[:1], date(2026, 12, 7))
    RunLog(tmp_path).append({"ts": "2026-12-07T05:00:00Z", "source": "autocomplete_villes", "units_total": 4, "units_ok": 1})
    rows = villes.table(store, cfg={"cities": CITIES})
    assert len(rows) == 4 and sum(1 for r in rows if r["repris_du"] == "2026-11-30") == 3
    assert "incomplet" in rows[0]["avertissement"]


# ---- revue de la chaîne du magasin (R1)

def test_a_city_google_says_nothing_about_is_not_measured_not_absent(tmp_path):
    store = RawStore(tmp_path)
    store.append("autocomplete_villes", [
        city_rec("tiktok shop", "fes", "tiktok shop fès", ["tiktok shop fes", "tiktok shop fes prix", "tiktok shop fes avis",
                                                           "tiktok shop fes livraison"]),
        city_rec("tiktok shop", "casablanca", "tiktok shop casablanca", ["tiktok shop", "tiktok shop maroc"]),
        city_rec("padel", "casablanca", "padel casablanca", ["padel casablanca", "padel casablanca prix",
                                                             "padel casablanca club", "padel casablanca avis"]),
        city_rec("padel", "fes", "padel fès", ["padel tennis", "padel raquette"]),
        city_rec("hyrox", "casablanca", "hyrox casablanca", ["hyrox casablanca prix", "hyrox casablanca 2026",
                                                             "hyrox casablanca inscription"]),
        city_rec("hyrox", "fes", "hyrox fès", ["fes hotel"]),
    ], date(2026, 11, 30))
    rows = {(r["sujet"], r["ville_id"]): r for r in villes.table(store, cfg={"cities": CITIES})}
    assert rows[("tiktok shop", "casablanca")]["statut"] == "non mesurée" and rows[("tiktok shop", "casablanca")]["niveau"] == 0
    assert rows[("padel", "fes")]["statut"] == "non mesurée"
    assert rows[("hyrox", "fes")]["statut"] == "absente"          # Google répond pour Fès, pas pour hyrox
    lst = list(rows.values())
    assert villes.lags(lst, "fes", "casablanca") == []            # pas « absente à Casablanca »
    assert [x["sujet"] for x in villes.lags(lst, "casablanca", "fes")] == ["hyrox"]
    text = villes.render(lst)
    assert "? non mesurée" in text
    assert next(l for l in text.splitlines() if l.startswith("padel")).split()[1:] == ["●●●", "?"]


def test_the_city_cap_covers_every_planned_subject(workspace):
    from radar import settings
    from radar.watchlist import load_terms
    cfg = settings.load("sources")["source"]["autocomplete_villes"]
    dropped = []
    plan_city_queries(load_terms(), cfg["trades"], cfg["cities"], int(cfg["max_queries"]), cfg.get("ignorer", []), dropped)
    assert dropped == []
