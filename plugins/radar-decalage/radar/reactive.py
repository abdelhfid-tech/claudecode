"""Module de contenu réactif : candidats du jour pour un brouillon, envoyés au flux n8n.

Niveau A retenu : brouillons validés par vous. Le radar ne publie rien ; il prépare une
courte liste de candidats, le flux n8n en choisit au plus un, Claude rédige, vous validez.

Deux sources de candidats, toutes déjà collectées :
- tendances du jour Google aux USA et dans le Golfe, absentes des tendances françaises et marocaines ;
- apps récentes fortes aux USA et indisponibles en France ou au Maroc.
La source Wikipedia est coupée (elle remontait du sport et des célébrités) ; son code reste, inactif.

Tri fait par le code, sans IA, avant tout appel payant :
- les titres de presse liés à la tendance écartent les matchs, les loteries, les exclusivités people
  et les décès (context_exclude_patterns) ;
- seuls les titres en alphabet latin ou arabe passent (la météo d'une diaspora ne se transpose pas) ;
- un motif « produit » (lancement, app, appareil photo, recette) dans le titre ou la presse donne un
  bonus et abaisse le seuil de trafic ; une tendance vue dans plusieurs pays d'origine aussi ;
- une app dont l'absence est contredite par le relevé précédent est écartée ; une absence vue une
  seule fois baisse son rang ;
- les relevés de plus de max_age_days jours sont ignorés : rien plutôt que des tendances périmées.
Chaque candidat porte une « raison » lisible. Le tri fin reste confié à Claude dans le flux n8n, et
une entrée manuelle (formulaire n8n) reçoit les tendances TikTok que vous repérez vous-même.
"""

from __future__ import annotations

import http.client
import json
import math
import re
import socket
import ssl
import sys
import time
import unicodedata
import urllib.error
import urllib.request
from datetime import date, datetime, timedelta, timezone
from typing import Any

from . import analysis, health, paths, settings
from .collectors.gtrends import normalize
from .storage import RawStore, RunLog, load_json, save_json


def _compile(patterns: list[str]) -> list[re.Pattern]:
    return [re.compile(p, re.I) for p in patterns]


def _excluded(text: str, patterns: list[re.Pattern]) -> bool:
    return any(p.search(text) for p in patterns)


def _days_back(store: RawStore, source: str, n: int, today: date | None = None,
               max_age: int | None = None) -> list[date]:
    """Les n derniers jours relevés, jamais après today ni plus vieux que max_age jours."""
    days = store.days(source)
    if today is not None:
        oldest = today - timedelta(days=int(max_age)) if max_age is not None else date.min
        days = [d for d in days if oldest <= d <= today]
    return days[-n:] if days else []


def _script_ok(text: str, scripts: tuple[str, ...] = ("LATIN", "ARABIC")) -> bool:
    """Vrai si chaque lettre du texte appartient à l'un des alphabets donnés (noms Unicode)."""
    return all(unicodedata.name(ch, "").startswith(scripts) for ch in text if ch.isalpha())


def _matches(texts: list[str], patterns: list[re.Pattern]) -> list[str]:
    """Motifs trouvés dans les textes, en minuscules, sans doublon."""
    return sorted({m.group(0).lower() for p in patterns for t in texts for m in [p.search(t)] if m})


ORIGIN_LABELS = {"US": "USA", "AE": "Émirats", "SA": "Arabie saoudite", "GB": "Royaume-Uni", "CA": "Canada"}


