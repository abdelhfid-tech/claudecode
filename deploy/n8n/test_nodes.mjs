// Banc d'essai des nœuds Code des flux n8n, sans n8n : node deploy/n8n/test_nodes.mjs
// Le code est lu dans les fichiers JSON générés par build.py (ce que vous importez dans n8n), puis
// exécuté comme dans un nœud Code (« Run Once for All Items »), avec $input, $("Nom du nœud") et
// $getWorkflowStaticData simulés. Lancer « python3 deploy/n8n/build.py » avant, après toute modification de src/.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const FLUX = {
  reactif: JSON.parse(readFileSync(join(here, "radar-contenu-reactif.json"), "utf8")),
  semaine: JSON.parse(readFileSync(join(here, "radar-plan-semaine.json"), "utf8")),
  erreur: JSON.parse(readFileSync(join(here, "radar-alerte-erreur.json"), "utf8")),
};
const PLAN = JSON.parse(readFileSync(join(here, "fixtures", "plan_semaine.json"), "utf8"));
const LIMITE = 3500;

function node(flux, name) {
  const n = FLUX[flux].nodes.find((x) => x.name === name);
  assert.ok(n, `nœud absent du flux ${flux} : ${name}`);
  const fn = new AsyncFunction("$input", "$", "$getWorkflowStaticData", n.parameters.jsCode);
  return async (inputItems, others = {}, etat = {}) => {
    const $input = { all: () => inputItems.map((json) => ({ json })), first: () => ({ json: inputItems[0] }) };
    const $ = (x) => {
      if (!(x in others)) throw new Error(`nœud inconnu : ${x}`);
      return { first: () => ({ json: others[x] }), item: { json: others[x] }, all: () => [{ json: others[x] }] };
    };
    const out = await fn($input, $, () => etat);
    assert.ok(Array.isArray(out), `${name} doit renvoyer une liste`);
    return out.map((x) => x.json);
  };
}

const results = [];
async function test(label, f) {
  try {
    await f();
    results.push(["ok", label]);
  } catch (e) {
    results.push(["ÉCHEC", label, e.stack]);
  }
}
const court = (textes) => textes.forEach((t) => assert.ok(t.length <= LIMITE, `message de ${t.length} caractères`));

// ---- Flux « contenu réactif » ----

const SETTINGS_BASE = (await node("reactif", "Réglages")([{}]))[0].settings;
const radarBody = {
  body: {
    day: "2026-12-07",
    candidates: [
      { id: "app:1", kind: "app", title: "Muse from Meta", presence: { FR: "indisponible", MA: "indisponible" },
        raison: "US n°3 dans les classements" },
      { id: "trend:nikon z70", kind: "tendance_recherche", title: "nikon z70", presence: { FR: "absent des tendances du jour" },
        raison: "trafic 500+ (USA) ; piste produit : camera" },
    ],
    health: [
      { source: "apple_charts", days_observed: 5, day_rate: 0.6, last_error: "US top-free : 502" },
      { source: "autocomplete", days_observed: 5, day_rate: 1.0, last_error: "" },
    ],
    avertissements: [],
  },
};
const contrat = (rows) => ({ body: { ...radarBody.body, health: rows }, settings: SETTINGS_BASE });
const ligne = (source, retard, extra = {}) => ({ source, cadence: "daily", days_observed: 5, day_rate: 1, verdict: "pilote en cours",
  dernier_ok: "2026-12-03", jours_sans_releve: retard ? 4 : 0, en_retard: retard, last_error: "TimeoutError: read timed out", ...extra });
const goodDraft = {
  format: "post", angle: "Ce que Muse change", post_fr: "Texte FR", post_ary_latin: "Texte darija",
  post_ary_arabe: "نص", video_script: "", hashtags: ["#ia", "#maroc"], check_before_posting: ["date de lancement"],
  ai_generated_visuals: false,
};
const claudeReply = (obj, extra = {}) => ({
  model: "claude-opus-5-5", stop_reason: "end_turn",
  content: [{ type: "thinking", thinking: "" }, { type: "text", text: JSON.stringify(obj) }], ...extra,
});

