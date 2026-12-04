"""Journal de prédictions : ajout seul, un seul écrivain, lignes chaînées par SHA-256.

Un seul écrivain : un verrou (fichier voisin « .<journal>.lock ») protège chaque écriture.
Deux commandes qui écriraient en même temps casseraient la chaîne pour toujours.
Une seule prédiction ouverte par entité, zone et type d'événement, quelle que soit la version du
modèle. Un journal plus ancien peut en contenir deux : la seconde est lue, résolue, et comptée à
part (« en double »), hors des scores d'ensemble ; chaque version garde son propre score.

Une prédiction est un événement binaire proche, avec une règle de résolution écrite
d'avance. La résolution est une nouvelle ligne, jamais une réécriture. L'empreinte de
tête se publie chaque semaine hors du dépôt (ancrage) : une chaîne gardée dans un
dépôt qu'on contrôle ne prouve aucune antériorité à elle seule.

Scores : Brier, Brier relatif au taux de base, score d'intervalle pour les délais.
Les avis de plusieurs agents nourris des mêmes données ne sont jamais extrémisés.
"""

from __future__ import annotations

import fcntl
import hashlib
import json
import time
from contextlib import contextmanager
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Iterable, Iterator

GENESIS = "0" * 64
CLOCK_TOLERANCE = timedelta(minutes=5)   # décalage d'horloge toléré, dans un sens comme dans l'autre
# Champs sans lesquels une ligne ne se lit pas : la ligne est alors signalée par verify, et ignorée.
PREDICTION_FIELDS = ("id", "created", "entity", "zone", "horizon", "probability", "event")
RESOLUTION_FIELDS = ("prediction_id", "resolved", "outcome")
EVENT_TYPES = {"ios_available", "ios_rank_top", "android_rank_top", "wikimedia_arrival", "autocomplete_contains",
               "local_offer_count", "custom"}


def canonical(obj: dict[str, Any]) -> str:
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(",", ":"), default=str)


def chain_hash(prev: str, body: dict[str, Any]) -> str:
    return hashlib.sha256((prev + canonical(body)).encode("utf-8")).hexdigest()


class LedgerError(ValueError):
    pass


class LedgerBusy(LedgerError):
    """Le verrou du journal est pris par une autre commande."""


MONTHS = ("janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre",
          "novembre", "décembre")


def date_fr(d: date | str) -> str:
    """« 3 mars 2027 »."""
    d = date.fromisoformat(d) if isinstance(d, str) else d
    return f"{d.day} {MONTHS[d.month - 1]} {d.year}"


def open_key(pred: dict[str, Any]) -> tuple[str, str, str]:
    """Clé d'unicité d'une prédiction ouverte : entité, zone et type d'événement (pas la version du modèle :
    une nouvelle version ne pose pas une deuxième fois la même question)."""
    return (pred.get("entity", ""), pred.get("zone", ""), (pred.get("event") or {}).get("type", ""))


def _when(stamp: Any) -> datetime | None:
    try:
        return datetime.fromisoformat(stamp)
    except (TypeError, ValueError):
        return None


