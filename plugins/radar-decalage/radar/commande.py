"""Commande d'une saison : prix de vente conseillé, répartition du budget, pièces à vendre pour rembourser.

  radar commande                                  les saisons et leur date limite de commande
  radar commande --saison ramadan --budget 15000  la commande de la saison, produit par produit

Vos coûts d'achat restent privés, dans <espace>/config/couts.toml, hors du dépôt (modèle :
config/couts.example.toml). Pour chaque produit : le coût d'une pièce (cout_dh), le nombre minimum
de pièces chez le fournisseur (colis_min) et, si vous l'avez relevé, le prix d'un concurrent.

Le calcul :
  - prix de vente conseillé = coût ÷ (1 − marge visée), arrondi au-dessus par pas de 5 DH ;
  - budget réparti selon l'alignement du relevé assortiment. Un produit cherché à Fès, ou qui se
    vend bien d'après « radar ventes », peut recevoir jusqu'à 25 % du budget ; les autres 10 % au
    plus. Chaque produit reçoit au moins son colis minimum si sa part le permet. Le reste est gardé
    en réserve, pour réassortir ce qui part ;
  - un produit à réassortir d'après vos ventes reçoit au moins ce réassort, dans la limite de sa part ;
  - pièces à vendre pour rembourser une ligne = montant de la ligne ÷ prix de vente.
Ce n'est pas une prévision de ventes : le relevé ne mesure ni les volumes ni les ventes. Les quantités
sont une répartition du budget (hypothèse), à corriger avec vos ventes réelles.
"""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
import tomllib
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

from . import assortiment, paths
from .fiche import cle
from .storage import RawStore

REGLAGES = {"marge_visee": 0.5, "arrondi_dh": 5.0, "part_max_cherche": 0.25, "part_max_autre": 0.10}
POIDS_NON_RELEVE = 20      # poids d'un produit absent du relevé : on ne sait rien de sa demande
HYPOTHESE = "Répartition du budget selon l'alignement (hypothèse) : ce n'est pas une prévision de ventes."
_CHARGER = object()


class CommandeErreur(ValueError):
    """Faute de saisie ou fichier mal écrit : message en français, sans trace Python."""


def aujourdhui() -> date:
    """Jour courant (remplacé dans les tests : aucun test ne dépend du jour)."""
    return datetime.now(timezone.utc).date()


# ------------------------------------------------------------------ lecture des coûts

def chemin_couts(workspace: Path | None = None) -> Path:
    return (workspace or paths.workspace()) / "config" / "couts.toml"


def nombre(v: Any) -> float:
    """Nombre écrit à la française ou non : 55, 55.5, « 55,5 », « 1 200 DH », « 15.000 ». ValueError sinon.

    Un point suivi de groupes de trois chiffres, sans virgule, sépare les milliers (« 15.000 » vaut
    15 000, pas 15) ; « 15.5 » et « 0.500 » restent des décimales."""
    if isinstance(v, bool):
        raise ValueError(v)
    if isinstance(v, (int, float)):
        return float(v)
    t = re.sub(r"(?i)\s|dh|mad|dirhams?", "", str(v).replace("\u202f", "").replace("\u00a0", ""))
    if ("," in t and "." in t) or re.fullmatch(r"[1-9]\d{0,2}(?:\.\d{3})+", t):
        t = t.replace(".", "")
    return float(t.replace(",", "."))


def _part(v: Any) -> float:
    """Part entre 0 et 1 : 0.5, « 50 % » et 50 donnent 0,5."""
    x = nombre(str(v).replace("%", "") if isinstance(v, str) else v)
    if 1 < x <= 100:
        x /= 100
    if not 0 < x < 1:
        raise ValueError(v)
    return x


