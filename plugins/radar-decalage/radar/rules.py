"""Règles datées par pays : rails de paiement, plateformes, réglementation, fiscalité.

Elles vivent dans config/rules/*.toml (surchargeables dans workspace/config/rules/),
jamais dans le code. Ce module les charge, les contrôle et les traduit en portes.

Contrôle (« python -m radar rules ») : les erreurs de format bloquent (code 1) ; les fiches à relire
et les échéances proches sont des avertissements (code 0), regroupés pour rester lisibles sur téléphone.
Une fiche peut porter « revoir_le » (date) : le contrôle prévient 14 jours avant, puis chaque jour.
"""

from __future__ import annotations

import argparse
import re
from collections import Counter
from datetime import date
from typing import Any

from . import settings

KINDS = {"payments": "rail", "platforms": "platform", "regulatory": "rule"}

STATUSES = {
    "rail": {"oui", "non", "partiel", "non_verifie", "ferme"},
    "platform": {"oui", "non", "partiel", "non_verifie", "interdit"},
    "rule": {"autorise", "restreint", "interdit", "en_cours", "inconnu"},
}

# Valeur de porte (plan, module C) : 1 aucun verrou, 0,6 contournement simple,
# 0,3 contournement coûteux ou fait non vérifié, 0 bloqué.
GATE = {
    "oui": 1.0, "autorise": 1.0,
    "partiel": 0.6, "restreint": 0.6,
    "non_verifie": 0.3, "inconnu": 0.3, "en_cours": 0.3,
    "non": 0.0, "ferme": 0.0, "interdit": 0.0,
}

EVIDENCE = {"F", "F2", "E", "H"}
STALE_AFTER_DAYS = 120          # preuve F ou E
STALE_AFTER_DAYS_WEAK = 60      # preuve F2 ou H : relue plus tôt, ce qui étale aussi les relectures
WEAK_EVIDENCE = {"F2", "H"}
WARN_BEFORE_DAYS = 14           # « revoir_le » : prévenir deux semaines avant

# Statuts et pays en français, pour les raisons affichées.
STATUS_LABEL = {
    "oui": "ouvert", "non": "fermé", "partiel": "partiel", "non_verifie": "non vérifié", "ferme": "fermé",
    "interdit": "interdit", "autorise": "autorisé", "restreint": "restreint", "en_cours": "en cours",
    "inconnu": "inconnu",
}
ZONES = {
    "FR": ("France", "en France"), "MA": ("Maroc", "au Maroc"), "BE": ("Belgique", "en Belgique"),
    "CH": ("Suisse", "en Suisse"), "CA-QC": ("Québec", "au Québec"), "SN": ("Sénégal", "au Sénégal"),
    "CI": ("Côte d'Ivoire", "en Côte d'Ivoire"), "CM": ("Cameroun", "au Cameroun"), "CD": ("RD Congo", "en RD Congo"),
    "ML": ("Mali", "au Mali"), "DZ": ("Algérie", "en Algérie"), "TN": ("Tunisie", "en Tunisie"),
    "LU": ("Luxembourg", "au Luxembourg"), "IT": ("Italie", "en Italie"), "BJ": ("Bénin", "au Bénin"),
    "BF": ("Burkina Faso", "au Burkina Faso"), "GA": ("Gabon", "au Gabon"), "UE": ("Union européenne", "dans l'UE"),
}


def zone_name(code: str) -> str:
    return ZONES.get(code, (code, ""))[0]


def zone_in(code: str) -> str:
    """« au Maroc », « en France » ; « en XX » pour un code inconnu."""
    return ZONES.get(code, (code, f"en {code}"))[1]


def status_label(st: str) -> str:
    return STATUS_LABEL.get(st, st.replace("_", " "))


def glue(text: str) -> str:
    """Espaces insécables dans « 1 500 € », « 40 % », « 15 h » : à l'affichage, un nombre reste collé à son unité."""
    text = re.sub(r"(\d) (?=\d{3}\b)", "\\1\u00a0", text)
    return re.sub(r"(\d) (€|%|h\b|DH\b|jours\b)", "\\1\u00a0\\2", text)


def gate_text(g: float) -> str:
    """0.3 -> « 0,3 » ; 0.95 -> « 0,95 »."""
    return f"{g:.2f}".rstrip("0").rstrip(".").replace(".", ",")


