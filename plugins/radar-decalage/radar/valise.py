"""Valise : marchandises à prendre avec soi dans l'avion et à déclarer à l'arrivée, dans les deux sens.

  radar valise                    les deux sens : produits, gratuité, prix à l'arrivée, rentabilité, verdict
  radar valise --sens france_maroc
  radar valise --json

Les deux sens (réglages et sources : config/valise.toml) :
  - France → Maroc : acheté à Paris ou à Aubervilliers, déclaré à l'arrivée au Maroc, vendu au magasin de Fès
    ou sur Jumia ;
  - Maroc → France : acheté à Fès ou au Maroc, déclaré à l'arrivée en France, vendu en France.
Une marchandise à revendre n'a droit à aucune franchise de voyageur : elle se déclare à l'arrivée (couloir
rouge). Ce module dit, pour chaque produit, ce qui est gratuit (rien, ou ce qu'une règle exonère vraiment),
ce que coûte l'arrivée, et ce qui reste.

Calcul d'une pièce, dans la monnaie du pays d'arrivée :
  prix payé = prix d'achat × (1 + TVA du pays d'achat, si elle reste payée faute d'export déclaré) ;
  valeur en douane V = prix payé + part du bagage (prix du bagage ÷ kilos × poids de la pièce) ;
  droit = V × taux du produit ; taxe parafiscale = V × taux du sens (Maroc seulement) ;
  TVA à l'import = taux × (V + droit + taxe), comptée comme un coût si elle n'est pas récupérable ;
  frais fixes du voyage (déclaration, transitaire, certificat) répartis sur les pièces du sens ;
  marge = prix de vente − commission du canal (pourcentage + frais fixes par vente) − coût rendu.
Verdict : « à éviter » si une règle bloque le produit ou si la marge est sous le seuil de test ; « à tester »
entre les deux seuils ; « à prendre » au-dessus. Les prix sont des hypothèses sourcées quand c'est possible :
à remplacer par les vôtres. Le signal du radar (tendance installée à Paris, produit cherché à Fès) est
affiché quand le relevé le mesure ; il ne change pas le calcul.
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from typing import Any

from . import settings


def load_config() -> dict[str, Any]:
    return settings.load("valise")


def _n(x: float) -> str:
    """Nombre à la française : 2,5 et non 2.5."""
    return f"{x:g}".replace(".", ",")


def _fmt(x: float, devise: str) -> str:
    return f"{round(x):,}".replace(",", " ") + (" DH" if devise == "DH" else " €")


def _change(sens: dict[str, Any], reg: dict[str, Any]) -> float:
    """Multiplie un prix d'achat (monnaie de départ) pour l'avoir dans la monnaie d'arrivée."""
    taux = float(reg.get("dh_par_euro", 10.8))
    if sens.get("devise_achat") == sens.get("devise_vente"):
        return 1.0
    return taux if sens.get("devise_achat") == "EUR" else 1 / taux


# ------------------------------------------------------------------ signal du radar

def signal(p: dict[str, Any], villes: list[dict[str, Any]], concepts: list[dict[str, Any]]) -> str:
    """Ce que le relevé dit du produit : statut de la tendance par ville, ou verdict du produit du magasin."""
    sujet = p.get("tendance")
    if sujet:
        par_ville = {r["ville_id"]: r["statut"] for r in villes if r.get("sujet") == sujet}
        if par_ville:
            villes_vues = [("paris", "Paris"), ("casablanca", "Casablanca"), ("fes", "Fès")]
            return f"« {sujet} » : " + ", ".join(f"{nom} {par_ville[v]}" for v, nom in villes_vues if v in par_ville)
    concept = p.get("concept")
    if concept:
        for r in concepts:
            if r.get("produit") == concept:
                v = str(r.get("verdict", "")) or "mesuré"
                return f"« {concept} » : {v[:1].lower() + v[1:]} (Fès {r.get('fes', '—')})"
    return "pas mesuré par le radar"


