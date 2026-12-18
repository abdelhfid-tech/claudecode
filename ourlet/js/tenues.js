// Composition de tenues : combine des pièces conformes au niveau de couverture,
// sous le budget, en notant l'accord de couleurs, le style et les promos.

import { analyserCouleurs } from './couleurs.js';
import { pieceLivrable, livraisonTenue } from './livraison.js';
import { estFavorite } from './boutiques.js';
import { pieceAcceptable, tenueConforme, adequationStyle, manchesSansCouche, PROFILS } from './regles.js';
import { tailleConseillee } from './mensurations.js';
import { correspond } from './recherche.js';
import {
  refusOccasion, refusSaison, saisonDe, bonusSaison, bonusTeint, refusCoupes, bonusCoupes,
  refusExclusions, refusTaille, saisonPour, occasionValide,
} from './contexte.js';

const COUCHES = ['gilet', 'manteau', 'kimono'];

// Structures de tenues : chaque emplacement liste les catégories acceptées.
// Une robe seule, ou une robe et une couche, suffit : accessoires et chaussures sont en option.
const FORMULES = [
  ['robe'],
  ['robe', 'couche'],
  ['haut', 'bas'],
  ['robe', 'couche', 'accessoire'],
  ['robe', 'accessoire'],
  ['haut', 'bas', 'accessoire'],
  ['haut', 'bas', 'couche'],
  ['robe', 'accessoire', 'chaussures'],
  ['haut', 'bas', 'couche', 'accessoire'],
  ['ensemble'],
  ['ensemble', 'chaussures'],
  ['ensemble', 'couche'],
  ['maillot'],
  ['maillot', 'accessoire'],
];
const OPTION = ['accessoire', 'chaussures'];

/** Pièces de sa garde-robe : déjà à elle, prix 0, jamais livrées. */
export const PIECE_GARDEROBE = 'garderobe';
const aElle = p => p.source === PIECE_GARDEROBE;

// Ce qu'elle a demandé à la styliste (« robe longue habillée », « tailleur pantalon ») : 0 à 1.
const MOTS_VIDES_ENVIE = /^(une?|des?|du|la|le|les|pour|en|et|avec|tenue|look|style)$/;
// Noms de pièces : chacun doit se retrouver dans la tenue (« sweat et jean large » = un sweat ET un jean).
const NOMS_PIECES = /^(robe|abaya|jilbab|jupe|pantalon|jean|cargo|sweat|hoodie|tailleur|tunique|chemise|blouse|pull|gilet|cardigan|manteau|trench|veste|blazer|kimono|maillot|ensemble)$/;
export const piecesEnvie = envie => (envie?.texte ?? '').toLowerCase().split(/[^a-zà-ÿ0-9]+/).filter(m => NOMS_PIECES.test(m));
export function affiniteEnvie(pieces, envie) {
  if (!envie || (!envie.categorie && !envie.texte)) return 0;
  const mots = (envie.texte ?? '').toLowerCase().split(/[^a-zà-ÿ0-9]+/).filter(m => m.length > 2 && !MOTS_VIDES_ENVIE.test(m));
  const noms = mots.filter(m => NOMS_PIECES.test(m));
  // Plusieurs pièces nommées : la catégorie seule ne suffit plus, chaque nom compte double.
  if (noms.length > 1) {
    const trouve = m => (m === 'tailleur' && pieces.length > 1 ? estTailleur(pieces) : pieces.some(p => correspond(p, m, motsContexte(p))));
    const autres = mots.filter(m => !noms.includes(m));
    return (noms.filter(trouve).length * 2 + autres.filter(trouve).length) / (noms.length * 2 + autres.length);
  }
  const cat = envie.categorie ? (pieces.some(p => p.categorie === envie.categorie || (envie.categorie === 'robe' && p.categorie === 'abaya')) ? 1 : 0) : null;
  // Un tailleur, dans une tenue, c'est une veste et un bas de la même couleur.
  const trouve = m => (m === 'tailleur' && pieces.length > 1 ? estTailleur(pieces) : pieces.some(p => correspond(p, m, motsContexte(p))));
  const txt = mots.length ? mots.filter(trouve).length / mots.length : null;
  const parts = [cat, txt].filter(x => x !== null);
  return parts.reduce((s, x) => s + x, 0) / parts.length;
}
const estVeste = p => p.categorie === 'manteau' && /veste|blazer|tailleur/.test(`${p.type} ${p.nom}`.toLowerCase());
/** Veste (blazer) et bas de la même couleur, ou d'un même ensemble. */
export function estTailleur(pieces) {
  const veste = pieces.find(estVeste), bas = pieces.find(p => p.categorie === 'bas');
  return !!(veste && bas && (veste.couleur?.hex?.toUpperCase() === bas.couleur?.hex?.toUpperCase() || (veste.ensemble && veste.ensemble === bas.ensemble)));
}
/** Mots d'occasion et de style d'une pièce, pour la recherche (« soirée », « habillé »). */
export function motsContexte(p) {
  const o = p.occasions ?? [], st = p.styles ?? [];
  return [o.includes('fete') && 'fête soirée cérémonie mariage', o.includes('travail') && 'bureau travail', o.includes('sport') && 'sport',
    o.includes('plage') && 'plage piscine', st.includes('elegant') && 'habillée élégante chic', st.includes('decontracte') && 'décontractée confort',
    p.type === 'veste' || /pinces/.test(p.nom ?? '') ? 'tailleur' : ''].filter(Boolean).join(' ');
}

