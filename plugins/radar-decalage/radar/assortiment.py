"""Relevé « assortiment » : ce qu'un commerce de Fès doit mettre en avant, tester, vendre en ligne ou réduire.

Pour chaque concept d'une famille (« pyjama enfant », « theiere »…), l'autocomplétion Google est
interrogée à Fès, à Casablanca et au Maroc, en français et en arabe quand une variante existe :
  - Demandé à Fès : des précisions locales (prix, magasin, quartier) ; à mettre en avant en rayon ;
  - En avance à Casablanca : installé là-bas (3 précisions ou plus), pas à Fès alors que Google y répond ;
  - Cherché à Casablanca, Fès non mesuré : Google ne dit rien à Fès, on ne peut pas parler de retard ;
  - Demandé au Maroc, peu localisé : on le cherche partout sans lieu ; à vendre en ligne et livrer ;
  - Fabriqué à Fès : zellige, poterie… on cherche la provenance (ateliers, tourisme), pas un magasin ;
  - Peu cherché sur Google : profondeur minimale, sauf achat d'impulsion (la caisse juge).
Les précisions disent aussi comment on cherche : prix, magasin, livraison, gros, personnalisé, cadeau.
Les précisions vides (« vaisselle fes maroc »), les autres sens du mot (« plateau bureau ») et le
style (« براد فاسي », théière de style fassi) ne comptent pas comme une demande d'acheteurs à Fès
(voir radar/precisions.py).

« Non mesuré » n'est pas « absent » : une requête qui a échoué, ou dont aucune suggestion ne cite
Fès, ne dit rien. Quelques produits vendus partout (les témoins) donnent le plancher de détection
de Google à Fès, et une ville témoin de taille proche (Tanger) distingue un retard de Fès d'un effet
de taille de ville. Un relevé coupé en route est complété requête par requête avec le relevé
précédent, et le plan le dit.

Le même relevé interroge l'écosystème local (riads, cliniques, coopératives, concurrents…) : clients
professionnels, fournisseurs, relais et concurrents, avec les noms que Google associe à Fès.

Chaque lundi, le plan de la semaine (`weekly_plan`) en tire ce qu'il faut pousser en magasin, annoncer
en ligne et proposer aux professionnels, avec les saisons dont la date de commande approche et les
produits à risque (contrefaçon, cosmétiques, alimentaire, jouets). Il part au flux n8n qui prépare
les brouillons de la semaine, validés sur Telegram avant toute publication.

Ce relevé ne mesure ni les volumes ni les ventes : une recherche fréquente n'est pas une vente, et
une grande part du commerce de Fès passe par Instagram, WhatsApp et le bouche-à-oreille.
"""

from __future__ import annotations

import re
from collections import Counter
from dataclasses import dataclass, field
from datetime import date, timedelta
from typing import Any

from . import settings
from .idees import IDEES_FAMILLE, with_ideas
from .precisions import (_singular, _souple, classify, compile_or_none, explain, norm_u, plier, residual,
                         subject_matcher)
from .couverture import run_attempts, run_coverage
from .saisons import check, seasons_status
from .storage import RawStore

SOURCE = "autocomplete_assortiment"
LEVEL_NAMES = {3: "installé", 2: "en train d'arriver", 1: "à peine", 0: "absent"}
NON_MESURE = "non mesuré"
VERDICTS = ["Demandé à Fès", "En avance à Casablanca", "Demandé au Maroc, peu localisé", "Cherché, sans précision",
            "Peu cherché sur Google", "Cherché à Casablanca, Fès non mesuré", "Fabriqué à Fès : fournisseurs et tourisme"]
# Ordre d'affichage : la demande d'acheteurs d'abord, la provenance et les signaux faibles ensuite.
VERDICT_ORDER = [VERDICTS[i] for i in (0, 1, 5, 2, 6, 3, 4)]
LIVE = ("commander", "trop tard pour commander", "en cours")
REPRISE_JOURS = 14          # une requête manquante est reprise d'un relevé de moins de 14 jours
COUVERTURE_MIN = 0.9        # sous 90 % des requêtes, le relevé est dit incomplet
RELEVE_MAX_JOURS = 8        # au-delà, le relevé du lundi a été manqué : alerte en tête du plan
ECART_RELEVES_JOURS = 5     # « depuis le relevé précédent » : celui d'au moins 5 jours avant


def load_config() -> dict[str, Any]:
    """Réglages de l'assortiment, plus les idées notées par le commerçant (famille « Vos idées »)
    et les repérages qu'il suit (famille « reperages », voir radar/saisie.py)."""
    from .saisie import config_avec_reperages

    return config_avec_reperages(with_ideas(settings.load("assortiment")))


def concept_id(concept: dict[str, Any]) -> str:
    return re.sub(r"\s+", "-", norm_u(concept["fr"]))


def _cities() -> dict[str, dict[str, Any]]:
    return {c["id"]: c for c in settings.load("sources").get("source", {}).get("autocomplete_villes", {})
            .get("cities", [])}


def _city_ids(cfg: dict[str, Any]) -> list[str]:
    ids = [cfg.get("city", "fes"), cfg.get("leader", "casablanca")]
    if cfg.get("ville_temoin") and cfg["ville_temoin"] not in ids:
        ids.append(cfg["ville_temoin"])
    return ids


def city_patterns(cfg: dict[str, Any]) -> dict[str, re.Pattern[str]]:
    """Motif de reconnaissance de chaque lieu (villes du relevé ville par ville, plus le Maroc)."""
    cities = _cities()
    out = {}
    for cid in _city_ids(cfg):
        latin = cities.get(cid, {}).get("match", rf"\b{re.escape(cid)}\b")
        arabic = cfg.get("city_ar_match", {}).get(cid)
        out[cid] = re.compile(f"{latin}|{arabic}" if arabic else latin)
    out["maroc"] = re.compile(cfg.get("national", {}).get("match", r"\bmaroc\b"))
    return out


def place_exclusions(cfg: dict[str, Any]) -> dict[str, re.Pattern[str] | None]:
    """Faux amis de chaque lieu (la marque Casablanca…), repris du relevé ville par ville."""
    cities = _cities()
    out = {cid: compile_or_none(cities.get(cid, {}).get("exclude")) for cid in _city_ids(cfg)}
    out["maroc"] = compile_or_none(cfg.get("national", {}).get("exclude"))
    return out


# ---------------------------------------------------------------- requêtes

def _place_words(cfg: dict[str, Any]) -> tuple[list[tuple[str, str]], list[tuple[str, str | None]]]:
    cities = _cities()
    city, leader = cfg.get("city", "fes"), cfg.get("leader", "casablanca")
    nat = cfg.get("national", {})
    places_fr = [(city, cities.get(city, {}).get("query", city)), (leader, cities.get(leader, {}).get("query", leader)),
                 ("maroc", nat.get("fr", "maroc"))]
    witness = cfg.get("ville_temoin")
    if witness and witness not in (city, leader):
        places_fr.append((witness, cities.get(witness, {}).get("query", witness)))
    places_ar = [(city, cfg.get("city_ar", {}).get(city)), ("maroc", nat.get("ar"))]
    return places_fr, places_ar


def concept_entries(cfg: dict[str, Any]) -> list[dict[str, Any]]:
    """Concept × lieu (français), concept × Fès et Maroc (arabe)."""
    places_fr, places_ar = _place_words(cfg)
    out = []
    for fam in cfg.get("famille", []):
        for c in fam.get("concepts", []):
            cid = concept_id(c)
            for place, word in places_fr:
                out.append({"kind": "concept", "famille": fam["id"], "concept": cid, "terme": c["fr"], "lang": "fr",
                            "place": place, "hl": "fr", "query": f"{c['fr']} {word}"})
            if c.get("ar"):
                for place, word in places_ar:
                    if word:
                        out.append({"kind": "concept", "famille": fam["id"], "concept": cid, "terme": c["ar"],
                                    "lang": "ar", "place": place, "hl": "ar", "query": f"{c['ar']} {word}"})
    return out


