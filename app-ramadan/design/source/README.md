# Source des planches

Ces scripts génèrent les planches de `design/`. Ils servent à corriger une planche ou à en ajouter une, pas à construire l'app : le code de l'app suit `charte.md` et le cahier des charges.

| Fichier | Rôle |
|---|---|
| `lib.js` | Couleurs, polices, carreau de zellige (six états, motif au choix), composants communs. |
| `motifs/` | Un fichier par motif du carreau (cinq pièces dans le carré unité), `geom.js` pour la géométrie commune (décalage du joint, contrôle du pavage), `index.js` pour le registre. |
| `screens1.js` à `screens5.js` | Un écran par entrée ; la clé est le nom du fichier PNG. `screens5.js` porte l'écran de choix du motif et la planche des motifs. |
| `motif-sheet.js` | Feuille d'essai d'un motif : tailles de 18 à 136 points, six états, mosaïques claire et de nuit, carte de l'Aïd, niveaux de gris et trois simulations de daltonisme. `--check` contrôle la géométrie de tous les motifs, `--all` les compare. |
| `export-motifs.js` | Écrit `motifs.json`, la géométrie que lit l'app. |
| `build.js` | Écrit une page HTML autonome par écran dans `out/html/`, et le fichier du canevas dans `out/canvas/project/`. |
| `shots.js` | Capture chaque page en PNG : `node shots.js 2` pour le double de la résolution. |
| `contrast.js` | Recalcule les rapports de contraste de `charte.md`. |
| `times.js` | Recalcule les horaires de prière d'exemple (Paris, 12° et 18°). |

**Utilisation.**

```sh
npm install
npm run motifs      # contrôle du pavage de chaque motif
npm run build
npm run shots
cp out/png/*.png ..
npm run json        # écrit ../motifs.json
```

`shots.js` a besoin de Playwright et de Chromium. Les pages autonomes chargent les polices depuis `node_modules` ; la variable `FONTS_DIR` permet de pointer ailleurs.

**Ajouter un motif.** Écrire `motifs/<clé>.js` sur le modèle de `motifs/fes.js`, puis `node motif-sheet.js --check <clé>` et `node motif-sheet.js <clé>`. Le motif n'entre dans la liste livrée (variable `MOTIFS_LIVRES` des scripts) qu'après l'accord du décideur (cahier, section 4.10).
