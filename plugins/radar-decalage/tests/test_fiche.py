"""Fiche produit à la demande : relevé existant d'abord, demande en direct bornée, précisions vides, plafonds."""

import json
import re
from datetime import date, datetime, timedelta, timezone
from urllib.parse import unquote

import pytest
from conftest import FakeClient

from radar import assortiment, cli, commande, fiche
from radar.net import HttpClient
from radar.storage import RawStore, make_record, run_lock

NOW = datetime(2026, 12, 4, 9, 0, tzinfo=timezone.utc)
MONDAY = date(2026, 11, 30)
CFG = {
    "city": "fes", "leader": "casablanca",
    "national": {"fr": "maroc", "ar": "المغرب", "match": "\\bmaroc\\b|المغرب"},
    "city_ar": {"fes": "فاس", "casablanca": "الدار البيضاء"},
    "city_ar_match": {"fes": "(?<!\\w)[وبل]?فاس(?!\\w)", "casablanca": "(?<!\\w)[وبل]?(?:الدار البيضاء|كازا)(?!\\w)"},
    "intents": {"prix": "\\bprix\\b"},
    "risques": [{"label": "alimentaire : fournisseur autorisé", "pattern": "\\bmatcha\\b"}],
    "saison": [{"id": "ramadan", "label": "Ramadan", "debut": "2027-02-08", "fin": "2027-03-09",
                "prepa_semaines": 10, "commande_semaines": 6}],
    "famille": [
        {"id": "cuisine", "label": "Cuisine", "marge": 0.5, "ticket": 150, "sourcing": "fes", "role": "magasin",
         "concepts": [{"fr": "theiere", "ar": "براد", "saisons": ["ramadan"]}, {"fr": "matcha", "ar": "ماتشا"}]},
        {"id": "nuit", "label": "Nuit", "role": "en_ligne", "concepts": [{"fr": "plaid"}]},
    ],
    "ecosysteme": [{"role": "Clients professionnels", "termes": ["riad"]}],
}


def monday_releve(store, data, day=MONDAY):
    recs = [make_record("autocomplete_assortiment", "MA", "suggest_assortment", q["query"], data[q["query"]], q)
            for q in assortiment.plan(CFG) if q["query"] in data]
    store.append("autocomplete_assortiment", recs, day)


def google(answers, fail=(), refuse=False):
    """Faux point d'accès d'autocomplétion : réponses par requête, une erreur 500, ou un refus 403
    (le vrai client coupe alors le site pour toute l'exécution, et note le refus à part)."""
    client = FakeClient({})
    client.refused = {}

    def route(url, data):
        q = unquote(url.split("&q=")[1])
        if refuse:
            client.blocked["suggestqueries.google.com"] = client.refused["suggestqueries.google.com"] = "refus 403"
            return 403, ""
        if q in fail:
            return 500, ""
        return 200, json.dumps([q, answers.get(q, [])])
    client.routes = {"suggestqueries.google.com": route}
    return client


def asked(client):
    return [unquote(u.split("&q=")[1]) for u in client.calls]


def test_precision_vide():
    assert fiche.precision_vide("matcha fes maroc", "matcha fès")
    assert fiche.precision_vide("fes matcha", "matcha fès")              # mots inversés
    assert fiche.precision_vide("theieres fes", "theiere fès")           # pluriel
    assert fiche.precision_vide("matcha casa", "matcha casablanca")      # la même ville, écrite autrement
    assert fiche.precision_vide("ماتشا بفاس", "ماتشا فاس")
    assert fiche.precision_vide("صينية في المغرب", "صينية المغرب")
    assert not fiche.precision_vide("matcha fès", "matcha fès")          # la recherche nue n'est pas une précision
    assert not fiche.precision_vide("matcha fes prix", "matcha fès")
    assert not fiche.precision_vide("crocs maroc casablanca", "crocs maroc")   # une autre ville précise
    assert not fiche.precision_vide("verre a the casablanca", "verres a the casablanca")   # autre recherche


