"""Trois scores sur 100 pour chaque opportunité : alignement, rentabilité, faisabilité.

- Alignement, à la manière d'un « product market fit » : le marché le demande-t-il, là où on vend ?
- Rentabilité : ce que l'activité ou le produit peut rapporter, marge comprise.
- Faisabilité : temps, capital, approvisionnement et règles à respecter.

Les formules sont simples et lisibles ; chaque score vient avec sa raison. Pour les produits, la
marge et le panier sont des hypothèses par famille (config/assortiment.toml) ou par risque
(config/scores.toml) : à remplacer par la matrice de coût réelle dès qu'elle existe.
"""

from __future__ import annotations

import math
import textwrap
from typing import Any

from . import settings
from .rules import gate_text


def load_config() -> dict[str, Any]:
    return settings.load("scores")


def _clip(x: float) -> float:
    return max(0.0, min(1.0, x))


def _n(x: float) -> str:
    """Nombre à la française : espaces entre les milliers."""
    return f"{x:,.0f}".replace(",", "\u202f")


def _pct(x: float) -> str:
    return f"{100 * x:.0f}\u00a0%"


SOURCING_LABEL = {"fes": "à Fès", "maroc": "au Maroc", "casablanca": "à Casablanca", "import": "à l'import"}


# ------------------------------------------------------------------ modèles d'activité

def _eur_h(x: float) -> str:
    """Gain par heure : « −0,5 », « 2,6 », « 12 »."""
    text = f"{abs(x):.1f}" if abs(x) < 10 else f"{abs(x):.0f}"
    return ("−" if x < 0 else "") + text.replace(".", ",")


def archetype_scores(e: Any, archetype: dict[str, Any], profile: Any, cfg: dict[str, Any] | None = None) -> dict[str, Any]:
    """Scores d'un modèle d'activité, à partir de l'évaluation du radar (scénario et cellule compris).

    - alignement : chance de décoller en 12 mois, rapportée à chance_pleine ;
    - rentabilité : gain médian par heure rapporté à votre coût horaire (100 = votre heure payée,
      0 = le modèle perd de l'argent). Une échelle logarithmique sur le revenu notait bien des modèles perdants ;
    - faisabilité : temps, capital et délai, multipliés par la porte (paiement, plateformes, règles).
    Un modèle écarté avant tout calcul n'a pas de note : 0 partout, avec la raison de l'écart.
    """
    cfg = (cfg if cfg is not None else load_config()).get("modeles", {})
    chance_top = float(cfg.get("chance_pleine", 0.35))
    hours_avail = max(float(getattr(profile, "hours_per_week", 10)) * 104, 1.0)
    capital_max = max(float(getattr(profile, "max_capital_eur", 1000)), 1.0)
    reasons = list(getattr(e, "reasons", []) or [])
    gate_why = [r for r in reasons if "score ×" in r or "bloqué" in r]
    hard = [r for r in reasons if "score ×" not in r] or reasons
    beyond = any("scénario élargi" in f for f in getattr(e, "flags", []) or [])
    if e.excluded and not e.hours_24_months:   # écarté avant le calcul : pas de faux zéros
        why = "écarté : " + (" ; ".join(hard) or "voir le classement des initiatives")
        return {"alignement": 0, "rentabilite": 0, "faisabilite": 0, "total": 0, "au_dela_de_vos_limites": beyond,
                "pourquoi_alignement": why, "pourquoi_rentabilite": why, "pourquoi_faisabilite": why}
    # Coût horaire de l'évaluation (profil, sinon défaut du pays vendeur) ; 15 € si rien n'est donné.
    hourly = float(getattr(e, "hourly_cost_eur", 0) or getattr(profile, "hourly_cost_eur", None) or 15.0)
    full = max(float(cfg.get("heure_pleine", 1.0)) * hourly, 0.01)
    rate = dict(getattr(e, "rate_eur_h", {}) or {})
    p50 = float(rate.get("p50", 0.0))
    align = _clip(e.chance_12m / chance_top)
    renta = _clip(p50 / full)
    t1_weeks = float(archetype.get("T1", 12))
    time_fit = _clip(1 - e.hours_24_months / hours_avail)
    cap_fit = _clip(1 - float(archetype.get("C", 0)) / capital_max)
    speed = math.exp(-t1_weeks / 12)
    gate = getattr(e, "gate", None)
    gate = 1.0 if gate is None else float(gate)
    feas = (0.4 * time_fit + 0.3 * cap_fit + 0.3 * speed) * gate
    if e.excluded:
        feas = min(feas, 0.2)
    out = {"alignement": round(100 * align), "rentabilite": round(100 * renta), "faisabilite": round(100 * feas)}
    out["total"] = out["alignement"] + out["rentabilite"] + out["faisabilite"]
    out["au_dela_de_vos_limites"] = beyond
    out["pourquoi_alignement"] = f"chance de décoller en 12 mois : {_pct(e.chance_12m)} (100 = {_pct(chance_top)} ou plus)"
    out["pourquoi_rentabilite"] = (f"gain médian de {_eur_h(p50)} € par heure, pour une heure à {_eur_h(hourly)} € "
                                   f"(100 = votre heure payée) ; {_n(e.net_month_success)} €/mois si ça marche")
    out["pourquoi_faisabilite"] = (f"{_n(e.hours_24_months)} h sur 24 mois pour {_n(hours_avail)} h disponibles, "
                                   f"{_n(float(archetype.get('C', 0)))} € de capital pour {_n(capital_max)} €, "
                                   f"premiers revenus vers la semaine {t1_weeks:.0f}"
                                   + (f" ; porte × {gate_text(gate)} : {' ; '.join(gate_why)}" if gate < 1 else "")
                                   + (" ; écarté : " + " ; ".join(r for r in reasons if r not in gate_why)
                                      if e.excluded else ""))
    return out


