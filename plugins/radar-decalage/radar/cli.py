"""Interface en ligne de commande : python -m radar <commande>. Aide d'une commande : radar <commande> -h.

Relevés et santé
  collect      relève les sources (sans option : la collecte quotidienne ; --cadence hourly ou weekly, --only)
  rattrapage   reprend les relevés de la semaine en retard (lancé chaque jour par le cron)
  health       santé des relevés : dernier relevé complet, retards, alertes
  sources      registre des sources, sources prévues et angles morts
  watchlist    liste de suivi des apps et termes interrogés
  termes       termes suivis : cherchés à Dubaï ou aux USA, installés au Maroc, à réexaminer
  saisie       noter un repérage fait à la main (TikTok, Instagram, boutique), le suivre chaque lundi
  palmares     noter et comparer les 10 meilleures ventes d'Amazon.fr et de Jumia Maroc, rayon par rayon
  descriptions descriptions en français des apps et produits venus d'ailleurs : ce qui manque, les écrire

Le magasin
  semaine      plan de la semaine : actions datées, magasin, vue d'ensemble, état du relevé (et envoi au flux n8n)
  assortiment  familles d'un commerce de Fès : à mettre en avant, tester, vendre en ligne ou réduire
  commande     commande d'une saison : prix conseillés, répartition du budget, pièces à vendre
  achats       première commande : produits gagnants, pièces pour Jumia et pour le magasin, où acheter
  valise       dans l'avion, dans les deux sens : produits à déclarer, gratuité, droit et TVA, marge, verdict
  ventes       ventes du magasin : importer un fichier ou vos ventes Jumia (--jumia), puis réassortir, revoir, garder ou sortir
  fiche        fiche d'un produit à la demande : Fès, Casablanca, Maroc et les trois notes
  pros         professionnels de Fès à appeler cette semaine ; noter un appel
  idee         noter une idée de produit, vérifiée le lundi suivant
  precisions   suggestions retenues ou écartées pour un concept de l'assortiment

La vue d'ensemble
  gaps         apps fortes à l'origine, indisponibles en France ou au Maroc
  detecter     statuts par pays, arrivées, prévisions écrites au journal
  ledger       journal des prévisions : chaîne, ancres, scores (--anchor : noter l'empreinte)
  backtest     backtest pré-enregistré de la table de délais, sans réseau
  villes       tendances et métiers locaux, ville par ville (--decalage casablanca:fes)
  produits     produits recherchés au Maroc : installés à Casablanca, pas encore à Fès
  demande      ce que les gens cherchent au Maroc : prix, lieux, apprendre, gagner de l'argent
  reactive     candidats du jour pour le contenu réactif (et envoi au flux n8n)
  verrous      pages officielles des plateformes et des paiements : ouvertures et fermetures à relire
  rules        contrôle des règles par pays (validité, échéances)
  incitations  aides et freins : douane, fiscalité, aides, règles (Maroc, France)
  initiatives  classement des modèles d'activité (--scenario profil_ia par défaut du plan)
  scores       notes sur 100 : modèles (note du classement ; ses parts : rentabilité, faisabilité, atouts), produits, assortiment

Tableau de bord et envoi
  export       jeux de données du tableau de bord dans un dossier (et instantané de la semaine)
  envoyer-plan envoyer au flux n8n un plan déjà calculé par « semaine --json »
  liaison      tester la liaison avec n8n (« Liaison OK » sur Telegram)
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from . import __version__, health, paths, settings
from .collectors import BY_NAME, REGISTRY
from .initiatives import SCENARIO_DEFAUT
from .collectors.base import Context
from .net import HttpClient
from .storage import AlreadyRunning, RawStore, RunLog, iso, lecture_du_releve, load_json, run_lock, save_json
from .watchlist import Watchlist, load_terms


def _state_path() -> Path:
    return paths.data_dir() / "state.json"


def http_delta(before: dict[str, dict[str, int]], after: dict[str, dict[str, int]]) -> dict[str, dict[str, int]]:
    """Statuts HTTP comptés pendant l'exécution d'une source, par hôte."""
    out: dict[str, dict[str, int]] = {}
    for host, counts in after.items():
        diff = {st: n - before.get(host, {}).get(st, 0) for st, n in counts.items()}
        diff = {st: n for st, n in diff.items() if n > 0}
        if diff:
            out[host] = diff
    return out


def select_sources(sources_cfg: dict[str, Any], only: list[str] | None, cadence: str | None) -> list[type]:
    chosen = []
    for cls in REGISTRY:
        cfg = sources_cfg.get(cls.name, {})
        if only:
            if cls.name in only:
                chosen.append(cls)
            continue
        if not cfg.get("enabled", True):
            continue
        src = cfg.get("cadence", cls.cadence)
        if cadence == "hourly" and src != "hourly":
            continue
        if cadence == "weekly" and src != "weekly":
            continue
        if cadence == "daily" and src == "weekly":
            continue
        chosen.append(cls)
    return chosen


def cmd_collect(args: argparse.Namespace) -> int:
    sources_raw = settings.load("sources")
    sources_cfg = sources_raw.get("source", {})
    only = [s.strip() for s in args.only.split(",")] if args.only else None
    if only:
        unknown = [s for s in only if s not in BY_NAME]
        if unknown:
            print(f"sources inconnues : {', '.join(unknown)}", file=sys.stderr)
            print(f"sources connues : {', '.join(BY_NAME)}", file=sys.stderr)
            return 2
    zones = settings.zones()
    zone_filter = {z.strip() for z in args.zones.split(",")} if args.zones else None
    if zone_filter:
        zones.items = [z for z in zones.items if z["code"] in zone_filter]
    data_dir = paths.data_dir()
    minutes = float(getattr(args, "attendre", 0) or 0)

    def annonce() -> None:
        print(f"Une autre collecte tourne : j'attends qu'elle se termine ({minutes:g} minutes au plus).",
              file=sys.stderr)

    try:
        with run_lock(data_dir, attente=minutes * 60, annonce=annonce):
            return _collect(args, sources_cfg, sources_raw, zones, zone_filter, only, data_dir)
    except AlreadyRunning as exc:
        # Trace dans le journal : « health » et l'alerte du matin voient la collecte annulée. Aucune
        # unité n'a été tentée (0/0) : l'annulation ne fausse pas le taux du jour.
        cadence = getattr(args, "cadence", None) or "daily"
        skipped = [cls.name for cls in select_sources(sources_cfg, only, cadence)]
        if not getattr(args, "dry_run", False):
            runlog, ts = RunLog(data_dir), iso(datetime.now(timezone.utc))
            for name in skipped:
                entry = {"ts": ts, "source": name, "units_total": 0, "units_ok": 0, "records": 0, "annulee": True,
                         "errors": ["collecte annulée : une autre collecte tournait encore"], "duration_s": 0.0}
                if getattr(args, "rattrapage", False):
                    entry["rattrapage"] = True
                runlog.append(entry)
        waited = f" après {minutes:g} minutes d'attente" if minutes else ""
        print(f"collecte annulée{waited} : {exc}. Sources non relevées : {', '.join(skipped) or 'aucune'}.",
              file=sys.stderr)
        return 3


def _collect(args, sources_cfg, sources_raw, zones, zone_filter, only, data_dir) -> int:
    from .net import latency_mark, latency_since

    client = HttpClient(host_policies=sources_raw.get("host", {}), robots_cache_path=data_dir / "robots_cache.json",
                        persist_robots=not args.dry_run)
    store = RawStore(data_dir)
    runlog = RunLog(data_dir)
    watch = Watchlist(paths.workspace() / "watchlist.json")
    state, warn = load_json(_state_path(), {})
    for w in (warn, watch.warning):
        if w:
            print(f"attention : {w}", file=sys.stderr)
    terms: list[dict[str, Any]] | None = None   # lus seulement pour les sources qui s'en servent
    terms_error: str | None = None
    now = datetime.now(timezone.utc)
    work_dir = data_dir / "tmp"
    exit_code = 0
    # Sans --cadence : la collecte quotidienne seulement (les relevés du lundi ont leur propre passage).
    cadence = getattr(args, "cadence", None) or "daily"
    catch_up = bool(getattr(args, "rattrapage", False))
    for cls in select_sources(sources_cfg, only, cadence):
        collector = cls()
        cfg = sources_cfg.get(cls.name, {})
        snapshot = json.loads(json.dumps(state))
        before = {h: dict(v) for h, v in client.stats.items()}
        refused_before = dict(getattr(client, "refused", {}))
        mark = latency_mark(client)
        t0 = time.monotonic()
        try:
            if getattr(cls, "uses_terms", False) and terms is None and terms_error is None:
                try:
                    terms = load_terms()
                except settings.ErreurConfig as exc:
                    terms_error = str(exc)
            if getattr(cls, "uses_terms", False) and terms_error:
                raise settings.ErreurConfig(terms_error)
            ctx = Context(client=client, zones=zones, watchlist=watch, terms=terms or [], source_config=cfg,
                          now=now, state=state, zone_filter=zone_filter, work_dir=work_dir, store=store)
            result = collector.collect(ctx)
        except (Exception, settings.ErreurConfig) as exc:  # une source en panne ou mal réglée n'arrête pas les autres
            state.clear()
            state.update(snapshot)  # l'état n'avance pas pour une source qui a planté
            what = str(exc) if isinstance(exc, settings.ErreurConfig) else f"{type(exc).__name__}: {exc}"
            print(f"[{cls.name}] erreur : {what}", file=sys.stderr)
            if not args.dry_run:
                entry = {"ts": iso(now), "source": cls.name, "units_total": 1, "units_ok": 0, "records": 0,
                         "errors": [what], "duration_s": round(time.monotonic() - t0, 1)}
                if catch_up:
                    entry["rattrapage"] = True
                runlog.append(entry)
            exit_code = 1
            continue
        added = 0
        skipped = getattr(result, "non_envoyees", None)
        if not args.dry_run:
            store.append(cls.name, result.records, now.date())
            if cls.name in ("apple_charts", "google_play"):
                added = watch.observe_ranks(result.records, now.date(), int(cfg.get("watch_max_rank", 100)))
                watch.save()
            save_json(_state_path(), state)  # après l'écriture des relevés, jamais avant
            entry = {"ts": iso(now), "source": cls.name, "units_total": result.units_total,
                     "units_ok": result.units_ok, "records": len(result.records),
                     "errors": result.errors[:10], "duration_s": round(time.monotonic() - t0, 1),
                     "http": http_delta(before, client.stats), "latence": latency_since(client, mark)}
            if skipped:
                entry["non_envoyees"] = skipped
            refused = {h: r for h, r in getattr(client, "refused", {}).items() if h not in refused_before}
            if refused:   # 403, 429, page anti-robot : le rattrapage ne relancera pas ces hôtes
                entry["refus"] = refused
            if catch_up:
                entry["rattrapage"] = True
            runlog.append(entry)
        rate = f"{result.units_ok}/{result.units_total}"
        extra = f", {added} apps ajoutées au suivi" if added else ""
        print(f"[{cls.name}] unités réussies {rate}, {len(result.records)} enregistrements{extra}"
              f"{' (essai, rien écrit)' if args.dry_run else ''}")
        for err in result.errors[:3]:
            print(f"    - {err}")
        if skipped:
            subjects = ", ".join(skipped["sujets"][:8]) + ("…" if len(skipped["sujets"]) > 8 else "")
            print(f"    - plafond atteint : {skipped['nombre']} requêtes non envoyées ({subjects})")
    if not args.dry_run:
        client.save_robots_cache()
    for host, reason in sorted(client.blocked.items()):
        print(f"hôte coupé pendant l'exécution : {host} ({reason})", file=sys.stderr)
    for w in store.warnings:
        print(f"attention : {w}", file=sys.stderr)
    return exit_code


def cmd_health(args: argparse.Namespace) -> int:
    from .storage import collecte_en_cours

    now = datetime.now(timezone.utc)
    today = now.date()
    rows = health.report(list(RunLog(paths.data_dir()).entries()), now, args.days)  # cadences : sources.toml
    if args.json:
        print(json.dumps(rows, ensure_ascii=False, indent=1))
        return 0
    if not rows:
        print("Aucune exécution enregistrée.")
        return 0
    print(f"Santé des relevés, {args.days} derniers jours :")
    if collecte_en_cours(paths.data_dir()):
        print("Une collecte tourne en ce moment : les relevés de ce matin peuvent encore arriver.")
    for r in rows:
        last = "aucun relevé complet"
        if r["dernier_ok"]:
            last = f"dernier relevé complet {health.date_fr(r['dernier_ok'], today)}"
        print(f"\n{r['libelle']} ({r['source']}, {health.CADENCE_FR.get(r['cadence'], r['cadence'])})")
        print(f"  {last} · {r['verdict']}")
        missing = f", {r['days_missing']} sans relevé" if r["days_missing"] else ""
        if r["cadence"] == "weekly":
            print(f"  semaines bonnes : {r['days_good']} sur {r['days_expected']} attendues{missing}"
                  f" · unités réussies : {r['unit_rate']:.0%}")
        else:
            print(f"  jours bons : {r['days_good']} sur {r['days_expected']} attendus{missing}"
                  f" · unités réussies : {r['unit_rate']:.0%}")
        if r.get("passages_hier") is not None:
            print(f"  passages hier : {r['passages_hier']} sur {health.HOURLY_PER_DAY} prévus")
        if r["non_envoyees"]:
            print(f"  plafond : {r['non_envoyees']} requêtes non envoyées au dernier relevé"
                  + (f" ({health.sujets_coupes(r['non_envoyees_sujets'])})" if r.get("non_envoyees_sujets") else ""))
        if r["last_error"] and not r["dernier_releve_bon"]:
            print(f"  dernière erreur : {r['last_error'][:110]}")
    lines = health.alertes(rows, today)
    magasin = _releve_du_magasin()
    if magasin:
        name = health.libelle("autocomplete_assortiment")
        # Les requêtes jamais relevées se disent toujours ; une autre alerte du magasin, si rien ne la dit déjà.
        if magasin[0] or not any(line.startswith(f"{name} :") for line in lines):
            lines.append(f"{name} : {magasin[1]}")
    print("\nÀ surveiller :" if lines else "\nRien à signaler : les relevés sont à jour.")
    for line in lines:
        print(f"- {line}")
    return 0


def _releve_du_magasin() -> tuple[bool, str] | None:
    """(requêtes jamais relevées ?, phrase) pour le relevé de l'assortiment : la collecte peut être à jour
    alors que des requêtes du plan du magasin n'ont aucune réponse. None si rien ne manque."""
    from . import assortiment

    try:
        rel = assortiment.releve_state(RawStore(paths.data_dir()), None, assortiment.load_config())
    except (Exception, settings.ErreurConfig):   # réglages illisibles : « radar assortiment » le dira
        return None
    if not rel.jour:
        return None
    trou = assortiment.manques(rel.info())
    if trou:
        return True, f"relevés faits, mais {trou}."
    alert = rel.alerte()
    return (False, alert) if alert else None


