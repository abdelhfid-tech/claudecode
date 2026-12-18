"""TVA à l'import par pays de l'Union (Access2Markets, api/taxes/get/{CN}/MA/{pays})."""
import json, sys, time, urllib.request, pathlib
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
codes = sys.argv[2].split(","); pays = sys.argv[3].split(",")
res = {}
for c in codes:
    for p in pays:
        url = f"https://trade.ec.europa.eu/access-to-markets/api/taxes/get/{c}/MA/{p}"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "tariff-lookup/1.0"})
            with urllib.request.urlopen(req, timeout=40) as r: d = json.load(r)
            (out / f"{p}_{c}.json").write_text(json.dumps(d, ensure_ascii=False))
            rates = [x.get("taxRate") for x in d if isinstance(x, dict) and x.get("taxType") == "VAT"] if isinstance(d, list) else []
            res.setdefault(c, {})[p] = rates
        except Exception as e:
            res.setdefault(c, {})[p] = "ERR " + str(e)[:60]
        time.sleep(0.4)
    print(c, json.dumps(res[c], ensure_ascii=False))
(out / "tva.json").write_text(json.dumps(res, ensure_ascii=False, indent=1))
