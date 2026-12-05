// Recopie les données du récit (src/shared/Recit.luau) dans la démo web (demo/index.html), entre
// les lignes « // RECIT:DEBUT » et « // RECIT:FIN », pour que la démo dise exactement les mêmes
// répliques que le jeu Roblox.
//
//   node outils/recit-vers-demo.js            recopie
//   node outils/recit-vers-demo.js --verifier  dit seulement si la copie est à jour (code 1 sinon)
//
// Seules les tables et valeurs simples « Recit.NOM = … » sont lues ; les fonctions du module sont
// réécrites à la main dans la démo.
const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..');
const SOURCE = path.join(RACINE, 'src', 'shared', 'Recit.luau');
const DEMO = path.join(RACINE, 'demo', 'index.html');

function lire(src) {
  let i = 0;
  const erreur = m => { throw new Error(`Recit.luau, signe ${i} : ${m}`); };
  function blancs() {
    for (;;) {
      if (/\s/.test(src[i] || '')) { i++; continue; }
      if (src.startsWith('--[[', i)) { const f = src.indexOf(']]', i); i = f < 0 ? src.length : f + 2; continue; }
      if (src.startsWith('--', i)) { const f = src.indexOf('\n', i); i = f < 0 ? src.length : f + 1; continue; }
      return;
    }
  }
  function chaine() {
    const q = src[i++]; let s = '';
    while (src[i] !== q) {
      if (i >= src.length) erreur('chaîne non fermée');
      if (src[i] === '\\') { const c = src[i + 1]; s += c === 'n' ? '\n' : c === 't' ? '\t' : c; i += 2; } else s += src[i++];
    }
    i++; return s;
  }
  function valeur() {
    blancs();
    const c = src[i];
    if (c === '"' || c === "'") return chaine();
    if (c === '{') return table();
    const m = /^-?\d+(\.\d+)?/.exec(src.slice(i));
    if (m) { i += m[0].length; return Number(m[0]); }
    for (const [mot, v] of [['true', true], ['false', false], ['nil', null]]) if (src.startsWith(mot, i) && !/\w/.test(src[i + mot.length])) { i += mot.length; return v; }
    erreur('valeur inattendue : ' + src.slice(i, i + 20));
  }
  function table() {
    i++; const pos = [], noms = {}; let nommes = 0;
    for (;;) {
      blancs();
      if (src[i] === '}') { i++; break; }
      const m = /^([A-Za-z_]\w*)\s*=(?!=)/.exec(src.slice(i));
      if (m) { i += m[0].length; noms[m[1]] = valeur(); nommes++; } else pos.push(valeur());
      blancs();
      if (src[i] === ',' || src[i] === ';') i++;
    }
    if (nommes && pos.length) erreur('table mêlant positions et noms : ' + JSON.stringify(Object.keys(noms)));
    return nommes ? noms : pos;
  }
  const donnees = {};
  const re = /^Recit\.([A-Z_][A-Z0-9_]*)\s*=\s*/gm;
  let m;
  while ((m = re.exec(src))) { i = m.index + m[0].length; donnees[m[1]] = valeur(); }
  return donnees;
}

const donnees = lire(fs.readFileSync(SOURCE, 'utf8'));
const bloc = '// RECIT:DEBUT (copie de src/shared/Recit.luau par outils/recit-vers-demo.js ; ne pas modifier ici)\nconst RECIT = '
  + JSON.stringify(donnees, null, 1).replace(/\n\s*/g, ' ') + ';\n// RECIT:FIN';
const demo = fs.readFileSync(DEMO, 'utf8');
const avant = demo.indexOf('// RECIT:DEBUT'), apres = demo.indexOf('// RECIT:FIN');
if (avant < 0 || apres < 0) { console.error('Marques RECIT:DEBUT / RECIT:FIN absentes de demo/index.html'); process.exit(2); }
const nouvelle = demo.slice(0, avant) + bloc + demo.slice(apres + '// RECIT:FIN'.length);
if (process.argv.includes('--verifier')) {
  if (nouvelle === demo) { console.log('La démo dit le même récit que Recit.luau.'); process.exit(0); }
  console.error('La démo n’est pas à jour : lance node outils/recit-vers-demo.js'); process.exit(1);
}
fs.writeFileSync(DEMO, nouvelle);
console.log('Récit recopié dans la démo :', Object.keys(donnees).join(', '));