# ------------------------------------------------------------------ calcul

def piece(p: dict[str, Any], sens: dict[str, Any], reg: dict[str, Any]) -> dict[str, Any]:
    """Coût rendu, marge et taxes d'une pièce, dans la monnaie d'arrivée (frais fixes non compris)."""
    k = _change(sens, reg)
    achat = float(p["achat"]) * (1 + float(p.get("tva_depart", sens.get("tva_depart", 0)))) * k
    bagage = float(sens.get("prix_bagage", 0)) * k / max(float(sens.get("kg_bagage", 23)), 1) * float(p.get("poids_kg", 0.2))
    v = achat + bagage
    droit = v * float(p.get("droit", 0))
    taxe = v * float(sens.get("taxe_parafiscale", 0))
    tva = float(p.get("tva", sens.get("tva_import", 0.2))) * (v + droit + taxe)
    tva_cout = 0.0 if sens.get("tva_recuperable") else tva
    cout = v + droit + taxe + tva_cout
    vente = float(p["vente"])
    commission = vente * float(p.get("commission", sens.get("commission", 0))) + float(p.get("frais_vente", sens.get("frais_vente", 0)))
    return {"achat": achat, "bagage": bagage, "valeur_douane": v, "droit_montant": droit, "taxe": taxe, "tva_montant": tva,
            "cout_rendu": cout, "vente": vente, "commission_montant": commission, "marge": vente - commission - cout}


def verdict(p: dict[str, Any], marge_pct: float, reg: dict[str, Any]) -> tuple[str, str]:
    if p.get("bloque"):
        return "à éviter", p["bloque"]
    if marge_pct < float(reg.get("seuil_tester", 20)):
        return "à éviter", f"marge de {round(marge_pct)} % après l'arrivée : trop faible pour le risque"
    if marge_pct < float(reg.get("seuil_prendre", 40)):
        return "à tester", f"marge de {round(marge_pct)} % : un petit lot d'abord"
    return "à prendre", f"marge de {round(marge_pct)} % après droit, TVA et bagage"


def _quantites(calc: list[tuple[dict[str, Any], dict[str, Any]]], sens: dict[str, Any],
               reg: dict[str, Any]) -> tuple[dict[str, int], float, int]:
    """Pièces par produit : budget et kilos du bagage partagés à parts égales entre les produits retenus.

    Un produit est retenu s'il n'est pas bloqué et si sa marge, frais fixes du voyage compris, atteint le
    seuil de test ; retirer un produit répartit les frais fixes sur moins de pièces, d'où la boucle.
    """
    budget = float(sens.get("budget", 0)) * _change(sens, reg)        # budget saisi dans la monnaie d'achat
    kg = float(sens.get("kg_bagage", 23)) * float(sens.get("part_bagage", 1.0))
    fixes = float(sens.get("frais_fixes", 0))
    seuil = float(reg.get("seuil_tester", 20))
    ouverts = [(p, c) for p, c in calc if not p.get("bloque") and c["vente"] and c["marge"] > 0]
    while True:
        n = max(len(ouverts), 1)
        qte = {}
        for p, c in ouverts:
            par_budget = math.floor(budget / n / c["achat"]) if c["achat"] else 0
            par_poids = math.floor(kg / n / float(p.get("poids_kg", 0.2)))
            qte[p["produit"]] = max(0, min(par_budget, par_poids, int(p.get("qte_max", 10 ** 6))))
        pieces = sum(qte.values()) or 1
        trop_faibles = [(p, c) for p, c in ouverts
                        if 100 * (c["marge"] - (fixes / pieces if qte[p["produit"]] else 0)) / c["vente"] < seuil]
        if not trop_faibles:
            return qte, fixes, pieces
        ouverts = [x for x in ouverts if x not in trop_faibles]