/** Taille FR de référence (déclarée, sinon calculée) et pointure, pour filtrer les vrais produits. */
export function tailleDeReference(prefs) {
  if (prefs.tailleFr) return prefs.tailleFr;
  const m = prefs.mesures;
  if (!m || !(m.poitrine || m.hanches)) return null;
  const mesures = (prefs.coupes ?? []).includes('grossesse') ? { ...m, taille: null } : m;
  const t = Number(tailleConseillee({ categorie: 'robe', coupe: 'droite' }, mesures)?.taille);
  return Number.isFinite(t) ? t : null;
}

/**
 * Pourquoi une pièce n'entre pas dans les tenues ? null si elle entre.
 * Les raisons servent à dire à l'utilisatrice ce qui bloque.
 */
export function raisonRefus(p, prefs, contexte = {}) {
  const saison = contexte.saison ?? saisonPour(prefs, contexte.date);
  if (!pieceAcceptable(p, prefs)) return 'couverture';
  if (aElle(p)) return null; // ses propres pièces : ni prix, ni livraison, ni saison imposés
  const evitees = (prefs.couleursEvitees ?? []).map(h => h.toUpperCase());
  if (evitees.includes(p.couleur.hex.toUpperCase())) return 'couleur';
  if (refusOccasion(p, prefs.occasion)) return 'occasion';
  if (refusExclusions(p, prefs.exclusions)) return 'exclusion';
  if (refusCoupes(p, prefs.coupes)) return 'coupe';
  if (refusSaison(p, saison)) return 'saison';
  if (refusTaille(p, contexte.taille ?? tailleDeReference(prefs), prefs.mesures?.pointure)) return 'taille';
  const e = prefs.etatProduit ?? 'tous';
  if (e !== 'tous' && (p.etat ?? 'neuf') !== e) return 'etat';
  if (!pieceLivrable(p, prefs)) return 'livraison';
  if (p.prix > prefs.budget) return 'budget';
  return null;
}

const accepte = (emplacement, p) =>
  emplacement === 'couche' ? COUCHES.includes(p.categorie) : emplacement === 'robe' ? ['robe', 'abaya'].includes(p.categorie) : p.categorie === emplacement;

export const prixPromo = p => p.prix;
export const economie = p => (p.prixAvant && p.prixAvant > p.prix ? p.prixAvant - p.prix : 0);

/**
 * prefs : { profil, couverture, budget, occasion, couleursEvitees: [hex] }
 * Renvoie les meilleures tenues, diversifiées, triées par note.
 */
