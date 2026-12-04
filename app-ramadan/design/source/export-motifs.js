// Exporte la géométrie des motifs livrés dans motifs.json, pour le code de l'app.
// Usage : node export-motifs.js [fichier]. Sans MOTIFS_LIVRES, exporte les motifs du registre (Grenade seul).
// Coordonnées dans le carré unité, y vers le bas ; pièces dans l'ordre : haut-gauche (Fajr à Dhuhr),
// haut-droit (Dhuhr à Asr), bas-droit (Asr à Maghrib), bas-gauche (Maghrib à Isha), centre (Isha à Fajr).
// Le joint n'est pas dans la géométrie : à l'affichage, chaque pièce est décalée vers l'intérieur
// de la moitié du joint (3,5 % du côté, au moins 1,2 point, multiplié par `joint`), comme `inset` dans motifs/geom.js.
const fs = require('fs');
const path = require('path');
const M = require('./motifs');

const livres = (process.env.MOTIFS_LIVRES || '').split(',').filter(Boolean);
const liste = livres.length ? livres.map((k) => M.MOTIFS[k]).filter(Boolean) : M.liste();
const out = {
  version: 1,
  repere: 'carré unité [0,1]², y vers le bas',
  ordre_des_pieces: ['Fajr à Dhuhr (haut gauche)', 'Dhuhr à Asr (haut droit)', 'Asr à Maghrib (bas droit)', 'Maghrib à Isha (bas gauche)', 'Isha à Fajr (centre)'],
  joint: { fraction_du_cote: 0.035, minimum_points: 1.2 },
  defaut: process.env.MOTIF_DEFAUT || 'grenade',
  motifs: liste.map((m) => {
    const pieces = M.unitPieces(m.key);
    const chk = M.geom.check(pieces);
    if (!chk.ok) throw new Error(m.key + ' : ' + chk.problems.join(' ; '));
    return {
      cle: m.key,
      nom: m.nom,
      origine: m.origine,
      joint: m.joint || 1,
      aires: chk.areas,
      pieces: pieces.map((p) => p.map(([x, y]) => [+x.toFixed(5), +y.toFixed(5)])),
    };
  }),
};
const file = process.argv[2] || path.join(__dirname, 'out', 'motifs.json');
fs.writeFileSync(file, JSON.stringify(out, null, 1));
console.log('écrit', file, out.motifs.map((m) => m.cle).join(', '));
