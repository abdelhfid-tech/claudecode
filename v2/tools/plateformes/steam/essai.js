/* ISNAD 2.x — l'essai de la version pour ordinateur (cible « steam ») : le programme Linux fait par
   `node v2/tools/plateformes.js steam`, lancé pour de vrai (Playwright, Electron, sous Xvfb : xvfb-run node …).
   Ce dossier n'est pas une cible. Preuves : la fenêtre s'ouvre sur l'écran-titre de la bonne version ; aucune requête
   hors du fichier (les polices sont embarquées) ; aucune erreur ; la page n'a ni Node ni require ; « Nouvelle partie »
   mène plus loin ; ce que la page garde (localStorage) est encore là après avoir quitté et relancé le programme.
   « PROGRAMME CONFORME », sinon « ÉCART ». */
const path = require('path'), fs = require('fs'), os = require('os');
const { _electron: electron } = require('playwright');
const RACINE = path.join(__dirname, '..', '..', '..', '..');
const PROG = path.join(RACINE, 'plateformes/sortie/steam/dossiers/ISNAD-linux-x64/isnad');
let ecarts = 0;
const dit = (ok, quoi) => { console.log(`${ok ? 'OK ' : 'ÉCART'} ${quoi}`); if (!ok) ecarts++; };

(async () => {
  if (!fs.existsSync(PROG)) { console.log('ÉCART le programme Linux est absent : node v2/tools/plateformes.js steam'); process.exit(1); }
  const donnees = fs.mkdtempSync(path.join(os.tmpdir(), 'isnad-bureau-'));   // un dossier de l'application neuf, gardé d'un lancement à l'autre
  const lancer = async () => { const a = await electron.launch({ executablePath: PROG, args: ['--no-sandbox', `--user-data-dir=${donnees}`] }); const p = await a.firstWindow(); return { a, p }; };
  const erreurs = [], dehors = [];
  let { a, p } = await lancer();
  p.on('pageerror', e => erreurs.push(String(e))); p.on('console', m => { if (m.type() === 'error') erreurs.push(m.text()); });
  p.on('request', r => { if (!/^(file|data|blob|about):/.test(r.url())) dehors.push(r.url()); });
  await p.waitForSelector('#title:not([hidden]) .vmenu button', { timeout: 30000 });
  const v = await p.evaluate(() => ({ version: window.ISNAD_VERSION, titre: document.title, node: typeof window.require + typeof window.process, polices: [...document.fonts].filter(f => f.status === 'loaded').length, taille: [innerWidth, innerHeight] }));
  const attendu = require(path.join(RACINE, 'v2/tools/plateformes/commun.js')).lireJeu().numero;
  dit(String(v.version).startsWith(attendu) && v.titre.includes(attendu), `l'écran-titre de la ${attendu} (${v.titre} · ${v.version})`);
  dit(v.node === 'undefinedundefined', `la page n'a ni require ni process (${v.node})`);
  dit(v.taille[0] >= 1200 && v.taille[1] >= 650, `la fenêtre, ${v.taille.join(' × ')}`);
  await p.evaluate(() => document.fonts.ready); const pol = await p.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').length);
  dit(pol > 0, `les polices embarquées sont chargées (${pol})`);
  const nouvelle = await p.evaluate(() => { const b = [...document.querySelectorAll('#title .vmenu button')].find(x => /Nouvelle partie|New game|جديدة/.test(x.textContent)); if (!b) return false; b.click(); return true; });
  await p.waitForTimeout(1500);
  const plusLoin = await p.evaluate(() => document.querySelector('#title') ? document.querySelector('#title').hidden || getComputedStyle(document.querySelector('#title')).display === 'none' : true);
  dit(nouvelle && plusLoin, '« Nouvelle partie » quitte l’écran-titre');
  await p.evaluate(() => localStorage.setItem('isnad.essai.bureau', 'gardé'));
  await a.close();
  ({ a, p } = await lancer());
  await p.waitForSelector('#title .vmenu button', { timeout: 30000 });
  const garde = await p.evaluate(() => localStorage.getItem('isnad.essai.bureau'));
  dit(garde === 'gardé', `ce que la page garde survit au redémarrage (${garde})`);
  await p.evaluate(() => localStorage.removeItem('isnad.essai.bureau'));
  await a.close();
  dit(!dehors.length, `aucune requête hors du fichier${dehors.length ? ' — ' + dehors.slice(0, 3).join(' | ') : ''}`);
  dit(!erreurs.length, `aucune erreur${erreurs.length ? ' — ' + erreurs.slice(0, 3).join(' | ') : ''}`);
  fs.rmSync(donnees, { recursive: true, force: true });
  console.log(ecarts ? `✗ ${ecarts} ÉCART(S)` : '✓ PROGRAMME CONFORME — la version pour ordinateur s’ouvre, joue et garde la partie');
  process.exit(ecarts ? 1 : 0);
})().catch(e => { console.log('ÉCART ' + e.stack); process.exit(1); });
