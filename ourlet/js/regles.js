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
  { id: 'carte', nom: 'À la carte', detail: 'Tu coches ce que tu préfères couvrir' },
];

// Couverture à la carte : chaque femme couvre ce qu'elle veut. Les deux niveaux cochent plusieurs zones.
export const ZONES = [
  { id: 'bras', nom: 'Bras', detail: 'manches longues' },
  { id: 'coudes', nom: 'Coudes', detail: 'manches 3/4 au moins' },
  { id: 'epaules', nom: 'Épaules', detail: 'pas de sans-manches' },
  { id: 'decollete', nom: 'Décolleté', detail: 'pas de col plongeant' },
  { id: 'genoux', nom: 'Genoux', detail: 'jupes et robes sous le genou' },
  { id: 'jambes', nom: 'Jambes', detail: 'jupes et robes longues, ou pantalon' },
  { id: 'jupes', nom: 'Jupes et robes seulement', detail: 'pas de pantalon' },
  { id: 'formes', nom: 'Pas de coupe moulante', detail: 'coupes amples, haut long sur pantalon' },
];
export const ZONES_NIVEAU = {
  couvrant: ['coudes', 'epaules', 'decollete', 'genoux'],
  'tres-couvrant': ['bras', 'epaules', 'decollete', 'jambes', 'formes'],
};
/** Zones couvertes : celles du niveau, ou celles qu'elle a cochées. */
export const zonesDe = c => (typeof c === 'string' ? ZONES_NIVEAU[c] ?? [] : c?.couverture === 'carte' ? c.zones ?? [] : ZONES_NIVEAU[c?.couverture] ?? ZONES_NIVEAU.couvrant);
/** Libellé court : « couvrant », ou « bras, jambes » à la carte. */
export const libelleCouverture = prefs => (prefs.couverture === 'carte'
  ? (zonesDe(prefs).map(z => ZONES.find(x => x.id === z)?.nom.toLowerCase()).filter(Boolean).join(', ') || 'rien d\'imposé')
  : COUVERTURES.find(c => c.id === prefs.couverture)?.nom.toLowerCase() ?? 'couvrant');

import { OCCASIONS, tagOccasion, occasionValide } from './contexte.js';
export { OCCASIONS };

// Pièces « corps entier » : robe, abaya, ensemble de sport, maillot couvrant.
const ENTIER = ['robe', 'abaya', 'ensemble', 'maillot'];

const ORDRE_LONGUEUR = ['hanche', 'cuisse', 'genou', 'mollet', 'cheville'];
const rangLongueur = l => ORDRE_LONGUEUR.indexOf(l);
const ORDRE_MANCHES = ['sans', 'courtes', '3/4', 'longues'];
const rangManches = m => ORDRE_MANCHES.indexOf(m);

/** Exigences depuis un niveau ('couvrant') ou des préférences ({ couverture, zones, occasion }). */
function exigences(c) {
  const z = zonesDe(c);
  return {
    manches: z.includes('bras') ? 'longues' : z.includes('coudes') ? '3/4' : z.includes('epaules') ? 'courtes' : 'sans',
    longueurBas: z.includes('jambes') ? 'cheville' : z.includes('genoux') ? 'mollet' : 'hanche',
    hautSurPantalon: z.includes('formes') ? 'cuisse' : 'hanche',
    ajusteInterdit: z.includes('formes'),
    sansPantalon: z.includes('jupes'),
    decollete: z.includes('decollete'),
    epaules: z.includes('epaules') || z.includes('coudes') || z.includes('bras'),
    // Au travail, en cérémonie ou en soirée, on garde la tenue sans le manteau : il ne couvre pas les bras.
    interieur: typeof c === 'object' && ['travail', 'entretien', 'ceremonie', 'soiree', 'obseques'].includes(occasionValide(c.occasion)),
  };
}
const texte = p => `${p.nom ?? ''} ${p.type ?? ''}`.toLowerCase();
const PANTALON = p => p.type === 'pantalon' || /pantalon|jogging|legging|combinaison|jean\b|cargo/.test(texte(p));
// Couche portée à l'intérieur (gilet, kimono, blazer) ou seulement dehors (manteau, trench, doudoune).
const coucheInterieure = p => p.categorie !== 'manteau' || /veste|blazer|tailleur|boléro|bolero|gilet|cardigan|kimono/.test(texte(p));

/** Une pièce seule peut-elle entrer dans une tenue à ce niveau ? (filtre de recherche) */
export function pieceAcceptable(p, couverture) {
  const ex = exigences(couverture);
  if (p.opaque === false) return false;
  if (p.categorie === 'accessoire' || p.categorie === 'chaussures') return true;
  if (ex.decollete && /décolleté|decollete|col v profond|plongeant|dos nu/.test(texte(p))) return false;
  if (ex.epaules && /bustier|bretelles?|épaules dénudées|sans manches|débardeur/.test(texte(p))) return false;
  if (ex.sansPantalon && (p.categorie === 'bas' || p.categorie === 'ensemble') && PANTALON(p)) return false;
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
  const ex = exigences(couverture);
  const raisons = [];
  const corps = pieces.filter(p => !['accessoire', 'chaussures'].includes(p.categorie));
  if (corps.some(p => p.opaque === false)) raisons.push('une pièce est transparente');

  // Manches : la couche la plus externe à manches compte.
  const couche = corps.find(p => ['manteau', 'gilet', 'kimono'].includes(p.categorie) && (!ex.interieur || coucheInterieure(p)));
  const dessous = corps.find(p => [...ENTIER, 'haut'].includes(p.categorie));
  const manches = Math.max(rangManches(couche?.manches ?? 'sans'), rangManches(dessous?.manches ?? 'sans'));
  if (ex.manches !== 'sans' && manches < rangManches(ex.manches)) raisons.push(`manches ${ex.manches} demandées`);

  // Longueur du bas de la silhouette.
  const robe = corps.find(p => ENTIER.includes(p.categorie));
  const bas = corps.find(p => p.categorie === 'bas');
  if (ex.sansPantalon && corps.some(PANTALON)) raisons.push('pas de pantalon');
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

/** Le haut (ou la robe) couvre-t-il les bras à lui seul ? Sinon, la tenue dépend d'une veste qu'on peut enlever. */
export function manchesSansCouche(pieces, couverture) {
  const ex = exigences(couverture);
  if (ex.manches === 'sans') return true;
  const dessous = pieces.find(p => [...ENTIER, 'haut'].includes(p.categorie));
  return !dessous || rangManches(dessous.manches ?? 'longues') >= rangManches(ex.manches);
}

/** Adéquation 0 à 1 entre une pièce et un profil / une occasion. */
export function adequationStyle(p, profilId, occasionId) {
  let s = 0.5;
  if (p.styles?.includes(profilId)) s += 0.35;
  if (p.occasions?.includes(tagOccasion(occasionId))) s += 0.15;
  return Math.min(1, s);
}
