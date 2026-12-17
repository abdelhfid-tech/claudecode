// Préférences et favoris, gardés uniquement sur l'appareil (localStorage).
// Aucune donnée n'est envoyée à un serveur.

const CLE = 'ourlet.v1';

export const PREFS_DEFAUT = {
  prenom: '',
  profil: 'sobre',
  couverture: 'couvrant',
  budget: 120,
  occasion: 'quotidien',
  couleursEvitees: [],
  foulard: 'cou',
  couleursPreferees: [],
  boutiques: [],                    // domaines des boutiques préférées (classement seulement)
  etatProduit: 'tous',              // tous | neuf | occasion
  livraison: { modes: ['domicile', 'relais', 'magasin', 'express'], delaiMax: 0, fraisInclus: true },
  mesures: { hauteur: null, poitrine: null, taille: null, hanches: null, pointure: null },
  favoris: { tenues: [], produits: [] },
  accueilVu: false,
};

export function lire() {
  try {
    const brut = JSON.parse(localStorage.getItem(CLE) || 'null');
    return { ...PREFS_DEFAUT, ...brut, favoris: { ...PREFS_DEFAUT.favoris, ...(brut?.favoris ?? {}) }, mesures: { ...PREFS_DEFAUT.mesures, ...(brut?.mesures ?? {}) }, livraison: { ...PREFS_DEFAUT.livraison, ...(brut?.livraison ?? {}) } };
  } catch {
    return structuredClone(PREFS_DEFAUT);
  }
}

export function ecrire(etat) {
  try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch { /* navigation privée : on continue sans */ }
}

export function effacer() {
  try { localStorage.removeItem(CLE); } catch { /* rien */ }
}