def trend_candidates(store: RawStore, cfg: dict[str, Any], patterns: list[re.Pattern],
                     today: date | None = None) -> list[dict[str, Any]]:
    days = _days_back(store, "gtrends_daily", int(cfg.get("days", 2)), today, cfg.get("max_age_days"))
    origins = list(cfg.get("origins", ["US"]))
    context = _compile(cfg.get("context_exclude_patterns", []))
    product = _compile(cfg.get("product_patterns", []))
    scripts = tuple(cfg.get("scripts", ["LATIN", "ARABIC"]))
    min_traffic = int(cfg.get("min_traffic", 1000))
    min_product = int(cfg.get("min_traffic_product", min_traffic))
    by_zone: dict[str, dict[str, dict[str, Any]]] = {z: {} for z in [*origins, "FR", "MA"]}
    for d in days:
        for r in store.read("gtrends_daily", d):
            if r.get("kind") != "trending" or r["zone"] not in by_zone:
                continue
            title = r["meta"].get("title", "")
            key = normalize(title)
            prev = by_zone[r["zone"]].get(key)
            if prev is None or (r.get("value") or 0) > (prev.get("value") or 0):
                by_zone[r["zone"]][key] = {**r, "title": title}
    elsewhere = set(by_zone["FR"]) | set(by_zone["MA"])
    out = []
    seen: set[str] = set()
    for key, r in [(k, v) for z in origins for k, v in by_zone[z].items()]:
        if key in seen:
            continue
        seen.add(key)
        title = r["title"]
        news = [n.get("title", "") for n in r["meta"].get("news", []) if n.get("title")]
        if _excluded(title, patterns) or not _script_ok(title, scripts):
            continue
        if any(_excluded(t, context) for t in [title, *news]):
            continue  # match, loterie, exclusivité people, décès : rien à transposer
        if key in elsewhere or any(key in other or other in key for other in elsewhere if len(other) > 4):
            continue
        hits = _matches([title, *news], product)
        traffic = r.get("value") or 0
        if traffic < (min_product if hits else min_traffic):
            continue
        zones = [z for z in origins if key in by_zone[z]]
        score = (math.log10(max(traffic, 1)) + (float(cfg.get("product_bonus", 1.0)) if hits else 0.0)
                 + float(cfg.get("multi_origin_bonus", 0.5)) * (len(zones) - 1))
        label = r["meta"].get("traffic_label") or str(traffic)
        reasons = [f"trafic {label} ({ORIGIN_LABELS.get(r['zone'], r['zone'])})"]
        if len(zones) > 1:
            reasons.append("vu aussi : " + ", ".join(ORIGIN_LABELS.get(z, z) for z in zones if z != r["zone"]))
        if hits:
            reasons.append("piste produit : " + ", ".join(hits))
        out.append({
            "id": f"trend:{key}", "kind": "tendance_recherche", "title": title,
            "signal": {"source": f"Google Trends, tendances du jour {ORIGIN_LABELS.get(r['zone'], r['zone'])}", "traffic": traffic,
                       "traffic_label": r["meta"].get("traffic_label")},
            "presence": {"FR": "absent des tendances du jour", "MA": "absent des tendances du jour"},
            "context": news[:3],
            "raison": " ; ".join(reasons),
            "score": round(score, 3),
        })
    return out


