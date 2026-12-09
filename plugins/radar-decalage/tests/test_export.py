"""Export du tableau de bord : contrat des jeux, espace vide, écriture atomique, jeux privés, historique.

Tout est hors ligne, sur des relevés synthétiques ; les jours sont passés en paramètre.
"""

import json
import re
from datetime import date
from pathlib import Path

import pytest

from radar import assortiment, cli, export, health, instantane
from radar.storage import RawStore, RunLog, make_record

DAY1, DAY2, TODAY = date(2026, 11, 28), date(2026, 12, 3), date(2026, 12, 4)
SCEN = {"scenarios": ["petit_ia"], "cellules": ["MA-MA", "FR-MA"]}
PAGE = Path(__file__).resolve().parents[3] / "deploy" / "tableau-de-bord" / "index.html"

# Colonnes que la page lit, jeu par jeu : le contrat entre export.py et index.html.
COLONNES = {
    "etat": {"jeu", "titre", "releve", "jours", "lignes", "jour"},
    "signaux": {"genre", "source", "libelle", "etat", "pour_brancher", "dernier_releve", "zone", "terme", "valeur",
                "unite", "detail", "rang"},
    "palmares": {"genre", "categorie", "rayon", "produit", "rang_amazon", "rang_jumia", "verdict", "releve_amazon",
                 "releve_jumia", "ancien", "ou_amazon", "ou_jumia", "detail"},
    "semaine": {"ordre", "rubrique", "titre", "pourquoi", "echeance", "risque"},
    "changements": {"jeu", "cle", "libelle", "sens", "champ", "avant", "maintenant", "depuis", "texte"},
    "a_saisir": {"genre", "titre", "raison", "detail", "risque", "nouveau", "description"},
    "saisons": {"id", "label", "debut", "fin", "date_limite_commande", "statut", "action", "approximatif", "produits"},
    "pousser": {"liste", "rang", "concept", "produit", "famille", "pourquoi", "risques", "alignement", "rentabilite", "faisabilite"},
    "familles": {"famille", "label", "role", "direction", "concepts", "alignement", "rentabilite", "faisabilite"},
    "concepts": {"concept", "produit", "terme_ar", "famille", "famille_label", "fes", "casablanca", "verdict", "risques",
                 "exemples_fes", "alignement", "rentabilite", "faisabilite", "pourquoi_alignement", "pourquoi_rentabilite",
                 "pourquoi_faisabilite"},
    "pros": {"secteur", "niveau", "coffret", "exemples"},
    "produits": {"produit", "description", "origine", "casablanca", "precisions_casablanca", "fes", "verdict", "a_saisir_fes", "nouveau",
                 "alignement", "rentabilite", "faisabilite", "risques", "total"},
    "incitations": {"id", "pays", "sens", "usages", "titre", "resume", "pour_vous", "preuve", "date_regle", "source"},
    "villes": {"sujet", "type", "ville", "ville_id", "statut", "niveau", "precisions"},
    "decalages": {"avance_id", "retard_id", "sujet", "avance", "retard", "statut_retard", "precisions_avance"},
    "classement": {"scenario", "cellule", "archetype", "libelle", "score_p10", "score_p50", "chance_pct", "revenu_mois_succes",
                   "marge_mois_succes", "moyenne_24m", "heures_24m", "ecarte", "raison", "alerte", "alignement", "rentabilite",
                   "faisabilite", "pourquoi_alignement", "pourquoi_rentabilite", "pourquoi_faisabilite", "note", "atouts",
                   "porte", "pourquoi_atouts"},
    "libelles": {"genre", "id", "libelle", "defaut"},
    "demande": {"sujet", "suggestion", "signal", "remarque", "nouvelle"},
    "apps": {"app", "nom", "editeur", "petit_editeur", "origine", "france", "maroc", "age_jours", "alerte", "description",
             "categorie"},
    "candidats": {"id", "type", "titre", "origine", "france", "maroc"},
    "sante": {"source", "libelle", "active", "verdict", "jours_observes", "jours_bons", "taux_unites", "dernier_passage",
              "en_retard", "derniere_erreur", "note"},
    "achats": {"statut", "rang", "concept", "produit", "famille", "famille_label", "verdict", "pousse", "part_jumia",
               "pourquoi_canal", "qte_jumia", "qte_magasin", "qte", "colis", "cout_dh", "prix_dh", "cout_source", "montant_dh",
               "a_vendre", "marge_pct", "commission_jumia_pct", "frais_jumia_dh", "marge_jumia_pct", "zone", "zones", "aubervilliers",
               "aubervilliers_texte", "a_verifier", "raison_ecart", "capital_dh", "budget_dh", "depense_dh", "reserve_dh"},
    "valise": {"genre", "sens", "sens_label", "devise", "gratuite", "budget", "devise_achat", "kg_bagage", "prix_bagage",
               "tva_recuperable"},
}
# Colonnes des lignes « produit » et « étape » du jeu valise (la première ligne est un sens).
VALISE_PRODUIT = {"genre", "sens", "produit", "categorie", "devise", "achat", "achat_origine", "devise_achat", "vente", "droit_pct",
                  "tva_pct", "droit_montant", "tva_montant", "bagage_piece", "frais_fixes_piece", "cout_rendu", "marge_pct",
                  "qte", "poids_total_kg", "achat_total", "taxes_total", "gratuite", "controle", "verdict", "pourquoi", "signal"}
