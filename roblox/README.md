# ISNAD sur Roblox : tranche d'essai

Ce dossier contient le début de l'épisode Khâlid, en blocs simples : le camp de Qurâqir, le départ
et le premier combat du chapitre « La Traversée ». Il sert à vérifier sur Roblox ce qui doit l'être
avant d'écrire l'épisode entier : le rendu de l'arabe, le premier DÉVOILÉ, la caravane fermée de
4 places et l'invitation d'un ami.

> **À relire avant toute publication.** Le camp contient des répliques de Compagnons et une
> citation sourcée, reprises mot pour mot du jeu ISNAD 2.50 : elles passent chez le relecteur avant
> que la place soit publique. L'anglais est une traduction provisoire, faite sur le français du jeu.

> **Ce dépôt est public.** Tout ce qui est poussé ici est lisible par n'importe qui. N'y mets jamais
> de clé, de mot de passe, ni le fichier de ta place (`.rbxl`, déjà exclu par `.gitignore`).

> **Ce code n'a pas encore tourné.** Il a été écrit là où ni Studio ni les outils Roblox n'étaient
> disponibles. Attends-toi à une ou deux erreurs au premier lancement : la fenêtre *Output* de Studio
> indique le fichier et la ligne. Copie la ligne rouge et envoie-la-moi.

## Ce que fait l'essai

1. Tu apparais dans un camp de bédouins, la nuit, avec ton propre avatar Roblox. Pas de chat, pas de noms au-dessus
   des têtes des joueurs. (Une robe simple pour tous existe dans le code, désactivée : réglage
   `ROBE_DE_LA_COLONNE` dans `src/shared/Config.luau`.)
   On marche, on court et on saute : **Maj** pour courir au clavier, bouton **Courir** sur
   téléphone, clic du stick gauche à la manette. En course, la vue s'élargit un peu et le sable vole
   sous les pieds de chacun.
2. **Le camp de Qurâqir.** Le chapitre s'ouvre sur sa carte de titre, « La Traversée », sous un arc,
   puis deux lignes de récit et la quête du jeu : « Consulter Râfi' ibn 'Umayra, le guide ». Autour
   du feu se tiennent Khâlid, Al-Qa'qâ' et Dirâr (des Compagnons : une lumière à la place du
   visage), Râfi' le guide (sous son litham), le courrier de Médine, un chamelier et un ancien des
   Kalb. On s'approche et on appuie sur **E** (ou on touche **Parler**) : une fenêtre de dialogue
   donne leur réplique. L'ancien répond aux questions qu'on lui pose.
3. **Le conseil.** Auprès de Râfi', Khâlid cherche sa route. Le joueur choisit l'ordre que Khâlid
   donne : une seule réponse est celle de l'histoire ; les autres font « vaciller la chaîne » (une
   courte narration dit ce que rapportent les transmetteurs), puis le conseil reprend. Puis la
   quête suivante : mener l'armée à la lisière (un cercle doré au bord du camp). Les feuillets du
   codex s'ouvrent au fil du récit : bouton **Codex**, ou touche **C**.
4. **Le départ.** Dès qu'un joueur entre dans le cercle, Khâlid parle à ses hommes : sa citation
   est donnée entière, avec sa source, et la musique se tait pendant qu'on la lit. Quand chacun a
   fini de lire (deux minutes au plus), la tête de la colonne part devant, et la marche commence :
   Khâlid, Râfi', Dirâr et Al-Qa'qâ' attendent au-delà de la lumière, tournés vers la colonne. On
   les voit au loin pendant le combat ; le Mirage dissipé, ils reviennent au-devant des témoins. Plus loin, on entend Dirâr : l'arrière-garde voit de l'eau du côté des rochers.
5. À mi-chemin, un murmure de soif surgit pour chaque joueur présent (quatre au plus). Le combat
   commence, **au tour par tour**, avec les règles du jeu web ISNAD 2.50 : chacun prend sa place
   dans la ligne, la caméra se fixe, une frise en haut montre qui joue et dans quel ordre.