def load_rules() -> dict[str, list[dict[str, Any]]]:
    out = {}
    for name, key in KINDS.items():
        out[name] = list(settings.load(f"rules/{name}").get(key, []))
    return out


def load_fiscal() -> dict[str, Any]:
    return settings.load("rules/fiscal")


def find(rules: dict[str, list[dict[str, Any]]], kind: str, rule_id: str) -> dict[str, Any] | None:
    for item in rules.get(kind, []):
        if item["id"] == rule_id:
            return item
    return None


def label(rules: dict[str, list[dict[str, Any]]], kind: str, rule_id: str, short: bool = False) -> str:
    """Nom lisible d'une règle : son libellé (rails, plateformes) ou sa catégorie (réglementation).
    short=True garde la partie avant la parenthèse (« Paddle » pour « Paddle (marchand officiel…) »)."""
    item = find(rules, kind, rule_id) or {}
    text = item.get("label") or item.get("category") or rule_id.replace("_", " ")
    if short:
        text = text.split(" (")[0]
    return text


def note(rules: dict[str, list[dict[str, Any]]], kind: str, rule_id: str, zone: str, limit: int = 90) -> str:
    """Première précision de la règle pour une zone, coupée pour rester lisible."""
    notes = (find(rules, kind, rule_id) or {}).get("notes", {})
    text = notes.get(zone, notes.get("ALL", "")) if isinstance(notes, dict) else ""
    text = text.split(" ; ")[0].strip()
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def status(rules: dict[str, list[dict[str, Any]]], kind: str, rule_id: str, zone: str) -> str:
    """Statut d'une règle dans une zone ; « inconnu » (ou « non_verifie ») si rien n'est écrit."""
    item = find(rules, kind, rule_id)
    default = "inconnu" if kind == "regulatory" else "non_verifie"
    if item is None:
        return default
    st = item.get("status", {})
    return st.get(zone, st.get("ALL", default))


def gate(rules: dict[str, list[dict[str, Any]]], kind: str, rule_id: str, zone: str) -> float:
    """Valeur de porte. Une règle peut fixer sa propre valeur par zone (champ « gate ») :
    une obligation de mention est « restreinte » sans retirer 40 % du revenu."""
    item = find(rules, kind, rule_id)
    override = (item or {}).get("gate", {})
    if zone in override or "ALL" in override:
        return float(override.get(zone, override.get("ALL")))
    return GATE[status(rules, kind, rule_id, zone)]


# ------------------------------------------------------------------ contrôle

def stale_after(evidence: str | None) -> int:
    return STALE_AFTER_DAYS_WEAK if evidence in WEAK_EVIDENCE else STALE_AFTER_DAYS


def _short(text: str, limit: int = 48) -> str:
    text = str(text)
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def constat(niveau: str, ou: str, nom: str, texte: str, as_of: date | None = None, quand: date | None = None) -> dict[str, Any]:
    """Un constat du contrôle. niveau : erreur (bloque), avertissement, a_relire (fiche ancienne), echeance."""
    return {"niveau": niveau, "ou": ou, "nom": _short(nom), "texte": texte, "as_of": as_of, "date": quand}


def date_checks(ou: str, nom: str, item: dict[str, Any], today: date, evidence: str | None) -> list[dict[str, Any]]:
    """Péremption (as_of trop ancien) et échéance (revoir_le proche ou passée) d'une fiche."""
    out = []
    as_of = item.get("as_of")
    days = stale_after(evidence)
    if isinstance(as_of, date) and (today - as_of).days > days:
        out.append(constat("a_relire", ou, nom, f"{ou} : vérifié le {as_of:%d/%m/%Y}, à relire (plus de {days} jours)",
                           as_of=as_of))
    due = item.get("revoir_le")
    if due is not None and not isinstance(due, date):
        out.append(constat("erreur", ou, nom, f"{ou} : « revoir_le » doit être une date (AAAA-MM-JJ)"))
    elif isinstance(due, date):
        left = (due - today).days
        if left <= 0:
            out.append(constat("echeance", ou, nom, f"{ou} : à revoir depuis le {due:%d/%m/%Y}", as_of=as_of, quand=due))
        elif left <= WARN_BEFORE_DAYS:
            out.append(constat("echeance", ou, nom, f"{ou} : à revoir le {due:%d/%m/%Y} (dans {left} jours)",
                               as_of=as_of, quand=due))
    return out