def valider(data: dict[str, Any]) -> dict[str, Any]:
    """Coûts lus dans couts.toml, contrôlés. Une valeur mal écrite est signalée, jamais devinée."""
    problemes: list[str] = []
    reg = dict(REGLAGES)
    for k, v in (data.get("reglages") or {}).items():
        if k not in REGLAGES:
            problemes.append(f"[reglages] {k} : réglage inconnu (connus : {', '.join(REGLAGES)})")
            continue
        try:
            reg[k] = nombre(v) if k == "arrondi_dh" else _part(v)
            if reg[k] <= 0:
                raise ValueError(v)
        except ValueError:
            reg[k] = REGLAGES[k]
            problemes.append(f"[reglages] {k} : valeur illisible « {v} », {REGLAGES[k]:g} utilisé")
    budget = {}
    for sid, v in (data.get("budget") or {}).items():
        try:
            budget[sid] = nombre(v)
            if budget[sid] <= 0:
                raise ValueError(v)
        except ValueError:
            budget.pop(sid, None)
            problemes.append(f"[budget] {sid} : montant illisible « {v} »")
    produits = {}
    for nom, p in (data.get("produit") or {}).items():
        if not isinstance(p, dict):
            problemes.append(f"{nom} : écrivez [produit.\"{nom}\"] puis cout_dh = …")
            continue
        ligne: dict[str, Any] = {"nom": nom}
        try:
            ligne["cout_dh"] = nombre(p.get("cout_dh", ""))
            if ligne["cout_dh"] <= 0:
                raise ValueError
        except ValueError:
            problemes.append(f"{nom} : cout_dh manquant ou illisible (« {p.get('cout_dh', '')} »), produit ignoré")
            continue
        try:
            ligne["colis_min"] = int(nombre(p.get("colis_min", 1)))
            if ligne["colis_min"] < 1:
                raise ValueError
        except ValueError:
            ligne["colis_min"] = 1
            problemes.append(f"{nom} : colis_min illisible (« {p.get('colis_min')} »), 1 utilisé")
        if "prix_concurrent_dh" in p:
            try:
                ligne["prix_concurrent_dh"] = nombre(p["prix_concurrent_dh"])
            except ValueError:
                problemes.append(f"{nom} : prix_concurrent_dh illisible (« {p['prix_concurrent_dh']} »)")
        if "marge_visee" in p:
            try:
                ligne["marge_visee"] = _part(p["marge_visee"])
            except ValueError:
                problemes.append(f"{nom} : marge_visee illisible (« {p['marge_visee']} »), {reg['marge_visee']:g} utilisée")
        saisons = p.get("saisons", [])
        ligne["saisons"] = [str(s) for s in saisons] if isinstance(saisons, list) else [str(saisons)]
        produits[cle(nom)] = ligne
    return {"reglages": reg, "budget": budget, "produits": produits, "problemes": problemes}


def charger_couts(chemin: Path | None = None) -> dict[str, Any] | None:
    """Coûts privés de l'utilisateur ; None si le fichier n'existe pas ; CommandeErreur s'il est illisible."""
    chemin = chemin or chemin_couts()
    if not chemin.exists():
        return None
    try:
        data = tomllib.loads(chemin.read_text(encoding="utf-8"))
    except tomllib.TOMLDecodeError as exc:
        where = re.search(r"line (\d+)", str(exc))
        at = f" à la ligne {where.group(1)}" if where else ""
        raise CommandeErreur(f"{chemin.name} illisible{at} : vérifiez les guillemets, les crochets et le signe « = » "
                             "(modèle : config/couts.example.toml).") from None
    except (OSError, UnicodeDecodeError):
        raise CommandeErreur(f"{chemin.name} illisible : enregistrez-le en texte UTF-8.") from None
    return valider(data)


# ------------------------------------------------------------------ calcul

def prix_conseille(cout: float, marge: float, arrondi: float = 5.0) -> float:
    """Prix de vente qui laisse au moins la marge visée, arrondi au-dessus (par pas de 5 DH)."""
    brut = cout / (1 - marge)
    pas = arrondi if arrondi > 0 else 1.0
    return math.ceil(round(brut / pas, 6)) * pas


