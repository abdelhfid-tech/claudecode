"""Client HTTP prudent : robots.txt, débit limité par hôte, reprises bornées, disjoncteur.

Règles de collecte du plan :
- robots.txt est lu pour chaque hôte et respecté (RFC 9309 : groupe de l'agent ou « * »,
  jokers « * » et « $ », règle la plus longue gagnante, « Allow » à égalité ; fichier absent
  en 4xx = tout autorisé). Une copie lue il y a moins de 24 heures est réutilisée sans
  nouvelle requête (RFC 9309, section 2.4) ; elle est enregistrée dès sa lecture. Hôte
  injoignable ou 5xx : la dernière copie obtenue fait foi, quel que soit son âge ; sans
  copie connue, on s'abstient (« robots.txt injoignable ») et une nouvelle lecture est
  tentée une minute plus tard ;
  Le groupe retenu est celui qui porte exactement notre nom (« radar-decalage », sans tenir
  compte de la casse ni d'une version « /0.3 »), sinon « * » ; une ligne « User-agent: » vide
  ne désigne personne. Un BOM en tête du fichier est ignoré ;
- un 403, ou un 429 qui persiste après les reprises (robots.txt compris), coupe l'hôte pour le
  reste de l'exécution : on ne contourne jamais un refus. Ces refus sont notés à part
  (`refused`) : le rattrapage ne relance pas un hôte qui a refusé ;
- disjoncteur de panne : après 4 adresses de suite sans réponse (délai dépassé, erreur réseau
  ou 5xx), l'hôte est coupé pour l'exécution (`max_failures`) ;
- seuls 429, 5xx et les erreurs réseau déclenchent une reprise ; Retry-After est
  respecté (secondes ou date HTTP, en-tête sans tenir compte de la casse) et, s'il
  dépasse le plafond, on abandonne au lieu de revenir trop tôt : plus aucune requête à
  cet hôte (robots.txt compris) avant l'heure demandée ;
- les redirections ne sont jamais suivies en aveugle : chaque étape repasse par les mêmes
  contrôles (hôte coupé, robots.txt, délai entre deux appels) que la première adresse.
"""

from __future__ import annotations

import http.client
import json
import os
import re
import statistics
import time
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from typing import Any, Callable
from urllib.parse import urljoin, urlparse

from . import __version__

RETRYABLE = {429, 500, 502, 503, 504}
REDIRECTS = {301, 302, 303, 307, 308}
MAX_REDIRECTS = 5
NETWORK_ERRORS = (urllib.error.URLError, TimeoutError, ConnectionError, OSError, http.client.HTTPException)
AGENT_TOKEN = "radar-decalage"
ROBOTS_RETRY_S = 60.0
ROBOTS_TTL_S = 24 * 3600.0   # durée de validité d'une copie de robots.txt (RFC 9309, section 2.4)

DEFAULT_POLICY = {"min_interval": 1.0, "max_retries": 2, "backoff": 2.0, "max_retry_after": 60.0, "timeout": 30.0,
                  "max_failures": 4}


def default_user_agent() -> str:
    """Identifiant générique ; un contact n'est ajouté que si RADAR_CONTACT est défini."""
    contact = os.environ.get("RADAR_CONTACT", "").strip()
    base = f"{AGENT_TOKEN}/{__version__}"
    return f"{base} ({contact})" if contact else f"{base} (trend research tool)"


@dataclass
class Response:
    url: str
    status: int | None
    body: bytes = b""
    headers: dict[str, str] = field(default_factory=dict)
    elapsed: float = 0.0
    attempts: int = 1
    error: str | None = None
    path: Path | None = None   # corps écrit sur disque (téléchargement en flux)

    @property
    def ok(self) -> bool:
        return self.status is not None and 200 <= self.status < 300

    def text(self) -> str:
        return self.body.decode("utf-8", "replace")

    def json(self) -> Any:
        return json.loads(self.body)


# ------------------------------------------------------------------ robots.txt

