"""Liaison avec les flux n8n : un message d'essai, et l'envoi d'un plan déjà calculé.

  radar liaison                  message d'essai au flux « contenu réactif » (RADAR_N8N_WEBHOOK)
  radar liaison --semaine        message d'essai au flux « plan de la semaine » (RADAR_N8N_SEMAINE_WEBHOOK)
  radar envoyer-plan plan.json   envoie un plan calculé par « semaine --json » au flux du lundi ;
                                 --resume FICHIER ajoute un résumé, envoyé en premier message
                                 (l'agent de la Claude Console s'en sert)
  radar envoyer-plan --en-attente
                                 renvoie tel quel le dernier plan du lundi que n8n n'a pas reçu
                                 (n8n arrêté au moment de l'envoi) ; ne fait rien s'il n'y en a pas

L'issue de chaque envoi du plan est notée dans <espace>/semaine/envoi.json (plan, essais, accepté ou
non, raison). Un plan que n8n a accepté ne repart jamais par --en-attente ; un plan de plus de
7 jours non plus : le plan suivant l'a remplacé. Le contenu réactif signale un plan non parti.

Un flux qui reçoit un essai répond « Liaison OK » sur Telegram, sans appeler Claude et sans
marquer de candidat comme envoyé. Le jeton est lu dans RADAR_N8N_TOKEN (en-tête X-Radar-Token).
Codes de sortie : 0 si n8n a accepté (ou rien à renvoyer), 1 si l'envoi a échoué, 2 si l'adresse
ou le fichier manque.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

from . import paths, reactive
from .storage import atomic_write

WEBHOOKS = {"reactif": "RADAR_N8N_WEBHOOK", "semaine": "RADAR_N8N_SEMAINE_WEBHOOK"}
RESUME_MAX = 3000   # caractères : le résumé tient dans un message Telegram
ETAT = "envoi.json"         # dans <espace>/semaine : l'issue du dernier envoi du plan
VALIDITE_JOURS = 7          # un plan non parti n'est plus renvoyé une semaine après : le suivant l'a remplacé
_PLAN = re.compile(r"plan-(\d{4}-\d{2}-\d{2})\.json")


def dossier() -> Path:
    """<espace>/semaine : les plans écrits et l'état de leur envoi."""
    return paths.workspace() / "semaine"


def lire_etat(folder: Path | None = None) -> dict[str, Any] | None:
    """L'état du dernier envoi du plan (envoi.json), ou None s'il manque ou ne se lit pas."""
    try:
        data = json.loads((Path(folder or dossier()) / ETAT).read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, ValueError):
        return None
    return data if isinstance(data, dict) else None


def noter(folder: Path, fichier: str, plan: dict[str, Any], status: int | None, error: str | None,
          now: datetime) -> dict[str, Any]:
    """Note l'issue d'un envoi du plan `fichier` (plan-AAAA-MM-JJ.json) dans <folder>/envoi.json.

    Les essais se cumulent pour un même fichier. « accepte » reste vrai pour un plan (même fichier,
    même heure de calcul) que n8n a déjà accepté. Lève OSError si l'état ne peut pas être écrit.
    """
    folder = Path(folder)
    old = lire_etat(folder) or {}
    if old.get("plan") != fichier:
        old = {}
    ok = status is not None and 200 <= status < 300 and not error
    deja = old.get("accepte") is True and old.get("generated_at") == plan.get("generated_at")
    stamp = now.astimezone(timezone.utc).isoformat()
    etat = {"version": 1, "plan": fichier, "generated_at": plan.get("generated_at"),
            "essais": int(old.get("essais") or 0) + 1,
            "premier_essai": old.get("premier_essai") or stamp, "dernier_essai": stamp,
            "post_status": status, "post_error": None if ok else (error or f"statut {status}"),
            "accepte": ok or deja,
            "accepte_le": old.get("accepte_le") if deja else (stamp if ok else None)}
    atomic_write(folder / ETAT, json.dumps(etat, ensure_ascii=False, indent=1).encode("utf-8"))
    return etat


def _jour_du_plan(nom: str) -> date | None:
    m = _PLAN.fullmatch(str(nom or ""))
    try:
        return date.fromisoformat(m.group(1)) if m else None
    except ValueError:
        return None


def en_attente(folder: Path | None, today: date) -> dict[str, Any] | None:
    """Le plan à renvoyer : le dernier envoi a échoué, n8n ne l'a jamais accepté, il date de moins
    de 7 jours et son fichier existe. Rend {"etat", "fichier"} ou None."""
    folder = Path(folder or dossier())
    etat = lire_etat(folder)
    if not etat or etat.get("accepte") is not False:
        return None
    jour = _jour_du_plan(etat.get("plan", ""))
    if jour is None or (today - jour).days >= VALIDITE_JOURS:
        return None
    path = folder / etat["plan"]
    return {"etat": etat, "fichier": path} if path.is_file() else None


def avertissement(today: date, folder: Path | None = None) -> list[str]:
    """Pour le contenu réactif (« Alerte santé ») : le plan du lundi que n8n n'a pas reçu, ou []."""
    from .semaine import deploiement, jour

    pending = en_attente(folder, today)
    if pending is None:
        return []
    etat = pending["etat"]
    raison = etat.get("post_error") or "envoi raté"
    quand = jour(_jour_du_plan(etat["plan"]))
    if deploiement() == "console":
        suite = "relancez l'agent Radar Décalage depuis la Claude Console"
    else:
        suite = "nouvel essai automatique ; à la main : radar-run envoyer-plan --en-attente"
    return [f"plan du lundi non envoyé (plan du {quand}) : {raison}. {suite[0].upper()}{suite[1:]}"]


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


