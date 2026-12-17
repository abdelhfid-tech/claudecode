// Serveur local : sert l'app et /api/produits, comme en production sur Vercel.
// Lancer : npm start, puis ouvrir http://localhost:3000
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import produits from '../api/produits.js';
import styliste from '../api/styliste.js';
import sortie from '../api/sortie.js';
import clics from '../api/clics.js';

const racine = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml' };
const PUBLICS = ['index.html', 'tableau.html', 'css/', 'js/'];

createServer(async (req, res) => {
  const chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (chemin === '/api/produits') return produits(req, res);
  if (chemin === '/api/styliste') return styliste(req, res);
  if (chemin === '/api/sortie') return sortie(req, res);
  if (chemin === '/api/clics') return clics(req, res);
  const relatif = normalize(chemin === '/' ? 'index.html' : chemin.slice(1));
  if (!PUBLICS.some(p => relatif === p || relatif.startsWith(p))) { res.statusCode = 404; return res.end('Introuvable'); }
  try {
    const contenu = await readFile(join(racine, relatif));
    res.setHeader('Content-Type', TYPES[extname(relatif)] ?? 'application/octet-stream');
    res.end(contenu);
  } catch {
    res.statusCode = 404; res.end('Introuvable');
  }
}).listen(process.env.PORT || 3000, () => console.log(`Ourlet : http://localhost:${process.env.PORT || 3000}`));