export function composerTenues(catalogue, prefs, { max = 12, date, autour = null, brut = false } = {}) {
  const profil = PROFILS.find(p => p.id === prefs.profil) ?? PROFILS[0];
  const contexte = { saison: saisonPour(prefs, date), taille: tailleDeReference(prefs) };
  const tout = [...catalogue, ...(prefs.garderobe ?? [])];
  const candidats = tout.filter(p => !raisonRefus(p, prefs, contexte));

  const parEmplacement = {};
  for (const e of ['robe', 'haut', 'bas', 'couche', 'accessoire', 'chaussures', 'ensemble', 'maillot']) {
    // On garde les pièces les plus adaptées pour limiter l'explosion combinatoire ;
    // ses propres pièces passent toujours.
    const liste = candidats.filter(p => accepte(e, p));
    parEmplacement[e] = [
      ...liste.filter(aElle),
      ...liste.filter(p => !aElle(p))
        .sort((a, b) => (affiniteEnvie([b], prefs.envie) - affiniteEnvie([a], prefs.envie)) * 0.5 + (estFavorite(b, prefs.boutiques) - estFavorite(a, prefs.boutiques)) * 0.2 + adequationStyle(b, profil.id, prefs.occasion) - adequationStyle(a, profil.id, prefs.occasion) || economie(b) - economie(a))
        .slice(0, 14),
    ];
  }

  const formules = FORMULES.filter(f => prefs.accessoiresInclus !== false || !f.some(e => OPTION.includes(e)));
  const tenues = [];
  for (const formule of formules) {
    const listes = formule.map(e => parEmplacement[e]);
    if (listes.some(l => l.length === 0)) continue;
    produitCartesien(listes, pieces => {
      if (autour && !pieces.some(p => p.id === autour)) return;
      const total = pieces.reduce((s, p) => s + p.prix, 0);
      if (total > prefs.budget) return;
      const t = evaluerTenue(pieces, prefs, profil, contexte);
      if (t && t.totalCompare <= prefs.budget) tenues.push(t);
    });
  }

  tenues.sort((a, b) => b.note - a.note);
  return brut ? tenues.slice(0, max) : diversifier(tenues, max);
}

/**
 * Ce qui bloque : combien de pièces chaque réglage écarte (par catégorie),
 * et les réglages les plus proches qui donnent des tenues.
 */
export function diagnostiquer(catalogue, prefs, { date, categorie = null, envie = null, filtre = null } = {}) {
  const contexte = { saison: saisonPour(prefs, date), taille: tailleDeReference(prefs) };
  const exclues = {};
  // Avec une catégorie (la pièce demandée), on ne compte qu'elle, et une tenue ne compte que si elle la contient.
  const cible = categorie || envie || filtre;
  const noms = piecesEnvie(envie);
  // Plusieurs pièces demandées : une pièce compte si elle en est une ; une tenue, si elle les a toutes.
  const voulue = noms.length > 1
    ? p => noms.some(m => correspond(p, m, motsContexte(p)))
    : p => (!categorie || p.categorie === categorie) && (!envie || affiniteEnvie([p], envie) >= 0.99) && (!filtre || filtre(p));
  const compter = pr => composerTenues(catalogue, pr, { max: 12, date })
    .filter(t => !cible || (noms.length > 1 ? affiniteEnvie(t.pieces, envie) >= 0.99 : t.pieces.some(voulue))).length;
  for (const p of catalogue) {
    if (cible && !voulue(p)) continue;
    const r = raisonRefus(p, prefs, contexte);
    if (!r || r === 'couverture') continue;
    // Tenues de sport ou de plage hors de ces occasions : ce n'est pas un blocage à signaler.
    const sportif = ['ensemble', 'maillot'].includes(p.categorie) || (p.occasions ?? []).some(o => ['sport', 'plage'].includes(o));
    if (r === 'occasion' && sportif && !['sport', 'piscine'].includes(prefs.occasion)) continue;
    exclues[r] ??= { raison: r, nombre: 0, parCategorie: {} };
    exclues[r].nombre++;
    exclues[r].parCategorie[p.categorie] = (exclues[r].parCategorie[p.categorie] ?? 0) + 1;
  }
  const essais = [];
  for (const plus of [10, 20, 40, 80]) essais.push({ id: `budget-${plus}`, texte: `à ${prefs.budget + plus} €`, reglage: { budget: prefs.budget + plus } });
  if (prefs.livraison?.delaiMax) essais.push({ id: 'delai', texte: 'sans délai de livraison', reglage: { livraison: { ...prefs.livraison, delaiMax: 0 } } });
  if ((prefs.etatProduit ?? 'tous') !== 'tous') essais.push({ id: 'etat', texte: 'en neuf et en occasion', reglage: { etatProduit: 'tous' } });
  if ((prefs.livraison?.modes ?? []).length < 4) essais.push({ id: 'modes', texte: 'avec tous les modes de livraison', reglage: { livraison: { ...prefs.livraison, modes: ['domicile', 'relais', 'magasin', 'express'] } } });
  if (prefs.couleursEvitees?.length) essais.push({ id: 'couleurs', texte: 'en acceptant toutes les couleurs', reglage: { couleursEvitees: [] } });
  if (prefs.accessoiresInclus === false) essais.push({ id: 'accessoires', texte: 'avec accessoires', reglage: { accessoiresInclus: true } });
  const proches = [];
  const actuelles = compter(prefs);
  let budgetTrouve = false;
  for (const e of essais) {
    if (e.id.startsWith('budget') && budgetTrouve) continue;
    const n = compter({ ...prefs, ...e.reglage });
    if (n > actuelles) { proches.push({ ...e, tenues: n }); if (e.id.startsWith('budget')) budgetTrouve = true; }
  }
  return { exclues: Object.values(exclues).sort((a, b) => b.nombre - a.nombre), proches: proches.slice(0, 3) };
}