def cmd_sources(args: argparse.Namespace) -> int:
    raw = settings.load("sources")
    cfg = raw.get("source", {})
    for cls in REGISTRY:
        c = cfg.get(cls.name, {})
        print(f"{cls.name:20} famille={c.get('family', cls.family):10} cadence={c.get('cadence', cls.cadence):7} "
              f"active={'oui' if c.get('enabled', True) else 'non':3} publiable={'oui' if c.get('publishable') else 'non':3} "
              f"cgu={c.get('tos', '?')}")
    # Sources prévues sans collecteur, puis angles morts : ce que le radar ne voit pas.
    planned = {k: v for k, v in raw.get("prevue", {}).items() if isinstance(v, dict)}
    if planned:
        print("\nPrévues, à essayer ou abandonnées (sans collecteur) :")
        for name, p in planned.items():
            print(f"  {name:22} {p.get('etat', '?')} : {p.get('raison', '')}")
    blind = [a for a in raw.get("angle_mort", []) if isinstance(a, dict)]
    if blind:
        print("\nCe que le radar ne voit pas :")
        for a in blind:
            print(f"  - {a.get('sujet', '?')} : {a.get('raison', '')}")
    return 0


def cmd_watchlist(args: argparse.Namespace) -> int:
    from .watchlist import terms_overview

    w = Watchlist(paths.workspace() / "watchlist.json")
    cfg = settings.load("sources").get("source", {}).get("apple_lookup", {})
    today = datetime.now(timezone.utc).date()
    for platform, apps in w.data["apps"].items():
        print(f"{platform} : {len(apps)} apps suivies")
    cov = w.coverage("ios", today, int(cfg.get("max_age_days", 60)), int(cfg.get("max_apps", 600)),
                     int(cfg.get("origin_max_rank", 50)))
    if cov["recentes"]:
        print(f"  disponibilité vérifiée pour {cov['verifiees']} apps sur {cov['recentes']} vues ces "
              f"{int(cfg.get('max_age_days', 60))} derniers jours")
        print(f"  dont {cov['prioritaires']} classées dans le top {int(cfg.get('origin_max_rank', 50))} "
              "d'une vitrine d'origine cette semaine (vérifiées en premier)")
        if cov["prioritaires_non_verifiees"]:
            print(f"  attention : {cov['prioritaires_non_verifiees']} de ces apps dépassent le plafond (max_apps)")
        if cov["rang_limite"] is not None and cov["verifiees"] < cov["recentes"]:
            print(f"  les autres apps sont vérifiées jusqu'au rang {cov['rang_limite']}")
    t = terms_overview()
    print(f"termes interrogés : {len(t['termes'])} (vos termes : {len(t['valides'])}, graines : {len(t['graines'])})")
    if t["retires"]:
        print(f"  graines retirées par vous : {', '.join(t['retires'])}")
    if t["en_attente"]:
        print(f"  en attente de validation : {', '.join(t['en_attente'])}")
    return 0


