"""Plan de la semaine : le magasin de Fès et la vue d'ensemble du radar, chaque lundi.

Deux volets dans une seule charge, envoyée au flux n8n « Radar : plan de la semaine » :
  - le magasin (relevé assortiment) : ce que Fès cherche, les saisons dont la date de commande
    approche, ce qu'il faut annoncer en ligne, les professionnels à démarcher, les changements ;
  - la vue d'ensemble, avec les catégories d'origine du radar, pour le digital qui peut faire bien plus
    que le rayon : tendances et pages venues des États-Unis, du Golfe et de Chine encore absentes en
    France ou au Maroc, apps fortes ailleurs et indisponibles en France ou au Maroc, produits installés à
    Casablanca et pas encore à Fès, décalages entre villes, et les initiatives digitales classées pour
    le profil (scénario « vous et l'IA » par défaut).
Le flux en tire des brouillons (statuts WhatsApp, publications, message aux pros) validés sur Telegram.
"""

from __future__ import annotations

import json
import urllib.request
from datetime import date, datetime, timezone
from typing import Any

from . import assortiment, paths
from .storage import RawStore


def _label(archetype: str) -> str:
    return archetype.replace("_", " ").replace("affil ", "affiliation ").replace("pod ", "impression à la demande ")


def vision(store: RawStore, today: date, limit: int = 6, scenario: str = "petit_ia") -> dict[str, Any]:
    """Vue d'ensemble tirée des catégories d'origine du radar ; une source sans relevé laisse sa liste vide."""
    out: dict[str, Any] = {"erreurs": []}
    try:
        from . import reactive
        out["tendances"] = [{"titre": c["title"], "type": c["kind"], "presence": c.get("presence", {}),
                             "source": c.get("signal", {}).get("source", "")}
                            for c in reactive.build(store, today)][:limit]
    except Exception as exc:
        out["tendances"] = []
        out["erreurs"].append(f"tendances : {exc}")
    try:
        from . import analysis
        out["apps_absentes"] = [{"app": r["name"], "origine": r["best_origin"], "absente_en": r["missing_targets"],
                                 "editeur_independant": r["independent"], "remarques": r["flags"]}
                                for r in analysis.gaps(store)][:limit]
    except Exception as exc:
        out["apps_absentes"] = []
        out["erreurs"].append(f"apps : {exc}")
    try:
        from . import produits
        rows = produits.table(store)
        out["produits_casablanca_avant_fes"] = [
            {"produit": r["produit"], "origine": r["origine"], "casablanca": r["casablanca"], "fes": r["fes"],
             "risques": r["risques"]} for r in rows if r["verdict"] == "Installé à Casablanca, pas encore à Fès"][:limit]
    except Exception as exc:  # une source en panne ne bloque pas le plan
        out["produits_casablanca_avant_fes"] = []
        out["erreurs"].append(f"produits : {exc}")
    try:
        from . import villes
        rows = villes.table(store)
        for key, (lead, follow) in {"casablanca_vers_fes": ("casablanca", "fes"), "paris_vers_casablanca": ("paris", "casablanca")}.items():
            out[key] = [{"sujet": r["sujet"], "en_avance": r["avance"], "en_retard": r["retard"], "statut": r["statut_retard"],
                         "exemples": r["precisions_avance"][:120]} for r in villes.lags(rows, lead, follow)][:limit]
    except Exception as exc:
        out["casablanca_vers_fes"], out["paris_vers_casablanca"] = [], []
        out["erreurs"].append(f"villes : {exc}")
    try:
        from . import initiatives
        profile = initiatives.load_profile()
        if scenario:
            profile = initiatives.apply_scenario(profile, scenario)
        for key, (buyer, seller) in {"initiatives_france": ("FR", "MA"), "initiatives_maroc": ("MA", "MA")}.items():
            out[key] = [{"initiative": _label(e.archetype), "id": e.archetype, "chance_12_mois": round(e.chance_12m, 2),
                         "net_par_mois_si_ca_marche": round(e.net_month_success), "moyenne_24_mois": round(e.e24_eur_p50),
                         "heures_24_mois": round(e.hours_24_months)}
                        for e in initiatives.rank(buyer, seller, profile) if not e.excluded][:5]
        out["scenario"] = scenario
    except Exception as exc:
        out["initiatives_france"], out["initiatives_maroc"] = [], []
        out["erreurs"].append(f"initiatives : {exc}")
    return out


def build(store: RawStore, today: date, cfg: dict[str, Any] | None = None) -> dict[str, Any]:
    plan = assortiment.weekly_plan(store, today, cfg)
    plan["vision"] = vision(store, today)
    return plan


def render(plan: dict[str, Any]) -> str:
    lines = [assortiment.render_plan(plan)]
    v = plan.get("vision", {})
    lines += ["", "Vue d'ensemble du radar, pour le digital"]
    if v.get("tendances"):
        lines.append("  Tendances des États-Unis, du Golfe et de Chine, absentes en France et au Maroc :")
        lines += [f"    [{t['type']}] {t['titre'][:60]}  FR : {t['presence'].get('FR')}  MA : {t['presence'].get('MA')}"
                  for t in v["tendances"]]
    if v.get("apps_absentes"):
        lines.append("  Apps fortes ailleurs, absentes en France ou au Maroc :")
        lines += [f"    {a['app'][:40]:40} {a['origine']:>12}  absente : {', '.join(a['absente_en'])}" for a in v["apps_absentes"]]
    if v.get("produits_casablanca_avant_fes"):
        lines.append("  Produits installés à Casablanca, pas encore à Fès :")
        lines += [f"    {p['produit'][:30]:30} {p['origine'][:14]:14} Casa {p['casablanca']:>18} · Fès {p['fes']}"
                  + (f" · {p['risques']}" if p["risques"] else "") for p in v["produits_casablanca_avant_fes"]]
    for key, label in (("casablanca_vers_fes", "Tendances de Casablanca pas encore à Fès"),
                       ("paris_vers_casablanca", "Tendances de Paris pas encore à Casablanca")):
        if v.get(key):
            lines.append(f"  {label} : " + ", ".join(f"{r['sujet']} ({r['statut']})" for r in v[key]))
    for key, label in (("initiatives_france", "Initiatives pour la France, depuis le Maroc"),
                       ("initiatives_maroc", "Initiatives pour le Maroc")):
        if v.get(key):
            lines.append(f"  {label} (scénario {v.get('scenario')}) :")
            lines += [f"    {i['initiative'][:34]:34} chance {i['chance_12_mois']:.0%} · si ça marche {i['net_par_mois_si_ca_marche']:,} €/mois"
                      .replace(",", " ") for i in v[key]]
    if v.get("erreurs"):
        lines.append("  Sources sans relevé : " + " ; ".join(v["erreurs"]))
    return "\n".join(lines)


def run(now: datetime, post_url: str | None = None, token: str | None = None, opener=urllib.request.urlopen,
        dry_run: bool = False) -> dict[str, Any]:
    from .reactive import post

    store = RawStore(paths.data_dir())
    plan = build(store, now.date())
    plan["generated_at"] = now.astimezone(timezone.utc).isoformat()
    status = None
    if not dry_run:
        folder = paths.workspace() / "semaine"
        folder.mkdir(parents=True, exist_ok=True)
        (folder / f"plan-{now.date().isoformat()}.json").write_text(json.dumps(plan, ensure_ascii=False, indent=1), encoding="utf-8")
        if post_url and plan.get("releve"):
            status = post(post_url, plan, token, opener)
    return {"plan": plan, "post_status": status}
