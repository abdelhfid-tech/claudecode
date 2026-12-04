from datetime import date, datetime, timedelta, timezone

import pytest

from radar import cli, detection
from radar.diffusion import Priors
from radar.ledger import Ledger, LedgerBusy, render_board, scoreboard
from radar.storage import RawStore, make_record

D1, D2, D3 = date(2026, 11, 28), date(2026, 11, 29), date(2026, 12, 3)
TODAY = date(2026, 12, 4)
ZONES = ["US", "GB", "CA", "FR", "MA", "BE", "DE"]
WHATNOT = "1488269261"


class Clock:
    def __init__(self, t):
        self.t = t

    def __call__(self):
        return self.t


def at(d):
    return datetime(d.year, d.month, d.day, 8, 0, tzinfo=timezone.utc)


def rank(app, zone, value, name):
    return make_record("apple_charts", zone, "rank", f"ios:{app}", value, {"chart": "top-free", "name": name})


def lookup(app, available, zones=ZONES, release="2026-09-08"):
    return [make_record("apple_lookup", z, "availability", f"ios:{app}", int(z in available),
                        {"release_date": release} if z in available else {}) for z in zones]


def suggest(term, zone, values):
    return make_record("autocomplete", zone, "suggest", f"term:{term}", values, {"engine": "google", "query": term})


def cfg(**changes):
    base = detection.load_config()
    for section, values in changes.items():
        base = {**base, section: {**base.get(section, {}), **values}}
    return base


@pytest.fixture
def store(tmp_path):
    st = RawStore(tmp_path / "data")
    for d in (D1, D2, D3):
        charts = [rank("101", "US", 3, "Muse from Meta"), rank("103", "US", 2, "Cash Rewards: Earn"),
                  rank(WHATNOT, "FR", 5, "Whatnot: Shop, Sell, Connect")]
        if d != D1:
            charts += [rank("104", "US", 10, "Newfr"), rank(WHATNOT, "GB", 9, "Whatnot: Shop, Sell, Connect")]
        if d == D3:
            charts.append(rank("102", "US", 5, "Flash"))  # classée un seul jour : écartée
        st.append("apple_charts", charts, d)
        recs = (lookup("101", {"US", "GB", "CA"}) + lookup("102", {"US"}) + lookup("103", {"US", "GB"})
                + lookup(WHATNOT, set(ZONES) - {"MA"}, release="2019-12-06"))
        if d != D1:
            recs += lookup("104", {"US", "GB"}, zones=["US", "GB", "FR"] + (["MA"] if d == D3 else []))
        st.append("apple_lookup", recs, d)
        st.append("autocomplete", [suggest("whatnot", "US", ["whatnot", "whatnot app", f"whatnot {d.day}"]),
                                   suggest("whatnot", "MA", ["whatnot", "whatnot maroc"] if d == D3 else ["whatnot"])], d)
    return st


def test_candidates_statuses_and_provisional_strength(store):
    out = detection.analyse(store, TODAY, cfg(), Priors())
    names = [r["name"] for r in out["candidats"]]
    # Flash : classée un seul jour ; l'app à récompenses : rang faussé ; Whatnot : établie (couloir seulement).
    assert names == ["Muse from Meta", "Newfr"]
    muse, newfr = out["candidats"]
    assert muse["statuts"]["FR"]["statut"] == "absent" and muse["statuts"]["FR"]["releves_negatifs"] == 3
    assert muse["statuts"]["FR"]["capteurs"] == 1
    # Un seul relevé négatif au Maroc : absence non confirmée.
    assert newfr["statuts"]["MA"]["statut"] == "non mesurable"
    assert muse["force"]["etat"] == "provisoire" and muse["force"]["score"] is None
    assert muse["force"]["mouvement"] == "n°3 → n°3 en 5 jours"
    corridor = out["couloir_france_maroc"]
    assert [r["app"] for r in corridor] == [WHATNOT] and corridor[0]["best_origin"] == "FR n°5"
    # Absent du store marocain mais cherché sur place (« whatnot maroc ») : intérêt, deux capteurs.
    ma = corridor[0]["statuts"]["MA"]
    assert ma["statut"] == "intérêt" and ma["recherches_locales"] == ["whatnot maroc"] and ma["capteurs"] == 2
    assert corridor[0]["statuts"]["FR"]["statut"] == "adopté" and corridor[0]["statuts"]["FR"]["rang"] == 5
    lines = out["lignes"]
    assert 1 <= len(lines) <= 10 and all(isinstance(x, str) for x in lines)
    assert not any("%" in x for x in lines)  # aucune probabilité affichée
    assert "Muse from Meta (US n°3)" in lines[1] and "Whatnot (FR n°5)" in lines[2]