def page_candidates(store: RawStore, cfg: dict[str, Any], patterns: list[re.Pattern]) -> list[dict[str, Any]]:
    if not cfg.get("enabled", True):
        return []
    days = store.days("wikimedia_country")
    if not days:
        return []
    views: dict[str, dict[str, dict[str, tuple[int, str, str]]]] = {}
    for d in days[-12:]:
        for r in store.read("wikimedia_country", d):
            if r.get("kind") != "pageviews" or not r["key"].startswith("qid:"):
                continue
            data_day = r["meta"]["data_day"]
            views.setdefault(data_day, {}).setdefault(r["zone"], {})[r["key"]] = (
                int(r["value"]), r["meta"].get("title", ""), r["meta"].get("project", ""))
    if not views:
        return []
    latest = max(views)
    latest_d = date.fromisoformat(latest)
    lo = (latest_d - timedelta(days=int(cfg.get("lookback_to_days", 8)))).isoformat()
    hi = (latest_d - timedelta(days=int(cfg.get("lookback_from_days", 3)))).isoformat()
    earlier = set()
    for day, zones in views.items():
        if lo <= day <= hi:
            earlier.update(zones.get("US", {}).keys())
    if not earlier:
        return []  # pas assez d'historique pour dire qu'une page est « nouvelle »
    out = []
    for qid, (v, title, project) in views[latest].get("US", {}).items():
        if project != "en.wikipedia" or v < int(cfg.get("min_views", 20000)) or qid in earlier:
            continue
        if _excluded(title, patterns):
            continue
        fr = views[latest].get("FR", {}).get(qid)
        ma = views[latest].get("MA", {}).get(qid)
        out.append({
            "id": f"page:{qid}", "kind": "page_wikipedia", "title": title.replace("_", " "),
            "signal": {"source": "Wikipedia, pages vues par pays", "us_views": v, "data_day": latest},
            "presence": {
                "FR": f"{fr[0]} vues" if fr else "sous le seuil de publication (moins de 90 vues)",
                "MA": f"{ma[0]} vues" if ma else "sous le seuil de publication (moins de 90 vues)",
            },
            "context": [f"https://en.wikipedia.org/wiki/{title}"],
            "score": math.log10(max(v, 1)) - 1.0,
        })
    return out


def app_candidates(store: RawStore, cfg: dict[str, Any], patterns: list[re.Pattern],
                   today: date | None = None) -> list[dict[str, Any]]:
    d_lookup = analysis.latest_day(store, "apple_lookup", today)
    d_charts = analysis.latest_day(store, "apple_charts", today)
    if not d_lookup or not d_charts:
        return []
    max_age = cfg.get("max_age_days")
    if today is not None and max_age is not None and (today - min(d_lookup, d_charts)).days > int(max_age):
        return []  # relevés trop vieux : rien plutôt qu'une absence périmée
    previous = [d for d in store.days("apple_lookup") if d < d_lookup]
    before = analysis.availability(store.read("apple_lookup", previous[-1]))[0] if previous else {}
    penalty = float(cfg.get("unconfirmed_penalty", 1.0))
    out = []
    for g in analysis.gaps(store, day=today, targets=("FR", "MA")):
        if g["class"] not in ("récente", "intermédiaire", "mondiale") or _excluded(g["name"], patterns):
            continue
        flags = g.get("flags", [])
        if any("récompenses" in f or "une seule vitrine" in f for f in flags):
            continue
        if any(before.get(g["app"], {}).get(t) == 1 for t in g["missing_targets"]):
            continue  # disponible au relevé précédent : incident d'un jour, pas une absence
        unconfirmed = any(f.startswith("absence non confirmée") for f in flags)
        reasons = [f"{g['best_origin']} dans les classements", "absente en " + ", ".join(g["missing_targets"]),
                   f"disponible dans {g['available_count']} vitrines"]
        if unconfirmed:
            reasons.append("absence vue sur un seul relevé : à confirmer")
        out.append({
            "id": f"app:{g['app']}", "kind": "app", "title": g["name"],
            "signal": {"source": "App Store, classements et disponibilité", "best_origin": g["best_origin"],
                       "available": g["available_count"], "age_days": g["age_days"]},
            "presence": {t: g["target_status"].get(t, "?") for t in ("FR", "MA")},
            "context": [f"https://apps.apple.com/us/app/id{g['app']}"] + flags,
            "raison": " ; ".join(reasons),
            "score": round(5.0 - math.log10(max(g["best_rank"], 1)) - (penalty if unconfirmed else 0.0), 3),
        })
    out.sort(key=lambda c: (-c["score"], c["id"]))
    return out[: int(cfg.get("max", 3))]


