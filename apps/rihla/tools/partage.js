// Forum partageable : lien direct « #demande-<jeton> », partage d’une demande et du forum (WhatsApp, Facebook, X, Telegram, copie).
const { launch } = require("./harness");
const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const SAM = { id: "u_sam_2", name: "Samira", level: "interact" }, KAR = { id: "u_karim_3", name: "Karim", level: "interact" }, ADM = { id: "u_owner_1", name: "Nadia", level: "owner" };
const now = Date.now(), LIEN = "https://exemple.test/rihla";
const dem = (id, titre, villeVers) => ({ id, cat: "parfum", de: "FR", vers: "MA", partout: true, villeDe: "", villeVers, titre, prix: 80, qte: 1, kg: .5, avant: D(10), rec: 20, origine: "autre", statut: "ouverte", cree: now });
const seed = {
  "demandes/u_sam_2": { items: [dem("d_parfum1", "Parfum pour Fès", "Fès"), dem("d_creme2", "Crème pour Rabat", "Rabat")], maj: now },
  "voyages/u_karim_3": { items: [{ id: "v_k", de: "FR", vers: "MA", date: D(5), villeDe: "Paris", villeVers: "Fès", remise: [], kg: 8, bagage: 0, statut: "actif", cree: now }], maj: now },
};
(async () => {
  const H = await launch({ seed });
  const log = (...a) => console.log(...a);
  let ko = 0;
  const step = async (label, fn) => { try { await fn(); log("ok  ", label); } catch (e) { ko++; log("FAIL", label, "→", e.message.split("\n")[0]); } };
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const href = (p, name) => p.locator("#sheet a", { hasText: name }).first().getAttribute("href");

  await step("Sans lien réglé : l’administration est prévenue, le message reste utilisable", async () => {
    const adm = await H.open(ADM, { hash: "#demandes" }); await adm.waitForTimeout(800);
    await adm.getByRole("button", { name: "Partager le forum" }).click(); await adm.waitForSelector("#sheet[open]");
    const t = await adm.locator("#sheet").innerText();
    ok(/Lien de Rihla manquant/.test(t), t.slice(0, 300));
    const m = await adm.inputValue("#pf-msg"); ok(/forum des voyageurs/.test(m) && !/https?:/.test(m), m);
    ok(await adm.locator("#sheet a", { hasText: "Facebook" }).count() === 0, "Facebook sans lien");
  });
  H.store.set("config/app", { lien: LIEN, maj: now });
  const kar = await H.open(KAR, { hash: "#demande-d-creme2" });
  await kar.waitForTimeout(1000);
  await step("Le lien direct ouvre la demande", async () => {
    ok(await kar.locator("#sheet[open]").count() === 1, "feuille fermée");
    ok(/Crème pour Rabat/.test(await kar.locator("#sheet").innerText()), "mauvaise demande");
  });
  await step("Partager une demande : texte complet et lien direct", async () => {
    await kar.getByRole("button", { name: "Partager cette demande" }).click(); await kar.waitForTimeout(400);
    const t = await kar.inputValue("#pd-msg");
    ok(/Qui voyage de France vers Rabat/.test(t) && /Crème pour Rabat/.test(t) && /Récompense pour le voyageur : 20/.test(t), t);
    ok(t.includes(LIEN + "#demande-d-creme2"), "lien direct absent : " + t);
    ok((await href(kar, "WhatsApp")).startsWith("https://wa.me/?text="), "WhatsApp");
    ok(decodeURIComponent(await href(kar, "Facebook")).endsWith(LIEN + "#demande-d-creme2"), "Facebook");
    ok((await href(kar, "Telegram")).includes(encodeURIComponent(LIEN + "#demande-d-creme2")), "Telegram");
    ok((await href(kar, "X")).startsWith("https://twitter.com/intent/tweet?text="), "X");
  });
  await H.shot(kar, "partage-demande");
  const o = await H.overflow(kar);
  await step("Partage lisible sur un téléphone de 390 px", async () => ok(!o.bad.length && o.scroll <= o.W, JSON.stringify(o)));
  await step("Un lien vers une annonce disparue le dit", async () => {
    await kar.keyboard.press("Escape"); await kar.waitForTimeout(300);
    await kar.evaluate(() => { location.hash = "#demande-d-inconnue"; }); await kar.waitForTimeout(500);
    ok(/n’est plus en ligne/.test(await kar.locator("body").innerText()), "pas de message");
  });
  await step("Partager le forum : chiffres du moment et lien vers les demandes", async () => {
    const sam = await H.open(SAM, { hash: "#demandes" }); await sam.waitForTimeout(800);
    await sam.getByRole("button", { name: "Partager le forum" }).click(); await sam.waitForSelector("#sheet[open]");
    const t = await sam.inputValue("#pf-msg");
    ok(/2\u00a0demandes ouvertes et 1\u00a0voyage à venir/.test(t) && t.includes(LIEN + "#demandes"), t);
    await sam.keyboard.press("Escape"); await sam.waitForTimeout(300);
    await sam.evaluate(() => openDemande("d_parfum1")); await sam.waitForTimeout(400);
    ok(await sam.getByRole("button", { name: "Partager pour trouver un voyageur" }).count() === 1, "bouton de la demandeuse absent");
  });
  const errs = H.errors.filter(e => !/favicon/.test(e));
  log("\nERREURS (" + (errs.length + ko) + ")"); errs.forEach(e => log(e));
  await H.close();
})();
