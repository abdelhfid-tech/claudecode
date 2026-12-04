// Avis du radar, avant tout appel à Claude : essai de liaison, santé des sources, relevés trop
// vieux, et « aucun brouillon depuis N jours ». Un incident déjà signalé n'est rappelé que tous
// les rappel_alerte_jours jours ; un incident réglé n'est plus cité.
const item = $input.first().json;
const s = item.settings;
const b = item.body;
if (!b || typeof b !== "object") return []; // formulaire « Tendance repérée » : rien à signaler
if (b.test) return [{ json: { text: "Liaison OK : le radar joint le flux « contenu réactif ». Aucun appel à Claude." } }];
if (!Array.isArray(b.candidates)) return [];
const jour = b.day || new Date().toISOString().slice(0, 10);
const etat = $getWorkflowStaticData("global");

const nom = (r) => nomSource(r.source);

// Contrat « Santé » : cadence, dernier_ok, jours_sans_releve, en_retard. Ancienne forme : taux de jours bons.
function sante(rows) {
  if (rows.some((r) => "en_retard" in r)) {
    return rows.filter((r) => r.en_retard).map((r) => ({
      cle: r.source,
      texte: r.dernier_ok
        ? `${nom(r)} : pas de relevé complet depuis ${r.jours_sans_releve ?? "?"} jours (dernier : ${r.dernier_ok})`
        : `${nom(r)} : aucun relevé complet sur la période`,
    }));
  }
  return rows.filter((r) => r.days_observed >= 3 && r.day_rate < 0.9)
    .map((r) => ({ cle: r.source, texte: `${nom(r)} : ${Math.round(r.day_rate * 100)} % de jours bons sur ${r.days_observed}` }));
}

const lignes = [];
if (s.alerte_sante) {
  const alertes = [...sante(Array.isArray(b.health) ? b.health : []),
    ...(b.avertissements || []).map((t) => ({ cle: t, texte: t }))];
  const cle = alertes.map((a) => a.cle).sort().join("|");
  const deja = etat.alerte && etat.alerte.cle === cle && jours(etat.alerte.jour, jour) < (s.rappel_alerte_jours || 3);
  if (!alertes.length) etat.alerte = null;
  else if (!deja) {
    lignes.push(...alertes.map((a) => "• " + a.texte));
    etat.alerte = { cle, jour };
  }
}

const reference = etat.dernier_brouillon || etat.debut || (etat.debut = jour);
const sans = jours(reference, jour);
const periode = s.silence_jours || 7;
if (sans >= periode && (!etat.dernier_silence || jours(etat.dernier_silence, jour) >= periode)) {
  lignes.push(`• aucun brouillon depuis ${sans} jours : Claude n'a rien retenu de transposable. Le radar tourne.`
    + " Une tendance repérée vous-même ? Formulaire « Tendance repérée ».");
  etat.dernier_silence = jour;
}
if (!lignes.length) return [];
return decouper("Radar : à surveiller\n" + lignes.join("\n")).map((text) => ({ json: { text } }));