def plan(conf: dict[str, Any], villes: list[dict[str, Any]] | None = None, concepts: list[dict[str, Any]] | None = None,
         sens_id: str | None = None) -> list[dict[str, Any]]:
    """Lignes de la valise, sens par sens : calcul d'une pièce, quantité dans le bagage et le budget, verdict."""
    reg = conf.get("reglages", {})
    out = []
    for sid, sens in conf.get("sens", {}).items():
        if sens_id and sid != sens_id:
            continue
        produits = [p for p in conf.get("produit", []) if p.get("sens") == sid]
        calc = [(p, piece(p, sens, reg)) for p in produits]
        qte, fixes, pieces = _quantites(calc, sens, reg)
        for p, c in calc:
            q = qte.get(p["produit"], 0)
            fixe_piece = fixes / pieces if q else 0.0
            cout = c["cout_rendu"] + fixe_piece
            marge = c["vente"] - c["commission_montant"] - cout
            marge_pct = 100 * marge / c["vente"] if c["vente"] else 0.0
            v, pourquoi = verdict(p, marge_pct, reg)
            dv = sens.get("devise_vente", "DH")
            out.append({
                "sens": sid, "sens_label": sens.get("label", sid), "produit": p["produit"], "categorie": p.get("categorie", ""),
                "code_sh": p.get("code_sh", ""), "poids_kg": p.get("poids_kg", 0.2), "devise": dv,
                "achat": round(c["achat"], 2), "achat_origine": p["achat"], "devise_achat": sens.get("devise_achat", "EUR"),
                "vente": round(c["vente"], 2), "droit_pct": round(100 * float(p.get("droit", 0)), 1),
                "droit_sans_preuve_pct": round(100 * float(p["droit_sans_preuve"]), 1) if "droit_sans_preuve" in p else None,
                "tva_depart_pct": round(100 * float(p.get("tva_depart", sens.get("tva_depart", 0))), 1),
                "tva_pct": round(100 * float(p.get("tva", sens.get("tva_import", 0.2))), 1),
                "droit_montant": round(c["droit_montant"], 2), "tva_montant": round(c["tva_montant"], 2),
                "taxe_montant": round(c["taxe"], 2), "bagage_piece": round(c["bagage"], 2), "frais_fixes_piece": round(fixe_piece, 2),
                "commission_montant": round(c["commission_montant"], 2), "cout_rendu": round(cout, 2),
                "marge": round(marge, 2), "marge_pct": round(marge_pct), "qte": q, "poids_total_kg": round(q * float(p.get("poids_kg", 0.2)), 2),
                "achat_total": round(q * float(p["achat"]), 2), "taxes_total": round(q * (c["droit_montant"] + c["taxe"] + c["tva_montant"]), 2),
                "canal": p.get("canal", sens.get("canal", "")), "gratuite": p.get("gratuite", sens.get("gratuite_piece", sens.get("gratuite", ""))),
                "controle": p.get("controle", ""), "documents": p.get("documents", sens.get("documents", "")),
                "verdict": v, "pourquoi": pourquoi, "signal": signal(p, villes or [], concepts or []),
                "sources": p.get("sources", ""), "note": p.get("note", ""),
            })
    ordre = {"à prendre": 0, "à tester": 1, "à éviter": 2}
    return sorted(out, key=lambda r: (r["sens"], ordre[r["verdict"]], -r["marge_pct"]))


def demarches(conf: dict[str, Any]) -> list[dict[str, Any]]:
    """Étapes de chaque sens (départ, arrivée), pour le jeu « valise » : une ligne par étape."""
    out = []
    for sid, sens in conf.get("sens", {}).items():
        for i, e in enumerate(sens.get("etapes", []), 1):
            out.append({"sens": sid, "sens_label": sens.get("label", sid), "ordre": i, "etape": e})
    return out


