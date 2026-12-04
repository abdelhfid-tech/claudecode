"""Backtest pré-enregistré, sans réseau : la table de délais a priori face aux cas connus.

    python -m radar backtest [--json] [--dry-run]

Règles, références et critères : config/backtest.toml ; cas : config/backtest_cases.toml.
Les deux fichiers ont été commités avant la première exécution. Leur empreinte, avec celle
de config/priors.toml, nomme la version ; les prédictions et leurs résolutions sont écrites
dans <espace>/ledger/backtest-<version>.jsonl (journal antidaté, réservé au backtest),
une seule fois par version.

Le modèle testé est la table de classes seule (pas de mise à jour par pays relais). Il est
comparé à deux références naïves : le taux de base (B0) et un délai constant de 90 jours (B1).
Une annexe décrit la cohorte des apps d'après les dates de sortie par vitrine : elle est hors
critères, car ces dates sous-estiment les arrivées tardives.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import tomllib
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from statistics import median
from typing import Any

from . import analysis, paths, settings
from .diffusion import Priors
from .ledger import Ledger, LedgerError, brier, canonical, date_fr, interval_score
from .storage import RawStore

PAYS = {"FR": "France", "MA": "Maroc"}


def pct(x: float) -> str:
    """« 75 % », avec l'espace française."""
    return f"{round(100 * x)} %"


# ------------------------------------------------------------------ chargement

def load_config() -> dict[str, Any]:
    return settings.load("backtest")


def load_cases(path: Path | None = None) -> list[dict[str, Any]]:
    """Les cas du dépôt (jamais fusionnés avec l'espace : ils sont figés)."""
    path = path or paths.CONFIG_DIR / "backtest_cases.toml"
    return tomllib.loads(Path(path).read_text(encoding="utf-8")).get("cas", [])


def version(cfg: dict[str, Any], cases: list[dict[str, Any]], priors_raw: dict[str, Any]) -> str:
    digest = hashlib.sha256(canonical({"backtest": cfg, "cas": cases, "priors": priors_raw}).encode("utf-8"))
    return "bt-" + digest.hexdigest()[:12]


def _as_date(v: Any) -> date:
    return v if isinstance(v, date) else date.fromisoformat(str(v))


def observation(case: dict[str, Any], zone: str) -> dict[str, Any] | None:
    """Délai observé (jours après t0) ou censure ; None si le pays n'est pas noté pour ce cas."""
    item = case.get(zone)
    if not isinstance(item, dict) or case.get("non_note"):
        return None
    t0 = _as_date(case["t0"])
    if "delai" in item:
        d = int(item["delai"])
    elif "arrivee" in item:
        d = (_as_date(item["arrivee"]) - t0).days
    elif "absent_au" in item:
        return {"censure": (_as_date(item["absent_au"]) - t0).days, "en_avance": False}
    else:
        return None
    return {"delai": max(0, d), "en_avance": d < 0}


# ------------------------------------------------------------------ évaluation

def items(cases: list[dict[str, Any]], cfg: dict[str, Any], priors: Priors) -> list[dict[str, Any]]:
    """Un élément par (cas, pays, horizon) dont l'issue est connue."""
    out = []
    for case in cases:
        for zone in cfg.get("zones", ["FR", "MA"]):
            obs = observation(case, zone)
            if obs is None:
                continue
            prior = priors.get(case["classe"], zone)
            if prior is None:
                continue
            q10, q50, q90 = (prior.quantile(q) for q in cfg.get("quantiles", [0.1, 0.5, 0.9]))
            for h in cfg.get("horizons", [30, 90, 365]):
                if "delai" in obs:
                    outcome = int(obs["delai"] <= h)
                elif h <= obs["censure"]:
                    outcome = 0
                else:
                    continue  # absent à une date antérieure à l'horizon : issue inconnue
                out.append({"cas": case["id"], "nom": case["nom"], "jeu": case["jeu"], "zone": zone,
                            "classe": case["classe"], "t0": _as_date(case["t0"]), "horizon": h,
                            "issue": outcome, "p_modele": prior.cdf(h),
                            "p_constant": 1.0 if h >= cfg.get("references", {}).get("delai_constant_jours", 90) else 0.0,
                            "delai": obs.get("delai"), "censure": obs.get("censure"), "en_avance": obs["en_avance"],
                            "p10": q10, "p50": q50, "p90": q90})
    return out