def test_nettoyer_garde_le_niveau_1_sans_inventer_de_lieu():
    fes = re.compile(r"\bfes\b")
    assert fiche.nettoyer(["matcha fes maroc", "fes matcha"], "matcha fès", fes) == ["matcha fès"]
    assert fiche.nettoyer(["cadre de photo"], "cadre photo fès", fes) == ["cadre de photo"]


def test_cle_et_trouver():
    assert fiche.cle("Théières") == fiche.cle("theiere")
    assert fiche.cle("verres-a-the") == fiche.cle("verres à thé")
    assert fiche.trouver("Théière", CFG)[1]["fr"] == "theiere"
    assert fiche.trouver("براد", CFG)[1]["fr"] == "theiere"
    assert fiche.trouver("pistache", CFG) is None


def test_produit_connu_lu_dans_le_releve_sans_reseau(workspace):
    store = RawStore(workspace / "data")
    monday_releve(store, {
        "theiere fès": ["theiere fès", "theiere fès prix", "theiere fes medina", "theiere fes artisanale"],
        "theiere casablanca": ["theiere casablanca"], "theiere maroc": ["theiere maroc prix"],
        "براد فاس": [], "براد المغرب": ["براد المغرب"],
    })
    client = google({})
    f = fiche.construire(store, "Théières", now=NOW, client=client, cfg=CFG)
    assert client.calls == []
    assert f["connu"] and f["produit"] == "theiere" and f["famille_label"] == "Cuisine"
    assert f["niveau_fes"] == 3 and f["verdict"] == "Demandé à Fès" and f["notes_a_confirmer"] is False
    assert f["sources"] == ["relevé assortiment du 2026-11-30"]
    assert {"alignement", "rentabilite", "faisabilite"} <= set(f) and f["intentions"] == ["prix"]
    text = fiche.render(f)
    assert "Fès : installé" in text and "Notes sur 100" in text


def test_une_precision_vide_ne_fait_pas_une_demande_a_fes(workspace):
    store = RawStore(workspace / "data")
    monday_releve(store, {
        "matcha fès": ["matcha fes maroc"],
        "matcha casablanca": ["matcha casablanca cafe", "matcha casablanca prix", "matcha maarif casablanca"],
        "matcha maroc": ["matcha prix maroc"], "ماتشا فاس": [], "ماتشا المغرب": [],
    })
    plain = {r["concept"]: r for r in assortiment.table(store, cfg=CFG)}
    assert plain["matcha"]["niveau_fes"] == 1            # le relevé lui-même ne compte plus la précision vide
    f = fiche.construire(store, "matcha", now=NOW, client=google({}), cfg=CFG)
    assert f["niveau_fes"] == 1 and f["fes"] == "à peine"
    assert f["verdict"] == "En avance à Casablanca"
    assert f["risques"] == ["alimentaire : fournisseur autorisé"]


def test_produit_inconnu_interroge_une_fois_et_garde_a_part(workspace):
    store = RawStore(workspace / "data")
    answers = {"pistache fès": ["pistache fès prix", "pistache fes grillée", "pistache fes vrac"],
               "pistache casablanca": ["pistache casablanca"], "pistache maroc": ["pistache maroc prix"],
               "فستق فاس": [], "فستق المغرب": ["فستق المغرب ثمن"]}
    client = google(answers)
    f = fiche.construire(store, "pistache", ar="فستق", now=NOW, client=client, cfg=CFG)
    assert len(client.calls) <= fiche.MAX_REQUETES
    assert sorted(asked(client)) == sorted(answers)
    assert store.days(fiche.SOURCE) == [NOW.date()]
    assert store.days("autocomplete_assortiment") == []      # le relevé du lundi n'est jamais masqué
    assert f["niveau_fes"] == 3 and f["verdict"] == "Demandé à Fès" and f["requetes_faites"] == 5
    assert f["notes_a_confirmer"] is True and "Notes à confirmer" in fiche.render(f)
    again = google(answers)
    g = fiche.construire(store, "Pistache", ar="فستق", now=NOW, client=again, cfg=CFG)
    assert again.calls == [] and g["niveau_fes"] == 3 and g["sources"] == ["fiche en direct du 2026-12-04"]


