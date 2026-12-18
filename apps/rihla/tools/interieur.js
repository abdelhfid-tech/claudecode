// Trajets à l'intérieur du Maroc (bêta) : pas de douane, villes différentes, filtre, demande, voyage et proposition.
const { launch } = require("./harness");
const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const SAM = { id: "u_sam_2", name: "Samira", level: "interact" }, KAR = { id: "u_karim_3", name: "Karim", level: "interact" };
(async () => {
  const H = await launch({ seed: {} });
  const log = (...a) => console.log(...a);
  let ko = 0;
  const step = async (label, fn) => { try { await fn(); log("ok  ", label); } catch (e) { ko++; log("FAIL", label, "→", e.message.split("\n")[0]); } };
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const sam = await H.open(SAM, { hash: "#demandes" });
  await sam.waitForTimeout(800);

  await step("Calcul : ni droit ni TVA, encadré bêta", async () => {
    const e = await sam.evaluate(() => { const e = estimer({ de: "MA", vers: "MA", cat: "telephone", prix: 5000, qte: 1, usage: "tiers" }); return { tot: e.tot, n: e.lignes.length, notes: e.notes }; });
    ok(e.tot[0] === 0 && e.tot[1] === 0 && e.n === 0, JSON.stringify(e));
    ok(e.notes.some(t => /intérieur du Maroc/.test(t)), "note absente");
  });
  await step("Données : même ville refusée, villes différentes acceptées", async () => {
    const r = await sam.evaluate(() => {
      const b = { id: "d_x1", de: "MA", vers: "MA", titre: "t", prix: 100, statut: "ouverte" };
      const v = { id: "v_x1", de: "MA", vers: "MA", date: "2027-01-10", kg: 5 };
      return [!!cDem({ ...b, villeDe: "Fès", villeVers: "Fès" }), !!cDem({ ...b, partout: true, villeVers: "fes" }), !!cDem({ ...b, villeDe: "casa", villeVers: "Fès" }), !!cDem({ ...b, villeDe: "Rabat", villeVers: "" }),
        !!cVoy({ ...v, villeDe: "Fès", villeVers: "Fès" }), !!cVoy({ ...v, villeDe: "", villeVers: "Fès" }), !!cVoy({ ...v, villeDe: "Casablanca", villeVers: "Fès" }), !!cDem({ ...b, de: "FR", vers: "ES", villeVers: "Fès" })];
    });
    ok(JSON.stringify(r) === "[false,true,true,false,false,false,true,false]", JSON.stringify(r));
  });
  await step("Catégories : produits d’ici et d’ailleurs, sans produits d’Afrique", async () => {
    const r = await sam.evaluate(() => { const c = catsFor("MA", "MA").map(x => x.id); return [c.includes("telephone"), c.includes("caftan"), c.includes("autre_depuis"), c.includes("autre_vers"), c.includes("wax")]; });
    ok(JSON.stringify(r) === "[true,true,true,false,false]", JSON.stringify(r));
  });
  await step("Samira publie une demande Casablanca → Fès", async () => {
    await sam.getByRole("button", { name: /Faire une demande|Demande/ }).first().click();
    await sam.waitForSelector("#fd-titre");
    await sam.locator("#sheet").getByRole("button", { name: "Au Maroc" }).click(); await sam.waitForTimeout(200);
    ok(!(await sam.locator("#f-loin").count()), "le choix du pays reste affiché");
    await sam.fill("#fd-titre", "Coque de téléphone introuvable à Fès");
    await sam.selectOption("#fd-cat", "telephone");
    await sam.getByText("Dans une ville précise").click(); await sam.waitForTimeout(150);
    await sam.fill("#fd-vde", "Casablanca");
    await sam.fill("#fd-vvers", "Fès");
    await sam.fill("#fd-prix", "250");
    await sam.fill("#fd-avant", D(10));
    await sam.waitForTimeout(300);
    const s = await sam.locator("#fd-sum").innerText();
    ok(/aucune : trajet à l’intérieur du Maroc/.test(s), "ligne des taxes : " + s.slice(0, 300));
    ok(/30\s?DH/.test(await sam.locator("#fd-rec-h").innerText()), "récompense conseillée : " + await sam.locator("#fd-rec-h").innerText());
    ok(!(await sam.locator("#fd-orig").count()), "case d’origine affichée");
    const o = await H.overflow(sam); ok(!o.bad.length && o.scroll <= o.W, "débordement " + JSON.stringify(o));
    await H.shot(sam, "int-form-demande", true);
    await sam.getByRole("button", { name: "Publier la demande" }).click(); await sam.waitForTimeout(600);
    const st = H.store.get("demandes/" + SAM.id);
    ok(st && st.items.some(x => x.de === "MA" && x.vers === "MA" && x.villeDe === "Casablanca" && x.villeVers === "Fès"), "non enregistrée : " + JSON.stringify(st)?.slice(0, 200));
  });
  await step("Même ville d’achat et de remise : refus clair", async () => {
    await sam.getByRole("button", { name: /Faire une demande|Demande/ }).first().click();
    await sam.waitForSelector("#fd-titre");
    await sam.locator("#sheet").getByRole("button", { name: "Au Maroc" }).click(); await sam.waitForTimeout(200);
    await sam.fill("#fd-titre", "Test même ville");
    await sam.selectOption("#fd-cat", "telephone");
    await sam.getByText("Dans une ville précise").click(); await sam.waitForTimeout(150);
    await sam.fill("#fd-vde", "Fès"); await sam.fill("#fd-vvers", "fes"); await sam.fill("#fd-prix", "100"); await sam.fill("#fd-avant", D(10));
    await sam.getByRole("button", { name: "Publier la demande" }).click(); await sam.waitForTimeout(300);
    ok(/doivent être différentes/.test(await sam.locator("#fd-err").innerText()), "pas d’erreur");
    await sam.keyboard.press("Escape"); await sam.waitForTimeout(200);
  });
  await step("Filtre « Au Maroc » : la demande y est, pas dans « Vers le Maroc »", async () => {
    await sam.evaluate(() => { location.hash = "#demandes"; }); await sam.waitForTimeout(400);
    await sam.locator("[data-sens=int]").click(); await sam.waitForTimeout(300);
    ok(/Coque de téléphone/.test(await sam.locator("#dl").innerText()), "absente du filtre Au Maroc");
    await sam.locator("[data-sens=vers]").click(); await sam.waitForTimeout(300);
    ok(!/Coque de téléphone/.test(await sam.locator("#dl").innerText()), "présente dans Vers le Maroc");
    await sam.locator("[data-sens=tout]").click(); await sam.waitForTimeout(200);
  });
  const kar = await H.open(KAR);
  await kar.waitForTimeout(600);
  await step("Karim annonce Casablanca → Fès et propose", async () => {
    await kar.getByRole("button", { name: "Je voyage" }).first().click();
    await kar.getByRole("button", { name: "Annoncer un voyage" }).first().click();
    await kar.waitForSelector("#ft-date");
    await kar.locator("#sheet").getByRole("button", { name: "Au Maroc" }).click(); await kar.waitForTimeout(200);
    await kar.fill("#ft-vde", "Casablanca"); await kar.fill("#ft-vvers", "Fès"); await kar.fill("#ft-date", D(4)); await kar.fill("#ft-kg", "3");
    await kar.getByRole("button", { name: "Annoncer le voyage" }).click(); await kar.waitForTimeout(700);
    const st = H.store.get("voyages/" + KAR.id);
    ok(st && st.items.some(x => x.de === "MA" && x.vers === "MA"), "voyage non enregistré");
    await H.shot(kar, "int-voyage", true);
    await kar.getByRole("button", { name: /Proposer pour/ }).first().click(); await kar.waitForTimeout(600);
    const of = H.store.get("offres/" + KAR.id);
    ok(of && of.items.length === 1, "pas de proposition");
  });
  await step("Avant de partir : pas de couloir de douane", async () => {
    const t = await kar.locator("main").innerText();
    ok(!/couloir rouge/i.test(t), "consigne de douane affichée");
  });
  const errs = H.errors.filter(e => !/favicon/.test(e));
  log("\nERREURS (" + (errs.length + ko) + ")"); errs.forEach(e => log(e));
  await H.close();
})();
