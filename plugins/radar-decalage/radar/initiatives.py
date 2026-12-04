"""Module D : rendement d'une initiative = tendance × cellule (acheteur, vendeur) × archétype.

Ordre du calcul :
  1. portes dures du profil (heures de construction, heures d'exploitation, capital) ;
  2. portes du module C (rail ouvert dans le pays du vendeur, plateformes, réglementation) ;
  3. espérance de revenu net sur 24 mois (grille du dossier économie), ajustée par la
     tendance : facteur de fenêtre f = min(1, fenêtre restante / temps de lancement) et
     multiplicateur de probabilité 0,5 + F/100 (hypothèse à calibrer avec le journal des initiatives) ;
  4. la porte multiplie le score entier (pas seulement le revenu) ; le revenu espéré et le
     gain par heure affichés sont « si le rail fonctionne » ;
  5. rendement comparé en euros : gain sur 24 mois moins le capital et moins vos heures à votre
     coût horaire. Il baisse toujours quand les heures ou le coût horaire montent (un gain
     ramené à l'heure, lui, se dégradait quand l'IA réduisait les heures d'un modèle perdant) ;
  6. incertitude par Monte-Carlo (p12, revenu, coût horaire, fiscalité et porte de
     paiement varient) ; classement sur le P10.

Honnêteté du classement : chaque évaluation dit si le modèle paie l'heure du profil
(« oui », « cas favorable seulement », « non ») ; un modèle qui perd de l'argent même dans le
cas favorable (P90 du gain par heure négatif) est écarté avec cette raison.

Impôts : le taux du statut simple vient de rules/fiscal.toml. Au forfait (micro-entreprise,
auto-entrepreneur), il porte sur le chiffre d'affaires, pas sur la marge. Au-delà du plafond du
statut, le revenu « une fois en société » est affiché à côté (taux tax_au_dela, sur le bénéfice).

Lisibilité : le revenu « moyen » sur 24 mois mélange les cas d'échec et de réussite. Chaque
évaluation donne donc aussi la chance de décoller en 12 mois, le chiffre d'affaires et la
marge mensuels si l'activité décolle, et le total sur 24 mois dans ce cas.

Scénarios (config/scenarios.toml) : profil_ia (vos limites, avec l'IA ; défaut du plan), seul,
petit et amplifié par l'IA, agence. L'effet de l'IA est une hypothèse : `ai_hours_cut` réduit
d'autant les heures de construction et de suivi, à mesurer sur les premiers clients. Un scénario
qui élargit vos limites signale chaque modèle qui les dépasse.
"""

from __future__ import annotations

import dataclasses
import hashlib
import math
import random
import textwrap
import tomllib
from dataclasses import dataclass, field
from datetime import date
from typing import Any

from . import incitations, paths, settings
from .gates import InitiativeSpec, evaluate as evaluate_gates
from .rules import glue, load_fiscal, load_rules, pour_le_plan as regles_pour_le_plan, zone_in, zone_name

WEIGHTS = {"rendement": 0.35, "delai": 0.15, "levier": 0.15, "defendabilite": 0.20, "capital": 0.15}
GAIN_SCALE_EUR = 5000.0   # [H] échelle du sous-score de rendement (gain sur 24 mois, temps compté à votre coût horaire)
WEEKS_PER_MONTH = 4.33
BUILD_WEEKS = 26          # les heures « h » de la grille portent sur 6 mois
RUN_MONTHS = 18           # exploitation de M7 à M24
MAX_BUILD_STRETCH = 2.0   # construction étalée sur 12 mois au plus
SCENARIO_DEFAUT = "profil_ia"   # vos limites, avec l'IA : défaut du plan de la semaine
FORCE_FIABLE = False            # passe à True quand le backtest aura validé la force F (radar backtest)
SERVICE_REGIMES = {"bnc", "bic_presta", "auteur"}
LIMITS = ("hours_per_week", "max_capital_eur", "run_max_hours_month", "test_max_hours", "test_max_eur")
# Heures prises sur vos heures de la semaine : gardées avec vos limites quand un scénario élargit vos heures,
# pour compter votre temps de construction avec vos propres réglages.
OWN_HOURS = ("radar_hours_per_week", "maintenance_hours_per_week")
PROVISOIRE = "chiffres provisoires, à remplacer par le test de 4 semaines"
PERD = "perd de l'argent même dans le cas favorable"
MENTION_FIXE = "classement fixe : il ne dépend pas encore des relevés de la semaine"
WIDTH = 60
# Taux du statut simple dans rules/fiscal.toml, par régime du radar (clé française, puis clé marocaine).
FISCAL_KEYS = {"bnc": ("liberal_bnc", "services"), "bic_presta": ("prestations_bic", "services"),
               "bic_vente": ("vente", "commerce")}


@dataclass
class Profile:
    seller_zones: list[str] = field(default_factory=lambda: ["FR"])
    languages: list[str] = field(default_factory=lambda: ["fr"])
    channels: list[dict[str, Any]] = field(default_factory=list)
    structures: dict[str, str] = field(default_factory=dict)   # pays vendeur -> micro_entreprise, auto_entrepreneur, societe, aucune, a_preciser
    hours_per_week: float = 10
    radar_hours_per_week: float = 1
    maintenance_hours_per_week: float = 1
    max_capital_eur: float = 1000
    test_max_hours: float = 20
    test_max_eur: float = 150
    run_max_hours_month: float = 25
    hourly_cost_eur: float | None = None
    ai_hours_cut: float = 0.0       # part des heures de construction et de suivi faite par l'IA (hypothèse)
    is_default: bool = True
    scenario: str = ""              # rempli par apply_scenario
    scenario_label: str = ""
    limites_profil: dict[str, float] = field(default_factory=dict)  # vos limites quand un scénario les élargit

    @property
    def build_hours_6_months(self) -> float:
        free = self.hours_per_week - self.radar_hours_per_week - self.maintenance_hours_per_week
        return max(0.0, free) * BUILD_WEEKS