def rows(conf: dict[str, Any], villes: list[dict[str, Any]], concepts: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Jeu « valise » du tableau de bord : les produits (genre « produit »), puis les étapes (genre « étape »)."""
    reg = conf.get("reglages", {})
    produits = [{"genre": "produit", **r} for r in plan(conf, villes, concepts)]
    etapes = [{"genre": "étape", **e} for e in demarches(conf)]
    sens = [{"genre": "sens", "sens": sid, "sens_label": s.get("label", sid), "devise": s.get("devise_vente", "DH"),
             "gratuite": s.get("gratuite", ""), "budget": s.get("budget", 0), "devise_achat": s.get("devise_achat", "EUR"),
             "kg_bagage": s.get("kg_bagage", 23), "prix_bagage": s.get("prix_bagage", 0), "frais_fixes": s.get("frais_fixes", 0),
             "tva_recuperable": "oui" if s.get("tva_recuperable") else "non", "seuil_prendre": reg.get("seuil_prendre", 40),
             "sources": s.get("sources", ""), "canal": s.get("canal", ""),
             "seuil_tester": reg.get("seuil_tester", 20)} for sid, s in conf.get("sens", {}).items()]
    return sens + produits + etapes


# ------------------------------------------------------------------ texte et commande

def render(conf: dict[str, Any], lignes: list[dict[str, Any]]) -> str:
    out = []
    for sid, sens in conf.get("sens", {}).items():
        mine = [r for r in lignes if r["sens"] == sid]
        if not mine:
            continue
        dv = sens.get("devise_vente", "DH")
        out += [f"{sens.get('label', sid)} : budget {_fmt(float(sens.get('budget', 0)), sens.get('devise_achat', 'EUR'))}, "
                f"bagage de {sens.get('kg_bagage', 23)} kg à {_fmt(float(sens.get('prix_bagage', 0)), sens.get('devise_achat', 'EUR'))}",
                f"  gratuité : {sens.get('gratuite', '')}"]
        for r in mine:
            out.append(f"  [{r['verdict']}] {r['produit']} : {r['qte']} pièces ({_n(r['poids_total_kg'])} kg) · achat {_fmt(r['achat'], dv)}, "
                       f"rendu {_fmt(r['cout_rendu'], dv)} (droit {_n(r['droit_pct'])} %, TVA {_n(r['tva_pct'])} %), vente {_fmt(r['vente'], dv)}, "
                       f"marge {r['marge_pct']} %")
            out.append(f"      {r['pourquoi']}" + (f" · contrôle : {r['controle']}" if r["controle"] else "") + f" · radar : {r['signal']}")
        for i, e in enumerate(sens.get("etapes", []), 1):
            out.append(f"  {i}. {e}")
        out.append("")
    return "\n".join(out).rstrip() or "Aucun produit dans config/valise.toml."


def pour_le_tableau(jeux: dict[str, list[dict[str, Any]]]) -> list[dict[str, Any]]:
    return rows(load_config(), jeux.get("villes", []), jeux.get("concepts", []))


def cmd_valise(args: argparse.Namespace) -> int:
    from datetime import date

    from . import paths, villes as villes_mod
    from .export import magasin
    from .storage import RawStore

    conf = load_config()
    if args.sens and args.sens not in conf.get("sens", {}):
        print(f"sens inconnu : {args.sens} (choix : {', '.join(conf.get('sens', {}))})", file=sys.stderr)
        return 2
    store = RawStore(paths.data_dir())
    lignes = plan(conf, villes_mod.table(store), magasin(store, date.today())["concepts"], args.sens)
    print(json.dumps(lignes, ensure_ascii=False, indent=2) if args.json else render(conf, lignes))
    return 0


def register(sub: Any) -> None:
    p = sub.add_parser("valise", help="marchandises à prendre dans l'avion et à déclarer à l'arrivée, dans les deux sens")
    p.add_argument("--sens", help="france_maroc ou maroc_france (sinon les deux)")
    p.add_argument("--json", action="store_true", help="les lignes en JSON")
    p.set_defaults(func=cmd_valise)