def base_rates(rows: list[dict[str, Any]]) -> dict[int, float]:
    """Taux de base par horizon, appris sur les cas d'ajustement (B0)."""
    out = {}
    for h in sorted({r["horizon"] for r in rows}):
        fit = [r["issue"] for r in rows if r["horizon"] == h and r["jeu"] == "ajustement"]
        out[h] = sum(fit) / len(fit) if fit else 0.5
    return out


def _delays(rows: list[dict[str, Any]], cfg: dict[str, Any]) -> dict[str, Any]:
    """Intervalles et erreurs sur le délai, un seul point par (cas, pays)."""
    seen, covered, missed, unbounded, unknown, scores, err_model, err_const = set(), 0, 0, 0, 0, [], [], []
    const = cfg.get("references", {}).get("delai_constant_jours", 90)
    for r in rows:
        key = (r["cas"], r["zone"])
        if key in seen:
            continue
        seen.add(key)
        if r["p10"] is None or r["p90"] is None:
            unbounded += 1
        elif r["delai"] is not None:
            ok = r["p10"] <= r["delai"] <= r["p90"]
            covered += ok
            missed += not ok
            scores.append(interval_score(r["p10"], r["p90"], r["delai"]))
        elif r["censure"] is not None and r["p90"] < r["censure"]:
            missed += 1  # toujours absent après la borne haute
        else:
            unknown += 1
        if r["delai"] is not None:
            if r["p50"] is not None:
                err_model.append(abs(math.log1p(r["delai"]) - math.log1p(r["p50"])))
            err_const.append(abs(math.log1p(r["delai"]) - math.log1p(const)))
    n = covered + missed
    return {"couples": len(seen), "couverts": covered, "manques": missed, "sans_borne": unbounded,
            "indetermines": unknown, "couverture": covered / n if n else None,
            "score_intervalle_moyen": sum(scores) / len(scores) if scores else None,
            "erreur_log_modele": median(err_model) if err_model else None,
            "erreur_log_constant": median(err_const) if err_const else None}


