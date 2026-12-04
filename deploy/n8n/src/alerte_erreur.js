// Compose l'alerte quand un flux du radar échoue (déclencheur « Error Trigger » de n8n).
const e = $input.first().json;
const flux = (e.workflow && e.workflow.name) || "inconnu";
const ex = e.execution || {};
const err = ex.error || (e.trigger && e.trigger.error) || {};
const noeud = ex.lastNodeExecuted || (err.node && err.node.name) || "inconnu";
const lignes = [
  `n8n : le flux « ${flux} » a échoué au nœud « ${noeud} ».`,
  `Erreur : ${String(err.message || err.description || "inconnue").slice(0, 300)}`,
];
if (ex.url) lignes.push(`Exécution : ${ex.url}`);
lignes.push("Rien n'a été publié. Relancez l'exécution depuis n8n une fois le problème réglé.");
return [{ json: { text: lignes.join("\n") } }];
