// Lit la réponse de Claude ; ne continue que si un brouillon a été rédigé.
// Rend UN élément : l'en-tête (tendance, pourquoi, angle, « À vérifier », mention IA) et la liste des
// textes, chacun entier. Rien n'est coupé : le nœud « Découper » envoie un message par texte.
const res = $input.first().json;
const prep = $("Préparer la demande à Claude").first().json;
if (res.stop_reason === "refusal") return [];
const brut = (res.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
let out;
try {
  out = JSON.parse(brut);
} catch (e) {
  return [];
}
if (!out.choice || !out.draft || out.draft.format === "aucun") return [];
const c = prep.candidates.find((x) => x.id === out.choice) || { title: out.choice, kind: "?" };
const d = out.draft;
const modele = res.model ? ` (rédigé par ${res.model})` : "";

const textes = [
  `Brouillon : ${c.title}\n\n— Français —\n${d.post_fr}`,
  `— Darija (latin) —\n${d.post_ary_latin}`,
  `— Darija (arabe) —\n${d.post_ary_arabe}`,
];
if (d.video_script) textes.push(`— Script vidéo (à filmer vous-même) —\n${d.video_script}`);

// Ce qui ne doit jamais disparaître de l'en-tête : la liste « À vérifier » et la mention IA.
const verifier = (d.check_before_posting || []).map((x) => "• " + x);
const ia = d.ai_generated_visuals ? "Visuels générés par IA proposés : étiquette « contenu généré par IA » obligatoire." : "";
let fixe = [verifier.length ? ["À vérifier avant publication :", ...verifier].join("\n") : "", ia].filter(Boolean).join("\n\n");
if (fixe.length > 2500) { // liste très longue : elle part entière dans les textes, l'en-tête y renvoie
  textes.push(fixe);
  fixe = ["À vérifier avant publication : voir la liste juste au-dessus.", ia].filter(Boolean).join("\n\n");
}
let tete = [
  `Brouillon du radar (${prep.source}) : ${d.format}${modele}`,
  `Tendance : ${c.title} [${c.kind}]`,
  `Pourquoi : ${out.reason}`,
  `Angle : ${d.angle}`,
  ...(d.hashtags && d.hashtags.length ? [`Hashtags : ${d.hashtags.join(" ")}`] : []),
].join("\n");
const place = 3300 - fixe.length; // l'en-tête reçoit encore le lien du formulaire
if (tete.length > place) tete = tete.slice(0, place) + " […]";
const entete = fixe ? `${tete}\n\n${fixe}` : tete;

return [{ json: { candidate: c, draft: d, reason: out.reason, entete, textes } }];
