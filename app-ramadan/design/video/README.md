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

**Promesse retirée (D-20, 14 décembre 2026).** La carte de fin affichait « Nothing leaves your phone. » (« Rien ne quitte ton téléphone. » en français). Depuis D-20, cette phrase est **fausse** : chaque personne a un compte obligatoire, et les données de l'app partent sur un serveur, chiffrées sur le téléphone avant de partir (`decisions.md`, D-20 ; `architecture.md`, section 15). **Fait le 14 décembre** : la ligne est retirée de `render.js`, `34.71` est retiré de `endCues` dans `voix/short-en.json`, et `short-en.mp4` est refait.
- **Pas de nouvelle prise de voix.** La phrase était affichée, pas dite : la voix n'est pas touchée (texte lu ci-dessus).
- **Remplacement, à trancher** (proposé, à faire relire par le juriste comme toute phrase sur les données) : « Encrypted, even from us. » / « Chiffré, même pour nous. » ; ou « No ads. No data sold. » / « Pas de publicité. Aucune donnée vendue. » ; ou rien, comme aujourd'hui. Pour en ajouter une : remettre la ligne dans `endLines` de `render.js`, et une valeur dans `endCues`, au moment où la voix finit « Free for all of Ramadan ».
- **Reste à vérifier** : si l'ancienne vidéo a déjà été publiée (TikTok, Instagram, YouTube, site), la retirer ou la remplacer, et le dire (`lancement.md`, questions hostiles).
- **Rien de visible** (règle du porteur, 14 décembre 2026) : la vidéo ne nomme ni le porno ni l'alcool, et ne montre ni l'espace discret ni l'écran 16. C'est déjà le cas ; à garder pour toute nouvelle version.
- La vidéo montre la planche 13 (`render.js`, ligne 38). Si cette planche passe en « 1 sur 7 » (proposé, `charte.md`, section 9), le rendu suivant la reprendra : attendre qu'elle soit validée avant de reconstruire, ou reconstruire deux fois.

**Nom.** « Deen4parents », le nom unique de l'app en français comme en anglais (D-4, ajustement 7, tranché le 14 décembre 2026), apparaît sur l'écran verrouillé, la carte de l'Aïd et la carte de fin. La voix ne le prononce pas. Il vient de `../source/lib.js` (`APP`) : le changer là, puis reconstruire.

**Reconstruire.**

```sh
cd ../source && npm install
APP_LANG=en node build.js ./screens1 ./screens2 ./screens3 ./screens4 && APP_LANG=en node shots.js 2
cd ../video && node render.js --lang en --vo voix/short-en.json --out short-en.mp4
node render.js --lang en --vo voix/short-en.json --frames 2.5,9.5,36.6   # quelques images de contrôle dans out/frames/
```

Sans `--vo`, la vidéo sort muette (39,5 s, scènes à durée fixe). `--lang fr` donne la même vidéo muette avec les planches françaises de `design/`.