INTERNAL_FIELDS = {"is_default", "scenario", "scenario_label", "limites_profil"}


def load_profile() -> Profile:
    user = paths.workspace() / "profile.toml"
    source = user if user.exists() else paths.CONFIG_DIR / "profile.example.toml"
    raw = tomllib.loads(source.read_text(encoding="utf-8")).get("profile", {})
    known = {k: v for k, v in raw.items() if k in Profile.__dataclass_fields__ and k not in INTERNAL_FIELDS}
    return Profile(**known, is_default=not user.exists())


@dataclass
class TrendInput:
    """Ce que la tendance apporte au calcul (modules A et B)."""
    strength: float                 # F, de 0 à 100
    window_days: float | None = None  # fenêtre restante avant concurrence locale ou déclin
    regulatory: list[str] = field(default_factory=list)
    platforms_buyer: list[str] = field(default_factory=list)
    demand_hypothesis: str = ""


@dataclass
class Evaluation:
    archetype: str
    buyer_zone: str
    seller_zone: str
    excluded: bool
    reasons: list[str]
    gate: float = 0.0
    score_p10: float = 0.0
    score_p50: float = 0.0
    rate_eur_h: dict[str, float] = field(default_factory=dict)
    e24_eur_p50: float = 0.0
    hours_24_months: float = 0.0
    flags: list[str] = field(default_factory=list)
    chance_12m: float = 0.0               # probabilité de décoller (seuil de la grille) en 12 mois
    revenue_month_success: float = 0.0    # chiffre d'affaires mensuel à 12 mois si l'activité décolle
    net_month_success: float = 0.0        # après marge et impôt, si l'activité décolle
    total_24m_success: float = 0.0        # net cumulé sur 24 mois si l'activité décolle
    libelle: str = ""                     # nom lisible (config/archetypes.toml)
    orient: str = ""                      # export ou local
    usage: str = ""                       # digital, ecommerce, export, concept, local
    provisoire: bool = False              # chiffres à remplacer par un test réel
    hourly_cost_eur: float = 0.0          # coût horaire utilisé (profil, sinon défaut du pays vendeur)
    couvre_votre_heure: str = ""          # oui, cas favorable seulement, non
    net_month_societe: float | None = None  # net mensuel une fois en société, au-delà du plafond du statut
    test: dict[str, Any] = field(default_factory=dict)  # coût du test de demande : heures, euros, au_dela
    gain_24m_eur: dict[str, float] = field(default_factory=dict)  # gain sur 24 mois, vos heures payées : p10, p50, p90
    sous_notes: dict[str, float] = field(default_factory=dict)    # parts de la note (0 à 1), au gain prudent (P10)
    premier_revenu_semaine: float = 0.0   # semaine des premiers revenus, construction étalée comprise


def load_archetypes() -> dict[str, Any]:
    return settings.load("archetypes")


def label(archetype: str, cfg: dict[str, Any] | None = None) -> str:
    """Nom lisible d'un modèle (champ libelle), sinon l'identifiant sans tirets bas."""
    cfg = cfg if cfg is not None else load_archetypes()
    return cfg.get("archetype", {}).get(archetype, {}).get("libelle") or archetype.replace("_", " ")


# ------------------------------------------------------------------ nombres à la française

def _n(x: float) -> str:
    """1500 -> « 1 500 » (espace simple, lisible partout)."""
    return f"{x:,.0f}".replace(",", " ")


def _eur(x: float) -> str:
    """-0.53 -> « −0,5 » ; 12.3 -> « 12 »."""
    text = f"{abs(x):.1f}" if abs(x) < 10 else f"{abs(x):.0f}"
    return ("−" if x < 0 else "") + text.replace(".", ",")


def _pct(x: float) -> str:
    return f"{100 * x:.0f} %"


def _dec(x: float) -> str:
    return f"{x:.1f}".replace(".", ",")


# ------------------------------------------------------------------ calcul

def sous_notes(a: dict[str, Any], gain_eur: float) -> dict[str, float]:
    """Parts de la note, de 0 à 1 : rendement (gain sur 24 mois, vos heures payées), délai, levier,
    défendabilité et capital. La note vaut porte × 100 × somme des parts pondérées par WEIGHTS."""
    return {
        "rendement": 0.5 + 0.5 * math.tanh(gain_eur / GAIN_SCALE_EUR),
        "delai": math.exp(-a["T1"] / 12),
        "levier": a["L"],
        "defendabilite": a["D"] / 5,
        "capital": 1 - math.log10(1 + a["C"]) / math.log10(1 + 10_000),
    }


def _e24(a: dict[str, Any], p: float, gate: float, arpu: float, tax: float, retention: float,
         window_factor: float) -> float:
    """Espérance du net sur 24 mois. tax : taux ramené à la marge (voir effective_tax)."""
    r_net = a["Rs"] * arpu * a["m"] * (1 - tax)
    months = max(0.0, 12 - a["T1"] / WEEKS_PER_MONTH) / 2 + 12 * retention
    return p * gate * (1 - a["Rp"]) * r_net * months * window_factor


def regime_info(seller_zone: str, fiscal: dict[str, Any]) -> dict[str, Any] | None:
    """Statut simple du pays vendeur (rules/fiscal.toml), s'il est décrit."""
    return next((r for r in fiscal.get("regime", []) if r.get("country") == seller_zone), None)


