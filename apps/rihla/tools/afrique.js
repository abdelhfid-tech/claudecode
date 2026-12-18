// Trajets Maroc ↔ Afrique (bêta) : calculs, monnaies, villes, franchise, page des règles, demande.
const { launch } = require("./harness");
const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const AWA = { id: "u_awa_5", name: "Awa", level: "interact" };
(async () => {
  const H = await launch({ seed: {} });
  const log = (...a) => console.log(...a);
  let ko = 0;
  const step = async (label, fn) => { try { await fn(); log("ok  ", label); } catch (e) { ko++; log("FAIL", label, "→", e.message.split("\n")[0]); } };
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const p = await H.open(AWA, { hash: "#calculer" });
  await p.waitForTimeout(800);
  const est = q => p.evaluate(q => { const e = estimer(Object.assign({ qte: 1, usage: "tiers", origine: "autre" }, q)); return { cur: e.cur, tot: e.tot, franchise: e.franchise, val: e.val, lignes: e.lignes.map(l => [l.lab, l.r, l.det]), notes: e.notes, src: e.src }; }, q);

  await step("MA → SN caftan : droit, prélèvements et TVA en F CFA", async () => {
    const e = await est({ de: "MA", vers: "SN", cat: "caftan", prix: 1000 });
    log("   ", e.cur, Math.round(e.val), JSON.stringify(e.lignes.map(l => [l[0], l[1].map(Math.round)])));
    ok(e.cur === "XOF", "monnaie " + e.cur);
    const di = e.lignes.find(l => /Droit de douane/.test(l[0]));
    ok(di && Math.abs(di[1][0] - 0.2 * e.val) < 1, "droit de 20 % absent");
    ok(e.lignes.some(l => /TVA/.test(l[0])), "pas de TVA");
    ok(e.lignes.length >= 6, "prélèvements manquants : " + e.lignes.length);
    ok(e.notes.some(t => /préférence/.test(t)), "note « aucune préférence » absente");
    ok(e.src.includes("a2m_afr") && e.src.includes("chg_cfa"), "sources absentes : " + e.src.join(","));
  });
  await step("MA → TN caftan : prélèvement incertain compté seulement dans la fourchette haute", async () => {
    const e = await est({ de: "MA", vers: "TN", cat: "caftan", prix: 1000 });
    log("   ", JSON.stringify(e.lignes.map(l => [l[0], l[1].map(Math.round)])));
    ok(e.cur === "TND", "monnaie " + e.cur);
    ok(e.lignes.some(l => l[1][0] === 0 && l[1][1] > 0), "aucune ligne incertaine 0 → max");
    ok(e.tot[1] > e.tot[0], "fourchette plate");
  });
  await step("SN → MA wax : droit marocain de 10 %", async () => {
    const e = await est({ de: "SN", vers: "MA", cat: "wax", prix: 50000 });
    log("   ", e.cur, Math.round(e.val), JSON.stringify(e.lignes.map(l => [l[0], l[1].map(Math.round)])));
    ok(e.cur === "MAD", "monnaie " + e.cur);
    const di = e.lignes.find(l => /Droit/.test(l[0]));
    ok(di && Math.abs(di[1][0] - 0.1 * e.val) < 1, "droit de 10 % absent");
  });
  await step("CI → MA cajou, CM → MA autre : calcul sans erreur", async () => {
    for (const q of [{ de: "CI", vers: "MA", cat: "cajou", prix: 20000 }, { de: "CM", vers: "MA", cat: "autre_vers", prix: 20000 }, { de: "MA", vers: "GN", cat: "autre_depuis", prix: 500 }, { de: "MA", vers: "MR", cat: "caftan", prix: 500 }, { de: "MA", vers: "ML", cat: "caftan", prix: 500 }, { de: "MA", vers: "CM", cat: "caftan", prix: 500 }]) {
      const e = await est(q);
      ok(e.tot.every(isFinite) && e.tot[1] >= e.tot[0] && e.tot[0] >= 0, JSON.stringify(q) + " → " + e.tot);
    }
  });
  await step("MA → DZ pour soi, sous 150 000 DA : franchise", async () => {
    const e = await est({ de: "MA", vers: "DZ", cat: "caftan", prix: 3000, usage: "perso" });
    log("   ", Math.round(e.val), "DA →", e.franchise.slice(0, 90));
    ok(e.val < 150000 && e.franchise, "pas de franchise");
    const f = await est({ de: "MA", vers: "DZ", cat: "caftan", prix: 20000, usage: "perso" });
    ok(f.val > 150000 && !f.franchise && f.tot[0] > 0, "franchise au-delà du plafond");
  });
  await step("MA → TN pour soi : aucune franchise appliquée", async () => {
    const e = await est({ de: "MA", vers: "TN", cat: "caftan", prix: 500, usage: "perso" });
    ok(!e.franchise && e.tot[0] > 0, "franchise inventée");
  });
  await step("Catégories : produits d’Afrique seulement sur leurs trajets", async () => {
    const r = await p.evaluate(() => { const has = (de, vers, id) => catsFor(de, vers).some(c => c.id === id); return [has("SN", "MA", "wax"), has("FR", "MA", "wax"), has("MA", "SN", "wax"), has("FR", "MA", "coiffure"), catsFor("FR", "MA").some(c => c.z)]; });
    ok(JSON.stringify(r) === "[true,false,false,true,false]", JSON.stringify(r));
  });
  await step("Villes : alias « Babi » → Abidjan, « Dakar » reconnu", async () => {
    const r = await p.evaluate(() => [canonVille("CI", "babi"), canonVille("SN", "dakar"), canonVille("DZ", "alger")]);
    log("   ", r.join(" · "));
    ok(r[0] === "Abidjan" && r[1] === "Dakar", r.join(","));
  });
  await step("Calculateur : MA → SN, résultat en F CFA et encadré bêta", async () => {
    await p.selectOption("#c-de", "MA"); await p.waitForTimeout(200);
    const groups = await p.locator("#c-vers optgroup").evaluateAll(gs => gs.map(g => g.label));
    ok(groups.some(g => /Afrique/.test(g)), "groupe Afrique absent : " + groups);
    await p.selectOption("#c-vers", "SN"); await p.waitForTimeout(200);
    await p.fill("#c-prix", "1500"); await p.waitForTimeout(300);
    const t = await p.locator("#c-res").innerText();
    ok(/F CFA/.test(t) && /Droit de douane/.test(t) && /TVA/.test(t), "résultat : " + t.slice(0, 200));
    const b = await p.locator("main").innerText();
    ok(/bêta/i.test(b), "pas d’encadré bêta");
    ok(!(await p.locator("#c-o-f, [name=c-o]").count()), "le choix d’origine s’affiche");
    const o = await H.overflow(p); ok(!o.bad.length && o.scroll <= o.W, "débordement " + JSON.stringify(o));
  });
  await H.shot(p, "afr-calc-sn", true);
  await step("Calculateur : MA → DZ, encadré bêta et vols", async () => {
    await p.selectOption("#c-vers", "DZ"); await p.waitForTimeout(300);
    const b = await p.locator("main").innerText();
    ok(/vol/i.test(b), "pas d’information sur les vols");
  });
  await step("Débordement à 390 px (calculateur)", async () => { const o = await H.overflow(p); ok(!o.bad.length && o.scroll <= o.W, JSON.stringify(o)); });
  await step("Règles : onglet Afrique et territoires", async () => {
    await p.evaluate(() => { location.hash = "#regles"; }); await p.waitForTimeout(500);
    await p.getByRole("button", { name: "Afrique", exact: true }).click(); await p.waitForTimeout(300);
    const t = await p.locator("main").innerText();
    ok(/En arrivant en Afrique/.test(t), "titre absent");
    ok(/Sénégal/.test(t) && /Cameroun/.test(t), "pays absents");
    const o = await H.overflow(p); ok(!o.bad.length && o.scroll <= o.W, "débordement " + JSON.stringify(o));
  });
  await H.shot(p, "afr-regles", true);
  await step("Demandes : filtre Afrique", async () => {
    await p.evaluate(() => { location.hash = "#demandes"; }); await p.waitForTimeout(500);
    const g = await p.locator("main select optgroup").evaluateAll(gs => gs.map(x => x.label));
    ok(g.some(x => /Afrique/.test(x)), "groupe absent : " + g);
  });
  await step("Demande Maroc → Dakar : formulaire et publication", async () => {
    await p.getByRole("button", { name: /Faire une demande|Demande/ }).first().click();
    await p.waitForSelector("#fd-titre");
    await p.locator("#sheet").getByRole("button", { name: "Depuis le Maroc" }).click(); await p.waitForTimeout(200);
    await p.selectOption("#f-loin", "SN"); await p.waitForTimeout(200);
    await p.fill("#fd-titre", "Caftan brodé, taille 40, vert");
    await p.selectOption("#fd-cat", "caftan");
    if (await p.locator("#fd-vde").count()) await p.fill("#fd-vde", "Fès");
    await p.fill("#fd-vvers", "Dakar");
    await p.fill("#fd-prix", "1200");
    await p.fill("#fd-avant", D(15));
    await p.waitForTimeout(300);
    const s = await p.locator("#fd-sum").innerText();
    ok(/Total/.test(s), "pas de total : " + s.slice(0, 200));
    await H.shot(p, "afr-form-demande", true);
    await p.getByRole("button", { name: "Publier la demande" }).click(); await p.waitForTimeout(600);
    const err = await p.locator("#fd-err").count() ? await p.locator("#fd-err").innerText() : "";
    const st = H.store.get("demandes/" + AWA.id);
    log("   ", JSON.stringify(st && st.items && st.items[0])?.slice(0, 220), err);
    ok(st && st.items.some(x => x.vers === "SN" && x.villeVers === "Dakar" && x.cat === "caftan"), "demande non enregistrée " + err);
  });
  await step("Demande Dakar visible dans la liste", async () => {
    await p.evaluate(() => { location.hash = "#demandes"; }); await p.waitForTimeout(600);
    const t = await p.locator("main").innerText();
    ok(/Dakar/.test(t), "absente de la liste");
  });
  const errs = H.errors.filter(e => !/favicon/.test(e));
  log("\nERREURS (" + (errs.length + ko) + ")"); errs.forEach(e => log(e));
  await H.close();
})();