def cmd_gaps(args: argparse.Namespace) -> int:
    from . import analysis

    store = RawStore(paths.data_dir())
    targets = tuple(t.strip() for t in args.targets.split(","))
    rows = analysis.gaps(store, max_origin_rank=args.max_rank, targets=targets,
                         include_established=args.established, independent_only=args.independants)
    if args.json:
        print(json.dumps(rows, ensure_ascii=False, indent=1))
        return 0
    print(analysis.render_gaps(rows, args.limit))
    if "MA" in targets:
        # Couloir France vers Maroc : classées en France, absentes au Maroc, sans filtre d'âge.
        relay = [r for r in analysis.gaps(store, max_origin_rank=args.max_rank, targets=("MA",), relay_origins=("FR",),
                                          independent_only=args.independants) if r["relais"]]
        if relay:
            print("\nClassées en France, absentes au Maroc (la France sert de relais vers le Maroc) :")
            print(analysis.render_gaps(relay, args.limit))
    unchecked = analysis.ranked_without_availability(store, max_rank=args.max_rank)
    if unchecked:
        examples = ", ".join(u["name"][:24] for u in unchecked[:4])
        print(f"\n{len(unchecked)} app{'s' if len(unchecked) > 1 else ''} classée{'s' if len(unchecked) > 1 else ''} "
              f"au rang {args.max_rank} ou mieux sans relevé de disponibilité (liste de suivi pleine) : {examples}.")
    return 0