class Robots:
    """Règles robots.txt d'un hôte, pour notre agent (RFC 9309)."""

    def __init__(self, rules: list[tuple[bool, str]] | None = None, allow_all: bool = False, deny_all: bool = False,
                 unreachable: bool = False):
        self.rules = rules or []
        self.allow_all = allow_all
        self.deny_all = deny_all
        self.unreachable = unreachable   # refus par prudence : robots.txt n'a pas pu être lu

    @classmethod
    def parse(cls, text: str, agent: str = AGENT_TOKEN) -> "Robots":
        groups: list[tuple[list[str], list[tuple[bool, str]]]] = []
        agents: list[str] = []
        rules: list[tuple[bool, str]] = []
        last_was_agent = False
        for raw in text.lstrip("\ufeff").splitlines():
            line = raw.split("#", 1)[0].strip()
            if ":" not in line:
                continue
            key, value = (p.strip() for p in line.split(":", 1))
            key = key.lower()
            if key == "user-agent":
                if not last_was_agent and (agents or rules):
                    groups.append((agents, rules))
                    agents, rules = [], []
                name = _product_token(value)
                if name:   # « User-agent: » vide : le groupe ne désigne personne
                    agents.append(name)
                last_was_agent = True
            elif key in ("allow", "disallow"):
                last_was_agent = False
                if value:
                    rules.append((key == "allow", value))
            else:
                last_was_agent = False
        if agents or rules:
            groups.append((agents, rules))
        token = agent.lower()
        mine = [r for a, r in groups if token in a]   # notre nom exact (RFC 9309, section 2.2.1)
        star = [r for a, r in groups if "*" in a]
        chosen = mine or star
        return cls([rule for g in chosen for rule in g]) if chosen else cls(allow_all=True)

    def allowed(self, url: str) -> bool:
        if self.deny_all:
            return False
        if self.allow_all or not self.rules:
            return True
        u = urlparse(url)
        target = (u.path or "/") + (f"?{u.query}" if u.query else "")
        best_len, best_allow = -1, True
        for allow, pattern in self.rules:
            if _match(pattern, target):
                plen = len(pattern)
                if plen > best_len or (plen == best_len and allow):
                    best_len, best_allow = plen, allow
        return best_allow


def _product_token(value: str) -> str:
    """Nom d'agent d'une ligne « User-agent » : « * », ou le jeton en minuscules avant « / » ou une espace."""
    value = value.strip().lower()
    if value.startswith("*"):
        return "*"
    m = re.match(r"[a-z_-]+", value)
    return m.group(0) if m else ""


def _match(pattern: str, target: str) -> bool:
    anchored = pattern.endswith("$")
    body = pattern[:-1] if anchored else pattern
    regex = "".join(".*" if ch == "*" else re.escape(ch) for ch in body)
    return re.match(regex + ("$" if anchored else ""), target) is not None


# ------------------------------------------------------------------ client

