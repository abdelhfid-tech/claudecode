// Registre des motifs : chaque fichier de ce dossier (hors geom.js et index.js) est un motif.
const fs = require('fs');
const path = require('path');
const geom = require('./geom');

const MOTIFS = {};
const ERREURS = {}; // fichier -> message : un motif cassé n'empêche pas les autres de se charger
for (const f of fs.readdirSync(__dirname)) {
  if (!f.endsWith('.js') || f === 'geom.js' || f === 'index.js' || f.startsWith('_')) continue;
  try {
    const m = require(path.join(__dirname, f));
    if (m && m.key && typeof m.pieces === 'function') MOTIFS[m.key] = m;
    else ERREURS[f] = 'le module doit exporter key et pieces()';
  } catch (e) {
    ERREURS[f] = String((e && e.stack) || e).split('\n').slice(0, 4).join('\n');
  }
}

const cache = {};
// Pièces du motif dans le carré unité, mises en cache.
function unitPieces(key) {
  key = key || 'fes';
  if (!cache[key]) {
    const m = MOTIFS[key];
    if (!m) throw new Error('motif inconnu : ' + key);
    cache[key] = m.pieces().map((p) => geom.clean(p));
  }
  return cache[key];
}

function liste() {
  return Object.values(MOTIFS).sort((a, b) => (a.ordre || 99) - (b.ordre || 99) || a.key.localeCompare(b.key));
}

module.exports = { MOTIFS, ERREURS, unitPieces, liste, geom };