def ligne_prix(p: dict[str, Any], reglages: dict[str, Any]) -> dict[str, Any]:
    """Prix conseillé d'un produit de couts.toml, comparé au concurrent s'il est connu."""
    cout = p["cout_dh"]
    marge = p.get("marge_visee", reglages["marge_visee"])
    prix = prix_conseille(cout, marge, reglages["arrondi_dh"])
    out = {"cout_dh": cout, "colis_min": p.get("colis_min", 1), "marge_visee": marge, "prix_conseille_dh": prix,
           "marge_au_prix_conseille": round(1 - cout / prix, 3)}
    conc = p.get("prix_concurrent_dh")
    if conc:
        out["prix_concurrent_dh"] = conc
        out["marge_au_prix_concurrent"] = round(1 - cout / conc, 3)
        out["comparaison"] = ("au-dessus du concurrent" if prix > conc else
                              "au prix du concurrent" if prix == conc else "sous le concurrent")
    return out


def couts_rattaches(couts: dict[str, Any] | None, cfg: dict[str, Any]) -> tuple[dict[str, dict[str, Any]], list[str]]:
    """Produits de couts.toml rattachés à la liste assortiment : (produits par clé, avertissements).

    Un produit saisi en arabe (« براد ») ou sous un autre nom de la liste prend la clé du concept
    (cle(concept["fr"])), son identifiant et sa famille : il lit sa ligne du relevé. Un produit hors
    de la liste garde sa clé. Le même produit saisi deux fois : la première saisie compte, on le dit."""
    from .fiche import trouver

    out: dict[str, dict[str, Any]] = {}
    notes: list[str] = []
    for k, p in (couts or {}).get("produits", {}).items():
        found = trouver(p["nom"], cfg)
        ligne = dict(p)
        if found:
            fam, c = found
            k = cle(c["fr"])
            ligne.update({"concept": assortiment.concept_id(c), "terme": c["fr"],
                          "famille_label": fam.get("label", fam["id"])})
        if k in out:
            notes.append(f"« {p['nom']} » et « {out[k]['nom']} » sont le même produit ({out[k].get('terme', k)}) : "
                         f"coût de « {out[k]['nom']} » utilisé, gardez une seule saisie dans couts.toml.")
            continue
        out[k] = ligne
    return out, notes


def produits_de_saison(saison: str, cfg: dict[str, Any], couts: dict[str, Any] | None) -> list[dict[str, Any]]:
    """Produits de la liste assortiment rattachés à la saison, puis produits de couts.toml qui la citent
    (un produit de la liste garde alors son concept et sa famille)."""
    out, vus = [], set()
    for fam in cfg.get("famille", []):
        for c in fam.get("concepts", []):
            if saison in c.get("saisons", fam.get("saisons", [])):
                k = cle(c["fr"])
                vus.add(k)
                out.append({"cle": k, "terme": c["fr"], "concept": assortiment.concept_id(c),
                            "famille_label": fam.get("label", fam["id"])})
    for k, p in couts_rattaches(couts, cfg)[0].items():
        if saison in p.get("saisons", []) and k not in vus:
            vus.add(k)
            out.append({"cle": k, "terme": p.get("terme", p["nom"]), "concept": p.get("concept"),
                        "famille_label": p.get("famille_label", "hors relevé")})
    return out


def _parts(poids: list[float], caps: list[float]) -> list[float]:
    """Parts du budget proportionnelles aux poids, sans dépasser le plafond de chacun.
    Ce qu'un produit plafonné ne prend pas revient aux autres ; s'ils sont tous plafonnés, le reste est en réserve."""
    parts = [0.0] * len(poids)
    libres = {i for i, w in enumerate(poids) if w > 0}
    reste = 1.0
    while libres and reste > 1e-9:
        total = sum(poids[i] for i in libres)
        pleins = [i for i in libres if reste * poids[i] / total >= caps[i] - 1e-12]
        if not pleins:
            for i in libres:
                parts[i] = reste * poids[i] / total
            break
        for i in pleins:
            parts[i] = caps[i]
            reste -= caps[i]
            libres.discard(i)
    return parts


