// Vidéo verticale de présentation (1080 × 1920, 30 images/s), version anglaise.
// Usage : node render.js [--lang en|fr] [--vo voix/short-en.json] [--seconds N] [--frames a,b,c] [--out fichier.mp4]
//   --vo : cale les scènes et les légendes sur une voix off (minutage dans le JSON, son dans le MP3 voisin) et la mixe.
//   --frames : n'écrit que ces images (en secondes) en PNG dans out/frames/, pour vérifier la mise en page.
// Les écrans viennent des planches : ../source/out-en/png (APP_LANG=en npm run build && shots) ou ../*.png (français).
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const LANG = opt('lang', 'en');
process.env.APP_LANG = LANG;
const { C, APP, tilePieces } = require('../source/lib');

const W = 1080, H = 1920, FPS = 30;
const SRC = path.join(__dirname, '..', 'source');
const FONTS = path.join(SRC, 'node_modules', '@fontsource-variable');
const shotDir = LANG === 'en' ? path.join(SRC, 'out-en', 'png') : path.join(__dirname, '..');
const img = (key) => {
  const f = path.join(shotDir, key + '.png');
  if (!fs.existsSync(f)) throw new Error('écran manquant : ' + f);
  return 'file://' + f;
};

// ---------- Le scénario ----------
// Chaque scène : un écran dans le téléphone, une légende (lignes « h » en Reem Kufi, « s » en Readex Pro),
// une pièce du carreau qui se remplit (piece), et un geste animé (fx).
const T = (en, fr) => (LANG === 'en' ? en : fr);
const SCENES = [
  { key: '08-ecran-verrouille', d: 3.9, fx: 'tapStop',
    cap: [['h', T('After tarawih.', 'Après tarawih.')], ['h', T('Before suhoor.', 'Avant le suhoor.')], ['h', T('Still scrolling?', 'Toujours en train de scroller ?')]] },
  { key: '02-stop-respirer', d: 4.0, fx: 'breathe', piece: 0,
    cap: [['h', T('Tap Stop.', 'Touche Stop.')], ['s', T('Your apps pause for 10 minutes.', 'Tes apps se mettent en pause 10 minutes.')], ['s', T('You breathe.', 'Tu respires.')]] },
  { key: '03-stop-tracer', d: 3.8, fx: 'drift',
    cap: [['h', T('Then do something else.', 'Puis change de geste.')], ['s', T('Trace the star, walk, make wudu.', 'Trace l’étoile, marche, fais tes ablutions.')]] },
  { key: '13-accueil-fenetres', d: 4.0, piece: 1,
    cap: [['h', T('Five prayers.', 'Cinq prières.')], ['h', T('Five fresh starts a day.', 'Cinq départs par jour.')]] },
  { key: '05-bouclier-priere', d: 3.6,
    cap: [['h', T('At prayer time,', 'À l’heure de la prière,')], ['h', T('your phone waits for you.', 'ton téléphone t’attend.')]] },
  { key: '04-apres-ecart', d: 4.0, piece: 2,
    cap: [['h', T('A slip erases nothing.', 'Un écart n’efface rien.')], ['s', T('The next window is a fresh start.', 'La fenêtre suivante est un nouveau départ.')]] },
  { key: '09-mosaique', d: 3.8, fx: 'drift', piece: 3,
    cap: [['h', T('One day, one tile.', 'Un jour, un carreau.')], ['h', T('One month, thirty tiles.', 'Un mois, trente carreaux.')]] },
  { key: '11-cercle', d: 3.8,
    cap: [['h', T('Your group sees how many held.', 'Ta cordée voit combien ont tenu.')], ['h', T('Never who.', 'Jamais qui.')]] },
  { key: '10-carte-aid', d: 3.4, piece: 4, bg: C.nuit,
    cap: [['h', T('On Eid, share your Ramadan.', 'À l’Aïd, partage ton Ramadan.')]] },
];
const END = 5.2; // carte de fin
// Voix off : le JSON donne le début de chaque scène, de chaque ligne de légende (là où la voix la dit) et de la carte de fin.
const voPath = opt('vo', null);
const VO = voPath ? JSON.parse(fs.readFileSync(path.resolve(voPath), 'utf8')) : null;
if (VO) {
  VO.file = path.join(path.dirname(path.resolve(voPath)), VO.audio);
  if (VO.lang !== LANG) throw new Error('voix off en ' + VO.lang + ', vidéo en ' + LANG);
  if (VO.starts.length !== SCENES.length || VO.cues.some((c, i) => c.length !== SCENES[i].cap.length)) throw new Error('minutage de la voix off incomplet');
}
let acc = 0;
SCENES.forEach((sc, i) => {
  if (VO) { sc.t0 = VO.starts[i]; sc.t1 = i + 1 < SCENES.length ? VO.starts[i + 1] : VO.end; sc.cues = VO.cues[i]; }
  else { sc.t0 = acc; acc += sc.d; sc.t1 = acc; }
});
const END_T0 = VO ? VO.end : acc;
const TOTAL = +opt('seconds', VO ? VO.total : acc + END);