def _send(url: str, body: dict[str, Any], what: str) -> tuple[int, int, str | None]:
    """Envoie et dit l'issue. Rend (code de sortie, statut HTTP, raison de l'échec ou None)."""
    status, error = reactive.envoi(url, body, os.environ.get("RADAR_N8N_TOKEN", "").strip() or None)
    if error or not 200 <= status < 300:
        print(f"envoi au flux n8n impossible : {error or f'statut {status}'}", file=sys.stderr)
        return 1, status, error or f"statut {status}"
    print(f"{what} envoyé au flux n8n (HTTP {status})")
    return 0, status, None


def _noter(folder: Path, fichier: str, body: dict[str, Any], status: int, error: str | None) -> None:
    """Note l'issue de l'envoi ; un état impossible à écrire ne fait pas échouer l'envoi, il est signalé."""
    try:
        noter(folder, fichier, body, status, error, datetime.now(timezone.utc))
    except OSError as exc:
        print(f"état de l'envoi non écrit : {folder / ETAT} ({type(exc).__name__})", file=sys.stderr)


def cmd_liaison(args: argparse.Namespace) -> int:
    flux = "semaine" if args.semaine else "reactif"
    url = _url(args, flux)
    if not url:
        print(f"aucune adresse de webhook : définissez {WEBHOOKS[flux]} ou passez --url", file=sys.stderr)
        return 2
    code = _send(url, test_body(flux, datetime.now(timezone.utc)), "message d'essai")[0]
    if code == 0:
        print("Vous devez recevoir « Liaison OK » sur Telegram dans la minute.")
    return code


def _reprise(args: argparse.Namespace) -> int:
    """envoyer-plan --en-attente : renvoie tel quel le plan du lundi que n8n n'a pas reçu, une fois accepté jamais plus."""
    pending = en_attente(dossier(), datetime.now(timezone.utc).date())
    if pending is None:
        print("Aucun plan en attente d'envoi.")
        return 0
    url = _url(args, "semaine")
    if not url:
        print("aucune adresse de webhook : définissez RADAR_N8N_SEMAINE_WEBHOOK ou passez --url", file=sys.stderr)
        return 2
    path = pending["fichier"]
    try:
        body = plan_body(json.loads(path.read_text(encoding="utf-8")))
    except (OSError, UnicodeDecodeError, ValueError) as exc:
        print(f"plan en attente illisible : {path} ({type(exc).__name__})", file=sys.stderr)
        return 2
    code, status, error = _send(url, body, f"plan en attente ({path.name})")
    _noter(path.parent, path.name, body, status, error)
    return code


def _noter_si_dernier(fichier: Path, body: dict[str, Any], status: int, error: str | None) -> None:
    """Un envoi à la main du dernier plan écrit compte : son fichier lui-même, ou la sortie de
    « semaine --json » du même calcul (même heure de calcul). Accepté, la reprise ne le renverra pas."""
    from .semaine import dernier_plan

    last = dernier_plan(dossier())
    if last is None:
        return
    try:
        if Path(fichier).resolve() != last.resolve():
            saved = json.loads(last.read_text(encoding="utf-8"))
            if not body.get("generated_at") or not isinstance(saved, dict) \
                    or saved.get("generated_at") != body.get("generated_at"):
                return
    except (OSError, UnicodeDecodeError, ValueError):
        return
    _noter(last.parent, last.name, body, status, error)


def cmd_envoyer_plan(args: argparse.Namespace) -> int:
    if getattr(args, "en_attente", False):
        return _reprise(args)
    if not args.fichier:
        print("indiquez le fichier du plan (sortie de « semaine --json »), ou --en-attente pour renvoyer "
              "le plan du lundi que n8n n'a pas reçu", file=sys.stderr)
        return 2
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
    code, status, error = _send(url, body, "plan de la semaine")
    _noter_si_dernier(Path(args.fichier), body, status, error)
    return code


def register(sub) -> None:
    li = sub.add_parser("liaison", help="tester la liaison avec n8n : « Liaison OK » sur Telegram, sans appel à Claude")
    li.add_argument("--semaine", action="store_true", help="tester le flux du plan de la semaine au lieu du contenu réactif")
    li.add_argument("--url", help="adresse du webhook, à la place de la variable")
    li.set_defaults(func=cmd_liaison)
    ep = sub.add_parser("envoyer-plan", help="envoyer au flux n8n un plan déjà calculé par « semaine --json »")
    ep.add_argument("fichier", nargs="?", help="sortie de « semaine --json », ou un plan écrit (<espace>/semaine/plan-AAAA-MM-JJ.json)")
    ep.add_argument("--en-attente", action="store_true",
                    help="renvoyer tel quel le dernier plan du lundi que n8n n'a pas reçu (rien s'il n'y en a pas)")
    ep.add_argument("--resume", help="fichier texte : un résumé envoyé en premier message")
    ep.add_argument("--url", help="adresse du webhook, à la place de RADAR_N8N_SEMAINE_WEBHOOK")
    ep.set_defaults(func=cmd_envoyer_plan)