def test_predictions_are_written_once_per_app_and_zone(store, tmp_path):
    led = Ledger(tmp_path / "ledger" / "predictions.jsonl", clock=Clock(at(TODAY)))
    out = detection.run(store, TODAY, led, out_dir=tmp_path / "detection", cfg=cfg(), priors=Priors())
    written = {(p["entity"], p["zone"]) for p in led.predictions().values()}
    assert written == {("ios:101", "FR"), ("ios:101", "MA"), ("ios:104", "FR"), (f"ios:{WHATNOT}", "MA")}
    assert out["journal"]["ecrites"] == 4 and (tmp_path / "detection" / "2026-12-04.json").exists()
    pred = next(p for p in led.predictions().values() if p["entity"] == "ios:101" and p["zone"] == "FR")
    assert pred["horizon"] == "2027-03-04" and pred["event"]["rule"].startswith("disponible dans la vitrine FR")
    assert pred["inputs"]["probabilite_loi"] == pred["probability"]
    assert pred["inputs"]["anciennete_source"].startswith("date de sortie")
    whatnot = next(p for p in led.predictions().values() if p["entity"] == f"ios:{WHATNOT}")
    assert whatnot["probability"] < 0.05  # absente depuis sept ans : la loi conditionnelle n'annonce presque rien
    again = detection.run(store, TODAY, led, out_dir=tmp_path / "detection", cfg=cfg(), priors=Priors())
    assert again["journal"]["ecrites"] == 0 and again["journal"]["deja_au_journal"] == 4
    assert len(led.predictions()) == 4 and led.verify() == []
    # Un autre réglage est une autre version du modèle, mais la même question reste ouverte : rien de plus.
    other = cfg(prediction={"horizon_jours": 60})
    assert detection.model_version(other, Priors().raw) != out["version_modele"]
    third = detection.run(store, TODAY, led, cfg=other, priors=Priors())
    assert third["journal"]["ecrites"] == 0 and len(led.predictions()) == 4
    assert detection.apps_a_garder(led) == sorted({"101", "104", WHATNOT})


def test_due_predictions_are_resolved_by_their_written_rule(store, tmp_path):
    clock = Clock(at(TODAY))
    led = Ledger(tmp_path / "predictions.jsonl", clock=clock)
    detection.run(store, TODAY, led, cfg=cfg(), priors=Priors())
    # Muse ouvre en France le 10 décembre : arrivée, délai de 6 jours depuis la prédiction.
    store.append("apple_lookup", lookup("101", {"US", "GB", "CA", "FR"}), date(2026, 12, 10))
    clock.t = at(date(2026, 12, 11))
    out = detection.run(store, date(2026, 12, 11), led, cfg=cfg(), priors=Priors())
    res = {led.predictions()[pid]["entity"] + " " + led.predictions()[pid]["zone"]: r
           for pid, r in led.resolutions().items()}
    assert res["ios:101 FR"]["outcome"] == 1 and res["ios:101 FR"]["observed_delay_days"] == 6
    assert out["journal"]["resolues"] == 1
    # À l'horizon (4 mars 2027) : deux relevés négatifs au Maroc, le dernier proche de l'échéance.
    for d in (date(2027, 2, 25), date(2027, 3, 3)):
        store.append("apple_lookup", lookup("101", {"US", "GB", "CA", "FR"}), d)
    clock.t = at(date(2027, 3, 5))
    detection.run(store, date(2027, 3, 5), led, cfg=cfg(), priors=Priors())
    res = {led.predictions()[pid]["entity"] + " " + led.predictions()[pid]["zone"]: r
           for pid, r in led.resolutions().items()}
    assert res["ios:101 MA"]["outcome"] == 0
    assert "ios:104 FR" not in res  # pas de relevé récent : on attend le délai de grâce
    clock.t = at(date(2027, 3, 19))
    detection.run(store, date(2027, 3, 19), led, cfg=cfg(), priors=Priors())
    res = {led.predictions()[pid]["entity"] + " " + led.predictions()[pid]["zone"]: r
           for pid, r in led.resolutions().items()}
    assert res["ios:104 FR"]["outcome"] is None and res["ios:104 FR"]["status"] == "annulee"
    assert led.verify() == []


