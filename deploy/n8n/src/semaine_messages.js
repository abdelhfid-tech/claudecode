// Messages écrits par le code à partir du plan du radar, sans IA : ils partent avant l'appel à Claude,
// donc même si Claude échoue. Lignes courtes, lisibles sur un téléphone, sans colonnes alignées.
// Accepte l'ancienne charge (le plan seul) et la nouvelle (champs facultatifs : alerte, resume,
// sante ou alertes_sante, messages).
const p = $input.first().json.body || {};
if (p.test) return [{ json: { text: "Liaison OK : le radar joint le flux « plan de la semaine ». Aucun appel à Claude." } }];

const liste = (x) => (Array.isArray(x) ? x : []);
const bloc = (titre, lignes) => (lignes.length ? [titre, ...lignes].join("\n") : "");
const nom = (x) => x.terme || x.concept || x.produit || "?";

// État du relevé : phrases du contrat « Santé » si le radar les envoie, sinon les lignes de santé.
function etatReleve() {
  if (Array.isArray(p.alertes_sante)) {
    return p.alertes_sante.length ? bloc("État du relevé :", p.alertes_sante.map((x) => "• " + x)) : "État du relevé : tout est à jour.";
  }
  if (Array.isArray(p.sante) && p.sante.some((r) => "en_retard" in r)) {
    const retard = p.sante.filter((r) => r.en_retard);
    return retard.length
      ? bloc("État du relevé :", retard.map((r) => `• ${nomSource(r.source)} : pas de relevé complet depuis ${r.jours_sans_releve ?? "?"} jours`))
      : "État du relevé : tout est à jour.";
  }
  return "";
}

function changements(c) {
  if (!c || typeof c !== "object") return [];
  const sens = (x, mot) => {
    const fes = x.avant !== x.maintenant ? `Fès ${x.avant} → ${x.maintenant}` : "";
    const maroc = x.maroc_avant !== undefined && x.maroc_avant !== x.maroc_maintenant ? `Maroc ${x.maroc_avant} → ${x.maroc_maintenant}` : "";
    return `• ${mot} ${nom(x)} : ${[fes, maroc].filter(Boolean).join(", ") || "variation"}`;
  };
  return [...liste(c.monte).map((x) => sens(x, "monte :")), ...liste(c.baisse).map((x) => sens(x, "baisse :"))];
}

function vueEnsemble(v) {
  if (!v || typeof v !== "object") return "";
  const trois = (xs, f) => liste(xs).slice(0, 3).map(f).join(" ; ");
  const lignes = [
    ["Tendances venues d'ailleurs", trois(v.tendances, (t) => t.titre)],
    ["Apps fortes ailleurs, absentes ici", trois(v.apps_absentes, (a) => `${a.app} (${a.origine})`)],
    ["Installé à Casablanca, pas encore à Fès", trois(v.produits_casablanca_avant_fes, (x) => x.produit)],
    ["Tendances de Casablanca pas encore à Fès", trois(v.casablanca_vers_fes, (x) => x.sujet)],
    ["Initiatives pour la France", trois(v.initiatives_france, (x) => x.initiative)],
    ["Initiatives pour le Maroc", trois(v.initiatives_maroc, (x) => x.initiative)],
    ["Sources sans relevé", liste(v.erreurs).join(" ; ")],
  ].filter(([, t]) => t).map(([titre, t]) => `• ${titre} : ${t}`);
  return bloc("Vue d'ensemble du radar (brute, sans IA) :", lignes);
}

const messages = [];
if (p.resume) messages.push(...decouper("Résumé de l'agent du lundi\n\n" + p.resume));

if (liste(p.messages).length) {
  // Messages déjà composés par le radar (radar complet, état du relevé et alerte compris) : envoyés tels
  // quels, même sans relevé de l'assortiment.
  messages.push(...p.messages.flatMap((m) => decouper(m)));
} else if (!p.releve) {
  messages.push(...assembler([
    `Plan de la semaine${p.semaine_du ? " du " + p.semaine_du : ""} : pas de relevé de l'assortiment.`,
    p.alerte || p.message || "La collecte du lundi n'a pas tourné, ou elle a échoué.",
    "À faire sur le serveur : radar-run collect --cadence weekly, puis radar-run semaine --post.",
    etatReleve(),
  ]));
} else {
  messages.push(...assembler([
    `Plan de la semaine du ${p.semaine_du} (relevé du ${p.releve})` + (p.alerte ? `\nAttention : ${p.alerte}` : ""),
    bloc("Saisons :", liste(p.saisons).map((x) => `• ${x.label} : ${x.statut}` + (x.action ? `. ${x.action}` : ""))),
    bloc("À pousser cette semaine :", liste(p.a_pousser).map((x) => `• ${nom(x)} : ${x.pourquoi || ""}`)),
    bloc("En rayon :", liste(p.magasin).map((x) => `• ${nom(x)} (${x.famille}) : ${x.fes} à Fès`)),
    bloc("À annoncer d'abord en ligne :", liste(p.en_ligne).map((x) => `• ${nom(x)} : ${x.fes} à Fès, ${x.maroc} au Maroc`)),
    bloc("Changements depuis le dernier relevé :", changements(p.changements)),
    bloc("Points de vigilance :", liste(p.alertes).map((x) => "• " + x)),
  ]));
  messages.push(...assembler([
    bloc("Professionnels à démarcher :", liste(p.pros).map((x) => `• ${x.secteur} (${x.niveau}) : coffret ${x.coffret}`)),
    p.cadeau_entreprise ? `Cadeau d'entreprise à Fès : ${p.cadeau_entreprise}` : "",
    bloc("Cherché à Fès, hors rayon :", liste(p.hors_rayon).map((x) => `• ${nom(x)} : ${x.fes} à Fès`
      + (liste(x.risques).length ? ` (${x.risques.join(", ")})` : ""))),
    vueEnsemble(p.vision),
    etatReleve(),
  ]));
}
return messages.map((text) => ({ json: { text } }));
