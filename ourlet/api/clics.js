// GET /api/clics?jours=30 : statistiques des clics de sortie, pour le tableau de bord (tableau.html).
// Protégé par la clé TABLEAU_CLE, à définir dans les variables d'environnement Vercel
// et à saisir dans la page. Sans clé définie, l'accès est fermé.

import { timingSafeEqual, createHash } from 'node:crypto';
import { statistiques } from '../serveur/compteur.js';

const empreinte = s => createHash('sha256').update(String(s)).digest();

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const cle = process.env.TABLEAU_CLE;
  if (!cle) { res.statusCode = 503; return res.end(JSON.stringify({ erreur: 'TABLEAU_CLE n\'est pas définie dans Vercel' })); }
  const donnee = String(req.headers.authorization ?? '').replace(/^Bearer\s+/i, '');
  if (!timingSafeEqual(empreinte(donnee), empreinte(cle))) { res.statusCode = 401; return res.end(JSON.stringify({ erreur: 'clé incorrecte' })); }
  try {
    const jours = new URL(req.url, 'http://x').searchParams.get('jours');
    res.end(JSON.stringify(await statistiques(jours)));
  } catch (e) {
    res.statusCode = 502;
    res.end(JSON.stringify({ erreur: `base injoignable (${e.message})` }));
  }
}