def _fx_mad(seller_zone: str, fiscal: dict[str, Any]) -> float | None:
    return next((float(x["fx_eur_mad"]) for x in fiscal.get("exchange", [])
                 if x.get("country") == seller_zone and x.get("fx_eur_mad")), None)


def tax_rate(seller_zone: str, regime: str, cfg: dict[str, Any], fiscal: dict[str, Any]) -> tuple[float, str, bool]:
    """(taux, assiette, connu) du statut simple. rules/fiscal.toml prime (seule copie des taux français
    et marocains) ; [country.*].tax de config/archetypes.toml sert aux autres pays et régimes.
    Assiette : « chiffre_affaires » (forfait) ou « benefice »."""
    reg = regime_info(seller_zone, fiscal) or {}
    for table in ("social_rate", "tax_rate_on_revenue"):
        rates = reg.get(table, {})
        for key in FISCAL_KEYS.get(regime, ()):
            if key in rates:
                return float(rates[key]), "chiffre_affaires", True
    countries = cfg.get("country", {})
    c = countries.get(seller_zone) or countries.get("FR", {})
    taxes = c.get("tax", {})
    if regime in taxes:
        return float(taxes[regime]), c.get("impot_sur", "benefice"), True
    return 0.25, "benefice", False


def effective_tax(rate: float, base: str, margin: float) -> float:
    """Taux ramené à la marge : un forfait de 12,3 % du chiffre d'affaires sur une marge de 20 % en
    prend 61,5 %. Ainsi net = Rs × (m − taux) au forfait, Rs × m × (1 − taux) sur le bénéfice."""
    if base == "chiffre_affaires":
        return rate / margin if margin > 0 else 1.0
    return rate


def verdict(rate: dict[str, float], hourly_cost: float) -> str:
    """Le modèle paie-t-il l'heure du profil ? « oui » en médiane, « cas favorable seulement » au P90, « non »."""
    if rate.get("p50", 0.0) >= hourly_cost:
        return "oui"
    if rate.get("p90", 0.0) >= hourly_cost:
        return "cas favorable seulement"
    return "non"


VERDICT_TEXT = {"oui": "paie votre heure", "cas favorable seulement": "paie votre heure dans le cas favorable seulement",
                "non": "ne paie pas votre heure"}


def phrase_heure(e: Evaluation) -> str:
    """« −0,5 € par heure en médiane, 2,1 € dans le cas favorable ; votre heure : 15 € »."""
    r = e.rate_eur_h or {}
    return (f"{_eur(r.get('p50', 0))} € par heure en médiane, {_eur(r.get('p90', 0))} € dans le cas favorable ; "
            f"votre heure : {_eur(e.hourly_cost_eur)} €")


def _beyond_profile(ev: Evaluation, a: dict[str, Any], profile: Profile) -> None:
    """Scénario élargi : signaler ce qui dépasse les limites réelles du profil."""
    lim = profile.limites_profil
    if "max_capital_eur" in lim and a["C"] > lim["max_capital_eur"]:
        ev.flags.append(f"demande {_n(a['C'])} € de capital, au-delà de vos {_n(lim['max_capital_eur'])} € (scénario élargi)")
    if "run_max_hours_month" in lim and a["hrun"] > lim["run_max_hours_month"]:
        ev.flags.append(f"exploitation de {a['hrun']:.0f} h par mois, au-delà de vos "
                        f"{lim['run_max_hours_month']:.0f} h (scénario élargi)")
    if "hours_per_week" in lim:
        free = (lim["hours_per_week"] - lim.get("radar_hours_per_week", profile.radar_hours_per_week)
                - lim.get("maintenance_hours_per_week", profile.maintenance_hours_per_week))
        build = max(0.0, free) * BUILD_WEEKS
        if not build or a["h"] / build > MAX_BUILD_STRETCH:
            ev.flags.append(f"construction de {a['h']:.0f} h : plus de 12 mois à vos "
                            f"{lim['hours_per_week']:.0f} h par semaine (scénario élargi)")


def _test_budget(ev: Evaluation, a: dict[str, Any], profile: Profile) -> None:
    """Test de demande (PLAN §3) : comparé aux limites réelles du profil, même dans un scénario élargi."""
    t = a.get("test")
    if not isinstance(t, dict):
        return
    th, te = float(t.get("h", 0)), float(t.get("eur", 0))
    mh = float(profile.limites_profil.get("test_max_hours", profile.test_max_hours))
    me = float(profile.limites_profil.get("test_max_eur", profile.test_max_eur))
    over = th > mh or te > me
    ev.test = {"heures": th, "euros": te, "au_dela": over, "max_heures": mh, "max_euros": me}
    if over:
        ev.flags.append(f"test de demande : {_test_cost(th, te)}, au-delà de vos {mh:.0f} h et {_n(me)} € "
                        f"(estimation à vérifier)")


def _test_cost(hours: float, euros: float) -> str:
    return f"{hours:.0f} h et {_n(euros)} €" if euros else f"{hours:.0f} h, sans dépense"


