// Page Forum : fil unique des demandes et des voyages, filtres, suivi de ville, partage, lien direct vers un voyage, pagination.
const { launch } = require("./harness");
const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const SAM = { id: "u_sam_2", name: "Samira", level: "interact" }, KAR = { id: "u_karim_3", name: "Karim", level: "interact" }, ALI = { id: "u_ali_5", name: "Ali", level: "interact" };
const now = Date.now(), MIN = 60e3, LIEN = "https://exemple.test/rihla";
const dem = (id, titre, o) => ({ id, cat: "parfum", de: "FR", vers: "MA", partout: true, villeDe: "", villeVers: "Fès", titre, prix: 80, qte: 1, kg: .5, avant: D(10), rec: 20, origine: "autre", statut: "ouverte", cree: now - 50 * MIN, ...o });
const voy = (id, o) => ({ id, de: "FR", vers: "MA", date: D(5), villeDe: "Paris", villeVers: "Fès", remise: [], kg: 8, bagage: 0, statut: "actif", cree: now - 30 * MIN, ...o });
const seed = {
  "config/app": { lien: LIEN, maj: now },
  "demandes/u_sam_2": { items: [dem("d_parfum", "Parfum pour Fès", { cree: now - 10 * MIN }), dem("d_the", "Thé pour Lyon", { de: "MA", vers: "FR", villeVers: "Lyon", partout: true, cree: now - 40 * MIN }),
    dem("d_tapis", "Tapis pour Rabat", { de: "MA", vers: "MA", partout: false, villeDe: "Marrakech", villeVers: "Rabat", cree: now - 60 * MIN })], maj: now },
  "voyages/u_karim_3": { items: [voy("v_k", { cree: now - 20 * MIN })], maj: now },
  "voyages/u_ali_5": { items: [voy("v_a", { de: "MA", vers: "MA", villeDe: "Casablanca", villeVers: "Marrakech", cree: now - 30 * MIN })], maj: now },
};
(async () => {
  const H = await launch({ seed });
  const log = (...a) => console.log(...a);
  let ko = 0;
  const step = async (label, fn) => { try { await fn(); log("ok  ", label); } catch (e) { ko++; log("FAIL", label, "→", e.message.split("\n")[0]); } };
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const titres = p => p.locator("#fo-l article h3").allInnerTexts();

  const sam = await H.open(SAM, { hash: "#demandes" }); await sam.waitForTimeout(800);
  await step("Un onglet Forum ouvre la page du forum", async () => {
    await sam.locator("#tabsin button", { hasText: "Forum" }).click(); await sam.waitForTimeout(400);
    ok(await sam.evaluate(() => location.hash) === "#forum", "ancre");
    ok(await sam.locator("main h1").innerText() === "Forum", "titre");
    ok(await sam.locator("#tabsin button").count() === 6, "six onglets");
  });
  await step("Toutes les annonces, demandes et voyages mêlés, de la plus récente à la plus ancienne", async () => {
    const t = await titres(sam);
    ok(t.length === 5 && t[0] === "Parfum pour Fès" && /^Paris → Fès/.test(t[1]) && /^Casablanca → Marrakech/.test(t[2]) && t[3] === "Thé pour Lyon" && t[4] === "Tapis pour Rabat", JSON.stringify(t));
    ok(/5\u00a0annonces : 3\u00a0demandes, 2\u00a0voyages/.test(await sam.locator("#fo-n").innerText()), await sam.locator("#fo-n").innerText());
  });
  await step("Filtres : type d’annonce et sens du trajet", async () => {
    await sam.getByRole("button", { name: "Voyages", exact: true }).first().click(); await sam.waitForTimeout(200);
    let t = await titres(sam); ok(t.length === 2 && t.every(x => / le /.test(x)), "voyages : " + JSON.stringify(t));
    await sam.locator("[data-fo=type][data-v=tout]").click();
    await sam.selectOption("#fo-sens", "int"); await sam.waitForTimeout(200);
    t = await titres(sam); ok(t.length === 2 && t.includes("Tapis pour Rabat") && t.some(x => /^Casablanca/.test(x)), "intérieur : " + JSON.stringify(t));
    await sam.selectOption("#fo-sens", "tout"); await sam.waitForTimeout(200);
    ok((await titres(sam)).length === 5, "retour à tout");
  });
  await step("Choisir une ville, la suivre depuis le forum", async () => {
    await sam.selectOption("#fo-ville", "MA|Fès"); await sam.waitForTimeout(300);
    const t = await titres(sam); ok(t.length === 2 && t[0] === "Parfum pour Fès", JSON.stringify(t));
    await sam.getByRole("button", { name: "Suivre Fès" }).click(); await sam.waitForTimeout(600);
    ok(/Vous suivez Fès/.test(await sam.locator("#fo-suivre").innerText()), "pas confirmé");
    const a = H.store.get("data/users/u_sam_2/abos"); ok(a && a.villes.some(v => v.p === "MA" && v.v === "Fès"), JSON.stringify(a));
    await sam.selectOption("#fo-ville", ""); await sam.waitForTimeout(200);
  });
  await step("Une nouvelle annonce paraît en tête du forum, marquée « Nouveau » dans une ville suivie", async () => {
    const v = H.store.get("voyages/u_karim_3"); v.items.push(voy("v_k2", { villeDe: "Lyon", date: D(8), cree: Date.now() })); H.store.set("voyages/u_karim_3", v);
    await H.notifyAll(); await sam.waitForTimeout(500);
    const first = sam.locator("#fo-l article").first();
    ok(/^Lyon → Fès/.test(await first.locator("h3").innerText()), await first.locator("h3").innerText());
    ok(/Nouveau/.test(await first.locator(".r1").innerText()), "pas de badge");
  });
  await step("Voyage d’un autre : lui demander un objet, partager avec un lien direct", async () => {
    const post = sam.locator("#p-v-v-k");
    await post.getByRole("button", { name: "Partager" }).click(); await sam.waitForSelector("#sheet[open]");
    const m = await sam.inputValue("#pw-msg");
    ok(/Un voyageur part Paris → Fès/.test(m) && m.includes(LIEN + "#voyage-v-k"), m);
    await sam.keyboard.press("Escape"); await sam.waitForTimeout(300);
    await post.getByRole("button", { name: "Lui demander un objet" }).click(); await sam.waitForSelector("#sheet[open]");
    const vals = await sam.locator("#sheet input, #sheet select").evaluateAll(els => els.map(e => e.value)); ok(vals.includes("Paris") && vals.includes("Fès"), "formulaire non prérempli : " + JSON.stringify(vals));
    await sam.keyboard.press("Escape"); await sam.waitForTimeout(300);
  });
  await H.shot(sam, "forum");
  const o = await H.overflow(sam);
  await step("Forum lisible sur un téléphone de 390 px, onglets entiers", async () => {
    ok(!o.bad.length && o.scroll <= o.W, JSON.stringify(o));
    const coupe = await sam.evaluate(() => [...document.querySelectorAll("#tabsin button>span:not(.i):not(.tbn)")].filter(s => s.scrollWidth > s.clientWidth + 1).map(s => s.textContent));
    ok(!coupe.length, "coupés : " + coupe.join(", "));
  });
  const kar = await H.open(KAR, { hash: "#voyage-v-a", viewport: { width: 360, height: 780 } }); await kar.waitForTimeout(1000);
  await step("Le lien d’un voyage ouvre le forum sur ce voyage, mis en évidence", async () => {
    ok(await kar.evaluate(() => location.hash) === "#forum", await kar.evaluate(() => location.hash));
    const post = kar.locator("#p-v-v-a");
    ok(/\bhl\b/.test(await post.getAttribute("class")), "pas mis en évidence");
    const r = await post.boundingBox(); ok(r && r.y >= 0 && r.y < 780, "hors de l’écran : " + JSON.stringify(r));
  });
  await step("Six onglets lisibles à 360 px", async () => {
    const coupe = await kar.evaluate(() => [...document.querySelectorAll("#tabsin button>span:not(.i):not(.tbn)")].filter(s => s.scrollWidth > s.clientWidth + 1).map(s => s.textContent));
    ok(!coupe.length, "coupés : " + coupe.join(", "));
  });
  await step("Mon voyage : « Voir mon voyage », partage à la première personne avec son lien", async () => {
    const post = kar.locator("#p-v-v-k");
    ok(await post.getByRole("button", { name: "Voir mon voyage" }).count() === 1, "bouton");
    await post.getByRole("button", { name: "Partager" }).click(); await kar.waitForSelector("#sheet[open]");
    const m = await kar.inputValue("#pv-msg"); ok(/^Je voyage Paris → Fès/.test(m) && m.includes(LIEN + "#voyage-v-k"), m);
    await kar.keyboard.press("Escape"); await kar.waitForTimeout(300);
  });
  await step("Un lien vers un voyage disparu le dit", async () => {
    await kar.evaluate(() => { location.hash = "#voyage-v-inconnu"; }); await kar.waitForTimeout(500);
    ok(/Ce voyage n’est plus en ligne/.test(await kar.locator("body").innerText()), "pas de message");
  });
  await step("Au-delà de 30 annonces, « Voir … de plus »", async () => {
    const d = H.store.get("demandes/u_sam_2"); for (let i = 0; i < 30; i++) d.items.push(dem("d_x" + i, "Objet " + i, { cree: now - (100 + i) * MIN })); H.store.set("demandes/u_sam_2", d);
    await H.notifyAll(); await sam.waitForTimeout(600);
    ok(await sam.locator("#fo-l article").count() === 30, "30 d’abord");
    await sam.getByRole("button", { name: /Voir 6.annonces de plus/ }).click(); await sam.waitForTimeout(300);
    ok(await sam.locator("#fo-l article").count() === 36, "36 ensuite");
  });
  await step("Depuis Demandes, « Voir le forum » mène au forum", async () => {
    await sam.locator("#tabsin button", { hasText: "Demandes" }).click(); await sam.waitForTimeout(300);
    await sam.getByRole("button", { name: "Voir le forum" }).click(); await sam.waitForTimeout(300);
    ok(await sam.locator("main h1").innerText() === "Forum", "pas sur le forum");
  });
  const ali = await H.open(ALI, { hash: "#forum" }); await ali.waitForTimeout(800);
  await step("Le filtre choisi reste propre à chacun", async () => ok((await ali.locator("#fo-l article").count()) === 30, "filtre partagé ?"));
  const errs = H.errors.filter(e => !/favicon/.test(e));
  log("\nERREURS (" + (errs.length + ko) + ")"); errs.forEach(e => log(e));
  await H.close();
})();
