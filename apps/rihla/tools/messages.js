// Messages avant le choix : chaque voyageur qui a proposé peut poser ses questions à la personne qui demande, chiffrées,
// sans numéro ; les autres voyageurs ne lisent pas ces fils ; après le choix, seul le fil du voyageur choisi continue.
const { launch } = require("./harness");
const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const SAM = { id: "u_sam_2", name: "Samira", level: "interact" }, KAR = { id: "u_karim_3", name: "Karim", level: "interact" }, ALI = { id: "u_ali_5", name: "Ali", level: "interact" }, LINA = { id: "u_lina_4", name: "Lina", level: "interact" };
const now = Date.now();
const voyage = id => ({ id, de: "FR", vers: "MA", date: D(4), villeDe: "Paris", villeVers: "Fès", remise: [], kg: 10, bagage: 0, statut: "actif", cree: now });
const seed = {
  "demandes/u_sam_2": { items: [{ id: "d_q", cat: "parfum", de: "FR", vers: "MA", partout: true, villeDe: "", villeVers: "Fès", titre: "Parfum en édition limitée", prix: 120, qte: 1, kg: .5, avant: D(10), rec: 25, origine: "autre", statut: "ouverte", cree: now }], maj: now },
  "voyages/u_karim_3": { items: [voyage("v_k")], maj: now }, "voyages/u_ali_5": { items: [voyage("v_a")], maj: now },
  "offres/u_karim_3": { items: [{ id: "o_k", demande: "d_q", duid: "u_sam_2", voyage: "v_k", message: "", statut: "proposee", cree: now }], maj: now },
  "offres/u_ali_5": { items: [{ id: "o_a", demande: "d_q", duid: "u_sam_2", voyage: "v_a", message: "", statut: "proposee", cree: now }], maj: now },
};
(async () => {
  const H = await launch({ seed });
  const log = (...a) => console.log(...a);
  let ko = 0;
  const step = async (label, fn) => { try { await fn(); log("ok  ", label); } catch (e) { ko++; log("FAIL", label, "→", e.message.split("\n")[0]); } };
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const msgs = uid => (H.store.get("msg/" + uid) || {}).items || [];
  const sheet = p => p.locator("#sheet").innerText();
  const ouvre = async p => { await p.evaluate(() => openDemande("d_q")); await p.waitForSelector("#sheet[open]"); await p.waitForTimeout(400); };
  const sync = async (...ps) => { await H.notifyAll(); for (const p of ps) await p.waitForTimeout(400); };
  const sam = await H.open(SAM, { hash: "#moi" }), kar = await H.open(KAR, { hash: "#moi" }), ali = await H.open(ALI, { hash: "#moi" }), lina = await H.open(LINA, { hash: "#demandes" });
  await sam.waitForTimeout(1200); await sync(sam, kar, ali);

  await step("Les trois personnes concernées publient leur clé, pas les autres", async () => {
    ok(H.store.has("cles/u_sam_2") && H.store.has("cles/u_karim_3") && H.store.has("cles/u_ali_5"), "clés : " + [...H.store.keys()].filter(k => k.startsWith("cles/")));
    ok(!H.store.has("cles/u_lina_4"), "clé publiée sans échange");
  });
  await step("Voyageur : un fil avec la demandeuse sous sa proposition", async () => {
    await ouvre(kar);
    const t = await sheet(kar);
    ok(/Messages avec Samira/.test(t) && /Posez vos questions avant d’être choisi/.test(t), t.slice(-600));
  });
  await step("Voyageur : un numéro de téléphone est refusé avant le choix", async () => {
    await kar.fill("textarea[id^=m-d_q-]", "Appelez-moi au " + ["06", "12", "34", "56", "78"].join(" "));
    await kar.getByRole("button", { name: "Envoyer" }).click(); await kar.waitForTimeout(400);
    ok(!msgs(KAR.id).length, "message avec numéro enregistré");
  });
  await step("Voyageur : sa question part chiffrée", async () => {
    await kar.fill("textarea[id^=m-d_q-]", "Le flacon de 100 ml vous convient ? Je peux l’acheter samedi.");
    await kar.getByRole("button", { name: "Envoyer" }).click(); await kar.waitForTimeout(600);
    const m = msgs(KAR.id);
    ok(m.length === 1 && m[0].to === SAM.id && m[0].d === "d_q" && m[0].ct && !/flacon/.test(JSON.stringify(m)), JSON.stringify(m).slice(0, 200));
  });
  await step("Demandeuse : la carte et le bouton signalent le message non lu", async () => {
    await sync(sam);
    ok(/1\u00a0message non lu/.test(await sam.locator("#md").innerText()), "carte sans indication");
    ok(/[1-9]/.test(await sam.locator("#tb-moi").innerText()), "pas de pastille sur Moi");
    await ouvre(sam);
    ok(await sam.getByRole("button", { name: "1\u00a0message non lu" }).count() === 1, "bouton du voyageur sans indication");
    ok(await sam.getByRole("button", { name: "Poser une question" }).count() === 1, "pas de bouton pour l’autre voyageur");
  });
  await step("Demandeuse : lit la question et répond", async () => {
    await sam.getByRole("button", { name: "1\u00a0message non lu" }).click(); await sam.waitForTimeout(600);
    ok(/flacon de 100 ml/.test(await sheet(sam)), "question illisible");
    await sam.fill("textarea[id^=m-d_q-u_karim_3]", "Oui, 100 ml, merci !");
    await sam.getByRole("button", { name: "Envoyer" }).click(); await sam.waitForTimeout(600);
    ok(msgs(SAM.id).some(m => m.to === KAR.id), "réponse non envoyée");
  });
  await H.shot(sam, "messages-avant-choix");
  await step("Le voyageur lit la réponse ; l’autre voyageur ne voit rien de ce fil", async () => {
    await sync(kar, ali);
    ok(/Oui, 100 ml/.test(await sheet(kar)), "réponse illisible pour Karim");
    await ouvre(ali);
    const t = await sheet(ali);
    ok(/Messages avec Samira/.test(t) && !/flacon de 100/.test(t) && !/Oui, 100 ml/.test(t), "Ali lit le fil de Karim");
  });
  await step("Un membre qui n’a pas proposé n’a pas de fil", async () => {
    await ouvre(lina);
    ok(!/Messages avec/.test(await sheet(lina)), "fil ouvert sans proposition");
  });
  const o = await H.overflow(sam);
  await step("Fil lisible sur un téléphone de 390 px", async () => ok(!o.bad.length && o.scroll <= o.W, JSON.stringify(o)));
  await step("Après le choix : le fil du voyageur choisi continue, celui de l’autre se ferme", async () => {
    await sam.getByRole("button", { name: "Choisir ce voyageur" }).first().click();
    await sam.getByRole("button", { name: "Confirmer le choix" }).click(); await sam.waitForTimeout(600);
    const d = H.store.get("demandes/u_sam_2").items[0];
    await sync(sam, kar, ali);
    const choisi = d.choix.uid === KAR.id ? kar : ali, autre = choisi === kar ? ali : kar;
    ok(/Messages avec Samira/.test(await sheet(choisi)), "fil du voyageur choisi fermé");
    if (choisi === kar) ok(/flacon de 100 ml/.test(await sheet(kar)), "historique perdu");
    ok(!/Messages avec Samira/.test(await sheet(autre)), "fil de l’autre voyageur encore ouvert");
  });
  const errs = H.errors.filter(e => !/favicon/.test(e));
  log("\nERREURS (" + (errs.length + ko) + ")"); errs.forEach(e => log(e));
  await H.close();
})();