def _fiscal_flags(ev: Evaluation, a: dict[str, Any], seller_zone: str, buyer_zone: str, fiscal: dict[str, Any],
                  arpu: float, structure: str) -> None:
    """Plafond du statut (et revenu une fois en société), franchise de TVA, retenue à la source."""
    reg = regime_info(seller_zone, fiscal) or {}
    beyond = reg.get("tax_au_dela") if isinstance(reg.get("tax_au_dela"), dict) else None
    yearly = ev.revenue_month_success * 12
    kind = "services" if a["regime"] in SERVICE_REGIMES else "vente"
    cap = status_cap(seller_zone, a["regime"], fiscal)
    if structure != "societe" and cap and yearly > cap[0]:
        text = f"au-delà du plafond {cap[1]}, soit {_n(cap[0])} € par an, si l'activité décolle"
        if beyond:
            ev.net_month_societe = round(a["Rs"] * arpu * a["m"] * (1 - float(beyond["taux"])))
            text += (f" : environ {_n(ev.net_month_societe)} € par mois une fois en société "
                     f"({beyond.get('libelle', 'impôt sur le bénéfice')})")
        else:
            text += " : statut société, impôt plus élevé que celui compté ici"
        ev.flags.append(text)
    vat = reg.get("vat_franchise_eur", {}).get(kind)   # la franchise en base vaut aussi pour une société
    if vat and yearly > float(vat):
        ev.flags.append(f"au-delà de la franchise de TVA, soit {_n(float(vat))} € par an, si l'activité décolle : "
                        f"TVA à ajouter aux prix ou à prendre sur la marge")
    wh = reg.get("withholding") or {}
    fx = _fx_mad(seller_zone, fiscal)
    # Retenue à la source : opérée par un client professionnel du même pays (services seulement).
    if (wh.get("threshold_mad_per_client") and a.get("b2b") and kind == "services" and buyer_zone == seller_zone
            and fx and yearly * fx > float(wh["threshold_mad_per_client"])):
        ev.flags.append(f"un même client qui paie plus de {_n(float(wh['threshold_mad_per_client']))} DH par an "
                        f"retient {_pct(float(wh.get('rate', 0.3)))} à la source : viser plusieurs clients")