def test_famille_donne_les_hypotheses_de_la_famille(workspace):
    store = RawStore(workspace / "data")
    f = fiche.construire(store, "pistache", famille="cuisine", now=NOW, client=google({"pistache fès": ["pistache fès"]}),
                         cfg=CFG)
    assert f["famille_label"] == "Cuisine" and f["notes_a_confirmer"] is False
    assert "marge visée 50" in f["pourquoi_rentabilite"]
    with pytest.raises(fiche.FicheErreur, match="Famille inconnue"):
        fiche.construire(store, "pistache", famille="jardin", now=NOW, client=google({}), cfg=CFG)
    with pytest.raises(fiche.FicheErreur, match="Indiquez un produit"):
        fiche.construire(store, "  ", now=NOW, client=google({}), cfg=CFG)


def test_hors_ligne_n_interroge_rien(workspace):
    store = RawStore(workspace / "data")
    client = google({})
    f = fiche.construire(store, "pistache", hors_ligne=True, now=NOW, client=client, cfg=CFG)
    assert client.calls == [] and f["message"].startswith("Pas encore relevé")
    g = fiche.construire(store, "matcha", hors_ligne=True, now=NOW, client=client, cfg=CFG)
    assert client.calls == [] and g["connu"] and "sans --hors-ligne" in fiche.render(g)


def test_requete_en_echec_non_mesuree_puis_seule_relancee(workspace):
    store = RawStore(workspace / "data")
    answers = {"pistache casablanca": ["pistache casablanca prix"], "pistache maroc": ["pistache maroc"]}
    f = fiche.construire(store, "pistache", now=NOW, client=google(answers, fail={"pistache fès"}), cfg=CFG)
    assert f["fes"] == "non mesuré" and f["niveau_fes"] is None and f["erreurs"]
    assert any("Fès non mesuré" in a for a in f["avertissements"])
    retry = google({"pistache fès": ["pistache fès prix"]})
    g = fiche.construire(store, "pistache", now=NOW, client=retry, cfg=CFG)
    assert asked(retry) == ["pistache fès"] and g["niveau_fes"] == 2


def test_plafond_journalier_et_collecte_en_cours(workspace):
    store = RawStore(workspace / "data")
    client = google({})
    with run_lock(store.root):
        f = fiche.construire(store, "pistache", now=NOW, client=client, cfg=CFG)
    assert client.calls == [] and any("collecte est en cours" in a for a in f["avertissements"])
    for i in range(fiche.MAX_FICHES_PAR_JOUR):        # même les fiches dont tout a échoué comptent
        fiche.construire(store, f"produit {i}", now=NOW, client=google({}, fail={f"produit {i} fès"}), cfg=CFG)
    f = fiche.construire(store, "pistache", now=NOW, client=client, cfg=CFG)
    assert client.calls == [] and any("Plafond" in a for a in f["avertissements"])
    tomorrow = fiche.construire(store, "pistache", now=NOW + timedelta(days=1), client=client, cfg=CFG)
    assert len(client.calls) == 3 and tomorrow["niveau_fes"] == 0


def test_un_refus_du_site_arrete_les_fiches_jusqu_au_relevé_de_lundi(workspace):
    store = RawStore(workspace / "data")
    refused = google({}, refuse=True)
    f = fiche.construire(store, "pistache", now=NOW, client=refused, cfg=CFG)
    assert any("refusé" in a for a in f["avertissements"]) and f["message"].startswith("Pas encore relevé")
    later = google({})
    g = fiche.construire(store, "noix", now=NOW + timedelta(days=1), client=later, cfg=CFG)
    assert later.calls == [] and any("avant le relevé de lundi" in a for a in g["avertissements"])


def test_produit_en_arabe_seulement(workspace):
    store = RawStore(workspace / "data")
    client = google({"فستق فاس": ["فستق فاس ثمن"]})
    f = fiche.construire(store, "فستق", now=NOW, client=client, cfg=CFG)
    assert asked(client) == ["فستق فاس", "فستق الدار البيضاء", "فستق المغرب"]
    assert f["terme"] == "" and f["terme_ar"] == "فستق" and f["niveau_fes"] == 2