def temoin_entries(cfg: dict[str, Any]) -> list[dict[str, Any]]:
    """Témoins de détection : produits vendus partout, cherchés à Fès et à Casablanca."""
    cities = _cities()
    out = []
    for term in cfg.get("temoins", {}).get("termes", []):
        for place in (cfg.get("city", "fes"), cfg.get("leader", "casablanca")):
            out.append({"kind": "temoin", "terme": term, "lang": "fr", "place": place, "hl": "fr",
                        "query": f"{term} {cities.get(place, {}).get('query', place)}"})
    return out


def eco_entries(cfg: dict[str, Any]) -> list[dict[str, Any]]:
    """Écosystème × Fès : clients professionnels, fournisseurs, relais, concurrents."""
    city = cfg.get("city", "fes")
    word = _cities().get(city, {}).get("query", city)
    out = []
    for eco in cfg.get("ecosysteme", []):
        for t in eco.get("termes", []):
            term = t if isinstance(t, str) else t["terme"]
            out.append({"kind": "ecosysteme", "role": eco["role"], "terme": term, "lang": "fr", "place": city, "hl": "fr",
                        "query": f"{term} {word}"})
    return out


def plan(cfg: dict[str, Any]) -> list[dict[str, Any]]:
    """Requêtes du relevé : concepts, témoins, puis écosystème. Une requête identique (« poterie fès »,
    concept et fournisseur) n'est posée qu'une fois et relue sous ses deux usages."""
    out, asked = [], set()
    for e in concept_entries(cfg) + temoin_entries(cfg) + eco_entries(cfg):
        if e["query"] in asked:
            continue
        asked.add(e["query"])
        out.append(e)
    return out


def concept_index(cfg: dict[str, Any]) -> dict[str, tuple[dict[str, Any], dict[str, Any]]]:
    """Identifiant de concept → (famille, concept), pour retrouver rôle, saisons et risques."""
    return {concept_id(c): (fam, c) for fam in cfg.get("famille", []) for c in fam.get("concepts", [])}


def risks(text: str, cfg: dict[str, Any]) -> list[str]:
    """Risques à vérifier avant de vendre (contrefaçon, cosmétique, alimentaire, jouet) : affichés, pas éliminatoires."""
    t = norm_u(text)
    return [r["label"] for r in cfg.get("risques", []) if re.search(r["pattern"], t)]


def intents(suggestions: list[str], cfg: dict[str, Any]) -> list[str]:
    found = []
    for name, pat in cfg.get("intents", {}).items():
        if any(re.search(pat, norm_u(s)) for s in suggestions):
            found.append(name)
    return found


def verdict(fes: int, casa: int, nat: int, mesure_fes: bool = True, provenance: bool = False) -> str:
    """Verdict d'un concept. « En avance à Casablanca » exige 3 précisions à Casablanca et une réponse
    de Google à Fès (et à la ville témoin, si elle est réglée) ; sinon on ne parle pas de retard."""
    if fes >= 2:
        return VERDICTS[6] if provenance else VERDICTS[0]
    if casa >= 2 and not mesure_fes:
        return VERDICTS[5]
    if casa >= 3:
        return VERDICTS[1]
    if nat >= 2 or casa >= 2:
        return VERDICTS[2]
    if max(fes, casa, nat) == 1:
        return VERDICTS[3]
    return VERDICTS[4]


# ---------------------------------------------------------------- lecture du relevé

def latest_day(store: RawStore, day: date | None = None) -> date | None:
    days = [d for d in store.days(SOURCE) if day is None or d <= day]
    return days[-1] if days else None


def _read_day(store: RawStore, d: date) -> dict[str, dict[str, Any]]:
    seen = {}
    for r in store.read(SOURCE, d):   # plusieurs passages le même jour : le dernier l'emporte
        q = r.get("meta", {}).get("query")
        if q:
            seen[q] = {"suggestions": r.get("value") or [], "jour": d.isoformat()}
    return seen


@dataclass
class Releve:
    """Relevé lu une fois : réponses par requête, complétées avec les relevés précédents si besoin.

    `attendues` : requêtes du plan déjà posées au moins une fois (dans n'importe quel relevé) ;
    `prevues` : toutes les requêtes du plan ; `journal` : part des requêtes réussies ce jour-là
    d'après le journal d'exécution (None sans journal) ; `jamais` : ce qui reste sans réponse, en mots ;
    `posees` : requêtes sans réponse déjà posées (réponse dans un relevé plus ancien, ou tentées par le
    relevé du jour d'après le journal : un relevé coupé avant elles).
    """
    jour: date | None
    seen: dict[str, dict[str, Any]] = field(default_factory=dict)
    attendues: int = 0
    presentes: int = 0
    reprises: dict[str, int] = field(default_factory=dict)
    manquantes: int = 0
    prevues: int = 0
    journal: float | None = None
    jamais: list[str] = field(default_factory=list)
    jamais_posees: int = 0          # parmi les manquantes, celles qu'aucun relevé n'a jamais posées
    posees: set[str] = field(default_factory=set)

    @property
    def couverture(self) -> float:
        """Le journal fait foi quand il existe : un relevé coupé au même endroit deux semaines de suite
        ressemble sinon à un relevé complet plus petit."""
        if self.journal is not None:
            return self.journal
        return self.presentes / self.attendues if self.attendues else 1.0

    @property
    def complet(self) -> bool:
        return self.couverture >= COUVERTURE_MIN

    def info(self) -> dict[str, Any]:
        return {"releve": self.jour.isoformat() if self.jour else None, "attendues": self.attendues,
                "relevees": self.presentes, "couverture": round(self.couverture, 2), "reprises": dict(self.reprises),
                "non_mesurees": self.manquantes, "complet": self.complet,
                # Champs ajoutés : taille du plan, couverture d'après le journal, ce qui n'a pas de réponse.
                "prevues": self.prevues, "journal": round(self.journal, 2) if self.journal is not None else None,
                "jamais_relevees": list(self.jamais), "jamais_posees": self.jamais_posees}

    def _sans_reponse(self) -> str:
        what = "jamais relevées" if self.jamais_posees == self.manquantes else "sans réponse récente"
        return f"{what} (non mesuré)" + (f" : {' · '.join(self.jamais)}" if self.jamais else "")

    def avertissement(self) -> str | None:
        """Relevé incomplet, ou requêtes du plan sans réponse (ajoutées depuis le dernier relevé) : dit lesquelles."""
        if not self.jour:
            return None
        if not self.complet:
            total = self.prevues if self.journal is not None else self.attendues
            text = f"Relevé du {self.jour.isoformat()} incomplet : {self.presentes} requêtes sur {total}"
            for d, n in sorted(self.reprises.items(), reverse=True):
                text += f" ; {n} reprises du relevé du {d}"
            if self.manquantes:
                text += f" ; {self.manquantes} {self._sans_reponse()}"
            return text + "."
        if self.manquantes:
            return (f"Relevé du {self.jour.isoformat()} : {self.manquantes} requêtes du plan {self._sans_reponse()}. "
                    "Elles seront posées au prochain relevé.")
        return None

    def alerte(self) -> str | None:
        """L'avertissement, quand il doit aller en tête du plan : relevé incomplet, ou plus d'une requête
        du plan sur dix sans réponse (des familles entières, les témoins ou les concurrents manquent)."""
        if not self.jour:
            return None
        if not self.complet or self.manquantes > (1 - COUVERTURE_MIN) * max(self.prevues, 1):
            return self.avertissement()
        return None