def evaluate(cases: list[dict[str, Any]], cfg: dict[str, Any], priors: Priors) -> dict[str, Any]:
    """Scores par jeu (ajustement, test, tous) et verdict sur les cas de test. Pur, sans écriture."""
    rows = items(cases, cfg, priors)
    b0 = base_rates(rows)
    for r in rows:
        r["p_base"] = b0[r["horizon"]]
    sets: dict[str, Any] = {}
    for name, keep in (("test", lambda r: r["jeu"] == "test"), ("ajustement", lambda r: r["jeu"] == "ajustement"),
                       ("tous", lambda r: True)):
        sub = [r for r in rows if keep(r)]
        per_h = {}
        for h in sorted({r["horizon"] for r in rows}):
            hs = [r for r in sub if r["horizon"] == h]
            bm = brier((r["p_modele"], r["issue"]) for r in hs)
            bb = brier((r["p_base"], r["issue"]) for r in hs)
            bc = brier((r["p_constant"], r["issue"]) for r in hs)
            per_h[h] = {"n": len(hs), "brier_modele": bm, "brier_base": bb, "brier_constant": bc,
                        "bss": (1 - bm / bb) if bm is not None and bb else None}
        sets[name] = {"horizons": per_h, "delais": _delays(sub, cfg)}
    crit = cfg.get("criteres", {})
    test = sets["test"]
    checks = []
    enough = test["delais"]["couples"] >= int(crit.get("couples_test_min", 8))
    checks.append({"critere": f"au moins {crit.get('couples_test_min', 8)} couples cas-pays de test",
                   "ok": enough, "valeur": test["delais"]["couples"]})
    for h in crit.get("horizons_bss", [90, 365]):
        bss = test["horizons"].get(h, {}).get("bss")
        checks.append({"critere": f"gain sur le taux de base à {h} jours (Brier relatif, au-dessus de 0)",
                       "valeur": bss,
                       "ok": bss is not None and bss > float(crit.get("bss_min", 0.0))})
    cov = test["delais"]["couverture"]
    lo, hi = float(crit.get("couverture_min", 0.65)), float(crit.get("couverture_max", 0.95))
    # Une couverture sur quelques délais ne dit rien : en dessous du minimum, le critère n'est pas testable.
    scored = test["delais"]["couverts"] + test["delais"]["manques"]
    need = int(crit.get("intervalles_min", crit.get("couples_test_min", 8)))
    testable = scored >= need
    checks.append({"critere": f"couverture des intervalles à 80 % entre {pct(lo)} et {pct(hi)}", "valeur": cov,
                   "ok": testable and cov is not None and lo <= cov <= hi, "testable": testable,
                   "intervalles": scored, "intervalles_min": need})
    passed = all(c["ok"] for c in checks)
    if not enough:
        verdict = "Trop peu de cas de test pour conclure : le radar reste en mode « veille et statut »."
    elif not testable and all(c["ok"] for c in checks[:-1]):
        verdict = (f"Couverture des intervalles non testable ({scored} délais notés, {need} au minimum) : pas "
                   "d'acceptation. Le radar reste en mode « veille et statut », sans probabilités affichées.")
    elif passed:
        verdict = ("Les critères passent sur les cas de test. Mais la table a été calée sur une partie de ces cas : "
                   "ce n'est pas une validation. Les probabilités restent hors de l'affichage ; le journal tranchera.")
    else:
        verdict = ("Échec : le radar reste en mode « veille et statut », sans probabilités affichées. "
                   "Nouvel essai à 6 mois, avec les arrivées datées par le journal.")
    return {"items": rows, "taux_de_base": b0, "jeux": sets, "criteres": checks, "accepte": passed and enough,
            "verdict": verdict,
            "cas": {"total": len(cases), "test": sum(1 for c in cases if c["jeu"] == "test"),
                    "non_notes": [{"id": c["id"], "raison": c["non_note"]} for c in cases if c.get("non_note")]}}


# ------------------------------------------------------------------ annexe descriptive

def cohort(store: RawStore, day: date | None = None, cfg: dict[str, Any] | None = None) -> dict[str, Any] | None:
    """Cohorte des apps sorties aux États-Unis, d'après les dates de sortie par vitrine. Hors critères.

    La date de sortie d'une vitrine ne date pas une ouverture tardive : une app ouverte tard porte
    souvent la date d'origine. Les parts « même jour » sont donc des plafonds, et les arrivées
    tardives des planchers (« au moins »).
    """
    cfg = (cfg if cfg is not None else load_config()).get("annexe", {})
    d = analysis.latest_day(store, "apple_lookup", day)
    if not d:
        return None
    since = _as_date(cfg.get("depuis", "2020-05-01"))
    follow = int(cfg.get("suivi_jours", 90))
    release: dict[str, dict[str, date]] = {}
    for r in store.read("apple_lookup", d):
        if r.get("kind") != "availability" or not r["key"].startswith("ios:"):
            continue
        rel = (r.get("meta") or {}).get("release_date")
        if r["value"] and rel:
            try:
                release.setdefault(r["key"], {})[r["zone"]] = date.fromisoformat(rel)
            except ValueError:
                continue
    out: dict[str, Any] = {"releve": d.isoformat(), "zones": {}}
    us = {k: z["US"] for k, z in release.items() if "US" in z and z["US"] >= since}
    for zone in ("FR", "MA"):
        same = later = absent = 0
        late: dict[int, list[int]] = {a: [0, 0] for a in cfg.get("anciennetes", [30, 90, 180])}
        for key, t0 in us.items():
            local = release[key].get(zone)
            delay = (local - t0).days if local else None
            if delay is None:
                absent += 1
            elif delay <= 0:
                same += 1
            else:
                later += 1
            for a, cell in late.items():
                if t0 + timedelta(days=a + follow) > d:
                    continue
                if delay is None or delay > a:
                    cell[1] += 1
                    cell[0] += delay is not None and delay <= a + follow
        n = len(us)
        out["zones"][zone] = {"apps": n, "meme_jour_ou_avant": same, "plus_tard": later, "absentes": absent,
                              "arrivees_tardives": {str(a): {"arrivees": c[0], "encore_absentes": c[1]}
                                                    for a, c in late.items()}}
    return out


