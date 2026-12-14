// Produit, pour chaque écran : une page HTML autonome (polices locales) et un fichier .dc.html du canevas.
const fs = require('fs');
const path = require('path');
const FONTS = process.env.FONTS_DIR || path.join(__dirname, 'node_modules');
const EN = process.env.APP_LANG === 'en';
const OUT = path.join(__dirname, EN ? 'out-en' : 'out');
const LANG = EN ? 'en' : 'fr';
const mods = process.argv.slice(2).length ? process.argv.slice(2) : ['./screens1'];

const localFonts = `
@font-face{font-family:'Readex Pro';font-weight:160 700;src:url('file://${FONTS}/@fontsource-variable/readex-pro/files/readex-pro-latin-wght-normal.woff2') format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;}
@font-face{font-family:'Readex Pro';font-weight:160 700;src:url('file://${FONTS}/@fontsource-variable/readex-pro/files/readex-pro-latin-ext-wght-normal.woff2') format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF;}
@font-face{font-family:'Readex Pro';font-weight:160 700;src:url('file://${FONTS}/@fontsource-variable/readex-pro/files/readex-pro-arabic-wght-normal.woff2') format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC;}
@font-face{font-family:'Reem Kufi';font-weight:400 700;src:url('file://${FONTS}/@fontsource-variable/reem-kufi/files/reem-kufi-latin-wght-normal.woff2') format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD;}
@font-face{font-family:'Reem Kufi';font-weight:400 700;src:url('file://${FONTS}/@fontsource-variable/reem-kufi/files/reem-kufi-latin-ext-wght-normal.woff2') format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF;}
@font-face{font-family:'Reem Kufi';font-weight:400 700;src:url('file://${FONTS}/@fontsource-variable/reem-kufi/files/reem-kufi-arabic-wght-normal.woff2') format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC;}`;

const GF = 'https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300..700&amp;family=Reem+Kufi:wght@400..700&amp;display=swap';

function standalone(title, body, w, h) {
  return `<!doctype html><html lang="${LANG}"><head><meta charset="utf-8"><title>${title}</title><style>${localFonts}
body{margin:0;background:#888}button{font:inherit}a{color:inherit}</style></head><body><div style="width:${w}px;height:${h}px">${body}</div></body></html>`;
}

function dc(title, body, w, h) {
  return `<!doctype html>
<html lang="${LANG}">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous">
<link rel="stylesheet" href="${GF}">
<style>
body{margin:0}
a{color:#13203A}a:hover{color:#2743B8}
button{font:inherit}
</style>
</helmet>
${body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;
}

fs.mkdirSync(path.join(OUT, 'html'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'canvas', 'project'), { recursive: true });
const manifest = [];
for (const m of mods) {
  delete require.cache[require.resolve(m)];
  const screens = require(m);
  for (const [key, def] of Object.entries(screens)) {
    if (key.startsWith('_')) continue;
    const w = def.w || 390, h = def.h || 844;
    const body = def.html();
    if (/\{\{/.test(body)) throw new Error('accolades doubles dans ' + key);
    fs.writeFileSync(path.join(OUT, 'html', key + '.html'), standalone(def.title, body, w, h));
    fs.writeFileSync(path.join(OUT, 'canvas', 'project', key + '.dc.html'), dc(def.title, body, w, h));
    manifest.push({ key, title: def.title, w, h });
  }
}
fs.writeFileSync(path.join(OUT, 'manifest-' + mods.map((m) => path.basename(m)).join('-') + '.json'), JSON.stringify(manifest, null, 2));
console.log(manifest.map((m) => m.key).join('\n'));