HEURE_COURT = {"oui": "paie votre heure", "cas favorable seulement": "paie votre heure au mieux"}


def render_modeles(rows: list[dict[str, Any]], head: str = "") -> str:
    """Notes des modèles, dans l'ordre du classement des initiatives : deux lignes courtes par modèle."""
    def wrap(text: str, indent: str = "") -> list[str]:
        return textwrap.wrap(text, 60, initial_indent=indent, subsequent_indent=indent) or [indent]

    lines = wrap(head) if head else []
    lines += wrap("Notes sur 100 : alignement · rentabilité · faisabilité. "
                  "Rentabilité 100 = le gain médian paie votre heure.")
    for r in rows:
        name = r.get("libelle") or r.get("modele", "")
        lines.append("")
        lines += wrap(f"{r['rang']}. {name}" if r.get("rang") else name)
        if r.get("ecarte") and not r.get("total"):
            lines += wrap(r["pourquoi_faisabilite"], "   ")
            continue
        tags = [HEURE_COURT.get(r.get("couvre_votre_heure", ""), "")]
        tags += ["au-delà de vos limites" if r.get("au_dela_de_vos_limites") else "", "écarté" if r.get("ecarte") else ""]
        lines.append(f"   {r['alignement']} · {r['rentabilite']} · {r['faisabilite']}"
                     + "".join(f" · {t}" for t in tags if t))
    return "\n".join(lines)


# ------------------------------------------------------------------ produits du magasin (assortiment)

SOURCING = {"fes": 1.0, "maroc": 0.85, "casablanca": 0.75, "import": 0.45}
RISK_PENALTY = {"contrefaçon": 0.6, "cosmétique": 0.35, "alimentaire": 0.35, "jouet": 0.2, "émail": 0.15}
ROLE_FIT = {"magasin": 1.0, "saison": 1.0, "pros": 1.0, "en_ligne": 0.6, "vision": 0.0}
BUY_INTENTS = {"prix", "magasin", "en_ligne", "cadeau", "gros"}


def _penalty(risks: list[str], table: dict[str, float]) -> float:
    return _clip(sum(v for k, v in table.items() if any(k in r for r in risks)))


