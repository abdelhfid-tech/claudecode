// Suivi en direct et messages chiffrés de bout en bout entre Samira (demandeuse) et Karim (voyageur).
const { launch } = require("./harness");
const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const SAM = { id: "u_sam_2", name: "Samira", level: "interact" }, KAR = { id: "u_karim_3", name: "Karim", level: "interact" }, LINA = { id: "u_lina_4", name: "Lina", level: "interact" }, ADM = { id: "u_owner_1", name: "Nadia", level: "owner" };
const now = Date.now();
const seed = {
  "demandes/u_sam_2": { items: [{ id: "d_test1", titre: "Lisseur vapeur", cat: "coiffure", de: "FR", vers: "MA", partout: true, villeDe: "", villeVers: "Fès", prix: 99, qte: 1, kg: 1, avant: D(10), rec: 20, origine: "autre", statut: "ouverte", choix: { offre: "o_test1", uid: "u_karim_3" }, cree: now }], maj: now },
  "voyages/u_karim_3": { items: [{ id: "v_test1", de: "FR", vers: "MA", date: D(3), villeDe: "Paris", villeVers: "Fès", remise: [], kg: 10, bagage: 0, statut: "actif", cree: now }], maj: now },
  "offres/u_karim_3": { items: [{ id: "o_test1", demande: "d_test1", duid: "u_sam_2", voyage: "v_test1", message: "", statut: "achetee", cree: now }], maj: now },
  "suivi/d_test1": { paye: true, regle: false, encaisse: 1500, dem: "u_sam_2", voy: "u_karim_3", maj: now },
};
(async () => {
  const H = await launch({ seed });
  const log = (...a) => console.log(...a);
  const step = async (label, fn) => { try { await fn(); log("ok  ", label); } catch (e) { log("FAIL", label, "→", e.message.split("\n")[0]); } };
  const sam = await H.open(SAM, { geo: { latitude: 34.0331, longitude: -5.0003 }, hash: "#moi" });
  const kar = await H.open(KAR, { geo: { latitude: 34.0459, longitude: -4.9897 }, hash: "#moi" });
  await sam.waitForTimeout(800);
  const openDem = async p => { await p.evaluate(() => openDemande("d_test1")); await p.waitForSelector("#sheet[open]"); await p.waitForTimeout(600); };
  await step("Les deux clés publiques sont publiées", async () => {
    await openDem(sam); await openDem(kar); await sam.waitForTimeout(800);
    const c = [...H.store.keys()].filter(k => k.startsWith("cles/"));
    log("clés", c.join(", "));
    if (!c.includes("cles/u_sam_2") || !c.includes("cles/u_karim_3")) throw new Error("clé manquante");
    const priv = JSON.stringify([...H.store.entries()]).match(/"d":"/);
    if (priv) throw new Error("une clé privée se retrouve en base");
  });
  await step("Karim envoie l’étape « Atterri »", async () => {
    await kar.evaluate(() => drawSheet()); await kar.waitForTimeout(300);
    await kar.getByRole("button", { name: "Atterri" }).click(); await kar.waitForTimeout(800);
  });
  await step("Samira voit l’étape déchiffrée", async () => {
    await sam.evaluate(() => drawSheet()); await sam.waitForTimeout(800);
    const t = await sam.locator("#sh-b").innerText();
    if (!/Atterri/.test(t)) throw new Error("étape non visible : " + t.slice(0, 200));
  });
  await step("Karim écrit un message", async () => {
    await kar.locator("textarea[id^=m-]").fill("J’arrive à Fès vers 18 h, remise au café de la gare ?");
    await kar.getByRole("button", { name: "Envoyer" }).click(); await kar.waitForTimeout(800);
  });
  await step("Samira lit le message", async () => {
    await sam.evaluate(() => drawSheet()); await sam.waitForTimeout(900);
    const t = await sam.locator(".fil").innerText();
    if (!/café de la gare/.test(t)) throw new Error("message illisible : " + t);
  });
  await step("La base ne contient que du chiffré", async () => {
    const all = JSON.stringify([...H.store.entries()]);
    if (/café de la gare|atterri"|34\.04/.test(all)) throw new Error("donnée en clair dans la base");
    log("msg", JSON.stringify(H.store.get("msg/u_karim_3")).slice(0, 220));
  });
  await step("Les deux partagent leur position, Samira voit la distance", async () => {
    await kar.getByRole("button", { name: "Partager ma position en direct" }).click(); await kar.waitForTimeout(1200);
    await sam.getByRole("button", { name: "Partager ma position en direct" }).click(); await sam.waitForTimeout(1500);
    await sam.evaluate(() => drawSheet()); await sam.waitForTimeout(900);
    const t = await sam.locator(".direct").innerText();
    log("direct Samira", JSON.stringify(t.replace(/\s+/g, " ").slice(0, 260)));
    if (!/\d\s?(km|m) (au|à)/.test(t)) throw new Error("distance absente");
  });
  await H.shot(sam, "direct-samira", true);
  await H.shot(kar, "direct-karim", true);
  await step("Lina (tierce) ne peut rien lire", async () => {
    const lina = await H.open(LINA, { hash: "#demandes" });
    await lina.waitForTimeout(600);
    const it = H.store.get("msg/u_karim_3").items[0];
    const r = await lina.evaluate(async it => { await ensureKeys().catch(() => {}); lis(it, "u_karim_3", "msg", it.d); await new Promise(r => setTimeout(r, 800)); return { dec: lis(it, "u_karim_3", "msg", it.d) }; }, it);
    log("Lina", JSON.stringify(r));
    if (r.dec) throw new Error("Lina a déchiffré");
  });
  await step("L’administratrice ne voit pas le bloc direct", async () => {
    const adm = await H.open(ADM, { hash: "#moi" });
    await adm.evaluate(() => openDemande("d_test1")); await adm.waitForTimeout(600);
    if (await adm.locator(".direct").count()) throw new Error("bloc direct visible par l’administration");
  });
  await step("Arrêt du partage : la position disparaît de la base", async () => {
    await kar.getByRole("button", { name: "Arrêter le partage de ma position" }).click(); await kar.waitForTimeout(1000);
    const it = H.store.get("live/u_karim_3").items[0];
    const dec = await sam.evaluate(async it => { lis(it, "u_karim_3", "live", "d_test1"); await new Promise(r => setTimeout(r, 600)); return lis(it, "u_karim_3", "live", "d_test1"); }, it);
    log("après arrêt", JSON.stringify(dec));
    if (!dec || dec.pos) throw new Error("position encore présente");
  });
  console.log("\nERREURS (" + H.errors.length + ")\n" + H.errors.join("\n"));
  await H.close();
})();
