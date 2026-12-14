# Vidéo verticale de présentation

`short-en.mp4` : 1080 × 1920, 30 images/s, 39 s, version anglaise, avec voix off anglaise. Une musique peut s'ajouter dans TikTok, Instagram ou YouTube, depuis leur bibliothèque sous licence, à volume bas sous la voix.

**Scénario.** Écran verrouillé après tarawih → Stop et respiration → changer de geste → cinq départs par jour → bouclier à l'heure de la prière → après un écart → « Ton mois » → cordée → carte de l'Aïd → carte de fin (« Five fresh starts a day », gratuit pendant tout le Ramadan, rien ne quitte le téléphone, iPhone et Android avant le Ramadan 2027, liste d'attente). Les légendes suivent les textes des planches et le positionnement de `lancement.md`, section 2 ; elles évitent le vocabulaire interdit (`AGENTS.md`, 4.4) et ne nomment aucune habitude explicite.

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

**Nom.** « Deen4parents », le nom anglais de Deen4grands (D-4, tranché le 14 décembre 2026), apparaît sur l'écran verrouillé, la carte de l'Aïd et la carte de fin. La voix ne le prononce pas. Il vient de `../source/lib.js` (`APP`) : le changer là, puis reconstruire.

**Reconstruire.**

```sh
cd ../source && npm install
APP_LANG=en node build.js ./screens1 ./screens2 ./screens3 ./screens4 && APP_LANG=en node shots.js 2
cd ../video && node render.js --lang en --vo voix/short-en.json --out short-en.mp4
node render.js --lang en --vo voix/short-en.json --frames 2.5,9.5,36.6   # quelques images de contrôle dans out/frames/
```

Sans `--vo`, la vidéo sort muette (39,5 s, scènes à durée fixe). `--lang fr` donne la même vidéo muette avec les planches françaises de `design/`.
