// Règles de contexte : occasion, saison, teint (bijoux or ou argent), coupes particulières,
// pièces refusées et tailles disponibles. Chaque règle dit si une pièce entre ou non,
// et donne un petit bonus de note ; les refus sont nommés pour pouvoir les expliquer.

import { hexVersHsl, estNeutre } from './couleurs.js';

// ——— Occasions ———
// `tag` : étiquette des produits (quotidien, travail, fete, sport, plage) qui compte comme adaptée.
export const OCCASIONS = [
  { id: 'quotidien', nom: 'Tous les jours', tag: 'quotidien' },
  { id: 'travail', nom: 'Travail', tag: 'travail' },
  { id: 'entretien', nom: 'Entretien', tag: 'travail' },
  { id: 'ceremonie', nom: 'Mariage, cérémonie', tag: 'fete' },
  { id: 'famille', nom: 'Fête de famille', tag: 'fete' },
  { id: 'vacances', nom: 'Vacances', tag: 'quotidien' },
  { id: 'sport', nom: 'Sport', tag: 'sport' },
  { id: 'piscine', nom: 'Piscine, plage', tag: 'plage' },
];
const ANCIENNES = { fete: 'ceremonie' }; // préférences enregistrées avant ce découpage
export const occasionValide = id => (OCCASIONS.some(o => o.id === id) ? id : ANCIENNES[id] ?? 'quotidien');
export const tagOccasion = id => OCCASIONS.find(o => o.id === occasionValide(id)).tag;

const texte = p => `${p.nom ?? ''} ${p.type ?? ''} ${p.matiere ?? ''}`.toLowerCase();
const DECONTRACTE = /\bjean\b|denim|legging|jogging|sweat|tee-shirt|t-shirt|basket|cabas|toile|jersey/;
const CORPS = ['robe', 'haut', 'bas', 'gilet', 'manteau', 'kimono', 'ensemble', 'maillot'];

/** La pièce convient-elle à l'occasion ? Renvoie null si oui, sinon la raison. */
export function refusOccasion(p, occasionId) {
  const occ = occasionValide(occasionId);
  const t = texte(p);
  const sport = (p.occasions ?? []).includes('sport'), plage = (p.occasions ?? []).includes('plage');
  if (occ === 'sport') return sport || p.categorie === 'chaussures' && /basket|running/.test(t) ? null : 'pas une tenue de sport';
  if (occ === 'piscine') return plage ? null : 'pas pour la plage';
  if (sport || plage || p.categorie === 'maillot' || (p.categorie === 'ensemble' && /sport/.test(p.type ?? ''))) return 'tenue de sport ou de plage';
  if (occ === 'ceremonie' || occ === 'famille') {
    if (DECONTRACTE.test(t)) return 'trop décontracté pour une fête';
    const fete = (p.occasions ?? []).includes('fete');
    // Pour une cérémonie, la pièce principale (robe, abaya) doit être une pièce de fête ; le reste au moins élégant.
    if (occ === 'ceremonie' && ['robe', 'abaya'].includes(p.categorie) && !fete) return 'robe de jour, pas de cérémonie';
    if (occ === 'ceremonie' && CORPS.includes(p.categorie) && !fete && !(p.styles ?? []).includes('elegant'))
      return 'pas assez habillé pour une cérémonie';
  }
  if (occ === 'entretien') {
    if (DECONTRACTE.test(t)) return 'trop décontracté pour un entretien';
    if ((p.styles ?? []).includes('colore') && !(p.styles ?? []).includes('sobre')) return 'trop voyant pour un entretien';
  }
  if (occ === 'travail' && /legging|jogging/.test(t)) return 'trop décontracté pour le travail';
  return null;
}

// ——— Saison ———
export const SAISONS = { hiver: 'Hiver', printemps: 'Printemps', ete: 'Été', automne: 'Automne' };
/** Saison retenue : celle qu'elle a choisie (événement, voyage), sinon celle du jour. */
export const saisonPour = (prefs, date) => (SAISONS[prefs?.saison] ? prefs.saison : saisonDe(date));
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
/** « en août », « il fera chaud », « cet hiver » → saison ; '' si rien. */
export function saisonDepuisTexte(t = '') {
  const m = MOIS.findIndex(x => new RegExp(`(?<![a-zà-ÿ])${x}(?![a-zà-ÿ])`).test(t));
  if (m >= 0) return saisonDe(new Date(2026, m, 15));
  if (/canicule|il fera chaud|fait chaud|chaleur|(?<![a-zà-ÿ])été(?![a-zà-ÿ])|soleil/.test(t)) return 'ete';
  if (/il fera froid|fait froid|(?<![a-zà-ÿ])neige|(?<![a-zà-ÿ])hiver(?![a-zà-ÿ])|grand froid/.test(t)) return 'hiver';
  if (/printemps/.test(t)) return 'printemps';
  if (/automne/.test(t)) return 'automne';
  return '';
}
export function saisonDe(date = new Date()) {
  const m = date.getMonth();
  return m <= 1 || m === 11 ? 'hiver' : m <= 4 ? 'printemps' : m <= 7 ? 'ete' : 'automne';
}
const LEGER = /\blin\b|voile|sandale|mousseline/;
const CHAUD = /laine|molleton|velours|doudoune|polaire|manteau|maille|côtelé|\bpull\b|cachemire|bottine/;
/** Refus de saison (lin en hiver, laine en été), ou null. */
export function refusSaison(p, saison) {
  const t = texte(p);
  if (saison === 'hiver' && LEGER.test(t) && p.categorie !== 'accessoire') return 'trop léger pour l\'hiver';
  if (saison === 'ete' && (CHAUD.test(t) || p.categorie === 'manteau')) return 'trop chaud pour l\'été';
  return null;
}
/** Bonus de saison pour une tenue : un manteau en hiver, du lin en été. */
export function bonusSaison(pieces, saison) {
  if (saison === 'hiver') return pieces.some(p => p.categorie === 'manteau') ? 0.12 : pieces.some(p => p.categorie === 'gilet') ? 0.05 : 0;
  if (saison === 'automne') return pieces.some(p => ['manteau', 'gilet'].includes(p.categorie)) ? 0.06 : 0;
  if (saison === 'ete') return pieces.some(p => /\blin\b|coton/.test(texte(p))) ? 0.05 : 0;
  return 0;
}

