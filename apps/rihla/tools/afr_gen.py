"""Génère src/02c-afrique-donnees.txt pour Rihla (Afrique en bêta).

Entrées :
- le relevé Access2Markets (a2m_afr.py) : droits MFN et taxes à l'import, par position SH et par pays ;
- la recherche par pays (villes et autres noms courants).
Usage : python3 -I afr_gen.py <afr.json> <result.json> <sortie.txt>
"""
import json, re, sys, unicodedata

A2M, RECH, OUT = sys.argv[1:4]
d = json.load(open(A2M))
r = json.load(open(RECH))
PAYS = ["DZ", "TN", "MR", "SN", "CI", "ML", "GN", "CM"]
# Catégories « depuis le Maroc » de Rihla et leurs positions SH (mêmes que a2m_afr.py).
CATS = {
    "babouches": ["640359"], "caftan": ["620442", "620443"], "maroquinerie": ["420221"], "bijouxargent": ["711311"],
    "paniers": ["460219"], "ceramique": ["691390"], "tajine": ["6912"], "tapis": ["5702"], "lanterne": ["940550"],
    "laiton": ["830629"], "pouf": ["4205"], "argan": ["330499", "3401"], "epices": ["0910", "0909"], "dattes": ["080410"],
    "amlou": ["200819"], "the": ["090210"], "huile": ["151590", "1509"], "patisseries": ["190590"],
}
LAB = {
    "STL": "Redevance statistique", "STT": "Redevance statistique", "TLS": "Prélèvement de la CEDEAO",
    "OHC": "Contribution OHADA", "EXC": "Droit d’accise", "TTX": "Taxe sur les textiles", "TOC": "Taxe sur les cosmétiques",
    "TCT": "Taxe sur le café et le thé", "ASL": "Prélèvement de l’Alliance des États du Sahel", "SCT": "Taxe spéciale",
    "FIL": "Prélèvement forfaitaire à l’import", "CCI": "Taxe communautaire d’intégration (CEMAC)", "ITF": "Redevance informatique",
    "PSC": "Taxe pour la culture et le sport", "CSF": "Redevance de prestations douanières", "FDI": "FODEC",
    "AIL": "Prélèvement additionnel à l’import", "TTF": "Taxe sur les conserves", "TPE": "Taxe de protection de l’environnement",
    "ACP": "Avance d’impôt sur le revenu", "LST": "Avance d’impôt (régime du forfait)", "TBP": "Taxe sur les produits de beauté",
    "LAU": "Prélèvement de l’Union africaine",
}
LAB_P = {("DZ", "SOL"): "Contribution de solidarité", ("SN", "SOL"): "Prélèvement de solidarité (UEMOA)",
         ("CI", "SOL"): "Prélèvement de solidarité (UEMOA)", ("ML", "SOL"): "Prélèvement de solidarité (UEMOA)",
         ("CM", "CAI"): "Contribution d’intégration africaine", ("GN", "CAI"): "Centimes additionnels",
         ("GN", "CCF"): "Redevance de dédouanement", ("DZ", "COT"): "Taxe de consommation", ("TN", "COT"): "Droit de consommation"}
# Prélèvements écartés : redevance portuaire (transport par mer seulement).
EXCLU = {("SN", "PTF")}
# Prélèvements dont l'application à un particulier est incertaine : comptés seulement dans le haut de la fourchette.
INCERTAIN = {("TN", "ACP"), ("MR", "LST"), ("GN", "FIL")}
# Frais fixes, en montant et non en pourcentage : signalés, pas chiffrés.
FIXES = {("DZ", "SEF"): "redevance de service (2 500 DA par déclaration de 5 articles au plus)",
         ("MR", "CCF"): "redevance de dédouanement (100 UM par article, 300 UM au minimum)",
         ("MR", "WET"): "taxe au poids (200 UM la tonne)"}
MINI = {("TN", "CSF"): 20}  # au moins 20 DT par article déclaré

def mfn(code, p):
    cols = (d["dest"].get(f"{code}_{p}") or {}).get("cols") or {}
    xs = [float(x.rstrip("%")) / 100 for x in cols.get("MFN", []) if re.fullmatch(r"\d+(\.\d+)?%", x)]
    return xs

