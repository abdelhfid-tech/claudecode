// Alertes par ville : liste privée, nouveautés (demandes et voyages) en haut de Moi avec la pastille, « vu », effacement.
const { launch } = require("./harness");
const D = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const SAM = { id: "u_sam_2", name: "Samira", level: "interact" }, KAR = { id: "u_karim_3", name: "Karim", level: "interact" }, ALI = { id: "u_ali_5", name: "Ali", level: "interact" }, LINA = { id: "u_lina_4", name: "Lina", level: "interact" };
const now = Date.now();
const dem = (id, titre, villeVers, cree) => ({ id, cat: "parfum", de: "FR", vers: "MA", partout: true, villeDe: "", villeVers, titre, prix: 80, qte: 1, kg: .5, avant: D(10), rec: 20, origine: "autre", statut: "ouverte", cree });
const voy = (id, villeDe, villeVers) => ({ id, de: "FR", vers: "MA", date: D(5), villeDe, villeVers, remise: [], kg: 8, bagage: 0, statut: "actif", cree: now - 3600e3 });
const seed = {
  "demandes/u_sam_2": { items: [dem("d_fes", "Crème solaire pour Fès", "Fès", now - 7200e3), dem("d_vieille", "Ancienne demande pour Fès", "Fès", now - 10 * 864e5), dem("d_rabat", "Parfum pour Rabat", "Rabat", now - 3600e3)], maj: now },
  "voyages/u_karim_3": { items: [voy("v_fes", "Paris", "Fès"), voy("v_casa", "Lyon", "Casablanca")], maj: now },
};
(async () => {
  const H = await launch({ seed });
  const log = (...a) => console.log(...a);
  let ko = 0;
  const step = async (label, fn) => { try { await fn(); log("ok  ", label); } catch (e) { ko++; log("FAIL", label, "→", e.message.split("\n")[0]); } };
  const ok = (c, m) => { if (!c) throw new Error(m); };
  const abos = () => H.store.get("data/users/u_ali_5/abos");
  const nv = p => p.locator("#villes-nv").innerText().catch(() => "");
  const badge = p => p.evaluate(() => { const b = document.querySelector("#tb-moi"); return b && !b.hidden ? b.textContent : ""; });
  const ali = await H.open(ALI, { hash: "#moi" }), sam = await H.open(SAM, { hash: "#moi" }), kar = await H.open(KAR, { hash: "#moi" });
  await ali.waitForTimeout(900);

  await step("Sans ville suivie : ni nouveauté ni pastille", async () => {
    ok(await ali.locator("#villes-nv").isHidden(), "nouveautés affichées");
    ok(!(await badge(ali)), "pastille : " + await badge(ali));
    ok(/ne peut pas envoyer de notification/.test(await ali.locator("#villes").innerText()), "limite non expliquée");
  });
  await step("Suivre Fès : liste privée enregistrée", async () => {
    await ali.selectOption("#ab-p", "MA");
    await ali.fill("#ab-v", "fes");
    await ali.getByRole("button", { name: "Suivre cette ville" }).click(); await ali.waitForTimeout(600);
    const a = abos();
    ok(a && a.villes.length === 1 && a.villes[0].p === "MA" && a.villes[0].v === "Fès" && a.vu < now, JSON.stringify(a));
  });
  await step("Nouveautés : la demande et le voyage récents pour Fès, pas l’ancienne ni Rabat", async () => {
    await ali.waitForTimeout(300);
    const t = await nv(ali);
    ok(/Crème solaire pour Fès/.test(t) && /Paris → Fès/.test(t), "manque : " + t);
    ok(!/Ancienne demande/.test(t) && !/Rabat/.test(t) && !/Casablanca/.test(t), "en trop : " + t);
    ok(await badge(ali) === "2", "pastille : " + await badge(ali));
  });
  await H.shot(ali, "alertes-nouveautes", true);
  await step("La même ville n’est pas ajoutée deux fois", async () => {
    await ali.fill("#ab-v", "FÈS");
    await ali.getByRole("button", { name: "Suivre cette ville" }).click(); await ali.waitForTimeout(400);
    ok(abos().villes.length === 1, JSON.stringify(abos()));
  });
  await step("Personne d’autre ne lit la liste", async () => {
    const lina = await H.open(LINA, { hash: "#moi" });
    const v = await lina.evaluate(async () => { const s = await (await window.claude.use("db")).doc("data/users/u_ali_5/abos").get(); return s.exists; });
    ok(v === false, "Lina lit la liste d’Ali");
  });
  await step("Une demande publiée ensuite apparaît", async () => {
    const d = H.store.get("demandes/u_sam_2"); d.items.push(dem("d_new", "Montre pour Fès", "Fès", Date.now())); H.store.set("demandes/u_sam_2", d);
    await H.notifyAll(); await ali.waitForTimeout(500);
    ok(/Montre pour Fès/.test(await nv(ali)) && await badge(ali) === "3", "pas affichée : " + await badge(ali));
  });
  await step("Toucher un voyage ouvre une demande pour ce trajet", async () => {
    await ali.locator("#villes-nv .nv", { hasText: "Paris → Fès" }).click();
    await ali.waitForSelector("#fd-titre");
    ok(await ali.inputValue("#fd-vvers") === "Fès", "ville de remise : " + await ali.inputValue("#fd-vvers"));
    await ali.keyboard.press("Escape"); await ali.waitForTimeout(300);
  });
  await step("Tout marquer comme vu : la liste et la pastille disparaissent", async () => {
    await ali.getByRole("button", { name: "Tout marquer comme vu" }).click(); await ali.waitForTimeout(600);
    ok(abos().vu > now, JSON.stringify(abos()));
    ok(await ali.locator("#villes-nv").isHidden() && !(await badge(ali)), "encore affiché");
  });
  const o = await H.overflow(ali);
  await step("Lisible sur un téléphone de 390 px", async () => ok(!o.bad.length && o.scroll <= o.W, JSON.stringify(o)));
  await step("Ne plus suivre une ville", async () => {
    await ali.getByRole("button", { name: "Ne plus suivre Fès" }).click(); await ali.waitForTimeout(500);
    ok(abos().villes.length === 0, JSON.stringify(abos()));
  });
  await step("Effacer mes données efface aussi la liste", async () => {
    await ali.fill("#ab-v", "Tanger"); await ali.getByRole("button", { name: "Suivre cette ville" }).click(); await ali.waitForTimeout(500);
    ok(abos().villes.length === 1, "ajout");
    await ali.getByRole("button", { name: "Effacer toutes mes données" }).click();
    await ali.getByRole("button", { name: "Confirmer l’effacement définitif" }).click(); await ali.waitForTimeout(800);
    ok(!H.store.has("data/users/u_ali_5/abos"), "liste gardée");
  });
  const errs = H.errors.filter(e => !/favicon/.test(e));
  log("\nERREURS (" + (errs.length + ko) + ")"); errs.forEach(e => log(e));
  await H.close();
})();
