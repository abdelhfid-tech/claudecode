"""Jumia : vos ventes sur Jumia Maroc, par jour et par produit (API vendeur, lecture seule).

Le collecteur lit vos commandes des derniers jours (GET /orders, puis GET /orders/items) et ne garde
que des totaux par jour et par produit : pièces, prix moyen, statuts. Rien sur les clients (nom,
adresse, téléphone) : loi 09-08. Aucune écriture (prix, stock, annulation) : ces appels n'existent
pas dans ce collecteur.

« radar ventes --jumia » verse ensuite ces totaux dans vos ventes (canal « jumia »), avec la même
règle que l'import d'un fichier : un jour et un produit déjà présents sont remplacés, jamais comptés
deux fois.

Identifiants (Seller Center, Self Authorization) : RADAR_JUMIA_CLIENT_ID et RADAR_JUMIA_REFRESH_TOKEN,
variables d'environnement du serveur ou coffre de la Console Claude, jamais dans le dépôt ni le chat.
Le jeton d'accès (environ 12 heures) est demandé à chaque passage et gardé en mémoire seulement.

Format des réponses : la documentation fournie ne montre pas d'exemple de réponse. La lecture accepte
les noms de champs usuels ; une réponse d'une autre forme est signalée avec ses noms de champs (jamais
ses valeurs), pour corriger le collecteur au premier appel réel.
"""

from __future__ import annotations

import re
from collections import defaultdict
from datetime import date, datetime, timedelta
from typing import Any
from urllib.parse import urlencode

from ..storage import make_record
from .api import erreur, lire_json, secret
from .base import Collector, Context, Result

HOST = "vendor-api.jumia.com"
BASE = f"https://{HOST}"
ANNULEE = re.compile(r"CANCEL|FAIL|RETURN|REFUND|ANNUL", re.I)


def _liste(data: Any, *noms: str) -> list[dict[str, Any]] | None:
    if isinstance(data, list):
        return [x for x in data if isinstance(x, dict)]
    if isinstance(data, dict):
        for n in noms:
            if isinstance(data.get(n), list):
                return [x for x in data[n] if isinstance(x, dict)]
    return None


def _champs(data: Any) -> str:
    return ", ".join(sorted(data)[:12]) if isinstance(data, dict) else type(data).__name__


def _nombre(value: Any) -> float | None:
    if isinstance(value, dict):
        value = value.get("value", value.get("amount"))
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _jour(value: Any) -> date | None:
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00")).date()
    except ValueError:
        try:
            return date.fromisoformat(str(value)[:10])
        except ValueError:
            return None


def produit(item: dict[str, Any]) -> tuple[str, str]:
    """(référence, nom) d'une ligne de commande : référence vendeur d'abord, nom du produit ensuite."""
    p = item.get("product") if isinstance(item.get("product"), dict) else {}
    ref = p.get("sellerSku") or item.get("sellerSku") or p.get("sku") or item.get("sku") or item.get("shopSku") or ""
    nom = p.get("name") or item.get("name") or item.get("productName") or ref
    return str(ref).strip(), str(nom).strip()[:120]


def prix(item: dict[str, Any]) -> float | None:
    for k in ("paidPrice", "itemPrice", "price", "unitPrice"):
        v = _nombre(item.get(k))
        if v is not None:
            return v
    return None


def agreger(lignes: list[tuple[date, dict[str, Any]]]) -> list[dict[str, Any]]:
    """Totaux par jour et par produit ; une ligne annulée, échouée ou retournée n'est pas une vente."""
    acc: dict[tuple[date, str], dict[str, Any]] = {}
    for jour, item in lignes:
        ref, nom = produit(item)
        if not (ref or nom):
            continue
        a = acc.setdefault((jour, ref or nom), {"jour": jour, "ref": ref, "produit": nom, "quantite": 0,
                                                "montant": 0.0, "prix_connus": 0, "statuts": defaultdict(int)})
        statut = str(item.get("status") or "?").upper()
        a["statuts"][statut] += 1
        if ANNULEE.search(statut):
            continue
        q = _nombre(item.get("quantity")) or 1
        a["quantite"] += q
        p = prix(item)
        if p is not None:
            a["montant"] += p * q
            a["prix_connus"] += q
    out = []
    for a in acc.values():
        a["prix_dh"] = round(a["montant"] / a["prix_connus"], 2) if a["prix_connus"] else None
        a["statuts"] = dict(a["statuts"])
        out.append(a)
    return sorted(out, key=lambda a: (a["jour"], a["produit"]))


