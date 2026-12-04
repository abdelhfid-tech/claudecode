"""Veille des pages de verrous : listes officielles de pays des rails de paiement et des plateformes.

Une fois par semaine, le collecteur lit chaque page de config/veille.toml (sept pages de listes
de pays : Stripe, Shopify Payments, Paddle, Polar, Programme Partenaire YouTube, TikTok
Commercial Content API, Office des Changes). Pour chacune, il garde le texte visible, le découpe
entre deux repères facultatifs (la liste seule), en calcule l'empreinte et note, zone par zone,
les mots sentinelles présents (« Morocco », « Maroc »…). Il ne juge rien : radar/verrous.py
compare au relevé précédent et à la règle liée.

Règles de collecte : robots.txt respecté (client du radar), une requête par page et par semaine,
aucun contournement. Une page de contrôle anti-robot (« Just a moment… ») est un échec, jamais
une page à forcer.
"""

from __future__ import annotations

import hashlib
import re
import unicodedata
from html.parser import HTMLParser
from typing import Any, Callable

from ..storage import make_record
from .base import Collector, Context, Result, hosts_of_urls

# Balises dont le contenu n'est pas du texte lu par un visiteur.
IGNORED_TAGS = {"script", "style", "noscript", "svg", "template", "iframe", "object"}
MIN_TEXT = 200          # en dessous : page vide ou rendue par script, rien à comparer
CONTROL_MAX_TEXT = 3000  # une page de contrôle anti-robot est courte
CONTROL = re.compile(r"just a moment|checking your browser|verify you are human|attention required"
                     r"|enable javascript and cookies|verifiez que vous etes humain")
SNIPPET = 60            # caractères gardés de part et d'autre d'un mot trouvé