def cmd_initiatives(args: argparse.Namespace) -> int:
    from . import initiatives

    profile = initiatives.load_profile()
    if args.scenarios:
        for name, sc in initiatives.load_scenarios().items():
            star = " (par défaut du plan)" if name == initiatives.SCENARIO_DEFAUT else ""
            print(f"{name:16} {sc.get('label', '')}{star}")
        return 0
    if args.scenario:
        try:
            profile = initiatives.apply_scenario(profile, args.scenario)
        except KeyError as exc:
            print(exc.args[0], file=sys.stderr)
            return 2
    trend = None
    if args.strength is not None:
        trend = initiatives.TrendInput(strength=args.strength, window_days=args.window,
                                       regulatory=[r for r in (args.regulatory or "").split(",") if r])
    ranked = initiatives.rank(args.buyer, args.seller, profile, trend)
    if args.json:
        print(json.dumps([e.__dict__ for e in ranked], ensure_ascii=False, indent=1, default=str))
        return 0
    print(initiatives.render_rank(ranked, profile, args.buyer, args.seller, trend))
    return 0


def cmd_villes(args: argparse.Namespace) -> int:
    from . import villes

    rows = villes.table(RawStore(paths.data_dir()))
    warn = next((r["avertissement"] for r in rows if r.get("avertissement")), None)
    if warn and not args.json:
        print(f"Attention : {warn}\n")
    cut = villes.sujets_coupes(RawStore(paths.data_dir()))
    if cut and not args.json:
        print(f"Attention : plafond atteint au relevé du {cut['jour']}, {len(cut['sujets'])} sujets pas relevés "
              f"({cut['nombre']} requêtes) : {', '.join(cut['sujets'])}. Relevez max_queries dans config/sources.toml.\n")
    if args.decalage:
        if ":" not in args.decalage:
            print("Écrivez deux villes séparées par deux-points, par exemple : --decalage casablanca:fes", file=sys.stderr)
            return 2
        cities = settings.load("sources").get("source", {}).get("autocomplete_villes", {}).get("cities", [])
        known = {villes.norm(str(c.get(k, ""))): c["id"] for c in cities for k in ("id", "label", "query") if c.get(k)}
        pair = [known.get(villes.norm(x)) for x in args.decalage.split(":", 1)]
        if None in pair:
            bad = [x for x, cid in zip(args.decalage.split(":", 1), pair) if cid is None]
            print(f"Ville inconnue : {', '.join(bad)}. Villes du relevé : "
                  f"{', '.join(c['id'] for c in cities) or 'aucune'}.", file=sys.stderr)
            return 2
        leader, follower = pair
        out = villes.lags(rows, leader, follower)
        if args.json:
            print(json.dumps(out, ensure_ascii=False, indent=1))
        else:
            for r in out:
                print(f"{r['sujet']:28} installé à {r['avance']}, {r['statut_retard']} à {r['retard']}  ({r['precisions_avance'][:70]})")
            if not out:
                print("Aucun décalage net entre ces deux villes au dernier relevé.")
        return 0
    print(json.dumps(rows, ensure_ascii=False, indent=1) if args.json else villes.render(rows))
    return 0