PRIVES = {"marques", "idees", "liens", "fournisseurs"}   # jeux privés que la page sait afficher s'ils existent (jamais dans le dépôt)

ASSORT = {
    "city": "fes", "leader": "casablanca",
    "national": {"fr": "maroc", "ar": "المغرب", "match": "\\bmaroc\\b|المغرب"},
    "intents": {"prix": "\\bprix\\b", "en_ligne": "\\blivraison\\b"},
    "risques": [{"label": "contrefaçon possible", "pattern": "\\bcrocs\\b"}],
    "saison": [{"id": "ramadan", "label": "Ramadan", "debut": "2027-02-08", "fin": "2027-03-09", "prepa_semaines": 10, "commande_semaines": 6}],
    "famille": [{"id": "cuisine", "label": "Cuisine", "role": "magasin", "concepts": [{"fr": "theiere", "saisons": ["ramadan"]}, {"fr": "tasse cafe"}]},
                {"id": "nuit", "label": "Nuit", "role": "en_ligne", "concepts": [{"fr": "pyjama satin"}, {"fr": "crocs"}]}],
    "ecosysteme": [{"role": "Clients professionnels", "termes": [{"terme": "clinique", "coffret": "Naissance"}]}],
}
ASSORT_DATA = {
    DAY1: {"theiere fès": ["theiere fès"], "pyjama satin maroc": ["pyjama satin maroc livraison"],
           "clinique fès": ["clinique fès", "clinique fès urgence", "clinique fes maternite"]},
    DAY2: {"theiere fès": ["theiere fès", "theiere fès prix", "theiere fes magasin", "theiere fès medina"],
           "pyjama satin maroc": ["pyjama satin maroc livraison", "pyjama satin maroc prix"],
           "crocs casablanca": ["crocs casablanca", "crocs casablanca prix", "crocs casa magasin"],
           "clinique fès": ["clinique fès", "clinique fès urgence", "clinique fes maternite", "clinique fès atlas"]},
}
PROD = {
    "cities": ["casablanca", "fes"],
    "discovery": [{"prefix": "prix ", "letters": "t", "hl": "fr", "lang": "fr", "require": "\\b(maroc|dh)\\b"}],
    "filters": {"strip": ["^prix ", "\\b(au|en|du|a)? ?maroc\\b"], "exclude": ["\\btesla\\b"]},
    "risks": [{"label": "électronique : garantie", "pattern": "\\btrottinette\\b"}],
}


def product_records(products):
    recs = [make_record("autocomplete_produits", "MA", "suggest_discovery", "q:prix t",
                        [f"prix {p} maroc" for p in products], {"query": "prix t", "lang": "fr"})]
    for p in products:
        recs += [make_record("autocomplete_produits", "MA", "suggest_product_city", f"produit:{p}|casablanca",
                             [f"{p} casablanca", f"{p} casablanca prix", f"magasin {p} casablanca", f"{p} casablanca derb"],
                             {"cle": p, "city": "casablanca", "query": f"{p} casablanca"}),
                 make_record("autocomplete_produits", "MA", "suggest_product_city", f"produit:{p}|fes",
                             [f"{p} fes"], {"cle": p, "city": "fes", "query": f"{p} fès"})]
    return recs


