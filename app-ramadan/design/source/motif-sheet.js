// Feuille d'essai d'un motif, ou comparaison de tous les motifs.
//   node motif-sheet.js <clé> [échelle]   -> out/motifs/<clé>.png (+ contrôle géométrique en console)
//   node motif-sheet.js --all [échelle]   -> out/motifs/_comparaison.png
//   node motif-sheet.js --check           -> contrôle géométrique de tous les motifs
// La feuille montre : tailles de 18 à 136 px, les six états, des jours mêlés, la mosaïque du mois
// (clair, nuit, carte de l'Aïd à deux états), et les mêmes états sans couleur et sous trois
// simulations de daltonisme (Machado 2009).
const fs = require('fs');
const path = require('path');
const L = require('./lib');
const { C, s, tile, mosaic, MOTIFS } = L;
const FONTS = process.env.FONTS_DIR || path.join(__dirname, 'node_modules');

const argv = process.argv.slice(2);
const OUT = path.join(__dirname, 'out', 'motifs');
fs.mkdirSync(OUT, { recursive: true });

const ALL5 = (st) => [st, st, st, st, st];
const JOURS = [
  ['tenue', 'tenue', 'encours', 'avenir', 'avenir'],
  ['tenue', 'terre', 'reprise', 'dispense', 'tenue'],
  ['reprise', 'tenue', 'tenue', 'terre', 'tenue'],
  ['terre', 'tenue', 'tenue', 'tenue', 'terre'],
];
const ETATS = [['tenue', 'Tenue'], ['encours', 'En cours'], ['avenir', 'À venir'], ['terre', 'En terre'], ['reprise', 'Reprise'], ['dispense', 'Dispense']];

const FILTRES = `<svg width="0" height="0" style="position:absolute"><defs>
<filter id="f-deuter" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="0.367322 0.860646 -0.227968 0 0  0.280085 0.672501 0.047413 0 0  -0.011820 0.042940 0.968881 0 0  0 0 0 1 0"/></filter>
<filter id="f-protan" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="0.152286 1.052583 -0.204868 0 0  0.114503 0.786281 0.099216 0 0  -0.003882 -0.048116 1.051998 0 0  0 0 0 1 0"/></filter>
<filter id="f-tritan" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="1.255528 -0.076749 -0.178779 0 0  -0.078411 0.930809 0.147602 0 0  0.004733 0.691367 0.303900 0 0  0 0 0 1 0"/></filter>
</defs></svg>`;

const label = (t, o) => `<div style="${s(Object.assign({ fontSize: '13px', color: C.encre2, marginTop: '4px' }, o || {}))}">${t}</div>`;
const h2 = (t, dark) => `<h2 style="${s({ margin: '22px 0 10px', fontSize: '17px', fontWeight: '600', color: dark ? '#FFFFFF' : C.encre })}">${t}</h2>`;
const row = (inner, o) => `<div style="${s(Object.assign({ display: 'flex', alignItems: 'flex-end', gap: '22px', flexWrap: 'wrap' }, o || {}))}">${inner}</div>`;
const cell = (svg, t, o) => `<div style="${s({ display: 'flex', flexDirection: 'column', alignItems: 'center' })}">${svg}${t ? label(t, o) : ''}</div>`;

function page(body, w) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>
@font-face{font-family:'Readex Pro';font-weight:160 700;src:url('file://${FONTS}/@fontsource-variable/readex-pro/files/readex-pro-latin-wght-normal.woff2') format('woff2');}
body{margin:0;background:${C.chaux};font-family:'Readex Pro',system-ui,sans-serif;color:${C.encre}}
</style></head><body>${FILTRES}<div id="root" style="width:${w}px;padding:24px 28px 28px;box-sizing:border-box">${body}</div></body></html>`;
}

function etatsEtJours(motif, filtre) {
  const f = filtre ? `filter:url(#${filtre})` : '';
  const g = filtre === 'gris' ? 'filter:grayscale(1)' : f;
  const et = ETATS.map(([st, t]) => cell(tile(64, ALL5(st), { motif, label: t }), t)).join('');
  const jr = JOURS.map((d, i) => cell(tile(84, d, { motif, label: 'Jour ' + (i + 1) }), 'jour ' + (i + 1))).join('');
  return `<div style="${g}">${row(et + '<span style="width:18px"></span>' + jr)}</div>`;
}

