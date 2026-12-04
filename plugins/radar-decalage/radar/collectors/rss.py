"""Presse métier : flux RSS 2.0, RSS 1.0 et Atom des médias du commerce (config/medias.toml).

Un relevé par article nouveau : titre, lien (sans les paramètres de suivi « utm_ »), date de
publication et rubriques. Ni le résumé ni le texte de l'article ne sont gardés. Les articles déjà
vus sont écartés grâce à l'état du collecteur.

Cadence par flux : « hourly » pour un flux qui publie plus d'articles par jour qu'il n'en montre
(sinon les plus anciens échappent au relevé), « daily » pour les autres. La source tourne avec les
relevés de chaque heure ; un flux quotidien relevé depuis moins de 20 heures est sauté.

L'analyseur n'utilise que la bibliothèque standard ; il ne résout aucune entité externe.
"""

from __future__ import annotations

import hashlib
import html
import re
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from typing import Any
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from ..storage import iso, make_record
from .base import Collector, Context, Result, hosts_of_urls

ATOM = "{http://www.w3.org/2005/Atom}"
RSS1 = "{http://purl.org/rss/1.0/}"
RDF = "{http://www.w3.org/1999/02/22-rdf-syntax-ns#}"
DC = "{http://purl.org/dc/elements/1.1/}"
DAILY_GAP = timedelta(hours=20)
SEEN_MAX = 400          # identifiants gardés par flux pour écarter les doublons


class FeedError(ValueError):
    """Flux illisible ou d'un format inconnu."""


def clean_text(text: str | None) -> str:
    """Texte d'un titre : entités décodées, balises retirées, espaces réduits."""
    if not text:
        return ""
    t = html.unescape(re.sub(r"<[^>]+>", " ", text))
    return re.sub(r"\s+", " ", t).strip()


def clean_link(url: str | None) -> str:
    """Lien sans les paramètres de suivi (utm_*), pour reconnaître un même article."""
    if not url:
        return ""
    parts = urlsplit(url.strip())
    query = [(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=True) if not k.lower().startswith("utm_")]
    return urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(query), parts.fragment))


def parse_date(text: str | None) -> str | None:
    """Date RFC 822 (RSS 2.0) ou ISO 8601 (Atom, Dublin Core) -> horodatage UTC, ou None."""
    if not text or not text.strip():
        return None
    t = text.strip()
    try:
        dt = parsedate_to_datetime(t)
    except (TypeError, ValueError, IndexError):
        try:
            dt = datetime.fromisoformat(t.replace("Z", "+00:00"))
        except ValueError:
            return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return iso(dt)


def _text_of(el: ET.Element | None) -> str:
    """Texte d'un élément, y compris un titre Atom en XHTML (balises enfants)."""
    if el is None:
        return ""
    return clean_text("".join(el.itertext()))


def _rss_item(item: ET.Element, ns: str = "") -> dict[str, Any]:
    title = _text_of(item.find(f"{ns}title"))
    link = clean_link(item.findtext(f"{ns}link"))
    guid = (item.findtext("guid") or item.get(f"{RDF}about") or "").strip()
    published = parse_date(item.findtext("pubDate")) or parse_date(item.findtext(f"{DC}date"))
    cats = [clean_text(c.text) for c in item.findall("category") if c.text and c.text.strip()]
    cats += [clean_text(c.text) for c in item.findall(f"{DC}subject") if c.text and c.text.strip()]
    return {"id": guid or link or title, "title": title, "link": link, "published": published, "categories": cats}


def _atom_link(entry: ET.Element) -> str:
    """Lien de l'article : rel="alternate" (ou sans rel), sinon le premier lien."""
    links = [ln for ln in entry.findall(f"{ATOM}link") if ln.get("href")]
    for ln in links:
        if (ln.get("rel") or "alternate") == "alternate":
            return clean_link(ln.get("href"))
    return clean_link(links[0].get("href")) if links else ""


