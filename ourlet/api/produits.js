// GET /api/produits?q=robe+longue : produits réels normalisés, toutes sources confondues.
// Fonction serverless Vercel (Node 20+) ; aussi servie en local par serveur/local.js.

import { agreger } from '../serveur/agregateur.js';

// Une seule recherche large par défaut, plus quelques requêtes par catégorie
// pour que le composeur ait des hauts, des bas, des couches et des accessoires.
const REQUETES_DE_BASE = ['robe longue femme', 'tunique longue femme', 'jupe longue femme', 'pantalon large femme', 'gilet long femme', 'foulard femme'];

export default async function handler(req, res) {
  const q = String(new URL(req.url, 'http://x').searchParams.get('q') ?? '').slice(0, 80);
  const requetes = [...new Set([q, ...REQUETES_DE_BASE].filter(Boolean))];
  const resultats = await Promise.all(requetes.map(r => agreger(r)));

  const vus = new Set();
  const produits = resultats.flatMap(r => r.produits).filter(p => !vus.has(p.id) && vus.add(p.id));
  const sources = resultats[0].sources.map(s => ({
    ...s,
    nombre: produits.filter(p => p.source === s.id).length,
  }));

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=21600');
  res.end(JSON.stringify({ produits, sources }));
}
