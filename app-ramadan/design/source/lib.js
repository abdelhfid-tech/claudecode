// Bibliothèque de rendu des écrans : jetons, carreaux, icônes, composants.
// Tout est produit en HTML statique avec styles en ligne, pour servir à la fois
// aux captures locales et aux planches du canevas.

// Langue des planches : APP_LANG=en pour la version anglaise (vidéo de présentation, 14 décembre 2026).
const LANG = process.env.APP_LANG === 'en' ? 'en' : 'fr';
const L = (fr, en) => (LANG === 'en' ? en : fr);
// Nom public tranché le 14 décembre 2026 (D-4) : « Deen4grands » en français, « Deen4parents » en anglais.
// Aucun nom arabe affiché tant qu'il n'est pas validé : ar reste vide.
const APP = { name: L('Deen4grands', 'Deen4parents'), ar: '' };

const C = {
  chaux: '#F1F3F2',
  chauxProfond: '#E3E8E6',
  blanc: '#FFFFFF',
  encre: '#13203A',
  encre2: '#4D586B',
  trait: '#CBD3D0',
  nuit: '#101C3D',
  nuitTexte: '#D7DCE8',
  nuitTexte2: '#9AA6BF',
  w1: '#2FA7A0', // Fajr à Dhuhr, turquoise
  w2: '#E3A72F', // Dhuhr à Asr, miel
  w3: '#1F7A5A', // Asr à Maghrib, émeraude
  w4: '#6B2D5C', // Maghrib à Isha, aubergine
  w5: '#2743B8', // Isha à Fajr, cobalt
  w1Texte: '#1B6E7A',
  w2Texte: '#8A5A00',
  terre: '#C8A98C',
  or: '#D9A93A',
  orSombre: '#7A5A16', // trait intérieur de la reprise
  orSombreNuit: '#A07A1E', // le même sur fond Nuit, plus clair pour ne pas se fondre dans le joint
  aVenir: '#808B88', // contour des pièces à venir : 3:1 sur la chaux (WCAG 1.4.11)
  dispense: '#FBFCFC',
};
const WIN = ['w1', 'w2', 'w3', 'w4', 'w5'];
const WIN_NOMS = LANG === 'en'
  ? ['Fajr to Dhuhr', 'Dhuhr to Asr', 'Asr to Maghrib', 'Maghrib to Isha', 'Isha to Fajr']
  : ['Fajr à Dhuhr', 'Dhuhr à Asr', 'Asr à Maghrib', 'Maghrib à Isha', 'Isha à Fajr'];

const F = {
  kufi: "'Reem Kufi', 'Readex Pro', sans-serif",
  texte: "'Readex Pro', system-ui, sans-serif",
};

// objet de style -> chaîne
function s(o) {
  return Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()) + ': ' + v)
    .join('; ');
}
const px = (n) => n + 'px';

// ---------- Carreau de zellige : 5 pièces, motif Grenade ----------
// Ordre des pièces : coin haut-gauche (Fajr à Dhuhr), haut-droit (Dhuhr à Asr), bas-droit
// (Asr à Maghrib), bas-gauche (Maghrib à Isha), centre (Isha à Fajr). Le motif change la forme
// des pièces, jamais leur sens. Les motifs sont dans motifs/. Grenade est le seul motif de l'app
// (D-16, 4 décembre 2026) ; les autres sont dans motifs/reserve/, hors du registre.
// états : tenue | reprise | terre | dispense | encours | avenir
const MOTIFS = require('./motifs');
let motifDefaut = 'grenade';
function setMotifDefaut(k) { motifDefaut = k; }

function tilePieces(c, gap, motif) {
  const key = motif || motifDefaut;
  const unit = MOTIFS.unitPieces(key);
  const h = (gap * ((MOTIFS.MOTIFS[key] && MOTIFS.MOTIFS[key].joint) || 1)) / 2; // un motif peut élargir son joint
  return unit.map((pts) => MOTIFS.geom.inset(pts.map(([x, y]) => [x * c, y * c]), h));
}
let clipSeq = 0;
// Émail des pièces tenues : « biais » (dégradé clair depuis le coin haut-gauche, par défaut) ou « copie »
// (ancienne version : la pièce réduite, qui redessinait la silhouette à l'intérieur des formes complexes).
const GLACURE = process.env.GLACURE || 'biais';
const GLACURE_OP = +(process.env.GLACURE_OP || 0.3);

