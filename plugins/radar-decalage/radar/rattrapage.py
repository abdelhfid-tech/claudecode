"""Rattrapage des relevés manqués : un lundi raté est repris, une seule fois dans la semaine.

Lancé chaque jour par le cron, juste après la collecte quotidienne (le lundi, avant la détection).

Une source hebdomadaire est reprise si elle n'a aucun relevé complet depuis le lundi 04:23, et
seulement si :
- elle n'a pas déjà été essayée aujourd'hui (un site qui n'a pas répondu n'est pas relancé le jour même) ;
- elle n'a pas déjà été reprise cette semaine : une seule reprise par semaine, la suivante attend le
  relevé du lundi ;
- aucun des sites qu'elle interroge n'a refusé depuis lundi (403, 429, page anti-robot), d'après le
  journal d'exécution et l'état des fiches en direct. Un site qui a refusé n'est jamais relancé.

Une source quotidienne est reprise le jour même si sa collecte du matin a été annulée (une autre
collecte tenait le verrou) : rien n'avait été envoyé.
"""

from __future__ import annotations

import argparse
import re
from datetime import date, datetime, timedelta, timezone
from typing import Any, Iterable

ATTENTE_MIN = 30   # minutes d'attente du verrou si une autre collecte tourne
REFUS_TEXTE = re.compile(r"\b(403|429)\b|anti-robot|refus")


def debut_de_semaine(today: date | datetime) -> date:
    """Le lundi du dernier relevé hebdomadaire prévu (04:23 UTC) : celui de la semaine passée avant l'heure."""
    from . import health

    now = health.instant(today)
    lundi = health.monday(now.date())
    if now < datetime.combine(lundi, health.DUE_TIME["weekly"], tzinfo=timezone.utc):
        lundi -= timedelta(days=7)
    return lundi


def plan(entries: Iterable[dict[str, Any]], today: date | datetime, cadences: dict[str, str],
         day_threshold: float = 0.9, hosts: dict[str, set[str]] | None = None,
         refus: dict[str, str] | None = None) -> tuple[list[str], dict[str, str]]:
    """(sources à reprendre aujourd'hui dans l'ordre du registre, {source retenue : raison}).

    `hosts` : {source : sites qu'elle interroge} (par défaut, les sites connus de chaque collecteur) ;
    `refus` : {site : jour ISO du refus} venus d'ailleurs que le journal (fiches en direct)."""
    from . import health
    from .storage import refus_depuis

    entries = list(entries)
    day = health.instant(today).date()
    jour = day.isoformat()
    lundi = debut_de_semaine(today)
    since = lundi.isoformat()
    refused = refus_depuis(entries, lundi)
    for host, when in (refus or {}).items():
        if when >= since and when > refused.get(host, ""):
            refused[host] = when
    if hosts is None:
        from .collectors import REGISTRY

        hosts = {cls.name: set(getattr(cls, "hosts", ())) for cls in REGISTRY}

    mine: dict[str, list[dict[str, Any]]] = {}
    for e in entries:
        mine.setdefault(e.get("source", ""), []).append(e)
        when = str(e.get("ts", ""))[:10]
        # Ligne sans site noté (journal ancien ou abrégé) : un refus dans le texte des erreurs vaut pour
        # tous les sites de la source.
        if when >= since and any(REFUS_TEXTE.search(str(err)) for err in e.get("errors") or []):
            for host in hosts.get(e.get("source", ""), set()):
                if when > refused.get(host, ""):
                    refused[host] = when

    due: list[str] = []
    held: dict[str, str] = {}
    for source, cadence in cadences.items():
        runs = mine.get(source, [])
        if cadence == "weekly":
            week = [e for e in runs if str(e.get("ts", ""))[:10] >= since]
            ok = sum(health.units(e)[0] for e in week)
            total = sum(health.units(e)[1] for e in week)
            if any(health.complete(e, day_threshold) for e in week) or (total and ok / total >= day_threshold):
                continue
            tried = [e for e in week if not e.get("annulee")]
        elif cadence == "daily":
            today_runs = [e for e in runs if str(e.get("ts", ""))[:10] == jour]
            # Seulement une collecte du jour annulée, jamais reprise depuis : rien n'a été envoyé.
            if not today_runs or not all(e.get("annulee") for e in today_runs):
                continue
            tried = []
        else:
            continue
        if any(str(e.get("ts", ""))[:10] == jour for e in tried):
            held[source] = "déjà essayé aujourd'hui : nouvel essai demain"
            continue
        # Une reprise cette semaine (ligne marquée, ou un essai un autre jour que le lundi du relevé).
        repris = [e for e in tried if e.get("rattrapage") or str(e.get("ts", ""))[:10] > since]
        if repris:
            held[source] = (f"déjà repris le {str(repris[-1].get('ts', ''))[:10]} : "
                            f"prochain essai au relevé de lundi")
            continue
        blocked = sorted((when, h) for h, when in refused.items() if h in hosts.get(source, set()))
        if cadence == "daily":
            blocked = [(when, h) for when, h in blocked if when == jour]
        if blocked:
            when, host = blocked[-1]
            suite = "demain" if cadence == "daily" else "le relevé de lundi"
            held[source] = f"{host} a refusé le {when} : pas de relance avant {suite}"
            continue
        due.append(source)
    return due, held