function feuille(key) {
  const m = MOTIFS.MOTIFS[key];
  const mois = L.moisSimule({ courant: 12, dispense: [5] });
  const fini = L.moisSimule({ courant: 99, seed: 7 });
  const aid = fini.map((d) => d.map((x) => (x === 'tenue' ? 'tenue' : 'avenir')));
  const tailles = [18, 24, 32, 46, 68, 96, 136];
  const body = `
<h1 style="margin:0;font-size:24px;font-weight:600">${m.nom} <span style="font-weight:400;color:${C.encre2};font-size:15px">(${key})</span></h1>
<p style="margin:4px 0 0;font-size:14px;color:${C.encre2};max-width:900px">${m.origine || ''}</p>
${h2('Tailles : tout tenu, puis un jour en cours')}
${row(tailles.map((t) => cell(tile(t, ALL5('tenue'), { motif: key, glaze: t >= 24, gap: t <= 18 ? 0.8 : undefined }), t + ' px')).join(''))}
${row(tailles.map((t) => cell(tile(t, JOURS[0], { motif: key, glaze: t >= 24, gap: t <= 18 ? 0.8 : undefined }), t + ' px')).join(''), { marginTop: '12px' })}
${h2('Les six états, puis quatre jours mêlés')}
${etatsEtJours(key)}
<div style="display:flex;gap:28px;align-items:flex-start;margin-top:8px">
  <div>${h2('Mois en cours, 68 px')}${mosaic(mois, 5, 68, { motif: key })}</div>
  <div>${h2('Mois fini, 40 px')}${mosaic(fini, 6, 40, { motif: key })}${h2('Widget, 24 px')}${mosaic(fini.slice(0, 10), 10, 24, { motif: key, glaze: false })}</div>
  <div style="background:${C.nuit};padding:4px 22px 22px;border-radius:14px">${h2('Nuit : bouclier 84 et 46 px, mosaïque 48 px', true)}
    ${row(tile(84, JOURS[0], { motif: key, dark: true }) + tile(46, JOURS[0], { motif: key, dark: true }) + tile(46, JOURS[1], { motif: key, dark: true }))}
    <div style="margin-top:14px">${mosaic(mois, 5, 48, { motif: key, dark: true })}</div>
    ${h2("Carte de l'Aïd : tenu ou non", true)}${mosaic(aid, 6, 36, { motif: key, dark: true, gouttiere: 0 })}
  </div>
</div>
${h2('Sans couleur (niveaux de gris)')}${etatsEtJours(key, 'gris')}
${h2('Deutéranopie')}${etatsEtJours(key, 'f-deuter')}
${h2('Protanopie')}${etatsEtJours(key, 'f-protan')}
${h2('Tritanopie')}${etatsEtJours(key, 'f-tritan')}
`;
  return page(body, 1440);
}

function comparaison() {
  const ms = MOTIFS.liste();
  const fini = L.moisSimule({ courant: 99, seed: 7 });
  const rows = ms.map((m) => {
    const k = m.key;
    return `<div style="display:flex;gap:22px;align-items:center;padding:14px 0;border-top:1px solid ${C.chauxProfond}">
  <div style="width:170px"><div style="font-size:19px;font-weight:600">${m.nom}</div><div style="font-size:12.5px;color:${C.encre2};line-height:1.35">${m.origine || ''}</div></div>
  ${cell(tile(120, ALL5('tenue'), { motif: k }), '')}
  ${cell(tile(96, JOURS[1], { motif: k }), '')}
  ${cell(tile(68, JOURS[0], { motif: k }), '')}
  ${cell(tile(46, JOURS[2], { motif: k }), '')}
  ${cell(tile(24, JOURS[1], { motif: k, glaze: false }), '')}
  ${cell(tile(18, ALL5('reprise'), { motif: k, glaze: false, gap: 0.8 }), '')}
  ${mosaic(fini.slice(0, 18), 6, 34, { motif: k })}
  <div style="background:${C.nuit};padding:10px;border-radius:10px">${mosaic(fini.slice(0, 12), 4, 30, { motif: k, dark: true })}</div>
  <div style="filter:grayscale(1)">${tile(68, JOURS[1], { motif: k })}</div>
</div>`;
  }).join('');
  return page(`<h1 style="margin:0 0 8px;font-size:24px;font-weight:600">Motifs du carreau : comparaison</h1>${rows}`, 1440);
}

async function shoot(html, file, scale) {
  const { chromium } = require('playwright');
  const htmlPath = path.join(OUT, file.replace('.png', '.html'));
  fs.writeFileSync(htmlPath, html);
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: scale || 1 });
  await pg.goto('file://' + htmlPath);
  await pg.evaluate(() => document.fonts.ready);
  const h = await pg.evaluate(() => document.getElementById('root').getBoundingClientRect().height);
  await pg.setViewportSize({ width: 1440, height: Math.ceil(h) });
  await pg.screenshot({ path: path.join(OUT, file), fullPage: true });
  await b.close();
  console.log('écrit', path.join(OUT, file));
}

function rapport(key) {
  const r = MOTIFS.geom.check(MOTIFS.unitPieces(key));
  const noms = ['haut-gauche', 'haut-droit', 'bas-droit', 'bas-gauche', 'centre'];
  console.log(`${key} : ${r.ok ? 'géométrie correcte' : 'PROBLÈMES : ' + r.problems.join(' ; ')}`);
  console.log('  aires : ' + r.areas.map((a, i) => noms[i] + ' ' + (a * 100).toFixed(1) + ' %').join(', '));
  console.log(`  couverture ${(r.coverage * 100).toFixed(2)} %, recouvrement ${(r.overlap * 100).toFixed(2)} %, trous ${(r.holes * 100).toFixed(2)} %`);
  return r.ok;
}

(async () => {
  if (argv[0] === '--check') {
    let ok = true;
    const keys = argv[1] ? [argv[1]] : MOTIFS.liste().map((m) => m.key);
    for (const k of keys) { try { ok = rapport(k) && ok; } catch (e) { ok = false; console.error(k + ' : ' + e.message); } }
    for (const [f, e] of Object.entries(MOTIFS.ERREURS)) console.error('Erreur de chargement de ' + f + ' :\n' + e);
    process.exit(ok ? 0 : 1);
  }
  if (argv[0] === '--all') { await shoot(comparaison(), '_comparaison.png', +argv[1] || 1); return; }
  const key = argv[0];
  if (!key || !MOTIFS.MOTIFS[key]) {
    console.error('motif inconnu : ' + key + '. Motifs chargés : ' + Object.keys(MOTIFS.MOTIFS).join(', '));
    for (const [f, e] of Object.entries(MOTIFS.ERREURS)) console.error('Erreur de chargement de ' + f + ' :\n' + e);
    process.exit(1);
  }
  rapport(key);
  await shoot(feuille(key), key + '.png', +argv[1] || 1);
})();