def city_rec(subject, city, query, suggestions, kind="tendance"):
    return make_record("autocomplete_villes", "MA", "suggest_city", f"{kind}:{subject}|{city}", suggestions,
                       {"city": city, "subject": subject, "kind": kind, "query": query})


def app_records(app, name, available_in, rank_zone, rank):
    zones = ["US", "GB", "CA", "CN", "FR", "MA", "BE"]
    look = [make_record("apple_lookup", z, "availability", f"ios:{app}", int(z in available_in),
                        {"release_date": "2026-09-08", "version": "1"} if z in available_in else {}) for z in zones]
    chart = [make_record("apple_charts", rank_zone, "rank", f"ios:{app}", rank,
                         {"chart": "top-free", "name": name, "genres": ["Lifestyle"], "artist": "Petit Studio"})]
    return look, chart


def fill(root):
    """Deux jours de relevés synthétiques pour toutes les sources lues par l'export."""
    store = RawStore(root)
    for day, data in ASSORT_DATA.items():
        store.append("autocomplete_assortiment",
                     [make_record("autocomplete_assortiment", "MA", "suggest_assortment", q["query"], data.get(q["query"], []), q)
                      for q in assortiment.plan(ASSORT)], day)
    store.append("autocomplete_produits", product_records(["trottinette electrique"]), DAY1)
    store.append("autocomplete_produits", product_records(["trottinette electrique", "ugg"]), DAY2)
    for day in (DAY1, DAY2):
        store.append("autocomplete_villes", [
            city_rec("pilates reformer", "casablanca", "pilates reformer casablanca",
                     ["pilates reformer casablanca", "pilates reformer casablanca prix", "studio pilates reformer casablanca",
                      "formation pilates reformer casablanca"]),
            city_rec("pilates reformer", "fes", "pilates reformer fès", ["pilates reformer fes"]),
            city_rec("riad", "fes", "riad fès", ["riad fès", "riad fes medina"], kind="metier"),
        ], day)
        look, chart = app_records("111", "Muse", {"US", "GB", "CA", "CN"}, "CN", 9)
        store.append("apple_lookup", look, day)
        store.append("apple_charts", chart, day)
        store.append("gtrends_daily", [make_record("gtrends_daily", "US", "trending", "q:dubai chocolate bar", 20000,
                                                   {"title": "Dubai chocolate bar", "traffic_label": "20K+", "news": []})], day)
    store.append("autocomplete", [make_record("autocomplete", "MA", "suggest", "term:labubu", ["labubu prix maroc"],
                                              {"engine": "google", "query": "labubu", "lang": "fr"})], DAY1)
    store.append("autocomplete", [make_record("autocomplete", "MA", "suggest", "term:labubu", ["labubu prix maroc", "labubu fès"],
                                              {"engine": "google", "query": "labubu", "lang": "fr"})], DAY2)
    log = RunLog(root)
    for day in (DAY1, DAY2):
        for src in ("apple_charts", "autocomplete_assortiment", "wikimedia_country"):
            log.append({"ts": f"{day.isoformat()}T05:00:00Z", "source": src, "units_total": 10, "units_ok": 10,
                        "records": 5, "errors": []})
    return store, list(log.entries())


_CLASSEMENT = export.classement
_CACHE: dict = {}


def fast_classement(scenarios=None, cellules=None, cfg=None):
    """Le classement réel, limité à un scénario et deux cellules, calculé une fois pour tout le fichier."""
    if cfg is not None:
        return _CLASSEMENT(scenarios, cellules, cfg)
    key = (tuple(scenarios or SCEN["scenarios"]), tuple(cellules or SCEN["cellules"]))
    if key not in _CACHE:
        _CACHE[key] = _CLASSEMENT(list(key[0]), list(key[1]))
    return [dict(r) for r in _CACHE[key]]


@pytest.fixture
def configs(monkeypatch):
    """Réglages du test à la place de ceux du dépôt pour l'assortiment et les produits."""
    monkeypatch.setattr(export.assortiment, "load_config", lambda: ASSORT)
    monkeypatch.setattr(export.produits_mod, "load_config", lambda: PROD)
    monkeypatch.setattr(export, "classement", fast_classement)