def evaluate(name: str, buyer_zone: str, seller_zone: str, profile: Profile, trend: TrendInput | None = None,
             cfg: dict[str, Any] | None = None, rules: dict[str, Any] | None = None, draws: int = 400,
             fiscal: dict[str, Any] | None = None) -> Evaluation:
    cfg = cfg if cfg is not None else load_archetypes()
    fiscal = fiscal if fiscal is not None else load_fiscal()
    a = cfg["archetype"][name]
    countries = cfg["country"]
    ev = Evaluation(name, buyer_zone, seller_zone, excluded=False, reasons=[], libelle=label(name, cfg),
                    orient=a.get("orient", ""), usage=a.get("usage", ""), provisoire=bool(a.get("provisoire")))
    if profile.is_default:
        ev.flags.append("profil par défaut : remplissez workspace/profile.toml")
    if ev.provisoire:
        ev.flags.append(PROVISOIRE)
    ev.flags.extend(a.get("remarques", []))
    targets = a.get("buyer_zones")
    if targets and buyer_zone not in targets:
        ev.excluded = True
        ev.reasons.append("modèle prévu pour des clients " + " ou ".join(zone_in(z) for z in targets))

    cut = min(0.9, max(0.0, float(profile.ai_hours_cut or 0.0)))
    if cut:
        a = {**a, "h": a["h"] * (1 - cut), "hrun": a["hrun"] * (1 - cut)}
        ev.flags.append(f"heures réduites de {_pct(cut)} par l'IA : hypothèse à mesurer sur les premiers clients")

    # 1. Portes dures du profil.
    if a["hrun"] > profile.run_max_hours_month:
        ev.excluded = True
        ev.reasons.append(f"exploitation de {a['hrun']:.0f} h par mois, au-delà de {profile.run_max_hours_month:.0f} h")
    # Un solo à temps partiel construit plus lentement : la construction s'étale jusqu'à
    # 12 mois (premier revenu repoussé d'autant) ; au-delà, l'archétype est écarté.
    stretch = a["h"] / profile.build_hours_6_months if profile.build_hours_6_months else float("inf")
    if stretch > MAX_BUILD_STRETCH:
        ev.excluded = True
        ev.reasons.append(f"construction de {a['h']:.0f} h, plus de 12 mois à "
                          f"{profile.build_hours_6_months / BUILD_WEEKS:.0f} h par semaine")
    elif stretch > 1:
        if 6 * stretch - 6 >= 1:  # signalé à partir d'un mois de plus
            ev.flags.append(f"construction étalée sur {6 * stretch:.0f} mois au lieu de 6 : premier revenu repoussé")
        a = {**a, "T1": a["T1"] * stretch}
    ev.premier_revenu_semaine = round(a["T1"], 1)
    if a["C"] > profile.max_capital_eur:
        ev.excluded = True
        ev.reasons.append(f"capital de {_n(a['C'])} €, au-delà de {_n(profile.max_capital_eur)} €")
    if seller_zone not in profile.seller_zones:
        ev.flags.append(f"{zone_name(seller_zone)} ne fait pas partie de vos pays vendeurs")
    _beyond_profile(ev, a, profile)
    _test_budget(ev, a, profile)

    # 2. Portes du module C.
    spec = InitiativeSpec(rails=list(a.get("rails", [])), platforms_seller=list(a.get("platforms_seller", [])),
                          platforms_buyer=list(trend.platforms_buyer if trend else []),
                          regulatory=list(a.get("regulatory", [])) + list(trend.regulatory if trend else []),
                          regulatory_seller=list(a.get("regulatory_seller", [])))
    gres = evaluate_gates(spec, buyer_zone, seller_zone, rules)
    ev.gate = gres.value
    ev.reasons.extend(gres.reasons)
    if gres.excluded or gres.value == 0:
        ev.excluded = True
    if ev.excluded:
        return ev

    # 3 à 5. Espérance, gain par heure, Monte-Carlo.
    buyer_c = countries.get(buyer_zone) or countries.get("FR")
    seller_c = countries.get(seller_zone) or countries.get("FR")
    if buyer_zone not in countries or seller_zone not in countries:
        ev.flags.append("paramètres de pays manquants : valeurs françaises utilisées")
    arpu = 1.0 if a["orient"] == "export" else float(buyer_c["ppp"])
    tax, base, known = tax_rate(seller_zone, a["regime"], cfg, fiscal)
    if not known:
        ev.flags.append(f"taux d'impôt inconnu pour ce statut {zone_in(seller_zone)} : {_pct(tax)} supposé")
    structure = (profile.structures or {}).get(seller_zone, "a_preciser")
    reg = regime_info(seller_zone, fiscal)
    beyond = (reg or {}).get("tax_au_dela")
    if structure == "societe" and isinstance(beyond, dict):
        tax, base = float(beyond["taux"]), "benefice"
        ev.flags.append(f"statut : société ({beyond.get('libelle', 'impôt sur le bénéfice')})")
    elif structure == "societe":
        ev.flags.append(f"statut : société, mais impôt de société inconnu {zone_in(seller_zone)} : statut simple compté")
    elif structure == "a_preciser" and reg:
        ev.flags.append(f"statut supposé : {reg.get('label', 'statut simple')}, à préciser dans le profil")
    elif structure == "aucune":
        ev.flags.append(f"aucune structure {zone_in(seller_zone)} : à créer avant le premier encaissement")
    eff = effective_tax(tax, base, a["m"])
    w0 = float(profile.hourly_cost_eur if profile.hourly_cost_eur is not None else seller_c["default_hourly_cost_eur"])
    ev.hourly_cost_eur = w0
    fit = float(cfg.get("fit", {}).get(f"{name}@{buyer_zone}", 1.0))
    retention = float(cfg.get("retention_year2", 0.85))
    audience = 1.0
    if a.get("audience") and not profile.channels:
        audience = float(cfg.get("audience_sans_canal", 0.5))
        ev.flags.append(f"aucune audience déclarée dans le profil : chance multipliée par {_dec(audience)} (hypothèse)")
    # La force F d'une tendance ne veut encore rien dire (quelques relevés, une seule famille de sources) :
    # elle n'agit pas sur la chance tant que FORCE_FIABLE est faux. La tendance agit par la fenêtre (plan 6.2 D).
    trend_mult = (0.5 + max(0.0, min(100.0, trend.strength)) / 100) if trend and FORCE_FIABLE else 1.0
    window = 1.0
    if trend and trend.window_days is not None:
        launch_days = max(1.0, a["T1"] * 7)
        window = min(1.0, max(0.0, trend.window_days) / launch_days)
        if window < 1:
            ev.flags.append(f"fenêtre de {trend.window_days:.0f} j pour un lancement d'environ {launch_days:.0f} j")
    hours = a["h"] + RUN_MONTHS * a["hrun"]
    # 2 × C : outils et dépenses sur 24 mois (docs/etude/scripts/score_initiatives.py:75,
    # « outils et depenses sur 24 mois »), et non le même capital perdu deux fois.
    cash = 2 * a["C"]
    ev.hours_24_months = round(hours)
    p_base = a["p12"] * fit * audience

    ev.chance_12m = round(min(0.95, p_base * trend_mult), 3)
    ev.revenue_month_success = round(a["Rs"] * arpu)
    ev.net_month_success = round(a["Rs"] * arpu * a["m"] * (1 - eff))
    ev.total_24m_success = round(_e24(a, 1.0, 1.0, arpu, eff, retention, window))
    _fiscal_flags(ev, a, seller_zone, buyer_zone, fiscal, arpu, structure)

    seed = int(hashlib.sha256(f"{name}|{buyer_zone}|{seller_zone}".encode()).hexdigest()[:8], 16)
    rng = random.Random(seed)
    rates, scores, e24s, gains = [], [], [], []
    for i in range(draws):
        if i == 0:  # premier tirage : valeurs centrales
            kp = kr = kw = 1.0
            kt = 0.0
            kg = 1.0
        else:
            kp, kr = rng.lognormvariate(0, 0.4), rng.lognormvariate(0, 0.4)
            kw = rng.uniform(0.5, 1.5)
            kt = rng.uniform(-0.05, 0.05)
            kg = min(1.0, max(0.0, ev.gate * rng.uniform(0.7, 1.15))) / ev.gate if ev.gate else 0.0
        p = min(0.95, p_base * trend_mult * kp)
        # Revenu espéré « si le rail fonctionne » ; la porte multiplie ensuite le score entier (plan, module C).
        e24 = _e24({**a, "Rs": a["Rs"] * kr}, p, 1.0, arpu, max(0.0, eff + kt), retention, window)
        rate = (e24 - cash) / hours
        gain = e24 - cash - w0 * kw * hours   # en euros : baisse toujours quand les heures ou le coût montent
        sub = sous_notes(a, gain)
        scores.append(ev.gate * kg * 100 * sum(WEIGHTS[k] * sub[k] for k in WEIGHTS))
        rates.append(rate)
        e24s.append(e24)
        gains.append(gain)
    ev.score_p10, ev.score_p50 = _q(scores, 0.10), _q(scores, 0.50)
    ev.rate_eur_h = {"p10": round(_q(rates, 0.10), 2), "p50": round(_q(rates, 0.50), 2), "p90": round(_q(rates, 0.90), 2)}
    ev.e24_eur_p50 = round(_q(e24s, 0.50), 0)
    ev.score_p10, ev.score_p50 = round(ev.score_p10, 1), round(ev.score_p50, 1)
    ev.gain_24m_eur = {k: round(_q(gains, q)) for k, q in (("p10", 0.10), ("p50", 0.50), ("p90", 0.90))}
    # Parts de la note au gain prudent (P10), comme la note qui fait le classement (scores modeles les affiche).
    ev.sous_notes = {k: round(v, 4) for k, v in sous_notes(a, ev.gain_24m_eur["p10"]).items()}
    ev.couvre_votre_heure = verdict(ev.rate_eur_h, w0)
    if ev.rate_eur_h["p90"] < 0:
        ev.excluded = True
        ev.reasons.append(f"{PERD} (au mieux {_eur(ev.rate_eur_h['p90'])} € par heure)")
    return ev


