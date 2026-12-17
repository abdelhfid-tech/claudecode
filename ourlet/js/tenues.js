// Composition de tenues : combine des pièces conformes au niveau de couverture,
// sous le budget, en notant l'accord de couleurs, le style et les promos.

import { analyserCouleurs } from './couleurs.js';
import { pieceLivrable, livraisonTenue } from './livraison.js';
import { estFavorite } from './boutiques.js';
import { pieceAcceptable, tenueConforme, adequationStyle, PROFILS } from './regles.js';

const COUCHES = ['gilet', 'manteau', 'kimono'];

// Structures de tenues : chaque emplacement liste les catégories acceptées.
const FORMULES = [
  ['robe', 'couche', 'accessoire'],
  ['haut', 'bas', 'accessoire'],
  ['haut', 'bas', 'couche'],
  ['robe', 'accessoire', 'chaussures'],
  ['haut', 'bas', 'couche', 'accessoire'],
];

const accepte = (emplacement, p) =>
  emplacement === 'couche' ? COUCHES.includes(p.categorie) : p.categorie === emplacement;

export const prixPromo = p => p.prix;
export const economie = p => (p.prixAvant && p.prixAvant > p.prix ? p.prixAvant - p.prix : 0);

/**
 * prefs : { profil, couverture, budget, occasion, couleursEvitees: [hex] }
 * Renvoie les meilleures tenues, diversifiées, triées par note.
 */
export function composerTenues(catalogue, prefs, { max = 12 } = {}) {
  const profil = PROFILS.find(p => p.id === prefs.profil) ?? PROFILS[0];
  const evitees = new Set((prefs.couleursEvitees ?? []).map(h => h.toUpperCase()));
  const candidats = catalogue.filter(p =>
    pieceAcceptable(p, prefs.couverture) && pieceLivrable(p, prefs) && !evitees.has(p.couleur.hex.toUpperCase()) && p.prix <= prefs.budget);

  const parEmplacement = {};
  for (const e of ['robe', 'haut', 'bas', 'couche', 'accessoire', 'chaussures']) {
    // On garde les pièces les plus adaptées pour limiter l'explosion combinatoire.
    parEmplacement[e] = candidats
      .filter(p => accepte(e, p))
      .sort((a, b) => (estFavorite(b, prefs.boutiques) - estFavorite(a, prefs.boutiques)) * 0.2 + adequationStyle(b, profil.id, prefs.occasion) - adequationStyle(a, profil.id, prefs.occasion) || economie(b) - economie(a))
      .slice(0, 14);
  }

  const tenues = [];
  for (const formule of FORMULES) {
    const listes = formule.map(e => parEmplacement[e]);
    if (listes.some(l => l.length === 0)) continue;
    produitCartesien(listes, pieces => {
      const total = pieces.reduce((s, p) => s + p.prix, 0);
      if (total > prefs.budget) return;
      const t = evaluerTenue(pieces, prefs, profil);
      if (t && t.totalCompare <= prefs.budget) tenues.push(t);
    });
  }

  return diversifier(tenues.sort((a, b) => b.note - a.note), max);
}

export function evaluerTenue(pieces, prefs, profil = PROFILS.find(p => p.id === prefs.profil) ?? PROFILS[0]) {
  const conformite = tenueConforme(pieces, prefs.couverture);
  if (!conformite.ok) return null;
  const couleurs = analyserCouleurs(pieces);
  const toutNeutre = couleurs.accord === 'Tout en neutres';
  const style = pieces.reduce((s, p) => s + adequationStyle(p, profil.id, prefs.occasion), 0) / pieces.length;
  const total = arrondi(pieces.reduce((s, p) => s + p.prix, 0));
  const eco = arrondi(pieces.reduce((s, p) => s + economie(p), 0));
  const ratioPromo = eco / (total + eco || 1);
  const livraison = livraisonTenue(pieces, prefs);
  const totalLivre = arrondi(total + livraison.frais);
  // Couleurs demandées (à la styliste) : petit bonus si la tenue en contient une.
  const voulues = new Set((prefs.couleursPreferees ?? []).map(h => h.toUpperCase()));
  const bonusVoulues = voulues.size && pieces.some(p => voulues.has(p.couleur.hex.toUpperCase())) ? 0.15 : 0;
  // Boutiques préférées : jusqu'à +0,1 quand toutes les pièces en viennent.
  const bonusBoutiques = (prefs.boutiques?.length ? pieces.filter(p => estFavorite(p, prefs.boutiques)).length / pieces.length : 0) * 0.1;
  const note =
    bonusVoulues + bonusBoutiques +
    couleurs.note * 0.5 +
    style * 0.3 +
    ratioPromo * 0.2 -
    (livraison.frais / (totalLivre || 1)) * 0.2 +
    (toutNeutre ? profil.bonusNeutres : 0);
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
  return catalogue
    .filter(p => p.id !== actuelle.id && memeFamille(p) && pieceAcceptable(p, prefs.couverture) && pieceLivrable(p, prefs))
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
