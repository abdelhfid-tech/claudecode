/* ISNAD 2.x — plateformes : la cible « steam » (la version pour ordinateur : Windows, macOS, Linux).
   Le décideur, 3 décembre : « iOS android steam etc » ; « Oui, tout le plan » (une cible PC pour Steam, proposée par
   l'agent). Steam ne joue pas de page web : il faut un programme. Le paquet web (web.js), tel quel, est posé dans une
   fenêtre Electron (plateformes/bureau/ : package.json et son verrou aux versions figées, main.js ; non versionnés :
   node_modules/, www/). Le jeu n'est pas modifié : resources/app/www/index.html est le paquet web, octet pour octet
   (contrôlé ici, dans chaque dossier fait).
   plateformes/sortie/steam/isnad-<numéro>-<plateforme>-<arch>.zip : un zip par plateforme (win32-x64, darwin-x64,
   darwin-arm64, linux-x64), le dossier du programme à sa racine — ce qu'on dépose dans un « depot » de Steamworks.
   Ni signé, ni notarisé (macOS), sans le SDK Steamworks (ni succès, ni Steam Cloud) : plateformes/steam.md.
   L'essai (essai steam, Linux seulement) : le programme lancé pour de vrai sous Xvfb, l'écran-titre, une partie neuve,
   la partie gardée après un redémarrage. */
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');

const BUREAU = path.join(__dirname, '..', '..', '..', 'plateformes', 'bureau');
const CIBLES = [['win32', 'x64'], ['darwin', 'x64'], ['darwin', 'arm64'], ['linux', 'x64']];

function installer() {
  if (fs.existsSync(path.join(BUREAU, 'node_modules', '@electron', 'packager', 'package.json'))) return;
  console.log('  (npm ci : les versions figées de plateformes/bureau/package-lock.json)');
  const r = spawnSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: BUREAU, stdio: 'inherit' });
  if (r.status !== 0) throw new Error('npm ci a échoué dans plateformes/bureau');
}

function versionElectron() {
  const L = JSON.parse(fs.readFileSync(path.join(BUREAU, 'package-lock.json'), 'utf8')).packages;
  return L['node_modules/electron'].version;
}

// le dossier de l'application dans un paquet fait (macOS : dans le .app)
function dossierApp(dos, plateforme) {
  return plateforme === 'darwin' ? path.join(dos, 'ISNAD.app', 'Contents', 'Resources', 'app') : path.join(dos, 'resources', 'app');
}

module.exports = {
  description: 'la version pour ordinateur (Steam) : le paquet web dans Electron, Windows, macOS et Linux, un zip par plateforme',
  async faire(C) {
    installer();
    const w = require('./web.js').faire(C), J = w.J;
    const www = path.join(BUREAU, 'www'); fs.rmSync(www, { recursive: true, force: true }); fs.mkdirSync(www, { recursive: true });
    fs.writeFileSync(path.join(www, 'index.html'), w.html);
    const SORTIE = path.join(C.SORTIE, 'steam'), FAIT = path.join(SORTIE, 'dossiers');
    fs.rmSync(SORTIE, { recursive: true, force: true }); fs.mkdirSync(FAIT, { recursive: true });
    const { packager } = require('module').createRequire(path.join(BUREAU, 'package.json'))('@electron/packager');
    const ev = versionElectron(), zips = [];
    for (const [plateforme, arch] of CIBLES) {
      const [dos] = await packager({
        dir: BUREAU, out: FAIT, name: 'ISNAD', executableName: 'isnad', platform: plateforme, arch, electronVersion: ev,
        appVersion: J.numero, buildVersion: String(J.numero), appCopyright: 'ISNAD', appBundleId: 'org.isnadgame.isnad',
        appCategoryType: 'public.app-category.role-playing-games', asar: false, prune: true, overwrite: true, quiet: true,
        ignore: [/^\/node_modules($|\/)/, /^\/\.gitignore$/, /^\/package-lock\.json$/],
        win32metadata: { CompanyName: 'ISNAD', ProductName: 'ISNAD', FileDescription: 'ISNAD', InternalName: 'isnad', OriginalFilename: 'isnad.exe' }
      });
      // le jeu dans le programme : le paquet web, octet pour octet ; rien d'autre que la fenêtre et sa description
      const app = dossierApp(dos, plateforme), page = fs.readFileSync(path.join(app, 'www', 'index.html'));
      if (!page.equals(Buffer.from(w.html, 'utf8'))) throw new Error(`ÉCART steam ${plateforme}-${arch} : la page posée n’est pas le paquet web`);
      const contenu = fs.readdirSync(app).sort().join(',');
      if (contenu !== 'main.js,package.json,www') throw new Error(`ÉCART steam ${plateforme}-${arch} : l’application contient ${contenu}`);
      const nom = `isnad-${J.numero}-${plateforme}-${arch}.zip`, z = path.join(SORTIE, nom);
      // zip du système : il garde les liens symboliques et les droits d'exécution (le .app de macOS, le programme Linux)
      const r = spawnSync('zip', ['-qry', z, '.'], { cwd: dos });
      if (r.status !== 0) throw new Error(`zip a échoué pour ${nom}`);
      zips.push(z);
      console.log(`✓ steam — ${path.relative(C.RACINE, z)} : ${C.mo(fs.statSync(z).size)} (Electron ${ev}), la page identique au paquet web`);
    }
    console.log('  NI SIGNÉ NI NOTARISÉ, sans le SDK Steamworks : plateformes/steam.md.');
    const linux = path.join(FAIT, 'ISNAD-linux-x64');
    return { page: path.join(dossierApp(linux, 'linux'), 'www', 'index.html'), html: w.html, J, zips, programme: path.join(linux, 'isnad') };
  }
};
