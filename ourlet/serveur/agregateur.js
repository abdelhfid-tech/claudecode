// Interroge toutes les sources configurées en parallèle, normalise les produits,
// et garde le résultat en mémoire quelques heures pour limiter les appels payants.

import * as googleShopping from './sources/google-shopping.js';
import * as dealabs from './sources/dealabs.js';
import { amazon, aliexpress } from './sources/en-attente.js';
import { normaliserProduit } from '../js/extraction.js';

export const SOURCES = [googleShopping, dealabs, amazon, aliexpress];
const DUREE_CACHE = 6 * 3600 * 1000;
const cache = new Map();

export async function agreger(requete, { sources = SOURCES, delai = 8000 } = {}) {
  const cle = requete.toLowerCase().trim();
  const enCache = cache.get(cle);
  if (enCache && Date.now() - enCache.le < DUREE_CACHE) return enCache.valeur;

  const etats = await Promise.all(sources.map(async s => {
    if (!s.configuree()) return { id: s.id, nom: s.nom, etat: 'en attente de clés', produits: [] };
    try {
      const bruts = await s.chercher(requete, { signal: AbortSignal.timeout(delai) });
      const produits = bruts.map(normaliserProduit).filter(Boolean);
      return { id: s.id, nom: s.nom, etat: 'actif', produits };
    } catch (e) {
      return { id: s.id, nom: s.nom, etat: `indisponible (${e.message})`, produits: [] };
    }
  }));

  const vus = new Set();
  const produits = etats.flatMap(e => e.produits).filter(p => !vus.has(p.id) && vus.add(p.id));
  const valeur = {
    produits,
    sources: etats.map(({ produits: liste, ...e }) => ({ ...e, nombre: liste.length })),
    genereLe: new Date().toISOString(),
  };
  cache.set(cle, { le: Date.now(), valeur });
  return valeur;
}