function tileSvgInner(x, y, c, states, opt) {
  opt = opt || {};
  const dark = !!opt.dark;
  const gap = opt.gap == null ? Math.max(1.2, c * 0.035) : opt.gap;
  const shapes = tilePieces(c, gap, opt.motif);
  const P = (pts) => pts.map((p) => (x + p[0]).toFixed(2) + ',' + (y + p[1]).toFixed(2)).join(' ');
  const sw = Math.max(1, c * 0.014);
  // Motifs qui distinguent les états sans la couleur (EX-ACC-02) :
  // en terre = points fins ; dispense = hachures. Un identifiant par taille.
  const step = Math.max(2.6, c * 0.07);
  const opT = c < 60 ? 0.8 : 0.55; // points plus marqués aux petites tailles
  const kk = String(Math.round(step * 10)) + (dark ? 'd' : 'c') + (c < 60 ? 'p' : '');
  const idT = 'pt-terre-' + kk;
  const idD = 'pt-disp-' + kk;
  const usesT = (states || []).some((v) => v === 'terre' || v === 'reprise');
  const usesD = (states || []).some((v) => v === 'dispense');
  let out = '';
  if (usesT || usesD) {
    out += '<defs>';
    if (usesT) out += `<pattern id="${idT}" patternUnits="userSpaceOnUse" width="${step.toFixed(2)}" height="${step.toFixed(2)}"><circle cx="${(step / 2).toFixed(2)}" cy="${(step / 2).toFixed(2)}" r="${Math.max(0.45, step * 0.16).toFixed(2)}" fill="#8F6F52" fill-opacity="${opT}"/></pattern>`;
    if (usesD) out += `<pattern id="${idD}" patternUnits="userSpaceOnUse" width="${step.toFixed(2)}" height="${step.toFixed(2)}" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="${step.toFixed(2)}" stroke="${dark ? '#7A86AA' : '#A9B4B0'}" stroke-width="${Math.max(0.5, step * 0.14).toFixed(2)}"/></pattern>`;
    out += '</defs>';
  }
  shapes.forEach((pts, i) => {
    const st = (states && states[i]) || 'avenir';
    const col = C[WIN[i]];
    if (st === 'tenue') {
      out += `<polygon points="${P(pts)}" fill="${col}"/>`;
      if (opt.glaze !== false && c >= 24) {
        // reflet de la glaçure : la pièce réduite et décalée vers le haut-gauche, découpée par la pièce
        const id = 'gz' + (++clipSeq);
        if (GLACURE === 'copie') {
          const [cx, cy] = MOTIFS.geom.centroid(pts);
          const sp = pts.map((p) => [cx + (p[0] - cx) * 0.6 - c * 0.025, cy + (p[1] - cy) * 0.6 - c * 0.025]);
          out += `<clipPath id="${id}"><polygon points="${P(pts)}"/></clipPath><polygon points="${P(sp)}" fill="#FFFFFF" fill-opacity="0.12" clip-path="url(#${id})"/>`;
        } else {
          // reflet en biais : un dégradé clair qui part du coin haut-gauche de la pièce et s'éteint avant son milieu,
          // le même pour toutes les formes, sans redessiner la silhouette de la pièce à l'intérieur d'elle-même
          const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
          const x0 = x + Math.min(...xs), y0 = y + Math.min(...ys);
          const w = Math.max(...xs) - Math.min(...xs), hh = Math.max(...ys) - Math.min(...ys);
          const k = 0.5 * Math.min(w, hh) + 0.15 * Math.max(w, hh);
          out += `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x0.toFixed(2)}" y1="${y0.toFixed(2)}" x2="${(x0 + k).toFixed(2)}" y2="${(y0 + k).toFixed(2)}"><stop offset="0" stop-color="#FFFFFF" stop-opacity="${GLACURE_OP}"/><stop offset="0.55" stop-color="#FFFFFF" stop-opacity="${(GLACURE_OP * 0.45).toFixed(3)}"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient><polygon points="${P(pts)}" fill="url(#${id})"/>`;
        }
      }
    } else if (st === 'reprise') {
      // reprise = en terre + filet d'or ; un trait sombre juste à l'intérieur de l'or la distingue
      // d'« en terre » sans la couleur (l'or et la terre ont presque la même luminance).
      const id = 'rp' + (++clipSeq);
      const dl = Math.max(0.6, sw * 0.45);
      out += `<polygon points="${P(pts)}" fill="${C.terre}"/><polygon points="${P(pts)}" fill="url(#${idT})"/>`
        + `<clipPath id="${id}"><polygon points="${P(pts)}"/></clipPath><polygon points="${P(pts)}" fill="none" stroke="${dark ? C.orSombreNuit : C.orSombre}" stroke-width="${(2 * (sw * 0.85 + dl)).toFixed(2)}" stroke-linejoin="round" clip-path="url(#${id})"/>`
        + `<polygon points="${P(pts)}" fill="none" stroke="${C.or}" stroke-width="${(sw * 1.7).toFixed(2)}" stroke-linejoin="round"/>`;
    } else if (st === 'terre') {
      out += `<polygon points="${P(pts)}" fill="${C.terre}"/><polygon points="${P(pts)}" fill="url(#${idT})"/>`;
    } else if (st === 'dispense') {
      out += `<polygon points="${P(pts)}" fill="${dark ? '#3A4668' : C.dispense}" stroke="${dark ? '#56628A' : C.trait}" stroke-width="${sw.toFixed(2)}" stroke-linejoin="round"/><polygon points="${P(pts)}" fill="url(#${idD})"/>`;
    } else if (st === 'encours') {
      out += `<polygon points="${P(pts)}" fill="${col}" fill-opacity="0.30" stroke="${col}" stroke-width="${(sw * 2).toFixed(2)}" stroke-linejoin="round"/>`;
    } else {
      out += `<polygon points="${P(pts)}" fill="none" stroke="${dark ? 'rgba(255,255,255,0.22)' : C.aVenir}" stroke-width="${sw.toFixed(2)}" stroke-linejoin="round"/>`;
    }
  });
  return out;
}

