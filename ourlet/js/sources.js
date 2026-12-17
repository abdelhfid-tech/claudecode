// Point d'entrée unique des produits côté navigateur.
// Si le serveur Ourlet est là (dossier api/, déployé sur Vercel ou lancé en local),
// on lui demande les produits réels ; sinon on reste sur le catalogue de démo.

import { CATALOGUE_DEMO } from './catalogue-demo.js';

export async function chargerProduits({ requete = 'robe longue femme', signal } = {}) {
  try {
    const r = await fetch(`api/produits?q=${encodeURIComponent(requete)}`, { signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const data = await r.json();
    if (!Array.isArray(data.produits)) throw new Error('réponse inattendue');
    // Les vrais produits s'ajoutent au catalogue de démo tant qu'ils sont peu nombreux.
    const produits = data.produits.length >= 40 ? data.produits : [...data.produits, ...CATALOGUE_DEMO];
    const sources = produits === data.produits ? data.sources
      : [...data.sources, { id: 'demo', nom: 'Catalogue de démonstration', etat: 'actif', nombre: CATALOGUE_DEMO.length }];
    return { produits, sources, mode: produits === data.produits ? 'serveur' : 'demo', serveur: true };
  } catch {
    return {
      produits: CATALOGUE_DEMO,
      sources: [{ id: 'demo', nom: 'Catalogue de démonstration', etat: 'actif', nombre: CATALOGUE_DEMO.length }],
      mode: 'demo',
      serveur: false,
    };
  }
}
