"""Achats : la première commande des produits gagnants, pour Jumia et pour le magasin de Fès.

  radar achats                    les produits gagnants, les pièces pour Jumia et pour le magasin, où acheter
  radar achats --budget 10000     même calcul pour un budget de stock en DH (sinon : capital du profil × part_stock)
  radar achats --json             le même plan en JSON

Les deux canaux :
  - Jumia : la boutique sur Jumia Maroc, livrée dans tout le Maroc ;
  - Magasin : le rayon de Fès et le retrait sur place (« click & collect »).

Le calcul (réglages : config/achats.toml) :
  - produits gagnants : ceux du relevé assortiment, classés par la somme de leurs trois notes, avec un
    bonus pour ceux que le plan de la semaine pousse ; écartés : familles hors rayon ou d'impulsion,
    produits peu cherchés, contrefaçon possible, faisabilité trop basse ; 3 par famille au plus ;
  - budget de stock : capital du profil (euros) × change × part_stock ; le reste est la réserve ;
  - coût d'une pièce : celui de <espace>/config/couts.toml s'il existe, sinon le prix moyen de la
    famille × (1 − marge visée) : une hypothèse, dite comme telle ;
  - pièces : budget réparti selon le classement (radar commande), au moins le colis du grossiste ;
  - part de Jumia : selon le rôle de la famille et le verdict du relevé ; un produit fragile en garde
    moins pour Jumia (casse, retours) ; un produit interdit sur Jumia (anti-acné) reste au magasin ;
  - marge sur Jumia : après la commission de la catégorie et les frais de traitement par commande ;
  - où acheter : Casablanca, Fès ou Aubervilliers selon l'approvisionnement de la famille ; Aubervilliers
    est refusé pour un cosmétique, un aliment, un jouet ou une contrefaçon (règles marocaines à l'import),
    limité à un petit test pour le textile de base, et son coût rendu compte le droit, la taxe, la TVA
    à l'import et les frais fixes d'un envoi.
Les noms des fournisseurs restent privés (jeu « fournisseurs » de l'espace) : ce module ne les connaît pas.
Ce n'est pas une prévision de ventes : le relevé ne mesure ni les ventes ni les volumes.
"""

from __future__ import annotations

import argparse
import json
import sys
from typing import Any

from . import assortiment, commande, settings

EXCLUS_VERDICTS = ("Peu cherché sur Google", "Cherché, sans précision")
HYPOTHESE = ("Répartition du budget selon le relevé (hypothèse) : ce n'est pas une prévision de ventes. "
             "Coûts : vos coûts s'ils sont saisis, sinon le prix moyen de la famille moins la marge visée.")


def load_config() -> dict[str, Any]:
    return settings.load("achats")


def _dh(x: float) -> str:
    return commande._dh(round(x))


def _famille(cfg_assort: dict[str, Any]) -> dict[str, dict[str, Any]]:
    return {f["id"]: f for f in cfg_assort.get("famille", [])}


def _risques(row: dict[str, Any]) -> list[str]:
    r = row.get("risques") or []
    return [x.strip() for x in (r.split(";") if isinstance(r, str) else r) if str(x).strip()]


# ------------------------------------------------------------------ choix des produits

def ecart(row: dict[str, Any], fam: dict[str, Any] | None, reg: dict[str, Any]) -> str:
    """Raison d'écarter un produit de la première commande, ou "" s'il peut y entrer."""
    if fam is None:
        return "famille inconnue"
    if fam.get("role") == "vision":
        return "famille hors rayon"
    if fam.get("impulsion"):
        return "achat d'impulsion : la caisse juge, pas le relevé"
    if row.get("verdict") in EXCLUS_VERDICTS:
        return f"demande trop faible ({row.get('verdict', '').lower()})"
    if any("contrefaçon" in r for r in _risques(row)):
        return "contrefaçon possible"
    if float(row.get("faisabilite", 0)) < float(reg.get("faisabilite_min", 65)):
        return f"faisabilité {row.get('faisabilite')} sous {reg.get('faisabilite_min', 65)}"
    return ""