def build(store: RawStore, today: date, cfg: dict[str, Any] | None = None,
          sent: dict[str, str] | None = None) -> list[dict[str, Any]]:
    cfg = cfg if cfg is not None else settings.load("reactive")
    patterns = _compile(cfg.get("exclude_patterns", []))
    sent = sent or {}
    cutoff = (today - timedelta(days=int(cfg.get("resend_after_days", 14)))).isoformat()
    pool = (trend_candidates(store, cfg.get("gtrends", {}), patterns, today)
            + page_candidates(store, cfg.get("wikimedia", {}), patterns)
            + app_candidates(store, cfg.get("apps", {}), patterns, today))
    fresh = [c for c in pool if sent.get(c["id"], "") < cutoff]
    fresh.sort(key=lambda c: (-c["score"], c["id"]))
    return fresh[: int(cfg.get("max_candidates", 8))]


# Sources dont dépendent les candidats : (source, section de reactive.toml, nom lisible).
FRESH_SOURCES = (("gtrends_daily", "gtrends", "tendances du jour Google"),
                 ("apple_charts", "apps", "classements App Store"),
                 ("apple_lookup", "apps", "disponibilité des apps"))


def avertissements(store: RawStore, today: date, cfg: dict[str, Any] | None = None,
                   sources_cfg: dict[str, Any] | None = None) -> list[str]:
    """Phrases courtes sur les relevés manquants ou trop vieux pour le contenu réactif.

    Fonction pure (hors lecture des relevés) : le plan de la semaine peut l'ajouter à vision["erreurs"].
    Une source coupée dans sources.toml n'est pas signalée.
    """
    cfg = cfg if cfg is not None else settings.load("reactive")
    sources_cfg = sources_cfg if sources_cfg is not None else settings.load("sources").get("source", {})
    out = []
    for source, section, label in FRESH_SOURCES:
        if not sources_cfg.get(source, {}).get("enabled", True):
            continue
        max_age = int(cfg.get(section, {}).get("max_age_days", 3))
        last = analysis.latest_day(store, source, today)
        if last is None:
            out.append(f"{label} : aucun relevé")
        elif (today - last).days > max_age:
            out.append(f"{label} : aucun relevé de moins de {max_age} jours (dernier : {last.isoformat()})")
    return out


def payload(candidates: list[dict[str, Any]], health_rows: list[dict[str, Any]], now: datetime,
            warnings: list[str] | None = None, alertes_sante: list[str] | None = None) -> dict[str, Any]:
    body = {"version": 1, "generated_at": now.astimezone(timezone.utc).isoformat(), "day": now.date().isoformat(),
            "candidates": candidates, "health": health_rows, "avertissements": warnings or []}
    if alertes_sante is not None:
        body["alertes_sante"] = alertes_sante
    return body


def _raison(exc: BaseException) -> str:
    """La cause d'un échec réseau, en français court."""
    r = exc.reason if isinstance(exc, urllib.error.URLError) else exc
    if isinstance(r, TimeoutError):
        return "délai dépassé"
    if isinstance(r, ConnectionRefusedError):
        return "connexion refusée"
    if isinstance(r, socket.gaierror):
        return "nom de serveur introuvable"
    if isinstance(r, ssl.SSLError):
        return "certificat refusé"
    if isinstance(r, (ConnectionError, http.client.HTTPException)):
        return "connexion coupée"
    return (str(r) or type(r).__name__)[:120]


HTTP_HINTS = {401: "jeton refusé : vérifiez RADAR_N8N_TOKEN et l'identifiant X-Radar-Token dans n8n",
              403: "jeton refusé : vérifiez RADAR_N8N_TOKEN et l'identifiant X-Radar-Token dans n8n",
              404: "adresse inconnue : flux inactif, ou adresse de test au lieu de l'adresse de production"}


