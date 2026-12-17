# Source des planches

Ces scripts génèrent les planches de `design/`. Ils servent à corriger une planche ou à en ajouter une, pas à construire l'app : le code de l'app suit `charte.md` et le cahier des charges.

| Fichier | Rôle |
|---|---|
| `lib.js` | Couleurs, polices, carreau (six états, motif Grenade), composants communs. |
| `motifs/` | `grenade.js`, le seul motif de l'app (cinq parts dans le carré unité, D-16), `geom.js` pour la géométrie commune (décalage du joint, contrôle du pavage), `index.js` pour le registre. Le registre ne lit ni les sous-dossiers ni les fichiers dont le nom commence par `_`. |
| `motifs/reserve/` | Les motifs hors de l'app : Fès, Séville et Bursa (vérifiés, écartés par le choix de Grenade seul), Kairouan, Tolède et Cordoue (écartés par le jury). Raisons dans `LISEZ-MOI.md`. |
| `screens1.js` à `screens4.js` | Un écran par entrée ; la clé est le nom du fichier PNG. |
| `screens5.js` | Planche 19, `19-cadre-aid` : cadre de l'Aïd à imprimer (D-21, proposée, à valider). L'écran 10 avec le bouton texte du cadre, et la page 1 du PDF à 3,5 pixels par mm (A4 en français, Lettre US en anglais), avec un tirage 10 × 15 cm de la carte de la planche 10 dans la première place. Planche de 1600 × 940. |
| `motif-sheet.js` | Feuille d'essai d'un motif : tailles de 18 à 136 points, six états, le mois en clair et de nuit, carte de l'Aïd, niveaux de gris et trois simulations de daltonisme. `--check` contrôle la géométrie de tous les motifs, `--all` les compare. |
| `export-motifs.js` | Écrit `motifs.json`, la géométrie que lit l'app (Grenade seul). |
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

**Version anglaise.** Les écrans sont bilingues : chaque texte passe par `L('français', 'English')` de `lib.js`. `APP_LANG=en node build.js …` puis `APP_LANG=en node shots.js 2` écrivent `out-en/` (HTML, canevas, PNG) ; la sortie française reste identique octet pour octet. Le canevas anglais de Claude Design (« Deen4parents, screens (English) ») et la vidéo de `../video/` en sont tirés.

`shots.js` a besoin de Playwright et de Chromium. Les pages autonomes chargent les polices depuis `node_modules` ; la variable `FONTS_DIR` permet de pointer ailleurs.

**Motif.** Toutes les planches sont dessinées en Grenade (`lib.js`, `motifDefaut`). Pour essayer un motif de la réserve sans le livrer : `node -e` avec `require('./motifs/reserve/<clé>.js')`, ou le copier un moment dans `motifs/` et lancer `node motif-sheet.js <clé>`.

**Ajouter un motif.** Le décideur a choisi un seul motif (D-16) : tout ajout, et tout retour d'un choix de motif, demande son accord (cahier, section 4.10). Le modèle est `motifs/grenade.js` ; un fichier de `motifs/reserve/` revient dans `motifs/` en corrigeant son `require('../geom')` en `require('./geom')`, puis `node motif-sheet.js --check <clé>`.

**Maquette cliquable (17 décembre 2026).** `npm run maquette` (ou `node proto.js`) écrit `../maquette/index.html` : les 16 écrans de téléphone des planches, reliés entre eux dans une seule page, à parcourir au doigt. `APP_LANG=en node proto.js` écrit `../maquette/index-en.html`. Les liens entre écrans sont dans l'objet `R` de `proto.js`, par début de texte du bouton ; la respiration de Stop et l'attente de 5 s avant Instagram sont animées. Ce n'est pas l'app : rien n'est enregistré ni envoyé. Elle est en ligne dans Claude, privée au porteur : « Deen4parents, maquette cliquable ».