def cmd_assortiment(args: argparse.Namespace) -> int:
    from . import assortiment

    out = assortiment.releve(RawStore(paths.data_dir()), today=datetime.now(timezone.utc).date())
    rows, fams, eco = out["concepts"], out["familles"], out["ecosysteme"]
    if args.famille:
        known = {f["famille"] for f in fams}
        if args.famille not in known:
            print(f"Famille inconnue : « {args.famille} ». Familles du relevé : {', '.join(sorted(known)) or 'aucune'}.",
                  file=sys.stderr)
            return 2
        rows = [r for r in rows if r["famille"] == args.famille]
    if args.json:
        print(json.dumps({**out, "concepts": rows}, ensure_ascii=False, indent=1))
        return 0
    header = [f"Attention : {out['avertissement']}" if out["avertissement"] else "",
              out["detection"].get("message", "") if out["detection"] else ""]
    if args.ecosysteme:
        for h in header:
            if h:
                print(h)
        for e in eco:
            names = f"  noms : {', '.join(e['noms'])}" if e.get("noms") else ""
            print(f"{e['role'][:28]:28} {e['terme'][:22]:22} {e['statut']:>18}  {e['precisions'][:100]}{names}")
        if not eco:
            print("Aucun relevé de l'écosystème : lancez « collect --only autocomplete_assortiment --cadence weekly ».")
        return 0
    print(assortiment.render(rows, fams, eco, header))
    return 0


def cmd_semaine(args: argparse.Namespace) -> int:
    import os

    from . import semaine

    if args.post_if_set:
        args.post = bool(os.environ.get("RADAR_N8N_SEMAINE_WEBHOOK", "").strip())
    url = args.url or (os.environ.get("RADAR_N8N_SEMAINE_WEBHOOK", "").strip() if args.post else "")
    if args.post and not url:
        print("aucune adresse de webhook : définissez RADAR_N8N_SEMAINE_WEBHOOK ou passez --url", file=sys.stderr)
        return 2
    out = semaine.run(datetime.now(timezone.utc), post_url=url or None,
                      token=os.environ.get("RADAR_N8N_TOKEN", "").strip() or None, dry_run=args.dry_run)
    status = out["post_status"]
    failed = status is not None and not 200 <= status < 300
    # Plan, instantané ou état de l'envoi non écrit : le plan est parti quand même, la commande échoue.
    failed = failed or bool(out.get("erreurs_ecriture"))
    # Sur la sortie d'erreur : visible dans le journal du cron, même avec --json.
    for err in out["plan"].get("erreurs_techniques", []):
        print(f"partie du plan en erreur : {err}", file=sys.stderr)
    if status is not None and not 200 <= status < 300:
        print(f"envoi au flux n8n impossible : {out.get('post_error') or f'statut {status}'}", file=sys.stderr)
    if args.json:
        print(json.dumps(out, ensure_ascii=False, indent=1, default=str))
        return 1 if failed else 0
    print(semaine.render(out["plan"]))
    if status is not None and 200 <= status < 300:
        print(f"\nEnvoyé au flux n8n (HTTP {status}).")
    return 1 if failed else 0


def cmd_scores(args: argparse.Namespace) -> int:
    from . import scores

    rows: list[dict] = []
    head = ""
    if args.quoi == "modeles":
        from . import initiatives
        profile = initiatives.load_profile()
        if args.scenario:
            try:
                profile = initiatives.apply_scenario(profile, args.scenario)
            except KeyError as exc:
                print(exc.args[0], file=sys.stderr)
                return 2
        cfg = initiatives.load_archetypes()
        # Même ordre que « initiatives » : le classement fait foi, les notes l'expliquent.
        for i, e in enumerate(initiatives.rank(args.buyer, args.seller, profile, cfg=cfg), 1):
            rows.append({"rang": i, "modele": e.archetype, "libelle": e.libelle, "ecarte": e.excluded,
                         "couvre_votre_heure": e.couvre_votre_heure,
                         **scores.archetype_scores(e, cfg["archetype"][e.archetype], profile)})
        name = "modele"
        head = f"Scénario : {initiatives.describe_scenario(profile)}."
    elif args.quoi == "produits":
        from . import produits
        rows = produits.table(RawStore(paths.data_dir()))
        name = "produit"
    else:
        from . import assortiment
        rows = [{**r, "concept": r["terme"] or r["terme_ar"]} for r in assortiment.table(RawStore(paths.data_dir()))]
        name = "concept"
    if args.quoi != "modeles":
        # Ce qui sert le magasin d'abord, puis ce qui rapporte ; la faisabilité départage.
        rows.sort(key=lambda r: (-r["alignement"], -r["rentabilite"], -r["faisabilite"]))
    rows = rows[: args.limit]
    if args.json:
        print(json.dumps(rows, ensure_ascii=False, indent=1, default=str))
        return 0
    print(scores.render_modeles(rows, head) if args.quoi == "modeles" else scores.render(rows, name))
    return 0