def status_cap(seller_zone: str, regime: str, fiscal: dict[str, Any] | None = None) -> tuple[float, str] | None:
    """Plafond annuel (€) du statut simple du pays vendeur, d'après rules/fiscal.toml."""
    if fiscal is None:
        fiscal = load_fiscal()
    kind = "services" if regime in SERVICE_REGIMES else "vente"
    for r in fiscal.get("regime", []):
        if r.get("country") != seller_zone:
            continue
        if "revenue_cap_eur" in r:
            return float(r["revenue_cap_eur"].get(kind, 0)) or None, r["label"]
        if "revenue_cap_mad" in r:
            fx = _fx_mad(seller_zone, fiscal)
            mad = r["revenue_cap_mad"].get(kind) or r["revenue_cap_mad"].get("commerce")
            if fx and mad:
                return float(mad) / fx, r["label"]
    return None


def load_scenarios() -> dict[str, Any]:
    return settings.load("scenarios").get("scenario", {})


def apply_scenario(profile: Profile, name: str, scenarios: dict[str, Any] | None = None) -> Profile:
    """Profil modifié par un scénario (vos limites avec l'IA, seul, petit et amplifié par l'IA, agence).
    Les limites que le scénario élargit sont gardées dans limites_profil, pour le signaler modèle par modèle.
    Quand il élargit vos heures, vos heures de radar et de maintenance y sont gardées aussi : le temps de
    construction « à vos heures » se compte avec vos réglages, pas avec ceux du scénario."""
    scenarios = scenarios if scenarios is not None else load_scenarios()
    if name not in scenarios:
        raise KeyError(f"scénario inconnu : {name} (connus : {', '.join(scenarios)})")
    known = {f.name for f in dataclasses.fields(Profile)} - INTERNAL_FIELDS
    overrides = {k: v for k, v in scenarios[name].items() if k in known}
    new = dataclasses.replace(profile, **overrides, scenario=name,
                              scenario_label=str(scenarios[name].get("label", name)))
    wider = dict(profile.limites_profil)
    for k in LIMITS:
        if float(getattr(new, k)) > float(getattr(profile, k)) and k not in wider:
            wider[k] = float(getattr(profile, k))
    if "hours_per_week" in wider:
        for k in OWN_HOURS:
            wider.setdefault(k, float(getattr(profile, k)))
    new.limites_profil = wider
    return new


def describe_scenario(profile: Profile) -> str:
    """Libellé du scénario et limites : « … (10 h par semaine, 1 000 €) », ou, pour un scénario
    qui élargit vos limites, « … : au-delà de vos limites (10 h par semaine, 1 000 €) »."""
    head = profile.scenario_label or "Votre profil"
    lim = profile.limites_profil
    if lim:
        hours = lim.get("hours_per_week", profile.hours_per_week)
        capital = lim.get("max_capital_eur", profile.max_capital_eur)
        return f"{head} ; au-delà de vos limites ({hours:.0f} h par semaine, {_n(capital)} €)"
    return f"{head} ({profile.hours_per_week:.0f} h par semaine, {_n(profile.max_capital_eur)} €)"


def _q(values: list[float], q: float) -> float:
    s = sorted(values)
    if not s:
        return 0.0
    k = (len(s) - 1) * q
    lo, hi = math.floor(k), math.ceil(k)
    return s[lo] + (s[hi] - s[lo]) * (k - lo)


def rank(buyer_zone: str, seller_zone: str, profile: Profile, trend: TrendInput | None = None,
         cfg: dict[str, Any] | None = None, rules: dict[str, Any] | None = None,
         fiscal: dict[str, Any] | None = None) -> list[Evaluation]:
    """Tous les archétypes pour une cellule ; les retenus d'abord, triés sur le P10 du score."""
    cfg = cfg if cfg is not None else load_archetypes()
    fiscal = fiscal if fiscal is not None else load_fiscal()
    evals = [evaluate(n, buyer_zone, seller_zone, profile, trend, cfg, rules, fiscal=fiscal) for n in cfg["archetype"]]
    return sorted(evals, key=lambda e: (e.excluded, -e.score_p10, e.archetype))


# ------------------------------------------------------------------ lecture

def common_flags(evals: list[Evaluation]) -> list[str]:
    """Remarques présentes sur chaque modèle : à dire une seule fois, en tête."""
    if not evals:
        return []
    first = evals[0].flags
    return [f for f in first if all(f in e.flags for e in evals[1:])]


def _wrap(text: str, indent: str = "", more: str | None = None) -> list[str]:
    return textwrap.wrap(glue(text), WIDTH, initial_indent=indent, subsequent_indent=more if more is not None else indent,
                         break_long_words=False, break_on_hyphens=False) or [indent]


def blocking(e: Evaluation) -> list[str]:
    """Raisons qui écartent un modèle (sans les portes partielles « score × … »), pour les listes d'écartés."""
    hard = [r for r in e.reasons if "score ×" not in r]
    return hard or list(e.reasons)


