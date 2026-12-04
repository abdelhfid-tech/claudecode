"""Verrous : ce que la veille des pages officielles a vu changer, à relire avant de croire une règle.

Le collecteur « veille_verrous » relève chaque semaine les pages de config/veille.toml. Ce module
compare le dernier relevé de chaque page au précédent et à la règle liée (config/rules/) :
  - ouverture : un pays apparaît sur une liste de pays acceptés, ou quitte une liste de refus ;
  - fermeture : un pays quitte une liste de pays acceptés, ou entre sur une liste de refus ;
  - annonce   : un mot suivi apparaît sur une page d'actualités (Office des Changes) ;
  - à vérifier : la page et la règle se contredisent (la page cite le Maroc, la règle dit « non ») ;
  - forme     : un repère de la liste est introuvable, la page a changé de forme.
Rien n'est corrigé tout seul : chaque alerte dit quelle page relire et quelle règle revoir.

Commande : « radar verrous » (ajoutez --json pour la sortie brute).
Pour le plan de la semaine : pour_le_plan(store, today).
Pour « radar rules » : rappels() et par_regle(store, today).
"""

from __future__ import annotations

import argparse
import json
from datetime import date, datetime, timedelta, timezone
from typing import Any

from . import paths, settings
from .storage import RawStore

SOURCE = "veille_verrous"
KIND = "veille_page"
LATE_AFTER_DAYS = 15     # relevé hebdomadaire : au-delà, la page n'a pas été relue
HISTORY_DAYS = 400
LIST_LABELS = {"inclusion": "liste des pays acceptés", "exclusion": "liste des pays refusés", "annonces": "page d'actualités"}
# Statuts d'une règle qui contredisent ce que montre la page (voir contradictions()).
SAYS_CLOSED = {"non", "ferme", "interdit"}
SAYS_OPEN = {"oui"}


def load_config() -> dict[str, Any]:
    return settings.load("veille")


def history(store: RawStore, today: date | None = None, days: int = HISTORY_DAYS) -> dict[str, list[dict[str, Any]]]:
    """Relevés de chaque page, du plus ancien au plus récent (jusqu'à `today` compris)."""
    out: dict[str, list[dict[str, Any]]] = {}
    for d in store.days(SOURCE):
        if today is not None and (d > today or d < today - timedelta(days=days)):
            continue
        for r in store.read(SOURCE, d):
            if r.get("kind") == KIND and str(r.get("key", "")).startswith("page:"):
                out.setdefault(r["key"].split(":", 1)[1], []).append(r)
    for recs in out.values():
        recs.sort(key=lambda r: r["ts"])
    return out


def _quoted(words: list[str]) -> str:
    return ", ".join(f"« {w} »" for w in words)


def _moved(words: list[str], appeared: bool) -> str:
    """« « X » est apparu sur », « « X », « Y » sont apparus sur », « … a disparu de »…"""
    if appeared:
        return "est apparu sur" if len(words) == 1 else "sont apparus sur"
    return "a disparu de" if len(words) == 1 else "ont disparu de"


def _rule_text(refs: list[str], zone: str, rules_data: dict[str, Any] | None) -> str:
    parts = []
    for ref in refs:
        st = _rule_status(ref, zone, rules_data)
        parts.append(f"{ref}, {zone} = {st}" if st else ref)
    return f" Règle : {' ; '.join(parts)}." if parts else ""


def _rule_status(ref: str, zone: str, rules_data: dict[str, Any] | None) -> str | None:
    """Statut écrit dans la règle pour la zone, ou None (règle sans statut, comme la fiscalité)."""
    if not rules_data or ":" not in ref:
        return None
    kind, rid = ref.split(":", 1)
    for item in rules_data.get(kind, []):
        if item.get("id") == rid:
            st = item.get("status", {})
            return st.get(zone, st.get("ALL"))
    return None


