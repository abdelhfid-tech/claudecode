"""Instantané hebdomadaire et changements d'une semaine à l'autre (données synthétiques)."""

import json
from datetime import date

from radar import instantane

MONDAY_1, MONDAY_2 = date(2026, 11, 23), date(2026, 11, 30)


def jeux(produit_fes="absent", app_new=False, app_old=True, extra_demande=False):
    out = {
        "concepts": [{"concept": "theiere", "produit": "theiere", "fes": produit_fes, "casablanca": "installé", "maroc": "installé"}],
        "villes": [{"sujet": "padel", "ville_id": "fes", "ville": "Fès", "statut": "à peine"}],
        "apps": [], "demande": [{"sujet": "labubu", "suggestion": "labubu prix maroc"}],
    }
    if app_old:
        out["apps"].append({"app": "1", "nom": "App ancienne", "france": "indisponible", "maroc": "indisponible"})
    if app_new:
        out["apps"].append({"app": "2", "nom": "App nouvelle", "france": "indisponible", "maroc": "disponible"})
    if extra_demande:
        out["demande"].append({"sujet": "whatnot", "suggestion": "whatnot maroc"})
    return out


def test_compare_two_weeks_says_what_moved():
    old = instantane.prendre(jeux(), date(2026, 11, 26))
    new = instantane.prendre(jeux(produit_fes="à peine", app_new=True, app_old=False, extra_demande=True), date(2026, 12, 3))
    assert (old["semaine"], new["semaine"]) == (MONDAY_1.isoformat(), MONDAY_2.isoformat())
    ch = instantane.comparer(old, new)
    facts = {(c["jeu"], c["libelle"], c["sens"]) for c in ch}
    assert facts == {("concepts", "theiere", "monte"), ("apps", "App nouvelle", "nouveau"),
                     ("apps", "App ancienne", "disparu"), ("demande", "whatnot maroc", "nouveau")}
    up = next(c for c in ch if c["sens"] == "monte")
    assert (up["champ"], up["avant"], up["maintenant"], up["depuis"]) == ("Fès", "absent", "à peine", "2026-11-23")
    assert ch[0]["sens"] == "monte"                                # ce qui monte d'abord
    assert instantane.phrase(up) == "↑ theiere (magasin) : Fès absent → à peine"
    assert "Depuis la semaine du 2026-11-23" in instantane.rendre(ch)


def test_a_dataset_missing_last_week_is_not_all_new():
    old = instantane.prendre({"concepts": jeux()["concepts"]}, date(2026, 11, 26))   # pas encore de relevé des apps
    new = instantane.prendre(jeux(app_new=True), date(2026, 12, 3))
    assert instantane.comparer(old, new) == []
    assert instantane.comparer(None, new) == []
    assert "pas encore d'instantané" in instantane.rendre([])


def test_one_snapshot_per_week_and_only_26_kept(tmp_path):
    for week in range(30):
        day = date(2026, 1, 5).toordinal() + 7 * week
        instantane.ecrire(tmp_path, instantane.prendre(jeux(), date.fromordinal(day + 2)))
    files = sorted(p.name for p in tmp_path.glob("instantane-*.json"))
    assert len(files) == 26 and files[-1] == "instantane-2026-07-27.json"
    again = instantane.ecrire(tmp_path, instantane.prendre(jeux(app_new=True), date(2026, 7, 31)))  # même semaine : remplacé
    assert again.name == "instantane-2026-07-27.json" and len(list(tmp_path.glob("instantane-*.json"))) == 26


def test_previous_snapshot_is_from_an_earlier_week_and_bad_files_are_skipped(tmp_path):
    assert instantane.precedent(tmp_path / "absent", MONDAY_2)[0] is None
    instantane.ecrire(tmp_path, instantane.prendre(jeux(), date(2026, 11, 18)))
    instantane.ecrire(tmp_path, instantane.prendre(jeux(), date(2026, 12, 2)))     # semaine en cours : ignoré
    (tmp_path / "instantane-2026-11-23.json").write_text("{abîmé", encoding="utf-8")
    prev, msg = instantane.precedent(tmp_path, date(2026, 12, 4))
    assert prev["semaine"] == "2026-11-16" and msg is None
    inst, msg = instantane.lire(tmp_path / "instantane-2026-11-23.json")
    assert inst is None and "illisible" in msg
    (tmp_path / "autre.json").write_text(json.dumps({"rows": []}), encoding="utf-8")
    assert "n'est pas un instantané" in instantane.lire(tmp_path / "autre.json")[1]


def test_snapshot_is_a_dataset_and_plan_reads_the_last_two(tmp_path):
    snap = instantane.prendre(jeux(), date(2026, 11, 26), {"concepts": "2026-11-25", "sante": "2026-11-26"})
    assert isinstance(snap["rows"], list) and isinstance(snap["meta"], list)    # publiable comme un jeu de données
    assert snap["releves"] == {"concepts": "2026-11-25"}
    assert instantane.pour_le_plan(tmp_path, MONDAY_2) == {"depuis": None, "changements": [], "total": 0}
    instantane.ecrire(tmp_path, snap)
    instantane.ecrire(tmp_path, instantane.prendre(jeux(produit_fes="installé"), date(2026, 12, 1)))
    plan = instantane.pour_le_plan(tmp_path, date(2026, 12, 4))
    assert plan["depuis"] == "2026-11-23" and plan["total"] == 1
    assert plan["changements"] == ["↑ theiere (magasin) : Fès absent → installé"]