@dataclass
class Ledger:
    """`clock` donne l'heure courante (remplaçable dans les tests). `allow_backdate` n'est
    permis que pour un journal de backtest, jamais pour le journal de production."""
    path: Path
    clock: Any = None
    allow_backdate: bool = False
    lock_timeout: float = 10.0
    _lock_depth: int = field(default=0, init=False, repr=False, compare=False)

    @property
    def lock_path(self) -> Path:
        return self.path.parent / f".{self.path.name}.lock"

    @contextmanager
    def lock(self, timeout: float | None = None):
        """Verrou exclusif d'écriture, réentrant pour un même objet.

        Attend au plus `timeout` secondes (par défaut `lock_timeout`), puis lève LedgerBusy.
        """
        if self._lock_depth:
            self._lock_depth += 1
            try:
                yield
            finally:
                self._lock_depth -= 1
            return
        self.path.parent.mkdir(parents=True, exist_ok=True)
        fh = self.lock_path.open("a")
        deadline = time.monotonic() + (self.lock_timeout if timeout is None else timeout)
        while True:
            try:
                fcntl.flock(fh.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
                break
            except BlockingIOError:
                if time.monotonic() >= deadline:
                    fh.close()
                    raise LedgerBusy("le journal est déjà utilisé par une autre commande") from None
                time.sleep(0.1)
        self._lock_depth = 1
        try:
            yield
        finally:
            self._lock_depth = 0
            fcntl.flock(fh.fileno(), fcntl.LOCK_UN)
            fh.close()

    def _now(self) -> datetime:
        return (self.clock or (lambda: datetime.now(timezone.utc)))()

    def _check_time(self, when: datetime | None, label: str) -> datetime:
        now = self._now()
        when = when or now
        if when.tzinfo is None:
            raise LedgerError(f"{label} doit porter un fuseau horaire")
        if not self.allow_backdate:
            if when > now + CLOCK_TOLERANCE:
                raise LedgerError(f"{label} dans le futur")
            if when < now - CLOCK_TOLERANCE:
                raise LedgerError(f"{label} antidaté : le journal de production n'accepte que l'heure courante")
        last = self.last_time()
        if last is not None and when < last:
            raise LedgerError(f"{label} antérieur à la dernière ligne du journal")
        return when

    def lines(self) -> Iterator[dict[str, Any]]:
        """Lignes lisibles ; une ligne illisible, ou qui n'est pas un objet JSON, est rendue sous la forme
        {"type": "illisible"}."""
        if not self.path.exists():
            return
        with self.path.open(encoding="utf-8", errors="replace") as fh:
            for n, line in enumerate(fh, start=1):
                line = line.strip()
                if not line:
                    continue
                try:
                    rec = json.loads(line)
                except json.JSONDecodeError:
                    rec = None
                yield rec if isinstance(rec, dict) else {"type": "illisible", "line": n}

    def head(self) -> str:
        last = GENESIS
        for rec in self.lines():
            last = rec.get("hash", last)
        return last

    def last_time(self) -> datetime | None:
        last = None
        for rec in self.lines():
            stamp = rec.get("created") or rec.get("resolved")
            try:
                last = datetime.fromisoformat(stamp) if stamp else last
            except (TypeError, ValueError):
                continue   # date illisible : signalée par verify
        return last

    def _append(self, body: dict[str, Any]) -> dict[str, Any]:
        with self.lock():
            prev = self.head()
            rec = {**body, "prev": prev}
            rec["hash"] = chain_hash(prev, {k: v for k, v in rec.items() if k != "hash"})
            self.path.parent.mkdir(parents=True, exist_ok=True)
            with self.path.open("a", encoding="utf-8") as fh:
                fh.write(canonical(rec) + "\n")
                fh.flush()
            return rec

    def predictions(self) -> dict[str, dict[str, Any]]:
        """Prédictions complètes ; une ligne incomplète est ignorée ici et signalée par verify."""
        out = {}
        for rec in self.lines():
            if rec.get("type") == "prediction" and all(k in rec for k in PREDICTION_FIELDS):
                out[rec["id"]] = rec
        return out

    def resolutions(self) -> dict[str, dict[str, Any]]:
        out = {}
        for rec in self.lines():
            if rec.get("type") == "resolution" and all(k in rec for k in RESOLUTION_FIELDS):
                out[rec["prediction_id"]] = rec
        return out

    def open_predictions(self) -> dict[str, dict[str, Any]]:
        res = self.resolutions()
        return {pid: p for pid, p in self.predictions().items() if pid not in res}

    def open_keys(self) -> set[tuple[str, str, str]]:
        """(entité, zone, type d'événement) des prédictions non résolues."""
        return {open_key(p) for p in self.open_predictions().values()}

    def predict(self, *, entity: str, zone: str, question: str, event: dict[str, Any], horizon: date,
                probability: float, model_version: str, created: datetime | None = None,
                friction_class: str | None = None, justification: str = "",
                interval_days: dict[str, float | None] | None = None,
                inputs: dict[str, Any] | None = None) -> dict[str, Any]:
        """`interval_days` : P10, P50, P90 du délai ; une borne vaut None quand la loi n'en a pas
        (part « n'arrive jamais » trop grande). Elle n'est alors jamais notée par le score d'intervalle."""
        with self.lock():
            return self._predict(entity=entity, zone=zone, question=question, event=event, horizon=horizon,
                                 probability=probability, model_version=model_version, created=created,
                                 friction_class=friction_class, justification=justification,
                                 interval_days=interval_days, inputs=inputs)

    def _predict(self, *, entity, zone, question, event, horizon, probability, model_version, created,
                 friction_class, justification, interval_days, inputs) -> dict[str, Any]:
        created = self._check_time(created, "created")
        if not 0.0 <= probability <= 1.0:
            raise LedgerError("probabilité hors de [0 ; 1]")
        if event.get("type") not in EVENT_TYPES:
            raise LedgerError(f"type d'événement inconnu : {event.get('type')}")
        if "rule" not in event:
            raise LedgerError("règle de résolution manquante : elle doit être écrite avant la prédiction")
        if horizon <= created.date():
            raise LedgerError("l'horizon doit être postérieur à la date de la prédiction")
        if interval_days:
            known = [interval_days.get(k) for k in ("p10", "p50", "p90")]
            known = [v for v in known if v is not None]
            if known != sorted(known) or any(v < 0 for v in known):
                raise LedgerError("intervalle incohérent (p10 ≤ p50 ≤ p90 attendu)")
        body = {"type": "prediction", "created": created.astimezone(timezone.utc).isoformat(),
                "entity": entity, "zone": zone, "question": question, "event": event,
                "horizon": horizon.isoformat(), "probability": round(probability, 4),
                "model_version": model_version, "friction_class": friction_class,
                "justification": justification, "interval_days": interval_days, "inputs": inputs or {}}
        body["id"] = hashlib.sha256(canonical(body).encode("utf-8")).hexdigest()[:16]
        if body["id"] in self.predictions():
            raise LedgerError("prédiction déjà enregistrée")
        if open_key(body) in self.open_keys():
            raise LedgerError("une prédiction est déjà ouverte pour cette entité, cette zone et cet événement "
                              "(quelle que soit la version du modèle)")
        return self._append(body)

    def resolve(self, prediction_id: str, *, outcome: int | None, evidence: dict[str, Any],
                resolved: datetime | None = None, observed_delay_days: float | None = None) -> dict[str, Any]:
        """outcome : 1 arrivé, 0 non arrivé à l'horizon, None annulée (données manquantes)."""
        with self.lock():
            return self._resolve(prediction_id, outcome=outcome, evidence=evidence, resolved=resolved,
                                 observed_delay_days=observed_delay_days)

    def _resolve(self, prediction_id: str, *, outcome: int | None, evidence: dict[str, Any],
                 resolved: datetime | None, observed_delay_days: float | None) -> dict[str, Any]:
        resolved = self._check_time(resolved, "resolved")
        preds = self.predictions()
        if prediction_id not in preds:
            raise LedgerError(f"prédiction inconnue : {prediction_id}")
        pred = preds[prediction_id]
        if resolved < datetime.fromisoformat(pred["created"]):
            raise LedgerError("résolution antérieure à la prédiction")
        if outcome == 0 and resolved.date() < date.fromisoformat(pred["horizon"]):
            raise LedgerError("« non arrivé » ne se constate qu'à l'horizon, pas avant")
        if prediction_id in self.resolutions():
            raise LedgerError("prédiction déjà résolue")
        if outcome not in (0, 1, None):
            raise LedgerError("issue attendue : 0, 1 ou None (annulée)")
        return self._append({"type": "resolution", "prediction_id": prediction_id,
                             "resolved": resolved.astimezone(timezone.utc).isoformat(), "outcome": outcome,
                             "status": "annulee" if outcome is None else "resolue", "evidence": evidence,
                             "observed_delay_days": observed_delay_days})

    def verify(self, anchors_path: Path | None = None) -> list[str]:
        """Chaîne intacte, et conforme aux ancres publiées ? Renvoie la liste des ruptures."""
        problems, prev = [], GENESIS
        heads: list[str] = []
        for n, rec in enumerate(self.lines(), start=1):
            if rec.get("type") == "illisible":
                problems.append(f"ligne {n} : illisible")
                heads.append("")
                continue
            kind = rec.get("type")
            if kind is None:
                problems.append(f"ligne {n} : type manquant")
            for name, label, fields in (("prediction", "prédiction", PREDICTION_FIELDS),
                                        ("resolution", "résolution", RESOLUTION_FIELDS)):
                missing = [k for k in fields if k not in rec]
                if kind == name and missing:
                    problems.append(f"ligne {n} : {label} incomplète (manque {', '.join(missing)})")
            heads.append(rec.get("hash", ""))
            if rec.get("prev") != prev:
                problems.append(f"ligne {n} : maillon précédent inattendu")
            expected = chain_hash(rec.get("prev", ""), {k: v for k, v in rec.items() if k != "hash"})
            if rec.get("hash") != expected:
                problems.append(f"ligne {n} : empreinte invalide (ligne modifiée ?)")
            prev = rec.get("hash", "")
        if anchors_path is not None and Path(anchors_path).exists():
            for line in Path(anchors_path).read_text(encoding="utf-8").splitlines():
                if not line.strip():
                    continue
                anchor = json.loads(line)
                k = int(anchor["lines"])
                if k > len(heads):
                    problems.append(f"ancre du {anchor['at']} : le journal a été tronqué ({len(heads)} lignes au lieu d'au moins {k})")
                elif k and heads[k - 1] != anchor["head"]:
                    problems.append(f"ancre du {anchor['at']} : la ligne {k} ne correspond plus (journal réécrit)")
        return problems

    def anchor(self, anchors_path: Path, when: datetime) -> dict[str, Any]:
        """Note l'empreinte de tête, à publier hors du dépôt (horodatage externe)."""
        with self.lock():
            entry = {"at": when.astimezone(timezone.utc).isoformat(), "head": self.head(),
                     "lines": sum(1 for _ in self.lines())}
            anchors_path.parent.mkdir(parents=True, exist_ok=True)
            with anchors_path.open("a", encoding="utf-8") as fh:
                fh.write(canonical(entry) + "\n")
            return entry


# ---------------------------------------------------------------- scores

def brier(pairs: Iterable[tuple[float, int]]) -> float | None:
    pairs = list(pairs)
    if not pairs:
        return None
    return sum((p - o) ** 2 for p, o in pairs) / len(pairs)


def brier_skill(pairs: Iterable[tuple[float, int]]) -> float | None:
    """1 - BS / BS de référence (taux de base observé). > 0 : mieux que le taux de base."""
    pairs = list(pairs)
    if not pairs:
        return None
    base = sum(o for _, o in pairs) / len(pairs)
    ref = brier((base, o) for _, o in pairs)
    bs = brier(pairs)
    if not ref:
        return None
    return 1.0 - bs / ref


def interval_score(lower: float, upper: float, observed: float, alpha: float = 0.2) -> float:
    """Score d'intervalle de Gneiting et Raftery (plus bas = meilleur) pour un intervalle à (1 - alpha)."""
    score = upper - lower
    if observed < lower:
        score += (2 / alpha) * (lower - observed)
    elif observed > upper:
        score += (2 / alpha) * (observed - upper)
    return score


def duplicates(preds: dict[str, dict[str, Any]], res: dict[str, dict[str, Any]]) -> set[str]:
    """Prédictions écrites alors qu'une autre était encore ouverte pour la même entité, zone et événement.

    Un journal écrit avant la règle « une seule ouverte, quelle que soit la version » peut en contenir :
    la même issue y serait comptée deux fois. Elles restent lues et résolues, hors des scores d'ensemble.
    """
    seen: dict[tuple, list[str]] = {}
    out = set()
    for pid, p in sorted(preds.items(), key=lambda kv: (_when(kv[1]["created"]) or datetime.min.replace(
            tzinfo=timezone.utc), kv[0])):
        created = _when(p["created"])
        earlier = seen.setdefault(open_key(p), [])
        for q in earlier:
            closed = _when(res[q]["resolved"]) if q in res else None
            if q not in res or (created is not None and closed is not None and closed > created):
                out.add(pid)
                break
        earlier.append(pid)
    return out


def scoreboard(ledger: Ledger, min_per_class: int = 50) -> dict[str, Any]:
    """Scores agrégés, et par classe seulement quand une classe a assez de prédictions résolues.

    Les prédictions en double (voir duplicates) sont comptées à part, hors des scores d'ensemble ;
    « by_version » note chaque version du modèle sur ses propres prédictions.
    """
    all_preds, res = ledger.predictions(), ledger.resolutions()
    doubles = duplicates(all_preds, res)
    by_version: dict[str, dict[str, Any]] = {}
    for pid, p in all_preds.items():
        v = by_version.setdefault(str(p.get("model_version", "")), {"predictions": 0, "pairs": []})
        v["predictions"] += 1
        if pid in res and res[pid]["outcome"] is not None:
            v["pairs"].append((p["probability"], res[pid]["outcome"]))
    preds = {pid: p for pid, p in all_preds.items() if pid not in doubles}
    resolved = [(preds[pid], r) for pid, r in res.items() if r["outcome"] is not None and pid in preds]
    pairs = [(p["probability"], r["outcome"]) for p, r in resolved]
    by_class: dict[str, list[tuple[float, int]]] = {}
    for p, r in resolved:
        by_class.setdefault(p.get("friction_class") or "?", []).append((p["probability"], r["outcome"]))
    intervals = []
    unbounded = 0
    for p, r in resolved:
        iv = p.get("interval_days")
        if not iv:
            continue
        if iv.get("p10") is None or iv.get("p90") is None:
            unbounded += 1  # pas de borne haute : jamais noté, compté à part
            continue
        observed = r.get("observed_delay_days")
        if observed is None and r["outcome"] == 0:
            # Jamais arrivé à l'horizon : le délai est au moins celui de l'horizon (observation censurée).
            # Il peut encore tomber dans l'intervalle : pas de pénalité sous le P10, seulement au-delà du P90.
            at_least = (date.fromisoformat(p["horizon"]) - datetime.fromisoformat(p["created"]).date()).days
            intervals.append(interval_score(iv["p10"], iv["p90"], max(iv["p10"], at_least)))
        elif observed is not None:
            intervals.append(interval_score(iv["p10"], iv["p90"], observed))
    return {
        "predictions": len(all_preds), "resolved": len(resolved),
        "cancelled": sum(1 for pid, r in res.items() if r["outcome"] is None and pid in preds),
        "open": sum(1 for pid in preds if pid not in res),
        "duplicates": len(doubles),
        "brier": brier(pairs), "brier_skill": brier_skill(pairs),
        "mean_interval_score": sum(intervals) / len(intervals) if intervals else None,
        "intervals_unbounded": unbounded,
        "next_horizon": min((p["horizon"] for pid, p in preds.items() if pid not in res), default=None),
        "by_class": {k: {"n": len(v), "brier": brier(v)} for k, v in by_class.items() if len(v) >= min_per_class},
        "by_class_note": f"détail par classe affiché à partir de {min_per_class} prédictions résolues",
        "by_version": {k: {"predictions": v["predictions"], "resolved": len(v["pairs"]), "brier": brier(v["pairs"])}
                       for k, v in sorted(by_version.items())},
    }


def render_board(board: dict[str, Any], problems: list[str]) -> str:
    """Bilan du journal en français simple, pour le téléphone."""
    lines = ["Journal intact." if not problems else
             f"Journal abîmé ({len(problems)} problème{'s' if len(problems) > 1 else ''}) : " + " ; ".join(problems[:3])]
    lines.append(f"{board['open']} prévision{'s' if board['open'] > 1 else ''} ouverte{'s' if board['open'] > 1 else ''}, "
                 f"{board['resolved']} résolue{'s' if board['resolved'] > 1 else ''}, "
                 f"{board['cancelled']} annulée{'s' if board['cancelled'] > 1 else ''}.")
    n = board.get("duplicates", 0)
    if n:
        s = "s" if n > 1 else ""
        lines.append(f"{n} prévision{s} en double, hors des scores : écrite{s} quand la même question "
                     f"était déjà ouverte.")
    if board["resolved"] == 0:
        if board.get("next_horizon"):
            lines.append(f"Pas encore de score. Premier bilan le {date_fr(board['next_horizon'])}.")
        else:
            lines.append("Pas encore de score : aucune prévision écrite.")
        return "\n".join(lines)
    lines.append(f"Score de Brier : {board['brier']:.3f} (0 = parfait, 0,25 = pile ou face).".replace(".", ",", 1)
                 if board["brier"] is not None else "Score de Brier : aucun.")
    skill = board.get("brier_skill")
    if skill is not None:
        lines.append("Mieux que le simple taux de base." if skill > 0 else "Pas mieux que le simple taux de base.")
    if board.get("intervals_unbounded"):
        lines.append(f"{board['intervals_unbounded']} délai(s) sans borne haute, non notés.")
    return "\n".join(lines)
