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

1. Tu apparais au camp, la nuit, avec ton propre avatar Roblox. Pas de chat, pas de noms au-dessus
   des têtes. (Une robe simple pour tous existe dans le code, désactivée : réglage
   `ROBE_DE_LA_COLONNE` dans `src/shared/Config.luau`.)
   On marche, on court et on saute : **Maj** pour courir au clavier, bouton **Courir** sur
   téléphone, clic du stick gauche à la manette. En course, la vue s'élargit un peu et le sable vole
   sous les pieds de chacun.
2. Deux légendes s'écrivent en haut de l'écran : le lieu et la date, puis « avance vers la lumière ».
3. À mi-chemin, un murmure de soif surgit pour chaque joueur présent (quatre au plus).
4. Le bouton **Éclairer** (ou la touche E, ou X à la manette) le dévoile : éclair **DÉVOILÉ**.
5. Quand tous sont dévoilés, une dernière légende, puis la fin de l'essai avec **Recommencer** et
   **Inviter un compagnon de route**.

Personne ne tombe, il n'y a pas de minuteur, rien à acheter, aucune citation et aucune parole
prêtée à un Compagnon. Les textes sont en français et en anglais selon la langue Roblox du joueur.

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

## Tests hors de Studio

Dans `roblox/` :

- `lune run tests/tout` : teste la caravane, les chimères et les textes (y compris : aucune
  légende de plus de 90 signes, aucun guillemet de citation, chaque texte en français et en anglais).
- `selene src` : relit le code à la recherche d'erreurs courantes.

## Réglages à faire à la main

Ces réglages ne passent pas par le code. Les menus de Roblox changent souvent : si un nom diffère,
cherche le réglage équivalent.

- **4 joueurs par serveur** (*Max Players*), dans les réglages de la place (Game Settings → Places,
  ou la page de la place dans le Creator Dashboard). C'est ce qui fait une caravane de 4 places.
- **Pas de voix ni de caméra** : Game Settings → Communication, micro et caméra désactivés.
- **Place privée** : rien de public avant l'avis écrit du relecteur.
- **Questionnaire de maturité** : remplis-le et regarde le résultat en aperçu, sans l'envoyer pour
  l'instant.
- **Ton compte** : active la double authentification. La vérification d'âge par pièce d'identité
  peut être demandée pour certaines fonctions de publication.

## Vérifications de faisabilité

Dans Studio :

- [ ] Arabe vocalisé (panneau Essais) : voyelles bien placées ; pendant la machine à écrire, aucune
      voyelle seule ; ligne mixte français-arabe lisible.
- [ ] Un joueur qui découvre le jeu obtient son premier DÉVOILÉ avant 60 secondes (ligne
      `étape 4 (PremierDevoile) après … s` dans *Output*).
- [ ] À deux (Clients and Servers) : chacun a son murmure ; celui qui a fini peut aider l'autre.
- [ ] Sur téléphone (émulateur d'appareil de Studio) : le bouton Éclairer est visible et ne
      recouvre ni le bouton de saut ni le bouton Courir ; les légendes se lisent.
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
│   │   ├── Caravane.luau     invitation, codes de caravane, décision à l'arrivée
│   │   ├── Chimere.luau      voiles, geste Éclairer, attribution aux témoins
│   │   ├── Config.luau       distances, durées, étapes de l'entonnoir
│   │   └── Textes.luau       textes français et anglais
│   ├── server/
│   │   ├── Main.server.luau  point d'entrée : jouer ici ou partir en caravane
│   │   ├── CaravaneServeur.luau  serveurs réservés, téléportation, nouvelles tentatives
│   │   ├── Monde.luau        désert, camp, feu, lumière, murmures
│   │   ├── Rencontre.luau    phases et vérification du geste Éclairer
│   │   ├── Tenue.luau        apparition des joueurs (robe désactivée)
│   │   └── Etapes.luau       entonnoir d'accueil (Analytics)
│   └── client/
│       ├── Main.client.luau  légendes, boutons, éclair DÉVOILÉ, invitation
│       ├── Course.luau       courir, vue élargie, sable sous les pieds
│       └── Essais.luau       essais d'arabe, dans Studio seulement
└── tests/                    lune run tests/tout
```

## Ce qui n'est pas dans l'essai

- Aucun texte en arabe dans le jeu, avant l'essai de rendu et une relecture par un arabophone.
- Pas de chapitres, pas de sauvegarde, rien à vendre.
- Aucune citation sourcée, aucun Compagnon montré, aucune parole prêtée à un Compagnon.
- Aucune publication publique avant l'avis écrit du relecteur.