/** Phrase courte pour une raison d'exclusion. */
export function texteExclusion(x, prefs) {
  const cats = Object.entries(x.parCategorie).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([c, n]) => `${n} ${NOMS_CAT[c]?.[n > 1 ? 1 : 0] ?? c}`).join(', ');
  const pourquoi = {
    livraison: prefs.livraison?.delaiMax ? `livraison en plus de ${prefs.livraison.delaiMax} jour${prefs.livraison.delaiMax > 1 ? 's' : ''} ou par un mode que tu n'as pas choisi` : 'pas livrable par les modes choisis',
    budget: `au-dessus de ${prefs.budget} €`,
    couleur: 'dans une couleur que tu évites',
    occasion: 'pas adaptée à l\'occasion',
    saison: 'pas de saison',
    exclusion: 'parmi les pièces que tu ne portes pas',
    coupe: 'coupe qui ne convient pas à tes choix',
    taille: 'pas disponible dans ta taille',
    etat: prefs.etatProduit === 'occasion' ? 'vendues neuves' : 'd\'occasion',
  }[x.raison];
  return `${x.nombre} pièce${x.nombre > 1 ? 's' : ''} écartée${x.nombre > 1 ? 's' : ''} (${cats}) : ${pourquoi}`;
}
const NOMS_CAT = {
  robe: ['robe', 'robes'], haut: ['haut', 'hauts'], bas: ['bas', 'bas'], gilet: ['gilet', 'gilets'], manteau: ['manteau', 'manteaux'],
  kimono: ['kimono', 'kimonos'], accessoire: ['accessoire', 'accessoires'], chaussures: ['paire de chaussures', 'paires de chaussures'],
  ensemble: ['ensemble', 'ensembles'], maillot: ['maillot', 'maillots'],
};