function tile(c, states, opt) {
  opt = opt || {};
  const label = opt.label || L('Carreau du jour', "Today's tile");
  return `<svg width="${c}" height="${c}" viewBox="0 0 ${c} ${c}" role="img" aria-label="${label}" style="${s({ display: 'block', flexShrink: 0 })}">${tileSvgInner(0, 0, c, states, opt)}</svg>`;
}

// Gouttière : 1 px de plus que le joint entre deux carreaux, dès 30 px, pour que chaque coin reste attaché
// à son jour (avis du jury des motifs). Pas de gouttière sur la carte de l'Aïd ni en décor : passer gouttiere: 0.
function mosaic(days, cols, c, opt) {
  opt = opt || {};
  const g = opt.gouttiere != null ? opt.gouttiere : (c >= 30 ? 1 : 0);
  const rows = Math.ceil(days.length / cols);
  let inner = '';
  days.forEach((st, i) => { inner += tileSvgInner((i % cols) * (c + g), Math.floor(i / cols) * (c + g), c, st, opt); });
  const w = cols * (c + g) - g, h = rows * (c + g) - g;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${opt.label || L('Les carreaux du mois', "This month's tiles")}" style="display: block">${inner}</svg>`;
}

// octogone plein (bouton Stop, avatars, pastilles)
function octPoints(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 8 + (i * Math.PI) / 4;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts.map((p) => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ');
}
function octagon(size, fill, opt) {
  opt = opt || {};
  const r = size / 2;
  const stroke = opt.stroke ? ` stroke="${opt.stroke}" stroke-width="${opt.strokeWidth || 2}"` : '';
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="display: block"><polygon points="${octPoints(r, r, r - (opt.inset || 1))}" fill="${fill}"${stroke}/></svg>`;
}

// ---------- Données simulées cohérentes ----------
function rng(seed) { let x = seed; return () => (x = (x * 9301 + 49297) % 233280) / 233280; }

// Mois simulé : jours 1..12 (jour 12 en cours), jour 5 en dispense.
function moisSimule(opt) {
  opt = opt || {};
  const r = rng(opt.seed || 11);
  const days = [];
  const total = opt.total || 30;
  const courant = opt.courant || 12; // jour en cours (1-indexé) ; 0 = mois fini
  const faible = [0.94, 0.9, 0.86, 0.8, 0.62]; // la nuit est la plus fragile
  for (let d = 1; d <= total; d++) {
    if (opt.dispense && opt.dispense.includes(d)) { days.push(['dispense', 'dispense', 'dispense', 'dispense', 'dispense']); continue; }
    if (courant && d > courant) { days.push(['avenir', 'avenir', 'avenir', 'avenir', 'avenir']); continue; }
    if (courant && d === courant) { days.push(opt.aujourdhui || ['tenue', 'tenue', 'encours', 'avenir', 'avenir']); continue; }
    const st = [];
    for (let w = 0; w < 5; w++) {
      const p = r();
      const pr = Math.min(0.97, faible[w] + (d > 10 ? 0.05 : 0) + (d > 20 ? 0.03 : 0));
      if (p < pr) st.push('tenue');
      else st.push(r() < 0.55 ? 'reprise' : 'terre');
    }
    days.push(st);
  }
  return days;
}
function compte(days) {
  const n = { tenue: 0, reprise: 0, terre: 0, dispense: 0, encours: 0, avenir: 0 };
  days.forEach((d) => d.forEach((x) => n[x]++));
  return n;
}

// ---------- Icônes en trait ----------
function icon(name, size, color, sw) {
  size = size || 24; color = color || C.encre; sw = sw || 1.8;
  const a = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display: block; flex-shrink: 0"`;
  const paths = {
    tile: '<polygon points="8,3 16,3 21,8 21,16 16,21 8,21 3,16 3,8"/>',
    grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1"/>',
    cercle: '<circle cx="12" cy="5" r="2.2"/><circle cx="18.5" cy="15" r="2.2"/><circle cx="5.5" cy="15" r="2.2"/><path d="M8.4 6.6 6.4 12.4M15.6 6.6l2 5.8M8 16.8h8"/>',
    moi: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    walk: '<circle cx="13" cy="4.5" r="2"/><path d="M9 21l2.5-6 2.5 2v4M11.5 15l-1-4.5 3.5-2 2 3.5 3 1M10.5 10.5 7 12l-1 3"/>',
    water: '<path d="M12 3c3.5 4.5 6 7.6 6 10.5a6 6 0 0 1-12 0C6 10.6 8.5 7.5 12 3z"/>',
    door: '<path d="M5 21V4h10v17M15 6h4v15M11 12h.01"/>',
    pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    send: '<path d="M4 12 20 4l-6 16-2.5-6.5z"/><path d="M11.5 13.5 20 4"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    shield: '<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/>',
    face: '<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/><path d="M9 9v1.5M15 9v1.5M12 9v4h-1M9.5 16c1.5 1 3.5 1 5 0"/>',
    camera: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8.5 7 10 4.5h4L15.5 7"/><circle cx="12" cy="13.5" r="3.5"/>',
    chevron: '<path d="M9 5l7 7-7 7"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17h.01"/>',
  };
  return `<svg ${a}>${paths[name] || ''}</svg>`;
}

// ---------- Composants ----------
function tabBar(active, dark) {
  const items = [
    ['tile', L("Aujourd'hui", 'Today')], ['grid', L('Mon mois', 'My month')], ['cercle', L('Cordée', 'Group')], ['moi', L('Moi', 'Me')],
  ];
  const bg = dark ? C.nuit : C.blanc;
  const off = dark ? C.nuitTexte2 : C.encre2;
  const on = dark ? '#FFFFFF' : C.encre;
  const cells = items.map(([ic, lab], i) => {
    const isOn = i === active;
    const col = isOn ? on : off;
    return `<a href="#" style="${s({ flex: '1', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', paddingTop: '10px', textDecoration: 'none', color: col, fontFamily: F.texte, fontSize: '12px', fontWeight: isOn ? '600' : '400' })}"${isOn ? ' aria-current="page"' : ''}>${icon(ic, 24, col, isOn ? 2.1 : 1.7)}<span>${lab}</span></a>`;
  }).join('');
  return `<nav aria-label="${L('Navigation principale', 'Main navigation')}" style="${s({ position: 'absolute', left: '0', right: '0', bottom: '0', height: '84px', background: bg, borderTop: '1px solid ' + (dark ? 'rgba(255,255,255,0.10)' : C.chauxProfond), display: 'flex', alignItems: 'flex-start', paddingBottom: '20px', boxSizing: 'border-box' })}">${cells}</nav>`;
}

function btn(label, opt) {
  opt = opt || {};
  const kind = opt.kind || 'primary';
  const dark = !!opt.dark;
  let st = {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', height: px(opt.h || 52), padding: '0 20px',
    borderRadius: '14px', fontFamily: F.texte, fontSize: '16px', fontWeight: '600', textDecoration: 'none', boxSizing: 'border-box',
    border: 'none', cursor: 'pointer', width: opt.w || '100%', flex: opt.flex,
  };
  if (kind === 'primary') Object.assign(st, { background: opt.bg || (dark ? '#FFFFFF' : C.encre), color: opt.fg || (dark ? C.encre : '#FFFFFF') });
  if (kind === 'secondary') Object.assign(st, { background: 'transparent', color: dark ? '#FFFFFF' : C.encre, border: '1.5px solid ' + (dark ? 'rgba(255,255,255,0.45)' : C.encre) });
  if (kind === 'quiet') Object.assign(st, { background: dark ? 'rgba(255,255,255,0.10)' : C.chauxProfond, color: dark ? '#FFFFFF' : C.encre });
  if (kind === 'text') Object.assign(st, { background: 'transparent', color: dark ? C.nuitTexte : C.encre, height: px(opt.h || 44), fontWeight: '500', textDecoration: 'underline', textUnderlineOffset: '3px' });
  if (opt.disabled) Object.assign(st, { opacity: '0.55' });
  const ic = opt.icon ? icon(opt.icon, 20, st.color, 2) : '';
  return `<button type="button"${opt.disabled ? ' disabled' : ''} style="${s(st)}">${ic}<span>${label}</span></button>`;
}

function screen(inner, opt) {
  opt = opt || {};
  return `<div style="${s({ width: '390px', height: '844px', boxSizing: 'border-box', position: 'relative', overflow: 'hidden', background: opt.bg || C.chaux, color: opt.fg || C.encre, fontFamily: F.texte, fontSize: '16px', lineHeight: '1.5' })}">${inner}</div>`;
}

function h1(text, opt) {
  opt = opt || {};
  return `<h1 style="${s({ margin: '0', fontFamily: F.kufi, fontWeight: opt.weight || '600', fontSize: px(opt.size || 30), lineHeight: opt.lh || '1.15', letterSpacing: '-0.005em', wordSpacing: '0.08em', color: opt.color })}">${text}</h1>`;
}
function p(text, opt) {
  opt = opt || {};
  return `<p style="${s({ margin: opt.margin || '0', fontSize: px(opt.size || 16), lineHeight: opt.lh || '1.5', color: opt.color, fontWeight: opt.weight, maxWidth: opt.max })}">${text}</p>`;
}

module.exports = { APP, LANG, L, C, WIN, WIN_NOMS, F, s, px, MOTIFS, setMotifDefaut, tilePieces, tile, mosaic, octagon, octPoints, tileSvgInner, moisSimule, compte, icon, tabBar, btn, screen, h1, p, rng };