# ------------------------------------------------------------------ exécution

def write_ledger(ev: dict[str, Any], path: Path, ver: str, now: datetime) -> dict[str, Any]:
    """Écrit prédictions et résolutions dans l'ordre du temps, une seule fois par version."""
    led = Ledger(path, clock=lambda: now, allow_backdate=True)
    if path.exists() and any(True for _ in led.lines()):
        problems = led.verify()
        return {"chemin": str(path), "deja_ecrit": True, "lignes": sum(1 for _ in led.lines()),
                "chaine_intacte": not problems}
    events = []
    for r in ev["items"]:
        t0 = datetime(r["t0"].year, r["t0"].month, r["t0"].day, tzinfo=timezone.utc)
        events.append((t0, 0, r))
        events.append((t0 + timedelta(days=r["horizon"]), 1, r))
    events.sort(key=lambda e: (e[0], e[1], e[2]["cas"], e[2]["zone"], e[2]["horizon"]))
    ids: dict[tuple, str] = {}
    with led.lock():
        for when, kind, r in events:
            key = (r["cas"], r["zone"], r["horizon"])
            if kind == 0:
                iv = {"p10": r["p10"], "p50": r["p50"], "p90": r["p90"]}
                rec = led.predict(entity=f"cas:{r['cas']}:{r['horizon']}j", zone=r["zone"],
                                  question=f"{r['nom']} en {PAYS.get(r['zone'], r['zone'])} dans les {r['horizon']} jours ?",
                                  event={"type": "custom", "rule": "date d'arrivée tirée de l'étude, section 8.1"},
                                  horizon=when.date() + timedelta(days=r["horizon"]),
                                  probability=r["p_modele"], model_version=ver, created=when,
                                  friction_class=r["classe"], justification=f"jeu {r['jeu']}",
                                  interval_days={k: (round(v, 1) if v is not None else None) for k, v in iv.items()},
                                  inputs={"p_base": r["p_base"], "p_constant": r["p_constant"]})
                ids[key] = rec["id"]
            else:
                led.resolve(ids[key], outcome=r["issue"], resolved=when,
                            evidence={"delai": r["delai"], "censure": r["censure"], "en_avance": r["en_avance"]},
                            observed_delay_days=r["delai"])
    return {"chemin": str(path), "deja_ecrit": False, "lignes": sum(1 for _ in led.lines()),
            "chaine_intacte": not led.verify()}


def run(now: datetime, store: RawStore | None = None, ledger_dir: Path | None = None, dry_run: bool = False,
        cfg: dict[str, Any] | None = None, cases: list[dict[str, Any]] | None = None,
        priors: Priors | None = None) -> dict[str, Any]:
    cfg = cfg if cfg is not None else load_config()
    cases = cases if cases is not None else load_cases()
    priors = priors or Priors()
    ver = version(cfg, cases, priors.raw)
    ev = evaluate(cases, cfg, priors)
    out = {"version": ver, "gel": str(cfg.get("gel", "")), **{k: v for k, v in ev.items() if k != "items"},
           "couples_notes": len({(r["cas"], r["zone"]) for r in ev["items"]}), "journal": None,
           "annexe_cohorte": cohort(store, now.date(), cfg) if store is not None else None}
    if not dry_run and ledger_dir is not None:
        try:
            out["journal"] = write_ledger(ev, Path(ledger_dir) / f"backtest-{ver}.jsonl", ver, now)
        except LedgerError as exc:
            out["journal"] = {"erreur": str(exc)}
    return out


def _num(x: float | None, digits: int = 3) -> str:
    return "—" if x is None else f"{x:.{digits}f}".replace(".", ",")


