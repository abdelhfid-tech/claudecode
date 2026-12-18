// Préférences et favoris, gardés uniquement sur l'appareil (localStorage).
// Aucune donnée n'est envoyée à un serveur.

import { occasionValide } from './contexte.js';

const CLE = 'ourlet.v1';

export const PREFS_DEFAUT = {
  prenom: '',
  profil: 'sobre',
  couverture: 'couvrant',          // couvrant | tres-couvrant | carte
  zones: [],                        // à la carte : bras, coudes, epaules, decollete, genoux, jambes, jupes, formes
  decor: 'nuits',                   // nuits (Mille et une nuits) | lin (sobre)
  budget: 120,
  occasion: 'quotidien',
  couleursEvitees: [],
  foulard: 'cou',
  couleursPreferees: [],
  boutiques: [],                    // domaines des boutiques préférées (classement seulement)
  etatProduit: 'tous',              // tous | neuf | occasion
  livraison: { modes: ['domicile', 'relais', 'magasin', 'express'], delaiMax: 0, fraisInclus: true },
  accessoiresInclus: true,
  confort: false,                   // coupes amples, chaussures plates
  entretienFacile: false,           // sans repassage, lavable en machine          // false : « j'ai déjà sacs et chaussures »
  metal: '',                        // '' | or | argent : bijoux qui lui vont, oriente la palette
  coupes: [],                       // grossesse, allaitement : cochées par elle
  exclusions: [],                   // pièces qu'elle ne porte pas (« legging », « jean »)
  tailleFr: null,
  saison: '',                       // '' = celle du jour ; sinon celle de l'événement ou du voyage
  saisonJusquau: null,              // date (AAAA-MM-JJ) après laquelle la saison choisie par la styliste expire
  envie: null,                      // dernière pièce demandée à la styliste, mise en tête                   // taille déclarée (« je fais du 52 »)
  garderobe: [],                    // ses propres pièces, pour compléter
  achats: [],                       // ids des pièces cochées « acheté »
  mesures: { hauteur: null, poitrine: null, taille: null, hanches: null, pointure: null },
  favoris: { tenues: [], produits: [], copies: {} },  // copies : pièces gardées si elles disparaissent
  accueilVu: false,
};

export function lire() {
  try {
    const brut = JSON.parse(localStorage.getItem(CLE) || 'null');
    expirer(brut);
    return { ...PREFS_DEFAUT, ...brut, occasion: occasionValide(brut?.occasion ?? PREFS_DEFAUT.occasion), favoris: { ...PREFS_DEFAUT.favoris, ...(brut?.favoris ?? {}) }, mesures: { ...PREFS_DEFAUT.mesures, ...(brut?.mesures ?? {}) }, livraison: { ...PREFS_DEFAUT.livraison, ...(brut?.livraison ?? {}) } };
  } catch {
    return structuredClone(PREFS_DEFAUT);
  }
}

// Saison et pièce demandées à la styliste : oubliées passée leur échéance.
export function expirer(p, aujourdhui = new Date().toISOString().slice(0, 10)) {
  if (!p) return p;
  if (p.envie?.jusquau && p.envie.jusquau < aujourdhui) p.envie = null;
  if (p.saisonJusquau && p.saisonJusquau < aujourdhui) { p.saison = ''; p.saisonJusquau = null; }
  return p;
}

export function ecrire(etat) {
  try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch { /* navigation privée : on continue sans */ }
}

export function effacer() {
  try { localStorage.removeItem(CLE); } catch { /* rien */ }
}
