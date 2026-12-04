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
from typing import Any

from . import settings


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


def _log_scale(value: float, top: float) -> float:
    return _clip(math.log10(1 + max(value, 0)) / math.log10(1 + top))


# ------------------------------------------------------------------ modèles d'activité

def archetype_scores(e: Any, archetype: dict[str, Any], profile: Any, cfg: dict[str, Any] | None = None) -> dict[str, Any]:
    """Scores d'un modèle d'activité, à partir de l'évaluation du radar (scénario et cellule compris)."""
    cfg = (cfg if cfg is not None else load_config()).get("modeles", {})
    chance_top = float(cfg.get("chance_pleine", 0.35))
    align = _clip(e.chance_12m / chance_top)
    net_top, e24_top = float(cfg.get("net_mois_plein", 5000)), float(cfg.get("moyenne_24_pleine", 30000))
    renta = 0.5 * _log_scale(e.net_month_success, net_top) + 0.5 * _log_scale(e.e24_eur_p50, e24_top)
    hours_avail = max(float(getattr(profile, "hours_per_week", 10)) * 104, 1.0)
    capital_max = max(float(getattr(profile, "max_capital_eur", 1000)), 1.0)
    t1_weeks = float(archetype.get("T1", 12))
    time_fit = _clip(1 - e.hours_24_months / hours_avail)
    cap_fit = _clip(1 - float(archetype.get("C", 0)) / capital_max)
    speed = math.exp(-t1_weeks / 12)
    feas = 0.4 * time_fit + 0.3 * cap_fit + 0.3 * speed
    if e.excluded:
        feas = min(feas, 0.2)
    return {
        "alignement": round(100 * align), "rentabilite": round(100 * renta), "faisabilite": round(100 * feas),
        "pourquoi_alignement": f"chance de décoller en 12 mois : {_pct(e.chance_12m)} (100 = {_pct(chance_top)} ou plus)",
        "pourquoi_rentabilite": f"{_n(e.net_month_success)} €/mois si ça marche, {_n(e.e24_eur_p50)} € en moyenne sur 24 mois, échecs compris",
        "pourquoi_faisabilite": (f"{_n(e.hours_24_months)} h sur 24 mois pour {_n(hours_avail)} h disponibles, "
                                 f"{_n(float(archetype.get('C', 0)))} € de capital pour {_n(capital_max)} €, "
                                 f"premiers revenus vers la semaine {t1_weeks:.0f}")
                                + (" ; écarté dans ce scénario" if e.excluded else ""),
    }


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
    « pas à Fès » ne dit rien. Un produit qu'aucun motif ne reconnaît (ni famille du magasin, ni
    risque) n'a pas 100 en faisabilité : sa catégorie est inconnue, il est à vérifier.
    `cfg` : le contenu de config/scores.toml, à charger une fois pour tout un tableau.
    """
    cfg = (cfg if cfg is not None else load_config()).get("produits", {})
    casa, fes = row.get("niveau_casablanca", 0) / 3, row.get("niveau_fes", 0) / 3
    cites = _clip(row.get("citations", 0) / 3)
    gap = (1 - fes) if casa > 0 else 0.0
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
        "pourquoi_alignement": f"Casablanca {row.get('casablanca')}, Fès {row.get('fes')}, cité {row.get('citations', 0)} fois",
        "pourquoi_rentabilite": f"marge supposée {_pct(marge)} pour ce type de produit",
        "pourquoi_faisabilite": why_f,
    }


def render(rows: list[dict[str, Any]], name_key: str) -> str:
    lines = [f"{'':34} {'alignement':>10} {'rentabilité':>11} {'faisabilité':>11}"]
    for r in rows:
        lines.append(f"{str(r[name_key])[:34]:34} {r['alignement']:>10} {r['rentabilite']:>11} {r['faisabilite']:>11}")
    return "\n".join(lines)
