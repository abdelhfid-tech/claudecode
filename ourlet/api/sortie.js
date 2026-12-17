// GET /api/sortie?u=<adresse>&o=<origine>&p=<produit> : tunnel de sortie d'Ourlet.
// 1. ajoute le lien affilié quand un programme existe pour ce site (js/affiliation.js) ;
// 2. compte le clic dans les journaux (site, origine, produit, affilié ou non : rien sur la personne) ;
// 3. redirige. Vers un site inconnu, une page d'avertissement remplace la redirection automatique,
//    pour qu'on ne puisse pas se servir d'Ourlet comme d'un relais vers n'importe quelle adresse.

import { lienSortant } from '../js/affiliation.js';
import { domaineDe, domaineSur } from '../js/boutiques.js';
import { compterClic } from '../serveur/compteur.js';

const ORIGINES = new Set(['produit', 'tenue']);
const echap = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export default async function handler(req, res) {
  const q = new URL(req.url, 'http://x').searchParams;
  const brute = String(q.get('u') ?? '').slice(0, 2000);
  let cible;
  try { cible = new URL(brute); } catch { cible = null; }
  if (!cible || !['https:', 'http:'].includes(cible.protocol) || cible.username || cible.password) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end('Adresse invalide');
  }
  const domaine = domaineDe(cible.href);
  const origine = ORIGINES.has(q.get('o')) ? q.get('o') : 'produit';
  const produit = String(q.get('p') ?? '').replace(/[^\w.-]/g, '').slice(0, 80);
  // Ourlet n'est pas une page d'accueil : on ne sort que vers un produit précis.
  if (!produit || cible.pathname === '/' && !cible.search) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end('Lien de produit attendu');
  }
  const { href, affilie } = lienSortant({ url: cible.href });

  // Compteur de clics (tableau de bord) et une ligne JSON dans les journaux Vercel, sans adresse IP ni identifiant.
  const nom = String(q.get('n') ?? '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 90);
  console.log(JSON.stringify({ evenement: 'sortie', domaine, origine, produit, affilie, le: new Date().toISOString() }));
  await compterClic({ domaine, origine, produit, nom, affilie }, { signal: AbortSignal.timeout(2500) });

  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'origin');
  if (domaineSur(domaine)) {
    res.statusCode = 302;
    res.setHeader('Location', href);
    return res.end();
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
  res.end(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Tu quittes Ourlet</title>
<style>body{font:16px/1.5 system-ui,sans-serif;background:#F5F0EA;color:#241D1B;display:grid;place-items:center;min-height:100vh;margin:0;padding:20px}main{max-width:420px;background:#fff;border-radius:16px;padding:24px;display:grid;gap:14px}a.b{display:block;text-align:center;background:#5A2D4A;color:#fff;border-radius:12px;padding:14px;text-decoration:none}p{margin:0}</style></head>
<body><main><h1 style="margin:0;font-size:22px">Tu quittes Ourlet</h1>
<p>Ce produit est vendu sur <strong>${echap(domaine)}</strong>, un site qu'Ourlet ne connaît pas encore. Vérifie l'adresse avant de payer.</p>
<a class="b" href="${echap(href)}" rel="noopener">Continuer vers ${echap(domaine)}</a>
<p style="font-size:13px;color:#6B5F58">Ferme cet onglet pour revenir à Ourlet.</p></main></body></html>`);
}