// ——— Teint : bijoux or (tons chauds) ou argent (tons froids) ———
export function affiniteTeint(hex, metal) {
  if (!metal || estNeutre(hex)) return 0;
  const { h } = hexVersHsl(hex);
  const chaud = h <= 75 || h >= 345, froid = h >= 160 && h < 345;
  if (metal === 'or') return chaud ? 1 : froid ? -0.5 : 0;
  if (metal === 'argent') return froid ? 1 : chaud ? -0.5 : 0;
  return 0;
}
export function bonusTeint(pieces, metal) {
  if (!metal) return 0;
  const doree = pieces.some(p => /doré/i.test(p.couleur?.nom ?? '')), argentee = pieces.some(p => /argent/i.test(p.couleur?.nom ?? ''));
  const accent = (metal === 'or' && doree) || (metal === 'argent' && argentee) ? 0.03 : 0;
  return (pieces.reduce((s, p) => s + affiniteTeint(p.couleur.hex, metal), 0) / pieces.length) * 0.08 + accent;
}

// ——— Coupes particulières, choisies par elle : grossesse, allaitement ———
export const COUPES = [
  { id: 'grossesse', nom: 'Coupes grossesse', aide: 'Coupes amples ou spéciales grossesse, pas de bas à ceinture rigide.' },
  { id: 'allaitement', nom: 'Coupes allaitement', aide: 'Ouverture facile devant : chemise, portefeuille, boutonnée.' },
];
const OUVERTURE = /chemise|portefeuille|boutonn|cache-c(?:œ|oe)ur|allaitement|kimono|gilet/;
export function refusCoupes(p, coupes = []) {
  if (coupes.includes('grossesse')) {
    if (p.categorie === 'bas' && (/\bjean\b|denim|pinces/.test(texte(p)) || p.coupe === 'ajustee') && !(p.coupes ?? []).includes('grossesse')) return 'ceinture rigide (grossesse)';
    if (['robe', 'haut'].includes(p.categorie) && p.coupe === 'ajustee' && !(p.coupes ?? []).includes('grossesse')) return 'coupe ajustée (grossesse)';
  }
  return null;
}
export function bonusCoupes(pieces, coupes = []) {
  let b = 0;
  if (coupes.includes('grossesse')) b += pieces.filter(p => (p.coupes ?? []).includes('grossesse') || p.coupe === 'ample').length / pieces.length * 0.08;
  if (coupes.includes('allaitement')) {
    const dessus = pieces.find(p => ['robe', 'haut'].includes(p.categorie));
    if (dessus && ((dessus.coupes ?? []).includes('allaitement') || OUVERTURE.test(texte(dessus)))) b += 0.08;
  }
  return b;
}

// ——— Pièces refusées (« pas de legging », « sans jean ») ———
export const refusExclusions = (p, exclusions = []) =>
  exclusions.find(mot => new RegExp(`(?<![a-zà-ÿ])${mot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?(?![a-zà-ÿ])`).test(texte(p))) ? 'pièce que tu ne portes pas' : null;

// ——— Tailles disponibles (sources réelles) ———
const LETTRES = { XXS: 32, XS: 34, S: 36, M: 38, L: 40, XL: 42, XXL: 44, '2XL': 44, '3XL': 46, XXXL: 46, '4XL': 48, '5XL': 50, '6XL': 52 };
const enFr = v => (/^\d+$/.test(v) ? Number(v) : LETTRES[v.toUpperCase()] ?? null);
/** Lit « Du 36 au 41 », « Tailles XS à 4XL », « du M au XL », « jusqu'au 54 » dans un titre. */
export function taillesDepuisTexte(t = '') {
  const s = t.replace(/\s+/g, ' ');
  let m = s.match(/(?:du|tailles?|taille)\s+(\d{2}|[2-6]?X{0,3}[SML]|[2-6]XL)\s*(?:au|à|-)\s*(\d{2}|[2-6]?X{0,3}[SML]|[2-6]XL)\b/i);
  if (m) { const min = enFr(m[1]), max = enFr(m[2]); if (min && max && min <= max) return { min, max }; }
  m = s.match(/jusqu['’]au\s+(\d{2}|[2-6]XL|X{1,3}L)\b/i);
  if (m && enFr(m[1])) return { min: null, max: enFr(m[1]) };
  return null;
}
/** Hors de sa taille ? (taille FR, ou pointure pour les chaussures) — null si on ne sait pas. */
export function refusTaille(p, taille, pointure) {
  if (!p.tailles) return null;
  const v = p.categorie === 'chaussures' ? pointure : ['accessoire'].includes(p.categorie) ? null : taille;
  if (!v) return null;
  if ((p.tailles.min && v < p.tailles.min) || (p.tailles.max && v > p.tailles.max)) return 'pas dans ta taille';
  return null;
}