def pour_ces_clients(evals: list[Evaluation], buyer: str, seller: str) -> list[Evaluation]:
    """Les modèles qui comptent pour ces clients. Clients et vendeur au Maroc : les modèles « local » seulement ;
    les modèles d'export ont les mêmes chiffres partout et se lisent dans l'autre liste (PLAN §3).
    Le plan du lundi et « radar initiatives » choisissent avec la même règle."""
    if (str(buyer).upper(), str(seller).upper()) == CELLULES_PLAN["initiatives_maroc"][:2]:
        return [e for e in evals if e.orient == "local"]
    return list(evals)


def moins_mauvaise(kept: list[Evaluation]) -> Evaluation | None:
    """Le modèle qui rapporte le plus par heure en médiane, quand aucun ne paie l'heure du profil."""
    return max(kept, key=lambda e: e.rate_eur_h.get("p50", 0.0)) if kept else None


def render_rank(ranked: list[Evaluation], profile: Profile, buyer_zone: str, seller_zone: str,
                trend: TrendInput | None = None) -> str:
    """Classement lisible sur téléphone : quelques lignes courtes par modèle, remarques communes en tête."""
    kept = [e for e in ranked if not e.excluded]
    lines: list[str] = []
    if profile.is_default:
        lines += _wrap("Profil par défaut : remplissez workspace/profile.toml (modèle : config/profile.example.toml).")
    lines += _wrap(f"Clients {zone_in(buyer_zone)}, vendeur {zone_in(seller_zone)}"
                   + (f", tendance {trend.strength:.0f} sur 100" if trend else "") + ".")
    if profile.scenario:
        lines += _wrap(f"Scénario : {describe_scenario(profile)}.")
    hourly = kept[0].hourly_cost_eur if kept else profile.hourly_cost_eur
    if hourly is not None:
        lines += _wrap(f"Votre heure : {_eur(hourly)} €. Note : sur 100, prudente (P10) ; elle fait le classement.")
    lines += _wrap("Chance : décoller en 12 mois. Si ça marche : marge par mois au bout d'un an.")
    common = common_flags(kept)
    if common:
        lines.append("Pour tous les modèles :")
        for f in common:
            lines += _wrap(f"- {f}", "", "  ")
    pool = pour_ces_clients(kept, buyer_zone, seller_zone)
    payants = [e for e in pool if e.couvre_votre_heure in ("oui", "cas favorable seulement")]
    best = None if payants else moins_mauvaise(pool)
    if best:
        lines.append("")
        lines += _wrap(f"Aucune initiative ne paie votre heure ({_eur(best.hourly_cost_eur)} €) ; la moins mauvaise : "
                       f"{best.libelle} ({_eur(best.rate_eur_h.get('p50', 0))} € par heure en médiane).")
    for i, e in enumerate(kept, 1):
        r = e.rate_eur_h
        lines.append("")
        lines += _wrap(f"{i}. {e.libelle}", "", "   ")
        lines.append(f"   note {_dec(e.score_p10)} · chance {_pct(e.chance_12m)} · {_n(e.net_month_success)} €/mois si ça marche")
        lines.append(f"   par heure : {_eur(r['p50'])} € (médiane), {_eur(r['p90'])} € (cas favorable)")
        lines.append(f"   {VERDICT_TEXT.get(e.couvre_votre_heure, '')}")
        lines.append(f"   24 mois : {_n(e.e24_eur_p50)} € en moyenne, {_n(e.hours_24_months)} h")
        lines.append(f"   id : {e.archetype}")
        for f in [f for f in e.flags if f not in common] + e.reasons:
            lines += _wrap(f"- {f}", "   ", "     ")
    excluded = [e for e in ranked if e.excluded]
    if excluded:
        lines += ["", f"Écartés ({len(excluded)}) :"]
        for e in excluded:
            tag = " (chiffres provisoires)" if e.provisoire else ""
            lines += _wrap(f"- {e.libelle}{tag} : {' ; '.join(blocking(e))}", "", "  ")
    return "\n".join(lines)


# ------------------------------------------------------------------ plan de la semaine

CELLULES_PLAN = {
    "initiatives_maroc": ("MA", "MA", "Pour des clients au Maroc"),
    "initiatives_france": ("FR", "MA", "Pour la France et l'étranger, depuis le Maroc"),
}


def _entree(e: Evaluation, cfg: dict[str, Any], items: list[dict[str, Any]], common: list[str]) -> dict[str, Any]:
    a = cfg["archetype"][e.archetype]
    test = dict(e.test)
    if test:
        test["phrase"] = (f"test de demande : {_test_cost(test['heures'], test['euros'])} "
                          f"(vos limites : {test['max_heures']:.0f} h, {_n(test['max_euros'])} €)")
    return {
        "id": e.archetype, "initiative": e.libelle, "en_clair": a.get("en_clair", ""),
        "note_p10": e.score_p10, "chance_12_mois": round(e.chance_12m, 2),
        "net_par_mois_si_ca_marche": round(e.net_month_success), "net_par_mois_en_societe": e.net_month_societe,
        "moyenne_24_mois": round(e.e24_eur_p50), "heures_24_mois": round(e.hours_24_months),
        "gain_par_heure": dict(e.rate_eur_h), "votre_heure": e.hourly_cost_eur,
        "couvre_votre_heure": e.couvre_votre_heure, "phrase": phrase_heure(e),
        "test": test, "provisoire": e.provisoire,
        "avertissements": [f for f in e.flags if f not in common] + list(e.reasons),
        "freins": incitations.freins(items, e.archetype, e.buyer_zone, e.seller_zone, 3, cfg),
    }