def _non_releves(queries: set[str], cfg: dict[str, Any]) -> list[str]:
    """Ce qui n'a pas de réponse, en mots : familles et produits entiers, variantes arabes, ville témoin,
    témoins et rôles de l'écosystème (« Concurrents à Fès (6) »)."""
    if not queries:
        return []
    city, leader = cfg.get("city", "fes"), cfg.get("leader", "casablanca")
    witness = cfg.get("ville_temoin") if cfg.get("ville_temoin") not in (city, leader) else None
    by_concept: dict[tuple[str, str], list[dict[str, Any]]] = {}
    for e in concept_entries(cfg):
        by_concept.setdefault((e["famille"], e["concept"]), []).append(e)
    whole_fams, whole_concepts = [], []
    arabic = at_witness = other = 0
    for fam in cfg.get("famille", []):
        mine = [es for (f, _), es in by_concept.items() if f == fam["id"]]
        gone = [es for es in mine if all(e["query"] in queries for e in es)]
        if mine and len(gone) == len(mine):
            whole_fams.append(fam.get("label", fam["id"]))
            continue
        whole_concepts += [es[0]["terme"] for es in gone]
        for es in mine:
            if es in gone:
                continue
            for e in es:
                if e["query"] not in queries:
                    continue
                if e["lang"] != "fr":
                    arabic += 1
                elif e["place"] == witness:
                    at_witness += 1
                else:
                    other += 1
    out = whole_fams + whole_concepts[:5]
    if len(whole_concepts) > 5:
        rest = len(whole_concepts) - 5
        out.append(f"{rest} autre produit" if rest == 1 else f"{rest} autres produits")
    if arabic:
        out.append(f"variantes arabes ({arabic})")
    if at_witness:
        label = _cities().get(witness, {}).get("label") or str(witness).title()
        out.append(f"ville témoin {label} ({at_witness})")
    if other:
        out.append(f"{other} autre requête de produit" if other == 1 else f"{other} autres requêtes de produits")
    temoins = sum(e["query"] in queries for e in temoin_entries(cfg))
    if temoins:
        out.append(f"témoins ({temoins})")
    roles: Counter[str] = Counter(e["role"] for e in eco_entries(cfg) if e["query"] in queries)
    out += [f"{role} ({n})" for role, n in roles.items()]
    return out


def releve_state(store: RawStore, day: date | None, cfg: dict[str, Any]) -> Releve:
    """Dernier relevé (jusqu'à `day`), complété requête par requête avec les relevés des 14 jours d'avant.

    Une requête en échec n'écrit rien : sans cette reprise, un relevé coupé par un refus de Google
    remplacerait le relevé complet de la semaine d'avant, et la moitié des produits disparaîtrait.
    La couverture vient du journal d'exécution quand il existe ; sans journal, toute requête du plan
    déjà vue dans un relevé, quel que soit son âge, est attendue. Une requête jamais posée (ajoutée
    depuis) ne rend pas le relevé incomplet, mais elle est nommée dans l'avertissement.
    """
    d = latest_day(store, day)
    if not d:
        return Releve(None)
    expected = list(dict.fromkeys(e["query"] for e in plan(cfg)))
    seen = _read_day(store, d)
    present = sum(q in seen for q in expected)
    missing = [q for q in expected if q not in seen]
    filled: dict[str, int] = {}
    before = [x for x in store.days(SOURCE) if x < d]
    read: dict[date, dict[str, dict[str, Any]]] = {}
    for prev in reversed([x for x in before if d - timedelta(days=REPRISE_JOURS) <= x]):
        if not missing:
            break
        old = read[prev] = _read_day(store, prev)
        for q in [q for q in missing if q in old]:
            seen[q] = old[q]
            filled[prev.isoformat()] = filled.get(prev.isoformat(), 0) + 1
        missing = [q for q in missing if q not in seen]
    # Requêtes encore sans réponse : déjà posées un jour (relevé coupé) ou jamais (ajoutées depuis) ?
    asked_before: set[str] = set()
    if missing:
        for prev in before:
            old = read[prev] if prev in read else _read_day(store, prev)
            asked_before.update(q for q in missing if q in old)
    asked = present + sum(filled.values()) + len(asked_before)
    # Un relevé en mémoire (fiche produit) n'a pas de journal d'exécution.
    journaled = getattr(store, "root", None) is not None
    journal = run_coverage(store, SOURCE, d) if journaled else None
    tried = run_attempts(store, SOURCE, d) if journaled else None
    # Le relevé du jour a tenté tout le plan (journal) : ce qui manque a été posé, sans réponse (relevé coupé).
    posed = set(missing) if tried is not None and tried >= len(expected) else set(asked_before)
    return Releve(d, seen, asked, present, filled, len(missing), prevues=len(expected),
                  journal=journal, jamais=_non_releves(set(missing), cfg),
                  jamais_posees=len(missing) - len(asked_before), posees=posed)


def manques(etat: dict[str, Any] | None, detail: bool = True) -> str | None:
    """Les requêtes du plan sans réponse, en une phrase, d'après Releve.info() (le « releve_etat » du plan) :
    « 125 requêtes du plan jamais relevées (matcha · témoins (10)) », ou None s'il n'en manque aucune.
    detail=False : sans la liste (elle est déjà dite ailleurs, par exemple en tête du plan)."""
    etat = etat or {}
    n = int(etat.get("non_mesurees") or 0)
    if not n or not etat.get("jamais_relevees"):
        return None
    if int(etat.get("jamais_posees", n)) == n:
        what = "jamais relevée" if n == 1 else "jamais relevées"
    else:
        what = "sans réponse récente"
    text = f"{n} requête{'s' if n > 1 else ''} du plan {what}"
    return text + (f" ({' · '.join(etat['jamais_relevees'])})" if detail else "")


def _racine(word: str) -> str:
    """Forme de comparaison d'un mot : singulier en français ; en arabe, sans l'article « ال » ni les
    terminaisons ة, ية, ي (« الفضة », « فضية » et « فضة » donnent la même forme)."""
    if word.isascii():
        return _singular(word)
    w = plier(word.replace("\u0640", ""))
    if w.startswith("ال") and len(w) > 4:
        w = w[2:]
    for end in ("يه", "ه", "ي"):
        if w.endswith(end) and len(w) - len(end) >= 2:
            return w[: -len(end)]
    return w


def _names_context(cfg: dict[str, Any]) -> dict[str, Any]:
    """Tout ce qu'il faut retirer d'une suggestion pour y trouver un nom, lu une fois par tableau :
    mots génériques, quartiers, toutes les villes (relevé ville par ville, liste [noms] villes, formes
    arabes, le Maroc), enseignes, intentions, matières et mots de la liste (produits, secteurs)."""
    noms = cfg.get("noms", {})
    generic = noms.get("generiques")
    places = [c["match"] for c in _cities().values() if c.get("match")]
    places += [m for m in cfg.get("city_ar_match", {}).values() if m]
    if cfg.get("national", {}).get("match"):
        places.append(cfg["national"]["match"])
    latin = [norm_u(v) for v in noms.get("villes", []) if norm_u(v).isascii()]
    arabic = [norm_u(v) for v in noms.get("villes", []) if not norm_u(v).isascii()]
    if latin:
        places.append(r"\b(?:" + "|".join(re.escape(v) for v in sorted(latin, key=len, reverse=True)) + r")\b")
    if arabic:
        places.append(r"(?<!\w)[وبل]?(?:" + "|".join(_souple(v) for v in sorted(arabic, key=len, reverse=True))
                      + r")(?!\w)")
    terms = [c[k] for fam in cfg.get("famille", []) for c in fam.get("concepts", []) for k in ("fr", "ar") if c.get(k)]
    terms += [t if isinstance(t, str) else t["terme"] for e in cfg.get("ecosysteme", []) for t in e.get("termes", [])]
    return {
        "generic": re.compile(rf"\b(?:{generic})\b") if generic else None,
        "quartiers": sorted((norm_u(q) for q in noms.get("quartiers", [])), key=len, reverse=True),
        "villes": [re.compile(p) for p in places],
        "enseignes": _enseignes(cfg),
        "intents": [re.compile(p) for p in cfg.get("intents", {}).values()],
        "matieres": {_racine(norm_u(m)) for m in noms.get("matieres", []) + noms.get("categories", [])},
        "liste": {_racine(w) for t in terms for w in norm_u(t).split() if len(w) >= 3},
    }


EDGE_WORDS = {"a", "au", "aux", "de", "des", "du", "d", "la", "le", "les", "l", "et", "en", "pour", "avec", "sur", "في", "و"}