def cmd_produits(args: argparse.Namespace) -> int:
    from . import produits

    store, cfg = RawStore(paths.data_dir()), produits.load_config()
    snap = produits.snapshot(store, None, cfg)
    rows = produits.table(store, cfg=cfg, snap=snap)
    if args.fes:
        rows = [r for r in rows if r.get("a_saisir_fes")]
    if args.json:
        print(json.dumps(rows, ensure_ascii=False, indent=1))
        return 0
    if snap.get("avertissement"):
        print(f"Attention : {snap['avertissement']}\n")
    print(produits.render(rows))
    return 0


def cmd_incitations(args: argparse.Namespace) -> int:
    import difflib

    from . import incitations

    items = incitations.load()
    detail = bool(getattr(args, "detail", False))
    if args.archetype:
        cfg = settings.load("archetypes")
        known = cfg.get("archetype", {})
        if args.archetype not in known:
            close = difflib.get_close_matches(args.archetype, list(known), n=3)
            hint = f" Vouliez-vous dire : {', '.join(close)} ?" if close else ""
            print(f"Modèle inconnu : {args.archetype}.{hint} Liste : python -m radar scores modeles", file=sys.stderr)
            return 2
        regime = known[args.archetype].get("regime")
        chosen = incitations.for_initiative(items, args.archetype, args.buyer, args.seller, regime, cfg)
        usages = incitations.usages_for(args.archetype, regime, cfg)
    else:
        pays = [p.strip() for p in args.pays.split(",")] if args.pays else None
        usages = [u.strip() for u in args.pour.split(",")] if args.pour else None
        bad_pays = sorted(set(pays or []) - incitations.PAYS)
        bad_usages = sorted(set(usages or []) - incitations.USAGES)
        if bad_pays or bad_usages:
            if bad_pays:
                print(f"Pays inconnu : {', '.join(bad_pays)}. Choix : {', '.join(sorted(incitations.PAYS))}.", file=sys.stderr)
            if bad_usages:
                print(f"Usage inconnu : {', '.join(bad_usages)}. Choix : {', '.join(sorted(incitations.USAGES))}.",
                      file=sys.stderr)
            return 2
        chosen = incitations.select(items, pays=pays, usages=usages, sens=args.sens)
    if args.json:
        print(json.dumps(chosen, ensure_ascii=False, indent=1, default=str))
        return 0
    print(incitations.render(chosen, detail=detail, a_rechercher=incitations.a_rechercher(usages), usages=usages))
    return 0


def cmd_ledger(args: argparse.Namespace) -> int:
    from .ledger import Ledger, LedgerBusy, render_board, scoreboard

    folder = paths.workspace() / "ledger"
    led = Ledger(folder / "predictions.jsonl")
    anchors = folder / "anchors.jsonl"
    if args.anchor:
        try:
            entry = led.anchor(anchors, datetime.now(timezone.utc))
        except LedgerBusy:
            print("Empreinte non notée : le journal est utilisé par une autre commande. Réessayez dans une minute.",
                  file=sys.stderr)
            return 3
        print(f"Empreinte à publier hors du dépôt : {entry['head']} ({entry['lines']} lignes, {entry['at']})")
        return 0
    problems = led.verify(anchors)
    board = scoreboard(led)
    if args.json:
        print(json.dumps({"chain_ok": not problems, "problems": problems, **board}, ensure_ascii=False, indent=1))
    else:
        print(render_board(board, problems))
    return 1 if problems else 0


def cmd_rules(args: argparse.Namespace) -> int:
    import textwrap

    from . import rules

    from . import assortiment, verrous

    today = datetime.now(timezone.utc).date()
    detail = bool(getattr(args, "detail", False))
    found = rules.all_constats(today)
    for line in rules.regrouper(found, today, detail=detail):
        print("\n".join(textwrap.wrap(rules.glue(line), 60, subsequent_indent="  ")) or line)
    # Calendrier des saisons du magasin : une saison sans date à venir ou sans produit (avertissement).
    calendar = assortiment.check(assortiment.load_config(), today)
    if calendar:
        print("Calendrier du magasin (config/assortiment.toml) :")
        for line in calendar:
            print("\n".join(textwrap.wrap(f"- {line}", 60, subsequent_indent="  ")))
    # Verrous sans veille automatique (WhatsApp Business, TikTok Shop, versement Paddle…).
    manual = verrous.rappels()
    if manual and detail:
        print("À relire à la main (aucune page suivie automatiquement) :")
        for line in manual:
            print("\n".join(textwrap.wrap(f"- {line}", 60, subsequent_indent="  ")))
    elif manual:
        print(f"{len(manual)} verrous à relire à la main : radar rules --detail, ou radar verrous.")
    # Seules les erreurs de format bloquent : une fiche à relire ne doit pas arrêter une installation.
    return 1 if any(c["niveau"] == "erreur" for c in found) else 0


