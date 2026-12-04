# ISNAD sur Roblox : tranche d'essai

Ce dossier contient la première minute de l'épisode Khâlid, en blocs simples. Elle sert à vérifier
sur Roblox ce qui doit l'être avant d'écrire l'épisode entier : le rendu de l'arabe, le premier
DÉVOILÉ avant 60 secondes, la caravane fermée de 4 places et l'invitation d'un ami.

> **Ce dépôt est public.** Tout ce qui est poussé ici est lisible par n'importe qui. N'y mets jamais
> de clé, de mot de passe, ni le fichier de ta place (`.rbxl`, déjà exclu par `.gitignore`).

> **Ce code n'a pas encore tourné.** Il a été écrit là où ni Studio ni les outils Roblox n'étaient
> disponibles. Attends-toi à une ou deux erreurs au premier lancement : la fenêtre *Output* de Studio
> indique le fichier et la ligne. Copie la ligne rouge et envoie-la-moi.

## Ce que fait l'essai

1. Tu apparais dans un camp de bédouins, la nuit, avec ton propre avatar Roblox. Pas de chat, pas de noms au-dessus
   des têtes. (Une robe simple pour tous existe dans le code, désactivée : réglage
   `ROBE_DE_LA_COLONNE` dans `src/shared/Config.luau`.)
   On marche, on court et on saute : **Maj** pour courir au clavier, bouton **Courir** sur
   téléphone, clic du stick gauche à la manette. En course, la vue s'élargit un peu et le sable vole
   sous les pieds de chacun.
2. Deux légendes s'écrivent en haut de l'écran : le lieu et la date, puis « avance vers la lumière ».
3. À mi-chemin, un murmure de soif surgit pour chaque joueur présent (quatre au plus). Le combat
   commence, **au tour par tour**, avec les règles du jeu web ISNAD 2.50 : chacun prend sa place
   dans la ligne, la caméra se fixe, une frise en haut montre qui joue et dans quel ordre.
4. À ton tour, quatre commandes (touches 1 à 4) :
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
5. Les murmures dissipés, **le Mirage** arrive : plus solide, deux voiles, il agit en premier et
   frappe à son tour. Le fer ne suffit pas contre lui : il faut la lumière des vertus. Il s'agit
   alors de jouer ensemble : la Garde, la faille partagée, l'Élan.
6. Quand il se défait, une dernière légende, puis la fin de l'essai avec **Recommencer** et
   **Inviter un compagnon de route**. Le tout dure deux à trois minutes.

On entend le vent, et le duff (le tambour sur cadre) : lent pendant la marche, plus vif au combat.
C'est toute la musique : aucun autre instrument, aucune voix, aucun chant. Le bouton **Musique**,
en haut à gauche, la coupe ; les petits effets (l'épée, la lumière, le DÉVOILÉ) restent.

Personne ne tombe : à bout de Constance, on s'assied, et on se relève au tour suivant. Seul, on a
tout le temps de choisir ; à plusieurs, au bout de 30 secondes sans choix, on se met en Garde pour ne
pas faire attendre les autres. Rien à acheter, aucune citation et aucune parole prêtée à un
Compagnon. Les textes sont en français et en anglais selon la langue Roblox du joueur.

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

1. Dans Studio : onglet **Window** → **Asset Manager** → **Bulk Import**, et choisis les 17
   fichiers de `sons/`. (Ou sur le Creator Hub : Creations → Development Items → Audio.) Roblox
   limite le nombre d'imports de sons par mois : 17 fichiers, c'est peu, mais fais-le en une fois.
2. Pour chaque son, copie son identifiant (clic droit → *Copy Asset ID*) dans
   `src/shared/Config.luau`, tableau `SONS`, à la ligne du même nom (`vent`, `duff_marche`…).
3. Relance `rojo serve` si besoin, puis **Play** : le vent et le duff démarrent avec la marche.

Tant qu'un identifiant vaut 0, ce son reste muet : le jeu marche sans. Pour changer un son, modifie
sa recette dans la démo (`demo/index.html`, partie « Sons »), écoute-la dans la démo, puis
`node outils/rendre-sons.js` (il faut `npm install playwright` et ffmpeg) et importe de nouveau
le fichier changé.

## Tests hors de Studio

Dans `roblox/` :

- `lune run tests/tout` : teste la caravane, le combat, le plan du camp et les textes (y compris :
  aucune légende de plus de 90 signes, aucun guillemet de citation, chaque texte en français et en
  anglais, rien sur le chemin de la lumière). Pour le combat, deux parties jouées d'avance doivent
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
- [ ] Un joueur qui découvre le jeu obtient son premier DÉVOILÉ avant 60 secondes (ligne
      `étape 4 (PremierDevoile) après … s` dans *Output*).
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

- [ ] En arrivant : l'écran « Préparation de ta caravane… », puis le camp.
- [ ] **Inviter** : l'ami arrive dans ta caravane, pas dans une autre.
- [ ] Une cinquième personne invitée voit « caravane complète » et part dans une nouvelle caravane.
- [ ] Ni chat, ni noms au-dessus des têtes ; chacun garde son avatar.
- [ ] Un à deux jours plus tard : l'entonnoir d'accueil apparaît dans le Creator Dashboard
      (Analytics), étapes Arrivee, PremierPas, Rencontre, PremierDevoile, FinEssai.

Si une étape échoue, copie le message `[ISNAD]` ou la ligne rouge d'*Output* et envoie-le-moi.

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
│   │   └── Textes.luau       textes français et anglais
│   ├── server/
│   │   ├── Main.server.luau  point d'entrée : jouer ici ou partir en caravane
│   │   ├── CaravaneServeur.luau  serveurs réservés, téléportation, nouvelles tentatives
│   │   ├── Monde.luau        désert, ciel, feu, lumière, murmures, Mirage
│   │   ├── Decor.luau        le camp de bédouins, d'après Camp.luau
│   │   ├── Rencontre.luau    phases, déroulé du combat, vérification des commandes, Fuite
│   │   ├── Tenue.luau        apparition des joueurs (robe désactivée)
│   │   └── Etapes.luau       entonnoir d'accueil (Analytics)
│   └── client/
│       ├── Main.client.luau  légendes, boutons, éclair DÉVOILÉ, invitation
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
  citation (il n'y en a pas dans l'essai).
- Aucune citation sourcée, aucun Compagnon montré, aucune parole prêtée à un Compagnon.
- Aucune publication publique avant l'avis écrit du relecteur.
