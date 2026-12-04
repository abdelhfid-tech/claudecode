// Claude n'a pas répondu, même après un second essai (clé refusée, service saturé, délai dépassé) :
// un message le dit au lieu de se taire.
const e = $input.first().json.error;
const raison = String(typeof e === "string" ? e : (e && (e.message || e.description)) || "erreur inconnue").slice(0, 200);
const prep = $("Préparer la demande à Claude").first().json;
if (prep.plan) {
  return [{ json: { text: `Plan de la semaine : Claude n'a pas répondu (${raison}). `
    + "Le plan du radar vous a été envoyé plus haut, sans brouillons. Rien n'est publié." } }];
}
const noms = (prep.candidates || []).slice(0, 8).map((c) => "• " + c.title);
const lignes = [`Contenu réactif : Claude n'a pas répondu (${raison}). Aucun brouillon aujourd'hui.`];
if (noms.length) lignes.push("", "Candidats du jour, à regarder vous-même :", ...noms);
return [{ json: { text: lignes.join("\n") } }];