/** Capsule : peu de pièces qui se combinent en plusieurs tenues (5 par défaut). */
export function composerCapsule(catalogue, prefs, { tenues: voulu = 5, maxPieces = 10, date } = {}) {
  // Les tenues de base, sans accessoire : la capsule se construit sur les vêtements.
  const base = composerTenues(catalogue, { ...prefs, accessoiresInclus: false }, { max: 600, date, brut: true })
    .filter(t => t.pieces.length >= 2);
  if (!base.length) return null;
  // Glouton : on ajoute à chaque tour la tenue qui coûte le moins de pièces nouvelles.
  const froid = ['hiver', 'automne'].includes(saisonPour(prefs, date));
  const choisies = [], pieces = new Map();
  while (choisies.length < voulu) {
    let meilleure = null, cout = Infinity;
    for (const t of base) {
      if (choisies.includes(t)) continue;
      // Pas deux tenues dont l'une contient l'autre (même tenue avec ou sans gilet).
      if (choisies.some(c => c.pieces.every(p => t.pieces.includes(p)) || t.pieces.every(p => c.pieces.includes(p)))) continue;
      const nouvelles = t.pieces.filter(p => !pieces.has(p.id));
      if (pieces.size + nouvelles.length > maxPieces) continue;
      // Peu de pièces nouvelles, peu chères, et une tenue bien notée.
      // En hiver ou en automne, une couche (gilet, manteau) tant que la capsule n'en a pas.
      const manqueCouche = froid && ![...pieces.values()].some(p => COUCHES.includes(p.categorie));
      const c = nouvelles.length + nouvelles.reduce((s, p) => s + p.prix, 0) / (prefs.budget || 100) - t.note
        - (manqueCouche && t.pieces.some(p => COUCHES.includes(p.categorie)) ? 2 : 0);
      if (c < cout) { cout = c; meilleure = t; }
    }
    if (!meilleure) break;
    choisies.push(meilleure);
    for (const p of meilleure.pieces) pieces.set(p.id, p);
  }
  const liste = [...pieces.values()];
  const total = arrondi(liste.filter(p => !aElle(p)).reduce((s, p) => s + p.prix, 0));
  return { tenues: choisies, pieces: liste, total, livraison: livraisonTenue(liste.filter(p => !aElle(p)), prefs) };
}

export function evaluerTenue(pieces, prefs, profil = PROFILS.find(p => p.id === prefs.profil) ?? PROFILS[0], contexte = {}) {
  const conformite = tenueConforme(pieces, prefs);
  if (!conformite.ok) return null;
  const couleurs = analyserCouleurs(pieces);
  const toutNeutre = couleurs.accord === 'Tout en neutres';
  const style = pieces.reduce((s, p) => s + adequationStyle(p, profil.id, prefs.occasion), 0) / pieces.length;
  const total = arrondi(pieces.reduce((s, p) => s + p.prix, 0));
  const eco = arrondi(pieces.reduce((s, p) => s + economie(p), 0));
  const ratioPromo = eco / (total + eco || 1);
  const aAcheter = pieces.filter(p => !aElle(p));
  const livraison = livraisonTenue(aAcheter, prefs);
  const saison = contexte.saison ?? saisonPour(prefs, contexte.date);
  // Tenue complète (avec un accessoire ou des chaussures) : petit plus quand le budget le permet.
  const bonusComplet = pieces.some(p => OPTION.includes(p.categorie)) && prefs.accessoiresInclus !== false ? 0.04 : 0;
  // Ses propres pièces d'abord : plus la tenue en utilise, mieux c'est.
  const bonusGarderobe = pieces.filter(aElle).length * 0.3;
  const moyenne = f => pieces.reduce((s, p) => s + (f(p) ? 1 : 0), 0) / pieces.length;
  // Confort : coupes amples, pas d'ajusté, chaussures plates. Entretien facile : mailles et matières qui ne se repassent pas.
  const bonusConfort = prefs.confort ? moyenne(p => p.coupe === 'ample' || /baskets|ballerines|mocassins/.test(p.type ?? '')) * 0.12 - moyenne(p => p.coupe === 'ajustee' || /escarpin|talon/.test(p.type ?? '')) * 0.12 : 0;
  const bonusEntretien = prefs.entretienFacile ? moyenne(p => /jersey|maille|polyester|molleton|crêpe|viscose|infroissable|sans repassage/.test(`${p.matiere} ${p.nom}`)) * 0.1 - moyenne(p => /\blin\b|soie|satin/.test(p.matiere ?? '')) * 0.08 : 0;
  // Cérémonie : à note égale, les pièces de fête seulement et les matières habillées.
  const occ = occasionValide(prefs.occasion);
  // Soirée : élégante sans être de cérémonie. Obsèques : sobre et uni.
  const bonusSoiree = occ === 'soiree' ? moyenne(p => (p.styles ?? []).includes('elegant')) * 0.1 : occ === 'obseques' ? moyenne(p => (p.styles ?? []).includes('sobre')) * 0.1 : 0;
  const bonusCeremonie = occ === 'ceremonie'
    ? moyenne(p => (p.occasions ?? []).includes('fete') && !(p.occasions ?? []).includes('quotidien')) * 0.12 + moyenne(p => /satin|crêpe|mousseline|soie/.test(p.matiere ?? '')) * 0.08 : 0;
  const totalLivre = arrondi(total + livraison.frais);
  // Couleurs demandées (à la styliste) : petit bonus si la tenue en contient une.
  const voulues = new Set((prefs.couleursPreferees ?? []).map(h => h.toUpperCase()));
  const bonusVoulues = voulues.size && pieces.some(p => voulues.has(p.couleur.hex.toUpperCase())) ? 0.15 : 0;
  // Boutiques préférées : jusqu'à +0,1 quand toutes les pièces en viennent.
  const bonusBoutiques = (prefs.boutiques?.length ? pieces.filter(p => estFavorite(p, prefs.boutiques)).length / pieces.length : 0) * 0.1;
  const note =
    bonusSoiree + bonusVoulues + bonusBoutiques + bonusComplet + bonusGarderobe + bonusConfort + bonusEntretien + bonusCeremonie + affiniteEnvie(pieces, prefs.envie) * 0.45 +
    bonusSaison(pieces, saison) + bonusTeint(pieces, prefs.metal) + bonusCoupes(pieces, prefs.coupes) +
    couleurs.note * 0.5 +
    style * 0.3 +
    ratioPromo * 0.2 -
    (livraison.frais / (totalLivre || 1)) * 0.2 +
    (toutNeutre ? profil.bonusNeutres : 0) -
    // Un top à manches courtes sauvé par une veste : possible, mais après les autres.
    (manchesSansCouche(pieces, prefs) ? 0 : 0.25);
  return {
    id: pieces.map(p => p.id).join('+'),
    pieces,
    total,
    livraison,
    totalLivre,
    // Montant comparé au budget : avec les frais de port si on les compte.
    totalCompare: prefs.livraison?.fraisInclus === false ? total : totalLivre,
    economie: eco,
    note: arrondi(note, 3),
    couleurs,
    nom: nommerTenue(couleurs.repartition),
  };
}