def envoi(url: str, body: dict[str, Any], token: str | None, opener=urllib.request.urlopen, timeout: float = 30.0,
          essais: int = 2, attente: float = 30.0, sleep=time.sleep) -> tuple[int, str | None]:
    """Envoie la charge au webhook n8n (votre serveur). Renvoie (statut HTTP, raison de l'échec ou None).

    Ne lève jamais d'exception réseau. Statut 0 : n8n injoignable (serveur arrêté, adresse fausse,
    délai dépassé). Une seconde tentative a lieu après `attente` secondes si n8n est injoignable ou
    répond par une erreur 5xx ; pas pour un refus (401, 403, 404), qu'un nouvel essai ne changerait pas.
    """
    data = json.dumps(body, ensure_ascii=False).encode("utf-8")
    headers = {"Content-Type": "application/json", "User-Agent": "radar-decalage"}
    if token:
        headers["X-Radar-Token"] = token
    try:
        req = urllib.request.Request(url, data=data, headers=headers, method="POST")
    except ValueError:
        return 0, "adresse du webhook invalide (elle doit commencer par https://)"
    status, error = 0, None
    for attempt in range(max(1, essais)):
        if attempt:
            sleep(attente)
        try:
            with opener(req, timeout=timeout) as resp:
                return getattr(resp, "status", 200), None
        except urllib.error.HTTPError as exc:
            status, error = exc.code, f"n8n a répondu {exc.code}" + (f" ({HTTP_HINTS[exc.code]})" if exc.code in HTTP_HINTS else "")
            if not 500 <= exc.code < 600:
                break
        except ValueError:
            return 0, "adresse du webhook invalide (elle doit commencer par https://)"
        except (OSError, http.client.HTTPException) as exc:  # URLError, délai dépassé, connexion coupée
            status, error = 0, f"n8n injoignable ({_raison(exc)})"
    return status, error


def post(url: str, body: dict[str, Any], token: str | None, opener=urllib.request.urlopen, timeout: float = 30.0,
         essais: int = 2, attente: float = 30.0, sleep=time.sleep) -> int:
    """Comme envoi(), mais ne rend que le statut (0 si n8n est injoignable) et écrit la raison
    d'un échec sur la sortie d'erreur. Gardé pour semaine.run ; préférer envoi()."""
    status, error = envoi(url, body, token, opener, timeout, essais, attente, sleep)
    if error:
        print(f"envoi au flux n8n impossible : {error}", file=sys.stderr)
    return status


def _alertes_sante(rows: list[dict[str, Any]], today: date) -> tuple[list[str] | None, str | None]:
    """Phrases d'alerte de health.alertes() quand ce contrat existe (lot Santé), sinon None."""
    fn = getattr(health, "alertes", None)
    if not callable(fn):
        return None, None
    try:
        return list(fn(rows, today)), None
    except Exception as exc:  # une alerte en panne ne bloque pas le contenu du jour
        return None, f"santé : alertes incalculables ({type(exc).__name__})"


def run(now: datetime, post_url: str | None = None, token: str | None = None, opener=urllib.request.urlopen,
        dry_run: bool = False, sleep=time.sleep) -> dict[str, Any]:
    store = RawStore(paths.data_dir())
    folder = paths.workspace() / "reactive"
    sent_path = folder / "sent.json"
    sent, _ = load_json(sent_path, {})
    today = now.date()
    candidates = build(store, today, sent=sent)
    rows = health.report(list(RunLog(paths.data_dir()).entries()), today, 14)
    warnings = avertissements(store, today)
    alertes, problem = _alertes_sante(rows, today)
    if problem:
        warnings.append(problem)
    body = payload(candidates, rows, now, warnings, alertes)
    status, error = None, None
    if not dry_run:
        folder.mkdir(parents=True, exist_ok=True)
        save_json(folder / f"candidates-{today.isoformat()}.json", body)
        if post_url:
            status, error = envoi(post_url, body, token, opener, sleep=sleep)
            if 200 <= status < 300:
                for c in candidates:
                    sent[c["id"]] = today.isoformat()
                save_json(sent_path, sent)
    return {"candidates": candidates, "health": rows, "avertissements": warnings, "post_status": status,
            "post_error": error}
