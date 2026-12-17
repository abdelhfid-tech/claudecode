// Mensurations et tailles conseillées.
// Table : tailles françaises femme (tours en cm), d'après le guide des tailles prêt-à-porter
// de La Redoute (https://www.laredoute.fr/sizeguide.aspx), cohérent avec la norme EN 13402-3.
// Chaque enseigne a son propre guide : la taille donnée ici est un point de départ.

export const TABLE_TAILLES = [
  { fr: 34, poitrine: [78, 82], taille: [60, 64], hanches: [86, 90] },
  { fr: 36, poitrine: [82, 86], taille: [64, 68], hanches: [90, 94] },
  { fr: 38, poitrine: [86, 90], taille: [68, 72], hanches: [94, 98] },
  { fr: 40, poitrine: [90, 94], taille: [72, 76], hanches: [98, 102] },
  { fr: 42, poitrine: [94, 98], taille: [76, 80], hanches: [102, 106] },
  { fr: 44, poitrine: [98, 102], taille: [80, 84], hanches: [106, 110] },
  { fr: 46, poitrine: [102, 106], taille: [84, 88], hanches: [110, 114] },
  { fr: 48, poitrine: [106, 110], taille: [88, 92], hanches: [114, 118] },
  { fr: 50, poitrine: [110, 116], taille: [92, 100], hanches: [118, 124] },
  { fr: 52, poitrine: [116, 122], taille: [100, 106], hanches: [124, 130] },
  { fr: 54, poitrine: [122, 128], taille: [106, 112], hanches: [130, 136] },
];

export const MESURES_VIDES = { hauteur: null, poitrine: null, taille: null, hanches: null, pointure: null };

export const CHAMPS = [
  { id: 'hauteur', nom: 'Ta taille (hauteur)', unite: 'cm', min: 140, max: 200, aide: 'Pieds nus, dos au mur.' },
  { id: 'poitrine', nom: 'Tour de poitrine', unite: 'cm', min: 70, max: 140, aide: 'Mètre ruban horizontal, sur la partie la plus forte, sans serrer.' },
  { id: 'taille', nom: 'Tour de taille', unite: 'cm', min: 50, max: 130, aide: 'Au creux de la taille, au-dessus du nombril.' },
  { id: 'hanches', nom: 'Tour de hanches', unite: 'cm', min: 75, max: 150, aide: 'Sur la partie la plus large des fesses, pieds joints.' },
  { id: 'pointure', nom: 'Pointure', unite: '', min: 34, max: 44, aide: 'Pointure européenne habituelle.' },
];

/** Taille française pour un tour donné : la première dont la borne haute couvre la mesure. */
function tailleDepuis(mesure, cle) {
  if (!mesure) return null;
  const ligne = TABLE_TAILLES.find(l => mesure <= l[cle][1]);
  return ligne ? ligne.fr : 'hors table';
}

const MESURES_UTILES = {
  haut: ['poitrine'],
  gilet: ['poitrine'],
  manteau: ['poitrine'],
  kimono: ['poitrine'],
  bas: ['taille', 'hanches'],
  robe: ['poitrine', 'taille', 'hanches'],
};

/**
 * Taille conseillée pour une pièce.
 * Renvoie null si l'info manque, sinon { taille, detail, alertes[] }.
 */
export function tailleConseillee(p, m) {
  if (!m) return null;
  if (p.categorie === 'accessoire') return { taille: 'Unique', detail: 'Taille unique', alertes: [] };
  if (p.categorie === 'chaussures') return m.pointure ? { taille: String(m.pointure), detail: 'Ta pointure habituelle', alertes: [] } : null;

  const utiles = MESURES_UTILES[p.categorie] ?? ['poitrine'];
  const parMesure = utiles.map(c => [c, tailleDepuis(m[c], c)]).filter(([, t]) => t !== null);
  if (!parMesure.length) return null;
  if (parMesure.some(([, t]) => t === 'hors table'))
    return { taille: '?', detail: 'Mesures hors du tableau standard : regarde le guide de l\'enseigne', alertes: [] };

  // On retient la plus grande : un vêtement trop juste se corrige moins bien qu'un peu d'aisance.
  let taille = Math.max(...parMesure.map(([, t]) => t));
  const alertes = [];
  const ecart = Math.max(...parMesure.map(([, t]) => t)) - Math.min(...parMesure.map(([, t]) => t));
  // Coupe ajustée et mesure en haut de fourchette : une taille au-dessus.
  if (p.coupe === 'ajustee') {
    const [c] = parMesure.find(([, t]) => t === taille);
    const ligne = TABLE_TAILLES.find(l => l.fr === taille);
    if (m[c] >= ligne[c][1] - 1 && taille < 54) { taille += 2; alertes.push('Coupe ajustée : une taille au-dessus pour l\'aisance'); }
  }
  if (p.coupe === 'ample' && ecart >= 4) alertes.push('Coupe ample : la plus petite des deux tailles peut aussi aller');
  if (ecart >= 4 && p.categorie === 'robe') alertes.push(`Haut et bas du corps sur des tailles différentes (${ecart / 2} tailles d'écart) : une robe ample ou portefeuille s'adapte mieux`);

  const noms = { poitrine: 'poitrine', taille: 'taille', hanches: 'hanches' };
  const detail = parMesure.map(([c, t]) => `${noms[c]} → ${t}`).join(', ');
  return { taille: String(taille), detail, alertes };
}

/** Avertissement de longueur selon la hauteur : les longueurs annoncées visent environ 1,65 m. */
export function alerteLongueur(p, m) {
  if (!m?.hauteur || !p.longueur || p.type === 'pantalon') return null;
  if (m.hauteur >= 174 && ['cheville', 'mollet'].includes(p.longueur))
    return `Tu mesures ${m.hauteur} cm : cette pièce risque de tomber plus haut que prévu, vérifie la longueur totale sur la fiche.`;
  if (m.hauteur <= 156 && p.longueur === 'cheville')
    return `Tu mesures ${m.hauteur} cm : la pièce peut toucher le sol, un ourlet sera peut-être nécessaire.`;
  return null;
}

export function mesuresCompletes(m) {
  return Boolean(m?.hauteur && m?.poitrine && m?.taille && m?.hanches);
}
