// Lit la réponse de Claude et compose les brouillons du lundi, en plusieurs messages de moins de
// 3 500 caractères : rien n'est coupé, et « À vérifier » arrive toujours, avec le dernier message.
const res = $input.first().json;
const plan = $("Préparer la demande à Claude").first().json.plan;
const sansBrouillon = "Le plan du radar vous a été envoyé plus haut, sans brouillons.";
if (res.stop_reason === "refusal") {
  return [{ json: { text: `Plan de la semaine : Claude a refusé la demande. ${sansBrouillon}` } }];
}
const brut = (res.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
let o;
try {
  o = JSON.parse(brut);
} catch (e) {
  return [{ json: { text: `Plan de la semaine : réponse de Claude illisible (fin : ${res.stop_reason || "inconnue"}). `
    + `${sansBrouillon} Le détail est dans l'exécution n8n.` } }];
}
const lignes = (...xs) => xs.filter((x) => x && String(x).trim()).join("\n");
const ig = o.instagram || {};
const pros = o.message_pros || {};
const saison = o.saison || {};
const vue = o.vue_ensemble || {};
const verifier = (o.a_verifier || []).map((x) => "• " + x);

const messages = [
  ...assembler([
    `Brouillons de la semaine du ${plan.semaine_du}`,
    "— Statuts WhatsApp —",
    ...(o.statuts || []).map((x) => lignes(`[${x.produit}]`, x.fr, x.ary_latin, x.ary_arabe)),
  ]),
  ...assembler([
    lignes("— Instagram —", ig.fr, ig.ary_latin, ig.idee_photo && `Photo : ${ig.idee_photo}`),
    lignes(`— Message aux pros (${pros.secteur || "?"}, coffret ${pros.coffret || "?"}) —`, pros.fr, pros.ary_arabe),
  ]),
  ...assembler([
    saison.titre ? `Cette semaine : ${saison.titre}. ${saison.action || ""}` : "",
    lignes("— Vue d'ensemble —", vue.idee_contenu && `Contenu : ${vue.idee_contenu}`,
      vue.initiative && `Initiative à tester : ${vue.initiative}`, vue.pourquoi),
    verifier.length ? lignes("À vérifier avant publication :", ...verifier) : "",
    "Rien n'est publié : relisez, corrigez, publiez vous-même.",
  ]),
];
return messages.map((text) => ({ json: { text } }));
