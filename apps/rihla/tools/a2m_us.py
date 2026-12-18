"""Droits américains (colonne MFN) relevés sur Access2Markets : api/tariffs/get/{SH}/EU/US."""
import json, sys, time, urllib.request, pathlib, re
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
res = {}
for code in sys.argv[2].split(","):
    url = f"https://trade.ec.europa.eu/access-to-markets/api/tariffs/get/{code}/EU/US"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "tariff-lookup/1.0"})
        with urllib.request.urlopen(req, timeout=40) as r: d = json.load(r)
        (out / f"us_{code}.json").write_text(json.dumps(d, ensure_ascii=False))
        seen, labels = set(), []
        def walk(n):
            t = n.get("tariffs") or {}
            for x in t.get("MFN", []):
                if x.get("formula"): seen.add(x["formula"])
            if n.get("label"): labels.append(n["label"])
            for c in n.get("children") or []: walk(c)
        if isinstance(d, dict) and d.get("root"): walk(d["root"])
        res[code] = {"mfn": sorted(seen), "label": (labels[0] if labels else "")[:70]}
    except Exception as e:
        res[code] = {"err": str(e)[:80]}
    print(code, json.dumps(res[code], ensure_ascii=False))
    time.sleep(0.5)
(out / "us.json").write_text(json.dumps(res, ensure_ascii=False, indent=1))
