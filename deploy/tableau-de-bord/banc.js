// Banc d'essai local et facultatif : ouvre index.html hors ligne avec les jeux d'un export, en simulant
// l'API « dash » du type Dashboard de claude.ai, sur grand écran et sur téléphone (400 px).
//
//   node deploy/tableau-de-bord/banc.js DOSSIER_EXPORT [--captures DOSSIER] [--page FICHIER]
//
// Il échoue (code 1) si la page a une erreur, si un tableau déborde sur téléphone, si le bloc
// « Cette semaine » dépasse un écran et demi, ou si un jeu non vide ne s'affiche pas.
// Il demande Playwright (npm install -g playwright), que la CI n'installe pas : les contrôles
// bloquants du contrat sont dans plugins/radar-decalage/tests/test_export.py.
const fs = require('fs');
const path = require('path');

function playwright() {
  try { return require('playwright'); } catch (e) { /* essai suivant */ }
  const root = require('child_process').execSync('npm root -g').toString().trim();
  return require(path.join(root, 'playwright'));
}

const args = process.argv.slice(2);
const dossier = args[0];
const captures = args.includes('--captures') ? args[args.indexOf('--captures') + 1] : null;
const pageFile = args.includes('--page') ? args[args.indexOf('--page') + 1] : path.join(__dirname, 'index.html');
if (!dossier || !fs.existsSync(path.join(dossier, 'manifest.json'))) {
  console.error("Donnez le dossier d'un export : node banc.js DOSSIER_EXPORT (il doit contenir manifest.json).");
  process.exit(2);
}
const manifest = JSON.parse(fs.readFileSync(path.join(dossier, 'manifest.json'), 'utf8'));
const data = {};
for (const j of manifest.jeux) data[j.id] = JSON.parse(fs.readFileSync(path.join(dossier, j.fichier), 'utf8')).rows;
const html = fs.readFileSync(pageFile, 'utf8');

const tokens = `:root{--color-fg:#1d1d1b;--color-fg-muted:#6b6a66;--color-bg:#faf9f6;--color-panel:#fff;--color-border-line:#e4e2dc;--color-ok:#2f7d4f;--color-warn:#a86512;--color-bad:#b3261e;
--font-anthropic-sans:system-ui,sans-serif;--font-anthropic-serif:Georgia,serif;--cds-font-size-caption:12px;--cds-font-size-body:14px;--cds-font-size-heading:18px;--cds-font-size-title:30px;--cds-font-weight-medium:600;
--cds-gap-xs:4px;--cds-gap-sm:8px;--cds-gap-md:16px;--cds-gap-lg:24px;--cds-gap-xl:40px;--cds-pad-sm:8px;--cds-pad-md:12px;--cds-pad-lg:18px;--cds-radius:10px;--cds-chart-grid:#eceae4;--cds-chart-muted:#c9c6bd;--cds-text-secondary:#6b6a66;--cds-surface-popover:#fff;--cds-border:#e4e2dc;--cds-shadow-popover:0 4px 16px rgba(0,0,0,.12);--c0:#3d5a99}
body{background:var(--color-bg);margin:0;padding:16px;font:14px system-ui}.dash-skeleton{background:#eee}`;
const mock = `
window.__errors = [];
window.addEventListener('error', e => window.__errors.push(String(e.message)));
const DATA = ${JSON.stringify(data)};
const calcs = {}, draws = {}, listeners = [];
window.d3 = { max: (a, f) => Math.max(...a.map(f)), range: (a, b, s) => { const r = []; for (let x = a; x < b; x += s) r.push(x); return r; } };
window.dash = {
  colors: ['var(--c0)'],
  calc: (id, o) => { calcs[id] = o; },
  data: (id) => {
    if (DATA[id]) return { status: 'ok', data: DATA[id] };
    if (calcs[id]) return { status: 'ok', data: calcs[id].fn(...calcs[id].inputs.map(i => DATA[i] || [])) };
    return { status: 'missing', data: [] };
  },
  draw: (name, fn) => {
    if (fn) { draws[name] = fn; return; }
    for (const el of document.querySelectorAll('[data-draw="' + name + '"]')) try { draws[name](el); } catch (e) { window.__errors.push(name + ': ' + e.message); }
  },
  onData: (fn) => { listeners.push(fn); }, params: () => ({}), setParams: () => {}, setLink: () => {},
};
window.__runDraws = () => {
  for (const fn of listeners) try { fn(); } catch (e) { window.__errors.push('onData: ' + e.message); }
  for (const n of Object.keys(draws)) dash.draw(n);
};
`;

