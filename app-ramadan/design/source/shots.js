// Capture chaque page autonome en PNG. Usage : node shots.js <échelle> [clé...]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const scale = +process.argv[2] || 1;
  const only = process.argv.slice(3);
  const base = path.join(__dirname, process.env.APP_LANG === 'en' ? 'out-en' : 'out');
  const dir = path.join(base, 'html');
  const outDir = path.join(base, scale === 1 ? 'png1x' : 'png');
  fs.mkdirSync(outDir, { recursive: true });
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.html')).filter((f) => !only.length || only.includes(f.replace('.html', '')));
  const b = await chromium.launch();
  for (const f of files) {
    const html = fs.readFileSync(path.join(dir, f), 'utf8');
    const m = html.match(/<div style="width:(\d+)px;height:(\d+)px">/);
    const w = +m[1], h = +m[2];
    const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
    await pg.goto('file://' + path.join(dir, f));
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForTimeout(150);
    await pg.screenshot({ path: path.join(outDir, f.replace('.html', '.png')), clip: { x: 0, y: 0, width: w, height: h } });
    await pg.close();
  }
  await b.close();
  console.log('ok', files.length);
})();
