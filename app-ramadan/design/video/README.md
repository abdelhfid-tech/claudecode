# Vidéo verticale de présentation

`short-en.mp4` : 1080 × 1920, 30 images/s, 39,5 s, version anglaise, sans son (une piste muette pour les plateformes qui en exigent une). La musique s'ajoute dans TikTok, Instagram ou YouTube, depuis leur bibliothèque sous licence.

**Scénario.** Écran verrouillé après tarawih → Stop et respiration → changer de geste → cinq départs par jour → bouclier à l'heure de la prière → après un écart → mosaïque → cercle → carte de l'Aïd → carte de fin (« Five fresh starts a day », gratuit pendant tout le Ramadan, rien ne quitte le téléphone, iPhone et Android avant le Ramadan 2027, liste d'attente). Les légendes suivent les textes des planches et le positionnement de `lancement.md`, section 2 ; elles évitent le vocabulaire interdit (`AGENTS.md`, 4.4) et ne nomment aucune habitude explicite.

**Nom.** « Mahla » apparaît sur l'écran verrouillé, la carte de l'Aïd et la carte de fin. C'est un nom de travail (D-4, nom public le 18 décembre) : à changer dans `../source/lib.js` (`APP`), puis reconstruire.

**Reconstruire.**

```sh
cd ../source && npm install
APP_LANG=en node build.js ./screens1 ./screens2 ./screens3 ./screens4 && APP_LANG=en node shots.js 2
cd ../video && node render.js --lang en --out short-en.mp4
node render.js --lang en --frames 2.5,9.5,38.9   # quelques images de contrôle dans out/frames/
```

`--lang fr` donne la même vidéo avec les planches françaises de `design/`.