def test_prix_conseille_si_le_cout_est_connu(workspace):
    store = RawStore(workspace / "data")
    couts = commande.valider({"produit": {"theiere": {"cout_dh": 60, "prix_concurrent_dh": 140}}})
    f = fiche.construire(store, "theiere", hors_ligne=True, now=NOW, client=google({}), cfg=CFG, couts=couts)
    assert f["prix"]["prix_conseille_dh"] == 120
    assert "Prix conseillé : 120 DH" in fiche.render(f)


def test_produits_de_la_liste_pas_encore_releves(workspace):
    store = RawStore(workspace / "data")
    assert fiche.non_releves(store, CFG)["releve"] is None
    monday_releve(store, {"theiere fès": ["theiere fès"], "plaid fès": []})
    m = fiche.non_releves(store, CFG)
    assert m["releve"] == "2026-11-30" and [c["terme"] for c in m["concepts"]] == ["matcha"]
    assert "radar fiche matcha" in fiche.render_manquants(m)


def test_client_du_radar_avec_delais_et_robots(workspace):
    client = fiche._client(RawStore(workspace / "data"))
    assert isinstance(client, HttpClient) and client.respect_robots
    assert client.policy("suggestqueries.google.com")["min_interval"] >= 1.0
    assert client.robots_cache_path == workspace / "data" / "robots_cache.json"


def test_cli_fiche(workspace, monkeypatch, capsys):
    monkeypatch.setattr(fiche, "maintenant", lambda: NOW)
    assert cli.main(["fiche"]) == 2
    assert "Indiquez un produit" in capsys.readouterr().err
    assert cli.main(["fiche", "pistache", "--famille", "jardin"]) == 2
    assert "Famille inconnue" in capsys.readouterr().err
    assert cli.main(["fiche", "--manquants"]) == 0
    assert "Aucun relevé assortiment" in capsys.readouterr().out
    fake = google({"pistache fès": ["pistache fès prix"]})
    monkeypatch.setattr(fiche, "HttpClient", lambda **kw: fake)
    assert cli.main(["fiche", "pistache", "--famille", "cuisine"]) == 0
    out = capsys.readouterr().out
    assert "Fès : en train d'arriver" in out and "Verdict" in out and len(fake.calls) <= fiche.MAX_REQUETES
    assert cli.main(["fiche", "pistache", "--json", "--hors-ligne"]) == 0
    assert json.loads(capsys.readouterr().out)["niveau_fes"] == 2


# ---- revue de la chaîne du magasin (R1)

def test_la_fiche_reprend_le_releve_d_avant_comme_l_assortiment(workspace):
    store = RawStore(workspace / "data")
    plaid = {"plaid fès": ["plaid fès", "plaid fes prix"], "plaid casablanca": ["plaid casablanca"],
             "plaid maroc": ["plaid maroc prix", "plaid maroc polaire"]}
    monday_releve(store, {**plaid, "theiere fès": ["theiere fès"]}, day=MONDAY - timedelta(days=7))
    monday_releve(store, {"theiere fès": ["theiere fès"]})                   # relevé coupé avant le plaid
    client = google({})
    f = fiche.construire(store, "plaid", now=NOW, client=client, cfg=CFG)
    assert client.calls == [] and f["sources"] == ["relevé assortiment du 2026-11-23"]
    assert f["niveau_fes"] == 2 and not any("pas encore" in a for a in f["avertissements"])
    m = fiche.non_releves(store, CFG)
    assert [c["terme"] for c in m["concepts"]] == ["matcha"]                # le plaid a sa réponse du 23
    # Le relevé le plus récent l'emporte, requête par requête.
    monday_releve(store, {"plaid fès": []})
    f = fiche.construire(store, "plaid", now=NOW, client=google({}), cfg=CFG, hors_ligne=True)
    assert f["niveau_fes"] == 0 and "relevé assortiment du 2026-11-30" in f["sources"]