def test_a_held_lock_stops_the_run(store, tmp_path):
    path = tmp_path / "predictions.jsonl"
    holder = Ledger(path, clock=Clock(at(TODAY)))
    with holder.lock():
        with pytest.raises(LedgerBusy):
            detection.run(store, TODAY, Ledger(path, clock=Clock(at(TODAY))), cfg=cfg(), priors=Priors())
    assert not path.exists()


def test_observed_frequency_replaces_the_law_after_enough_cases(store):
    start = date(2026, 1, 1)
    avail = {}
    for i in range(30):
        pts = [(start, 0), (start + timedelta(days=7), 0)]
        pts.append((start + timedelta(days=50), 1) if i < 3 else (start + timedelta(days=120), 0))
        avail[(f"ios:{i}", "FR")] = pts
    avail[("ios:x", "FR")] = [(start, 0)]  # absence jamais confirmée : ignorée
    freq = detection.observed_frequency(avail, Priors(), 90, date(2026, 6, 1))
    assert freq == {"UE_FR": [3, 30]}
    table = detection.series.RankTable(store)
    row = {"app": "101", "name": "Muse", "age_days": 87, "best_origin": "US n°3", "couloir": "origine",
           "class": "récente", "force": {"etat": "provisoire"},
           "statuts": {"FR": {"statut": "absent", "releves_negatifs": 3}}}
    write, _ = detection.to_predict([row], set(), TODAY, cfg(), Priors(), "v", freq, {}, table)
    assert write[0]["probability"] == pytest.approx(0.1)
    assert write[0]["inputs"]["source_probabilite"].startswith("fréquence observée")
    write, _ = detection.to_predict([row], set(), TODAY, cfg(), Priors(), "v", {"UE_FR": [3, 29]}, {}, table)
    assert write[0]["inputs"]["source_probabilite"].startswith("loi a priori")


def test_strength_needs_six_readings_and_two_families(tmp_path):
    st = RawStore(tmp_path)
    days = [date(2026, 12, 1) + timedelta(days=k) for k in range(8)]
    for k, d in enumerate(days):
        st.append("apple_charts", [rank("9", "US", 90 - 12 * k, "Rising")], d)
    table = detection.series.RankTable(st)
    today = days[-1]
    alone, raw = detection.strength("9", "US", table, today, cfg())
    assert alone["etat"] == "données insuffisantes (une seule source)" and alone["score"] is None
    assert raw is not None and alone["mouvement"] == "n°90 → n°6 en 7 jours"
    both, _ = detection.strength("9", "US", table, today, cfg(), search=[3.0] * 3 + [4.0, 5, 6, 7, 8, 9, 10])
    assert both["etat"] == "établie" and both["score"] is not None and both["stade"]


def test_city_transitions_are_measured_only_with_enough_weeks(tmp_path):
    st = RawStore(tmp_path)

    def city(subject, cid, values):
        return make_record("autocomplete_villes", "MA", "suggest_city", f"tendance:{subject}|{cid}", values,
                           {"city": cid, "subject": subject, "kind": "tendance",
                            "query": f"{subject} {'fès' if cid == 'fes' else cid}"})

    weeks = [date(2026, 9, 7) + timedelta(weeks=k) for k in range(14)]
    casa = ["{s} casablanca", "{s} casablanca prix", "{s} casablanca magasin", "{s} casablanca original"]
    for k, d in enumerate(weeks):
        recs = []
        for subject in ("labubu", "hyrox"):
            recs.append(city(subject, "casablanca", [x.format(s=subject) for x in casa]))
            arriving = subject == "labubu" and k >= 3
            recs.append(city(subject, "fes", [f"{subject} fes"] + ([f"{subject} fes prix"] if arriving else [])))
        st.append("autocomplete_villes", recs, d)
    m = detection.city_transitions(st, weeks[-1], "casablanca", "fes", weeks=13, in_a_row=2, min_releves=12)
    assert m == {"releves": 14, "releves_min": 12, "mesurable": True, "suivis": 2, "arrives": 1, "semaines": 13}
    early = detection.city_transitions(st, weeks[4], "casablanca", "fes", min_releves=12)
    assert not early["mesurable"] and early["suivis"] == 0
    view = detection.fes_view(st, weeks[-1], cfg())
    assert [s["sujet"] for s in view["sujets"]] == ["hyrox"]  # labubu est déjà en train d'arriver à Fès