await test("Réglages ajoute les réglages à chaque élément", async () => {
  const out = await node("reactif", "Réglages")([{ a: 1 }, { b: 2 }]);
  assert.equal(out.length, 2);
  assert.equal(out[0].settings.model, "claude-opus-5-5");
  assert.deepEqual(out[0].settings.blotato, []);
});

await test("Préparer : entrée radar -> requête Claude conforme", async () => {
  const [o] = await node("reactif", "Préparer la demande à Claude")([{ ...radarBody, settings: SETTINGS_BASE }]);
  assert.equal(o.source, "radar");
  assert.equal(o.day, "2026-12-07");
  assert.equal(o.candidates.length, 2);
  const r = o.request;
  assert.equal(r.model, "claude-opus-5-5");
  assert.equal(r.fallbacks, "default");
  assert.equal(r.output_config.effort, "medium");
  assert.equal(r.output_config.format.type, "json_schema");
  assert.ok(!("thinking" in r) && !("temperature" in r));
  assert.match(r.messages[0].content, /piste produit/); // la raison du radar est transmise à Claude
  const walk = (s) => {
    if (s.type === "object") {
      assert.equal(s.additionalProperties, false);
      assert.deepEqual([...s.required].sort(), Object.keys(s.properties).sort());
      Object.values(s.properties).forEach(walk);
    }
    if (s.type === "array") walk(s.items);
  };
  walk(r.output_config.format.schema);
});

await test("Préparer : entrée formulaire", async () => {
  const form = { "Tendance (ce que vous avez vu)": "Des « run clubs » le dimanche matin",
                 "Lien (TikTok, Instagram…)": "https://www.tiktok.com/@x/video/1", settings: SETTINGS_BASE };
  const [o] = await node("reactif", "Préparer la demande à Claude")([form]);
  assert.equal(o.source, "formulaire");
  assert.equal(o.candidates[0].kind, "tendance_reperee");
  assert.match(o.candidates[0].context[0], /tiktok/);
});

await test("Préparer : rien à traiter ou essai de liaison -> aucune requête", async () => {
  const prepare = node("reactif", "Préparer la demande à Claude");
  assert.deepEqual(await prepare([{ body: { candidates: [] }, settings: SETTINGS_BASE }]), []);
  assert.deepEqual(await prepare([{ "Tendance (ce que vous avez vu)": "  ", settings: SETTINGS_BASE }]), []);
  assert.deepEqual(await prepare([{ body: { test: true, candidates: [] }, settings: SETTINGS_BASE }]), []);
});

const prep = (await node("reactif", "Préparer la demande à Claude")([{ ...radarBody, settings: SETTINGS_BASE }]))[0];

await test("Lire la réponse : brouillon court -> en-tête et textes", async () => {
  const [o] = await node("reactif", "Lire la réponse")(
    [claudeReply({ choice: "app:1", reason: "nouveau", rejected: [], draft: goodDraft })],
    { "Préparer la demande à Claude": prep });
  assert.equal(o.candidate.title, "Muse from Meta");
  assert.equal(o.textes.length, 3);
  assert.match(o.textes[0], /Texte FR/);
  assert.match(o.entete, /À vérifier avant publication :\n• date de lancement/);
  assert.deepEqual(o.draft, goodDraft);
});