(async () => {
  const { chromium } = playwright();
  const browser = await chromium.launch();
  const failures = [];
  for (const [width, name] of [[1280, 'grand écran'], [400, 'téléphone']]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));
    const body = html.replace(/<script>/g, '<script>try{').replace(/<\/script>/g, '}catch(e){window.__errors.push(e.message)}</script>');
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>${tokens}</style><script>${mock}</script><div id="dash-root">${body}</div><script>__runDraws()</script>`);
    // Toutes les rubriques (onglets) ouvertes, comme à l'impression, puis les dessins refaits à la bonne largeur ;
    // sur téléphone, les sections repliées sont ouvertes pour mesurer les tableaux.
    await page.evaluate((phone) => {
      for (const p of document.querySelectorAll('.rd-panel')) p.hidden = false;
      if (phone) for (const d of document.querySelectorAll('.rd-fold')) d.open = true;
      window.__runDraws();
    }, width < 520);
    const out = await page.evaluate((ids) => ({
      errors: window.__errors,
      pageWidth: document.documentElement.scrollWidth,
      wide: [...document.querySelectorAll('.rd-tablewrap, .rd-sec')]
        .filter((w) => w.offsetParent !== null && w.scrollWidth > w.clientWidth + 1)
        .map((w) => `${(w.querySelector('table') || w).id || w.id} ${w.scrollWidth}/${w.clientWidth}`),
      culprits: [...document.querySelectorAll('.rd-sec *')]
        .filter((e) => e.offsetParent !== null && e.getBoundingClientRect().right > document.documentElement.clientWidth)
        .filter((e) => ![...e.children].some((c) => c.getBoundingClientRect().right > document.documentElement.clientWidth))
        .slice(0, 8).map((e) => `${e.tagName.toLowerCase()}.${e.className} « ${e.textContent.trim().slice(0, 40)} » ${Math.round(e.getBoundingClientRect().right)} px`),
      week: Math.round(document.querySelector('#semaine').getBoundingClientRect().height),
      empty: ids.filter((id) => {
        const t = document.querySelector(`table[data-source="${id}"] tbody`);
        return t && !t.closest('[hidden]') && t.querySelectorAll('tr').length === 0;
      }),
      hiddenPrivate: [...document.querySelectorAll('[data-prive]')].filter((e) => e.hidden).map((e) => e.dataset.prive),
      total: document.documentElement.scrollHeight,
    }), Object.keys(data).filter((id) => data[id].length));
    const errs = [...out.errors, ...pageErrors];
    console.log(`${name} : hauteur ${out.total} px, « Cette semaine » ${out.week} px, blocs privés masqués : ${[...new Set(out.hiddenPrivate)].join(', ') || 'aucun'}`);
    if (errs.length) failures.push(`${name} : erreurs ${JSON.stringify(errs)}`);
    if (out.empty.length) failures.push(`${name} : tableaux vides alors que le jeu a des lignes : ${out.empty.join(', ')}`);
    if (width < 520) {
      if (out.wide.length) failures.push(`${name} : blocs qui débordent : ${out.wide.join(' ; ')} ; en cause : ${out.culprits.join(' ; ')}`);
      if (out.pageWidth > width) failures.push(`${name} : la page déborde (${out.pageWidth} px pour ${width})`);
      if (out.week > 1.5 * 900) failures.push(`${name} : « Cette semaine » fait ${out.week} px, plus d'un écran et demi`);
    }
    if (captures) {
      fs.mkdirSync(captures, { recursive: true });
      await page.screenshot({ path: path.join(captures, `page-${width}.png`), fullPage: true });
    }
    await page.close();
  }
  await browser.close();
  if (failures.length) {
    console.error(failures.map((f) => `ÉCHEC ${f}`).join('\n'));
    process.exit(1);
  }
  console.log('Banc réussi.');
})();
