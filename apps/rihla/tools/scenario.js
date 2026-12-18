// Parcours complet à trois : demandeuse, voyageur, administratrice (propriétaire).
// node scenario.js [prefixe]  — captures dans $S/rihla/shots
const { launch } = require("./harness");
const D = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const ADMIN = { id: "u_owner_1", name: "Nadia", level: "owner" };
const SAM = { id: "u_sam_2", name: "Samira", level: "interact" };
const KAR = { id: "u_karim_3", name: "Karim", level: "interact" };
const VIEW = { id: "u_lina_4", name: "Lina", level: "view" };

(async () => {
  // Le parcours où Rihla encaisse tout (mode non par défaut) : la config le choisit explicitement.
  const H = await launch({ seed: { "config/app": { paiement: "rihla", maj: Date.now() } } });
  const log = (...a) => console.log(...a);
  const step = async (label, fn) => { try { await fn(); log("ok  ", label); } catch (e) { log("FAIL", label, "→", e.message.split("\n")[0]); } };
  const sam = await H.open(SAM);
  await H.shot(sam, "sam-accueil-vide");
  log("overflow accueil", JSON.stringify(await H.overflow(sam)));

  await step("Samira ouvre le formulaire de demande", async () => {
    await sam.getByRole("button", { name: "Faire une demande" }).first().click();
    await sam.waitForSelector("#fd-titre");
  });
  await step("Samira remplit la demande", async () => {
    await sam.fill("#fd-titre", "Sèche-cheveux Dyson Supersonic, rose");
    await sam.selectOption("#fd-cat", "coiffure");
    await sam.fill("#fd-vvers", "Fès");
    await sam.fill("#fd-prix", "449");
    await sam.fill("#fd-avant", D(12));
  });
  await H.shot(sam, "sam-form-demande");
  await step("Samira publie", async () => {
    await sam.getByRole("button", { name: "Publier la demande" }).click();
    await sam.waitForTimeout(500);
  });
  await H.shot(sam, "sam-moi-apres-publication");
  log("store demandes", JSON.stringify(H.store.get("demandes/" + SAM.id))?.slice(0, 300));

  // 2e demande, depuis le Maroc, de la part de Karim (pour tester l'autre sens), et une demande bloquée
  await step("Samira tente une demande interdite (médicament)", async () => {
    await sam.getByRole("button", { name: /Demande/ }).first().click();
    await sam.waitForSelector("#fd-titre");
    await sam.fill("#fd-titre", "Doliprane 1000 boîte de 8");
    await sam.selectOption("#fd-cat", "autre_vers");
    await sam.fill("#fd-prix", "3");
    await sam.getByRole("button", { name: "Publier la demande" }).click();
    await sam.waitForTimeout(300);
  });
  await H.shot(sam, "sam-demande-bloquee");
  await sam.keyboard.press("Escape");

  const kar = await H.open(KAR);
  await step("Karim choisit « Je voyage »", async () => { await kar.getByRole("button", { name: "Je voyage" }).first().click(); });
  await H.shot(kar, "karim-accueil-voyageur");
  await step("Karim annonce un voyage", async () => {
    await kar.getByRole("button", { name: "Annoncer un voyage" }).first().click();
    await kar.waitForSelector("#ft-date");
    await kar.fill("#ft-vde", "Paris");
    await kar.fill("#ft-vvers", "Fès");
    await kar.fill("#ft-date", D(6));
    await kar.fill("#ft-kg", "8");
    await kar.fill("#ft-bag", "66");
  });
  await H.shot(kar, "karim-form-voyage");
  await step("Karim publie le voyage", async () => { await kar.getByRole("button", { name: "Annoncer le voyage" }).click(); await kar.waitForTimeout(600); });
  await H.shot(kar, "karim-voyages-valise", true);
  await step("Karim propose", async () => { await kar.getByRole("button", { name: /Proposer pour/ }).click(); await kar.waitForTimeout(600); });
  log("store offres", JSON.stringify(H.store.get("offres/" + KAR.id))?.slice(0, 300));

  await step("Samira voit la proposition et choisit Karim", async () => {
    await sam.waitForTimeout(300);
    await sam.locator("#md article").first().click();
    await sam.waitForSelector("#sheet[open]");
    await sam.waitForTimeout(300);
  });
  await H.shot(sam, "sam-detail-avec-proposition");
  await step("Samira confirme le choix", async () => {
    const b = sam.getByRole("button", { name: "Choisir ce voyageur" });
    await b.click(); await sam.getByRole("button", { name: "Confirmer le choix" }).click(); await sam.waitForTimeout(500);
  });
  await H.shot(sam, "sam-detail-choisi");
  await sam.keyboard.press("Escape");

  const adm = await H.open(ADMIN, { hash: "#moi" });
  await adm.waitForTimeout(400);
  await H.shot(adm, "admin-moi", true);
  await step("Nadia marque le paiement reçu", async () => { await adm.getByRole("button", { name: "Paiement reçu" }).click(); await adm.waitForTimeout(500); });

  await step("Karim voit le paiement, appelle depuis le magasin et vérifie l’objet", async () => {
    await kar.getByRole("button", { name: "Moi" }).click(); await kar.waitForTimeout(300);
    await H.shot(kar, "karim-moi-paye", true);
    await kar.getByRole("button", { name: "Ouvrir le dossier, étape par étape" }).first().click(); await kar.waitForSelector("#sheet[open]"); await kar.waitForTimeout(300);
    await kar.getByRole("button", { name: "Appel fait" }).click(); await kar.waitForTimeout(400);
    await kar.getByRole("button", { name: "Objet vérifié" }).click(); await kar.waitForTimeout(400);
  });
  await step("Samira valide l’objet pendant l’appel", async () => {
    await sam.locator("#md article").first().click(); await sam.waitForSelector("#sheet[open]"); await sam.waitForTimeout(300);
    await sam.getByRole("button", { name: "Je valide cet objet" }).click(); await sam.getByRole("button", { name: "Confirmer : l’objet est conforme" }).click(); await sam.waitForTimeout(500);
    await sam.keyboard.press("Escape");
  });
  await step("Karim achète et envoie la facture", async () => {
    await H.notifyAll(); await kar.waitForTimeout(400);
    await kar.fill("input[id^=fa-m-]", "Boutique de la marque");
    await kar.fill("input[id^=fa-n-]", "T-2026-118");
    await kar.fill("input[id^=fa-p-]", "449");
    await kar.fill("input[id^=fa-g-]", "24");
    await kar.getByRole("button", { name: "J’ai acheté : envoyer la facture" }).click(); await kar.waitForTimeout(600);
  });
  await H.shot(kar, "karim-dossier-voyage", true);
  await step("Karim prépare la valise, déclare et remet", async () => {
    await kar.getByRole("button", { name: "Valise prête" }).click(); await kar.waitForTimeout(400);
    await kar.locator("input[id^=sh-tx-]").first().fill("1520");
    await kar.getByRole("button", { name: "J’ai remis l’objet" }).click(); await kar.waitForTimeout(500);
    await kar.keyboard.press("Escape");
  });
  await step("Samira confirme la réception", async () => {
    await sam.locator("#md article").first().click(); await sam.waitForSelector("#sheet[open]"); await sam.waitForTimeout(300);
    await sam.getByRole("button", { name: "J’ai bien reçu l’objet" }).click(); await sam.waitForTimeout(500);
  });
  await H.shot(sam, "sam-recu");
  await sam.keyboard.press("Escape");
  await step("Nadia règle le voyageur", async () => { await adm.getByRole("button", { name: "Voyageur réglé" }).click(); await adm.waitForTimeout(500); });
  await H.shot(adm, "admin-apres-reglement", true);
  log("suivi", JSON.stringify([...H.store.entries()].filter(([k]) => k.startsWith("suivi/"))));

  await step("Samira note Karim", async () => {
    await sam.getByRole("button", { name: "Moi" }).click(); await sam.waitForTimeout(300);
    await sam.locator("#md article").first().click(); await sam.waitForSelector("#sheet[open]"); await sam.waitForTimeout(300);
    await sam.locator(".starin label").nth(4).click();
    await sam.locator("textarea[id^=av-t-]").fill("Ponctuel, objet neuf avec le ticket. Merci !");
    await sam.getByRole("button", { name: "Publier mon avis" }).click(); await sam.waitForTimeout(500);
  });
  await H.shot(sam, "sam-avis-donne");
  await sam.keyboard.press("Escape");
  await step("Karim note Samira", async () => {
    await kar.getByRole("button", { name: "Moi" }).click(); await kar.waitForTimeout(300);
    await kar.locator("#mo article").first().click(); await kar.waitForSelector("#sheet[open]"); await kar.waitForTimeout(300);
    await kar.locator(".starin label").nth(3).click();
    await kar.getByRole("button", { name: "Publier mon avis" }).click(); await kar.waitForTimeout(500);
  });
  await kar.keyboard.press("Escape");
  await step("Un faux avis (sans échange payé) est ignoré", async () => {
    H.store.set("avis/u_lina_4", { items: [{ id: "a_faux", demande: "d_inexistante", cible: KAR.id, note: 1, texte: "faux", cree: Date.now() }], maj: Date.now() });
    await H.notifyAll(); await sam.waitForTimeout(300);
  });
  await step("Profil de Karim : note et avis", async () => {
    const d = [...H.store.entries()].find(([k]) => k === "demandes/" + SAM.id)[1].items[0];
    await sam.evaluate(id => openProfil(id), KAR.id); await sam.waitForSelector("#sheet[open]"); await sam.waitForTimeout(300);
    const t = await sam.locator("#sh-b").innerText();
    log("profil Karim", JSON.stringify(t.replace(/\s+/g, " ").slice(0, 220)));
    if (!/5,0/.test(t) || /faux/.test(t)) throw new Error("note attendue 5,0 sans le faux avis");
  });
  await H.shot(sam, "profil-karim");
  await sam.keyboard.press("Escape");
  log("avis", JSON.stringify([...H.store.entries()].filter(([k]) => k.startsWith("avis/"))).slice(0, 400));

  await step("Calculateur", async () => { await sam.getByRole("button", { name: "Calculer" }).click(); await sam.fill("#c-prix", "1200"); });
  await H.shot(sam, "calc-telephone", true);
  await step("Calculateur sens retour", async () => { await sam.getByRole("button", { name: "Inverser le trajet" }).click(); await sam.fill("#c-prix", "350"); await sam.getByText("Pour moi ou en cadeau").click(); });
  await H.shot(sam, "calc-retour-perso", true);
  await step("Règles", async () => { await sam.getByRole("button", { name: "Règles" }).click(); });
  await H.shot(sam, "regles", true);
  log("overflow règles", JSON.stringify(await H.overflow(sam)));

  const lina = await H.open(VIEW, { dark: true });
  await H.shot(lina, "lina-lecture-seule-sombre");
  await step("Lina (lecture seule) : pas de bouton de publication, explication visible", async () => {
    const n = await lina.getByRole("button", { name: "Faire une demande" }).count();
    const t = await lina.locator("main").innerText();
    if (n) throw new Error("bouton de demande visible en lecture seule");
    if (!/lecture seule/.test(t)) throw new Error("explication absente");
  });
  await H.shot(lina, "lina-refus");
  const off = await H.open({ id: "u_x", name: "Hors base", level: "interact" }, { noDb: true });
  await H.shot(off, "sans-base");

  console.log("\nERREURS (" + H.errors.length + ")\n" + H.errors.join("\n"));
  await H.close();
})();