def pour_le_plan(profile: Profile, today: date, *, scenario: str | None = SCENARIO_DEFAUT,
                 precedent: dict[str, Any] | None = None, cfg: dict[str, Any] | None = None,
                 rules: dict[str, Any] | None = None, fiscal: dict[str, Any] | None = None,
                 scenarios: dict[str, Any] | None = None, items: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    """Initiatives à montrer le lundi, avec leurs avertissements (pour semaine.py ; n'écrit rien, ne dépend
    ni de la date du système ni des relevés).

    Deux listes : clients au Maroc (modèles « local » seulement, les modèles d'export ont les mêmes chiffres
    partout) et clients en France ou à l'étranger, vendeur au Maroc. Au plus un candidat par liste (PLAN §3) :
    le premier du classement qui paie l'heure du profil, au moins dans le cas favorable. Sinon, une phrase :
    « Aucune initiative ne paie votre heure (15 €) ; la moins mauvaise : … ».

    scenario : défaut « profil_ia » (vos limites, avec l'IA) ; None = le profil tel quel.
    precedent : le résultat de la semaine passée ; si le choix n'a pas changé, « inchange_depuis » donne sa date.
    cfg, rules, fiscal, scenarios, items : sources (sinon les fichiers de config/).

    Rend : {date, scenario, scenario_libelle, votre_heure, mention, initiatives_maroc, initiatives_france,
    avertissements, regles, signature, inchange_depuis}. Chaque liste : {titre, acheteur, vendeur, candidat,
    moins_mauvaise, phrase}. Un candidat : id, initiative, en_clair, chiffres, gain_par_heure, couvre_votre_heure,
    phrase, test (heures, euros, au_dela, phrase), provisoire, avertissements, freins (3 au plus).
    """
    cfg = cfg if cfg is not None else load_archetypes()
    fiscal = fiscal if fiscal is not None else load_fiscal()
    rules = rules if rules is not None else load_rules()
    items = items if items is not None else incitations.load()
    warnings: list[str] = []
    if scenario:
        scenarios = scenarios if scenarios is not None else load_scenarios()
        if scenario in scenarios:
            profile = apply_scenario(profile, scenario, scenarios)
        else:
            warnings.append(f"scénario « {scenario} » introuvable : profil seul")

    cells = {key: pour_ces_clients(rank(buyer, seller, profile, cfg=cfg, rules=rules, fiscal=fiscal), buyer, seller)
             for key, (buyer, seller, _t) in CELLULES_PLAN.items()}
    kept_all = [e for evs in cells.values() for e in evs if not e.excluded]
    common = common_flags(kept_all)
    hourly = kept_all[0].hourly_cost_eur if kept_all else float(profile.hourly_cost_eur or 0)
    out: dict[str, Any] = {
        "date": today.isoformat(), "scenario": profile.scenario or "", "scenario_libelle": describe_scenario(profile),
        "votre_heure": hourly, "mention": MENTION_FIXE,
    }
    signature = {}
    for key, (buyer, seller, title) in CELLULES_PLAN.items():
        kept = [e for e in cells[key] if not e.excluded]
        payants = [e for e in kept if e.couvre_votre_heure in ("oui", "cas favorable seulement")]
        cand = payants[0] if payants else None
        worst = None if cand else moins_mauvaise(kept)
        if cand:
            text = f"{cand.libelle} : {phrase_heure(cand)}"
        elif worst:
            text = (f"Aucune initiative ne paie votre heure ({_eur(worst.hourly_cost_eur)} €) ; la moins mauvaise : "
                    f"{worst.libelle} ({_eur(worst.rate_eur_h.get('p50', 0))} € par heure en médiane)")
        else:
            text = "Aucune initiative ne passe les portes pour ces clients"
        out[key] = {"titre": title, "acheteur": buyer, "vendeur": seller,
                    "candidat": _entree(cand, cfg, items, common) if cand else None,
                    "moins_mauvaise": _entree(worst, cfg, items, common) if worst else None,
                    "phrase": text}
        signature[key] = cand.archetype if cand else None
    regles = regles_pour_le_plan(today, rules=rules, fiscal=fiscal, cfg=cfg, items=items)
    out["avertissements"] = warnings + common + ([regles["phrase"]] if regles["phrase"] else [])
    out["regles"] = regles
    out["signature"] = signature
    out["inchange_depuis"] = None
    if precedent and precedent.get("signature") == signature:
        out["inchange_depuis"] = precedent.get("inchange_depuis") or precedent.get("date")
    return out


def texte_pour_le_plan(d: dict[str, Any]) -> list[str]:
    """Lignes courtes du bloc « Initiatives » du plan de la semaine (pour semaine.render)."""
    lines = _wrap(f"Initiatives : {d.get('scenario_libelle', '')}.", "  ", "    ")
    lines += _wrap(f"({d.get('mention', '')})", "    ")
    if d.get("inchange_depuis"):
        since = date.fromisoformat(d["inchange_depuis"])
        lines += _wrap(f"Choix inchangé depuis le {since:%d/%m/%Y}.", "    ")
    for key in CELLULES_PLAN:
        cell = d.get(key) or {}
        lines += _wrap(f"{cell.get('titre', key)} :", "    ")
        lines += _wrap(cell.get("phrase", ""), "      ")
        cand = cell.get("candidat")
        if cand:
            if cand.get("test"):
                lines += _wrap(cand["test"].get("phrase", ""), "      ")
            for w in cand.get("avertissements", [])[:3]:
                lines += _wrap(f"- {w}", "      ", "        ")
            for f in cand.get("freins", []):
                lines += _wrap(f"− {f['phrase']}", "      ", "        ")
    for w in d.get("avertissements", []):
        lines += _wrap(f"- {w}", "    ", "      ")
    return lines
