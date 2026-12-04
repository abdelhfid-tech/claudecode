"""Liaison avec les flux n8n : un message d'essai, et l'envoi d'un plan déjà calculé.

  radar liaison                  message d'essai au flux « contenu réactif » (RADAR_N8N_WEBHOOK)
  radar liaison --semaine        message d'essai au flux « plan de la semaine » (RADAR_N8N_SEMAINE_WEBHOOK)
  radar envoyer-plan plan.json   envoie un plan calculé par « semaine --json » au flux du lundi ;
                                 --resume FICHIER ajoute un résumé, envoyé en premier message
                                 (l'agent de la Claude Console s'en sert)

Un flux qui reçoit un essai répond « Liaison OK » sur Telegram, sans appeler Claude et sans
marquer de candidat comme envoyé. Le jeton est lu dans RADAR_N8N_TOKEN (en-tête X-Radar-Token).
Codes de sortie : 0 si n8n a accepté, 1 si l'envoi a échoué, 2 si l'adresse ou le fichier manque.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from . import reactive

WEBHOOKS = {"reactif": "RADAR_N8N_WEBHOOK", "semaine": "RADAR_N8N_SEMAINE_WEBHOOK"}
RESUME_MAX = 3000   # caractères : le résumé tient dans un message Telegram


def test_body(flux: str, now: datetime) -> dict[str, Any]:
    """Charge d'essai : reconnue par les deux flux (champ test), sans candidat ni relevé."""
    return {"version": 1, "kind": "test", "test": True, "flux": flux,
            "generated_at": now.astimezone(timezone.utc).isoformat(), "day": now.date().isoformat(),
            "candidates": []}


def plan_body(saved: Any, resume: str | None = None) -> dict[str, Any]:
    """Le plan à envoyer, depuis la sortie de « semaine --json » ({"plan": …}) ou un plan seul."""
    if not isinstance(saved, dict):
        raise ValueError("ce fichier ne contient pas un plan de la semaine")
    plan = saved.get("plan", saved)
    if not isinstance(plan, dict) or plan.get("kind", "plan_semaine") != "plan_semaine":
        raise ValueError("ce fichier ne contient pas un plan de la semaine")
    body = dict(plan)
    if resume and resume.strip():
        body["resume"] = resume.strip()[:RESUME_MAX]
    return body


def _url(args: argparse.Namespace, flux: str) -> str:
    return (args.url or os.environ.get(WEBHOOKS[flux], "")).strip()


def _send(url: str, body: dict[str, Any], what: str) -> int:
    status, error = reactive.envoi(url, body, os.environ.get("RADAR_N8N_TOKEN", "").strip() or None)
    if error or not 200 <= status < 300:
        print(f"envoi au flux n8n impossible : {error or f'statut {status}'}", file=sys.stderr)
        return 1
    print(f"{what} envoyé au flux n8n (HTTP {status})")
    return 0


def cmd_liaison(args: argparse.Namespace) -> int:
    flux = "semaine" if args.semaine else "reactif"
    url = _url(args, flux)
    if not url:
        print(f"aucune adresse de webhook : définissez {WEBHOOKS[flux]} ou passez --url", file=sys.stderr)
        return 2
    code = _send(url, test_body(flux, datetime.now(timezone.utc)), "message d'essai")
    if code == 0:
        print("Vous devez recevoir « Liaison OK » sur Telegram dans la minute.")
    return code


def cmd_envoyer_plan(args: argparse.Namespace) -> int:
    url = _url(args, "semaine")
    if not url:
        print("aucune adresse de webhook : définissez RADAR_N8N_SEMAINE_WEBHOOK ou passez --url", file=sys.stderr)
        return 2
    try:
        saved = json.loads(Path(args.fichier).read_text(encoding="utf-8"))
        resume = Path(args.resume).read_text(encoding="utf-8") if args.resume else None
        body = plan_body(saved, resume)
    except FileNotFoundError as exc:
        print(f"fichier introuvable : {exc.filename}", file=sys.stderr)
        return 2
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        print(f"fichier illisible : {args.fichier} ({type(exc).__name__})", file=sys.stderr)
        return 2
    except ValueError as exc:
        print(f"{args.fichier} : {exc}", file=sys.stderr)
        return 2
    return _send(url, body, "plan de la semaine")


def register(sub) -> None:
    li = sub.add_parser("liaison", help="tester la liaison avec n8n : « Liaison OK » sur Telegram, sans appel à Claude")
    li.add_argument("--semaine", action="store_true", help="tester le flux du plan de la semaine au lieu du contenu réactif")
    li.add_argument("--url", help="adresse du webhook, à la place de la variable")
    li.set_defaults(func=cmd_liaison)
    ep = sub.add_parser("envoyer-plan", help="envoyer au flux n8n un plan déjà calculé par « semaine --json »")
    ep.add_argument("fichier", help="sortie de « semaine --json »")
    ep.add_argument("--resume", help="fichier texte : un résumé envoyé en premier message")
    ep.add_argument("--url", help="adresse du webhook, à la place de RADAR_N8N_SEMAINE_WEBHOOK")
    ep.set_defaults(func=cmd_envoyer_plan)