// Diversité : une même pièce apparaît dans deux tenues au plus, et jamais deux fois la même palette.
function diversifier(tenues, max) {
  const choisies = [], usages = new Map(), palettes = new Set();
  for (const t of tenues) {
    const palette = t.couleurs.repartition.slice(0, 2).map(c => c.hex).join();
    if (palettes.has(palette) || t.pieces.some(p => (usages.get(p.id) ?? 0) >= 2)) continue;
    choisies.push(t); palettes.add(palette);
    for (const p of t.pieces) usages.set(p.id, (usages.get(p.id) ?? 0) + 1);
    if (choisies.length >= max) break;
  }
  return choisies;
}

/** Remplaçantes possibles pour une pièce d'une tenue, triées par note de la nouvelle tenue. */
export function alternatives(tenue, index, catalogue, prefs, max = 6) {
  const actuelle = tenue.pieces[index];
  const memeFamille = p => COUCHES.includes(actuelle.categorie) ? COUCHES.includes(p.categorie) : p.categorie === actuelle.categorie;
  return [...catalogue, ...(prefs.garderobe ?? [])]
    .filter(p => p.id !== actuelle.id && memeFamille(p) && !raisonRefus({ ...p, prix: 0 }, prefs))
    .map(p => evaluerTenue(tenue.pieces.map((q, i) => (i === index ? p : q)), prefs))
    .filter(t => t && t.totalCompare <= prefs.budget)
    .sort((a, b) => b.note - a.note)
    .slice(0, max);
}

function produitCartesien(listes, rappel, i = 0, acc = []) {
  if (i === listes.length) return rappel(acc.slice());
  for (const x of listes[i]) {
    acc[i] = x;
    produitCartesien(listes, rappel, i + 1, acc);
  }
}

function nommerTenue(rep) {
  const [a, b] = rep;
  if (!b) return a.nom;
  return `${a.nom} et ${b.nom.toLowerCase()}`;
}

const arrondi = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
