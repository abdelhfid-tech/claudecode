// Livraison et état (neuf / occasion).
// Chaque produit porte `livraison: { options: [{ mode, prix, min, max }], gratuitDes, texte }`
// (délais en jours ouvrés, prix en euros ; null quand la source ne le dit pas)
// et `etat: 'neuf' | 'occasion'`.

export const MODES = [
  { id: 'domicile', nom: 'À domicile' },
  { id: 'relais', nom: 'Point relais' },
  { id: 'magasin', nom: 'Retrait en magasin' },
  { id: 'express', nom: 'Express' },
];
export const DELAIS = [
  { jours: 0, nom: 'Peu importe' },
  { jours: 2, nom: 'Sous 2 jours' },
  { jours: 4, nom: 'Sous 4 jours' },
  { jours: 7, nom: 'Sous une semaine' },
];
export const ETATS = [
  { id: 'tous', nom: 'Neuf et occasion' },
  { id: 'neuf', nom: 'Neuf seulement' },
  { id: 'occasion', nom: 'Occasion seulement' },
];
export const nomMode = id => MODES.find(m => m.id === id)?.nom ?? id;

const OCCASION = /d['’]occasion|seconde main|reconditionn|vintage|pre-?owned|\bused\b|très bon état|bon état/i;
export const etatDepuisTexte = texte => (OCCASION.test(texte) ? 'occasion' : 'neuf');

const euro = s => Number(String(s).replace(',', '.'));

/** Lit un texte de livraison libre (« Livraison gratuite », « + 4,99 € de port », « livré demain »…). */
export function lireLivraison(texte = '') {
  const t = texte.toLowerCase();
  let prix = null;
  if (/livraison (offerte|gratuite)|port (offert|gratuit|inclus)|fdp (offerts?|inclus)|livr[ée]e?s? (gratuitement|offert)|free (next-day )?(delivery|shipping)|(?<![a-zà-ÿ])livr[ée]e?s?(?![a-zà-ÿ])(?! en| sous| demain)/.test(t)) prix = 0;
  const m = t.match(/(?:livraison|port|fdp|frais de port|delivery|shipping)[^\d€]{0,20}(\d+(?:[.,]\d{1,2})?)\s?€|(\d+(?:[.,]\d{1,2})?)\s?€\s?(?:de )?(?:frais de )?(?:livraison|port|fdp)/);
  if (m) prix = euro(m[1] ?? m[2]);

  let min = null, max = null;
  const plage = t.match(/(\d+)\s?(?:à|-|–)\s?(\d+)\s?jours?/);
  const sous = t.match(/(?:sous|en)\s(\d+)\s?(?:jours?|j\b|h)/);
  if (/demain|next-day|24\s?h/.test(t)) { min = 1; max = 1; }
  else if (/48\s?h/.test(t)) { min = 1; max = 2; }
  else if (plage) { min = +plage[1]; max = +plage[2]; }
  else if (sous) { min = 1; max = +sous[1]; }

  const modes = [];
  if (/relais|mondial relay|relay|locker|consigne/.test(t)) modes.push('relais');
  if (/retrait|click (?:&|and) collect|en magasin/.test(t)) modes.push('magasin');
  if (/express|chronopost|demain|next-day|24\s?h/.test(t)) modes.push('express');
  if (!modes.length || modes.includes('express') || /domicile|colissimo/.test(t)) modes.unshift('domicile');

  const options = modes.map(mode => ({ mode, prix: mode === 'magasin' ? 0 : prix, min, max }));
  return { options, gratuitDes: null, texte: texte.trim() || null };
}

// Délai plus prix : on prend l'option la moins chère qui tient dans le délai et les modes voulus.
export function meilleureOption(produit, prefs) {
  const l = prefs.livraison ?? {};
  const modes = l.modes?.length ? l.modes : MODES.map(m => m.id);
  const options = (produit.livraison?.options ?? []).filter(o => modes.includes(o.mode));
  if (!produit.livraison?.options?.length) return { mode: null, prix: null, min: null, max: null, inconnu: true };
  const dansDelai = options.filter(o => !l.delaiMax || o.max == null || o.max <= l.delaiMax);
  if (!dansDelai.length) return null;
  return dansDelai.sort((a, b) => (a.prix ?? 99) - (b.prix ?? 99) || (a.max ?? 99) - (b.max ?? 99))[0];
}

/** La pièce respecte-t-elle les choix livraison et état ? */
export function pieceLivrable(produit, prefs) {
  const e = prefs.etatProduit ?? 'tous';
  if (e !== 'tous' && (produit.etat ?? 'neuf') !== e) return false;
  return meilleureOption(produit, prefs) !== null;
}

/**
 * Livraison d'une tenue : un envoi par enseigne, frais offerts au-delà du seuil de l'enseigne.
 * Renvoie { frais, min, max, envois: [{ enseigne, mode, prix, min, max }], inconnus }.
 */
export function livraisonTenue(pieces, prefs) {
  const parEnseigne = new Map();
  for (const p of pieces) {
    const e = parEnseigne.get(p.enseigne) ?? { enseigne: p.enseigne, pieces: [], sousTotal: 0 };
    e.pieces.push(p); e.sousTotal += p.prix;
    parEnseigne.set(p.enseigne, e);
  }
  let frais = 0, min = 0, max = 0, inconnus = 0;
  const envois = [];
  for (const e of parEnseigne.values()) {
    const o = meilleureOption(e.pieces[0], prefs) ?? { inconnu: true };
    const seuil = e.pieces[0].livraison?.gratuitDes;
    const prix = o.prix == null ? null : seuil != null && e.sousTotal >= seuil ? 0 : o.prix;
    if (prix == null || o.max == null) inconnus++;
    frais += prix ?? 0;
    min = Math.max(min, o.min ?? 0); max = Math.max(max, o.max ?? 0);
    envois.push({ enseigne: e.enseigne, mode: o.mode, prix, min: o.min, max: o.max });
  }
  return { frais: Math.round(frais * 100) / 100, min: min || null, max: max || null, envois, inconnus };
}

/** Date estimée d'arrivée, en jours ouvrés (lundi à vendredi). */
export function dateDansJoursOuvres(jours, depuis = new Date()) {
  const d = new Date(depuis);
  let reste = jours;
  while (reste > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) reste--;
  }
  return d;
}

export function texteDelai(min, max, depuis = new Date()) {
  if (!max) return 'délai non communiqué';
  const f = d => d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const a = dateDansJoursOuvres(min || max, depuis), b = dateDansJoursOuvres(max, depuis);
  return min && min !== max ? `entre le ${f(a)} et le ${f(b)}` : `le ${f(b)}`;
}
