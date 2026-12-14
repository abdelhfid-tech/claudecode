const lib = require('./lib');
const { L, C, F, s, MOTIFS, icon, btn, screen, h1 } = lib;

// Planche 19 : cadre de l'Aïd à imprimer (D-21, proposée, à valider par le décideur).
// À gauche, l'écran 10 avec le bouton texte du cadre ; à droite, la page 1 du PDF fixe,
// en A4 pour le français, en Lettre US pour l'anglais, à 3,5 pixels par mm.
// La place A porte un tirage 10 × 15 cm (4 × 6 in) de la carte de la planche 10 ; la place B
// reste vide ; aucune ligne ne porte de prénom. Cotes : spécification D-21, sections 2.4 à 2.6.

const EN = lib.LANG === 'en';
const MM = 3.5; // pixels par mm sur la planche
const PT = 25.4 / 72; // 1 point typographique, en mm

// Feuille en paysage ; marges de la page 1 (zone utile de 264 × 190 mm centrée).
const PAPIER = EN
  ? { w: 279.4, h: 215.9, mx: 7.7, my: 12.95 }
  : { w: 297, h: 210, mx: 16.5, my: 10 };
// Tirage photo : 10 × 15 cm en français, 4 × 6 in en anglais.
const TIRAGE = EN ? { w: 101.6, h: 152.4 } : { w: 100, h: 150 };

// Page 1, dans la zone utile (mm).
const PLACES = [[35, 6], [151, 6]]; // places A et B, 110 × 160
const PLACE = { w: 110, h: 160 };
const LIGNES = [[47, 133], [163, 249]]; // lignes pour écrire un prénom, à y 178
const COUPE_X = 264; // repère de coupe, à droite seulement : la page 1 ouvre la frise

const f2 = (n) => n.toFixed(2);

// La carte de la planche 10, telle quelle (390 × 693).
function carte() {
  return require('./screens3')['10-carte-aid'].html();
}

// Équerre de coin, à l'intérieur de la place, son bord extérieur sur le coin :
// bras de 10 mm, épaisseur 0,8 mm, bouts francs (dx, dy : sens vers l'intérieur).
function equerre(x, y, dx, dy) {
  const b = 10, e = 0.8;
  const pts = [[x, y], [x + dx * b, y], [x + dx * b, y + dy * e], [x + dx * e, y + dy * e], [x + dx * e, y + dy * b], [x, y + dy * b]];
  return `<polygon points="${pts.map((p) => f2(p[0]) + ',' + f2(p[1])).join(' ')}" fill="${C.encre2}"/>`;
}

// Étoile à huit pointes du motif Grenade (pièce centrale du carreau, motifs/grenade.js),
// inscrite dans un carré de `taille` mm centré sur (cx, cy), pleine, en Encre.
function etoile(cx, cy, taille) {
  const pts = MOTIFS.unitPieces('grenade')[4];
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const k = taille / Math.max(x1 - x0, y1 - y0);
  const P = pts.map(([x, y]) => f2(cx + (x - (x0 + x1) / 2) * k) + ',' + f2(cy + (y - (y0 + y1) / 2) * k)).join(' ');
  return `<polygon points="${P}" fill="${C.encre}"/>`;
}