def run_export(root, out, today=TODAY, precedent=None, prive=None, genere_le="2026-12-04T08:00:00Z"):
    store, runs = fill(root) if not (Path(root) / "raw").exists() else (RawStore(root), list(RunLog(root).entries()))
    built = export.build(store, today, runs, precedent, **SCEN)
    export.write(out, built, genere_le, prive)
    return built


def read(out, name):
    return json.loads((out / f"{name}.json").read_text(encoding="utf-8"))


def test_every_dataset_is_written_with_the_columns_the_page_reads(tmp_path, configs):
    out = tmp_path / "out"
    store, runs = fill(tmp_path / "data")
    week_before = export.build(store, date(2026, 11, 30), runs, None, **SCEN)["instantane"]
    built = run_export(tmp_path / "data", out, precedent=week_before)
    manifest = read(out, "manifest")
    assert {e["id"] for e in manifest["jeux"]} == set(export.JEUX) | {"instantane"}
    assert manifest["releve"] == DAY2.isoformat() and manifest["jour"] == TODAY.isoformat()
    for e in manifest["jeux"]:
        data = read(out, e["id"])
        assert isinstance(data["rows"], list) and len(data["rows"]) == e["lignes"]
        assert "Relevé du 2" not in e["description"]                # pas de date écrite à la main
    assert set(COLONNES) == set(export.JEUX)
    for jeu, cols in COLONNES.items():
        rows = read(out, jeu)["rows"]
        assert rows, f"{jeu} vide sur le relevé synthétique"
        missing = cols - set(rows[0])
        assert not missing, f"{jeu} : colonnes manquantes {missing}"
    valise = read(out, "valise")["rows"]
    for genre, cols in (("produit", VALISE_PRODUIT), ("étape", {"genre", "sens", "ordre", "etape"})):
        ligne = next(r for r in valise if r["genre"] == genre)
        assert not cols - set(ligne), f"valise ({genre}) : colonnes manquantes {cols - set(ligne)}"
    meta = {m["label"]: m["value"] for m in read(out, "concepts")["meta"]}
    assert meta["Relevé"] == DAY2.isoformat() and "Jour de l'export" in meta
    assert all("def " not in str(m["value"]) for m in read(out, "classement")["meta"])     # plus de code source recopié
    assert built["releves"]["produits"] == DAY2.isoformat()


def test_no_contact_field_in_a_public_dataset(tmp_path, configs):
    out = tmp_path / "out"
    run_export(tmp_path / "data", out)
    forbidden = re.compile(r'"(telephone|téléphone|instagram|email|e-mail|whatsapp_numero)"\s*:')
    for path in out.glob("*.json"):
        assert not forbidden.search(path.read_text(encoding="utf-8")), path.name