def constats(rules: dict[str, list[dict[str, Any]]], today: date) -> list[dict[str, Any]]:
    """Constats sur les rails, plateformes et règles (payments, platforms, regulatory)."""
    out = []
    for name, items in rules.items():
        kind = KINDS[name]
        seen = set()
        for item in items:
            rid = item.get("id", "?")
            where = f"{name}:{rid}"
            nom = item.get("label") or item.get("category") or rid
            if rid in seen:
                out.append(constat("erreur", where, nom, f"{where} : identifiant en double"))
            seen.add(rid)
            for field in ("as_of", "source", "evidence", "status"):
                if field not in item:
                    out.append(constat("erreur", where, nom, f"{where} : champ « {field} » manquant"))
            if item.get("evidence") not in EVIDENCE:
                out.append(constat("erreur", where, nom, f"{where} : niveau de preuve inconnu « {item.get('evidence')} »"))
            for zone, st in item.get("status", {}).items():
                if st not in STATUSES[kind]:
                    out.append(constat("erreur", where, nom, f"{where} : statut « {st} » invalide pour {zone}"))
            out += date_checks(where, nom, item, today, item.get("evidence"))
    return out


def check(rules: dict[str, list[dict[str, Any]]], today: date) -> list[str]:
    """Problèmes bloquants et avertissements (péremption, échéances), lisibles par un humain."""
    return [c["texte"] for c in constats(rules, today)]


def constats_fiscal(fiscal: dict[str, Any], today: date) -> list[dict[str, Any]]:
    """Statuts (regime) et contrôle des changes (exchange) de rules/fiscal.toml."""
    out = []
    for key in ("regime", "exchange"):
        seen = set()
        for item in fiscal.get(key, []):
            rid = item.get("id", "?")
            where = f"fiscal:{rid}"
            nom = item.get("label") or rid
            if rid in seen:
                out.append(constat("erreur", where, nom, f"{where} : identifiant en double"))
            seen.add(rid)
            for field in ("country", "label", "as_of", "source", "evidence"):
                if field not in item:
                    out.append(constat("erreur", where, nom, f"{where} : champ « {field} » manquant"))
            if item.get("evidence") not in EVIDENCE:
                out.append(constat("erreur", where, nom, f"{where} : niveau de preuve inconnu « {item.get('evidence')} »"))
            beyond = item.get("tax_au_dela")
            if beyond is not None:
                rate = beyond.get("taux") if isinstance(beyond, dict) else None
                if not isinstance(rate, (int, float)) or not 0 <= rate <= 1:
                    out.append(constat("erreur", where, nom, f"{where} : « tax_au_dela.taux » doit être entre 0 et 1"))
                if isinstance(beyond, dict) and beyond.get("preuve") not in EVIDENCE:
                    out.append(constat("erreur", where, nom, f"{where} : preuve de « tax_au_dela » inconnue"))
            out += date_checks(where, nom, item, today, item.get("evidence"))
    return out


def constats_archetypes(cfg: dict[str, Any], today: date) -> list[dict[str, Any]]:
    """Hypothèses des modèles (config/archetypes.toml) : date des hypothèses et champs de lecture."""
    from .incitations import ARCHETYPE_USAGES

    out = []
    as_of = cfg.get("as_of")
    if isinstance(as_of, date) and (today - as_of).days > STALE_AFTER_DAYS:
        out.append(constat("a_relire", "archetypes", "hypothèses des modèles",
                           f"archetypes : hypothèses du {as_of:%d/%m/%Y}, à recalibrer avec le journal des initiatives",
                           as_of=as_of))
    for name, a in cfg.get("archetype", {}).items():
        where = f"archetypes:{name}"
        missing = [f for f in ("libelle", "usage", "test") if f not in a]
        if missing:
            out.append(constat("avertissement", where, name, f"{where} : sans {', '.join(missing)}"))
        if "usage" in a and a["usage"] not in ARCHETYPE_USAGES:
            out.append(constat("erreur", where, name, f"{where} : usage « {a['usage']} » inconnu "
                                                      f"({', '.join(sorted(ARCHETYPE_USAGES))})"))
    return out