def due_sources(entries: Iterable[dict[str, Any]], today: date | datetime, cadences: dict[str, str],
                day_threshold: float = 0.9, hosts: dict[str, set[str]] | None = None,
                refus: dict[str, str] | None = None) -> list[str]:
    """Sources à reprendre aujourd'hui, dans l'ordre du registre."""
    return plan(entries, today, cadences, day_threshold, hosts, refus)[0]


def sites_des_sources(entries: list[dict[str, Any]], sources_cfg: dict[str, Any]) -> dict[str, set[str]]:
    """{source : sites qu'elle interroge}, d'après ses réglages et les sites vus dans le journal."""
    from .collectors import REGISTRY

    out: dict[str, set[str]] = {}
    for cls in REGISTRY:
        try:
            out[cls.name] = set(cls().planned_hosts(sources_cfg.get(cls.name, {})))
        except Exception:   # un réglage illisible : les sites connus de la source suffisent
            out[cls.name] = set(getattr(cls, "hosts", ()))
    for e in entries:
        out.setdefault(e.get("source", ""), set()).update((e.get("http") or {}).keys())
    return out


def refus_des_fiches(data_dir) -> dict[str, str]:
    """{site : jour} des refus notés par les fiches en direct (fiche_etat.json), lu sans rien écrire :
    « refus_hotes » (gardé jusqu'au lundi suivant) et « refus » du jour (état écrit à l'ancienne)."""
    from .storage import load_json

    etat, _ = load_json(data_dir / "fiche_etat.json", {})
    if not isinstance(etat, dict):
        return {}
    out: dict[str, str] = {h: str(d) for h, d in (etat.get("refus_hotes") or {}).items() if isinstance(h, str)}
    if etat.get("refus") and isinstance(etat.get("jour"), str):
        for part in str(etat["refus"]).split(" ; "):
            host = part.split(" : ", 1)[0].strip()
            if host and etat["jour"] > out.get(host, ""):
                out[host] = etat["jour"]
    return out


def cmd_rattrapage(args: argparse.Namespace) -> int:
    from . import cli, health, paths, settings
    from .storage import RunLog

    now = datetime.now(timezone.utc)
    data_dir = paths.data_dir()
    entries = list(RunLog(data_dir).entries())
    cadences, _ = health.source_settings()
    sources_cfg = settings.load("sources").get("source", {})
    due, held = plan(entries, now, cadences, hosts=sites_des_sources(entries, sources_cfg),
                     refus=refus_des_fiches(data_dir))
    for source, why in held.items():
        print(f"Pas de reprise pour {source} : {why}.")
    if not due:
        # Des requêtes du magasin jamais relevées : les relevés sont faits, pas « à jour » (même phrase que health).
        magasin = cli._releve_du_magasin()
        trou = magasin[1] if magasin and magasin[0] else None
        if held:
            print("Rien à rattraper aujourd'hui.")
        else:
            print("Rien à rattraper : les relevés de la semaine sont " + ("faits." if trou else "à jour."))
        if trou:
            print(f"{health.libelle('autocomplete_assortiment')} : {trou}")
        return 0
    weekly = [s for s in due if cadences.get(s) == "weekly"]
    daily = [s for s in due if cadences.get(s) != "weekly"]
    verbe = "à reprendre" if args.dry_run else "repris maintenant"
    if weekly:
        print(f"Relevés de la semaine en retard, {verbe} : {', '.join(weekly)}")
    if daily:
        print(f"Relevés du jour annulés ce matin, {verbe} : {', '.join(daily)}")
    if args.dry_run:
        print("Rien n'est interrogé ni écrit : essai à blanc (--dry-run).")
        return 0
    return cli.cmd_collect(argparse.Namespace(only=",".join(due), cadence="weekly", zones=None, dry_run=False,
                                              attendre=ATTENTE_MIN, rattrapage=True))


def register(sub) -> None:
    r = sub.add_parser("rattrapage", help="reprendre les relevés manqués, une fois par semaine au plus "
                                          "(lancé chaque jour par le cron)")
    r.add_argument("--dry-run", action="store_true", help="montrer les sources à reprendre, sans rien interroger")
    r.set_defaults(func=cmd_rattrapage)