class HttpClient:
    def __init__(
        self,
        host_policies: dict[str, dict[str, Any]] | None = None,
        user_agent: str | None = None,
        opener: Callable[..., Any] | None = None,
        sleep: Callable[[float], None] = time.sleep,
        clock: Callable[[], float] = time.monotonic,
        respect_robots: bool = True,
        robots_cache_path: Path | None = None,
        persist_robots: bool = True,
        wall_clock: Callable[[], datetime] | None = None,
    ):
        self.host_policies = host_policies or {}
        self.user_agent = user_agent or default_user_agent()
        # Sans opener donné : un ouvreur qui ne suit aucune redirection (elles passent par _fetch).
        self._open = opener or urllib.request.build_opener(_NoRedirect()).open
        self._sleep = sleep
        self._clock = clock
        self._last: dict[str, float] = {}
        self.respect_robots = respect_robots
        self.robots: dict[str, Robots] = {}
        self._robots_retry_at: dict[str, float] = {}
        self.robots_cache_path = Path(robots_cache_path) if robots_cache_path else None
        self.robots_cache: dict[str, dict[str, str]] = {}
        if self.robots_cache_path and self.robots_cache_path.exists():
            try:
                self.robots_cache = json.loads(self.robots_cache_path.read_text(encoding="utf-8"))
            except (json.JSONDecodeError, OSError):
                self.robots_cache = {}
        self.persist_robots = persist_robots   # False pour un essai : rien n'est écrit sur disque
        self._wall = wall_clock or (lambda: datetime.now(timezone.utc))
        self.blocked: dict[str, str] = {}   # hôtes coupés pour l'exécution (refus ou panne)
        self.refused: dict[str, str] = {}   # parmi eux, ceux qui ont refusé (403, 429, page anti-robot)
        self._paused: dict[str, float] = {}  # Retry-After au-delà du plafond : pas de requête avant cette heure
        self._failures: dict[str, int] = {}  # adresses de suite sans réponse, par hôte
        self.stats: dict[str, dict[str, int]] = {}
        self.timings: dict[str, list[float]] = {}   # durée de chaque tentative, par hôte (secondes)

    def policy(self, host: str) -> dict[str, Any]:
        merged = dict(DEFAULT_POLICY)
        merged.update(self.host_policies.get(host, {}))
        return merged

    def _wait_turn(self, host: str, min_interval: float) -> None:
        last = self._last.get(host)
        if last is not None:
            wait = min_interval - (self._clock() - last)
            if wait > 0:
                self._sleep(wait)
        self._last[host] = self._clock()

    def _count(self, host: str, status: int | str) -> None:
        bucket = self.stats.setdefault(host, {})
        key = str(status)
        bucket[key] = bucket.get(key, 0) + 1

    def _time(self, host: str, started: float) -> None:
        self.timings.setdefault(host, []).append(max(0.0, self._clock() - started))

    def _fresh(self, entry: dict[str, str]) -> bool:
        """Copie de robots.txt lue il y a moins de 24 heures."""
        try:
            fetched = datetime.fromisoformat(entry["fetched"])
        except (KeyError, TypeError, ValueError):
            return False
        if fetched.tzinfo is None:
            fetched = fetched.replace(tzinfo=timezone.utc)
        age = (self._wall() - fetched).total_seconds()
        return 0 <= age < ROBOTS_TTL_S

    def refuse(self, url_or_host: str, reason: str) -> None:
        """Note un refus de l'hôte (page anti-robot vue par un collecteur, 403, 429) : coupé pour l'exécution."""
        host = urlparse(url_or_host).hostname if "://" in url_or_host else url_or_host
        host = host or ""
        self.blocked.setdefault(host, reason)
        self.refused.setdefault(host, reason)

    def _cut(self, host: str, reason: str) -> None:
        """Panne (pas un refus) : l'hôte est coupé pour l'exécution."""
        self.blocked.setdefault(host, reason)

    def _held(self, url: str) -> Response | None:
        """Réponse locale, sans requête, si l'hôte est coupé ou a demandé d'attendre."""
        host = urlparse(url).hostname or ""
        if host in self.blocked:
            self._count(host, "bloqué")
            return Response(url, None, error=f"hôte coupé pour cette exécution : {self.blocked[host]}", attempts=0)
        until = self._paused.get(host)
        if until is not None and self._clock() < until:
            self._count(host, "pause")
            return Response(url, None, attempts=0,
                            error=f"le site a demandé d'attendre : encore {until - self._clock():.0f} s")
        return None

    def robots_for(self, url: str) -> Robots:
        u = urlparse(url)
        host = u.hostname or ""
        known = self.robots.get(host)
        if known is not None and not (known.deny_all and self._clock() >= self._robots_retry_at.get(host, 0)):
            return known
        cached = self.robots_cache.get(host)
        if known is None and cached is not None and self._fresh(cached):
            self.robots[host] = Robots.parse(cached.get("text", ""))  # copie récente : pas de nouvelle requête
            return self.robots[host]
        authority = host + (f":{u.port}" if u.port else "")
        r = self._fetch(f"{u.scheme}://{authority}/robots.txt", check=False)
        if r.ok:
            text = r.body.decode("utf-8-sig", "replace")
            self.robots[host] = Robots.parse(text)
            self.robots_cache[host] = {"text": text, "fetched": self._wall().isoformat()}
            self.save_robots_cache()   # enregistrée tout de suite : une collecte interrompue la garde
        elif r.status is not None and 400 <= r.status < 500 and r.status != 429:
            self.robots[host] = Robots(allow_all=True)        # pas de robots.txt : tout est permis
            self.robots_cache[host] = {"text": "", "fetched": self._wall().isoformat()}
            self.save_robots_cache()
        elif cached is not None:
            self.robots[host] = Robots.parse(cached.get("text", ""))  # injoignable : dernière copie
        else:
            self.robots[host] = Robots(deny_all=True, unreachable=True)  # injoignable, sans copie : on s'abstient
            self._robots_retry_at[host] = self._clock() + ROBOTS_RETRY_S
        return self.robots[host]

    def save_robots_cache(self) -> None:
        if self.robots_cache_path is None or not self.persist_robots:
            return
        self.robots_cache_path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.robots_cache_path.with_name(self.robots_cache_path.name + ".tmp")
        tmp.write_text(json.dumps(self.robots_cache, ensure_ascii=False, indent=1, sort_keys=True), encoding="utf-8")
        tmp.replace(self.robots_cache_path)

    def request(self, url: str, data: bytes | None = None, headers: dict[str, str] | None = None,
                method: str | None = None) -> Response:
        return self._fetch(url, data, headers, method, check=True)

    def download(self, url: str, dest: Path, headers: dict[str, str] | None = None) -> Response:
        """Écrit le corps sur disque par morceaux (gros fichiers) ; le corps n'est pas gardé en mémoire."""
        return self._fetch(url, None, headers, None, check=True, dest=dest)

    def _fetch(self, url: str, data: bytes | None = None, headers: dict[str, str] | None = None,
               method: str | None = None, check: bool = True, dest: Path | None = None) -> Response:
        """Une adresse, redirections comprises : chaque étape repasse par les contrôles de _fetch_one."""
        for _ in range(MAX_REDIRECTS + 1):
            r = self._fetch_one(url, data, headers, method, check, dest)
            location = _header(r.headers, "location") if r.status in REDIRECTS else None
            if not location:
                return r
            target = urljoin(url, location.strip())
            if urlparse(target).scheme not in ("http", "https"):
                r.error = f"redirection refusée vers {target}"
                return r
            if r.status == 303 or (r.status in (301, 302) and (method or ("POST" if data else "GET")) == "POST"):
                data, method = None, "GET"
            url = target
        return Response(url, None, error=f"plus de {MAX_REDIRECTS} redirections : abandon", attempts=0)

    def _allowed(self, url: str) -> Response | None:
        """Refus local (hôte coupé, en pause, ou robots.txt) avant d'envoyer une requête ; None si permis."""
        host = urlparse(url).hostname or ""
        held = self._held(url)
        if held is not None:
            return held
        # API officielle et authentifiée ([host."…"] api = true) : robots.txt s'adresse aux robots qui
        # parcourent des pages, pas aux appels permis par la clé et les conditions de la plateforme.
        if self.respect_robots and not self.policy(host).get("api"):
            rules = self.robots_for(url)
            held = self._held(url)          # la lecture de robots.txt a pu couper l'hôte (429)
            if held is not None:
                return held
            if not rules.allowed(url):
                if rules.unreachable:
                    self._count(host, "robots_injoignable")
                    return Response(url, None, error="robots.txt injoignable, nouvel essai plus tard", attempts=0)
                self._count(host, "robots")
                return Response(url, None, error="interdit par robots.txt", attempts=0)
        return None

    def _fetch_one(self, url: str, data: bytes | None, headers: dict[str, str] | None, method: str | None,
                   check: bool, dest: Path | None) -> Response:
        host = urlparse(url).hostname or ""
        refusal = self._allowed(url) if check else self._held(url)
        if refusal is not None:
            return refusal
        pol = self.policy(host)
        hdrs = {"User-Agent": pol.get("user_agent") or self.user_agent, "Accept-Encoding": "identity"}
        hdrs.update(headers or {})
        start = self._clock()
        last: Response | None = None
        attempts = 0
        max_retries = int(pol["max_retries"])
        for attempt in range(max_retries + 1):
            attempts = attempt + 1
            self._wait_turn(host, float(pol["min_interval"]))
            req = urllib.request.Request(url, data=data, headers=hdrs, method=method or ("POST" if data else "GET"))
            retry_after: float | None = None
            t_attempt = self._clock()
            try:
                with self._open(req, timeout=float(pol["timeout"])) as resp:
                    status = getattr(resp, "status", 200)
                    resp_headers = _headers(getattr(resp, "headers", None))
                    if dest is not None:
                        dest.parent.mkdir(parents=True, exist_ok=True)
                        tmp = dest.with_name(dest.name + ".part")
                        with tmp.open("wb") as fh:
                            while True:
                                chunk = resp.read(1 << 20)
                                if not chunk:
                                    break
                                fh.write(chunk)
                        tmp.replace(dest)
                        body = b""
                    else:
                        body = resp.read()
                    self._count(host, status)
                    self._time(host, t_attempt)
                    final = _final_url(resp)
                    if check and final and urlparse(final).hostname != host:
                        # Ouvreur qui a suivi une redirection seul : l'hôte d'arrivée est contrôlé après coup.
                        refusal = self._allowed(final)
                        if refusal is not None:
                            refusal.error = f"redirigé vers {urlparse(final).hostname} : {refusal.error}"
                            return refusal
                    if status in REDIRECTS or status < 500:
                        self._failures[host] = 0
                    return Response(final or url, status, body, resp_headers, self._clock() - start, attempts, path=dest)
            except urllib.error.HTTPError as exc:
                try:
                    body = exc.read()
                except NETWORK_ERRORS:
                    body = b""
                headers_out = _headers(exc.headers)
                self._count(host, exc.code)
                self._time(host, t_attempt)
                last = Response(url, exc.code, body, headers_out, self._clock() - start, attempts, f"HTTP {exc.code}")
                if exc.code == 403 and check:
                    self.refuse(host, "refus 403")
                if exc.code not in RETRYABLE:
                    self._failures[host] = 0        # le site répond (404, 410…) : ce n'est pas une panne
                    return last
                retry_after = _parse_retry_after(_header(headers_out, "retry-after"))
                if retry_after is not None and retry_after > float(pol["max_retry_after"]):
                    # Attente demandée trop longue : on abandonne au lieu de revenir trop tôt, et plus
                    # aucune requête à cet hôte (robots.txt compris) avant l'heure demandée.
                    self._paused[host] = max(self._paused.get(host, 0.0), self._clock() + retry_after)
                    if exc.code == 429:
                        self.refuse(host, f"429, nouvelle tentative demandée dans {retry_after:.0f} s")
                    else:
                        self._note_failure(host, pol)
                    return last
            except NETWORK_ERRORS as exc:
                self._count(host, type(exc).__name__)
                self._time(host, t_attempt)
                last = Response(url, None, b"", {}, self._clock() - start, attempts, f"{type(exc).__name__}: {exc}")
            if attempt < max_retries:
                delay = float(pol["backoff"]) * (2 ** attempt)
                if retry_after is not None:
                    delay = max(delay, retry_after)
                self._sleep(delay)
        assert last is not None
        last.attempts = attempts
        if last.status == 429:
            self.refuse(host, "429 persistant après les reprises")
        else:
            self._note_failure(host, pol)
        return last

    def _note_failure(self, host: str, pol: dict[str, Any]) -> None:
        """Une adresse de plus sans réponse (délai, réseau, 5xx) ; au-delà de max_failures, l'hôte est coupé."""
        n = self._failures.get(host, 0) + 1
        self._failures[host] = n
        if n >= int(pol.get("max_failures", DEFAULT_POLICY["max_failures"])):
            self._cut(host, f"{n} adresses de suite sans réponse (délai dépassé, réseau ou erreur du serveur)")


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """Les redirections remontent comme des réponses 3xx : HttpClient._fetch les contrôle étape par étape."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):  # noqa: D401 - interface urllib
        return None


def _final_url(resp: Any) -> str | None:
    """Adresse d'arrivée d'une réponse, si l'ouvreur l'indique (un ouvreur qui suit les redirections)."""
    geturl = getattr(resp, "geturl", None)
    url = geturl() if callable(geturl) else getattr(resp, "url", None)
    return url if isinstance(url, str) and url else None


def latency_mark(client: Any) -> dict[str, int]:
    """Repère dans les mesures de durée du client, à prendre avant une source."""
    return {host: len(values) for host, values in getattr(client, "timings", {}).items()}


def latency_since(client: Any, mark: dict[str, int]) -> dict[str, dict[str, float]]:
    """Durée médiane et maximale des tentatives faites depuis le repère, par hôte.

    Sert à régler les délais d'attente sur des mesures (journal d'exécution, champ « latence »).
    """
    out: dict[str, dict[str, float]] = {}
    for host, values in getattr(client, "timings", {}).items():
        new = sorted(values[mark.get(host, 0):])
        if new:
            out[host] = {"n": len(new), "mediane_s": round(statistics.median(new), 2), "max_s": round(new[-1], 2)}
    return out


def _headers(raw: Any) -> dict[str, str]:
    if raw is None:
        return {}
    try:
        return {k: v for k, v in raw.items()}
    except AttributeError:
        return dict(raw)


def _header(headers: dict[str, str], name: str) -> str | None:
    for k, v in headers.items():
        if k.lower() == name:
            return v
    return None


def _parse_retry_after(value: str | None) -> float | None:
    if not value:
        return None
    value = value.strip()
    try:
        return max(0.0, float(value))
    except ValueError:
        pass
    try:
        when = parsedate_to_datetime(value)
    except (TypeError, ValueError):
        return None
    if when.tzinfo is None:
        when = when.replace(tzinfo=timezone.utc)
    return max(0.0, (when - datetime.now(timezone.utc)).total_seconds())