def cmd_reactive(args: argparse.Namespace) -> int:
    import os

    from . import reactive

    if args.post_if_set:
        args.post = bool(os.environ.get("RADAR_N8N_WEBHOOK", "").strip())
    url = args.url or (os.environ.get("RADAR_N8N_WEBHOOK", "").strip() if args.post else "")
    if args.post and not url:
        print("aucune adresse de webhook : définissez RADAR_N8N_WEBHOOK ou passez --url", file=sys.stderr)
        return 2
    out = reactive.run(datetime.now(timezone.utc), post_url=url or None,
                       token=os.environ.get("RADAR_N8N_TOKEN", "").strip() or None, dry_run=args.dry_run)
    status = out["post_status"]
    failed = status is not None and not 200 <= status < 300
    if failed:  # sur la sortie d'erreur : visible dans le journal du cron, même avec --json
        print(f"envoi au flux n8n impossible : {out.get('post_error') or f'statut {status}'}", file=sys.stderr)
    if args.json:
        print(json.dumps(out, ensure_ascii=False, indent=1))
        return 1 if failed else 0
    print(f"{len(out['candidates'])} candidats pour le contenu réactif")
    for c in out["candidates"]:
        print(f"  [{c['kind']}] {c['title'][:60]}  FR : {c['presence'].get('FR')}  MA : {c['presence'].get('MA')}")
        if c.get("raison"):
            print(f"      {c['raison'][:110]}")
    for w in out.get("avertissements", []):
        print(f"attention : {w}")
    if status is not None and not failed:
        print(f"envoyé au flux n8n (HTTP {status})")
    return 1 if failed else 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="radar", description="Radar d'arbitrage de tendances (radar-decalage)")
    p.add_argument("--version", action="version", version=__version__)
    sub = p.add_subparsers(dest="command", required=True)
    c = sub.add_parser("collect", help="relever les sources")
    c.add_argument("--only", help="sources à relever, séparées par des virgules")
    c.add_argument("--cadence", choices=["hourly", "daily", "weekly"], default="daily",
                   help="hourly : toutes les 2 heures ; weekly : relevés du lundi ; sans option : la collecte quotidienne")
    c.add_argument("--zones", help="restreindre toutes les sources aux zones données (codes séparés par des virgules)")
    c.add_argument("--dry-run", action="store_true", help="interroger sans rien écrire")
    c.add_argument("--attendre", type=float, default=0, metavar="MINUTES",
                   help="si une autre collecte tourne, l'attendre jusqu'à MINUTES au lieu d'annuler (cron : 30)")
    c.set_defaults(func=cmd_collect)
    h = sub.add_parser("health", help="santé des sources")
    h.add_argument("--days", type=int, default=14)
    h.add_argument("--json", action="store_true")
    h.set_defaults(func=cmd_health)
    sub.add_parser("sources", help="registre des sources").set_defaults(func=cmd_sources)
    sub.add_parser("watchlist", help="liste de suivi").set_defaults(func=cmd_watchlist)
    g = sub.add_parser("gaps", help="apps fortes à l'origine, indisponibles dans les pays cibles")
    g.add_argument("--targets", default="FR,MA")
    g.add_argument("--max-rank", type=int, default=50)
    g.add_argument("--limit", type=int, default=30)
    g.add_argument("--established", action="store_true", help="ajouter les absences structurelles (apps de plus de 3 ans)")
    g.add_argument("--independants", action="store_true", help="seulement les apps de petits éditeurs (copiables)")
    g.add_argument("--json", action="store_true")
    g.set_defaults(func=cmd_gaps)
    i = sub.add_parser("initiatives", help="classer les archétypes pour une cellule acheteur × vendeur")
    # Mêmes pays par défaut que « scores modeles » et la ligne digitale du plan : clients en France, vendeur au Maroc.
    i.add_argument("--buyer", default="FR", help="pays des clients (FR par défaut, comme le plan)")
    i.add_argument("--seller", default="MA", help="pays du vendeur (MA par défaut, comme le plan)")
    i.add_argument("--strength", type=float, help="force de la tendance (0-100)")
    i.add_argument("--window", type=float, help="fenêtre restante en jours")
    i.add_argument("--regulatory", help="catégories réglementées touchées (identifiants de regulatory.toml)")
    i.add_argument("--scenario", default=SCENARIO_DEFAUT,
                   help=f"scénario de profil ({SCENARIO_DEFAUT} par défaut, comme le plan et « scores » ; "
                        "solo = le profil tel quel ; voir --scenarios)")
    i.add_argument("--scenarios", action="store_true", help="lister les scénarios")
    i.add_argument("--json", action="store_true")
    i.set_defaults(func=cmd_initiatives)
    lg = sub.add_parser("ledger", help="vérifier le journal de prédictions (chaîne et ancres) et afficher les scores")
    lg.add_argument("--anchor", action="store_true", help="noter l'empreinte de tête, à publier hors du dépôt")
    lg.add_argument("--json", action="store_true", help="détail en JSON (clés techniques)")
    lg.set_defaults(func=cmd_ledger)
    sub.add_parser("rules", help="contrôler les règles par pays (validité, péremption)").set_defaults(func=cmd_rules)
    v = sub.add_parser("villes", help="tendances et métiers locaux, ville par ville (relevé hebdomadaire)")
    v.add_argument("--decalage", help="ville_en_avance:ville_en_retard, par exemple casablanca:fes")
    v.add_argument("--json", action="store_true")
    v.set_defaults(func=cmd_villes)
    pr = sub.add_parser("produits", help="produits recherchés au Maroc, installés à Casablanca, pas encore à Fès")
    pr.add_argument("--fes", action="store_true", help="seulement les produits installés à Casablanca et pas encore à Fès")
    pr.add_argument("--json", action="store_true")
    pr.set_defaults(func=cmd_produits)
    asr = sub.add_parser("assortiment", help="familles d'un commerce de Fès : en avant, à tester, en ligne ou à réduire")
    asr.add_argument("--famille", help="identifiant de famille (enfants, cuisine, soin…)")
    asr.add_argument("--ecosysteme", action="store_true", help="seulement l'écosystème local (clients, fournisseurs, relais)")
    asr.add_argument("--json", action="store_true")
    asr.set_defaults(func=cmd_assortiment)
    sm = sub.add_parser("semaine", help="plan de la semaine : magasin de Fès et vue d'ensemble pour le digital")
    sm.add_argument("--post", action="store_true", help="envoyer le plan au flux n8n (RADAR_N8N_SEMAINE_WEBHOOK)")
    sm.add_argument("--post-if-set", action="store_true", help="envoyer seulement si RADAR_N8N_SEMAINE_WEBHOOK est réglé")
    sm.add_argument("--url", help="adresse du webhook, à la place de la variable")
    sm.add_argument("--dry-run", action="store_true", help="ne rien écrire ni envoyer")
    sm.add_argument("--json", action="store_true")
    sm.set_defaults(func=cmd_semaine)
    sc = sub.add_parser("scores", help="notes sur 100 : modèles (note du classement et ses parts), produits, assortiment")
    sc.add_argument("quoi", nargs="?", default="modeles", choices=["modeles", "produits", "assortiment"])
    sc.add_argument("--scenario", default=SCENARIO_DEFAUT,
                    help=f"scénario des modèles ({SCENARIO_DEFAUT} par défaut : vos limites, avec l'IA ; voir initiatives --scenarios)")
    sc.add_argument("--buyer", default="FR", help="pays des clients (FR par défaut, comme le plan)")
    sc.add_argument("--seller", default="MA", help="pays du vendeur (MA par défaut, comme le plan)")
    sc.add_argument("--limit", type=int, default=40)
    sc.add_argument("--json", action="store_true")
    sc.set_defaults(func=cmd_scores)
    inc = sub.add_parser("incitations", help="aides et freins (douane, fiscalité, aides, règles) au Maroc et en France")
    inc.add_argument("--pays", help="MA, FR (FR inclut les règles européennes)")
    inc.add_argument("--pour", help="produit_importe, colis_ecommerce, service_numerique, concept_franchise, export_depuis_maroc, artisanat")
    inc.add_argument("--sens", choices=["facilite", "freine"])
    inc.add_argument("--archetype", help="dispositifs utiles pour un modèle d'activité (avec --buyer et --seller)")
    inc.add_argument("--buyer", default="MA")
    inc.add_argument("--seller", default="MA")
    inc.add_argument("--json", action="store_true")
    inc.set_defaults(func=cmd_incitations)
    rc = sub.add_parser("reactive", help="candidats du jour pour le contenu réactif (et envoi au flux n8n)")
    rc.add_argument("--post", action="store_true", help="envoyer au webhook n8n (RADAR_N8N_WEBHOOK, RADAR_N8N_TOKEN)")
    rc.add_argument("--post-if-set", action="store_true",
                    help="envoyer seulement si RADAR_N8N_WEBHOOK est réglé (pour la tâche planifiée)")
    rc.add_argument("--url", help="adresse du webhook, à la place de RADAR_N8N_WEBHOOK")
    rc.add_argument("--json", action="store_true")
    rc.add_argument("--dry-run", action="store_true", help="calculer sans rien écrire ni envoyer")
    rc.set_defaults(func=cmd_reactive)
    register_extensions(sub)
    return p


