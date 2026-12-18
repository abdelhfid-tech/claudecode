# Charte zellige

Le décor de Basmarket est fait de zellige, comme les fontaines, les portes et les médersas de la médina de Fès. Ce document décrit les motifs, les composants et les utilitaires du socle (BM-01). Une brique les utilise telle quelle : elle n'invente ni motif, ni couleur, ni utilitaire de décor.

## Les motifs

Tous les motifs sont construits par nous, à la règle et au compas, dans `src/lib/zellige.ts`. Aucun n'est copié d'une œuvre. La géométrie est celle de l'école fassie : symétrie d'ordre 8, étoiles d'Hankin à 22,5°, khatam (étoile à huit pointes faite de deux carrés), rubans entrelacés qui passent tour à tour dessus et dessous.

| Motif | Ce que c'est | Où il va | Poids (SVG / gzip) |
|---|---|---|---|
| `khatam` | Pavage 4.8.8 (octogones et carrés) tracé par la méthode d'Hankin : étoiles à huit pointes bleu de Fès, croix safran, khatam de chaux au centre, rubans de chaux bordés de bois sur fond zellige. Se répète dans les deux sens. | Marge des grands écrans, cadre d'une arche | 2,6 Ko / 0,7 Ko |
| `rosaces` | Une rangée du même pavage entre deux filets : rosaces safran, croix bleues, rubans entrelacés. Se répète en largeur. | Frise sous l'en-tête | 3,2 Ko / 0,9 Ko |
| `tresse` | Deux rubans de chaux en chevrons qui se croisent à angle droit, losanges zellige et safran sur fond de bois. Se répète en largeur. | Bordure de la navigation du bas | 0,8 Ko / 0,3 Ko |
| `chevrons` | Dents zellige et bleu de Fès séparées par un joint de chaux. Se répète en largeur. | Version sobre, pour la console | 0,3 Ko / 0,2 Ko |
| `medaillon` | Rosace isolée : deux carrés entrelacés, huit pétales, étoile safran, cœur brique. | Écran d'attente (`index.html`) | 2,1 Ko / 0,5 Ko |
| `medaillon-table` | Le même médaillon avec une table de chaux au centre, pour y poser une icône. | États vides | 1,7 Ko / 0,5 Ko |
| `sceau` | Médaillon simplifié, lisible en tout petit : khatam safran dans deux carrés entrelacés. | Favicon, icônes PWA, chargement | 1,3 Ko / 0,4 Ko |

### Couleurs

Seulement celles de la charte (`@theme` de `src/index.css`) : zellige, fes, safran, chaux, bois, brique. Les joints sont fins, en bois (rubans, pièces) ou en chaux (chevrons). Un test vérifie que la palette de `src/lib/zellige.ts` reste identique à celle de `@theme`.

### Construction

- **Hankin.** De chaque milieu de côté d'un polygone partent deux droites, écartées de 22,5° de la normale. Elles se rencontrent sur la bissectrice des sommets, à apothème × sin α / sin(α + 180°/n) du centre. Dans un octogone, cela donne une étoile à huit pointes de 45°.
- **Entrelacs.** Les droites sont chaînées en brins continus. À chaque croisement, l'un des deux brins passe dessus. Le long de chaque brin, on passe dessus, puis dessous, puis dessus. Le rendu se fait en deux traits par brin : le joint, plus large, puis le ruban. Au croisement, on retrace un court morceau du brin du dessus.
- **Raccords.** Chaque tuile est calculée sur un voisinage plus large puis coupée par la `viewBox`, et sa taille d'affichage est un nombre entier de pixels CSS. La répétition ne montre donc aucune couture.
- **Droite à gauche.** Les compositions sont symétriques en miroir, et l'entrelacs est inchangé par un demi-tour. Le décor reste juste en arabe sans rien retourner.

## Les composants

| Composant | Usage |
|---|---|
| `<Zellige motif="…" tourne? className? />` | Un motif posé dans la page. C'est toujours un `<span aria-hidden="true">` vide, avec un fond CSS : aucun SVG dans le DOM, aucune géométrie dans le JavaScript. La taille vient de `className` (`h-36 w-36`…) ; une bande a déjà sa hauteur. |
| `<Frise motif?="rosaces" \| "tresse" \| "chevrons" />` | Une bande. Rosaces par défaut. |
| `<EtatVide icone titre>` | Médaillon à table de chaux avec l'icône au centre, puis le message sur la chaux, sous le médaillon. |
| `<Chargement />` | Sceau qui tourne lentement à côté du mot « Chargement… ». Il s'arrête si l'on demande moins d'animation. |
| `<Arche cadre />` | Photo dans une arche ; `cadre` l'entoure d'une marge de khatam et d'un filet de chaux. |
| `<Coquille />` | En-tête de bois et frise de rosaces, navigation du bas bordée de la tresse. À partir de 768 px, la colonne de chaux est posée dans un mur de khatam, bordée de chaux et de bois. |

