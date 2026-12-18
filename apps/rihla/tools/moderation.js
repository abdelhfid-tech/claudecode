// Modération : annonce copiée, liste démesurée, personne bloquée, pause des nouvelles annonces.
const { launch } = require("./harness");
const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const SAM = { id: "u_sam_2", name: "Samira", level: "interact" }, MAL = { id: "u_mal_9", name: "Malo", level: "interact" }, ADM = { id: "u_owner_1", name: "Nadia", level: "owner" };
const now = Date.now();
const base = { cat: "parfum", de: "FR", vers: "MA", partout: true, villeDe: "", villeVers: "Fès", prix: 80, qte: 1, kg: .5, avant: D(9), rec: 15, origine: "autre", statut: "ouverte", cree: now };
const seed = {
  "demandes/u_sam_2": { items: [{ ...base, id: "d_vraie", titre: "Parfum de Samira" }], maj: now },
  "demandes/u_mal_9": { items: [{ ...base, id: "d_vraie", titre: "Copie piégée", rec: 500 }, ...Array.from({ length: 200 }, (_, i) => ({ ...base, id: "d_spam" + i, titre: "Spam " + i }))], maj: now },
};
(async () => {
  const H = await launch({ seed });
  const log = (...a) => console.log(...a);
  let ko = 0;
  const step = async (label, fn) => { try { await fn(); log("ok  ", label); } catch (e) { ko++; log("FAIL", label, "→", e.message.split("\n")[0]); } };
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const sam = await H.open(SAM, { hash: "#demandes" }), mal = await H.open(MAL, { hash: "#demandes" }), adm = await H.open(ADM, { hash: "#moi" });
  await sam.waitForTimeout(900);
  const nb = p => p.evaluate(() => [...document.querySelectorAll("#dl article")].map(a => a.innerText).join("\n"));
  await step("Liste démesurée : 60 annonces lues au plus par personne", async () => {
    const t = await nb(sam), n = (t.match(/Spam /g) || []).length;
    log("    annonces de spam affichées :", n);
    ok(n <= 60, n + " annonces");
  });
  await step("Annonce copiée : ni l’original ni la copie ne s’imposent, l’administration le voit", async () => {
    const t = await nb(sam);
    ok(!/Copie piégée/.test(t), "la copie s’affiche");
    await adm.waitForTimeout(300);
    const a = await adm.locator("#main").innerText();
    ok(/Annonces copiées/.test(a) && /d_vraie/.test(a), "conflit absent de l’administration");
  });
  await step("L’administration bloque l’auteur de la copie", async () => {
    const li = adm.locator("#main li > span").filter({ has: adm.locator(".who", { hasText: "Malo" }) }).first();
    await li.getByRole("button", { name: "Bloquer cette personne" }).click();
    await li.getByRole("button", { name: "Confirmer le blocage" }).click(); await adm.waitForTimeout(500);
    const c = H.store.get("config/app");
    ok(c && c.bannis && c.bannis.includes("u_mal_9"), "config : " + JSON.stringify(c));
    ok(c.commission > 0 && c.paiement, "tarifs effacés : " + JSON.stringify(c));
    await H.notifyAll(); await sam.waitForTimeout(500);
    const t = await nb(sam);
    ok(/Parfum de Samira/.test(t) && !/Spam /.test(t), "après blocage : " + t.slice(0, 200));
  });
  await step("La personne bloquée ne peut plus publier", async () => {
    await mal.getByRole("button", { name: /Faire une demande|Demande/ }).first().click();
    await mal.waitForSelector("#fd-titre");
    ok(/ne peut plus publier/.test(await mal.locator("#sheet").innerText()), "pas d’avertissement");
    ok(await mal.getByRole("button", { name: "Publier la demande" }).isDisabled(), "bouton actif");
    await mal.keyboard.press("Escape");
  });
  await step("Pause : Samira ne peut pas publier, l’administration si", async () => {
    await adm.locator("#main").getByRole("button", { name: "Suspendre les nouvelles annonces" }).click(); await adm.waitForTimeout(500);
    ok(H.store.get("config/app").pause === true, "pause non enregistrée");
    await H.notifyAll(); await sam.waitForTimeout(500);
    await sam.getByRole("button", { name: /Faire une demande|Demande/ }).first().click();
    await sam.waitForSelector("#fd-titre");
    ok(/suspendues/.test(await sam.locator("#sheet").innerText()), "pas d’avertissement de pause");
    await sam.keyboard.press("Escape");
    await adm.locator("#main").getByRole("button", { name: "Rouvrir les annonces" }).click(); await adm.waitForTimeout(500);
    ok(H.store.get("config/app").pause === false && H.store.get("config/app").bannis.includes("u_mal_9"), "réouverture : " + JSON.stringify(H.store.get("config/app")));
  });
  await step("Enregistrer les tarifs garde la liste des personnes bloquées", async () => {
    await adm.locator("#main").getByRole("button", { name: /Enregistrer/ }).first().click(); await adm.waitForTimeout(500);
    ok((H.store.get("config/app").bannis || []).includes("u_mal_9"), "liste perdue");
  });
  const errs = H.errors.filter(e => !/favicon/.test(e));
  log("\nERREURS (" + (errs.length + ko) + ")"); errs.forEach(e => log(e));
  await H.close();
})();