def repartir(lignes: list[dict[str, Any]], budget: float) -> None:
    """Pièces par produit pour un budget donné (complète chaque ligne : part, pièces, montant, remboursement).

    Chaque produit reçoit au moins son colis minimum, et au moins le réassort tiré des ventes
    (`reassort_pieces`), tant que son plafond (`part_max`) le permet."""
    parts = _parts([max(l["poids"], 1) for l in lignes], [l["part_max"] for l in lignes])
    for l, part in zip(lignes, parts):
        cout, mini = l["cout_dh"], l["colis_min"]
        voulu = max(mini, l.get("reassort_pieces") or 0)
        q = math.floor(round(budget * part / cout, 6))
        if q < voulu:
            plafond = math.floor(round(l["part_max"] * budget / cout, 6))
            if plafond >= mini:
                q = max(q, min(voulu, plafond))
            else:
                q = 0
                l["note"] = f"colis minimum trop cher pour ce budget ({mini} pièces = {_dh(mini * cout)})"
        l["pieces"] = q
    # Les colis minimum, arrondis au-dessus, peuvent dépasser le budget : on retire d'abord des pièces
    # aux produits les moins alignés (jusqu'à leur colis minimum), puis, s'il le faut, le produit entier.
    total = sum(l["pieces"] * l["cout_dh"] for l in lignes)
    for entier in (False, True):
        for l in sorted(lignes, key=lambda x: x["poids"]):
            if total <= budget + 1e-6:
                break
            if entier:
                retire = l["pieces"]
                if retire:
                    l["note"] = "retiré : budget trop juste"
            else:
                trop = math.ceil(round((total - budget) / l["cout_dh"], 6))
                retire = max(0, min(trop, l["pieces"] - l["colis_min"]))
            l["pieces"] -= retire
            total -= retire * l["cout_dh"]
    for l in lignes:
        l["montant_dh"] = round(l["pieces"] * l["cout_dh"], 2)
        l["part"] = round(l["montant_dh"] / budget, 3)
        l["pieces_pour_rembourser"] = math.ceil(round(l["montant_dh"] / l["prix_conseille_dh"], 6)) if l["pieces"] else 0


def _demande_fes(r: dict[str, Any]) -> int:
    """Demande d'achat à Fès : 0 pour un produit que Fès fabrique (ateliers et tourisme, pas un magasin)."""
    return r.get("niveau_demande_fes", r["niveau_fes"])


def _recherche(r: dict[str, Any] | None) -> str:
    if r is None:
        return "pas dans le relevé"
    if _demande_fes(r) >= 2:
        return f"cherché à Fès ({r['fes']})"
    if r["niveau_maroc"] >= 2:
        return f"cherché au Maroc ({r['maroc']})"
    if r["niveau_casablanca"] >= 2:
        return f"cherché à Casablanca ({r['casablanca']}), pas encore à Fès"
    if r.get("verdict") == assortiment.VERDICTS[6]:
        return "fabriqué à Fès (provenance) : on y cherche les ateliers, pas un magasin"
    return "peu cherché sur Google"


def _statut(cfg: dict[str, Any], saison: str, today: date) -> dict[str, Any]:
    for s in assortiment.seasons_status(cfg, today, horizon_weeks=520):
        if s["id"] == saison:
            deadline = date.fromisoformat(s["date_limite_commande"])
            return {**s, "jours_restants": (deadline - today).days}
    s = next(x for x in cfg.get("saison", []) if x["id"] == saison)
    return {"id": saison, "label": s.get("label", saison), "statut": "terminée", "action": "saison passée",
            "date_limite_commande": None, "jours_restants": None}


def _ventes(store: RawStore, today: date, cfg: dict[str, Any],
            rows: list[dict[str, Any]] | None = None) -> dict[str, dict[str, Any]]:
    from . import ventes
    try:
        return ventes.resume_par_cle(store, today, cfg=cfg, releve=rows)
    except ventes.VentesErreur:
        return {}