## Les utilitaires (Tailwind, `src/index.css`)

| Utilitaire | Effet |
|---|---|
| `bande-rosaces` (et son alias `frise`) | Bande de rosaces : 24 px de haut, tuiles de 20 × 24 px ; 30 px de haut à partir de 768 px. |
| `bande-tresse` | Bande de tresse : 12 px de haut, tuiles de 16 × 12 px. |
| `bande-chevrons` | Bande de chevrons : 6 px de haut, tuiles de 12 × 6 px. |
| `cadre-zellige` | Marge de khatam de 6 px autour d'un élément (tuiles de 24 px). |
| `marge-zellige` | Mur de khatam, tuiles de 144 px. À poser derrière un panneau de chaux, jamais derrière du texte. |
| `medaillon`, `medaillon-table`, `sceau` | Médaillon centré, à la taille de l'élément (`contain`). |
| `tourne` | Rotation lente (8 s par tour), coupée par `prefers-reduced-motion: reduce`. |

Chaque image n'est écrite qu'une fois, dans une variable de `src/zellige.css` (`--zellige-khatam`, `--zellige-rosaces`, `--zellige-tresse`, `--zellige-chevrons`, `--zellige-medaillon`, `--zellige-medaillon-table`, `--zellige-sceau`). Les utilitaires s'en servent avec `var()`. Pour une taille ou un usage nouveau, on écrit `background: var(--zellige-…)` dans `src/index.css`. On ne recopie jamais l'image.

## Regénérer

`src/zellige.css`, `public/favicon.svg`, le médaillon de `index.html` (entre `<!-- zellige:attente -->` et `<!-- /zellige:attente -->`) et les icônes PNG de `public/icons/` sont générés. On ne les modifie pas à la main :

```
npm run zellige
```

Le script (`scripts/zellige.mjs`) rend les PNG avec Playwright, puis les réduit à une palette indexée faite des couleurs de la charte. Playwright n'est pas une dépendance du projet : on l'installe ailleurs et on le montre au script par `NODE_PATH` (`NODE_PATH=/chemin/vers/node_modules npm run zellige`). Sans lui, le script le dit et ne touche pas aux PNG. Les tests échouent si `src/zellige.css`, le favicon ou l'écran d'attente ne correspondent plus au code.

## À faire, à ne pas faire

À faire :
- Une bande sous un en-tête ou au-dessus d'une navigation, un cadre autour d'une photo, un mur dans une marge, un médaillon pour un état vide ou une attente.
- Derrière un texte, toujours un panneau de chaux uni : la colonne de la `Coquille`, une `carte`, la table du médaillon.
- Passer par `<Zellige>`, `<Frise>` ou un utilitaire : c'est un fond CSS, léger même répété dans une liste.
- Dans la console de l'équipe, la version sobre seulement : `<Frise motif="chevrons" />`.
- Garder les classes logiques (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`) autour du décor.

À ne pas faire :
- Du texte, un prix ou une icône sans fond uni posés sur un motif chargé.
- Un SVG de zellige dans le DOM, surtout pour chaque élément d'une liste.
- Une taille de tuile qui ne tombe pas sur des pixels entiers, ou qui change le rapport largeur/hauteur du motif : on verrait des coutures ou des motifs écrasés.
- Une couleur hors charte, un motif copié d'une photo ou d'une œuvre, un nouveau motif inventé dans une brique. Un nouveau motif se propose et s'ajoute ici, dans le socle.
- Un décor annoncé aux lecteurs d'écran : le zellige reste `aria-hidden`, sans texte.
- Une animation qui ne s'arrête pas avec `prefers-reduced-motion`.

## Budget

Le décor ajoute moins de 4 Ko compressés à la CSS (vérifié par les tests) et rien au JavaScript livré. Aucune image ne dépasse 30 Ko.

Mesures de BM-01 (build Supabase, gzip), avant puis après le décor :

| | Avant | Après | Écart |
|---|---|---|---|
| CSS | 5,65 Ko | 8,47 Ko | +2,82 Ko |
| JS | 199,13 Ko | 199,41 Ko | +0,27 Ko |
| HTML (écran d'attente) | 0,56 Ko | 1,31 Ko | +0,75 Ko |
| Icônes PNG 192 / 512 / 512 masquable | 4,2 / 15,0 / 13,2 Ko | 2,7 / 6,5 / 4,7 Ko | plus légères |
| Favicon SVG | 0,4 Ko | 1,4 Ko | +1,0 Ko |