def _strip_words(text: str, place_res: list[re.Pattern[str]], cfg: dict[str, Any],
                 ctx: dict[str, Any] | None = None) -> str:
    """Retire d'une suggestion les lieux (toutes les villes, pas seulement celle de la requête),
    les quartiers, les mots génériques, les enseignes et les intentions."""
    ctx = ctx if ctx is not None else _names_context(cfg)
    out = text
    for rx in list(place_res) + ctx["villes"]:
        out = rx.sub(" ", out)
    for q in ctx["quartiers"]:
        out = re.sub(rf"\b{re.escape(q)}\b", " ", out)
    if ctx["generic"] is not None:
        out = ctx["generic"].sub(" ", out)
    for rx in ctx["intents"]:
        out = rx.sub(" ", out)
    if ctx["enseignes"] is not None:
        out = ctx["enseignes"].sub(" ", out)
    out = re.sub(r"\b\d+\w*\b", " ", out)
    words = out.split()
    while words and words[0] in EDGE_WORDS:      # « jardin de mirto » garde son « de », pas « de jardin »
        words.pop(0)
    while words and words[-1] in EDGE_WORDS:
        words.pop()
    return " ".join(words)


def local_names(pairs: list[tuple[str, str]], place_res: list[re.Pattern[str]], cfg: dict[str, Any],
                elsewhere: set[str] | None = None, limit: int = 5, ctx: dict[str, Any] | None = None) -> list[str]:
    """Noms propres probables dans les précisions locales (sujet, suggestion) : enseignes, cliniques, salles.

    On retire le sujet, les villes, les quartiers, les mots génériques (prix, recrutement…), les
    matières (« نحاسية », « inox »), les catégories (« parapharmacie ») et les mots vus aussi ailleurs (`elsewhere`, des variantes comme
    « منزلية »), comparés sans article ni terminaison. Un nom fait seulement de mots de la liste
    (« cooperative tapis ») ou contenu dans un autre nom trouvé (« ulmo » dans « fesulmo ») est écarté.
    Heuristique : à vérifier avant d'appeler.
    """
    ctx = ctx if ctx is not None else _names_context(cfg)
    away = ctx["matieres"] | {_racine(w) for w in (elsewhere or set())}
    found: list[str] = []
    for subject, s in pairs:
        rest = _strip_words(residual(subject, s), place_res, cfg, ctx)
        words = [w for w in rest.split() if _racine(w) not in away]
        while words and words[0] in EDGE_WORDS:
            words.pop(0)
        while words and words[-1] in EDGE_WORDS:
            words.pop()
        name = " ".join(words)
        if (3 <= len(name) and len(words) <= 3 and name not in found
                and not all(_racine(w) in ctx["liste"] or w in EDGE_WORDS for w in words)):
            found.append(name)
    out = [n for n in found if not any(n != m and n in m for m in found)]
    return out[:limit]


def _enseignes(cfg: dict[str, Any]) -> re.Pattern[str] | None:
    names = cfg.get("concurrence", {}).get("enseignes", [])
    return re.compile(r"\b(" + "|".join(re.escape(norm_u(n)) for n in names) + r")\b") if names else None


def _buyer_demand(precisions: list[str], cfg: dict[str, Any]) -> bool:
    """Pour un produit que Fès fabrique : au moins deux précisions d'achat sans mot de tourisme ou d'atelier."""
    p = cfg.get("provenance", {})
    buy, tourism = compile_or_none(p.get("achat")), compile_or_none(p.get("tourisme"))
    if buy is None:
        return False
    hits = [s for s in precisions if buy.search(norm_u(s)) and not (tourism and tourism.search(norm_u(s)))]
    return len(hits) >= 2


def table(store: RawStore, day: date | None = None, cfg: dict[str, Any] | None = None,
          today: date | None = None, releve: Releve | None = None) -> list[dict[str, Any]]:
    """Une ligne par concept : niveaux à Fès, à Casablanca et au Maroc, intentions, verdict.

    `releve` évite de relire le stockage quand l'appelant l'a déjà lu (plan de la semaine).
    """
    cfg = cfg if cfg is not None else load_config()
    rel = releve if releve is not None else releve_state(store, day, cfg)
    if not rel.jour:
        return []
    d = rel.jour
    pats, excl = city_patterns(cfg), place_exclusions(cfg)
    names_ctx = _names_context(cfg)
    city, leader = cfg.get("city", "fes"), cfg.get("leader", "casablanca")
    witness = next((c for c in _city_ids(cfg) if c not in (city, leader)), None)
    places = (city, leader, "maroc") + ((witness,) if witness else ())
    fams = {f["id"]: f for f in cfg.get("famille", [])}
    live = {s["id"] for s in seasons_status(cfg, today or d) if s["statut"] in LIVE}
    style_re = compile_or_none(cfg.get("style", {}).get(city))
    ens = _enseignes(cfg)
    entries: dict[str, list[dict[str, Any]]] = {}
    for e in concept_entries(cfg):
        entries.setdefault(e["concept"], []).append(e)
    from .scores import concept_scores

    def chains(texts):
        return {m for s in texts for m in (ens.findall(norm_u(s)) if ens else [])}

    out = []
    for fam in cfg.get("famille", []):
        for concept in fam.get("concepts", []):
            cid = concept_id(concept)
            got = [(e, rel.seen[e["query"]]) for e in entries.get(cid, []) if e["query"] in rel.seen]
            if not got:
                continue
            sauf = compile_or_none(concept.get("sauf"))
            lvl = {p: 0 for p in places}
            measured = {p: False for p in places}
            raw = {p: 0 for p in places}
            # (sujet, suggestion) : le sujet est le terme français ou arabe de la requête.
            prec: dict[str, list[tuple[str, str]]] = {p: [] for p in places}
            local: dict[str, list[tuple[str, str]]] = {p: [] for p in places}
            related_words: dict[str, set[str]] = {p: set() for p in places}
            found_intents, style, days = set(), [], set()
            for e, rec in got:
                p = e["place"]
                lec = classify(e["terme"], e["query"], rec["suggestions"], pats[p], excl.get(p), sauf)
                lvl[p] = max(lvl[p], lec.niveau)
                measured[p] = measured[p] or lec.mesuree
                raw[p] += lec.brutes
                prec[p] += [(e["terme"], s) for s in lec.precisions]
                local[p] += [(e["terme"], s) for s in lec.locales]
                days.add(rec["jour"])
                mentions = subject_matcher(e["terme"])
                related = [s for s in rec["suggestions"] if mentions(norm_u(s)) and not (sauf and sauf.search(norm_u(s)))]
                related_words[p].update(w for s in related for w in residual(e["terme"], s).split())
                # Intentions : ce que la recherche ajoute au concept (« livraison », « prix »), jamais le nom
                # du concept lui-même (« cadeau anniversaire » n'est pas une intention « cadeau »).
                found_intents.update(intents([residual(e["terme"], s) for s in related], cfg))
                # Style : « براد فاسي » cherche une théière de style fassi, pas un magasin à Fès.
                style += [s for s in related if style_re is not None and style_re.search(norm_u(s)) and s not in style]
            fes, casa, nat = lvl[city], lvl[leader], lvl["maroc"]
            fes_prec = [s for _, s in prec[city]]
            provenance = bool(concept.get("provenance")) and fes >= 2 and not _buyer_demand(fes_prec, cfg)
            # Ville témoin de taille proche : si Google se tait à Fès et s'y tait aussi, c'est un effet de
            # taille de ville, pas un retard. Quand Google répond à Fès, Fès est mesuré, quoi qu'il dise à Tanger.
            city_size = (bool(witness) and any(e["place"] == witness for e, _ in got) and not measured[witness]
                         and not measured[city])
            v = verdict(fes, casa, nat, measured[city], provenance)

            def label(p: str) -> str:
                return LEVEL_NAMES[lvl[p]] if measured[p] else NON_MESURE

            terme, terme_ar = concept["fr"], concept.get("ar", "")
            # Concurrence : enseignes citées dans les suggestions locales, et noms vus seulement à Fès
            # (un mot vu aussi à Casablanca ou au Maroc est une variante du produit, pas un magasin).
            elsewhere = related_words[leader] | related_words["maroc"]
            names = local_names(prec[city], [pats[city]], cfg, elsewhere, ctx=names_ctx)
            fes_chains = chains(s for _, s in local[city])
            words = Counter(w for p in places for subject, s in local[p]
                            for w in _strip_words(residual(subject, s), [pats[p], pats["maroc"]], cfg, names_ctx).split()
                            if len(w) > 2)
            row = {
                "famille": fam["id"], "famille_label": fam.get("label", fam["id"]), "impulsion": bool(fam.get("impulsion")),
                "concept": cid, "terme": terme, "terme_ar": terme_ar, "releve": d.isoformat(),
                "role": fam.get("role", "magasin"), "saisons": list(concept.get("saisons", fam.get("saisons", []))),
                "risques": risks(f"{terme} {terme_ar}", cfg), "intentions": sorted(found_intents),
                "fes": label(city), "niveau_fes": fes, "casablanca": label(leader), "niveau_casablanca": casa,
                "maroc": label("maroc"), "niveau_maroc": nat,
                "precisions_fes": " ; ".join(fes_prec[:4]),
                "precisions_casablanca": " ; ".join(s for _, s in prec[leader][:3]),
                "precisions_maroc": " ; ".join(s for _, s in prec["maroc"][:3]),
                "verdict": v,
                # Champs ajoutés (les anciens restent) : mesure, provenance, style, concurrence.
                "mesure_fes": measured[city], "mesure_casablanca": measured[leader], "mesure_maroc": measured["maroc"],
                "suggestions_fes": raw[city], "suggestions_casablanca": raw[leader], "suggestions_maroc": raw["maroc"],
                "nb_precisions_fes": len(prec[city]), "nb_precisions_casablanca": len(prec[leader]),
                "nb_precisions_maroc": len(prec["maroc"]),
                "provenance": bool(concept.get("provenance")), "niveau_demande_fes": 0 if v == VERDICTS[6] else fes,
                "style_fes": style[:4],
                "concurrents": sorted(fes_chains) + [n for n in names if n not in fes_chains],
                "enseignes": sorted(chains(s for p in places for _, s in local[p])),
                "variantes": [w for w, _ in words.most_common(5)],
                "repris_du": min(days) if min(days) != d.isoformat() else None,
                "temoin": witness or "", "niveau_temoin": lvl[witness] if witness else None,
                "taille_de_ville": city_size,
            }
            row.update(concept_scores(row, fam, live))
            out.append(row)
    order = {f: i for i, f in enumerate(fams)}
    return sorted(out, key=lambda r: (order.get(r["famille"], 99), VERDICT_ORDER.index(r["verdict"]),
                                      -(r["niveau_fes"] + r["niveau_maroc"]), r["concept"]))