// Page 1 du cadre : dessin en SVG, en mm ; le tirage de la carte posé par-dessus, dans la place A.
function page1() {
  const { w, h, mx, my } = PAPIER;
  const W = Math.round(w * MM), H = Math.round(h * MM);
  const kx = W / w, ky = H / h;
  const X = (x) => mx + x, Y = (y) => my + y; // zone utile -> feuille
  let g = '';
  // places : filet Trait de 0,3 mm, puis une équerre Encre douce dans chaque coin
  for (const [px, py] of PLACES) {
    const x = X(px), y = Y(py), x2 = x + PLACE.w, y2 = y + PLACE.h;
    g += `<rect x="${f2(x)}" y="${f2(y)}" width="${PLACE.w}" height="${PLACE.h}" fill="none" stroke="${C.trait}" stroke-width="0.3"/>`;
    g += equerre(x, y, 1, 1) + equerre(x2, y, -1, 1) + equerre(x2, y2, -1, -1) + equerre(x, y2, 1, -1);
  }
  // lignes pour écrire un prénom, sans mot
  for (const [a, b] of LIGNES) g += `<line x1="${f2(X(a))}" y1="${f2(Y(178))}" x2="${f2(X(b))}" y2="${f2(Y(178))}" stroke="${C.encre2}" stroke-width="0.3"/>`;
  // repères de coupe, 4 mm, en haut et en bas
  for (const [a, b] of [[0, 4], [186, 190]]) g += `<line x1="${f2(X(COUPE_X))}" y1="${f2(Y(a))}" x2="${f2(X(COUPE_X))}" y2="${f2(Y(b))}" stroke="${C.encre2}" stroke-width="0.3"/>`;
  // colonne du titre, centrée sur x 15 ; lignes de base de la spécification (section 2.4).
  // Mesuré dans Chromium : le mot le plus large (« Ramadan », 16 pt) fait 25,6 mm, sous la limite de 28 mm ;
  // la règle du passage à 14 pt (et 20 pt pour « 1448 ») ne s'applique donc pas.
  const cx = X(15);
  const txt = (y, size, weight, fam, col, t) => `<text x="${f2(cx)}" y="${f2(Y(y))}" text-anchor="middle" style="${s({ fontFamily: fam, fontWeight: weight, fontSize: f2(size * PT) + 'px' })}" fill="${col}">${t}</text>`;
  g += etoile(cx, Y(67), 14);
  g += txt(85, 16, '600', F.kufi, C.encre, L('Notre', 'Our'));
  g += txt(91.5, 16, '600', F.kufi, C.encre, 'Ramadan');
  g += txt(103, 22, '700', F.kufi, C.encre, '1448');
  g += txt(111, 11, '400', F.texte, C.encre2, L('Aïd al-Fitr', 'Eid al-Fitr'));
  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="${s({ position: 'absolute', left: '0', top: '0', display: 'block' })}">${g}</svg>`;

  // tirage de la carte dans la place A, centré ; image entière : la carte occupe toute la hauteur,
  // une bande blanche de chaque côté ; un filet Trait autour du tirage.
  const tx = X(PLACES[0][0]) + (PLACE.w - TIRAGE.w) / 2, ty = Y(PLACES[0][1]) + (PLACE.h - TIRAGE.h) / 2;
  const cw = (TIRAGE.h * 390) / 693; // largeur de la carte dans le tirage, en mm
  const echelle = (TIRAGE.h * ky) / 693;
  const tirage = `<div style="${s({ position: 'absolute', left: f2(tx * kx) + 'px', top: f2(ty * ky) + 'px', width: f2(TIRAGE.w * kx) + 'px', height: f2(TIRAGE.h * ky) + 'px', background: C.blanc, boxShadow: '0 0 0 1px ' + C.trait, overflow: 'hidden' })}">
    <div style="${s({ position: 'absolute', left: f2(((TIRAGE.w - cw) / 2) * kx) + 'px', top: '0', width: '390px', height: '693px', transform: 'scale(' + echelle.toFixed(5) + ')', transformOrigin: '0 0' })}">${carte()}</div>
  </div>`;

  return { html: `<div style="${s({ position: 'relative', width: W + 'px', height: H + 'px', background: C.blanc, boxShadow: '0 1px 0 ' + C.chauxProfond, overflow: 'hidden' })}">${svg}${tirage}</div>`, W, H };
}

// Écran 10 : la carte, le partage, puis le bouton texte du cadre et son adresse (spécification D-21, section 3.1).
function ecranCarte() {
  const second = (top, t) => `<p style="${s({ position: 'absolute', left: '24px', right: '24px', top: top + 'px', margin: '0', textAlign: 'center', fontSize: '14px', lineHeight: '1.4', color: C.encre2, textWrap: 'balance' })}">${t}</p>`;
  const cadre = btn(L('Cadre de l’Aïd à imprimer', 'Printable Eid frame'), { kind: 'text' })
    .replace('<button type="button"', `<button type="button" aria-description="${L('Ouvre une page web.', 'Opens a web page.')}"`);
  const inner = `
<button type="button" aria-label="${L('Retour', 'Back')}" style="${s({ position: 'absolute', left: '16px', top: '60px', width: '40px', height: '40px', padding: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', cursor: 'pointer' })}">${icon('back', 22, C.encre, 2)}</button>
<div style="${s({ position: 'absolute', left: '24px', right: '24px', top: '100px' })}">${h1(L('Carte de l’Aïd', 'Eid card'), { size: 30 })}</div>
<div style="${s({ position: 'absolute', left: '69px', top: '148px', width: '252px', height: '448px', borderRadius: '20px', overflow: 'hidden', background: C.nuit })}">
  <div style="${s({ width: '390px', height: '693px', transform: 'scale(' + (448 / 693).toFixed(5) + ')', transformOrigin: '0 0' })}">${carte()}</div>
</div>
<div style="${s({ position: 'absolute', left: '24px', right: '24px', top: '620px' })}">${btn(L('Partager ma carte', 'Share my card'))}</div>
<div style="${s({ position: 'absolute', left: '24px', right: '24px', top: '684px' })}">${cadre}</div>
${second(730, L('Pour coller ta carte à côté d’autres cartes, de photos ou de dessins.', 'To glue your card next to other cards, photos or drawings.'))}
${second(773, L('deen4parents.app/cadre', 'deen4parents.app/frame'))}`;
  return screen(inner);
}

function planche() {
  const pg = page1();
  return `<div style="${s({ width: '1600px', height: '940px', position: 'relative', overflow: 'hidden', background: C.chauxProfond, color: C.encre, fontFamily: F.texte, fontSize: '16px', lineHeight: '1.5' })}">
  <div style="${s({ position: 'absolute', left: '48px', top: '48px' })}">${ecranCarte()}</div>
  <p style="${s({ position: 'absolute', left: '502px', top: '56px', margin: '0', fontSize: '16px', fontWeight: '500', lineHeight: '1.4', color: C.encre2, whiteSpace: 'nowrap' })}">${L('Page 1 sur 3 · A4 paysage, 297 × 210 mm', 'Page 1 of 3 · US Letter landscape, 11 × 8.5 in')}</p>
  <div style="${s({ position: 'absolute', left: '502px', top: '102px' })}">${pg.html}</div>
</div>`;
}

module.exports = {
  '19-cadre-aid': { title: L('Cadre de l’Aïd à imprimer', 'Printable Eid frame'), w: 1600, h: 940, html: planche },
};
