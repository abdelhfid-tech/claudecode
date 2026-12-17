// Profils de style et règles de couverture.
// Aucun profil ne fait référence à une religion : ce sont des goûts vestimentaires.

export const PROFILS = [
  { id: 'sobre', nom: 'Sobre', resume: 'Neutres, lignes nettes, peu de motifs', couverture: 'couvrant', bonusNeutres: 0.12 },
  { id: 'pudique', nom: 'Pudique', resume: 'Très couvrant, coupes amples, discret', couverture: 'tres-couvrant', bonusNeutres: 0.06 },
  { id: 'elegant', nom: 'Élégant', resume: 'Matières fluides, tons profonds, allure soignée', couverture: 'couvrant', bonusNeutres: 0 },
  { id: 'decontracte', nom: 'Décontracté', resume: 'Confort, maille, couleurs douces', couverture: 'couvrant', bonusNeutres: 0 },
  { id: 'colore', nom: 'Coloré', resume: 'Couleurs franches, accords audacieux', couverture: 'couvrant', bonusNeutres: -0.1 },
  { id: 'urbain', nom: 'Urbain', resume: 'Sweat long, pantalon large, baskets', couverture: 'couvrant', bonusNeutres: 0.04 },
];

export const COUVERTURES = [
  { id: 'couvrant', nom: 'Couvrant', detail: 'Manches 3/4 minimum, jupes et robes sous le genou' },
  { id: 'tres-couvrant', nom: 'Très couvrant', detail: 'Manches longues, longueur cheville, coupes amples' },
];

import { OCCASIONS, tagOccasion } from './contexte.js';
export { OCCASIONS };

// Pièces « corps entier » : robe, abaya, ensemble de sport, maillot couvrant.
const ENTIER = ['robe', 'abaya', 'ensemble', 'maillot'];

const ORDRE_LONGUEUR = ['hanche', 'cuisse', 'genou', 'mollet', 'cheville'];
const rangLongueur = l => ORDRE_LONGUEUR.indexOf(l);
const ORDRE_MANCHES = ['sans', 'courtes', '3/4', 'longues'];
const rangManches = m => ORDRE_MANCHES.indexOf(m);

const EXIGENCES = {
  'couvrant': { manches: '3/4', longueurBas: 'mollet', hautSurPantalon: 'hanche', ajusteInterdit: false },
  'tres-couvrant': { manches: 'longues', longueurBas: 'cheville', hautSurPantalon: 'cuisse', ajusteInterdit: true },
};

/** Une pièce seule peut-elle entrer dans une tenue à ce niveau ? (filtre de recherche) */
export function pieceAcceptable(p, couverture) {
  const ex = EXIGENCES[couverture];
  if (p.opaque === false) return false;
  if (p.categorie === 'accessoire' || p.categorie === 'chaussures') return true;
  if (ex.ajusteInterdit && p.coupe === 'ajustee') return false;
  // Très couvrant : pas de fente sur une robe, une abaya ou un bas.
  if (ex.ajusteInterdit && p.fendue && (ENTIER.includes(p.categorie) || p.categorie === 'bas')) return false;
  if (ENTIER.includes(p.categorie)) return rangLongueur(p.longueur) >= rangLongueur(ex.longueurBas);
  if (p.categorie === 'bas') return p.type === 'pantalon' || rangLongueur(p.longueur) >= rangLongueur(ex.longueurBas);
  return true; // hauts et couches : jugés dans la tenue complète
}

/**
 * Vérifie qu'une tenue complète respecte le niveau de couverture.
 * Renvoie { ok, raisons[] } ; les raisons servent à expliquer un refus.
 */
export function tenueConforme(pieces, couverture) {
  const ex = EXIGENCES[couverture];
  const raisons = [];
  const corps = pieces.filter(p => !['accessoire', 'chaussures'].includes(p.categorie));
  if (corps.some(p => p.opaque === false)) raisons.push('une pièce est transparente');

  // Manches : la couche la plus externe à manches compte.
  const couche = corps.find(p => ['manteau', 'gilet', 'kimono'].includes(p.categorie));
  const dessous = corps.find(p => [...ENTIER, 'haut'].includes(p.categorie));
  const manches = Math.max(rangManches(couche?.manches ?? 'sans'), rangManches(dessous?.manches ?? 'sans'));
  if (manches < rangManches(ex.manches)) raisons.push(`manches ${ex.manches} demandées`);

  // Longueur du bas de la silhouette.
  const robe = corps.find(p => ENTIER.includes(p.categorie));
  const bas = corps.find(p => p.categorie === 'bas');
  if (robe) {
    if (rangLongueur(robe.longueur) < rangLongueur(ex.longueurBas)) raisons.push(`robe trop courte (${ex.longueurBas} demandé)`);
  } else if (bas) {
    if (bas.type !== 'pantalon' && rangLongueur(bas.longueur) < rangLongueur(ex.longueurBas)) raisons.push(`jupe trop courte (${ex.longueurBas} demandé)`);
    // Avec un pantalon, le haut (ou la couche) doit descendre assez bas.
    if (bas.type === 'pantalon') {
      const longueurHaut = Math.max(rangLongueur(dessous?.longueur ?? 'hanche'), rangLongueur(couche?.longueur ?? 'hanche'));
      // Un pantalon ajusté (legging, slim) demande toujours un haut qui couvre les cuisses.
      const minimum = bas.coupe === 'ajustee' ? Math.max(rangLongueur('cuisse'), rangLongueur(ex.hautSurPantalon)) : rangLongueur(ex.hautSurPantalon);
      if (longueurHaut < minimum) raisons.push(`haut trop court sur ce pantalon (${ORDRE_LONGUEUR[minimum]} demandé)`);
    }
  } else {
    raisons.push('il manque une robe ou un bas');
  }

  // Coupes ajustées : tolérées si une couche ample et longue les recouvre.
  if (ex.ajusteInterdit) {
    const recouvert = couche && couche.coupe !== 'ajustee' && rangLongueur(couche.longueur) >= rangLongueur('genou');
    if (corps.some(p => p.coupe === 'ajustee') && !recouvert) raisons.push('coupe ajustée');
  }
  return { ok: raisons.length === 0, raisons };
}

/** Adéquation 0 à 1 entre une pièce et un profil / une occasion. */
export function adequationStyle(p, profilId, occasionId) {
  let s = 0.5;
  if (p.styles?.includes(profilId)) s += 0.35;
  if (p.occasions?.includes(tagOccasion(occasionId))) s += 0.15;
  return Math.min(1, s);
}
