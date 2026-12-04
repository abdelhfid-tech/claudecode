// Suivi de la réponse de Claude : prévient si Claude refuse ou répond de façon illisible, et note le
// jour du dernier brouillon (le nœud « Alerte santé » dit quand il n'y en a plus depuis longtemps).
const res = $input.first().json;
const prep = $("Préparer la demande à Claude").first().json;
const jour = prep.day || new Date().toISOString().slice(0, 10);
if (res.stop_reason === "refusal") {
  return [{ json: { text: "Contenu réactif : Claude a refusé la demande du jour. Aucun brouillon aujourd'hui." } }];
}
const brut = (res.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
let out;
try {
  out = JSON.parse(brut);
} catch (e) {
  return [{ json: { text: `Contenu réactif : réponse de Claude illisible (fin : ${res.stop_reason || "inconnue"}). `
    + "Aucun brouillon aujourd'hui. Le détail est dans l'exécution n8n." } }];
}
if (out.choice && out.draft && out.draft.format !== "aucun") $getWorkflowStaticData("global").dernier_brouillon = jour;
return [];