await test("Lire la réponse : 1 200 caractères par langue -> rien de perdu, « À vérifier » et mention IA gardées", async () => {
  const long = (c) => (c + " ").repeat(600).slice(0, 1200);
  const draft = { ...goodDraft, format: "video_courte", angle: "a".repeat(900), post_fr: long("fr"), post_ary_latin: long("ary"),
                  post_ary_arabe: long("نص"), video_script: long("plan").slice(0, 700), ai_generated_visuals: true,
                  check_before_posting: ["date de sortie en France", "prix annoncé", "nom exact de l'app"] };
  const [o] = await node("reactif", "Lire la réponse")(
    [claudeReply({ choice: "app:1", reason: "r".repeat(1500), rejected: [], draft })], { "Préparer la demande à Claude": prep });
  assert.equal(o.textes.length, 4);
  for (const t of [draft.post_fr, draft.post_ary_latin, draft.post_ary_arabe, draft.video_script]) {
    assert.ok(o.textes.some((x) => x.includes(t)), "un texte a été coupé");
  }
  assert.match(o.entete, /À vérifier avant publication :/);
  assert.match(o.entete, /nom exact de l'app/);
  assert.match(o.entete, /contenu généré par IA/);
  const avecLien = `${o.entete}\n\nPour décider, ouvrez ce formulaire (valable 48 h) :\nhttps://n8n.example/form-waiting/123456`;
  assert.ok(avecLien.length < LIMITE, `en-tête de ${avecLien.length} caractères`);
  const textes = await node("reactif", "Découper")([o]);
  assert.equal(textes.length, 4);
  court(textes.map((x) => x.text));
});

await test("Lire la réponse : liste « À vérifier » démesurée -> envoyée entière dans les textes", async () => {
  const draft = { ...goodDraft, check_before_posting: Array.from({ length: 60 }, (_, i) => `point à vérifier numéro ${i} `.repeat(3)) };
  const [o] = await node("reactif", "Lire la réponse")(
    [claudeReply({ choice: "app:1", reason: "ok", rejected: [], draft })], { "Préparer la demande à Claude": prep });
  assert.ok(o.entete.length < 3400);
  assert.match(o.entete, /voir la liste juste au-dessus/);
  const textes = (await node("reactif", "Découper")([o])).map((x) => x.text);
  court(textes);
  assert.ok(textes.join("\n").includes("point à vérifier numéro 59"));
});

await test("Découper : un texte de 9 000 caractères part en 3 messages, sans perte", async () => {
  const gros = Array.from({ length: 300 }, (_, i) => `ligne ${i} `.repeat(3)).join("\n");
  const out = (await node("reactif", "Découper")([{ textes: ["court", gros] }])).map((x) => x.text);
  assert.equal(out[0], "court");
  court(out);
  assert.equal(out.slice(1).join("\n"), gros);
});

await test("Lire la réponse : aucun candidat retenu, refus, ou JSON illisible -> arrêt", async () => {
  const lire = node("reactif", "Lire la réponse");
  const ctx = { "Préparer la demande à Claude": prep };
  const none = claudeReply({ choice: "", reason: "rien", rejected: [], draft: { ...goodDraft, format: "aucun" } });
  assert.deepEqual(await lire([none], ctx), []);
  assert.deepEqual(await lire([claudeReply({}, { stop_reason: "refusal" })], ctx), []);
  assert.deepEqual(await lire([{ stop_reason: "end_turn", content: [{ type: "text", text: "pas du json" }] }], ctx), []);
});

await test("Suivi de Claude : refus ou réponse illisible -> message ; brouillon -> jour noté", async () => {
  const suivi = node("reactif", "Suivi de Claude");
  const ctx = { "Préparer la demande à Claude": prep };
  const etat = {};
  assert.match((await suivi([claudeReply({}, { stop_reason: "refusal" })], ctx, etat))[0].text, /refusé/);
  const tronque = { stop_reason: "max_tokens", content: [{ type: "text", text: "{\"choice\": \"app" }] };
  assert.match((await suivi([tronque], ctx, etat))[0].text, /illisible \(fin : max_tokens\)/);
  const none = claudeReply({ choice: "", reason: "rien", rejected: [], draft: { ...goodDraft, format: "aucun" } });
  assert.deepEqual(await suivi([none], ctx, etat), []);
  assert.equal(etat.dernier_brouillon, undefined);
  assert.deepEqual(await suivi([claudeReply({ choice: "app:1", reason: "ok", rejected: [], draft: goodDraft })], ctx, etat), []);
  assert.equal(etat.dernier_brouillon, "2026-12-07");
});

await test("Claude en échec : message avec la raison et les candidats", async () => {
  const echec = node("reactif", "Claude en échec");
  const [o] = await echec([{ error: { message: "529 - overloaded" } }], { "Préparer la demande à Claude": prep });
  assert.match(o.text, /Claude n'a pas répondu \(529 - overloaded\)/);
  assert.match(o.text, /• nikon z70/);
  const [p] = await echec([{ error: "The connection timed out" }], { "Préparer la demande à Claude": prep });
  assert.match(p.text, /timed out/);
});

const lu = { draft: goodDraft, candidate: { title: "Muse" }, entete: "m", textes: ["t"] };
const withTargets = { ...SETTINGS_BASE, blotato: [
  { accountId: 123, platform: "linkedin", langue: "fr" },
  { accountId: "9", platform: "tiktok", langue: "ary_latin" },
  { accountId: "77", platform: "facebook", langue: "ary_arabe", pageId: 555 },
] };

await test("Décision Blotato : publier -> une requête par compte texte, vidéos exclues", async () => {
  const out = await node("reactif", "Décision : Blotato")([{ "Décision": "Programmer" }],
                                                           { "Lire la réponse": lu, "Réglages": { settings: withTargets } });
  assert.equal(out.length, 2);
  const li = out[0].blotato_request;
  assert.equal(li.useNextFreeSlot, true);
  assert.equal(li.post.accountId, "123");
  assert.equal(li.post.content.platform, li.post.target.targetType);
  assert.deepEqual(li.post.content.mediaUrls, []);
  assert.equal(out[1].blotato_request.post.target.pageId, "555");
});

await test("Décision Blotato : rejet ou absence de réponse -> rien", async () => {
  const ctx = { "Lire la réponse": lu, "Réglages": { settings: withTargets } };
  assert.deepEqual(await node("reactif", "Décision : Blotato")([{ "Décision": "Rejeter" }], ctx), []);
  assert.deepEqual(await node("reactif", "Décision : Blotato")([{}], ctx), []);
});

await test("Décision manuelle : sans compte Blotato ou pour une vidéo", async () => {
  const manuel = node("reactif", "Décision : vous publiez");
  const noTarget = { "Lire la réponse": lu, "Réglages": { settings: SETTINGS_BASE } };
  assert.match((await manuel([{ "Décision": "Programmer" }], noTarget))[0].text, /aucun compte Blotato/);
  const video = { "Lire la réponse": { ...lu, draft: { ...goodDraft, format: "video_courte" } }, "Réglages": { settings: withTargets } };
  assert.match((await manuel([{ "Décision": "Programmer" }], video))[0].text, /vidéo/);
  const withT = { "Lire la réponse": lu, "Réglages": { settings: withTargets } };
  assert.deepEqual(await manuel([{ "Décision": "Programmer" }], withT), []);
  assert.match((await manuel([{ "Décision": "Rejeter" }], withT))[0].text, /rejeté/);
});

await test("Alerte santé : contrat « Santé » -> retard en clair, sans erreur brute, sans répétition", async () => {
  const alerte = node("reactif", "Alerte santé");
  const etat = { dernier_brouillon: "2026-12-06" };
  const rows = [ligne("apple_charts", true), ligne("autocomplete", false)];
  const [o] = await alerte([contrat(rows)], {}, etat);
  assert.match(o.text, /classements App Store : pas de relevé complet depuis 4 jours \(dernier : 2026-12-03\)/);
  assert.doesNotMatch(o.text, /suggestions Google|TimeoutError/);
  const demain = (day) => ({ ...contrat(rows), body: { ...contrat(rows).body, day } });
  assert.deepEqual(await alerte([demain("2026-12-08")], {}, etat), []); // déjà signalé hier
  assert.equal((await alerte([demain("2026-12-10")], {}, { ...etat, dernier_brouillon: "2026-12-09" })).length, 1); // rappel
  const gueri = [ligne("apple_charts", false), ligne("autocomplete", false)];
  assert.deepEqual(await alerte([contrat(gueri)], {}, etat), []);
  assert.equal(etat.alerte, null); // incident réglé : oublié
});

await test("Alerte santé : vieil incident d'un jour sain -> rien (contrat), ancienne forme gardée", async () => {
  const alerte = node("reactif", "Alerte santé");
  const vieux = [ligne("apple_charts", false, { day_rate: 0.667, days_observed: 3 })];
  assert.deepEqual(await alerte([contrat(vieux)], {}, { dernier_brouillon: "2026-12-06" }), []);
  const [o] = await alerte([{ ...radarBody, settings: SETTINGS_BASE }], {}, { dernier_brouillon: "2026-12-06" });
  assert.match(o.text, /classements App Store : 60 % de jours bons sur 5/);
  assert.doesNotMatch(o.text, /502|suggestions/);
});

await test("Alerte santé : relevés trop vieux, essai de liaison, formulaire", async () => {
  const alerte = node("reactif", "Alerte santé");
  const vieux = { body: { ...radarBody.body, health: [], avertissements: ["tendances du jour Google : aucun relevé de moins de 3 jours (dernier : 2026-12-03)"] },
                  settings: SETTINGS_BASE };
  assert.match((await alerte([vieux], {}, { dernier_brouillon: "2026-12-06" }))[0].text, /aucun relevé de moins de 3 jours/);
  const [l] = await alerte([{ body: { test: true }, settings: SETTINGS_BASE }]);
  assert.match(l.text, /^Liaison OK/);
  assert.deepEqual(await alerte([{ "Tendance (ce que vous avez vu)": "x", settings: SETTINGS_BASE }]), []);
});

await test("Alerte santé : aucun brouillon depuis 7 jours -> un message, une fois par semaine", async () => {
  const alerte = node("reactif", "Alerte santé");
  const sain = (day) => ({ body: { ...radarBody.body, day, health: [] }, settings: SETTINGS_BASE });
  const etat = {};
  assert.deepEqual(await alerte([sain("2026-12-01")], {}, etat), []); // premier passage : point de départ
  assert.deepEqual(await alerte([sain("2026-12-07")], {}, etat), []);
  const [o] = await alerte([sain("2026-12-08")], {}, etat);
  assert.match(o.text, /aucun brouillon depuis 7 jours/);
  assert.deepEqual(await alerte([sain("2026-12-09")], {}, etat), []);
  assert.equal((await alerte([sain("2026-12-15")], {}, etat)).length, 1);
  etat.dernier_brouillon = "2026-12-14";
  assert.deepEqual(await alerte([sain("2026-12-16")], {}, etat), []);
});

// ---- Flux « plan de la semaine » ----

const S_SETTINGS = (await node("semaine", "Réglages")([{}]))[0].settings;
const plan = (extra = {}) => [{ body: { ...PLAN, ...extra }, settings: S_SETTINGS }];

await test("Semaine, réglages : aucun commerce décrit dans le dépôt public", async () => {
  assert.equal(S_SETTINGS.commerce, "un commerce de Fès");
});

await test("Semaine, messages du radar : listes du magasin en messages courts, sans IA", async () => {
  const out = (await node("semaine", "Messages du radar")(plan())).map((x) => x.text);
  assert.ok(out.length >= 2);
  court(out);
  const tout = out.join("\n");
  for (const titre of ["Saisons :", "À pousser cette semaine :", "En rayon :", "À annoncer d'abord en ligne :",
    "Changements depuis le dernier relevé :", "Points de vigilance :", "Professionnels à démarcher :", "Vue d'ensemble du radar"]) {
    assert.ok(tout.includes(titre), `absent : ${titre}`);
  }
  for (const x of [...PLAN.magasin, ...PLAN.en_ligne, ...PLAN.a_pousser]) assert.ok(tout.includes(x.terme), x.terme);
  for (const x of PLAN.pros) assert.ok(tout.includes(`${x.secteur} (${x.niveau}) : coffret ${x.coffret}`));
  assert.match(tout, /monte : theiere : Fès à peine → installé/);
  assert.ok(Math.max(...tout.split("\n").map((l) => l.length)) < 400);
});

await test("Semaine, messages du radar : 40 produits par liste -> découpés, rien perdu", async () => {
  const many = (xs) => Array.from({ length: 40 }, (_, i) => ({ ...xs[0], terme: `${xs[0].terme} ${i}` }));
  const out = (await node("semaine", "Messages du radar")(plan({ magasin: many(PLAN.magasin), en_ligne: many(PLAN.en_ligne),
    pros: Array.from({ length: 60 }, (_, i) => ({ ...PLAN.pros[0], secteur: `secteur ${i}` })) }))).map((x) => x.text);
  court(out);
  const tout = out.join("\n");
  assert.ok(tout.includes(`${PLAN.magasin[0].terme} 39`) && tout.includes("secteur 59"));
});

await test("Semaine, messages du radar : nouvelle forme (résumé, alerte, état du relevé, messages)", async () => {
  const messages = node("semaine", "Messages du radar");
  const out = (await messages(plan({ resume: "3 actions cette semaine.", alerte: "relevé vieux de 9 jours",
    alertes_sante: ["relevé ville par ville : pas de relevé complet depuis 9 jours"] }))).map((x) => x.text);
  assert.match(out[0], /^Résumé de l'agent du lundi\n\n3 actions/);
  assert.match(out.join("\n"), /Attention : relevé vieux de 9 jours/);
  assert.match(out.join("\n"), /État du relevé :\n• relevé ville par ville/);
  const sante = (await messages(plan({ sante: [ligne("apple_charts", false)] }))).map((x) => x.text).join("\n");
  assert.match(sante, /État du relevé : tout est à jour/);
  const deja = (await messages(plan({ messages: ["un", "deux"] }))).map((x) => x.text);
  assert.deepEqual(deja, ["un", "deux"]);
  // Sans relevé de l'assortiment, les messages du radar (vue d'ensemble, santé) partent aussi.
  const sansReleve = (await messages(plan({ releve: null, messages: ["Radar du lundi", "État du relevé"] }))).map((x) => x.text);
  assert.deepEqual(sansReleve, ["Radar du lundi", "État du relevé"]);
});

await test("Semaine, sans relevé ou essai -> un message, pas d'appel à Claude", async () => {
  const sans = [{ body: { releve: null, message: "Aucun relevé assortiment : lancez « collect --cadence weekly »." }, settings: S_SETTINGS }];
  const [o] = await node("semaine", "Messages du radar")(sans);
  assert.match(o.text, /pas de relevé de l'assortiment/);
  assert.match(o.text, /radar-run collect --cadence weekly/);
  assert.deepEqual(await node("semaine", "Préparer la demande à Claude")(sans), []);
  const essai = [{ body: { test: true }, settings: S_SETTINGS }];
  assert.match((await node("semaine", "Messages du radar")(essai))[0].text, /^Liaison OK/);
  assert.deepEqual(await node("semaine", "Préparer la demande à Claude")(essai), []);
});

const sPrep = (await node("semaine", "Préparer la demande à Claude")(plan()))[0];

await test("Semaine, préparer : requête conforme, commerce générique", async () => {
  const r = sPrep.request;
  assert.match(r.system, /Écarte : l'actualité, le sport/);
  const lourd = (await node("semaine", "Préparer la demande à Claude")(plan({ messages: ["x".repeat(9000)], sante: [{ source: "y" }] })))[0];
  assert.ok(!lourd.request.messages[0].content.includes("x".repeat(100)) && !lourd.request.messages[0].content.includes('"sante"'));
  assert.equal(r.output_config.format.type, "json_schema");
  assert.match(r.system, /pour un commerce de Fès/);
  assert.match(r.system, /250 caractères au plus/);
  assert.equal(sPrep.plan.semaine_du, PLAN.semaine_du);
});

await test("Semaine, lire la réponse : réponse longue -> plusieurs messages, « À vérifier » et fin gardés", async () => {
  const t = (n, c = "mot ") => c.repeat(n).slice(0, n);
  const reponse = {
    statuts: [1, 2, 3].map((i) => ({ produit: `produit ${i}`, fr: t(440), ary_latin: t(440), ary_arabe: t(440, "كلمة ") })),
    instagram: { fr: t(1000), ary_latin: t(1000), idee_photo: t(300) },
    message_pros: { secteur: "cliniques", coffret: "Naissance", fr: t(1000), ary_arabe: t(1000, "كلمة ") },
    saison: { titre: "Ramadan", action: "commander les théières" },
    vue_ensemble: { idee_contenu: t(500), initiative: "atelier n8n", pourquoi: t(600) },
    a_verifier: ["prix des théières", "émail sans plomb"],
  };
  const out = (await node("semaine", "Lire la réponse")([claudeReply(reponse)], { "Préparer la demande à Claude": sPrep })).map((x) => x.text);
  assert.ok(out.length >= 3);
  court(out);
  const dernier = out[out.length - 1];
  assert.match(dernier, /À vérifier avant publication :\n• prix des théières\n• émail sans plomb/);
  assert.match(dernier, /Rien n'est publié/);
  assert.match(out.join("\n"), /— Vue d'ensemble —/);
  assert.match(out.join("\n"), /Initiative à tester : atelier n8n/);
});

await test("Semaine, lire la réponse : refus ou JSON illisible -> message clair", async () => {
  const lire = node("semaine", "Lire la réponse");
  const ctx = { "Préparer la demande à Claude": sPrep };
  assert.match((await lire([claudeReply({}, { stop_reason: "refusal" })], ctx))[0].text, /refusé.*sans brouillons/);
  assert.match((await lire([{ stop_reason: "max_tokens", content: [] }], ctx))[0].text, /illisible/);
});

await test("Semaine, Claude en échec : le plan du radar est déjà parti", async () => {
  const [o] = await node("semaine", "Claude en échec")([{ error: { message: "401 - invalid x-api-key" } }],
                                                       { "Préparer la demande à Claude": sPrep });
  assert.match(o.text, /Plan de la semaine : Claude n'a pas répondu \(401 - invalid x-api-key\)/);
});

// ---- Flux « alerte d'erreur » ----

await test("Alerte d'erreur : flux, nœud, message et lien", async () => {
  const [o] = await node("erreur", "Composer l'alerte")([{
    execution: { id: "231", url: "https://n8n.example/execution/231", lastNodeExecuted: "Telegram : textes",
                 error: { message: "Bad Request: chat not found" }, mode: "webhook" },
    workflow: { id: "1", name: "Radar : contenu réactif" },
  }]);
  assert.match(o.text, /« Radar : contenu réactif » a échoué au nœud « Telegram : textes »/);
  assert.match(o.text, /chat not found/);
  assert.match(o.text, /execution\/231/);
  const [t] = await node("erreur", "Composer l'alerte")([{ trigger: { error: { message: "boom" } }, workflow: { name: "x" } }]);
  assert.match(t.text, /boom/);
});

for (const r of results) console.log(r.join(" — "));
const failed = results.filter((r) => r[0] !== "ok").length;
console.log(`${results.length - failed}/${results.length} réussis`);
process.exit(failed ? 1 : 0);