def lignes(code, p):
    """Prélèvements d'une position : {type: (libellé, taux, base, incertain, minimum)} et TVA."""
    out, tva, fixes = {}, None, []
    for t in d["taxes"].get(f"{code}_{p}") or []:
        ty, tx, taux = t["type"], t["texte"], t["taux"]
        if (p, ty) in EXCLU: continue
        if (p, ty) in FIXES: fixes.append(FIXES[(p, ty)]); continue
        if ty == "VAT":
            tva = (sum(taux) if p == "CM" else taux[0]) / 100 if taux else 0.0
            continue
        if not taux: continue
        base = "vd" if "duty paid" in tx else "v"
        out[ty] = (LAB_P.get((p, ty)) or LAB[ty], taux[0] / 100, base, (p, ty) in INCERTAIN, MINI.get((p, ty)))
    return out, tva, fixes

def rond(x): return round(x, 6)

def entree(codes, p):
    dis = [x for c in codes for x in mfn(c, p)]
    if not dis: return None
    per = [lignes(c, p) for c in codes]
    types = []
    for o, _, _ in per:
        for k in o:
            if k not in types: types.append(k)
    l = []
    for k in types:
        vals = [o[k][1] if k in o else 0.0 for o, _, _ in per]
        ex = next(o[k] for o, _, _ in per if k in o)
        l.append([ex[0], rond(min(vals)), rond(max(vals)), ex[2], 1 if ex[3] else 0] + ([ex[4]] if ex[4] else []))
    tvas = [t for _, t, _ in per if t is not None]
    fixes = sorted({f for _, _, fs in per for f in fs})
    return {"di": [rond(min(dis)), rond(max(dis))], "tva": [rond(min(tvas)), rond(max(tvas))] if tvas else [0, 0], "l": l, "f": fixes}

tx = {}
for p in PAYS:
    tx[p] = {}
    for cat, codes in CATS.items():
        e = entree(codes, p)
        if e: tx[p][cat] = e
    # « Autre objet » : fourchette des droits relevés et prélèvements communs à toutes les positions.
    es = list(tx[p].values())
    commun = [x for x in es[0]["l"] if all(any(y[0] == x[0] for y in e["l"]) for e in es)]
    commun = [[x[0], min(next(y for y in e["l"] if y[0] == x[0])[1] for e in es), max(next(y for y in e["l"] if y[0] == x[0])[2] for e in es)] + x[3:] for x in commun]
    tx[p]["autre_depuis"] = {"di": [min(e["di"][0] for e in es), max(e["di"][1] for e in es)],
                             "tva": [min(e["tva"][0] for e in es), max(e["tva"][1] for e in es)], "l": commun,
                             "f": sorted({f for e in es for f in e["f"]})}

def nv(s):
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").lower().replace("œ", "oe")
    return re.sub(r"[^a-z0-9]+", " ", s).strip()

villes, alias = {}, {}
for x in r["recherches"]:
    p = x.get("code")
    if p not in PAYS: continue
    vs = [v["nom"] for v in x.get("villes") or []]
    villes[p] = vs
    al = {}
    for v in x.get("villes") or []:
        for a in v.get("alias") or []:
            k = nv(a)
            if k and k != nv(v["nom"]) and len(k) > 1 and k not in al and not any(nv(w) == k for w in vs): al[k] = v["nom"]
    alias[p] = al

js = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
with open(OUT, "w") as f:
    f.write("/* ---------- Afrique (bêta) : données ---------- */\n")
    f.write("/* Généré par tools/afr_gen.py à partir du relevé Access2Markets du " + d["releve"] + " et de la recherche par pays.\n")
    f.write("   AFR_TX[pays][catégorie] : di = droit de douane hors préférence [min, max] ; tva [min, max] ;\n")
    f.write("   l = autres prélèvements [libellé, min, max, base (v : valeur ; vd : valeur et droit), incertain, minimum en monnaie locale] ;\n")
    f.write("   f = frais fixes non chiffrés. */\n")
    f.write("const AFR_VILLES = " + js(villes) + ";\n")
    f.write("const AFR_ALIAS = " + js(alias) + ";\n")
    f.write("const AFR_TX = " + js(tx) + ";\n")
print("ok", {p: len(tx[p]) for p in tx}, {p: len(villes.get(p, [])) for p in PAYS}, {p: len(alias.get(p, {})) for p in PAYS})