def changes(previous: dict[str, Any], latest: dict[str, Any], rules_data: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    """Alertes nées entre deux relevés d'une même page.

    Si l'un des deux relevés n'a pas trouvé un repère de la liste, toute la page a été lue : les mots
    trouvés ne viennent pas forcément de la liste. Rien n'est comparé ; l'alerte « forme » suffit."""
    m0, m1 = previous.get("meta", {}), latest.get("meta", {})
    if m0.get("repere_manquant") is not None or m1.get("repere_manquant") is not None:
        return []
    liste, label, url = m1.get("liste", "inclusion"), m1.get("label", latest["key"]), m1.get("url", "")
    refs = list(m1.get("regles", []))
    where = f"la page {label} ({LIST_LABELS.get(liste, liste)})"
    out = []
    for zone in sorted(set(m0.get("presences", {})) & set(m1.get("presences", {}))):
        before, after = set(m0["presences"][zone]), set(m1["presences"][zone])
        if liste == "annonces":
            new = sorted(after - before)
            if new:
                out.append({"type": "annonce", "zone": zone, "mots": new,
                            "texte": f"Annonce à lire : {_quoted(new)} {_moved(new, True)} {where}.{_rule_text(refs, zone, None)} À relire : {url}"})
            continue
        if bool(before) == bool(after):
            continue
        appeared = bool(after)
        words = sorted(after or before)
        opening = appeared if liste == "inclusion" else not appeared
        verb = _moved(words, appeared)
        kind = "ouverture" if opening else "fermeture"
        out.append({"type": kind, "zone": zone, "mots": words,
                    "texte": f"{'Ouverture' if opening else 'Fermeture'} possible ({zone}) : {_quoted(words)} {verb} {where}."
                             f"{_rule_text(refs, zone, rules_data)} À relire : {url}"})
    if not out and liste != "annonces" and previous.get("value") != latest.get("value"):
        out.append({"type": "liste_modifiee", "zone": None, "mots": [],
                    "texte": f"La liste de la page {label} a changé, sans pays suivi touché : relire si besoin. {url}"})
    return out


def contradictions(latest: dict[str, Any], rules_data: dict[str, Any] | None) -> list[dict[str, Any]]:
    """Ce que la page montre et ce que la règle dit ne concordent pas (dernier relevé seul).

    Liste d'inclusion : pays cité mais règle « non », ou pays absent mais règle « oui ».
    Liste d'exclusion : pays refusé par la page mais règle qui ne dit pas « non ».
    Un statut « non vérifié » ou « partiel » d'une liste d'inclusion n'est pas contredit : il dépend
    souvent d'autre chose que la liste (versement, réseau étendu)."""
    m = latest.get("meta", {})
    liste = m.get("liste", "inclusion")
    if liste == "annonces" or not rules_data:
        return []
    out = []
    for zone, words in sorted(m.get("presences", {}).items()):
        for ref in m.get("regles", []):
            st = _rule_status(ref, zone, rules_data)
            if st is None:
                continue
            if liste == "inclusion" and words and st in SAYS_CLOSED:
                text = f"la page {m.get('label')} cite {zone} ({_quoted(words)}) alors que la règle {ref} dit « {st} »"
            elif liste == "inclusion" and not words and st in SAYS_OPEN:
                text = f"la page {m.get('label')} ne cite pas {zone} alors que la règle {ref} dit « {st} »"
            elif liste == "exclusion" and words and st not in SAYS_CLOSED:
                text = f"la page {m.get('label')} refuse {zone} ({_quoted(words)}) alors que la règle {ref} dit « {st} »"
            else:
                continue
            out.append({"type": "a_verifier", "zone": zone, "mots": list(words),
                        "texte": f"À vérifier : {text}. Relire la page et corriger la règle : {m.get('url', '')}"})
    return out


def _form_alert(latest: dict[str, Any]) -> list[dict[str, Any]]:
    m = latest.get("meta", {})
    if m.get("repere_manquant") is None:
        return []
    return [{"type": "forme", "zone": None, "mots": [],
             "texte": f"La page {m.get('label')} a changé de forme (repère « {m['repere_manquant']} » introuvable) : "
                      f"relire la page et les repères de config/veille.toml. {m.get('url', '')}"}]


def _unchanged_since(recs: list[dict[str, Any]]) -> tuple[str, int]:
    """Date du premier relevé identique au dernier, et nombre de relevés identiques de suite."""
    last = recs[-1]["value"]
    n, since = 0, recs[-1]["ts"]
    for r in reversed(recs):
        if r["value"] != last:
            break
        n, since = n + 1, r["ts"]
    return since[:10], n


def state(store: RawStore, today: date, cfg: dict[str, Any] | None = None,
          rules_data: dict[str, Any] | None = None) -> dict[str, Any]:
    """Alertes et état de chaque page suivie, au jour `today`."""
    cfg = cfg if cfg is not None else load_config()
    if rules_data is None:
        from . import rules
        rules_data = rules.load_rules()
    hist = history(store, today)
    alerts: list[dict[str, Any]] = []
    pages = []
    for page in cfg.get("page", []):
        if not page.get("enabled", True):
            continue
        pid = page["id"]
        recs = hist.get(pid, [])
        row: dict[str, Any] = {"id": pid, "label": page.get("label", pid), "url": page["url"],
                               "liste": page.get("liste", "inclusion"), "regles": list(page.get("regles", [])),
                               "releves": len(recs), "dernier": None, "presences": {}, "statut": "jamais relevée"}
        if recs:
            latest = recs[-1]
            row["dernier"] = latest["ts"][:10]
            row["presences"] = latest["meta"].get("presences", {})
            since, n = _unchanged_since(recs)
            row["inchangee_depuis"], row["releves_identiques"] = since, n
            if len(recs) == 1:
                row["statut"] = f"un seul relevé ({row['dernier']})"
            elif n > 1:
                row["statut"] = f"inchangée depuis le {since} ({n} relevés)"
            else:
                row["statut"] = f"modifiée le {row['dernier']}"
            late = (today - date.fromisoformat(row["dernier"])).days
            if late > LATE_AFTER_DAYS:
                row["statut"] += f" ; pas de relevé réussi depuis {late} jours"
            moved = changes(recs[-2], latest, rules_data) if len(recs) > 1 else []
            # Une ouverture ou une fermeture cite déjà la règle : pas de second message pour la même zone.
            # Repère introuvable : la page entière a été lue, pas de contradiction tirée de ses mots.
            seen_zones = {a["zone"] for a in moved if a["zone"]}
            doubtful = latest["meta"].get("repere_manquant") is not None
            found = moved + _form_alert(latest) + ([] if doubtful else [
                a for a in contradictions(latest, rules_data) if a["zone"] not in seen_zones])
            for a in found:
                a.update({"page": pid, "date": row["dernier"], "url": page["url"], "regles": row["regles"]})
            alerts += found
        pages.append(row)
    order = {"fermeture": 0, "ouverture": 1, "a_verifier": 2, "annonce": 3, "forme": 4, "liste_modifiee": 5}
    alerts.sort(key=lambda a: (order.get(a["type"], 9), a["page"], a.get("zone") or ""))
    last = max((p["dernier"] for p in pages if p["dernier"]), default=None)
    return {"dernier_releve": last, "alertes": alerts, "pages": pages, "a_la_main": rappels(cfg)}


def rappels(cfg: dict[str, Any] | None = None) -> list[str]:
    """Verrous sans relevé automatique, à relire à la main (pour « radar rules » et le plan)."""
    cfg = cfg if cfg is not None else load_config()
    return [f"{', '.join(item.get('regles', [])) or item.get('id')} : {item.get('raison', '')}"
            for item in cfg.get("a_la_main", [])]


def par_regle(store: RawStore, today: date, cfg: dict[str, Any] | None = None) -> dict[str, dict[str, Any]]:
    """Pour « radar rules » : par règle liée (« payments:stripe »), page suivie, date du dernier
    relevé, date depuis laquelle la page est inchangée et nombre d'alertes. Une règle dont la page
    est relue chaque semaine sans changement peut garder un avertissement de péremption plus doux."""
    st = state(store, today, cfg, rules_data={})
    counts: dict[str, int] = {}
    for a in st["alertes"]:
        counts[a["page"]] = counts.get(a["page"], 0) + 1
    out: dict[str, dict[str, Any]] = {}
    for p in st["pages"]:
        for ref in p["regles"]:
            out[ref] = {"page": p["id"], "dernier_releve": p["dernier"], "inchangee_depuis": p.get("inchangee_depuis"),
                        "releves_identiques": p.get("releves_identiques", 0), "alertes": counts.get(p["id"], 0)}
    return out


def pour_le_plan(store: RawStore, today: date, cfg: dict[str, Any] | None = None) -> dict[str, Any]:
    """Ligne « Verrous » du plan de la semaine (fonction pure : lit les relevés, n'écrit rien).

    Renvoie {"dernier_releve": "AAAA-MM-JJ" ou None, "alertes": [phrases], "pages_suivies": n,
    "pages_sans_releve_recent": [libellés], "a_relire_a_la_main": [phrases]}. Les alertes
    « liste modifiée » (sans pays touché) ne sont pas reprises : trop peu utiles pour le lundi."""
    st = state(store, today, cfg)
    late = [p["label"] for p in st["pages"]
            if not p["dernier"] or (today - date.fromisoformat(p["dernier"])).days > LATE_AFTER_DAYS]
    return {"dernier_releve": st["dernier_releve"],
            "alertes": [a["texte"] for a in st["alertes"] if a["type"] != "liste_modifiee"],
            "pages_suivies": len(st["pages"]), "pages_sans_releve_recent": late,
            "a_relire_a_la_main": st["a_la_main"]}


def render(st: dict[str, Any]) -> str:
    if not st["dernier_releve"]:
        lines = ["Aucun relevé de la veille des verrous.",
                 "La source « veille_verrous » est coupée par défaut : mettez enabled = true dans",
                 "<espace>/config/sources.toml ([source.veille_verrous]), puis lancez",
                 "« collect --only veille_verrous ». Elle tourne ensuite chaque lundi."]
    else:
        lines = [f"Veille des verrous, dernier relevé le {st['dernier_releve']}"]
        if st["alertes"]:
            lines.append("À relire :")
            lines += [f"  - {a['texte']}" for a in st["alertes"]]
        else:
            lines.append("Aucun changement ni contradiction avec les règles.")
        lines.append("Pages suivies :")
        for p in st["pages"]:
            seen = ", ".join(z for z, w in sorted(p["presences"].items()) if w) or "aucun pays suivi"
            lines.append(f"  {p['label'][:30]:30} {p['statut']}")
            if p["dernier"] and p["liste"] != "annonces":
                lines.append(f"  {'':30} cités : {seen}")
    if st["a_la_main"]:
        lines.append("À relire à la main (pas de relevé automatique) :")
        lines += [f"  - {t}" for t in st["a_la_main"]]
    return "\n".join(lines)


def cmd_verrous(args: argparse.Namespace) -> int:
    today = datetime.now(timezone.utc).date()
    st = state(RawStore(paths.data_dir()), today)
    if args.json:
        print(json.dumps(st, ensure_ascii=False, indent=1))
    else:
        print(render(st))
    return 0


def register(sub) -> None:
    p = sub.add_parser("verrous", help="pages de verrous (paiement, plateformes) : ouvertures et fermetures à relire")
    p.add_argument("--json", action="store_true")
    p.set_defaults(func=cmd_verrous)