def register_extensions(sub) -> None:
    """Commandes déclarées par les modules eux-mêmes : tout module de radar/ qui définit
    register(sub) ajoute ses sous-commandes, sans modifier build_parser."""
    import importlib
    import pkgutil

    from . import __path__ as package_path

    for info in sorted(pkgutil.iter_modules(package_path), key=lambda m: m.name):
        if info.name in ("cli", "__main__") or info.ispkg:
            continue
        module = importlib.import_module(f"{__package__}.{info.name}")
        if callable(getattr(module, "register", None)):
            module.register(sub)


# Commandes qui lisent le relevé pour le plan du lundi : elles attendent la fin d'une collecte en cours.
LECTEURS_DU_RELEVE = frozenset({"semaine", "detecter", "rules"})


def lit_le_releve(args: argparse.Namespace) -> bool:
    """semaine, detecter, rules et ledger --anchor lisent le relevé (ou suivent detecter dans la chaîne du lundi)."""
    command = getattr(args, "command", None)
    return command in LECTEURS_DU_RELEVE or (command == "ledger" and bool(getattr(args, "anchor", False)))


def _apres_la_collecte(args: argparse.Namespace) -> int:
    """Lance la commande une fois la collecte en cours terminée (30 minutes au plus), puis la tient à l'écart.

    Verrou partagé sur data/.lock : plusieurs lectures peuvent tourner ensemble, une collecte attend
    qu'elles finissent. Passé le délai, la commande tourne quand même, avec un avertissement."""
    from . import storage

    minutes = storage.LECTURE_ATTENTE_S / 60

    def annonce() -> None:
        print(f"Une collecte est en cours : « {args.command} » attend qu'elle se termine "
              f"({minutes:g} minutes au plus).", file=sys.stderr)

    with lecture_du_releve(paths.data_dir(), annonce=annonce) as hors_collecte:
        if not hors_collecte:
            print(f"Attention : la collecte tourne encore après {minutes:g} minutes d'attente. « {args.command} » "
                  "part sur les relevés déjà écrits : ceux de la collecte en cours peuvent manquer.", file=sys.stderr)
        return args.func(args)


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    if lit_le_releve(args):
        return _apres_la_collecte(args)
    return args.func(args)
