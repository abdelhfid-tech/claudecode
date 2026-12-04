# Source des planches

Ces scripts génèrent les planches de `design/`. Ils servent à corriger une planche ou à en ajouter une, pas à construire l'app : le code de l'app suit `charte.md` et le cahier des charges.

| Fichier | Rôle |
|---|---|
| `lib.js` | Couleurs, polices, carreau de zellige (six états), composants communs. |
| `screens1.js` à `screens4.js` | Un écran par entrée ; la clé est le nom du fichier PNG. |
| `build.js` | Écrit une page HTML autonome par écran dans `out/html/`, et le fichier du canevas dans `out/canvas/project/`. |
| `shots.js` | Capture chaque page en PNG : `node shots.js 2` pour le double de la résolution. |
| `contrast.js` | Recalcule les rapports de contraste de `charte.md`. |
| `times.js` | Recalcule les horaires de prière d'exemple (Paris, 12° et 18°). |

**Utilisation.**

```sh
npm install
npm run build
npm run shots
cp out/png/*.png ..
```

`shots.js` a besoin de Playwright et de Chromium. Les pages autonomes chargent les polices depuis `node_modules` ; la variable `FONTS_DIR` permet de pointer ailleurs.
