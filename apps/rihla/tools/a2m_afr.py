"""Relevé Access2Markets (Commission européenne) pour l'extension Maghreb / Afrique de Rihla.

Pour chaque position SH des catégories et chaque pays d'arrivée :
- droits à l'entrée du pays (api/tariffs/get/{SH}/EU/{pays}, colonnes MFN et EU) ;
- taxes à l'import du pays (api/taxes/get/{SH}/EU/{pays}) ;
- droits à l'entrée de l'Union selon l'origine (api/tariffs/get/{SH}/{origine}/FR) ;
- droits américains (api/tariffs/get/{SH}/EU/US, colonne MFN).
Usage : python3 -I a2m_afr.py <dossier de sortie>
"""
import json, re, sys, time, urllib.request, pathlib

OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
RAW = OUT / "raw"; RAW.mkdir(exist_ok=True)
BASE = "https://trade.ec.europa.eu/access-to-markets/api/"
DEST = ["MA", "DZ", "TN", "MR", "SN", "CI", "ML", "GN", "CM"]
ORIG = ["MA", "DZ", "TN", "MR", "SN", "CI", "ML", "GN", "CM"]

CATS = {
    "telephone": ["851713", "851712"], "ordinateur": ["847130"], "audio": ["851830", "851822"], "console": ["950450"],
    "montre": ["9102", "851762"], "coiffure": ["851631", "851632"], "electromenager": ["851671", "8509", "8510", "8508"],
    "parfum": ["3303"], "soins": ["330499"], "baskets": ["640411"], "chaussures": ["640399"], "vetements": ["6109", "6110"],
    "sac": ["420221", "420222"], "lunettes": ["900410"], "bijoux": ["7113", "7117"], "bebe": ["611120"], "laitbebe": ["190110"],
    "jouets": ["9503"], "siegeauto": ["940120", "8715"], "livres": ["490199"], "sport": ["950699"], "cafe": ["090121", "180690"],
    "complements": ["210690"], "pieceauto": ["8708"],
    "babouches": ["640359"], "caftan": ["620442", "620443"], "maroquinerie": ["420221"], "bijouxargent": ["711311"],
    "paniers": ["460219"], "ceramique": ["691390"], "tajine": ["6912"], "tapis": ["5702"], "lanterne": ["940550"],
    "laiton": ["830629"], "pouf": ["4205"], "argan": ["330499", "3401"], "epices": ["0910", "0909"], "dattes": ["080410"],
    "amlou": ["200819"], "the": ["090210"], "huile": ["151590", "1509"], "patisseries": ["190590"],
    "wax": ["520852"], "karite": ["151590"], "cajou": ["080132"], "bissap": ["121190"], "harissa": ["210390"],
}

def get(path):
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "tariff-lookup/1.0"})
    for i in range(3):
        try:
            with urllib.request.urlopen(req, timeout=45) as r:
                return json.load(r)
        except Exception as e:
            err = e
            time.sleep(1.5 * (i + 1))
    raise err

def cols(d):
    seen, labels = {}, []
    def walk(n):
        for k, xs in (n.get("tariffs") or {}).items():
            for x in xs:
                if x.get("formula"): seen.setdefault(k, set()).add(x["formula"])
        if n.get("label"): labels.append(str(n["label"]))
        for c in n.get("children") or []: walk(c)
    if isinstance(d, dict) and d.get("root"): walk(d["root"])
    return {k: sorted(v) for k, v in seen.items()}, (labels[0][:90] if labels else "")

def taxes(d):
    out = []
    for x in d if isinstance(d, list) else []:
        txt = re.sub(r"<[^>]+>", " ", str(x.get("taxRate") or "")).strip()
        out.append({"type": x.get("taxType"), "label": (x.get("taxLabel") or "").strip(), "texte": re.sub(r"\s+", " ", txt)[:400],
                    "taux": [float(t.replace(",", ".")) for t in re.findall(r"(\d+(?:[.,]\d+)?)\s*%", txt)]})
    return out

def eu_side(d):
    third, prefs, labels = set(), {}, []
    for item in d if isinstance(d, list) else []:
        if item.get("description"): labels.append(str(item["description"]))
        for m in item.get("measures", []):
            t, o, f = m.get("type") or "", str(m.get("origin") or ""), m.get("tariffFormula")
            if not f: continue
            if t == "Third country duty" and o == "ERGA OMNES": third.add(f)
            if t.startswith("Tariff preference") or "preference" in t.lower(): prefs.setdefault(o, set()).add(f)
    return {"tiers": sorted(third), "prefs": {k: sorted(v) for k, v in prefs.items()}, "label": labels[0][:90] if labels else ""}

res = {"releve": time.strftime("%d/%m/%Y"), "dest": {}, "taxes": {}, "ue": {}, "us": {}}
codes = sorted({c for cs in CATS.values() for c in cs})
for code in codes:
    for p in DEST:
        key = f"{code}_{p}"
        try:
            d = get(f"tariffs/get/{code}/EU/{p}")
            (RAW / f"t_{key}.json").write_text(json.dumps(d, ensure_ascii=False))
            c, lab = cols(d)
            res["dest"][key] = {"cols": c, "label": lab}
        except Exception as e:
            res["dest"][key] = {"erreur": str(e)[:120]}
        try:
            d = get(f"taxes/get/{code}/EU/{p}")
            res["taxes"][key] = taxes(d)
        except Exception as e:
            res["taxes"][key] = {"erreur": str(e)[:120]}
        time.sleep(0.25)
    for o in ORIG:
        key = f"{code}_{o}"
        try:
            d = get(f"tariffs/get/{code}/{o}/FR")
            res["ue"][key] = eu_side(d)
        except Exception as e:
            res["ue"][key] = {"erreur": str(e)[:120]}
        time.sleep(0.25)
    try:
        c, lab = cols(get(f"tariffs/get/{code}/EU/US"))
        res["us"][code] = {"cols": c, "label": lab}
    except Exception as e:
        res["us"][code] = {"erreur": str(e)[:120]}
    (OUT / "afr.json").write_text(json.dumps(res, ensure_ascii=False, indent=1))
    print(code, "ok", flush=True)
(OUT / "cats.json").write_text(json.dumps(CATS, ensure_ascii=False))
print("fini", len(codes), "positions")