class _VisibleText(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self.depth = 0

    def handle_starttag(self, tag: str, attrs: Any) -> None:
        if tag in IGNORED_TAGS:
            self.depth += 1
        self.parts.append(" ")

    def handle_startendtag(self, tag: str, attrs: Any) -> None:
        self.parts.append(" ")   # <br/>, <img/> : un séparateur, sans ouvrir de bloc ignoré

    def handle_endtag(self, tag: str) -> None:
        if tag in IGNORED_TAGS and self.depth:
            self.depth -= 1
        self.parts.append(" ")

    def handle_data(self, data: str) -> None:
        if not self.depth:
            self.parts.append(data)


def visible_text(html: str) -> str:
    """Texte qu'un visiteur lit : sans scripts, styles ni balises, espaces réduits."""
    parser = _VisibleText()
    parser.feed(html)
    parser.close()
    return re.sub(r"\s+", " ", "".join(parser.parts)).strip()


def normalize(text: str) -> str:
    """Minuscules, sans accents ni caractères invisibles (trait d'union conditionnel, marques
    de sens d'écriture), apostrophes unifiées : « Côte d’Ivoire » et « cote d'ivoire » se valent."""
    t = unicodedata.normalize("NFKD", text)
    t = "".join(c for c in t if not unicodedata.combining(c) and unicodedata.category(c) != "Cf")
    t = re.sub(r"[‘’ʼ`´]", "'", t)
    return re.sub(r"\s+", " ", t.casefold()).strip()


def _word(word: str) -> re.Pattern[str]:
    return re.compile(rf"(?<!\w){re.escape(normalize(word))}(?!\w)")


def find_word(text_norm: str, word: str) -> int:
    """Position du mot entier dans un texte normalisé, ou -1 (« Mali » ne se trouve pas dans « Somalia »)."""
    m = _word(word).search(text_norm)
    return m.start() if m else -1


def _alternatives(value: str | list[str] | None) -> list[str]:
    if not value:
        return []
    return [value] if isinstance(value, str) else list(value)


def cut(text_norm: str, start: str | list[str] | None, end: str | list[str] | None) -> tuple[str, str | None]:
    """Partie du texte entre le premier repère de début et le premier repère de fin qui suit.

    Renvoie (partie, repère manquant). Un repère introuvable laisse le texte entier et nomme le
    repère : la page a changé de forme, elle est à relire."""
    starts, ends = _alternatives(start), _alternatives(end)
    lo = 0
    if starts:
        found = [i for i in (text_norm.find(normalize(s)) for s in starts) if i >= 0]
        if not found:
            return text_norm, starts[0]
        lo = min(found)
    hi = len(text_norm)
    if ends:
        found = [i for i in (text_norm.find(normalize(e), lo + 1) for e in ends) if i >= 0]
        if not found:
            return text_norm, ends[0]
        hi = min(found)
    return text_norm[lo:hi].strip(), None


def fingerprint(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]


def is_control_page(text: str) -> bool:
    """Page de contrôle anti-robot (Cloudflare et semblables) : courte, avec une phrase type."""
    return len(text) <= CONTROL_MAX_TEXT and CONTROL.search(normalize(text)) is not None


def analyse(html: str, page: dict[str, Any], zone_ok: Callable[[str], bool] = lambda z: True) -> dict[str, Any]:
    """Empreinte de la liste, mots sentinelles trouvés par zone, et court extrait autour de chacun."""
    text = visible_text(html)
    part, missing = cut(normalize(text), page.get("debut"), page.get("fin"))
    presences: dict[str, list[str]] = {}
    snippets: dict[str, str] = {}
    for zone, words in sorted(page.get("sentinelles", {}).items()):
        if not zone_ok(zone):
            continue
        found: list[str] = []
        for w in words:
            if any(normalize(f) == normalize(w) for f in found):
                continue  # « Sénégal » et « Senegal » sont le même mot une fois les accents retirés
            i = find_word(part, w)
            if i >= 0:
                found.append(w)
                snippets.setdefault(w, part[max(0, i - SNIPPET): i + len(normalize(w)) + SNIPPET].strip())
        presences[zone] = found
    return {"text": text, "fingerprint": fingerprint(part), "presences": presences, "snippets": snippets,
            "missing_marker": missing, "size": len(part)}


def load_config() -> dict[str, Any]:
    from .. import settings

    return settings.load("veille")


class VeilleVerrous(Collector):
    name = "veille_verrous"
    family = "verrous"
    cadence = "weekly"

    def planned_hosts(self, source_config: dict[str, Any]) -> set[str]:
        cfg = source_config.get("config") or load_config()
        return hosts_of_urls([p.get("url") for p in cfg.get("page", []) if p.get("enabled", True)])

    def collect(self, ctx: Context) -> Result:
        res = Result()
        cfg = ctx.source_config.get("config") or load_config()
        for page in cfg.get("page", []):
            if not page.get("enabled", True):
                continue
            pid = page["id"]
            headers = {"Accept-Language": page["langue"]} if page.get("langue") else None
            r = ctx.client.request(page["url"], headers=headers)
            if not r.ok:
                res.unit(False, f"{pid} : {r.status or r.error}")
                continue
            out = analyse(r.text(), page, ctx.zone_ok)
            if is_control_page(out["text"]):
                res.unit(False, f"{pid} : page de contrôle anti-robot, abandonnée sans contournement")
                refuse = getattr(ctx.client, "refuse", None)
                if refuse:   # un refus : le site n'est plus interrogé, ni ici ni par le rattrapage
                    refuse(page["url"], "page de contrôle anti-robot")
                continue
            if len(out["text"]) < MIN_TEXT:
                res.unit(False, f"{pid} : page presque vide ({len(out['text'])} caractères), peut-être rendue par script")
                continue
            res.unit(True)
            res.records.append(make_record(self.name, "ALL", "veille_page", f"page:{pid}", out["fingerprint"], {
                "url": page["url"], "label": page.get("label", pid), "liste": page.get("liste", "inclusion"),
                "regles": list(page.get("regles", [])), "presences": out["presences"], "extraits": out["snippets"],
                "repere_manquant": out["missing_marker"], "taille": out["size"]}, ts=ctx.now))
        return res