def gagnants(concepts: list[dict[str, Any]], pousses: set[str], cfg_assort: dict[str, Any],
             conf: dict[str, Any]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """(produits retenus, produits écartés) : classés par note totale, bonus si le plan les pousse."""
    reg = conf.get("reglages", {})
    fams = _famille(cfg_assort)
    bonus = float(reg.get("bonus_plan", 30))
    classes = sorted(concepts, key=lambda r: (-(float(r.get("total", 0)) + (bonus if r["concept"] in pousses else 0)),
                                              r.get("produit", "")))
    retenus, ecartes, par_famille = [], [], {}
    for r in classes:
        fam = fams.get(r.get("famille", ""))
        raison = ecart(r, fam, reg)
        if not raison and par_famille.get(r["famille"], 0) >= int(reg.get("max_par_famille", 3)):
            raison = f"déjà {reg.get('max_par_famille', 3)} produits de cette famille"
        if not raison and len(retenus) >= int(reg.get("nb_produits", 12)):
            break
        if raison:
            if len(ecartes) < 8 and fam is not None and fam.get("role") != "vision":
                ecartes.append({**r, "raison_ecart": raison})
            continue
        par_famille[r["famille"]] = par_famille.get(r["famille"], 0) + 1
        retenus.append({**r, "pousse": r["concept"] in pousses,
                        "poids": float(r.get("total", 0)) + (bonus if r["concept"] in pousses else 0)})
    return retenus, ecartes


# ------------------------------------------------------------------ canal, coût, lieu d'achat

def part_jumia(row: dict[str, Any], fam: dict[str, Any], conf: dict[str, Any]) -> tuple[float, str]:
    """Part des pièces pour Jumia (le reste va au magasin), et sa raison en clair. 0 si Jumia l'interdit."""
    risques = " ".join(_risques(row))
    if any(m in risques for m in conf.get("jumia", {}).get("interdits", [])):
        return 0.0, "interdit à la vente sur Jumia : tout pour le magasin"
    c = conf.get("canal", {})
    role = fam.get("role", "magasin")
    p = float(c.get("role", {}).get(role, 0.4))
    why = [{"en_ligne": "famille vendue surtout en ligne", "magasin": "famille de rayon", "saison": "famille de saison",
            "pros": "famille vendue aux professionnels"}.get(role, role)]
    d = float(c.get("verdict", {}).get(row.get("verdict", ""), 0))
    if d:
        p += d
        v = row["verdict"].replace(" : fournisseurs et tourisme", "")
        why.append(v[:1].lower() + v[1:])
    if fam.get("fragile"):
        p *= float(c.get("fragile", 0.5))
        why.append("fragile : moins en livraison")
    return round(min(0.9, max(0.1, p)), 2), " ; ".join(why)


def cout(row: dict[str, Any], fam: dict[str, Any], conf: dict[str, Any],
         couts: dict[str, dict[str, Any]]) -> dict[str, Any]:
    """Coût, prix et colis d'une pièce : vos coûts (couts.toml) s'ils existent, sinon l'hypothèse de la famille."""
    marge = float(fam.get("marge", 0.45))
    colis_conf = conf.get("colis", {})
    mien = couts.get(row["concept"])
    if mien:
        m = float(mien.get("marge_visee", marge))
        return {"cout_dh": float(mien["cout_dh"]), "prix_dh": commande.prix_conseille(float(mien["cout_dh"]), m),
                "colis": int(mien.get("colis_min", 1)), "cout_source": "vos coûts"}
    propre = conf.get("prix", {}).get(row.get("produit", ""), {})
    prix = float(propre.get("prix", fam.get("ticket", 100)))
    colis = int(propre.get("colis", colis_conf.get(fam["id"], colis_conf.get("defaut", 6))))
    return {"cout_dh": round(prix * (1 - marge), 2), "prix_dh": prix, "colis": colis,
            "cout_source": "hypothèse du produit" if propre else "hypothèse de la famille"}


def aubervilliers(row: dict[str, Any], fam: dict[str, Any], conf: dict[str, Any]) -> tuple[str, str]:
    """(verdict, texte) pour un achat à Aubervilliers : « non », « inutile », « limité » ou « possible »."""
    a = conf.get("aubervilliers", {})
    risques = " ".join(_risques(row))
    for mot, texte in a.get("refus", {}).items():
        if mot in risques:
            return "non", texte
    inutile = a.get("inutile", {}).get(fam.get("sourcing", ""))
    if inutile:
        return "inutile", inutile
    droit = float(a.get("droit", {}).get(fam.get("id", ""), a.get("droit_defaut", 0.3)))
    k = (1 + droit + float(a.get("taxe_parafiscale", 0.0025))) * (1 + float(a.get("tva_import", 0.2)))
    cout = (f"coût rendu ≈ (prix HT + {_dh(float(a.get('transport_dh_piece', 15)))} de transport) × {k:.2f}".replace(".", ",")
            + f" (droit de {round(100 * droit, 1):g} %".replace(".", ",") + ", taxe et TVA à l'import), plus environ "
            f"{_dh(float(a.get('frais_envoi_dh', 3500)))} par envoi (certificat de conformité, transitaire)")
    limite = a.get("limite", {}).get(fam.get("id", ""))
    if limite:
        return "limité", f"{limite} ; {cout}"
    return "possible", f"{cout} ; facture hors taxe avec une déclaration d'export"


def _zones(fam: dict[str, Any], conf: dict[str, Any], auber: str) -> list[str]:
    """Lieux d'achat, le premier d'abord ; Aubervilliers ajouté s'il est possible pour ce produit."""
    z = conf.get("zones", {}).get(fam.get("sourcing", "casablanca"), ["Casablanca"])
    out = [z] if isinstance(z, str) else list(z)
    if auber in ("possible", "limité") and "Aubervilliers" not in out:
        out.append("Aubervilliers")
    if auber == "non":
        out = [x for x in out if x != "Aubervilliers"] or ["Casablanca"]
    return out


def _quantites(q: int, p: float, mini: int) -> tuple[int, int]:
    """Pièces pour Jumia et pour le magasin : au moins `mini` sur un canal retenu, sinon tout sur le canal principal."""
    if q <= 0:
        return 0, 0
    if p <= 0:
        return 0, q
    if q < 2 * mini:
        return (q, 0) if p >= 0.5 else (0, q)
    j = round(q * p)
    j = min(max(j, mini), q - mini)
    return j, q - j


# ------------------------------------------------------------------ plan

def plan(concepts: list[dict[str, Any]], pousser: list[dict[str, Any]], cfg_assort: dict[str, Any],
         conf: dict[str, Any], capital_eur: float, couts: dict[str, dict[str, Any]] | None = None,
         budget_dh: float | None = None) -> dict[str, Any]:
    """Première commande : produits retenus, pièces Jumia et magasin, coût, lieu d'achat, réserve."""
    reg = conf.get("reglages", {})
    fams = _famille(cfg_assort)
    capital_dh = float(capital_eur) * float(reg.get("dh_par_euro", 10.8))
    budget = float(budget_dh) if budget_dh else capital_dh * float(reg.get("part_stock", 0.7))
    retenus, ecartes = gagnants(concepts, {p["concept"] for p in pousser}, cfg_assort, conf)
    lignes = []
    for r in retenus:
        fam = fams[r["famille"]]
        c = cout(r, fam, conf, couts or {})
        lignes.append({**r, **c, "colis_min": c["colis"], "prix_conseille_dh": c["prix_dh"],
                       "part_max": float(reg.get("part_max_produit", 0.15))})
    commande.repartir(lignes, budget)
    mini = int(reg.get("min_par_canal", 2))
    commission = conf.get("jumia", {})
    out = []
    for r in lignes:
        fam = fams[r["famille"]]
        p, why = part_jumia(r, fam, conf)
        qj, qm = _quantites(r["pieces"], p, mini)
        com = float(commission.get("commission", {}).get(fam["id"], commission.get("commission_defaut", 0.15)))
        frais = float(commission.get("frais", {}).get(fam["id"], commission.get("frais_defaut", 6)))
        auber, auber_txt = aubervilliers(r, fam, conf)
        zones = _zones(fam, conf, auber)
        out.append({
            "concept": r["concept"], "produit": r.get("produit") or r.get("terme", ""), "famille": r["famille"],
            "famille_label": r.get("famille_label") or fam.get("label", r["famille"]), "verdict": r.get("verdict", ""),
            "pousse": r.get("pousse", False), "total": r.get("total", 0),
            "part_jumia": round(100 * p), "pourquoi_canal": why, "qte_jumia": qj, "qte_magasin": qm, "qte": qj + qm,
            "colis": r["colis"], "cout_dh": r["cout_dh"], "prix_dh": r["prix_dh"], "cout_source": r["cout_source"],
            "montant_dh": r["montant_dh"], "a_vendre": r["pieces_pour_rembourser"],
            "marge_pct": round(100 * (1 - r["cout_dh"] / r["prix_dh"])) if r["prix_dh"] else 0,
            "commission_jumia_pct": round(100 * com), "frais_jumia_dh": frais,
            "marge_jumia_pct": round(100 * (r["prix_dh"] * (1 - com) - frais - r["cout_dh"]) / r["prix_dh"]) if r["prix_dh"] else 0,
            "zone": zones[0], "zones": " · ".join(zones), "aubervilliers": auber, "aubervilliers_texte": auber_txt,
            "a_verifier": " ; ".join(_risques(r)), "note": r.get("note", ""),
        })
    depense = sum(r["montant_dh"] for r in out)
    return {"capital_dh": round(capital_dh), "budget_dh": round(budget), "depense_dh": round(depense),
            "reserve_dh": round(capital_dh - depense), "lignes": out, "ecartes": ecartes, "hypothese": HYPOTHESE}


def rows(p: dict[str, Any]) -> list[dict[str, Any]]:
    """Jeu « achats » du tableau de bord : une ligne par produit retenu, puis les écartés (statut « écarté »)."""
    common = {k: p[k] for k in ("capital_dh", "budget_dh", "depense_dh", "reserve_dh")}
    out = []
    for i, r in enumerate([x for x in p["lignes"] if x["qte"]]):
        out.append({"statut": "retenu", "rang": i + 1, **r, "pousse": "oui" if r["pousse"] else "non",
                    "raison_ecart": "", **common})
    for r in p["lignes"]:
        if not r["qte"]:
            out.append({"statut": "écarté", "rang": 0, **r, "pousse": "oui" if r["pousse"] else "non",
                        "raison_ecart": r.get("note") or "budget trop juste", **common})
    for r in p["ecartes"]:
        out.append({"statut": "écarté", "rang": 0, "concept": r["concept"], "produit": r.get("produit", ""),
                    "famille": r.get("famille", ""), "famille_label": r.get("famille_label", ""), "verdict": r.get("verdict", ""),
                    "raison_ecart": r["raison_ecart"], "qte": 0, "qte_jumia": 0, "qte_magasin": 0, **common})
    return out


# ------------------------------------------------------------------ texte et commande

def render(p: dict[str, Any]) -> str:
    lines = [f"Première commande : {_dh(p['budget_dh'])} de stock sur {_dh(p['capital_dh'])} de capital ; "
             f"dépensé {_dh(p['depense_dh'])}, réserve {_dh(p['reserve_dh'])}.", p["hypothese"], ""]
    if not p["lignes"]:
        lines.append("Aucun produit retenu : pas de relevé assortiment, ou rien d'assez cherché et faisable.")
    for i, r in enumerate([x for x in p["lignes"] if x["qte"]], 1):
        lines.append(f"{i}. {r['produit']} ({r['famille_label']}) : {r['qte']} pièces, {r['qte_jumia']} pour Jumia, "
                     f"{r['qte_magasin']} pour le magasin · {_dh(r['montant_dh'])}")
        lines.append(f"   coût {_dh(r['cout_dh'])} ({r['cout_source']}), prix {_dh(r['prix_dh'])}, marge {r['marge_pct']} %"
                     f" ({r['marge_jumia_pct']} % sur Jumia : commission {r['commission_jumia_pct']} % et {_dh(r['frais_jumia_dh'])}"
                     f" de frais) · {r['a_vendre']} pièces à vendre pour rembourser")
        lines.append(f"   acheter : {r['zones']}")
        lines.append(f"   Aubervilliers : {r['aubervilliers']}, {r['aubervilliers_texte']}")
        lines.append(f"   canal : {r['part_jumia']} % Jumia, {r['pourquoi_canal']}"
                     + (f" · à vérifier : {r['a_verifier']}" if r["a_verifier"] else ""))
    sans = [x for x in p["lignes"] if not x["qte"]] + p["ecartes"]
    if sans:
        lines += ["", "Écartés :"] + [f"  {r.get('produit', '')} : {r.get('note') or r.get('raison_ecart') or 'budget trop juste'}"
                                      for r in sans]
    return "\n".join(lines)


def pour_le_tableau(store: Any, today: Any, mag: dict[str, list[dict[str, Any]]] | None = None) -> list[dict[str, Any]]:
    """Lignes du jeu « achats » à partir des jeux du magasin (concepts, pousser) déjà calculés par l'export."""
    from .export import magasin
    from .initiatives import load_profile

    mag = mag if mag is not None else magasin(store, today)
    if not mag.get("concepts"):
        return []
    cfg_assort = assortiment.load_config()
    try:
        couts, _ = commande.couts_rattaches(commande.charger_couts(), cfg_assort)
    except commande.CommandeErreur:
        couts = {}
    couts = {v["concept"]: v for v in couts.values() if v.get("concept")}
    return rows(plan(mag["concepts"], mag.get("pousser", []), cfg_assort, load_config(),
                     load_profile().max_capital_eur, couts))


def cmd_achats(args: argparse.Namespace) -> int:
    from datetime import date

    from . import paths
    from .export import magasin
    from .initiatives import load_profile
    from .storage import RawStore

    try:
        budget = commande.lire_budget(args.budget)
    except commande.CommandeErreur as exc:
        print(str(exc), file=sys.stderr)
        return 2
    cfg_assort = assortiment.load_config()
    mag = magasin(RawStore(paths.data_dir()), date.today(), cfg_assort)
    try:
        couts, notes = commande.couts_rattaches(commande.charger_couts(), cfg_assort)
    except commande.CommandeErreur as exc:
        print(str(exc), file=sys.stderr)
        return 2
    for n in notes:
        print(f"attention : {n}", file=sys.stderr)
    couts = {v["concept"]: v for v in couts.values() if v.get("concept")}
    p = plan(mag["concepts"], mag["pousser"], cfg_assort, load_config(), load_profile().max_capital_eur, couts, budget)
    print(json.dumps(p, ensure_ascii=False, indent=2) if args.json else render(p))
    return 0


def register(sub: Any) -> None:
    p = sub.add_parser("achats", help="première commande : produits gagnants, pièces pour Jumia et le magasin, où acheter")
    p.add_argument("--budget", help="budget de stock en DH (sinon : capital du profil × part_stock de config/achats.toml)")
    p.add_argument("--json", action="store_true", help="le plan en JSON")
    p.set_defaults(func=cmd_achats)
