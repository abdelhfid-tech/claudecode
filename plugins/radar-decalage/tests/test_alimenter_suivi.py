"""deploy/supabase/alimenter.py : du radar à la base de suivi, sans doublon ni écrasement."""

from __future__ import annotations

import importlib.util
import json
import re
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parents[3] / "deploy" / "supabase" / "alimenter.py"


@pytest.fixture(scope="module")
def alim():
    spec = importlib.util.spec_from_file_location("alimenter", SCRIPT)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _jeu(dossier: Path, nom: str, rows: list[dict]) -> None:
    dossier.mkdir(parents=True, exist_ok=True)
    (dossier / f"{nom}.json").write_text(json.dumps({"rows": rows, "meta": []}, ensure_ascii=False), encoding="utf-8")


def _export(tmp_path: Path) -> tuple[Path, Path]:
    export, prive = tmp_path / "export", tmp_path / "prive"
    _jeu(export, "achats", [
        {"statut": "retenu", "rang": 1, "produit": "theiere", "famille_label": "Cuisine et art de la table",
         "verdict": "Demandé à Fès", "pourquoi_canal": "famille de rayon", "qte_jumia": 2, "qte_magasin": 8,
         "cout_dh": 75.0, "prix_dh": 150.0, "cout_source": "hypothèse de la famille", "marge_pct": 50,
         "marge_jumia_pct": 31, "zone": "Fès", "zones": "Fès · Casablanca", "a_verifier": ""},
        {"statut": "retenu", "rang": 2, "produit": "chaussettes", "famille_label": "Nuit", "verdict": "Cherché",
         "pourquoi_canal": "en ligne", "qte_jumia": 10, "qte_magasin": 0, "cout_dh": 20.0, "prix_dh": 45.0,
         "zone": "Casablanca", "a_verifier": "étiquette"},
        {"statut": "écarté", "rang": 0, "produit": "plateau", "famille_label": "Cuisine", "verdict": "Demandé",
         "raison_ecart": "déjà 3 produits de cette famille"},
    ])
    _jeu(export, "pros", [{"secteur": "hotel", "niveau": "installé", "coffret": "Kit Accueil",
                           "exemples": "a ; b ; c ; d ; e"}])
    _jeu(prive, "fournisseurs", [
        {"nom": "Grossiste B", "zone": "Fès", "type": "grossiste", "produits": "vaisselle; theiere",
         "fiabilite": "faible", "conditions": "Sur devis"},
        {"nom": "Grossiste A", "zone": "Casablanca", "type": "fabricant de chaussettes", "produits": "chaussettes",
         "fiabilite": "forte", "conditions": "Minimum 500 DH."},
    ])
    _jeu(prive, "marques", [
        {"priorite": "C", "marque": "Marque C", "ville": "Rabat", "format": "Dépôt-vente"},
        {"priorite": "A", "marque": "Marque A", "ville": "Casablanca", "format": "Revente", "site": "https://a.example"},
    ])
    return export, prive


def test_pistes_et_appels_dans_l_ordre(alim, tmp_path):
    export, prive = _export(tmp_path)
    sortie = tmp_path / "sql"
    assert alim.main([str(export), "--prive", str(prive), "--sortie", str(sortie)]) == 0
    assert sorted(p.name for p in sortie.iterdir()) == ["appels.sql", "pistes.sql"]

    p = alim.pistes(alim.lire_jeu(export, "achats"), alim.lire_jeu(prive, "fournisseurs"))
    assert [(x["produit"], x["statut"]) for x in p] == [("theiere", "a_etudier"), ("chaussettes", "a_etudier"), ("plateau", "abandonne")]
    theiere, chaussettes = p[0], p[1]
    assert theiere["canal"] == "les_deux" and chaussettes["canal"] == "jumia"
    assert "prix_achat" not in theiere and theiere["prix_vente"] == 150.0  # le coût du radar est une hypothèse
    assert "Coût supposé 75 DH" in theiere["notes"] and "Fournisseurs repérés : Grossiste B." in theiere["notes"]
    assert "À vérifier : étiquette." in chaussettes["notes"]
    assert "déjà 3 produits" in p[2]["notes"]

    a = alim.appels(alim.lire_jeu(prive, "fournisseurs"), alim.lire_jeu(prive, "marques"), alim.lire_jeu(export, "pros"))
    assert [x["qui"] for x in a] == ["Grossiste A · Casablanca", "Grossiste B · Fès", "Marque A · Casablanca",
                                     "Hôtels de Fès (en choisir 2 ou 3)", "Marque C · Rabat"]
    assert a[3]["notes"].endswith("Recherches liées : a ; b ; c ; d.")
    assert all(len(x["qui"]) <= 200 and len(x.get("objet") or "") <= 200 and len(x["notes"]) <= 2000 for x in a)


def test_ce_qui_est_deja_dans_la_base_n_est_pas_repris(alim, tmp_path, capsys):
    export, prive = _export(tmp_path)
    base = tmp_path / "base.json"
    # Réponse du connecteur : [{"t": suivi.tout()}] ; la piste a pris un accent et une majuscule dans la page.
    base.write_text(json.dumps([{"t": {"pistes": [{"produit": "Théière", "statut": "commande"}],
                                       "appels": [{"qui": "grossiste a · casablanca"}]}}]), encoding="utf-8")
    sortie = tmp_path / "sql"
    assert alim.main([str(export), "--prive", str(prive), "--base", str(base), "--sortie", str(sortie)]) == 0
    assert "2 piste(s) et 4 appel(s)" in capsys.readouterr().out
    texte = (sortie / "pistes.sql").read_text(encoding="utf-8")
    assert "theiere" not in texte and "chaussettes" in texte

    tout = {"pistes": [{"produit": x} for x in ("theiere", "chaussettes", "plateau")],
            "appels": [{"qui": q} for q in ("Grossiste A · Casablanca", "Grossiste B · Fès", "Marque A · Casablanca",
                                            "Hôtels de Fès (en choisir 2 ou 3)", "Marque C · Rabat")]}
    base.write_text(json.dumps(tout), encoding="utf-8")
    assert alim.main([str(export), "--prive", str(prive), "--base", str(base), "--sortie", str(sortie)]) == 0
    assert "Rien de nouveau" in capsys.readouterr().out
    assert not list(sortie.glob("*.sql"))  # les fichiers d'un passage précédent sont retirés


def test_sql_sur_et_decoupe(alim):
    lignes = [{"qui": f"Pro {i}", "notes": "x" * 400 + " $c$ ' ; drop table suivi.appels; --"} for i in range(30)]
    lots = alim.paquets(lignes, taille=4000)
    assert len(lots) > 1 and sum(map(len, lots)) == 30
    for lot in lots:
        q = alim.sql("appels", lot)
        tag = re.search(r"\(\$c[0-9a-f]{8}\$", q).group(0)[1:]
        corps = q.split(tag)
        assert len(corps) == 3  # le contenu ne referme jamais la chaîne
        assert json.loads(corps[1]) == lot
        assert "where not exists (select 1 from suivi.appels e where lower(e.qui)" in q


def test_erreurs(alim, tmp_path, capsys):
    assert alim.main([str(tmp_path / "absent")]) == 2
    export, prive = _export(tmp_path)
    mauvaise = tmp_path / "mauvaise.json"
    mauvaise.write_text('{"autre": 1}', encoding="utf-8")
    assert alim.main([str(export), "--base", str(mauvaise), "--sortie", str(tmp_path / "s")]) == 2
    assert "Base illisible" in capsys.readouterr().err
