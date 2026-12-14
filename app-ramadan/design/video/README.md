# Vidéo verticale de présentation

`short-en.mp4` : 1080 × 1920, 30 images/s, 39 s, version anglaise, avec voix off anglaise. Une musique peut s'ajouter dans TikTok, Instagram ou YouTube, depuis leur bibliothèque sous licence, à volume bas sous la voix.

**Scénario.** Écran verrouillé après tarawih → Stop et respiration → changer de geste → cinq départs par jour → bouclier à l'heure de la prière → après un écart → « Ton mois » → cordée → carte de l'Aïd → carte de fin (« Five fresh starts a day », gratuit pendant tout le Ramadan, « rien ne quitte le téléphone » (faux depuis D-20, à retirer : voir plus bas), iPhone et Android avant le Ramadan 2027, liste d'attente). Les légendes suivent les textes des planches et le positionnement de `lancement.md`, section 2 ; elles évitent le vocabulaire interdit (`AGENTS.md`, 4.4) et ne nomment aucune habitude explicite.

**Voix off.** `voix/short-en.mp3`, générée avec ElevenLabs (voix « Connor DeLeon », modèle eleven_v4), ramenée à -16 LUFS au montage. `voix/short-en.json` cale chaque scène et chaque ligne de légende sur le moment où la voix la dit. Texte lu :

> After tarawih. Before suhoor. Still scrolling?
> Tap Stop. Your apps pause for ten minutes... and you breathe.
> Then do something else. Trace the star, take a walk, make wudu.
> Each prayer opens a window. Five fresh starts a day.
> At prayer time, put your phone down. It'll wait for you.
> A slip erases nothing. The next window is a fresh start.
> One day, one tile. One month, thirty tiles.
> Your group sees how many held. Never who.
> And on Eid, share your Ramadan.
> Five fresh starts a day. Free for all of Ramadan. Join the waitlist, link in bio.

Pour une autre voix : générer le même texte, remplacer le MP3, puis reprendre les temps du JSON (début de chaque phrase, en secondes).

**Promesse retirée (D-20, 14 décembre 2026).** La carte de fin affiche « Nothing leaves your phone. » (« Rien ne quitte ton téléphone. » en français), ligne 71 de `render.js`. Depuis D-20, cette phrase est **fausse** : chaque personne a un compte obligatoire, et les données de l'app partent sur un serveur, chiffrées sur le téléphone avant de partir (`decisions.md`, D-20 ; `architecture.md`, section 15). Elle doit être retirée avant toute nouvelle diffusion. La vidéo actuelle n'a pas été refaite.
- **Pas de nouvelle prise de voix.** La phrase est affichée, pas dite : la voix n'est pas touchée (texte lu ci-dessus).
- **Remplacement, à trancher** (proposé, à faire relire par le juriste comme toute phrase sur les données) : « Encrypted, even from us. » / « Chiffré, même pour nous. » ; ou « No ads. No data sold. » / « Pas de publicité. Aucune donnée vendue. » ; ou rien. Les deux premières reprennent les formes courtes de `lancement.md`, section 2.
- **Si la ligne est retirée** sans être remplacée, retirer aussi `34.71`, la troisième valeur de `endCues` dans `voix/short-en.json`. Sinon chaque ligne suivante arrive une étape trop tôt : « Join the waitlist » s'afficherait à 35,16 s, avant que la voix le dise.
- **Ensuite** : reconstruire les planches, refaire le rendu anglais avec `--vo` et le rendu français muet (commandes ci-dessous), remplacer `short-en.mp4` et le dossier `out/`. Vérifier si la vidéo a déjà été publiée (TikTok, Instagram, YouTube, site) : si oui, la retirer ou la remplacer, et le dire (`lancement.md`, questions hostiles).
- **Rien de visible** (règle du porteur, 14 décembre 2026) : la vidéo ne nomme ni le porno ni l'alcool, et ne montre ni l'espace discret ni l'écran 16. C'est déjà le cas ; à garder pour toute nouvelle version.
- La vidéo montre la planche 13 (`render.js`, ligne 38). Si cette planche passe en « 1 sur 7 » (proposé, `charte.md`, section 9), le rendu suivant la reprendra : attendre qu'elle soit validée avant de reconstruire, ou reconstruire deux fois.

**Nom.** « Deen4parents », le nom anglais de Deen4grands (D-4, tranché le 14 décembre 2026), apparaît sur l'écran verrouillé, la carte de l'Aïd et la carte de fin. La voix ne le prononce pas. Il vient de `../source/lib.js` (`APP`) : le changer là, puis reconstruire.

**Reconstruire.**

```sh
cd ../source && npm install
APP_LANG=en node build.js ./screens1 ./screens2 ./screens3 ./screens4 && APP_LANG=en node shots.js 2
cd ../video && node render.js --lang en --vo voix/short-en.json --out short-en.mp4
node render.js --lang en --vo voix/short-en.json --frames 2.5,9.5,36.6   # quelques images de contrôle dans out/frames/
```

Sans `--vo`, la vidéo sort muette (39,5 s, scènes à durée fixe). `--lang fr` donne la même vidéo muette avec les planches françaises de `design/`.
