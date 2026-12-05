// Rend les sons de l'essai en fichiers .ogg pour Roblox, avec les recettes de la démo web
// (demo/index.html, « Sons ») : le vent, le duff en boucle (marche et combat) et les effets.
//
//   npm install playwright   (une fois ; Chromium s'installe avec : npx playwright install chromium)
//   node outils/rendre-sons.js
//
// Il faut aussi ffmpeg (avec libvorbis). Les fichiers vont dans sons/ ; l'auteur les importe dans
// Roblox (Creator Hub, Audio) et recopie leurs identifiants dans src/shared/Config.luau (SONS).
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const RACINE = path.join(__dirname, '..');
const SORTIE = path.join(RACINE, 'sons');
const TAUX = 44100;

// Ce qu'on rend : les pistes de musique (en boucle) et les effets (une fois).
const MUSIQUE = [
  { nom: 'vent', boucle: 24 },
  { nom: 'duff_marche', motif: 'marche', mesures: 4 },
  { nom: 'duff_combat', motif: 'combat', mesures: 4 },
];
const EFFETS = ['surgir', 'course', 'taille', 'lumiere', 'rayon', 'touche', 'faille', 'devoile', 'garde', 'attaque', 'dissipe', 'fuite', 'atoi', 'clic', 'duff', 'page'];

function wav(echantillons) {
  const donnees = Buffer.alloc(echantillons.length * 2);
  echantillons.forEach((x, i) => donnees.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(x * 32767))), i * 2));
  const tete = Buffer.alloc(44);
  tete.write('RIFF', 0); tete.writeUInt32LE(36 + donnees.length, 4); tete.write('WAVE', 8);
  tete.write('fmt ', 12); tete.writeUInt32LE(16, 16); tete.writeUInt16LE(1, 20); tete.writeUInt16LE(1, 22);
  tete.writeUInt32LE(TAUX, 24); tete.writeUInt32LE(TAUX * 2, 28); tete.writeUInt16LE(2, 32); tete.writeUInt16LE(16, 34);
  tete.write('data', 36); tete.writeUInt32LE(donnees.length, 40);
  return Buffer.concat([tete, donnees]);
}

(async () => {
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage();
  await page.goto('file://' + path.join(RACINE, 'demo', 'index.html'));
  await page.waitForFunction(() => window.IsnadRecettes, null, { timeout: 30000 });
  const tempo = await page.evaluate(() => Object.fromEntries(Object.entries(window.IsnadRecettes.MOTIFS).map(([k, m]) => [k, m.bpm])));

  // Rendu dans le navigateur, avec le même compresseur que la démo ; rend des nombres bruts.
  const rendre = (quoi) => page.evaluate(async ({ quoi, TAUX }) => {
    const R = window.IsnadRecettes;
    let duree, prelude = 0;
    if (quoi.boucle) { prelude = 4; duree = prelude + quoi.boucle + 2; }
    else if (quoi.motif) duree = (60 / R.MOTIFS[quoi.motif].bpm / 4) * 16 * (quoi.mesures + 1) + 0.5;
    else duree = 2.2;
    const ctx = new OfflineAudioContext(1, Math.ceil(duree * TAUX), TAUX);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ctx.destination);
    if (quoi.boucle) R.vent(ctx, comp, 0);
    else if (quoi.motif) { let t = 0; for (let i = 0; i <= quoi.mesures; i++) t += R.mesure(quoi.motif, ctx, comp, t, .8); }
    else R[quoi.effet](ctx, comp, 0.01);
    const tampon = await ctx.startRendering();
    return Array.from(tampon.getChannelData(0));
  }, { quoi, TAUX });

  // Une boucle sans couture : la fin se fond dans le début (vent) ; pour le duff, une mesure de
  // plus est jouée avant la boucle, et sa traîne tient lieu de celle du tour précédent.
  function boucler(x, quoi) {
    if (quoi.boucle) {
      const debut = 4 * TAUX, L = quoi.boucle * TAUX, F = 2 * TAUX, y = new Array(L);
      for (let i = 0; i < L; i++) {
        if (i < F) { const k = i / F; y[i] = x[debut + i] * Math.sqrt(k) + x[debut + i + L] * Math.sqrt(1 - k); } else y[i] = x[debut + i];
      }
      return y;
    }
    const B = Math.round((60 / tempo[quoi.motif] / 4) * 16 * TAUX);
    return x.slice(B, B + B * quoi.mesures);
  }
  // Un effet : on coupe le silence de la fin.
  function rogner(x) {
    let fin = x.length - 1;
    while (fin > 0 && Math.abs(x[fin]) < 1e-4) fin--;
    return x.slice(0, Math.min(x.length, fin + Math.round(0.05 * TAUX)));
  }
  // Un même gain pour tout un groupe, pour garder l'équilibre entre ses sons.
  function niveler(liste) {
    const crete = Math.max(...liste.map(s => s.donnees.reduce((m, v) => Math.max(m, Math.abs(v)), 0)));
    const k = crete > 0.95 ? 0.95 / crete : 1;
    for (const s of liste) s.donnees = s.donnees.map(v => v * k);
  }

  const musique = [];
  for (const m of MUSIQUE) musique.push({ nom: m.nom, donnees: boucler(await rendre(m), m) });
  const effets = [];
  for (const e of EFFETS) effets.push({ nom: e, donnees: rogner(await rendre({ effet: e })) });
  await navigateur.close();
  niveler(musique); niveler(effets);

  fs.mkdirSync(SORTIE, { recursive: true });
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'isnad-sons-'));
  for (const s of [...musique, ...effets]) {
    const brut = path.join(temp, s.nom + '.wav');
    fs.writeFileSync(brut, wav(s.donnees));
    const ogg = path.join(SORTIE, s.nom + '.ogg');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', brut, '-c:a', 'libvorbis', '-q:a', '4', ogg]);
    console.log(s.nom.padEnd(12), (s.donnees.length / TAUX).toFixed(2).padStart(6), 's', String(fs.statSync(ogg).size).padStart(8), 'octets');
  }
  fs.rmSync(temp, { recursive: true, force: true });
})();