def test_local_hits_need_whole_words():
    recs = [suggest("whatnot", "MA", ["whatnot festival", "whatnot fes", "whatnot المغرب", "whatnot"]),
            suggest("whatnot", "FR", ["whatnot maroc"])]
    assert detection.local_hits(recs, "whatnot", "MA", ["fes", "المغرب"]) == ["whatnot fes", "whatnot المغرب"]
    assert detection.short_name("Whatnot: Shop, Sell, Connect") == "Whatnot"
    assert detection.short_name("TikTok Pro - Events") == "TikTok Pro"


def test_summary_for_the_weekly_plan_writes_nothing(workspace, now):
    st = RawStore(workspace / "data")
    st.append("apple_charts", [rank("101", "US", 3, "Muse")], D2)
    st.append("apple_charts", [rank("101", "US", 3, "Muse")], D3)
    for d in (D2, D3):
        st.append("apple_lookup", lookup("101", {"US", "GB"}), d)
    plan = detection.pour_le_plan(st, TODAY)
    assert set(plan) >= {"lignes", "maturite", "apps_absentes", "couloir_france_maroc", "arrivees", "a_verifier",
                         "casablanca_vers_fes", "journal", "version_modele"}
    assert 1 <= len(plan["lignes"]) <= 10
    assert plan["apps_absentes"][0]["statuts"] == {"FR": "absent", "MA": "absent"}
    assert plan["journal"]["a_ecrire"] == 2 and plan["journal"]["ouvertes"] == 0
    assert not (workspace / "ledger").exists() and not (workspace / "detection").exists()


def test_detect_command(workspace, capsys):
    assert cli.main(["detecter", "--dry-run"]) == 0
    out = capsys.readouterr().out
    assert "Essai : rien n'est écrit." in out and "Aucun relevé des classements" in out
    assert not (workspace / "ledger").exists()
    holder = Ledger(workspace / "ledger" / "predictions.jsonl")
    with holder.lock():
        assert cli.main(["detecter"]) == 3
    assert "déjà utilisé" in capsys.readouterr().err
    assert cli.main(["detecter", "--json"]) == 0


def test_resolution_follows_the_rule_frozen_in_the_prediction(store, tmp_path):
    """Revue R3-1 : la règle de résolution est celle écrite dans la prédiction, pas le réglage du jour."""
    clock = Clock(at(TODAY))
    led = Ledger(tmp_path / "predictions.jsonl", clock=clock)
    detection.run(store, TODAY, led, cfg=cfg(), priors=Priors())
    pred = next(p for p in led.predictions().values() if p["entity"] == "ios:101" and p["zone"] == "MA")
    assert pred["event"]["releves_negatifs"] == 2 and pred["event"]["grace_jours"] == 14
    for d in (date(2027, 2, 25), date(2027, 3, 3)):
        store.append("apple_lookup", lookup("101", {"US", "GB", "CA"}), d)
    clock.t = at(date(2027, 3, 5))
    stricter = cfg(resolution={"releves_negatifs": 3, "grace_jours": 30})
    out = detection.run(store, date(2027, 3, 5), led, cfg=stricter, priors=Priors())
    res = {led.predictions()[pid]["entity"] + " " + led.predictions()[pid]["zone"]: r
           for pid, r in led.resolutions().items()}
    assert res["ios:101 MA"]["outcome"] == 0   # deux relevés négatifs suffisent : c'est la règle écrite
    assert out["journal"]["resolues"] >= 1


def test_old_lines_without_the_frozen_rule_read_it_from_their_text():
    """Une ligne écrite avant la règle figée : la règle se lit dans son texte, sinon un défaut fixe."""
    text = detection.RULE.format(zone="MA", neg=3, grace=21)
    assert detection.regle_figee({"type": detection.EVENT, "rule": text}) == (3, 21)
    assert detection.regle_figee({"type": detection.EVENT, "rule": "règle libre"}) == (2, 14)
    assert detection.regle_figee({"rule": text, "releves_negatifs": 4, "grace_jours": 7}) == (4, 7)