const endLines = [
  ['h', T('Five fresh starts a day.', 'Cinq départs par jour.')],
  ['s', T('Free for all of Ramadan.', 'Gratuite pendant tout le Ramadan.')],
  // Retiré le 14 décembre 2026 (D-20) : « Nothing leaves your phone. » était faux avec le compte obligatoire.
  ['s', T('iPhone and Android, before Ramadan 2027.', 'iPhone et Android, avant le Ramadan 2027.')],
  ['w', T('Join the waitlist: link in bio', 'Liste d’attente : lien en bio')],
];

// ---------- Le carreau (motif Grenade, ordre Fajr, Dhuhr, Asr, Maghrib, nuit) ----------
const WINC = [C.w1, C.w2, C.w3, C.w4, C.w5];
function tileSvg(id, size) {
  const shapes = tilePieces(size, Math.max(2, size * 0.035));
  const P = (pts) => pts.map((p) => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ');
  const outline = shapes.map((pts) => `<polygon points="${P(pts)}" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="${Math.max(1.5, size * 0.012).toFixed(2)}" stroke-linejoin="round"/>`).join('');
  const fills = shapes.map((pts, i) => `<polygon id="${id}-p${i}" points="${P(pts)}" fill="${WINC[i]}" opacity="0"/>`).join('');
  return `<svg id="${id}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">${outline}${fills}</svg>`;
}

const fontFace = (fam, dir, w) => ['latin', 'latin-ext', 'arabic'].map((sub) =>
  `@font-face{font-family:'${fam}';font-weight:${w};src:url('file://${FONTS}/${dir}/files/${dir}-${sub}-wght-normal.woff2') format('woff2');}`).join('\n');

const capHtml = (lines, cls) => lines.map(([k, t], j) => `<div class="ln ${k}" data-j="${j}">${t}</div>`).join('');

const html = `<!doctype html><html lang="${LANG}"><head><meta charset="utf-8"><style>
${fontFace('Readex Pro', 'readex-pro', '160 700')}
${fontFace('Reem Kufi', 'reem-kufi', '400 700')}
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:${C.nuit}}
#stage{position:relative;width:${W}px;height:${H}px;overflow:hidden;background:${C.nuit};font-family:'Readex Pro',sans-serif;color:#fff}
.cap{position:absolute;left:96px;top:196px;width:860px}
.ln{opacity:0;will-change:transform,opacity}
.ln.h{font-family:'Reem Kufi',sans-serif;font-weight:600;font-size:76px;line-height:1.08;letter-spacing:-0.005em;word-spacing:0.08em;margin-bottom:6px}
.ln.s{font-size:42px;line-height:1.3;color:${C.nuitTexte};margin-top:14px}
.ln.w{display:inline-block;margin-top:40px;font-size:40px;font-weight:600;color:${C.encre};background:#fff;border-radius:22px;padding:22px 34px}
#mark{position:absolute;left:96px;top:96px}
#phone{position:absolute;left:${(W - 635) / 2}px;top:650px;width:635px;height:1338px;border-radius:84px;background:#0B1430;
  box-shadow:0 0 0 2px rgba(255,255,255,0.16),0 40px 120px rgba(0,0,0,0.45);will-change:transform}
#screen{position:absolute;left:15px;top:15px;width:390px;height:844px;transform:scale(1.5513);transform-origin:0 0;border-radius:48px;overflow:hidden;background:${C.chaux}}
#screen .sc{position:absolute;left:0;top:0;width:390px;height:844px;opacity:0}
#screen .sc img{display:block;width:390px}
.fx{position:absolute;pointer-events:none;opacity:0}
#tap{left:0;top:0;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;border:3px solid #fff;background:rgba(255,255,255,0.25)}
#ring{left:0;top:0}
#end{position:absolute;left:0;top:0;width:${W}px;height:${H}px}
#endtile{position:absolute;left:${(W - 500) / 2}px;top:300px}
#endcap{position:absolute;left:96px;top:930px;width:888px}
#brand{position:absolute;left:96px;top:1660px;display:flex;align-items:baseline;gap:22px;opacity:0}
#brand .n{font-family:'Reem Kufi',sans-serif;font-weight:700;font-size:64px;line-height:1}
#brand .a{font-family:'Reem Kufi',sans-serif;font-weight:600;font-size:56px;color:#9DB0F5}
</style></head><body><div id="stage">
<div id="mark">${tileSvg('mk', 84)}</div>
${SCENES.map((sc, i) => `<div class="cap" id="cap${i}">${capHtml(sc.cap)}</div>`).join('')}
<div id="phone"><div id="screen">
${SCENES.map((sc, i) => `<div class="sc" id="sc${i}" style="background:${sc.bg || C.chaux}"><img src="${img(sc.key)}" alt=""></div>`).join('')}
<div class="fx" id="tap"></div>
<svg class="fx" id="ring" width="390" height="844" viewBox="0 0 390 844"><polygon id="ringp" fill="none" stroke="${C.w3}" stroke-width="3"/></svg>
</div></div>
<div id="end"><div id="endtile">${tileSvg('et', 500)}</div><div id="endcap">${capHtml(endLines)}</div>
<div id="brand"><span class="n">${APP.name}</span>${APP.ar ? `<span class="a" lang="ar" dir="rtl">${APP.ar}</span>` : ''}</div></div>
</div>
<script>
const SC = ${JSON.stringify(SCENES.map(({ t0, t1, fx, piece, cues }) => ({ t0, t1, fx, piece, cues })))};
const END_T0 = ${END_T0};
const VO = ${VO ? JSON.stringify({ endCues: VO.endCues, tile: VO.tile, tileStep: VO.tileStep, tapLead: VO.tapLead }) : 'null'};
const cl = (x) => Math.max(0, Math.min(1, x));
const pr = (t, a, b) => cl((t - a) / (b - a));
const eo = (x) => 1 - Math.pow(1 - x, 3);
const eio = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const $ = (id) => document.getElementById(id);
function octa(cx, cy, r) { const p = []; for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; p.push((cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1)); } return p.join(' '); }
// Coordonnées des gestes, en points de l'écran (390 × 844), relevées sur les planches.
const POS = window.POS = { stop: [73, 771], breath: [195, 296] };
function lines(el, t, tin, tout, cues) {
  el.querySelectorAll('.ln').forEach((ln) => {
    const j = +ln.dataset.j;
    // sans voix off, les lignes arrivent l'une après l'autre ; avec, chacune juste avant que la voix la dise
    const st = cues ? Math.max(tin + 0.05, cues[j] - 0.1) : tin + 0.12 + j * 0.32;
    const a = eo(pr(t, st, st + 0.5));
    const b = tout == null ? 1 : 1 - pr(t, tout - 0.28, tout);
    ln.style.opacity = (a * b).toFixed(3);
    ln.style.transform = 'translateY(' + ((1 - a) * 28).toFixed(1) + 'px)';
  });
}
window.renderAt = function (t) {
  // pièces du petit carreau : chaque scène marquée remplit la sienne
  for (let k = 0; k < 5; k++) {
    const s = SC.find((x) => x.piece === k);
    $('mk-p' + k).setAttribute('opacity', s ? eo(pr(t, s.t0 + 0.2, s.t0 + 0.7)).toFixed(3) : '0');
  }
  const endP = pr(t, END_T0, END_T0 + 0.6);
  $('mark').style.opacity = (1 - endP).toFixed(3);
  SC.forEach((s, i) => {
    const last = i === SC.length - 1;
    lines($('cap' + i), t, s.t0, last ? END_T0 + 0.3 : s.t1, s.cues);
    // écran : fondu enchaîné de 0,35 s au début de la scène
    const a = i === 0 ? 1 : eio(pr(t, s.t0 - 0.2, s.t0 + 0.15));
    const b = t < s.t0 - 0.2 ? 0 : 1;
    const next = SC[i + 1];
    const out = next ? (t >= next.t0 + 0.15 ? 0 : 1) : 1;
    $('sc' + i).style.opacity = (a * b * out).toFixed(3);
    let sc = 1, dy = 0;
    if (s.fx === 'drift') { const u = pr(t, s.t0, s.t1); sc = 1 + 0.06 * u; dy = -30 * u; }
    $('sc' + i).style.transform = 'translateY(' + dy.toFixed(1) + 'px) scale(' + sc.toFixed(4) + ')';
  });
  // le téléphone monte au début et descend à la fin
  const up = eo(pr(t, 0, 0.7)), down = eio(pr(t, END_T0, END_T0 + 0.7));
  $('phone').style.transform = 'translateY(' + ((1 - up) * 500 + down * 1400).toFixed(1) + 'px)';
  // gestes
  const s0 = SC[0], tapT = s0.t1 - (VO ? VO.tapLead : 1.0);
  const tp = pr(t, tapT - 0.35, tapT + 0.45);
  $('tap').style.left = POS.stop[0] + 'px'; $('tap').style.top = POS.stop[1] + 'px';
  $('tap').style.opacity = (tp > 0 && tp < 1 ? Math.sin(Math.PI * tp) : 0).toFixed(3);
  $('tap').style.transform = 'scale(' + (1.25 - 0.35 * Math.sin(Math.PI * Math.min(1, tp * 1.4))).toFixed(3) + ')';
  const s1 = SC.find((x) => x.fx === 'breathe');
  const bp = pr(t, s1.t0 + 0.3, s1.t1);
  const r = 70 + 44 * (0.5 - 0.5 * Math.cos(bp * Math.PI * 2 * 1.0));
  $('ringp').setAttribute('points', octa(POS.breath[0], POS.breath[1], r));
  $('ring').style.opacity = (t > s1.t0 && t < s1.t1 ? 0.9 * Math.min(1, pr(t, s1.t0 + 0.2, s1.t0 + 0.6)) * (1 - pr(t, s1.t1 - 0.3, s1.t1)) : 0).toFixed(3);
  // carte de fin : le grand carreau se remplit pièce par pièce, puis le texte
  const t5 = VO ? VO.tile : END_T0 + 0.6, step = VO ? VO.tileStep : 0.22;
  for (let k2 = 0; k2 < 5; k2++) $('et-p' + k2).setAttribute('opacity', eo(pr(t, t5 + k2 * step, t5 + 0.4 + k2 * step)).toFixed(3));
  $('endtile').style.opacity = eo(pr(t, END_T0 + 0.3, END_T0 + 0.8)).toFixed(3);
  lines($('endcap'), t, VO ? END_T0 : END_T0 + 1.3, null, VO && VO.endCues);
  $('brand').style.opacity = eo(pr(t, END_T0 + 2.9, END_T0 + 3.4)).toFixed(3);
};
</script></body></html>`;

(async () => {
  const outDir = path.join(__dirname, 'out');
  fs.mkdirSync(outDir, { recursive: true });
  const htmlPath = path.join(outDir, 'compose-' + LANG + '.html');
  fs.writeFileSync(htmlPath, html);
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  await pg.goto('file://' + htmlPath);
  await pg.evaluate(() => document.fonts.ready);
  await pg.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  const frames = opt('frames', null);
  if (frames) {
    fs.mkdirSync(path.join(outDir, 'frames'), { recursive: true });
    for (const s of frames.split(',').map(Number)) {
      await pg.evaluate((t) => window.renderAt(t), s);
      await pg.screenshot({ path: path.join(outDir, 'frames', `${LANG}-${s.toFixed(2)}.png`) });
    }
    await b.close();
    console.log('frames', frames);
    return;
  }
  const out = opt('out', path.join(outDir, `short-${LANG}.mp4`));
  const n = Math.round(TOTAL * FPS);
  // son : la voix off ramenée à -16 LUFS (niveau courant pour la parole sur mobile), sinon une piste muette
  const audio = VO
    ? ['-i', VO.file, '-filter_complex', '[1:a]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad[a]', '-map', '0:v', '-map', '[a]']
    : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'];
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    ...audio, '-shortest', '-t', TOTAL.toFixed(3),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) {
    await pg.evaluate((t) => window.renderAt(t), i / FPS);
    const buf = await pg.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.log(`${i}/${n}`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  await b.close();
  console.log('ok', out, (TOTAL).toFixed(1) + ' s');
})();
