// Dossier d’un échange : appel depuis le magasin, ouverture, validation, facture, valise, assurance,
// déclaration, remise ; puis défaut signalé, version du voyageur, décision de l’équipe ; et le délai de 72 h.
const { launch } = require("./harness");
const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const DEM = { id: "u_sam_2", name: "Samira", level: "interact" }, VOY = { id: "u_karim_3", name: "Karim", level: "interact" }, ADM = { id: "u_owner_1", name: "Nadia", level: "owner" };
const now = Date.now(), H72 = 80 * 3600e3;
const tarif = { commission: .1, fraisMin: 3, comVoy: .05, margeChange: .01, prixUrgent: 3, eurMad: 10.7, usdMad: 10, paiement: "rihla" };
const base = { cat: "parfum", de: "FR", vers: "MA", partout: true, villeDe: "", villeVers: "Fès", qte: 1, kg: .5, avant: D(9), rec: 30, origine: "autre", statut: "ouverte", cree: now };
const seed = {
  "config/app": { ...tarif, maj: now },
  "demandes/u_sam_2": { items: [
    { ...base, id: "d_un", titre: "Coffret parfum de collection", prix: 640, choix: { offre: "o_un", uid: "u_karim_3" } },
    { ...base, id: "d_deux", titre: "Eau de toilette", prix: 90, choix: { offre: "o_deux", uid: "u_karim_3" }, valide: now - H72 - 3600e3 },
  ], maj: now },
  "voyages/u_karim_3": { items: [{ id: "v_k", de: "FR", vers: "MA", date: D(3), villeDe: "Paris", villeVers: "Fès", remise: [], kg: 10, bagage: 0, statut: "actif", cree: now }], maj: now },
  "offres/u_karim_3": { items: [
    { id: "o_un", demande: "d_un", duid: "u_sam_2", voyage: "v_k", message: "", statut: "proposee", cree: now },
    { id: "o_deux", demande: "d_deux", duid: "u_sam_2", voyage: "v_k", message: "", statut: "remise", taxes: 150, dossier: { appel: now - H72 - 4e6, ouverture: now - H72 - 4e6, facture: now - H72 - 3e6, valise: now - H72 - 2e6, declaration: now - H72, remise: now - H72 }, cree: now },
  ], maj: now },
  "suivi/d_un": { paye: true, encaisse: 9000, tarif, dem: "u_sam_2", voy: "u_karim_3", maj: now },
  "suivi/d_deux": { paye: true, encaisse: 1400, tarif, dem: "u_sam_2", voy: "u_karim_3", maj: now },
};
(async () => {
  const H = await launch({ seed });
  const log = (...a) => console.log(...a);
  let ko = 0;
  const step = async (label, fn) => { try { await fn(); log("ok  ", label); } catch (e) { ko++; log("FAIL", label, "→", e.message.split("\n")[0]); } };
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const items = (col, uid) => (H.store.get(col + "/" + uid) || {}).items || [];
  const item = (col, uid, id) => items(col, uid).find(x => x.id === id) || {};
  const sheet = p => p.locator("#sheet").innerText();
  const ouvre = async (p, id) => { await p.evaluate(id => openDemande(id), id); await p.waitForSelector("#sheet[open]"); await p.waitForTimeout(300); };
  const sync = async (...ps) => { await H.notifyAll(); for (const p of ps) await p.waitForTimeout(350); };

  const voy = await H.open(VOY, { hash: "#moi" }), dem = await H.open(DEM, { hash: "#moi" });
  await voy.waitForTimeout(700);

  await step("Voyageur : la liste Moi renvoie au dossier, sans formulaire d’achat", async () => {
    const t = await voy.locator("#main").innerText();
    ok(/Ouvrir le dossier, étape par étape/.test(t), "lien vers le dossier absent");
    ok(!/J’ai acheté/.test(t), "bouton d’achat dans la liste");
  });
  await step("Voyageur : l’achat reste bloqué avant l’appel, l’ouverture et la validation", async () => {
    await ouvre(voy, "d_un");
    const t = await sheet(voy);
    ok(/Appel vidéo depuis le magasin/.test(t) && /Ouverture dans l’enseigne/.test(t), "étapes absentes");
    ok(await voy.getByRole("button", { name: "J’ai acheté : envoyer la facture" }).isDisabled(), "achat possible trop tôt");
    await voy.getByRole("button", { name: "Appel fait" }).click(); await voy.waitForTimeout(400);
    await voy.getByRole("button", { name: "Objet vérifié" }).click(); await voy.waitForTimeout(400);
    const k = item("offres", VOY.id, "o_un").dossier || {};
    ok(k.appel > 0 && k.ouverture > 0, "étapes non notées : " + JSON.stringify(k));
    ok(await voy.getByRole("button", { name: "J’ai acheté : envoyer la facture" }).isDisabled(), "achat possible sans validation");
  });
  await H.shot(voy, "dossier-voyageur-magasin", true);
  await step("Demandeuse : voit l’appel et l’ouverture, puis valide l’objet", async () => {
    await sync(dem); await ouvre(dem, "d_un");
    const t = await sheet(dem);
    ok(/✓ Appel depuis le magasin/.test(t) && /✓ Objet ouvert et vérifié/.test(t), "étapes du voyageur invisibles : " + t.slice(0, 300));
    ok(/ne peut plus être refusé, sauf faute de transport/.test(t), "règle de non-refus absente");
    await dem.getByRole("button", { name: "Je valide cet objet" }).click();
    await dem.getByRole("button", { name: "Confirmer : l’objet est conforme" }).click(); await dem.waitForTimeout(500);
    ok(item("demandes", DEM.id, "d_un").valide > 0, "validation non enregistrée");
  });
  await step("Voyageur : la facture exige magasin, numéro et montant", async () => {
    await sync(voy);
    ok(!(await voy.getByRole("button", { name: "J’ai acheté : envoyer la facture" }).isDisabled()), "achat toujours bloqué");
    await voy.getByRole("button", { name: "J’ai acheté : envoyer la facture" }).click(); await voy.waitForTimeout(300);
    ok(item("offres", VOY.id, "o_un").statut === "proposee", "achat noté sans facture");
  });
  await step("Voyageur : envoie la facture, chiffrée à la demandeuse et copiée pour l’équipe", async () => {
    await voy.fill("input[id^=fa-m-]", "Parfumerie du boulevard");
    await voy.fill("input[id^=fa-n-]", "F-88412");
    await voy.fill("input[id^=fa-p-]", "640");
    await voy.fill("input[id^=fa-g-]", "24");
    await voy.fill("input[id^=fa-s-]", "SN-7781");
    await voy.getByRole("button", { name: "J’ai acheté : envoyer la facture" }).click(); await voy.waitForTimeout(900);
    const o = item("offres", VOY.id, "o_un");
    ok(o.statut === "achetee" && o.dossier.facture > 0, "offre : " + JSON.stringify(o));
    const p = items("preuves", VOY.id).find(x => x.type === "facture" && x.d === "d_un");
    ok(p && p.numero === "F-88412" && p.montant === 640 && p.garantie === 24, "copie pour l’équipe : " + JSON.stringify(p));
    const m = items("msg", VOY.id).find(x => x.d === "d_un" && x.to === DEM.id);
    ok(m && m.ct && !/F-88412/.test(JSON.stringify(m)), "message absent ou en clair");
  });
  await step("Demandeuse : lit la facture dans les messages, sans accès à la copie de l’équipe", async () => {
    await sync(dem); await dem.waitForTimeout(600);
    const t = await sheet(dem);
    ok(/Facture de l’achat/.test(t) && /F-88412/.test(t) && /Garantie : 24 mois/.test(t), "facture non lue : " + t.slice(-500));
    const vue = await dem.evaluate(async () => (await (await window.claude.use("db")).collection("preuves").get()).docs.map(d => d.id));
    ok(!vue.includes("u_karim_3"), "la demandeuse lit les pièces du voyageur");
  });
  await step("Voyageur : remise bloquée tant que valise et assurance (plus de 500 €) ne sont pas notées", async () => {
    await sync(voy);
    const t = await sheet(voy);
    ok(/Précautions dans la valise/.test(t) && /en cabine/.test(t) && /Assurance/.test(t) && /Déclaration à l’arrivée/.test(t), "étapes du voyage absentes");
    ok(await voy.getByRole("button", { name: "J’ai remis l’objet" }).isDisabled(), "remise possible sans valise");
    await voy.getByRole("button", { name: "Valise prête" }).click(); await voy.waitForTimeout(400);
    ok(await voy.getByRole("button", { name: "J’ai remis l’objet" }).isDisabled(), "remise possible sans assurance");
    await voy.getByRole("button", { name: "Couverture vérifiée" }).click(); await voy.waitForTimeout(400);
    await voy.locator("input[id^=sh-tx-]").fill("1700");
    await voy.getByRole("button", { name: "J’ai remis l’objet" }).click(); await voy.waitForTimeout(500);
    const o = item("offres", VOY.id, "o_un");
    ok(o.statut === "remise" && o.taxes === 1700 && o.dossier.valise && o.dossier.assurance && o.dossier.declaration && o.dossier.remise, "remise : " + JSON.stringify(o));
  });
  const o = await H.overflow(voy);
  await step("Dossier lisible sur un téléphone de 390 px", async () => ok(!o.bad.length && o.scroll <= o.W, JSON.stringify(o)));
  await step("Demandeuse : signaler un défaut exige un motif et une description", async () => {
    await sync(dem);
    const t = await sheet(dem);
    ok(/Vérifiez à la remise/.test(t) && /72 h/.test(t), "encadré de remise absent");
    await dem.getByRole("button", { name: "Signaler un défaut de transport" }).click(); await dem.waitForTimeout(300);
    const f = await sheet(dem);
    ok(/Objet abîmé pendant le transport/.test(f) && /Remise après la date convenue/.test(f) && /changement d’avis/.test(f), "motifs absents");
    await dem.getByRole("button", { name: "Envoyer à l’équipe de Rihla" }).click(); await dem.waitForTimeout(300);
    ok(!item("demandes", DEM.id, "d_un").litige, "litige sans motif");
    await dem.locator("label.radio", { hasText: "Objet abîmé pendant le transport" }).click();
    await dem.fill("textarea[id^=lit-t-]", "Abîmé");
    await dem.getByRole("button", { name: "Envoyer à l’équipe de Rihla" }).click(); await dem.waitForTimeout(300);
    ok(!item("demandes", DEM.id, "d_un").litige, "litige avec description trop courte");
  });
  await step("Demandeuse : défaut signalé, paiement bloqué", async () => {
    await dem.fill("textarea[id^=lit-t-]", "Le coffret est enfoncé sur un coin et le flacon fuit, emballage mouillé.");
    await dem.getByRole("button", { name: "Envoyer à l’équipe de Rihla" }).click(); await dem.waitForTimeout(600);
    const d = item("demandes", DEM.id, "d_un");
    ok(d.litige && d.litige.motif === "abime" && d.statut === "ouverte", "demande : " + JSON.stringify(d));
    ok(items("preuves", DEM.id).some(p => p.type === "litige" && /flacon fuit/.test(p.texte)), "description absente du dossier");
    ok(/Défaut signalé : Objet abîmé/.test(await sheet(dem)), "état non affiché");
  });
  await step("Voyageur : voit le défaut et donne sa version", async () => {
    await sync(voy);
    ok(/Défaut signalé à la remise/.test(await sheet(voy)), "défaut invisible pour le voyageur");
    await voy.fill("textarea[id^=rep-]", "Le coffret était intact à la remise, la demandeuse l’a vérifié devant moi au café.");
    await voy.getByRole("button", { name: "Envoyer ma version" }).click(); await voy.waitForTimeout(500);
    ok(items("preuves", VOY.id).some(p => p.type === "reponse" && /intact/.test(p.texte)), "version absente");
  });
  const adm = await H.open(ADM, { hash: "#moi" });
  await adm.waitForTimeout(800);
  await step("Équipe : le dossier complet est visible (étapes, facture, deux versions)", async () => {
    const t = await adm.locator("#admin").innerText();
    ok(/Litige : Objet abîmé/.test(t), "litige absent");
    ok(/✓ appel/.test(t) && /✓ validé/.test(t) && /✓ facture/.test(t) && /✓ assurance/.test(t) && /✓ remise/.test(t), "étapes absentes : " + t.slice(0, 400));
    ok(/F-88412/.test(t) && /flacon fuit/.test(t) && /intact à la remise/.test(t), "pièces absentes");
  });
  await H.shot(adm, "dossier-admin-litige", true);
  await step("Équipe : remboursement partiel, l’échange se clôt", async () => {
    await adm.fill("input[id=iss-d_un]", "300");
    await adm.locator("#admin .sfx").filter({ has: adm.locator("#iss-d_un") }).getByRole("button", { name: "Valider" }).click(); await adm.waitForTimeout(500);
    const s = H.store.get("suivi/d_un");
    ok(s.issue === "partiel" && s.rembourse === 300 && s.regle === true && s.paye === true, "suivi : " + JSON.stringify(s));
    await sync(dem);
    ok(/Litige réglé/.test(await sheet(dem)) && /remboursement partiel de 300/.test(await sheet(dem)), "décision invisible pour la demandeuse");
  });
  await step("Équipe : après 72 h sans réponse, débloque le paiement du voyageur", async () => {
    const t = await adm.locator("#admin").innerText();
    ok(/Remise sans réponse depuis plus de 72 h/.test(t), "délai non signalé");
    const carte = adm.locator("#admin article").filter({ hasText: "Eau de toilette" });
    await carte.getByRole("button", { name: "Débloquer le paiement" }).click();
    await carte.getByRole("button", { name: "Confirmer", exact: true }).click(); await adm.waitForTimeout(500);
    const s = H.store.get("suivi/d_deux");
    ok(s.issue === "delai" && s.regle === true, "suivi : " + JSON.stringify(s));
  });
  await step("Règles : le process et la règle de non-refus sont expliqués", async () => {
    await dem.keyboard.press("Escape");
    await dem.evaluate(() => { location.hash = "#regles"; }); await dem.waitForTimeout(500);
    const t = await dem.locator("#main").innerText();
    ok(/appelle en vidéo/.test(t) && /L’objet validé ne se refuse pas/.test(t) && /Sans réponse 72 h/.test(t), "règles incomplètes");
  });
  const errs = H.errors.filter(e => !/favicon/.test(e));
  log("\nERREURS (" + (errs.length + ko) + ")"); errs.forEach(e => log(e));
  await H.close();
})();