def test_model_version_only_hashes_what_changes_a_prediction():
    """Revue R3-2 : changer [fes] ou les marqueurs ne rouvre pas de prévisions en double."""
    base = cfg()
    v = detection.model_version(base, Priors().raw)
    assert detection.model_version(cfg(fes={"semaines": 8}), Priors().raw) == v
    assert detection.model_version(cfg(marqueurs={"MA": ["maroc"]}), Priors().raw) == v
    assert detection.model_version(cfg(force={"releves_min": 8}), Priors().raw) == v
    renamed = {**base, "lien": [{**base["lien"][0], "terme": "autre"}] + base["lien"][1:]}
    assert detection.model_version(renamed, Priors().raw) == v
    for changed in (cfg(prediction={"horizon_jours": 60}), cfg(resolution={"grace_jours": 7}),
                    cfg(seuil={"rang_max_origine": 20}), cfg(couloir={"rang_max": 20}),
                    {**base, "lien": [{**base["lien"][0], "classe": "C"}] + base["lien"][1:]}):
        assert detection.model_version(changed, Priors().raw) != v
    other_priors = {**Priors().raw, "sentinel_rho": 0.4}
    assert detection.model_version(base, other_priors) != v


def test_one_open_prediction_per_app_and_storefront_whatever_the_version(store, tmp_path):
    """Revue R3-2 : une nouvelle version du modèle n'écrit pas une deuxième prévision ouverte."""
    led = Ledger(tmp_path / "predictions.jsonl", clock=Clock(at(TODAY)))
    detection.run(store, TODAY, led, cfg=cfg(), priors=Priors())
    other = detection.run(store, TODAY, led, cfg=cfg(prediction={"horizon_jours": 60}), priors=Priors())
    assert other["journal"]["ecrites"] == 0 and other["journal"]["deja_au_journal"] == 4
    assert len(led.predictions()) == 4 and scoreboard(led)["open"] == 4


def _old_duplicates(path):
    """Journal écrit avant la correction : deux prévisions ouvertes pour la même app et la même vitrine."""
    from radar.ledger import canonical
    import hashlib

    led = Ledger(path, clock=Clock(at(TODAY)))
    rule = detection.RULE.format(zone="FR", neg=2, grace=14)
    for version, prob in (("det-ancienne", 0.2), ("det-nouvelle", 0.6)):
        body = {"type": "prediction", "created": at(TODAY).isoformat(), "entity": "ios:101", "zone": "FR",
                "question": "?", "event": {"type": detection.EVENT, "app": "101", "zone": "FR", "rule": rule},
                "horizon": "2027-03-04", "probability": prob, "model_version": version, "friction_class": "B",
                "justification": "", "interval_days": None, "inputs": {}}
        body["id"] = hashlib.sha256(canonical(body).encode("utf-8")).hexdigest()[:16]
        led._append(body)
    return led


def test_a_journal_with_old_duplicates_is_read_without_new_ones(store, tmp_path):
    clock = Clock(at(TODAY))
    led = _old_duplicates(tmp_path / "predictions.jsonl")
    led.clock = clock
    assert led.verify() == []
    board = scoreboard(led)
    assert board["predictions"] == 2 and board["open"] == 1 and board["duplicates"] == 1
    out = detection.run(store, TODAY, led, cfg=cfg(), priors=Priors())
    written = [(p["entity"], p["zone"]) for p in led.predictions().values()]
    assert written.count(("ios:101", "FR")) == 2   # aucune troisième
    assert out["journal"]["ecrites"] == 3            # les autres couples, une seule fois chacun
    # Muse arrive en France : les deux lignes se résolvent, l'issue ne compte qu'une fois dans le score.
    store.append("apple_lookup", lookup("101", {"US", "GB", "CA", "FR"}), date(2026, 12, 10))
    clock.t = at(date(2026, 12, 11))
    detection.run(store, date(2026, 12, 11), led, cfg=cfg(), priors=Priors())
    board = scoreboard(led)
    assert board["resolved"] == 1 and board["brier"] == pytest.approx((0.2 - 1) ** 2)
    assert board["by_version"]["det-nouvelle"]["brier"] == pytest.approx((0.6 - 1) ** 2)
    assert "en double" in render_board(board, [])