def preparer(store: RawStore, today: date, saison: str, budget: float | None = None,
             cfg: dict[str, Any] | None = None, couts: dict[str, Any] | None = None,
             ventes: dict[str, dict[str, Any]] | None = None, rows: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    """La commande d'une saison. Sans budget : les prix conseillés seulement. Sans coûts : ce qui manque."""
    cfg = cfg if cfg is not None else assortiment.load_config()
    ids = [s["id"] for s in cfg.get("saison", [])]
    if saison not in ids:
        raise CommandeErreur(f"Saison inconnue « {saison} ». Saisons : {', '.join(ids)}.")
    info = _statut(cfg, saison, today)
    produits = produits_de_saison(saison, cfg, couts)
    out: dict[str, Any] = {"saison": info, "budget_dh": budget, "couts": "présent" if couts else "absent",
                           "lignes": [], "sans_cout": [], "avertissements": [], "hypothese": HYPOTHESE,
                           "produits": [p["terme"] for p in produits]}
    if info["statut"] == "trop tard pour commander":
        out["avertissements"].append(f"Date limite passée ({info['date_limite_commande']}) : seulement si le fournisseur livre à temps.")
    elif info["statut"] in ("en cours", "terminée"):
        out["avertissements"].append(f"Saison {info['statut']} : la commande sert au réassort.")
    if couts is None:
        out["message"] = (f"Il manque vos coûts d'achat : le fichier {chemin_couts()} n'existe pas.\n"
                          "Créez-le à partir du modèle config/couts.example.toml.\n"
                          "Pour chaque produit : cout_dh (prix d'achat d'une pièce) et colis_min "
                          "(pièces minimum chez le fournisseur).")
        return out
    out["avertissements"] += couts.get("problemes", [])
    rattaches, doublons = couts_rattaches(couts, cfg)
    out["avertissements"] += doublons
    rows = rows if rows is not None else assortiment.table(store, None, cfg, today)
    by_concept = {r["concept"]: r for r in rows}
    if not rows:
        out["avertissements"].append("Aucun relevé assortiment : alignement inconnu, parts égales et plafonnées.")
    ventes = ventes if ventes is not None else _ventes(store, today, cfg, rows)
    reg = couts["reglages"]
    for p in produits:
        c = rattaches.get(p["cle"])
        if not c:
            out["sans_cout"].append(p["terme"])
            continue
        r = by_concept.get(p["concept"]) if p["concept"] else None
        v = ventes.get(p["cle"])
        vend = bool(v and (v.get("vendu") or v.get("classe") in ("réassortir", "impulsion à garder")))
        cherche = bool(r and _demande_fes(r) >= 2)
        out["lignes"].append({
            "terme": p["terme"], "concept": p["concept"], "famille": p["famille_label"],
            "alignement": r["alignement"] if r else None, "niveau_fes": r["niveau_fes"] if r else None,
            "recherche": _recherche(r), "poids": r["alignement"] if r else POIDS_NON_RELEVE,
            "ventes_4s": v["pieces_4s"] if v else None, "classe_ventes": v["classe"] if v else None,
            "reassort_pieces": v.get("reassort_pieces") if v else None,
            "part_max": reg["part_max_cherche"] if cherche or vend else reg["part_max_autre"],
            **ligne_prix(c, reg), "pieces": None, "montant_dh": None, "pieces_pour_rembourser": None,
        })
    out["lignes"].sort(key=lambda l: (-l["poids"], l["terme"]))
    if budget and out["lignes"]:
        repartir(out["lignes"], budget)
        engage = round(sum(l["montant_dh"] for l in out["lignes"]), 2)
        ca = sum(l["pieces"] * l["prix_conseille_dh"] for l in out["lignes"])
        out.update({"engage_dh": engage, "reserve_dh": round(budget - engage, 2),
                    "ventes_si_tout_part_dh": ca, "marge_si_tout_part_dh": round(ca - engage, 2)})
    elif not budget:
        out["avertissements"].append(f"Budget non précisé : ajoutez --budget, par exemple --budget 15000, "
                                     f"ou [budget] {saison} = … dans couts.toml.")
    return out


def pour_le_plan(store: RawStore, today: date, cfg: dict[str, Any] | None = None, couts: Any = _CHARGER) -> dict[str, Any]:
    """Pour le plan de la semaine : chaque saison dont la fenêtre de commande est ouverte, chiffrée.

    Rend {"couts": "présent" | "absent" | "illisible", "saisons": [...], "message": phrase ou None}.
    Chaque saison est le résultat de preparer() : "saison" (label, date_limite_commande, jours_restants),
    "lignes" (terme, pieces, cout_dh, prix_conseille_dh, montant_dh, pieces_pour_rembourser, recherche),
    "sans_cout", "engage_dh" et "reserve_dh" si un budget est donné dans couts.toml ([budget] ramadan = 15000).
    """
    cfg = cfg if cfg is not None else assortiment.load_config()
    a_commander = [s for s in assortiment.seasons_status(cfg, today) if s["statut"] == "commander"]
    if couts is _CHARGER:
        try:
            couts = charger_couts()
        except CommandeErreur as exc:
            return {"couts": "illisible", "saisons": [], "message": str(exc)}
    etat = "présent" if couts else "absent"
    if not a_commander:
        return {"couts": etat, "saisons": [], "message": None}
    rows = assortiment.table(store, None, cfg, today) if couts else []
    ventes = _ventes(store, today, cfg, rows) if couts else {}
    saisons = [preparer(store, today, s["id"], (couts or {}).get("budget", {}).get(s["id"]), cfg, couts, ventes, rows)
               for s in a_commander]
    first = saisons[0]["saison"]
    if couts is None:
        message = (f"Commande {first['label']} avant le {first['date_limite_commande']} : remplissez vos coûts "
                   "dans config/couts.toml de l'espace de travail pour avoir les prix et les quantités.")
    elif any(s.get("engage_dh") is None for s in saisons):
        message = "Budget de saison non précisé : radar commande --saison <id> --budget <DH>."
    else:
        message = None
    return {"couts": etat, "saisons": saisons, "message": message}


def resume(plan: dict[str, Any]) -> list[str]:
    """Lignes courtes pour le plan de la semaine (téléphone)."""
    out = []
    for s in plan.get("saisons", []):
        info = s["saison"]
        head = f"{info['label']} : commander avant le {info['date_limite_commande']} ({info['jours_restants']} jours)"
        if s.get("engage_dh") is not None:
            head += f" · {_dh(s['engage_dh'])} engagés sur {_dh(s['budget_dh'])}"
        out.append(head)
        for l in s["lignes"][:6]:
            if l.get("pieces"):
                out.append(f"  {l['terme']} : {l['pieces']} pièces, vendre {_dh(l['prix_conseille_dh'])}")
            elif l.get("pieces") is None:
                out.append(f"  {l['terme']} : vendre {_dh(l['prix_conseille_dh'])}")
        if s["sans_cout"]:
            out.append("  sans coût : " + ", ".join(s["sans_cout"][:6]))
    if plan.get("message"):
        out.append(plan["message"])
    return out


# ------------------------------------------------------------------ affichage

def _dh(x: float) -> str:
    if float(x) == int(x):
        return f"{int(x):,}".replace(",", "\u202f") + " DH"
    return f"{x:.2f}".rstrip("0").rstrip(".").replace(".", ",") + " DH"


def _pct(x: float) -> str:
    return f"{100 * x:.0f}\u00a0%"


def render(c: dict[str, Any]) -> str:
    s = c["saison"]
    lines = [f"Commande {s['label']} : {s['action']}"]
    if c.get("message"):
        lines.append(c["message"])
        if c["produits"]:
            lines.append("Produits de cette saison : " + ", ".join(c["produits"]))
        lines += [f"Attention : {a}" for a in c["avertissements"]]
        return "\n".join(lines)
    if c.get("engage_dh") is not None:
        lines.append(f"Budget {_dh(c['budget_dh'])} · engagé {_dh(c['engage_dh'])} · en réserve {_dh(c['reserve_dh'])}")
        lines.append(f"Si tout part au prix conseillé : {_dh(c['ventes_si_tout_part_dh'])} de ventes, "
                     f"{_dh(c['marge_si_tout_part_dh'])} de marge.")
        lines.append(c["hypothese"])
    for l in c["lignes"]:
        lines.append("")
        prix = f"vendre {_dh(l['prix_conseille_dh'])} (marge {_pct(l['marge_au_prix_conseille'])})"
        if l.get("pieces"):
            lines.append(f"{l['terme']} : {l['pieces']} pièces × {_dh(l['cout_dh'])} = {_dh(l['montant_dh'])}")
            lines.append(f"  {prix} · remboursé après {l['pieces_pour_rembourser']} pièces")
        else:
            lines.append(f"{l['terme']} : coût {_dh(l['cout_dh'])}, {prix}")
            if l.get("note"):
                lines.append(f"  {l['note']}")
        detail = [l["recherche"]] + ([f"alignement {l['alignement']}"] if l["alignement"] is not None else [])
        lines.append("  " + " · ".join(detail))
        extra = []                                  # deuxième ligne : ventes et concurrent (écran de téléphone)
        if l.get("ventes_4s") is not None:
            extra.append(f"vendu {l['ventes_4s']:g} en 4 semaines")
        if l.get("reassort_pieces"):
            extra.append(f"réassort {l['reassort_pieces']} pièces")
        if l.get("prix_concurrent_dh"):
            extra.append(f"concurrent {_dh(l['prix_concurrent_dh'])}, {l['comparaison']}")
        if extra:
            lines.append("  " + " · ".join(extra))
    if c["sans_cout"]:
        lines += ["", "Sans coût dans couts.toml : " + ", ".join(c["sans_cout"]),
                  "  Ajoutez pour chacun cout_dh et colis_min."]
    if c["avertissements"]:
        lines.append("")
        lines += [f"Attention : {a}" for a in c["avertissements"]]
    return "\n".join(lines)


def render_saisons(cfg: dict[str, Any], today: date) -> str:
    rows = assortiment.seasons_status(cfg, today, horizon_weeks=52)
    if not rows:
        return "Aucune saison dans les 12 prochains mois (config/assortiment.toml, [[saison]])."
    lines = ["Saisons et date limite de commande :"]
    lines += [f"  {s['id']} · {s['label']} : {s['action']}" for s in rows]
    first = next((s for s in rows if s["statut"] == "commander"), rows[0])
    lines.append(f"Pour chiffrer une commande : radar commande --saison {first['id']} --budget 15000")
    return "\n".join(lines)


# ------------------------------------------------------------------ commande

def lire_budget(texte: str | None) -> float | None:
    if texte is None:
        return None
    try:
        x = nombre(texte)
    except ValueError:
        x = 0
    if x <= 0:
        raise CommandeErreur(f"Budget illisible « {texte} » : un montant en DH, par exemple --budget 15000.")
    return x


def cmd_commande(args: argparse.Namespace) -> int:
    today = aujourdhui()
    try:
        cfg = assortiment.load_config()
        if not args.saison:
            print(render_saisons(cfg, today))
            return 0
        budget = lire_budget(args.budget)
        couts = charger_couts()
        if budget is None and couts:
            budget = couts["budget"].get(args.saison)
        c = preparer(RawStore(paths.data_dir()), today, args.saison, budget, cfg, couts)
    except CommandeErreur as exc:
        print(str(exc), file=sys.stderr)
        return 2
    except tomllib.TOMLDecodeError as exc:
        print(f"assortiment.toml illisible : {exc}", file=sys.stderr)
        return 2
    print(json.dumps(c, ensure_ascii=False, indent=1) if args.json else render(c))
    return 1 if c.get("message") else 0


def register(sub: Any) -> None:
    p = sub.add_parser("commande", help="commande d'une saison : prix conseillés, répartition du budget, pièces à vendre")
    p.add_argument("--saison", help="identifiant de la saison (ramadan, hiver, aid_fitr…) ; sans lui, la liste des saisons")
    p.add_argument("--budget", help="budget de la commande en DH, par exemple 15000")
    p.add_argument("--json", action="store_true", help="sortie en JSON (pour un agent ou un script)")
    p.set_defaults(func=cmd_commande)
