// Recherche mot par mot : chaque mot tapé doit se retrouver dans la pièce,
// accords (noire = noir, longues = long), accents et synonymes compris.

const SYNONYMES = {
  cardigan: ['gilet'], gilet: ['cardigan'], veste: ['manteau', 'blazer', 'trench'], blazer: ['veste'],
  abaya: ['jilbab'], jilbab: ['abaya'], tailleur: ['blazer', 'pinces'], soiree: ['fete', 'ceremonie', 'satin'],
  habille: ['elegant', 'chic', 'satin'], chic: ['elegant', 'habille'], mariage: ['ceremonie', 'fete'], pantalon: ['jean', 'palazzo', 'legging'], jean: ['denim'],
  tunique: ['haut'], top: ['haut'], blouse: ['chemise', 'haut'], chemisier: ['chemise', 'blouse'], tshirt: ['tee', 'haut'],
  pull: ['maille'], sweat: ['hoodie', 'molleton'], hoodie: ['sweat'], foulard: ['echarpe', 'hijab'], hijab: ['foulard'], echarpe: ['foulard'],
  sac: ['besace', 'cabas', 'pochette'], chaussure: ['basket', 'mocassin', 'bottine', 'ballerine'],
  basket: ['sneaker', 'running'], maxi: ['long'], marine: ['bleu'], beige: ['sable', 'ecru', 'creme'], sable: ['beige'],
  bordeaux: ['prune', 'lie'], kaki: ['olive'], maillot: ['burkini'], burkini: ['maillot'], sport: ['ensemble', 'running'],
};

const sansAccents = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Racine simple : minuscules, sans accents, sans pluriel ni féminin (noires → noir). */
export function racine(mot) {
  let m = sansAccents(mot.toLowerCase()).replace(/[^a-z0-9]/g, '');
  if (m.length > 3) m = m.replace(/(s|x)$/, '');
  if (m.length > 4) m = m.replace(/(e)$/, '');
  if (m.length > 4 && m.endsWith('ll')) m = m.slice(0, -1); // pareille → pareil
  if (m.length > 4 && m.endsWith('gu')) m = m.slice(0, -1);  // longue → long
  return m;
}
const SYN = Object.fromEntries(Object.entries(SYNONYMES).map(([k, v]) => [racine(k), v.map(racine)]));
SYN.long = [...(SYN.long ?? []), 'maxi'];
const mots = t => sansAccents(String(t ?? '').toLowerCase()).split(/[^a-z0-9]+/).filter(Boolean).map(racine).filter(m => m.length >= 2);
const MOTS_VIDES = new Set(['de', 'du', 'la', 'le', 'les', 'en', 'et', 'un', 'une', 'des', 'pour', 'avec', 'a']);

export function correspond(p, requete, extra = '') {
  const q = mots(requete).filter(m => !MOTS_VIDES.has(m));
  if (!q.length) return true;
  const botte = new Set(mots(`${p.nom} ${p.type ?? ''} ${p.couleur?.nom ?? ''} ${p.matiere ?? ''} ${p.enseigne ?? ''} ${extra}`));
  const trouve = m => botte.has(m) || [...botte].some(b => b.length >= 4 && m.length >= 4 && (b.startsWith(m) || m.startsWith(b)));
  return q.every(m => trouve(m) || (SYN[m] ?? []).some(trouve));
}