def _atom_entry(entry: ET.Element) -> dict[str, Any]:
    title = _text_of(entry.find(f"{ATOM}title"))
    link = _atom_link(entry)
    eid = (entry.findtext(f"{ATOM}id") or "").strip()
    published = parse_date(entry.findtext(f"{ATOM}published")) or parse_date(entry.findtext(f"{ATOM}updated"))
    cats = [clean_text(c.get("label") or c.get("term")) for c in entry.findall(f"{ATOM}category")
            if (c.get("label") or c.get("term"))]
    return {"id": eid or link or title, "title": title, "link": link, "published": published, "categories": cats}


def parse_feed(data: bytes | str) -> list[dict[str, Any]]:
    """Articles d'un flux RSS 2.0, RSS 1.0 (RDF) ou Atom, dans l'ordre du flux.

    Chaque article : id (guid, id Atom, sinon lien), title, link, published (UTC ou None),
    categories. Les articles sans titre ni lien sont ignorés. Lève FeedError si le flux est
    illisible ou d'un autre format."""
    if isinstance(data, str):
        data = data.encode("utf-8")
    data = data.lstrip(b"\xef\xbb\xbf \t\r\n")   # BOM ou lignes vides avant la déclaration XML
    try:
        root = ET.fromstring(data)
    except ET.ParseError as exc:
        raise FeedError(f"XML illisible ({exc})") from exc
    if root.tag == "rss":
        items = [_rss_item(i) for i in root.iter("item")]
    elif root.tag == f"{ATOM}feed":
        items = [_atom_entry(e) for e in root.iter(f"{ATOM}entry")]
    elif root.tag == f"{RDF}RDF":
        items = [_rss_item(i, RSS1) for i in root.iter(f"{RSS1}item")]
    else:
        raise FeedError(f"format de flux inconnu (élément racine « {root.tag} »)")
    return [i for i in items if i["title"] or i["link"]]


def item_key(feed_id: str, item: dict[str, Any]) -> str:
    return f"{feed_id}:{hashlib.sha1(item['id'].encode('utf-8')).hexdigest()[:12]}"


def is_due(feed: dict[str, Any], last: str | None, now: datetime) -> bool:
    """Un flux « hourly » est relevé à chaque passage ; un flux « daily » toutes les 20 heures au plus."""
    if feed.get("cadence", "daily") == "hourly" or not last:
        return True
    try:
        then = datetime.fromisoformat(last.replace("Z", "+00:00"))
    except ValueError:
        return True
    return now - then >= DAILY_GAP


def load_config() -> dict[str, Any]:
    from .. import settings

    return settings.load("medias")


class RssMedias(Collector):
    name = "rss_medias"
    family = "presse"
    cadence = "hourly"

    def planned_hosts(self, source_config: dict[str, Any]) -> set[str]:
        cfg = source_config.get("config") or load_config()
        return hosts_of_urls([f.get("url") for f in cfg.get("flux", []) if f.get("enabled", True)])

    def collect(self, ctx: Context) -> Result:
        res = Result()
        cfg = ctx.source_config.get("config") or load_config()
        memory = ctx.state.setdefault(self.name, {})
        for feed in cfg.get("flux", []):
            if not feed.get("enabled", True) or not ctx.zone_ok(feed.get("zone", "")):
                continue
            fid = feed["id"]
            st = memory.setdefault(fid, {})
            if not is_due(feed, st.get("last"), ctx.now):
                continue  # pas de requête, pas d'unité : rien à juger à ce passage
            r = ctx.client.request(feed["url"])
            if not r.ok:
                res.unit(False, f"{fid} : {r.status or r.error}")
                continue
            try:
                items = parse_feed(r.body)
            except FeedError as exc:
                res.unit(False, f"{fid} : {exc}")
                continue
            if not items:
                res.unit(False, f"{fid} : flux sans article (format changé ?)")
                continue
            res.unit(True)
            seen = list(st.get("seen", []))
            known = set(seen)
            for it in items:
                key = item_key(fid, it)
                if key in known:
                    continue
                known.add(key)
                seen.append(key)
                res.records.append(make_record(self.name, feed.get("zone", "ALL"), "article", key, it["title"], {
                    "flux": fid, "media": feed.get("label", fid), "theme": feed.get("theme", ""),
                    "lien": it["link"], "publie": it["published"], "rubriques": it["categories"][:5]}, ts=ctx.now))
            st["seen"] = seen[-SEEN_MAX:]
            st["last"] = iso(ctx.now)
        return res
