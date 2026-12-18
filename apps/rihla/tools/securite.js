// Données piégées écrites par un membre malveillant : l'application doit les ignorer sans planter chez les autres.
const { launch } = require("./harness");
const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const SAM = { id: "u_sam_2", name: "Samira", level: "interact" }, ADM = { id: "u_owner_1", name: "Nadia", level: "owner" };
const now = Date.now();
const base = { cat: "parfum", partout: true, villeDe: "", prix: 80, qte: 1, kg: .5, avant: D(9), rec: 15, origine: "autre", statut: "ouverte", cree: now };
const seed = {
  "demandes/u_mal_9": { items: [
    { ...base, id: "__proto__", titre: "Piège id", de: "FR", vers: "MA", villeVers: "Rabat" },
    { ...base, id: "d_p1", titre: "Piège pays", de: "toString", vers: "MA", villeVers: "Rabat" },
    { ...base, id: "d_p2", titre: "Piège catégorie", de: "FR", vers: "MA", cat: "constructor", villeVers: "constructor" },
    { ...base, id: "d_p3", titre: "<img src=x onerror=alert(1)>", de: "FR", vers: "MA", villeVers: "Rabat", lien: "javascript:alert(1)" },
    { ...base, id: "d_ok", titre: "Parfum légitime", de: "FR", vers: "MA", villeVers: "Fès" },
  ], maj: now },
  "voyages/u_mal_9": { items: [{ id: "v_p1", de: "hasOwnProperty", vers: "MA", date: D(3), villeDe: "Paris", villeVers: "Fès", remise: ["__proto__", "constructor"], kg: 10, statut: "actif", cree: now }], maj: now },
  "avis/u_mal_9": { items: [{ id: "a_p1", demande: "d_ok", cible: "u_sam_2", note: 1, texte: "faux", cree: now }], maj: now },
  "live/u_mal_9": { items: [{ id: "d_ok", to: "u_sam_2", kf: "constructor", kt: "k1", iv: "AAAAAAAAAAAAAAAA", ct: "AAAA", maj: now }], maj: now },
};
(async () => {
  const H = await launch({ seed });
  const log = (...a) => console.log(...a);
  const step = async (label, fn) => { try { await fn(); log("ok  ", label); } catch (e) { log("FAIL", label, "→", e.message.split("\n")[0]); } };
  const sam = await H.open(SAM), adm = await H.open(ADM, { hash: "#moi" });
  await sam.waitForTimeout(800);
  await step("Prototype intact", async () => {
    const r = await sam.evaluate(() => [Object.prototype.partage, Object.prototype.pos, ({}).titre, ({}).statut]);
    if (r.some(x => x !== undefined)) throw new Error(JSON.stringify(r));
  });
  await step("Seules les données valides sont lues", async () => {
    const t = await sam.locator("#dl").innerText();
    if (/Piège id|Piège pays/.test(t)) throw new Error("donnée piégée acceptée");
    if (!/Piège catégorie/.test(t) || /function|native code/.test(t)) throw new Error("nettoyage incomplet : " + t.slice(0, 300));
    await sam.evaluate(() => go("voyages")); await sam.waitForTimeout(300);
    if (/hasOwnProperty|Paris/.test(await sam.locator("#main").innerText())) throw new Error("voyage piégé affiché");
    await sam.evaluate(() => go("demandes")); await sam.waitForTimeout(300);
  });
  await step("La liste s’affiche, le titre piégé reste du texte", async () => {
    const t = await sam.locator("#dl").innerText();
    if (!/Parfum légitime/.test(t) || !/<img src=x/.test(t)) throw new Error(t.slice(0, 200));
    if (await sam.locator("#dl img").count()) throw new Error("balise injectée");
  });
  await step("La fiche d’une demande piégée s’ouvre sans erreur", async () => {
    await sam.evaluate(() => { openDemande("d_p2"); }); await sam.waitForTimeout(300);
    const t = await sam.locator("#sh-b").innerText();
    if (/function|native code/.test(t)) throw new Error(t.slice(0, 300));
    await sam.evaluate(() => { document.querySelector("#sheet").close(); openDemande("d_p3"); }); await sam.waitForTimeout(300);
    if (await sam.locator("#sh-b a[href^='javascript']").count()) throw new Error("lien javascript affiché");
  });
  await step("Le faux avis ne compte pas", async () => {
    await sam.evaluate(() => { document.querySelector("#sheet").close(); openProfil("u_sam_2"); }); await sam.waitForTimeout(300);
    const t = await sam.locator("#sh-b").innerText();
    if (!/Pas encore d’avis/.test(t)) throw new Error(t.slice(0, 200));
  });
  await step("L’administration s’affiche", async () => {
    const t = await adm.locator("#main").innerText();
    if (!/Administration/.test(t)) throw new Error(t.slice(0, 200));
  });
  console.log("\nERREURS (" + H.errors.length + ")\n" + H.errors.join("\n"));
  await H.close();
})();
