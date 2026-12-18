// Mode « paiement direct », signalement d'un problème, effacement des données.
const { launch } = require("./harness");
const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const SAM = { id: "u_sam_2", name: "Samira", level: "interact" }, KAR = { id: "u_karim_3", name: "Karim", level: "interact" }, LINA = { id: "u_lina_4", name: "Lina", level: "interact" }, ADM = { id: "u_owner_1", name: "Nadia", level: "owner" };
const now = Date.now();
const seed = {
  "config/app": { paiement: "direct", maj: now },
  "demandes/u_sam_2": { items: [{ id: "d_t2", titre: "Robot pâtissier", cat: "electromenager", de: "FR", vers: "MA", partout: true, villeDe: "", villeVers: "Casablanca", prix: 300, qte: 1, kg: 6, avant: D(10), rec: 40, origine: "autre", statut: "ouverte", choix: { offre: "o_t2", uid: "u_karim_3" }, cree: now }], maj: now },
  "voyages/u_karim_3": { items: [{ id: "v_t2", de: "FR", vers: "MA", date: D(3), villeDe: "Lyon", villeVers: "Casablanca", remise: [], kg: 15, bagage: 0, statut: "actif", cree: now }], maj: now },
  "offres/u_karim_3": { items: [{ id: "o_t2", demande: "d_t2", duid: "u_sam_2", voyage: "v_t2", message: "", statut: "proposee", cree: now }], maj: now },
  "demandes/u_lina_4": { items: [{ id: "d_t3", titre: "Parfum", cat: "parfum", de: "FR", vers: "MA", partout: true, villeDe: "", villeVers: "Rabat", prix: 80, qte: 1, kg: .5, avant: D(9), rec: 15, origine: "autre", statut: "ouverte", cree: now }], maj: now },
  "contacts/u_lina_4": { tel: "+212 555", ville: "Rabat", maj: now },
};
(async () => {
  const H = await launch({ seed });
  const log = (...a) => console.log(...a);
  const step = async (label, fn) => { try { await fn(); log("ok  ", label); } catch (e) { log("FAIL", label, "→", e.message.split("\n").slice(0, 12).join(" / ")); } };
  const txt = async p => (await p.locator("#sh-b").innerText()).replace(/\s+/g, " ");
  const sam = await H.open(SAM, { hash: "#moi" }), kar = await H.open(KAR, { hash: "#moi" }), adm = await H.open(ADM, { hash: "#moi" });
  await sam.waitForTimeout(600);
  await step("Demandeuse : seuls les frais vont à Rihla", async () => {
    await sam.evaluate(() => openDemande("d_t2")); await sam.waitForTimeout(500);
    const t = await txt(sam);
    if (!/les frais de Rihla/.test(t) || !/À payer au voyageur à la remise/.test(t)) throw new Error(t.slice(0, 300));
    if (/commission de Rihla \(/.test(t)) throw new Error("commission affichée en mode direct");
  });
  await H.shot(sam, "direct-demandeuse");
  log("boutons admin", JSON.stringify(await adm.evaluate(() => [...document.querySelectorAll("#admin button")].map(b => b.textContent.trim()).slice(0, 12))));
  console.log(JSON.stringify(await adm.evaluate(() => { const b = [...document.querySelectorAll("#admin button")].find(b => /Frais reçus/.test(b.textContent)); b.scrollIntoView({ block: "end" }); const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { r: [r.y, r.height, innerHeight], top: top && (top.tagName + "." + top.className + " | " + (top.textContent || "").replace(/\s+/g, " ").slice(0, 120)), anc: top && top.closest("section") && top.closest("section").id }; })));
  await H.shot(adm, "dbg-admin-modes");
  await step("Administratrice : « Frais reçus »", async () => {
    await adm.getByRole("button", { name: "Frais reçus" }).click({ timeout: 8000 }); await adm.waitForTimeout(500);
    const su = H.store.get("suivi/d_t2"); log("suivi", JSON.stringify(su));
    if (!su.paye || su.tarif.paiement !== "direct") throw new Error("suivi incorrect");
  });
  await step("Voyageur : frais réglés, il peut acheter", async () => {
    await kar.evaluate(() => openDemande("d_t2")); await kar.waitForTimeout(500);
    const t = await txt(kar);
    if (!/Frais réglés par le demandeur/.test(t)) throw new Error(t.slice(0, 300));
  });
  await step("Demandeuse signale un problème", async () => {
    await sam.evaluate(() => drawSheet()); await sam.waitForTimeout(200);
    const b = await sam.getByRole("button", { name: "Signaler un problème" }).elementHandle(); await b.click(); await b.click(); await sam.waitForTimeout(500);
    if (!H.store.get("demandes/u_sam_2").items[0].probleme) throw new Error("pas enregistré");
  });
  await step("L’administratrice voit le problème en tête", async () => {
    await adm.waitForTimeout(400);
    const t = (await adm.locator("#admin").innerText()).replace(/\s+/g, " ");
    if (!/Problème signalé/.test(t)) throw new Error(t.slice(0, 200));
  });
  await H.shot(adm, "admin-probleme", true);
  await step("Effacement refusé pendant un échange", async () => {
    await sam.keyboard.press("Escape");
    const b = await sam.getByRole("button", { name: "Effacer toutes mes données" }).elementHandle(); await b.click(); await b.click(); await sam.waitForTimeout(400);
    if (!H.store.get("demandes/u_sam_2")) throw new Error("données effacées malgré l’échange");
  });
  await step("Lina efface ses données", async () => {
    const lina = await H.open(LINA, { hash: "#moi" }); await lina.waitForTimeout(500);
    const b = await lina.getByRole("button", { name: "Effacer toutes mes données" }).elementHandle(); await b.click(); await b.click(); await lina.waitForTimeout(800);
    const reste = [...H.store.keys()].filter(k => k.endsWith("/u_lina_4"));
    if (reste.length) throw new Error("reste : " + reste.join(", "));
  });
  await step("Page « Vos données »", async () => {
    await sam.evaluate(() => openInfos()); await sam.waitForTimeout(300);
    const t = await txt(sam);
    if (!/chiffrés de bout en bout/.test(t) || !/09-08/.test(t)) throw new Error(t.slice(0, 200));
  });
  await H.shot(sam, "infos");
  console.log("\nERREURS (" + H.errors.length + ")\n" + H.errors.join("\n"));
  await H.close();
})();
