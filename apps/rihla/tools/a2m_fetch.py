"""Relève les droits de douane (Access2Markets, Commission européenne) pour une liste de positions.
Maroc : api/tariffs/get/{SH}/EU/MA (colonnes MFN et EU) ; Union : api/tariffs/get/{SH}/MA/FR."""
import json, sys, time, urllib.request, pathlib
BASE = "https://trade.ec.europa.eu/access-to-markets/api/tariffs/get/{}/{}"
out_dir = pathlib.Path(sys.argv[1]); out_dir.mkdir(parents=True, exist_ok=True)
MA = sys.argv[2].split(",") if sys.argv[2] else []
EU = sys.argv[3].split(",") if len(sys.argv) > 3 and sys.argv[3] else []

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "tariff-lookup/1.0"})
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.load(r)

def ma_rates(d):
    seen = {"MFN": set(), "EU": set()}; labels = []
    def walk(n):
        t = n.get("tariffs") or {}
        for k in ("MFN", "EU"):
            for x in t.get(k, []):
                if x.get("formula"): seen[k].add(x["formula"])
        if n.get("label"): labels.append(str(n.get("label")))
        for c in n.get("children") or []: walk(c)
    r = d.get("root") if isinstance(d, dict) else None
    if r: walk(r)
    return {"mfn": sorted(seen["MFN"]), "eu": sorted(seen["EU"]), "label": labels[0][:80] if labels else ""}

def eu_rates(d):
    third, pref, labels = set(), set(), []
    for item in d if isinstance(d, list) else []:
        if item.get("description"): labels.append(str(item["description"]))
        for m in item.get("measures", []):
            t, o = m.get("type") or "", str(m.get("origin") or "")
            if t == "Third country duty" and o == "ERGA OMNES": third.add(m.get("tariffFormula"))
            if t.startswith("Tariff preference") and "Morocco" in o: pref.add(m.get("tariffFormula"))
    return {"tiers": sorted(x for x in third if x), "maroc": sorted(x for x in pref if x), "label": labels[0][:80] if labels else ""}

res = {"releve": time.strftime("%d/%m/%Y"), "maroc": {}, "ue": {}}
for code in MA:
    try:
        d = get(BASE.format(code, "EU/MA")); res["maroc"][code] = ma_rates(d)
    except Exception as e:
        res["maroc"][code] = {"erreur": str(e)[:120]}
    time.sleep(0.6)
for code in EU:
    try:
        d = get(BASE.format(code, "MA/FR")); res["ue"][code] = eu_rates(d)
    except Exception as e:
        res["ue"][code] = {"erreur": str(e)[:120]}
    time.sleep(0.6)
(out_dir / "taux.json").write_text(json.dumps(res, ensure_ascii=False, indent=1))
for side in ("maroc", "ue"):
    print("==", side)
    for k, v in res[side].items(): print(k, json.dumps(v, ensure_ascii=False))