def concept_scores(row: dict[str, Any], family: dict[str, Any], live_seasons: set[str] | None = None) -> dict[str, Any]:
    """Scores d'un produit de l'assortiment, à partir du relevé et des hypothèses de sa famille.

    La demande à Fès est `niveau_demande_fes` quand il existe : un produit que Fès fabrique (zellige,
    poterie) est cherché pour sa provenance, ce n'est pas une demande d'acheteurs du magasin.
    """
    fes = row.get("niveau_demande_fes", row["niveau_fes"]) / 3
    nat, casa = row["niveau_maroc"] / 3, row["niveau_casablanca"] / 3
    intent = 1.0 if BUY_INTENTS & set(row.get("intentions", [])) else 0.0
    role = family.get("role", "magasin")
    season = bool(live_seasons and set(row.get("saisons", [])) & live_seasons)
    align = 0.45 * fes + 0.2 * nat + 0.15 * casa + 0.1 * intent + 0.1 * ROLE_FIT.get(role, 0.5) + (0.1 if season else 0)
    marge, ticket = float(family.get("marge", 0.45)), float(family.get("ticket", 100))
    volume = max(fes, nat, casa)
    renta = 0.5 * _clip(marge / 0.55) + 0.25 * _clip(ticket / 250) + 0.25 * volume
    risks = row.get("risques", [])
    pen = _penalty(risks, RISK_PENALTY) + (0.2 if family.get("fragile") else 0)
    feas = 0.6 * SOURCING.get(family.get("sourcing", "casablanca"), 0.7) + 0.4 * _clip(1 - pen)
    why_a = [f"Fès {row['fes']}" + (" (fabriqué à Fès : provenance)" if row.get("niveau_demande_fes", row["niveau_fes"])
                                    < row["niveau_fes"] else ""),
             f"Maroc {row['maroc']}", f"Casablanca {row['casablanca']}"]
    if season:
        why_a.append("saison en cours ou à commander")
    return {
        "alignement": round(100 * _clip(align)), "rentabilite": round(100 * _clip(renta)), "faisabilite": round(100 * _clip(feas)),
        "pourquoi_alignement": " · ".join(why_a),
        "pourquoi_rentabilite": f"marge visée {_pct(marge)}, panier ≈ {_n(ticket)} DH (hypothèses de la famille)",
        "pourquoi_faisabilite": (f"marchandise achetée {SOURCING_LABEL.get(family.get('sourcing', 'casablanca'), family.get('sourcing', ''))}"
                                 + (", fragile" if family.get("fragile") else "")
                                 + (f" ; à vérifier : {', '.join(risks)}" if risks else "")),
    }


# ------------------------------------------------------------------ produits du radar e-commerce

def product_scores(row: dict[str, Any], cfg: dict[str, Any] | None = None) -> dict[str, Any]:
    """Scores d'un produit du radar produits, pour le vendre en ligne à Fès.

    L'absence à Fès ne compte que si le produit est cherché à Casablanca : sans demande nulle part,
    « pas à Fès » ne dit rien. Fès non mesuré (Google ne dit rien de Fès) n'est pas une absence :
    l'écart ne compte pas. Un produit qu'aucun motif ne reconnaît (ni famille du magasin, ni
    risque) n'a pas 100 en faisabilité : sa catégorie est inconnue, il est à vérifier.
    `cfg` : le contenu de config/scores.toml, à charger une fois pour tout un tableau.
    """
    cfg = (cfg if cfg is not None else load_config()).get("produits", {})
    casa, fes = row.get("niveau_casablanca", 0) / 3, row.get("niveau_fes", 0) / 3
    cites = _clip(row.get("citations", 0) / 3)
    measured = row.get("mesure_fes", True)
    gap = (1 - fes) if casa > 0 and measured else 0.0
    align = 0.4 * casa + 0.25 * gap + 0.35 * cites
    risks = row.get("risques", "")
    margins = cfg.get("marge_par_risque", {})
    marge = min([float(v) for k, v in margins.items() if k in risks] or [float(cfg.get("marge_defaut", 0.4))])
    renta = 0.7 * _clip(marge / 0.5) + 0.3 * cites
    penalties = {k: float(v) for k, v in cfg.get("penalite_par_risque", {}).items()}
    feas = _clip(1 - sum(v for k, v in penalties.items() if k in risks))
    known = bool(risks) or bool(row.get("famille")) or "famille" not in row
    if not known:
        feas = min(feas, float(cfg.get("faisabilite_inconnue", 0.5)))
    if risks:
        why_f = "à vérifier : " + risks
    elif not known:
        why_f = "catégorie inconnue, à vérifier"
    else:
        why_f = "aucun risque repéré"
    return {
        "alignement": round(100 * _clip(align)), "rentabilite": round(100 * _clip(renta)), "faisabilite": round(100 * feas),
        "pourquoi_alignement": (f"Casablanca {row.get('casablanca')}, Fès {row.get('fes') if measured else 'non mesuré'}, "
                                f"cité {row.get('citations', 0)} fois"),
        "pourquoi_rentabilite": f"marge supposée {_pct(marge)} pour ce type de produit",
        "pourquoi_faisabilite": why_f,
    }


def render(rows: list[dict[str, Any]], name_key: str) -> str:
    lines = [f"{'':34} {'alignement':>10} {'rentabilité':>11} {'faisabilité':>11}"]
    for r in rows:
        lines.append(f"{str(r[name_key])[:34]:34} {r['alignement']:>10} {r['rentabilite']:>11} {r['faisabilite']:>11}")
    return "\n".join(lines)