def test_returns_do_not_enter_the_observed_frequency(tmp_path):
    """Revue R3-3 : une app retirée puis revenue n'est pas une arrivée datée par le radar."""
    start = date(2026, 1, 1)
    avail = {("ios:neuve", "FR"): [(start, 0), (start + timedelta(days=7), 0), (start + timedelta(days=50), 1)],
             ("ios:retour", "FR"): [(start - timedelta(days=7), 1), (start, 0), (start + timedelta(days=7), 0),
                                    (start + timedelta(days=50), 1)],
             ("ios:retiree", "FR"): [(start - timedelta(days=7), 1), (start, 0), (start + timedelta(days=7), 0),
                                     (start + timedelta(days=120), 0)]}
    assert detection.observed_frequency(avail, Priors(), 90, date(2026, 6, 1)) == {"UE_FR": [1, 1]}
    st = RawStore(tmp_path / "data")
    for d, v in ((date(2026, 11, 28), 1), (date(2026, 11, 29), 0), (date(2026, 12, 1), 0), (date(2026, 12, 3), 1)):
        st.append("apple_lookup", [make_record("apple_lookup", "FR", "availability", "ios:7", v)], d)
    arr = detection.arrivals(st, date(2026, 12, 4), {})
    assert arr["confirmees"] == [] and [a["app"] for a in arr["retours"]] == ["7"]


def test_corridor_drops_apps_available_in_a_single_storefront(tmp_path):
    """Revue R3-8 : une app disponible en France seulement (service national) n'est pas un décalage."""
    st = RawStore(tmp_path / "data")
    for d in (D2, D3):
        st.append("apple_charts", [rank("201", "FR", 3, "Banque Locale"), rank("202", "FR", 4, "Appli Voyage")], d)
        st.append("apple_lookup", lookup("201", {"FR"}) + lookup("202", {"FR", "BE", "DE", "GB"}), d)
    table = detection.series.RankTable(st, until=TODAY)
    _, corridor = detection.candidates(st, TODAY, cfg(), table)
    assert [r["app"] for r in corridor] == ["202"]
    _, everything = detection.candidates(st, TODAY, cfg(seuil={"exclure_une_seule_vitrine": False}), table)
    assert [r["app"] for r in everything] == ["201", "202"]


def test_days_without_data_are_counted_on_the_real_history():
    """Revue R3-12 : 7 jours d'historique, 3 relevés : « 4 jours sans relevé sur 7 », pas « sur 14 »."""
    m = detection.series.maturity([D1, D2, D3], TODAY)
    assert m["etendue_jours"] == 7 and m["jours_sans_releve"] == 4 and m["fenetre_jours"] == 14
    out = {"maturite": m, "candidats": [], "couloir_france_maroc": [], "arrivees": {"cette_semaine": [], "a_verifier": []},
           "journal": {"bilan": None, "a_ecrire": []}, "sans_releve_disponibilite": 0,
           "fes": {"mesure": {"mesurable": False, "releves": 0, "releves_min": 12}, "sujets": [], "produits": []}}
    assert "4 jours sans relevé sur 7." in detection.lines(out)[0]
    long = detection.series.maturity(sorted(TODAY - timedelta(days=k) for k in range(0, 30, 2)), TODAY)
    assert long["etendue_jours"] == 14 and long["jours_sans_releve"] == 7


def test_reference_line_counts_apps_per_storefront_not_per_group():
    """Revue R3-13 : « arrivées en France » ne compte que la vitrine française, pas la Belgique."""
    start = date(2026, 1, 1)
    avail = {}

    def cases(zone, n, arrived):
        for i in range(n):
            pts = [(start, 0), (start + timedelta(days=7), 0)]
            pts.append((start + timedelta(days=50), 1) if i < arrived else (start + timedelta(days=120), 0))
            avail[(f"ios:{zone}{i}", zone)] = pts

    cases("FR", 30, 3)
    cases("BE", 30, 30)
    cases("MA", 30, 0)
    cases("DZ", 30, 10)
    by_zone = detection.observed_frequency(avail, Priors(), 90, date(2026, 6, 1), by="vitrine")
    assert by_zone == {"FR": [3, 30], "BE": [30, 30], "MA": [0, 30], "DZ": [10, 30]}
    text = detection.reference_line(by_zone, None, 90, 30)
    assert "3 apps sur 30" in text and "en France" in text and "0 sur 30 au Maroc" in text
    # La probabilité écrite au journal garde le groupe de la loi a priori (France, Belgique, Suisse…).
    assert detection.observed_frequency(avail, Priors(), 90, date(2026, 6, 1))["UE_FR"] == [33, 60]
