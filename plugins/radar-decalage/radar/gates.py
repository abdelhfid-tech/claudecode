"""Module C : portes d'une initiative, côté acheteur et côté vendeur.

Les portes sont appliquées une seule fois, ici, et multiplient le reste du score :
0 bloqué, 0,3 contournement coûteux ou fait non vérifié, 0,6 contournement simple, 1 aucun verrou.
Le pays du vendeur compte autant que celui de l'acheteur : un résident marocain qui
vend en euros à des clients français n'a pas les mêmes rails qu'une entité française.

Les raisons sont écrites en français lisible : libellé de la règle, pays, statut, précision utile
et effet sur le score (« Paiement : Paddle, vendeur au Maroc : non vérifié (…) : score × 0,3 »).
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from . import rules as rules_mod


@dataclass
class InitiativeSpec:
    """Ce dont une initiative a besoin pour exister (fourni par l'archétype et le brief)."""
    rails: list[str]                                    # rails acceptables : il en faut un d'ouvert
    platforms_seller: list[str] = field(default_factory=list)  # programmes requis côté vendeur (ex. TikTok Shop)
    platforms_buyer: list[str] = field(default_factory=list)   # plateformes requises côté acheteur
    regulatory: list[str] = field(default_factory=list)        # catégories réglementées touchées, côté acheteur
    regulatory_seller: list[str] = field(default_factory=list)  # règles qui dépendent du pays du vendeur
    targets_minors: bool = False


@dataclass
class GateResult:
    value: float
    parts: dict[str, float]
    reasons: list[str]
    excluded: bool = False


def _reason(head: str, rules: dict[str, Any], kind: str, rid: str, zone: str, g: float) -> str:
    """« <tête> : <statut> (<précision>) : score × 0,3 »."""
    st = rules_mod.status_label(rules_mod.status(rules, kind, rid, zone))
    extra = rules_mod.note(rules, kind, rid, zone)
    effect = "bloqué" if g == 0 else f"score × {rules_mod.gate_text(g)}"
    return f"{head} : {st}" + (f" ({extra})" if extra else "") + f" : {effect}"


def _targets(rule: dict[str, Any] | None, buyer_zone: str) -> bool:
    """Une règle avec « buyer_zones » ne vise que les clients de ces pays."""
    return not (rule and rule.get("buyer_zones") and buyer_zone not in rule["buyer_zones"])


def evaluate(spec: InitiativeSpec, buyer_zone: str, seller_zone: str,
             rules: dict[str, list[dict[str, Any]]] | None = None) -> GateResult:
    rules = rules if rules is not None else rules_mod.load_rules()
    parts: dict[str, float] = {}
    reasons: list[str] = []

    # Exclusions éthiques et réglementaires : pas de score du tout.
    for rid in spec.regulatory:
        rule = rules_mod.find(rules, "regulatory", rid)
        if rule and rule.get("exclude_initiatives"):
            return GateResult(0.0, {}, [f"catégorie exclue par défaut : {rule['category']}"], excluded=True)
    if spec.targets_minors:
        return GateResult(0.0, {}, ["initiative visant des mineurs : exclue par défaut"], excluded=True)

    # Rail de paiement : le meilleur rail ouvert dans le pays du vendeur.
    best_rail, best = None, 0.0
    for rail in spec.rails:
        g = rules_mod.gate(rules, "payments", rail, seller_zone)
        if g > best:
            best_rail, best = rail, g
    parts["paiement"] = best
    if best_rail is None:
        names = ", ".join(rules_mod.label(rules, "payments", r, short=True) for r in spec.rails)
        reasons.append(f"Paiement : aucun moyen d'encaisser ouvert pour un vendeur {rules_mod.zone_in(seller_zone)}"
                       f" ({names}) : bloqué")
    elif best < 1.0:
        head = f"Paiement : {rules_mod.label(rules, 'payments', best_rail, short=True)}, vendeur {rules_mod.zone_in(seller_zone)}"
        reasons.append(_reason(head, rules, "payments", best_rail, seller_zone, best))

    # Plateformes.
    for pid in spec.platforms_seller:
        g = rules_mod.gate(rules, "platforms", pid, seller_zone)
        parts[f"plateforme vendeur {pid}"] = g
        if g < 1.0:
            head = f"Plateforme : {rules_mod.label(rules, 'platforms', pid, short=True)}, vendeur {rules_mod.zone_in(seller_zone)}"
            reasons.append(_reason(head, rules, "platforms", pid, seller_zone, g))
    for pid in spec.platforms_buyer:
        g = rules_mod.gate(rules, "platforms", pid, buyer_zone)
        parts[f"plateforme acheteur {pid}"] = g
        if g < 1.0:
            head = f"Plateforme : {rules_mod.label(rules, 'platforms', pid, short=True)}, clients {rules_mod.zone_in(buyer_zone)}"
            reasons.append(_reason(head, rules, "platforms", pid, buyer_zone, g))

    # Réglementation, côté acheteur puis côté vendeur. Une règle limitée à certains publics
    # (« buyer_zones ») ne s'applique pas ailleurs : une loi française ne vise pas des clients marocains.
    for rid in spec.regulatory:
        if not _targets(rules_mod.find(rules, "regulatory", rid), buyer_zone):
            continue
        g = rules_mod.gate(rules, "regulatory", rid, buyer_zone)
        parts[f"réglementation {rid}"] = g
        if g < 1.0:
            head = f"Règle : {rules_mod.label(rules, 'regulatory', rid)}, clients {rules_mod.zone_in(buyer_zone)}"
            reasons.append(_reason(head, rules, "regulatory", rid, buyer_zone, g))
    for rid in spec.regulatory_seller:
        if not _targets(rules_mod.find(rules, "regulatory", rid), buyer_zone):
            continue  # la règle ne vise pas ce public
        g = rules_mod.gate(rules, "regulatory", rid, seller_zone)
        parts[f"réglementation vendeur {rid}"] = g
        if g < 1.0:
            head = f"Règle : {rules_mod.label(rules, 'regulatory', rid)}, vendeur {rules_mod.zone_in(seller_zone)}"
            reasons.append(_reason(head, rules, "regulatory", rid, seller_zone, g))

    value = 1.0
    for g in parts.values():
        value *= g
    return GateResult(round(value, 4), parts, reasons)