def render(out: dict[str, Any]) -> str:
    gel = f" (gel du {date_fr(out['gel'])})" if out.get("gel") else ""
    c = out["cas"]
    lines = [f"Backtest pré-enregistré, version {out['version']}{gel}",
             f"{c['total']} cas, dont {c['test']} de test ; {out['couples_notes']} couples cas-pays notés ; "
             f"{len(c['non_notes'])} cas non notés.",
             "Attention : la table de délais a été calée sur une partie de ces cas. Ce n'est pas une validation.",
             "", "Score de Brier sur les cas de test (0 = parfait ; plus bas = mieux) :",
             f"{'horizon':>8} {'modèle':>8} {'taux de base':>13} {'délai 90 j':>11} {'n':>3}"]
    for h, s in out["jeux"]["test"]["horizons"].items():
        lines.append(f"{str(h) + ' j':>8} {_num(s['brier_modele']):>8} {_num(s['brier_base']):>13} "
                     f"{_num(s['brier_constant']):>11} {s['n']:>3}")
    dl = out["jeux"]["test"]["delais"]
    cov = "—" if dl["couverture"] is None else pct(dl["couverture"])
    lines.append(f"Intervalles à 80 % : {dl['couverts']} délai(s) dedans, {dl['manques']} dehors ({cov}) ; "
                 f"{dl['sans_borne']} sans borne haute, non notés.")
    lines.append(f"Erreur médiane sur le délai (log) : modèle {_num(dl['erreur_log_modele'], 2)}, "
                 f"délai constant {_num(dl['erreur_log_constant'], 2)}.")
    lines.append("")
    for chk in out["criteres"]:
        val = chk["valeur"]
        val = pct(val) if isinstance(val, float) and "couverture" in chk["critere"] else (
            _num(val) if isinstance(val, float) else val)
        if chk.get("testable") is False:
            val = f"non testable : {chk['intervalles']} délais notés, {chk['intervalles_min']} au minimum"
        lines.append(f"{'OK ' if chk['ok'] else 'NON'} {chk['critere']} : {val}")
    lines.append(f"Verdict : {out['verdict']}")
    j = out.get("journal")
    if j and "erreur" in j:
        lines.append(f"Journal du backtest non écrit : {j['erreur']}")
    elif j:
        lines.append(f"Journal du backtest {'déjà écrit pour cette version' if j['deja_ecrit'] else 'écrit'} : "
                     f"{j['lignes']} lignes, chaîne {'intacte' if j['chaine_intacte'] else 'ABÎMÉE'}.")
    co = out.get("annexe_cohorte")
    if co:
        lines += ["", f"Annexe, hors critères (dates de sortie par vitrine, relevé du {date_fr(co['releve'])}) :",
                  "les arrivées tardives y sont sous-estimées ; les parts tardives sont des planchers."]
        for zone, z in co["zones"].items():
            if not z["apps"]:
                continue
            lines.append(f"  {PAYS[zone]} : {z['apps']} apps sorties aux États-Unis ; même jour ou avant "
                         f"{pct(z['meme_jour_ou_avant'] / z['apps'])}, plus tard {pct(z['plus_tard'] / z['apps'])}, "
                         f"absentes {pct(z['absentes'] / z['apps'])}.")
            for a, cell in z["arrivees_tardives"].items():
                if cell["encore_absentes"]:
                    lines.append(f"    encore absentes après {a} jours : au moins {cell['arrivees']} sur "
                                 f"{cell['encore_absentes']} arrivées dans les 90 jours suivants.")
    return "\n".join(lines)


def cmd_backtest(args: argparse.Namespace) -> int:
    now = datetime.now(timezone.utc)
    out = run(now, RawStore(paths.data_dir()), paths.workspace() / "ledger", dry_run=args.dry_run)
    if args.json:
        print(json.dumps(out, ensure_ascii=False, indent=1, default=str))
    else:
        print(render(out))
    return 0


def register(sub) -> None:
    b = sub.add_parser("backtest", help="backtest pré-enregistré, sans réseau : la table de délais face aux cas connus")
    b.add_argument("--dry-run", action="store_true", help="calculer sans écrire le journal du backtest")
    b.add_argument("--json", action="store_true")
    b.set_defaults(func=cmd_backtest)