class JumiaVentes(Collector):
    name = "jumia_ventes"
    family = "ventes"
    cadence = "daily"
    hosts = (HOST,)

    def jeton(self, ctx: Context, cfg: dict[str, Any]) -> tuple[str | None, str | None]:
        cid = secret(cfg.get("client_id_env", "RADAR_JUMIA_CLIENT_ID"))
        refresh = secret(cfg.get("refresh_env", "RADAR_JUMIA_REFRESH_TOKEN"))
        if not (cid and refresh):
            return None, ("identifiants absents : RADAR_JUMIA_CLIENT_ID et RADAR_JUMIA_REFRESH_TOKEN "
                          "(Seller Center, Self Authorization), dans le coffre ou sur le serveur")
        body = urlencode({"client_id": cid, "grant_type": "refresh_token", "refresh_token": refresh}).encode()
        r = ctx.client.request(f"{BASE}/token", data=body, method="POST",
                               headers={"Content-Type": "application/x-www-form-urlencoded"})
        token = (lire_json(r) or {}).get("access_token") if r.ok else None
        if not token:
            return None, f"jeton refusé : {erreur(r, HOST, 'RADAR_JUMIA_REFRESH_TOKEN')}"
        return token, None

    def collect(self, ctx: Context) -> Result:
        res = Result()
        cfg = ctx.source_config
        token, why = self.jeton(ctx, cfg)
        if not token:
            res.unit(False, why)
            return res
        headers = {"Authorization": f"Bearer {token}", "Accept": "application/json"}
        jours = max(1, min(int(cfg.get("jours", 35)), 90))          # l'API refuse plus de 3 mois
        du, au = ctx.day - timedelta(days=jours), ctx.day + timedelta(days=1)
        commandes: list[dict[str, Any]] = []
        page: str | None = None
        for _ in range(int(cfg.get("pages_max", 50))):
            q = {"createdAfter": du.isoformat(), "createdBefore": au.isoformat(), "sort": "ASC"}
            if page:
                q["token"] = page
            r = ctx.client.request(f"{BASE}/orders?{urlencode(q)}", headers=headers)
            if not r.ok:
                res.unit(False, f"commandes : {erreur(r, HOST, 'RADAR_JUMIA_REFRESH_TOKEN')}")
                return res
            data = lire_json(r)
            got = _liste(data, "orders", "data", "items", "content")
            if got is None:
                res.unit(False, f"commandes : format inattendu (champs reçus : {_champs(data)})")
                return res
            commandes += got
            page = data.get("nextToken") or data.get("token") if isinstance(data, dict) else None
            if not page or (isinstance(data, dict) and data.get("isLastPage")):
                break
        res.unit(True)
        lignes: list[tuple[date, dict[str, Any]]] = []
        for c in commandes:
            oid = c.get("id") or c.get("orderId")
            jour = _jour(c.get("createdAt") or c.get("created_at") or c.get("createdDate"))
            if not oid or jour is None:
                continue
            r = ctx.client.request(f"{BASE}/orders/items?{urlencode({'orderId': oid})}", headers=headers)
            if not r.ok:
                res.unit(False, f"lignes d'une commande du {jour} : {erreur(r, HOST, 'RADAR_JUMIA_REFRESH_TOKEN')}")
                continue
            data = lire_json(r)
            items = _liste(data, "items", "orderItems", "data")
            if items is None:
                res.unit(False, f"lignes : format inattendu (champs reçus : {_champs(data)})")
                continue
            res.unit(True)
            lignes += [(jour, it) for it in items]
        for a in agreger(lignes):
            res.records.append(make_record(
                self.name, "MA", "ventes", f"p:{a['ref'] or a['produit']}", a["quantite"],
                {"jour": a["jour"].isoformat(), "produit": a["produit"], "ref": a["ref"], "quantite": a["quantite"],
                 "prix_dh": a["prix_dh"], "statuts": a["statuts"], "commandes_lues": len(commandes)}, ts=ctx.now))
        return res


def lignes_de_vente(records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Dernier total connu pour chaque jour et produit (un passage plus récent corrige le précédent)."""
    last: dict[tuple[str, str], dict[str, Any]] = {}
    for r in sorted(records, key=lambda r: r.get("ts", "")):
        m = r.get("meta") or {}
        if r.get("kind") == "ventes" and m.get("jour"):
            last[(m["jour"], r["key"])] = m
    return [{"date": m["jour"], "produit": m["produit"], "quantite": m["quantite"], "prix": m.get("prix_dh"),
             "canal": "jumia"} for (_, _), m in sorted(last.items())]