def detection(rel: Releve, cfg: dict[str, Any]) -> dict[str, Any]:
    """Plancher de détection : combien de produits vendus partout Google localise à Fès et à Casablanca."""
    pats, excl = city_patterns(cfg), place_exclusions(cfg)
    city, leader = cfg.get("city", "fes"), cfg.get("leader", "casablanca")
    out: dict[str, Any] = {}
    for place in (city, leader):
        levels = [classify(e["terme"], e["query"], rel.seen[e["query"]]["suggestions"], pats[place], excl.get(place)).niveau
                  for e in temoin_entries(cfg) if e["place"] == place and e["query"] in rel.seen]
        out[place] = {"temoins": len(levels), "localises": sum(x >= 2 for x in levels), "cherches": sum(x >= 1 for x in levels)}
    f, c = out.get(city, {}), out.get(leader, {})
    seuil = int(cfg.get("temoins", {}).get("seuil", 3))
    out["faible_a_fes"] = bool(f.get("temoins")) and f["localises"] < min(seuil, f["temoins"])
    out["message"] = (f"Témoins : Google localise {f['localises']} produits courants sur {f['temoins']} à Fès, "
                      f"{c.get('localises', 0)} sur {c.get('temoins', 0)} à Casablanca."
                      + (" À Fès, un « absent » veut souvent dire « non mesuré »." if out["faible_a_fes"] else "")
                      ) if f.get("temoins") else ""
    return out