def test_content_of_the_main_datasets(tmp_path, configs):
    out = tmp_path / "out"
    run_export(tmp_path / "data", out)
    apps = read(out, "apps")["rows"]
    assert apps[0]["origine"] == "Chine n°9" and apps[0]["origine_code"] == "CN"
    cand = {c["type"]: c for c in read(out, "candidats")["rows"]}
    assert cand["Tendance Google"]["origine"].endswith("· 20K+ recherches")
    assert cand["App"]["origine"] == "Chine n°9"
    prods = {p["produit"]: p for p in read(out, "produits")["rows"]}
    assert prods["trottinette electrique"]["a_saisir_fes"] == "oui" and prods["trottinette electrique"]["nouveau"] == "non"
    assert prods["ugg"]["nouveau"] == "oui"                     # absent du relevé précédent : à valider par un humain
    saisir = read(out, "a_saisir")["rows"]
    assert [(r["genre"], r["titre"]) for r in saisir][:1] == [("Tendance", "pilates reformer")]
    assert {r["titre"] for r in saisir if r["genre"] == "Produit"} == {"trottinette electrique", "ugg"}
    lag = read(out, "decalages")["rows"]
    assert {(r["avance_id"], r["retard_id"], r["sujet"]) for r in lag} == {("casablanca", "fes", "pilates reformer")}
    demande = read(out, "demande")["rows"]
    assert [(r["suggestion"], r["nouvelle"]) for r in demande] == [("labubu fès", "oui"), ("labubu prix maroc", "non")]
    sante = {r["source"]: r for r in read(out, "sante")["rows"]}
    assert "wikimedia_country" not in sante                     # une source coupée n'encombre plus l'état du relevé
    assert sante["apple_charts"]["libelle"] == "Classements App Store" and sante["apple_charts"]["verdict"]
    assert sante["autocomplete_assortiment"]["dernier_passage"].startswith(DAY2.isoformat())
    lib = read(out, "libelles")["rows"]
    assert {"scenario", "cellule", "origine", "source"} <= {r["genre"] for r in lib}
    assert any(r["genre"] == "origine" and r["id"] == "CN" and r["libelle"] == "Chine" for r in lib)
    rubriques = [r["rubrique"] for r in read(out, "semaine")["rows"]]
    assert rubriques[0] == "Commander" and "En rayon" in rubriques and "Professionnels" in rubriques
    assert read(out, "semaine")["rows"][0]["echeance"] == "2026-12-28"
    etat = {r["jeu"]: r for r in read(out, "etat")["rows"]}
    assert etat["concepts"]["releve"] == DAY2.isoformat() and etat["concepts"]["jours"] == 2
    excluded = [r for r in read(out, "classement")["rows"] if r["ecarte"] == "oui"]
    assert all(r["pourquoi_faisabilite"] == "" for r in excluded)   # raisons écrites pour les modèles retenus seulement


def test_empty_workspace_gives_empty_datasets_and_messages(tmp_path, configs):
    out = tmp_path / "out"
    store = RawStore(tmp_path / "vide")
    built = export.build(store, TODAY, [], None, **SCEN)
    export.write(out, built, "2026-12-04T08:00:00Z")
    manifest = read(out, "manifest")
    lines = {e["id"]: e["lignes"] for e in manifest["jeux"]}
    assert lines["concepts"] == lines["saisons"] == lines["produits"] == lines["sante"] == 0
    assert lines["classement"] > 0 and lines["incitations"] > 0     # réglages du dépôt, sans relevé
    assert manifest["releve"] is None
    assert any("aucun relevé" in m for m in manifest["messages"])
    assert any("journal d'exécution" in m for m in manifest["messages"])


def test_two_runs_give_the_same_files(tmp_path, configs):
    run_export(tmp_path / "data", tmp_path / "a")
    run_export(tmp_path / "data", tmp_path / "b")
    for path in (tmp_path / "a").glob("*.json"):
        assert path.read_bytes() == (tmp_path / "b" / path.name).read_bytes(), path.name


def test_an_error_writes_nothing(tmp_path, configs, monkeypatch):
    out = tmp_path / "out"
    store, runs = fill(tmp_path / "data")

    real_apps = export.apps

    def broken(*a, **k):
        raise ValueError("panne simulée")
    monkeypatch.setattr(export, "apps", broken)
    with pytest.raises(export.ExportError, match="apps"):
        export.build(store, TODAY, runs, None, **SCEN)
    assert not out.exists()
    (tmp_path / "fichier").write_text("x", encoding="utf-8")
    monkeypatch.setattr(export, "apps", real_apps)
    built = export.build(store, TODAY, runs, None, **SCEN)
    with pytest.raises(export.ExportError, match="n'est pas un dossier"):
        export.write(tmp_path / "fichier", built, "x")


