"""Outils communs aux sources par API officielle et authentifiée (YouTube, DataForSEO, Meta, Pinterest, Jumia).

Clés : jamais dans le dépôt ni dans le chat.
  - Session dans le cloud : la clé est un « secret réseau » de l'environnement ; le proxy l'ajoute
    lui-même aux requêtes vers l'hôte. Le collecteur n'envoie alors rien.
  - Serveur : variable d'environnement (nom réglable dans sources.toml, champ cle_env ou équivalent),
    lue au moment de l'appel et jamais écrite dans un relevé ni un journal.
"""

from __future__ import annotations

import base64
import json
import os
import re
from collections import Counter
from typing import Any

from ..net import Response

AIDE_CLE = ("clé absente ou refusée : ajoutez-la comme secret réseau de l'environnement (hôte {host}) "
            "ou dans la variable {env} sur le serveur")


def secret(name: str | None) -> str | None:
    """Valeur d'une variable d'environnement, ou None ; espaces retirés."""
    if not name:
        return None
    value = os.environ.get(name, "").strip()
    return value or None


def bearer(env: str | None) -> dict[str, str]:
    token = secret(env)
    return {"Authorization": f"Bearer {token}"} if token else {}


def basic(env_login: str | None, env_password: str | None) -> dict[str, str]:
    login, password = secret(env_login), secret(env_password)
    if not (login and password):
        return {}
    raw = base64.b64encode(f"{login}:{password}".encode()).decode()
    return {"Authorization": f"Basic {raw}"}


def erreur(r: Response, host: str, env: str) -> str:
    """Message court en français ; ne recopie jamais le corps (il peut contenir la requête signée)."""
    if r.status == 401:
        return AIDE_CLE.format(host=host, env=env) + " (401)"
    if r.status == 403:
        detail = _raison(r)
        return f"accès refusé (403{' : ' + detail if detail else ''}) : droits de l'application ou quota"
    if r.status == 429:
        return "quota dépassé (429) : nouvel essai au prochain passage"
    if r.status is not None:
        detail = _raison(r)
        return f"HTTP {r.status}" + (f" : {detail}" if detail else "")
    return r.error or "pas de réponse"


def _raison(r: Response) -> str:
    """Code d'erreur lisible renvoyé par l'API (« quotaExceeded », « OAuthException »…), sans le message."""
    try:
        data = json.loads(r.body.decode("utf-8", "replace")) if r.body else {}
    except (ValueError, AttributeError):
        return ""
    err = data.get("error") if isinstance(data, dict) else None
    if isinstance(err, dict):
        for k in ("errors",):
            items = err.get(k)
            if isinstance(items, list) and items and isinstance(items[0], dict) and items[0].get("reason"):
                return str(items[0]["reason"])[:60]
        for k in ("type", "status", "code"):
            if err.get(k):
                return str(err[k])[:60]
    if isinstance(data, dict) and data.get("code") and data.get("message") is not None:
        return str(data["code"])[:60]
    return ""


def lire_json(r: Response) -> Any:
    try:
        return r.json()
    except (ValueError, UnicodeDecodeError):
        return None


HASHTAG = re.compile(r"#([^\s#.,;:!?()\[\]{}\"'«»]+)", re.UNICODE)


def hashtags(text: str | None) -> list[str]:
    """Hashtags d'un texte, en minuscules, sans doublon (l'ordre est gardé)."""
    seen: dict[str, None] = {}
    for m in HASHTAG.finditer(text or ""):
        tag = m.group(1).lower().strip("_")
        if 1 < len(tag) <= 60:
            seen.setdefault(tag, None)
    return list(seen)


def plus_frequents(listes: list[list[str]], n: int = 10, sauf: set[str] | None = None) -> list[list[Any]]:
    """Les n éléments les plus fréquents, comptés une fois par liste : [[élément, nombre], …]."""
    count: Counter[str] = Counter()
    for items in listes:
        count.update({x for x in items if x and x not in (sauf or set())})
    return [[k, v] for k, v in sorted(count.items(), key=lambda kv: (-kv[1], kv[0]))[:n]]


def normal(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").strip().lower())


def entier(value: Any) -> int | None:
    try:
        return int(value)
    except (TypeError, ValueError):
        return None
