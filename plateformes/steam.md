# Steam : la version pour ordinateur (Windows, macOS, Linux)

Demande du décideur, 3 décembre : « iOS android steam etc » ; « Oui, tout le plan ». Steam ne joue pas de page web : il lui
faut un programme. La cible `steam` pose le **paquet web, tel quel** (`node v2/tools/plateformes.js web`), dans une fenêtre
**Electron** (`plateformes/bureau/` : `package.json` et son verrou aux versions figées, `main.js`). Le jeu n'est pas
modifié : dans chaque programme, `www/index.html` est le paquet web, octet pour octet (contrôlé à chaque construction).

## Les commandes

```sh
node v2/tools/plateformes.js steam                     # sortie/steam/isnad-<numéro>-<plateforme>-<arch>.zip (npm ci au besoin)
xvfb-run -a node v2/tools/plateformes/steam/essai.js   # le programme Linux lancé pour de vrai : « PROGRAMME CONFORME »
```

Quatre zips, un par « depot » de Steamworks, le dossier du programme à leur racine :

| Zip | Ce qu'on lance |
|---|---|
| `isnad-<n>-win32-x64.zip` | `isnad.exe` |
| `isnad-<n>-darwin-x64.zip` (Mac Intel) et `isnad-<n>-darwin-arm64.zip` (Mac Apple) | `ISNAD.app` |
| `isnad-<n>-linux-x64.zip` | `isnad` |

## Ce que fait la fenêtre (`plateformes/bureau/main.js`)

- 1280 × 720 au départ, redimensionnable (640 × 360 au moins), sans barre de menus (sur macOS : Quitter et l'édition seuls).
  **F11** : plein écran (le bouton du jeu marche aussi).
- La page n'a aucun accès au système (`contextIsolation`, `sandbox`, pas de Node). Elle ne navigue jamais hors de son
  fichier ; un lien `https` s'ouvre dans le navigateur du joueur.
- La partie est gardée par la page elle-même (comme dans un navigateur), dans le dossier de l'application :
  `%APPDATA%\ISNAD` (Windows), `~/Library/Application Support/ISNAD` (macOS), `~/.config/ISNAD` (Linux). « Ta partie »
  (exporter, importer) marche comme sur le web : l'enregistrement ouvre la fenêtre « Enregistrer sous » du système.

## L'essai (`steam/essai.js`)

Le programme Linux, lancé sous Xvfb : l'écran-titre de la bonne version, la fenêtre à sa taille, les polices embarquées
chargées, aucune requête hors du fichier, aucune erreur, ni `require` ni `process` dans la page, « Nouvelle partie »
qui quitte l'écran-titre, ce que la page garde encore là après avoir quitté et relancé. Les programmes Windows et macOS
sont faits et contrôlés (la page identique), mais **n'ont été lancés sur aucun Windows ni aucun Mac**.

## Ce qui attend le décideur

1. **Essayer** le zip de ton ordinateur : le décompresser, lancer le programme. Sur Windows, SmartScreen avertira
   (programme non signé) : « Informations complémentaires » → « Exécuter quand même ». Sur macOS, le programme non
   notarisé s'ouvre par clic droit → « Ouvrir ».
2. **Steamworks** : un compte Steamworks et le droit d'entrée Steam Direct (100 $ US par jeu, remboursé au-delà de
   1 000 $ de ventes). Puis l'application, ses trois depots (Windows, macOS, Linux) et leurs options de lancement
   (tableau ci-dessus), l'envoi par SteamPipe (`steamcmd` ou l'outil ContentBuilder de Steamworks).
3. **La page du magasin** : les textes (à proposer à partir de `v2/tools/promotion.js`, avec la réserve), les captures,
   les images aux formats de Steam, le prix (gratuit ?), le classement par âge, et le questionnaire sur le contenu généré
   par IA (le jeu n'en contient pas ; seuls des plans d'ambiance de promotion en sont).
4. **Choix techniques, proposés par l'agent, à valider** :
   - **L'icône** : aujourd'hui, celle d'Electron. Proposé : l'icône de l'application (trois maillons d'or,
     `plateformes/application/icone/icone.js`), convertie en `.ico` et `.icns`.
   - **La signature** : Windows (un certificat de signature de code), macOS (le compte Apple Developer, la notarisation).
     Sans elles, le programme marche, mais le système avertit à la première ouverture.
   - **Steam Cloud** : sans le SDK, l'« Auto-Cloud » de Steamworks peut synchroniser le dossier de l'application (chemins
     ci-dessus) — un réglage dans Steamworks, aucun code.
   - **Le SDK Steamworks** (succès, overlay) : non branché. Ce serait un module natif de plus et du code dans la page :
     une décision à part.
   - Electron (`45.3.4`) et `@electron/packager` (`20.3.0`) sont figés dans `bureau/package-lock.json` ; on les fait
     monter de version à la main, puis on refait l'essai.