def test_stale_datasets_are_removed_only_if_the_last_manifest_lists_them(tmp_path, configs):
    out = tmp_path / "out"
    run_export(tmp_path / "data", out)
    (out / "notes.json").write_text('{"rows": []}', encoding="utf-8")       # fichier de l'utilisateur : intouchable
    manifest = read(out, "manifest")
    manifest["jeux"].append({"id": "ancien", "fichier": "ancien.json"})
    (out / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
    (out / "ancien.json").write_text('{"rows": []}', encoding="utf-8")
    run_export(tmp_path / "data", out)
    assert not (out / "ancien.json").exists() and (out / "notes.json").exists()


def test_private_datasets_are_copied_as_they_are(tmp_path, configs):
    prive = tmp_path / "prive"
    prive.mkdir()
    raw = '{"rows": [{"marque": "Exemple", "telephone": "0000000000"}], "meta": [], "titre": "Marques"}'
    (prive / "marques.json").write_text(raw, encoding="utf-8")
    (prive / "apps.json").write_text('{"rows": []}', encoding="utf-8")          # même nom qu'un jeu public
    (prive / "notes.json").write_text('{"texte": "pas un jeu"}', encoding="utf-8")
    out = tmp_path / "out"
    run_export(tmp_path / "data", out, prive=prive)
    assert (out / "marques.json").read_text(encoding="utf-8") == raw           # tel quel, octet pour octet
    manifest = read(out, "manifest")
    entry = next(e for e in manifest["jeux"] if e["id"] == "marques")
    assert entry["prive"] is True and entry["titre"] == "Marques" and entry["lignes"] == 1
    assert read(out, "apps")["rows"]                                            # le jeu public n'est pas écrasé
    assert any("apps.json" in m for m in manifest["messages"]) and any("notes.json" in m for m in manifest["messages"])
    with pytest.raises(export.ExportError, match="introuvable"):
        run_export(tmp_path / "data", out, prive=tmp_path / "absent")


def test_jour_hides_later_data(tmp_path, configs):
    out = tmp_path / "out"
    built = run_export(tmp_path / "data", out, today=date(2026, 11, 30))
    assert read(out, "manifest")["releve"] == DAY1.isoformat()
    assert {p["produit"] for p in read(out, "produits")["rows"]} == {"trottinette electrique"}
    assert built["releves"]["sante"] == DAY1.isoformat()


def test_saturday_plan_has_the_same_season_status_as_radar_semaine(tmp_path, configs):
    store, _ = fill(tmp_path / "data")
    saturday = date(2026, 12, 26)
    mag = export.magasin(store, saturday, ASSORT)
    weekly = assortiment.weekly_plan(store, saturday, ASSORT)      # ce que « radar semaine » calcule ce jour-là
    assert [(s["id"], s["statut"]) for s in mag["saisons"]] == [(s["id"], s["statut"]) for s in weekly["saisons"]]
    # L'ancien constructeur décalait le samedi au lundi 28 : « trop tard pour commander ». Plus de décalage.
    assert mag["saisons"][0]["statut"] == "commander" and "(2 jours)" in mag["saisons"][0]["action"]
    assert export.magasin(RawStore(tmp_path / "vide"), saturday, ASSORT)["saisons"] == []


def test_history_snapshot_and_changes_from_one_week_to_the_next(workspace, configs, capsys):
    fill(workspace / "data")
    out = workspace / "export"
    assert cli.main(["export", str(out), "--jour", "2026-11-29"]) == 0
    assert (workspace / "instantanes" / "instantane-2026-11-23.json").exists()
    assert "pas encore d'instantané" in capsys.readouterr().out
    assert cli.main(["export", str(out), "--jour", "2026-12-04"]) == 0
    printed = capsys.readouterr().out
    assert "Depuis la semaine du 2026-11-23" in printed
    changes = read(out, "changements")["rows"]
    facts = {(c["jeu"], c["libelle"], c["sens"]) for c in changes}
    assert ("produits", "ugg", "nouveau") in facts and ("demande", "labubu fès", "nouveau") in facts
    assert ("concepts", "theiere", "monte") in facts                         # Fès « à peine » → « installé »
    assert read(out, "instantane")["semaine"] == "2026-11-30"
    assert any(r["rubrique"] == "Changement" for r in read(out, "semaine")["rows"])
    # Un instantané passé explicitement (espace éphémère) remplace la recherche dans <espace>/instantanes.
    assert cli.main(["export", str(out), "--jour", "2026-12-04", "--precedent", str(out / "instantane.json")]) == 0
    assert read(out, "changements")["rows"] == []
    assert cli.main(["export", str(out), "--precedent", str(workspace / "absent.json")]) == 2
    assert "Export annulé" in capsys.readouterr().err


def test_contract_fields_of_health_are_read_with_defaults(monkeypatch):
    rows = [{"source": "apple_charts", "days_observed": 3, "days_good": 3, "day_rate": 1.0, "unit_rate": 1.0,
             "verdict": "pilote en cours", "last_error": "", "cadence": "daily", "dernier_ok": "2026-12-03",
             "jours_sans_releve": 1, "en_retard": False}]
    monkeypatch.setattr(health, "report", lambda entries, today, days=14: rows)
    out = export.sante([{"ts": "2026-12-03T05:00:00Z", "source": "apple_charts", "units_total": 1, "units_ok": 1}], TODAY)
    assert (out[0]["dernier_ok"], out[0]["jours_sans_releve"], out[0]["en_retard"], out[0]["cadence"]) == ("2026-12-03", 1, "non", "daily")
    monkeypatch.setattr(health, "report", lambda entries, today, days=14: [{"source": "apple_charts", "verdict": "à revoir"}])
    old = export.sante([], TODAY)[0]
    assert old["en_retard"] == "" and old["dernier_ok"] == ""
    assert old["cadence"] in ("hourly", "daily", "weekly")                  # repli : réglages de la source, puis collecteur


def test_source_names_are_the_same_on_the_page_and_in_the_weekly_plan(monkeypatch):
    """Le tableau de bord (sante, libelles) et le plan de la semaine (health) nomment les sources pareil."""
    from radar.collectors import REGISTRY

    sources = [c.name for c in REGISTRY]
    monkeypatch.setattr(health, "report", lambda entries, today, days=14: [{"source": s, "verdict": "pilote en cours"} for s in sources])
    for row in export.sante([], TODAY):
        assert row["libelle"] == health.libelle(row["source"]), row["source"]
    named = {r["id"]: r["libelle"] for r in export.libelles() if r["genre"] == "source"}
    assert set(named) == set(sources)
    for source, name in named.items():
        assert name == health.LIBELLES.get(source, export._lisible(source)), source


def test_archetype_label_comes_from_the_config_with_a_fallback():
    from radar import initiatives

    cfg = initiatives.load_archetypes()
    first, second = list(cfg["archetype"])[:2]
    cfg = {**cfg, "archetype": {**cfg["archetype"], first: {**cfg["archetype"][first], "libelle": "Nom lisible"}}}
    cfg["archetype"][second] = {k: v for k, v in cfg["archetype"][second].items() if k != "libelle"}
    rows = {r["archetype"]: r for r in export.classement(["solo"], ["MA-MA"], cfg)}
    assert rows[first]["libelle"] == "Nom lisible"
    assert rows[second]["libelle"] == export._lisible(second)


def test_reasons_and_origins_in_words():
    zones = {"MA": "Maroc", "FR": "France", "CN": "Chine"}
    assert export.humain("rail paypal_reception en MA : partiel", zones) == "paiement paypal reception (Maroc) : partiel"
    assert export.humain("tiktok_shop côté vendeur (MA) : non", zones) == "tiktok shop côté vendeur (Maroc) : non"
    assert export.humain("autre raison", zones) == "autre raison"
    assert export._origine({"best_origin": "CN n°9"}, zones) == "Chine n°9"
    assert export._origine({"source": "Wikipedia", "us_views": 25000}, zones) == "Wikipedia · 25 000 vues"
    assert export._origine({"source": "Tendances"}, zones) == "Tendances"


def test_the_page_only_reads_exported_datasets_and_holds_nothing_private():
    html = PAGE.read_text(encoding="utf-8")
    calcs = set(re.findall(r"dash\.calc\('([\w-]+)'", html))
    used = set(re.findall(r"dash\.data\('([\w-]+)'\)", html))
    for group in re.findall(r"(?:ready\(el, |inputs: )\[([^\]]*)\]", html):
        used |= set(re.findall(r"'([\w-]+)'", group))
    for attr in re.findall(r'data-source="([^"]+)"', html):
        used |= set(attr.split())
    unknown = used - set(export.JEUX) - calcs - PRIVES
    assert not unknown, f"jeux lus par la page et absents de l'export : {unknown}"
    assert "claude.ai/artifact" not in html and "claude.ai/code/artifact" not in html   # adresses privées : jamais dans le dépôt
    assert not re.search(r"\b0[5-7](?:[ .]?\d{2}){4}\b|\+212", html)                    # aucun téléphone
    assert not re.search(r"Relevé du \d", html)                                         # la date vient du jeu « etat »