def families(rows: list[dict[str, Any]], cfg: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    """Synthèse par famille : combien de concepts dans chaque verdict, et la direction qui en découle."""
    cfg = cfg if cfg is not None else load_config()
    out = []
    for fam in cfg.get("famille", []):
        mine = [r for r in rows if r["famille"] == fam["id"]]
        if not mine:
            continue
        counts = {v: sum(r["verdict"] == v for r in mine) for v in VERDICTS}
        fes = counts[VERDICTS[0]]
        elsewhere = counts[VERDICTS[1]] + counts[VERDICTS[2]] + counts[VERDICTS[5]]
        weak = counts[VERDICTS[3]] + counts[VERDICTS[4]]
        online = counts[VERDICTS[2]] + sum("en_ligne" in r["intentions"] for r in mine if r["verdict"] != VERDICTS[2])
        if fam.get("role") == "vision":
            direction = ("Hors rayon : à suivre pour le digital" if elsewhere or fes
                         else "Hors rayon : peu de demande visible")
        elif fam.get("impulsion"):
            direction = "Achat d'impulsion : la caisse juge, pas le radar"
        elif fam.get("role") == "pros":
            direction = "Vendre aux professionnels, en démarchage direct"
        elif fes * 4 >= len(mine):                 # un concept sur quatre déjà cherché avec le nom de Fès
            direction = "Renforcer en magasin"
        elif elsewhere * 2 >= len(mine):           # demandé à Casablanca ou au Maroc, pas encore à Fès
            direction = "Tester en magasin, pousser en ligne"
        elif weak * 2 > len(mine):
            direction = "Réduire : peu de demande visible"
        else:
            direction = "Maintenir, garder les concepts demandés"
        avg = {k: round(sum(r.get(k, 0) for r in mine) / len(mine)) for k in ("alignement", "rentabilite", "faisabilite")}
        out.append({"famille": fam["id"], "label": fam.get("label", fam["id"]), "concepts": len(mine), "role": fam.get("role", "magasin"), **avg,
                    **{v: counts[v] for v in VERDICTS}, "en_ligne": online, "direction": direction,
                    "demandes_fes": [r["terme"] or r["terme_ar"] for r in mine if r["verdict"] == VERDICTS[0]],
                    "avance_casablanca": [r["terme"] or r["terme_ar"] for r in mine if r["verdict"] == VERDICTS[1]],
                    "fabrique_a_fes": [r["terme"] or r["terme_ar"] for r in mine if r["verdict"] == VERDICTS[6]],
                    "non_mesure_fes": sum(not r.get("mesure_fes", True) for r in mine)})
    return out


def ecosystem(store: RawStore, day: date | None = None, cfg: dict[str, Any] | None = None,
              releve: Releve | None = None) -> list[dict[str, Any]]:
    """Écosystème local : niveau à Fès, noms associés (enseignes, cliniques, salles) et saisons."""
    cfg = cfg if cfg is not None else load_config()
    rel = releve if releve is not None else releve_state(store, day, cfg)
    if not rel.jour:
        return []
    city = cfg.get("city", "fes")
    pat, ex = city_patterns(cfg)[city], place_exclusions(cfg).get(city)
    extra = {(t if isinstance(t, str) else t["terme"]): ({} if isinstance(t, str) else t)
             for e in cfg.get("ecosysteme", []) for t in e.get("termes", [])}
    names_ctx = _names_context(cfg)
    out = []
    for e in eco_entries(cfg):
        rec = rel.seen.get(e["query"])
        if rec is None:
            continue
        lec = classify(e["terme"], e["query"], rec["suggestions"], pat, ex)
        x = extra.get(e["terme"], {})
        out.append({"role": e["role"], "terme": e["terme"], "niveau": lec.niveau,
                    "statut": LEVEL_NAMES[lec.niveau] if lec.mesuree else NON_MESURE, "mesure": lec.mesuree,
                    "coffret": x.get("coffret", ""), "saisons": list(x.get("saisons", [])),
                    "precisions": " ; ".join(lec.precisions[:6]), "nb_precisions": len(lec.precisions),
                    "noms": local_names([(e["terme"], sug) for sug in lec.precisions], [pat], cfg, ctx=names_ctx),
                    "releve": rel.jour.isoformat(), "repris_du": rec["jour"] if rec["jour"] != rel.jour.isoformat() else None})
    roles = [e["role"] for e in cfg.get("ecosysteme", [])]
    # À niveau égal, le secteur aux précisions les plus nombreuses passe devant (pas l'ordre alphabétique).
    return sorted(out, key=lambda r: (roles.index(r["role"]) if r["role"] in roles else 99, -r["niveau"],
                                      -r["nb_precisions"], r["terme"]))


def releve(store: RawStore, day: date | None = None, cfg: dict[str, Any] | None = None,
           today: date | None = None) -> dict[str, Any]:
    """Tout le relevé en une lecture : concepts, familles, écosystème, état du relevé et témoins."""
    cfg = cfg if cfg is not None else load_config()
    rel = releve_state(store, day, cfg)
    rows = table(store, day, cfg, today, releve=rel)
    return {"concepts": rows, "familles": families(rows, cfg), "ecosysteme": ecosystem(store, day, cfg, releve=rel),
            "etat": rel.info(), "avertissement": rel.avertissement(), "detection": detection(rel, cfg) if rel.jour else {}}


def explain_concept(store: RawStore, wanted: str, cfg: dict[str, Any], place: str | None = None) -> list[str]:
    """Pour « radar precisions » : chaque requête d'un concept, avec ses suggestions retenues ou écartées."""
    index = concept_index(cfg)
    cid = next((k for k, (_, c) in index.items() if wanted in (k, norm_u(c["fr"]), norm_u(c.get("ar", "")))), None)
    rel = releve_state(store, None, cfg)
    if cid is None or not rel.jour:
        return []
    sauf = compile_or_none(index[cid][1].get("sauf"))
    pats, excl = city_patterns(cfg), place_exclusions(cfg)
    lines = [f"Concept « {index[cid][1]['fr']} », relevé du {rel.jour.isoformat()}"
             + (f" · autres sens écartés : {index[cid][1]['sauf']}" if sauf else "")]
    for e in concept_entries(cfg):
        if e["concept"] != cid or (place and e["place"] != place):
            continue
        rec = rel.seen.get(e["query"])
        lines.append(f"  « {e['query']} »" + ("" if rec else " : pas de réponse relevée (non mesuré)")
                     + (f" (relevé du {rec['jour']})" if rec and rec["jour"] != rel.jour.isoformat() else ""))
        if rec:
            lines += explain(classify(e["terme"], e["query"], rec["suggestions"], pats[e["place"]], excl.get(e["place"]), sauf))
    return lines


def render(rows: list[dict[str, Any]], fams: list[dict[str, Any]], eco: list[dict[str, Any]],
           header: list[str] | None = None) -> str:
    if not rows:
        return "Aucun relevé assortiment : lancez « collect --only autocomplete_assortiment --cadence weekly »."
    lines = [f"Relevé du {rows[0]['releve']}"] + [h for h in (header or []) if h] + ["", "Par famille"]
    for f in fams:
        lines.append(f"  {f['label'][:40]:40} {f['concepts']:>2} concepts · Fès {f[VERDICTS[0]]} · avance Casa "
                     f"{f[VERDICTS[1]]} · Maroc {f[VERDICTS[2]]} · faibles {f[VERDICTS[4]]}  → {f['direction']}")
    lines += ["", f"{'concept':28} {'Fès':>18} {'Casablanca':>18} {'Maroc':>18}  verdict · intentions"]
    for r in rows:
        extra = []
        if r["intentions"]:
            extra.append(", ".join(r["intentions"]))
        if r.get("style_fes"):
            extra.append("style fassi cherché")
        if r.get("concurrents"):
            extra.append("vu à Fès : " + ", ".join(r["concurrents"][:3]))
        lines.append(f"{(r['terme'] or r['terme_ar'])[:28]:28} {r['fes']:>18} {r['casablanca']:>18} {r['maroc']:>18}  "
                     f"{r['verdict']}" + (f" · {' · '.join(extra)}" if extra else ""))
    if eco:
        lines += ["", "Écosystème à Fès"]
        for e in eco:
            names = f"  noms : {', '.join(e['noms'])}" if e.get("noms") else ""
            lines.append(f"  {e['role'][:28]:28} {e['terme'][:22]:22} {e['statut']:>18}  {e['precisions'][:90]}{names}")
    return "\n".join(lines)


# ---------------------------------------------------------------- plan de la semaine

def previous_day(store: RawStore, day: date) -> date | None:
    """Relevé de la semaine d'avant : le dernier daté d'au moins 5 jours avant `day`. Un relevé coupé le
    lundi et rattrapé le mardi n'est pas « le relevé précédent » du mardi : il masquerait les changements."""
    days = [d for d in store.days(SOURCE) if d <= day - timedelta(days=ECART_RELEVES_JOURS)]
    return days[-1] if days else None


def changes(store: RawStore, cfg: dict[str, Any], day: date | None = None,
            rows: list[dict[str, Any]] | None = None) -> dict[str, list[dict[str, Any]]]:
    """Ce qui monte ou baisse à Fès depuis le relevé précédent. Un lieu non mesuré d'un côté ne compte pas.

    `rows` : le tableau du dernier relevé, s'il est déjà calculé (évite de le recalculer).
    """
    d = latest_day(store, day)
    prev = previous_day(store, d) if d else None
    if not d or not prev:
        return {"monte": [], "baisse": []}
    now = {r["concept"]: r for r in (rows if rows is not None else table(store, d, cfg))}
    before = {r["concept"]: r for r in table(store, prev, cfg)}
    up, down = [], []
    for cid, r in now.items():
        b = before.get(cid)
        if not b:
            continue
        delta = 0
        if r.get("mesure_fes", True) and b.get("mesure_fes", True):
            delta += (r["niveau_fes"] - b["niveau_fes"]) * 2
        if r.get("mesure_maroc", True) and b.get("mesure_maroc", True):
            delta += r["niveau_maroc"] - b["niveau_maroc"]
        item = {"concept": cid, "terme": r["terme"] or r["terme_ar"], "avant": b["fes"], "maintenant": r["fes"],
                "maroc_avant": b["maroc"], "maroc_maintenant": r["maroc"]}
        if delta > 0:
            up.append((delta, item))
        elif delta < 0:
            down.append((delta, item))
    return {"monte": [i for _, i in sorted(up, key=lambda x: -x[0])][:8],
            "baisse": [i for _, i in sorted(down, key=lambda x: x[0])][:8], "releve_precedent": prev.isoformat()}


def _evolution(c: dict[str, Any]) -> str:
    """Dit ce qui a bougé : Fès d'abord, sinon le Maroc (un changement peut ne toucher que le Maroc)."""
    bits = []
    if c["avant"] != c["maintenant"]:
        bits.append(f"Fès {c['avant']} → {c['maintenant']}")
    if c.get("maroc_avant") != c.get("maroc_maintenant"):
        bits.append(f"Maroc {c['maroc_avant']} → {c['maroc_maintenant']}")
    return " · ".join(bits)


def _reason(r: dict[str, Any], seasons: dict[str, dict[str, Any]]) -> str:
    """Pourquoi ce produit : le vrai niveau de chaque lieu, jamais « pas encore à Fès » quand Fès ne répond pas."""
    bits = []
    if r["verdict"] == VERDICTS[6]:
        bits.append("fabriqué à Fès : on cherche la provenance (ateliers, tourisme), pas un magasin")
    elif r["niveau_fes"] >= 2:
        bits.append(f"cherché à Fès ({r['fes']})")
    elif r["niveau_casablanca"] >= 2 and r.get("taille_de_ville") and not r.get("mesure_fes", True):
        bits.append(f"cherché à Casablanca ({r['casablanca']}) ; Google se tait à Fès et aussi à {r['temoin'].title()} : "
                    "la taille de la ville, pas un retard de Fès")
    elif r["niveau_casablanca"] >= 2 and not r.get("mesure_fes", True):
        bits.append(f"cherché à Casablanca ({r['casablanca']}) ; Fès non mesuré, Google n'y dit rien")
    elif r["niveau_casablanca"] >= 3:
        bits.append("installé à Casablanca, pas encore à Fès")
    elif r["niveau_casablanca"] == 2:
        bits.append("arrive à Casablanca")
    elif r["niveau_maroc"] >= 2:
        bits.append("cherché au Maroc sans nom de ville")
    elif r["niveau_fes"] == 1:
        bits.append("Fès le cherche sans précision")
    if r.get("style_fes"):
        bits.append("style fassi cherché")
    for sid in r.get("saisons", []):
        if sid in seasons:
            bits.append(f"{seasons[sid]['label']} : {seasons[sid]['statut']}")
    if r["intentions"]:
        bits.append("recherches : " + ", ".join(r["intentions"]))
    return " ; ".join(bits)


def _counterfeit(r: dict[str, Any]) -> bool:
    return any("contrefaçon" in x for x in r.get("risques", []))


def _per_family(rows: list[dict[str, Any]], cap: int) -> list[dict[str, Any]]:
    seen: Counter[str] = Counter()
    out = []
    for r in rows:
        if seen[r["famille"]] < cap:
            out.append(r)
            seen[r["famille"]] += 1
    return out


def pros_of_the_week(pros: list[dict[str, Any]], live: set[str], today: date, count: int = 3,
                     recent: set[str] | frozenset[str] = frozenset()) -> list[dict[str, Any]]:
    """Secteurs à démarcher cette semaine : d'abord ceux dont la saison est à commander ou en cours,
    puis les autres à tour de rôle selon le numéro de la semaine (la liste change chaque lundi).
    Un secteur appelé depuis peu (`recent`, noté avec « radar pros --contacte ») passe son tour, quelle
    que soit son écriture (majuscules, accents, pluriel)."""
    from .pros import cle_secteur

    called = {cle_secteur(r) for r in recent}
    fresh = [p for p in pros if cle_secteur(p["terme"]) not in called] or pros
    seasonal = [p for p in fresh if set(p.get("saisons", [])) & live]
    rest = [p for p in fresh if p not in seasonal]
    if rest:
        k = (today.isocalendar()[1] * count) % len(rest)
        rest = rest[k:] + rest[:k]
    return (seasonal + rest)[:count]


def weekly_plan(store: RawStore, today: date, cfg: dict[str, Any] | None = None, picks: int = 3,
                contacts: list[dict[str, str]] | None = None) -> dict[str, Any]:
    """Le plan de la semaine : magasin, en ligne, professionnels, saisons, changements, alertes.

    Le relevé est lu une seule fois ; le tableau n'est calculé qu'une fois pour la semaine en cours.
    `contacts` : appels déjà notés (par défaut <espace>/pros.csv, voir radar/pros.py).
    """
    from .pros import load_contacts, recent_sectors

    cfg = cfg if cfg is not None else load_config()
    recent = recent_sectors(contacts if contacts is not None else load_contacts(), today)
    rel = releve_state(store, None, cfg)
    rows = table(store, None, cfg, today, releve=rel)
    if not rows:
        return {"releve": None, "message": "Aucun relevé assortiment : lancez « collect --cadence weekly »."}
    seasons = {s["id"]: s for s in seasons_status(cfg, today)}
    live = {sid for sid, s in seasons.items() if s["statut"] in LIVE}

    def season_boost(r):
        return 2 if set(r.get("saisons", [])) & live else 0

    store_roles = ("magasin", "saison")
    # Le rayon : seulement ce que Fès cherche avec des précisions (le même seuil que le verdict).
    shelf = [r for r in rows if r["role"] in store_roles and r["verdict"] == VERDICTS[0]]
    shelf.sort(key=lambda r: (-(season_boost(r) + r["niveau_fes"] * 2 + r["niveau_maroc"]), r["concept"]))
    to_test = [r for r in rows if r["role"] in store_roles and r["niveau_fes"] == 1 and set(r["saisons"]) & live]
    to_test.sort(key=lambda r: (-(r["niveau_maroc"] + r["niveau_casablanca"]), r["concept"]))
    to_test = to_test[:6]
    testing = {r["concept"] for r in to_test}
    # Un produit à tester en rayon n'est pas aussi annoncé en ligne : un seul conseil par produit.
    candidates = [r for r in rows if r["verdict"] in (VERDICTS[1], VERDICTS[2], VERDICTS[5])
                  and r["role"] != "vision" and not r["impulsion"] and r["concept"] not in testing]
    candidates.sort(key=lambda r: (-(season_boost(r) + r["niveau_maroc"] + r["niveau_casablanca"]
                                     + ("en_ligne" in r["intentions"]) + (r["role"] == "en_ligne")), r["concept"]))
    online = _per_family([r for r in candidates if not _counterfeit(r)], 2)
    discarded = [r for r in candidates if _counterfeit(r)]
    season_items = {sid: [r["terme"] or r["terme_ar"] for r in
                          sorted((r for r in rows if sid in r.get("saisons", [])
                                  and max(r["niveau_fes"], r["niveau_maroc"], r["niveau_casablanca"]) >= 1),
                                 key=lambda r: (-r["niveau_demande_fes"], -r["niveau_maroc"], -r["niveau_casablanca"],
                                                r["concept"]))][:8] for sid in seasons}
    eco = ecosystem(store, None, cfg, releve=rel)
    pros = [e for e in eco if e["role"].startswith("Clients") and e["niveau"] >= 2]
    pros.sort(key=lambda e: (not (set(e["saisons"]) & live), -e["niveau"], -len(e["noms"]), -e["nb_precisions"], e["terme"]))
    rivals = [e for e in eco if e["role"].startswith("Concurrents")]
    rival_queries = {e["query"] for e in eco_entries(cfg) if e["role"].startswith("Concurrents")}
    gift = next((r for r in rows if r["concept"] == "cadeau-entreprise"), None)
    vision = [r for r in rows if r["role"] == "vision" and max(r["niveau_fes"], r["niveau_maroc"], r["niveau_casablanca"]) >= 2]
    made_here = [r for r in rows if r["verdict"] == VERDICTS[6]]
    gifts = sorted((r for r in rows if r["role"] == "pros"),
                   key=lambda r: (-(r["niveau_fes"] * 2 + r["niveau_maroc"] + r["niveau_casablanca"]), r["concept"]))[:3]

    def item(r):
        return {"concept": r["concept"], "terme": r["terme"] or r["terme_ar"], "famille": r["famille_label"],
                "fes": r["fes"], "maroc": r["maroc"], "pourquoi": _reason(r, seasons), "risques": r["risques"],
                "alignement": r["alignement"], "rentabilite": r["rentabilite"], "faisabilite": r["faisabilite"],
                "exemples": r["precisions_fes"] or r["precisions_maroc"] or r["precisions_casablanca"],
                "concurrents": r.get("concurrents", []), "variantes": r.get("variantes", [])}

    def pro(e):
        why = [f"{seasons[s]['label']} : {seasons[s]['statut']}" for s in e["saisons"] if s in live]
        return {"secteur": e["terme"], "niveau": e["statut"], "coffret": e["coffret"], "exemples": e["precisions"][:160],
                "noms": e["noms"], "saisons": e["saisons"], "nb_precisions": e["nb_precisions"], "pourquoi": " ; ".join(why)}

    # Un produit par famille : ce que Fès cherche, puis la saison déjà installée à Casablanca, puis l'en ligne.
    seasonal_casa = [r for r in rows if r["verdict"] == VERDICTS[1] and season_boost(r) and r["role"] != "vision"]
    chosen, seen_fam = [], set()
    for r in shelf + seasonal_casa + online:
        if r["famille"] in seen_fam or _counterfeit(r):
            continue
        chosen.append(r)
        seen_fam.add(r["famille"])
        if len(chosen) >= picks:
            break
    by_family = []
    for f in families(rows, cfg):
        if f["role"] == "vision" or any(r["impulsion"] for r in rows if r["famille"] == f["famille"]):
            continue
        best = sorted((r for r in rows if r["famille"] == f["famille"]),
                      key=lambda r: (_counterfeit(r), -(r["niveau_demande_fes"] * 2 + r["niveau_maroc"] + r["niveau_casablanca"]),
                                     r["concept"]))[0]
        by_family.append({"famille": f["label"], "direction": f["direction"], "a_regarder": best["terme"] or best["terme_ar"],
                          "pourquoi": _reason(best, seasons)})
    det = detection(rel, cfg)
    warnings = [w for w in (rel.avertissement(), det.get("message") if det.get("faible_a_fes") else None) if w]
    warnings += check(cfg, today)
    age = max(0, (today - date.fromisoformat(rows[0]["releve"])).days)
    stale = (f"Relevé de l'assortiment vieux de {age} jours : la collecte du lundi n'a pas tourné."
             if age > RELEVE_MAX_JOURS else None)
    alert = " ".join(x for x in (stale, rel.alerte()) if x) or None
    return {
        "version": 1, "kind": "plan_semaine", "releve": rows[0]["releve"], "semaine_du": today.isoformat(),
        "age_releve_jours": age, "alerte": alert,
        "saisons": list(seasons.values()),
        "saisons_produits": season_items,
        "a_pousser": [item(r) for r in chosen],
        "magasin": [item(r) for r in shelf[:8]],
        "a_tester": [item(r) for r in to_test],
        "en_ligne": [item(r) for r in online[:8]],
        "ecartes": [{"terme": r["terme"] or r["terme_ar"], "risques": r["risques"]} for r in discarded[:6]],
        "coffrets": [item(r) for r in gifts],
        "familles": by_family,
        "pros": [pro(e) for e in pros],
        "pros_total": len(pros),
        "pros_semaine": [pro(e) for e in pros_of_the_week(pros, live, today, recent=recent)],
        "pros_deja_appeles": sorted(recent),
        "concurrents": [{"terme": e["terme"], "statut": e["statut"], "noms": e["noms"]} for e in rivals if e["noms"]],
        "concurrents_releves": len(rivals),     # recherches de concurrents relevées (0 : pas encore au relevé)
        # Recherches de concurrents prévues au plan : 0 relevée sur 3 prévues, c'est un relevé coupé…
        "concurrents_attendus": len(rival_queries),
        # … si elles ont déjà été posées (relevé coupé avant elles) ; sinon, ajoutées depuis le dernier relevé.
        "concurrents_poses": len(rival_queries & rel.posees),
        "cadeau_entreprise": (gift["fes"] if gift else None),
        "changements": changes(store, cfg, rows=rows),
        "hors_rayon": [{"terme": r["terme"] or r["terme_ar"], "famille": r["famille_label"], "fes": r["fes"], "maroc": r["maroc"],
                        "intentions": r["intentions"], "risques": r["risques"]} for r in vision[:8]],
        "fabrique_a_fes": [r["terme"] or r["terme_ar"] for r in made_here],
        "idees": [item(r) for r in rows if r["famille"] == IDEES_FAMILLE],
        "alertes": sorted({x for r in shelf[:8] + online[:8] + discarded for x in r["risques"]}),
        "avertissements": warnings,
        "releve_etat": rel.info(),
        "detection": det,
    }


def _risk_note(i: dict[str, Any]) -> str:
    return f" · à vérifier : {', '.join(i['risques'])}" if i.get("risques") else ""


def render_plan(plan: dict[str, Any]) -> str:
    if not plan.get("releve"):
        return plan.get("message", "Aucun relevé.")
    out = [f"Plan de la semaine du {plan['semaine_du']} (relevé du {plan['releve']})", ""]
    if plan.get("alerte"):
        out += [f"Attention : {plan['alerte']}", ""]
    others = [w for w in plan.get("avertissements", []) if not (plan.get("alerte") and w in plan["alerte"])]
    for w in others:
        out.append(f"Attention : {w}")
    if others:
        out.append("")
    if plan["saisons"]:
        out.append("Saisons")
        for s in plan["saisons"]:
            prod = ", ".join(plan["saisons_produits"].get(s["id"], [])[:6])
            approx = " (date approximative)" if s.get("approximatif") else ""
            note = f" ; {s['note']}" if s.get("note") else ""
            out.append(f"  {s['label']:24} {s['statut']:26} {s['action']}{approx}{note}" + (f" · {prod}" if prod else ""))
        out.append("")
    out.append("À pousser cette semaine (magasin et publications)")
    for i in plan["a_pousser"]:
        out.append(f"  • {i['terme']} ({i['famille']}) : {i['pourquoi']}{_risk_note(i)}")
    out += ["", "En rayon, ce que Fès cherche"]
    out += [f"  {i['terme']:28} {i['fes']:>18}  {i['pourquoi']}{_risk_note(i)}" for i in plan["magasin"]] or ["  rien de net cette semaine"]
    if plan.get("a_tester"):
        out += ["", "À tester en rayon : Fès les cherche sans précision"]
        out += [f"  {i['terme']:28} {i['pourquoi']}{_risk_note(i)}" for i in plan["a_tester"]]
    out += ["", "À annoncer en ligne (2 par famille au plus)"]
    out += [f"  {i['terme']:28} Maroc {i['maroc']:>18}  {i['pourquoi']}{_risk_note(i)}" for i in plan["en_ligne"]]
    if plan.get("ecartes"):
        out.append("  écartés, risque de contrefaçon : " + ", ".join(e["terme"] for e in plan["ecartes"]))
    if plan.get("coffrets"):
        out += ["", "Coffrets et cadeaux"] + [f"  {i['terme']:28} {i['pourquoi']}" for i in plan["coffrets"]]
    if plan.get("familles"):
        out += ["", "Par famille"] + [f"  {f['famille'][:34]:34} {f['direction']} · à regarder : {f['a_regarder']}"
                                      for f in plan["familles"]]
    if plan.get("idees"):
        out += ["", "Vos idées, vérifiées"] + [f"  {i['terme']:28} Fès {i['fes']} · Maroc {i['maroc']} · {i['pourquoi']}"
                                               for i in plan["idees"]]
    if plan["pros"]:
        out += ["", "Professionnels de Fès à démarcher cette semaine"]
        for p in plan.get("pros_semaine", plan["pros"][:3]):
            names = f" · à appeler : {', '.join(p['noms'][:3])}" if p.get("noms") else ""
            why = f" · {p['pourquoi']}" if p.get("pourquoi") else ""
            out.append(f"  {p['secteur']:22} coffret : {p['coffret'] or '—'}{names}{why}")
        others = [p["secteur"] for p in plan["pros"] if p not in plan.get("pros_semaine", [])]
        if others:
            out.append(f"  autres secteurs ({len(others)}) : " + ", ".join(others))
    if plan.get("cadeau_entreprise") is not None:
        out.append(f"  « cadeau entreprise » à Fès : {plan['cadeau_entreprise']}")
    if plan.get("concurrents"):
        out += ["", "Concurrents vus à Fès (noms à vérifier)"]
        out += [f"  {c['terme']:22} {', '.join(c['noms'][:5])}" for c in plan["concurrents"]]
    ch = plan["changements"]
    if ch.get("monte") or ch.get("baisse"):
        out += ["", f"Depuis le relevé du {ch.get('releve_precedent')}"]
        out += [f"  ↑ {c['terme']} : {_evolution(c)}" for c in ch["monte"]]
        out += [f"  ↓ {c['terme']} : {_evolution(c)}" for c in ch["baisse"]]
    if plan["hors_rayon"]:
        out += ["", "Hors rayon, à suivre pour le digital"] + [f"  {t['terme']:28} Fès {t['fes']:>18} · Maroc {t['maroc']:>18}" for t in plan["hors_rayon"]]
    if plan.get("fabrique_a_fes"):
        out += ["", "Fabriqué à Fès (provenance, pas une demande d'acheteurs) : " + ", ".join(plan["fabrique_a_fes"])]
    if plan["alertes"]:
        out += ["", "À vérifier avant de vendre : " + " ; ".join(plan["alertes"])]
    return "\n".join(out)