def _fiches(n: int) -> str:
    return f"{n} fiche vérifiée" if n == 1 else f"{n} fiches vérifiées"


def regrouper(items: list[dict[str, Any]], today: date, detail: bool = False) -> list[str]:
    """Sortie courte : erreurs d'abord, puis échéances, puis fiches à relire regroupées par date de vérification."""
    lines: list[str] = []
    errors = [c for c in items if c["niveau"] == "erreur"]
    if errors:
        lines.append(f"À corriger ({len(errors)}) :")
        lines += [f"- {c['texte']}" for c in errors]
    warnings = [c for c in items if c["niveau"] == "avertissement"]
    if warnings:
        lines.append(f"À compléter ({len(warnings)}) :")
        lines += [f"- {c['texte']}" for c in warnings]
    due = sorted((c for c in items if c["niveau"] == "echeance"), key=lambda c: (c["date"] or today, c["ou"]))
    if due:
        lines.append(f"Échéances ({len(due)}) :")
        for c in due:
            left = (c["date"] - today).days
            when = f"depuis le {c['date']:%d/%m/%Y}" if left <= 0 else f"le {c['date']:%d/%m/%Y}, dans {left} jours"
            lines.append(f"- {c['nom']} : à revoir {when}")
    stale = [c for c in items if c["niveau"] == "a_relire"]
    if stale:
        by_day = Counter(c["as_of"] for c in stale)
        for day, n in sorted(by_day.items(), key=lambda kv: (kv[0] or today)):
            shown = f"{day:%d/%m/%Y}" if isinstance(day, date) else "?"
            lines.append(f"{_fiches(n)} le {shown} : à relire.")
            if detail:
                lines += [f"- {c['nom']} ({c['ou']})" for c in stale if c["as_of"] == day]
        if not detail:
            lines.append("Liste : python -m radar rules --detail")
    return lines or ["Règles valides et à jour."]


def all_constats(today: date, rules: dict[str, Any] | None = None, fiscal: dict[str, Any] | None = None,
                 cfg: dict[str, Any] | None = None, items: list[dict[str, Any]] | None = None) -> list[dict[str, Any]]:
    """Tous les contrôles : règles, fiscalité, modèles, aides et freins."""
    from . import incitations

    rules = rules if rules is not None else load_rules()
    fiscal = fiscal if fiscal is not None else load_fiscal()
    cfg = cfg if cfg is not None else settings.load("archetypes")
    items = items if items is not None else incitations.load()
    return (constats(rules, today) + constats_fiscal(fiscal, today) + constats_archetypes(cfg, today)
            + incitations.constats(items, today))


def pour_le_plan(today: date, **sources: Any) -> dict[str, Any]:
    """Résumé pour le plan de la semaine : une ligne « Règles à relire : n » et les échéances proches.

    Rend {"a_relire": int, "echeances": [str], "erreurs": int, "phrase": str}. phrase est vide quand tout est à jour.
    sources : rules, fiscal, cfg, items, comme all_constats (sinon, les fichiers de config/).
    """
    items = all_constats(today, **sources)
    stale = sum(1 for c in items if c["niveau"] == "a_relire")
    due = [c for c in items if c["niveau"] == "echeance"]
    errors = sum(1 for c in items if c["niveau"] == "erreur")
    parts = []
    if stale:
        parts.append(f"Règles à relire : {stale}")
    if due:
        parts.append(f"Règles à revoir (échéance) : {len(due)}")
    if errors:
        parts.append(f"Erreurs dans les règles : {errors} (python -m radar rules)")
    echeances = [line[2:] for line in regrouper(due, today) if line.startswith("- ")]
    return {"a_relire": stale, "echeances": echeances, "erreurs": errors, "phrase": " ; ".join(parts)}


def register(sub) -> None:
    """Ajoute --detail à la commande « rules » (déclarée dans cli.build_parser)."""
    parser = getattr(sub, "choices", {}).get("rules")
    if parser is None:
        return
    try:
        parser.add_argument("--detail", action="store_true", help="lister chaque fiche à relire")
    except argparse.ArgumentError:
        pass  # option déjà déclarée ailleurs