6. À ton tour, quatre commandes (touches 1 à 4) :
   - **Frapper** : ton personnage sort l'épée de fer (lame droite, sans ornement, comme dans
     ISNAD 2.50), court jusqu'à la chimère, taille, puis revient à sa place ;
   - **Vertus** : il reste à sa place et dresse l'épée ; une lumière naît à sa pointe et choisit
     la vertu, **Courage**, **Patience** ou **Savoir** (son nom s'affiche), puis file en rayon
     vers la chimère. La lumière tire au hasard parmi les vertus pas encore essayées sur cette
     chimère, et revient d'elle-même sur une vertu qui a trouvé sa faille ;
   - **Garde** : les coups reçus comptent moitié jusqu'à ton tour suivant, et +1 Niyya ;
   - **Fuite** : tu quittes le combat et te retrouves loin derrière la ligne, libre ; les autres
     continuent. Si tout le monde fuit, les chimères s'effacent : elles reviendront quand on
     marchera de nouveau vers la lumière.

   L'épée disparaît à la fin du combat : elle ne sert que contre les chimères. Chaque chimère cache
   ses failles : le fer, ou certaines vertus. En trouver une lui ôte un voile, et au dernier voile,
   éclair **DÉVOILÉ** : elle perd son tour et prend plus de coups. La **Niyya** monte d'un point à
   chaque tour ; **Élan** (Q, ou Y à la manette) la dépense pour frapper jusqu'à quatre fois d'un
   coup. On vise une chimère en cliquant ou en la touchant. Le premier DÉVOILÉ arrive dès ton
   premier tour si tu frappes juste.
7. Les murmures dissipés, **le Mirage** arrive : plus solide, deux voiles, il agit en premier et
   frappe à son tour. Le fer ne suffit pas contre lui : il faut la lumière des vertus. Il s'agit
   alors de jouer ensemble : la Garde, la faille partagée, l'Élan.
8. Quand il se défait, quelques lignes du récit et un dernier feuillet, puis la fin de l'essai avec
   **Rejouer** et **Inviter**. Rejouer ramène tout le monde au camp. Le tout dure quelques minutes,
   selon le temps qu'on passe à parler au camp.

On entend le vent, et le duff (le tambour sur cadre) : lent pendant la marche, plus vif au combat.
C'est toute la musique : aucun autre instrument, aucune voix, aucun chant. Le bouton **Musique**,
en haut à droite, la coupe ; les petits effets (l'épée, la lumière, le DÉVOILÉ, la page du codex)
restent. La musique se tait d'elle-même pendant la citation et dans le codex.

Personne ne tombe : à bout de Constance, on s'assied, et on se relève au tour suivant. Seul, on a
tout le temps de choisir ; à plusieurs, au bout de 30 secondes sans choix, on se met en Garde pour ne
pas faire attendre les autres. Rien à acheter. Les textes sont en français et en anglais selon la
langue Roblox du joueur.

**Le récit** (`src/shared/Recit.luau`) reprend le chapitre « La Traversée » du jeu : chaque
réplique, narration, question et la citation sont celles du jeu, mot pour mot. On en a choisi et
coupé, on n'en a réécrit ni inventé aucune. Le joueur est un témoin de la colonne : personne ne joue
un Compagnon. La démo web lit le même fichier (`node outils/recit-vers-demo.js` le recopie,
`--verifier` contrôle la copie).

**La carte et les étoiles** (`src/client/Carte.luau`), en haut à droite sous les boutons, comme
dans le jeu : la carte autour de toi, la lumière toujours en haut, avec les tentes, les chameaux, le
feu, les gens du camp (une lueur pour les Compagnons) et les autres témoins ; la quête en or (un
losange qui clignote, ou une flèche au bord quand elle est loin). Sur l'anneau, les huit étoiles de
la boussole du jeu : celle vers laquelle mène la quête s'allume, et son nom s'écrit dessous (vers
la lumière, « Coucher d'al-'Ayyûq », nord-ouest). Sans quête : « al-Jady au nord, Suhayl au sud ».
Les noms sont en lettres latines, sans écriture arabe. Le cadran se cache pendant le combat, les
scènes et le codex.

**L'habillage** reprend le look des jeux Roblox populaires, aux couleurs andalouses (indigo, or,
brique, crème) : police Fredoka One pour les titres et les boutons, Nunito pour la lecture, gros
contour sombre, boutons en relief. L'interface est dessinée pour un écran de 1000 × 640, puis mise à
l'échelle : elle reste lisible sur téléphone (`src/client/Habillage.luau`).

## Le décor

Un camp du désert de Samâwa au VIIᵉ siècle, construit par le code à partir d'un plan unique
(`src/shared/Camp.luau`) :

- quatre tentes noires en poil de chèvre, ouvertes vers le feu, où l'on peut entrer : rideau tissé,
  tapis, coussins, lampe à huile en terre suspendue à l'entrée ;
- autour du feu : un cercle de pierres, une marmite de cuivre, trois tapis tissés et leurs coussins,
  des étincelles que le vent emporte ;
- cinq chameaux, couchés ou debout, avec couverture tissée, glands de couleur, sacoches, outre et
  longe ; des jarres d'eau et des outres ;
- des acacias, des pierres et des buissons secs ; du sable qui court au ras du sol ;
- plus loin, derrière les limites, les tentes et les feux du reste de l'armée ; au nord, derrière
  la lumière, une file de chameaux chargés qui passe lentement ;
- un ciel de 5 000 étoiles.

Les motifs (rouge, noir, blanc cassé, losanges) viennent du tissage bédouin, le sadu. Tout est fait
de pièces Roblox simples : aucune image à téléverser, aucun modèle de la boutique. Rien
d'anachronique (ni dôme, ni minaret, ni cafetière, le café arrive des siècles plus tard), aucune
écriture, aucun drapeau, personne dans le décor : la caravane de l'horizon n'a que des chameaux.

Pour déplacer un objet, change ses nombres dans `Camp.luau`, puis lance `lune run tests/tout` : un
test vérifie que rien ne barre le chemin vers la lumière ni la zone des murmures. La démo web
reprend les mêmes nombres.

## Installer (une seule fois)

1. Installe [Roblox Studio](https://create.roblox.com/).
2. Installe [Rokit](https://github.com/rojo-rbx/rokit), le gestionnaire des outils du projet :
   - macOS ou Linux, dans un terminal :
     `curl -sSf https://raw.githubusercontent.com/rojo-rbx/rokit/main/scripts/install.sh | bash`
   - Windows : télécharge le programme d'installation sur la page *Releases* de Rokit et lance-le.
3. Dans ce dossier `roblox/`, installe les outils listés dans `rokit.toml` (Rojo, Lune, Selene) :
   `rokit install`
4. Installe le plugin Rojo dans Studio : `rojo plugin install`, puis redémarre Studio.

## Lancer l'essai dans Studio

1. Dans un terminal, dans `roblox/` : `rojo serve`
2. Dans Studio, crée une place à partir du modèle **Baseplate**. Le script retire tout seul le sol
   gris et le point d'apparition du modèle, et construit le désert.
3. Onglet **Plugins** → **Rojo** → **Connect**. Le code apparaît dans l'Explorer.
4. **Play** (F5). La fenêtre *Output* affiche des lignes `[ISNAD]` avec le temps écoulé à chaque
   étape : c'est ainsi que tu mesures le premier DÉVOILÉ.
5. À plusieurs : onglet **Test** → **Clients and Servers** → 2 joueurs → **Start**.
6. Les essais d'arabe : bouton **Essais (Studio)** en haut à gauche, visible seulement dans Studio.
7. Enregistre la place sur ton ordinateur (*File* → *Save to File As…*). Elle ne va pas dans le dépôt.

Les invitations et la caravane fermée ne marchent pas dans Studio : dans Studio, tout le monde joue
sur place. Pour les tester, il faut publier la place (en privé), voir plus bas.

## Le son (une fois)

Les sons sont déjà rendus dans `sons/` (fichiers `.ogg`) ; il reste à les mettre sur Roblox :

1. Dans Studio : onglet **Window** → **Asset Manager** → **Bulk Import**, et choisis les 19
   fichiers de `sons/`. (Ou sur le Creator Hub : Creations → Development Items → Audio.) Roblox
   limite le nombre d'imports de sons par mois : 19 fichiers, c'est peu, mais fais-le en une fois.
2. Pour chaque son, copie son identifiant (clic droit → *Copy Asset ID*) dans
   `src/shared/Config.luau`, tableau `SONS`, à la ligne du même nom (`vent`, `duff_marche`…).
3. Relance `rojo serve` si besoin, puis **Play** : le vent et le duff démarrent avec la marche.

Tant qu'un identifiant vaut 0, ce son reste muet : le jeu marche sans. Pour changer un son, modifie
sa recette dans la démo (`demo/index.html`, partie « Sons »), écoute-la dans la démo, puis
`node outils/rendre-sons.js` (il faut `npm install playwright` et ffmpeg) et importe de nouveau
le fichier changé.

## Tests hors de Studio

Dans `roblox/` :

- `lune run tests/tout` : teste la caravane, le combat, le plan du camp, les textes et le récit
  (y compris : aucune légende de plus de 90 signes, chaque texte en français et en anglais, rien sur
  le chemin de la lumière, chaque réplique a son personnage, chaque citation sa source, les
  Compagnons sans visage, aucune écriture arabe, aucun guillemet dans l'interface, chaque texte
  d'interface appelé par le jeu existe). Pour le combat, deux parties jouées d'avance doivent
  donner exactement les mêmes coups que le moteur de la démo web : si un test `PARTIE_A` ou
  `PARTIE_B` échoue, envoie-moi la ligne, c'est une différence entre les deux moteurs.
- `selene src` : relit le code à la recherche d'erreurs courantes.

## Réglages à faire à la main

Ces réglages ne passent pas par le code. Les menus de Roblox changent souvent : si un nom diffère,
cherche le réglage équivalent.

- **4 joueurs par serveur** (*Max Players*), dans les réglages de la place (Game Settings → Places,
  ou la page de la place dans le Creator Dashboard). C'est ce qui fait une caravane de 4 places.
- **Pas de voix ni de caméra** : Game Settings → Communication, micro et caméra désactivés.
- **Place privée** : rien de public avant l'avis écrit du relecteur.
- **Questionnaire de maturité** : remplis-le et regarde le résultat en aperçu, sans l'envoyer pour
  l'instant. Pour la violence : une épée, utilisée seulement contre des créatures imaginaires
  (des chimères), sans sang ni personne blessée.
- **Ton compte** : active la double authentification. La vérification d'âge par pièce d'identité
  peut être demandée pour certaines fonctions de publication.

## Vérifications de faisabilité

Dans Studio :

- [ ] Arabe vocalisé (panneau Essais) : voyelles bien placées ; pendant la machine à écrire, aucune
      voyelle seule ; ligne mixte français-arabe lisible.
- [ ] Le camp : la carte « La Traversée » s'affiche, puis la quête ; chaque personnage est debout à
      sa place, les Compagnons avec leur lumière, Râfi' sous son litham ; l'invite **Parler**
      apparaît quand on s'approche ; la fenêtre de dialogue se lit bien, avance au tap (ou Espace,
      Entrée, E, bouton A) et ne choisit jamais une réponse par accident.
- [ ] Le conseil : une mauvaise route fait vaciller la chaîne, puis le conseil reprend ; dans tous
      les cas, on passe ensuite à la lisière ; le cercle doré apparaît ; les feuillets s'ouvrent
      (bouton **Codex**, touche C).
- [ ] Le départ : la citation s'affiche entière avec sa source, la musique se tait ; à deux, la
      colonne attend que chacun ait fermé la citation ; les quatre de la tête partent devant et
      attendent au-delà de la lumière ; la ligne de Dirâr arrive un peu après la lisière.
- [ ] On ne passe pas à travers les gens du camp, et la caméra ne rentre pas dedans. Après le
      Mirage, les quatre reviennent vers les témoins et Al-Qa'qâ' parle devant eux.
- [ ] La carte et les étoiles, en haut à droite : le disque est bien rond (rien ne dépasse), la
      flèche blanche tourne avec toi, la lumière reste en haut ; au camp, le losange d'or est sur
      Râfi' ; à la lisière, le cercle doré clignote ; en marche, l'étoile allumée est « Coucher
      d'al-'Ayyûq ». Le cadran disparaît en combat, pendant les scènes et dans le codex, et ne
      couvre ni la légende ni les boutons sur téléphone.
- [ ] La caméra démarre reculée (environ 22 studs) : on voit le feu, les tentes et les gens du
      camp autour de soi. La molette, le pincement ou I/O la règlent (de 8 à 48 studs) ; après le
      combat, elle retrouve le recul d'avant.
- [ ] **Rejouer** ramène tout le monde au camp, et les personnages à leur place.
- [ ] Un joueur qui découvre le jeu obtient son premier DÉVOILÉ au premier tour du combat (ligne
      `étape 4 (PremierDevoile) après … s` dans *Output* ; le compteur inclut maintenant le temps
      passé au camp).
- [ ] Le combat : chacun est placé dans la ligne ; à son tour, il court jusqu'à la chimère avec
      l'animation de course de son avatar, l'épée en main (bien dans le poing, lame vers l'avant, en
      R15 comme en R6), taille et revient à sa place ; l'épée disparaît à la fin du combat ; la frise montre le bon ordre ;
      les quatre boutons et l'Élan répondent, au clic comme aux touches 1 à 4 et Q ; cliquer une
      chimère la vise (flèche dorée au-dessus d'elle).
- [ ] **Vertus** : le bras se tend, l'épée se dresse vers le ciel, la lumière naît à sa pointe
      (de la couleur de la vertu), lance son rayon à chaque coup, puis s'éteint et le bras retombe.
- [ ] **Fuite** : seul, le combat s'arrête, les chimères s'effacent, tu te retrouves derrière la
      ligne, libre, sans épée, avec la légende « La colonne recule » ; en remarchant vers la
      lumière, les murmures reviennent. À deux, celui qui fuit est libre et l'autre continue seul.
- [ ] Le son, une fois les identifiants copiés : le vent et le duff lent en marchant, le duff vif
      en combat, le vent seul à la fin ; le bouton **Musique** coupe le vent et le duff ; les effets
      suivent les coups (épée, lumière, DÉVOILÉ).
- [ ] À deux (Clients and Servers) : chacun a son murmure ; on voit le tour de l'autre ; le Mirage
      arrive après les murmures et frappe ; personne ne reste bloqué si l'un ne joue pas (Garde au
      bout de 30 secondes).
- [ ] À la fin du combat, chacun retrouve sa liberté de mouvement et la caméra normale.
- [ ] Le camp : on entre dans une tente sans se cogner au toit ; rien ne flotte au-dessus du sable
      ni ne s'y enfonce trop ; la file de chameaux passe au loin quand on approche de la lumière.
- [ ] Sur téléphone, le camp reste fluide (sinon, dis-le-moi : on allégera les camps lointains).
- [ ] Sur téléphone (émulateur d'appareil de Studio) : en combat, les boutons se touchent bien,
      ne cachent ni la frise ni les chimères ; les légendes se lisent.
- [ ] Maj fait courir (le verrouillage de la caméra par Maj est coupé exprès), et on repasse au
      pas en la lâchant ; à deux, chacun voit le sable voler sous les pieds de l'autre.

Sur la place publiée en privé, avec un ami ou un deuxième compte :

- [ ] En arrivant : l'écran « Ta caravane se prépare… », puis le camp.
- [ ] **Inviter** : l'ami arrive dans ta caravane, pas dans une autre.
- [ ] Une cinquième personne invitée voit « caravane complète » et part dans une nouvelle caravane.
- [ ] Ni chat, ni noms au-dessus des têtes ; chacun garde son avatar.
- [ ] Un à deux jours plus tard : l'entonnoir d'accueil apparaît dans le Creator Dashboard
      (Analytics), étapes Arrivee, PremierPas, Rencontre, PremierDevoile, FinEssai.

Si une étape échoue, copie le message `[ISNAD]` ou la ligne rouge d'*Output* et envoie-le-moi. Sur
la place publiée, **F9** ouvre la console de Roblox, qui montre les mêmes lignes.

## Organisation du code

```
roblox/
├── default.project.json      ce que Rojo place dans Studio, et où
├── rokit.toml                versions de Rojo, Lune et Selene
├── src/
│   ├── shared/               modules sans API Roblox, testés avec Lune
│   │   ├── Camp.luau         plan du camp : tentes, chameaux, arbres, pierres
│   │   ├── Caravane.luau     invitation, codes de caravane, décision à l'arrivée
│   │   ├── Combat.luau       combat au tour par tour : ordre, coups, voiles, Mirage
│   │   ├── Config.luau       distances, durées, étapes de l'entonnoir
│   │   ├── Recit.luau        le chapitre : personnages, scènes, objectifs, codex
│   │   └── Textes.luau       textes d'interface, français et anglais
│   ├── server/
│   │   ├── Main.server.luau  point d'entrée : jouer ici ou partir en caravane
│   │   ├── CaravaneServeur.luau  serveurs réservés, téléportation, nouvelles tentatives
│   │   ├── Monde.luau        désert, ciel, feu, lumière, murmures, Mirage
│   │   ├── Decor.luau        le camp de bédouins, d'après Camp.luau
│   │   ├── Rencontre.luau    phases (camp, lisière, départ, marche…), combat, Fuite
│   │   ├── Personnages.luau  les gens du camp, leurs invites, la tête de colonne
│   │   ├── Tenue.luau        apparition des joueurs (robe désactivée)
│   │   └── Etapes.luau       entonnoir d'accueil (Analytics)
│   └── client/
│       ├── Main.client.luau  légendes, boutons, éclair DÉVOILÉ, invitation
│       ├── Habillage.luau    couleurs, polices, panneaux et boutons de l'interface
│       ├── Dialogue.luau     fenêtre de dialogue, carte de titre, citation, quête, codex
│       ├── Carte.luau        la mini-carte et la boussole des étoiles
│       ├── Bataille.luau     écran de combat : frise, commandes, étiquettes, effets
│       ├── Course.luau       courir, vue élargie, sable sous les pieds
│       ├── Sons.luau         le vent, le duff, les effets ; le bouton Musique
│       ├── Horizon.luau      la file de chameaux qui passe au loin
│       └── Essais.luau       essais d'arabe, dans Studio seulement
├── sons/                     les sons à importer dans Roblox (.ogg)
├── outils/rendre-sons.js     rend sons/ avec les recettes de la démo
└── tests/                    lune run tests/tout
```

## Ce qui n'est pas dans l'essai

- Aucun texte en arabe dans le jeu, avant l'essai de rendu et une relecture par un arabophone.
- Pas de chapitres, pas de sauvegarde, rien à vendre.
- Pas d'autre musique que le vent et le duff ; aucune voix, aucun chant, jamais de son sous une
  citation.
- Aucun visage de Compagnon, aucun joueur dans le rôle d'un Compagnon, aucune parole inventée.
- Ni les citations des sabres, ni « Romains… diable ».
- Aucune publication publique avant l'avis écrit du relecteur.
