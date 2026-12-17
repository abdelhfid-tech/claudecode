<!-- Export du dossier « Basmarket · Dossier pas à pas pour construire le MVP avec Claude Code » (Claude Doc). Source de vérité : le dossier ; ce fichier en est la copie de travail. -->

# Basmarket · Dossier pas à pas pour construire le MVP avec Claude Code

·

## Deux projets séparés

Basmarket et Deen4kids ne partagent que deux choses : toi et la méthode. Tout le reste est séparé, pour qu'un incident, une dette ou un changement dans l'un ne touche jamais l'autre.

| Quoi | Pour Basmarket | Jamais |
|---|---|---|
| Société | BASMA HOME SARL paie et signe | Aucune facture ni contrat commun avec Deen4kids |
| Code | Le dépôt `basmarket`, sous un compte ou une organisation au nom de BASMA HOME | Aucun code, sous-module ou paquet commun |
| Comptes en ligne | Ses propres projets Supabase et Cloudflare, ses propres fournisseurs de SMS et d'IA | Aucune clé ni aucun compte partagé |
| Console | La console de Basmarket (`/console`) | Pas Deen4admins |
| Agents | Ses propres sous-agents dans `.claude/agents/` du dépôt `basmarket` | Jamais une séance de Claude Code ouverte sur les deux dossiers |
| Briques | BM-01 à BM-15 | Pas les numéros B00 à B31, qui sont ceux de Deen4kids |
| Réflexion et mémoire | Ton Projet Claude « BASMA » | Pas le Projet de Deen4kids |
| Données | Les vendeurs et acheteurs de Basmarket | Aucune donnée échangée entre les deux |

Deux règles pour ce qui vient de Deen4kids :

- **Copier, jamais lier.** Un modèle de sous-agent ou une règle de construction utile se recopie dans le dépôt `basmarket`, puis vit sa vie. Une correction faite d'un côté ne se reporte de l'autre que si tu le décides.
- **Le framework est une référence, pas une dépendance.** On le lit ; on ne branche rien dessus.

Ton temps est la seule ressource commune : alterne les semaines entre les deux projets plutôt que de faire avancer une brique de chacun en même temps.

## Mode d'emploi

Le MVP de Basmarket se construit en 15 étapes, précédées d'une étape 0 que tu fais toi-même. Une étape = une brique (BM-01 à BM-15) = une partie de l'application qui se construit, se teste et se valide d'un bloc. On ne passe à l'étape suivante que lorsque la précédente est validée.

| Version | Étapes | Moment | Ce qu'elle apporte |
|---|---|---|---|
| Préparation | 0 | avant START | Comptes, dépôt de code, domaine |
| V1 · La place de marché | 1 à 7 | START, mois 1 et 2 | Vendeurs inscrits par l'équipe, pièces publiées, commandes payées à la livraison, collectes, reversements |
| Avant les vrais vendeurs | section dédiée | fin du mois 2 | Textes légaux, accueil de la vingtaine de vendeurs |
| V1.1 · L'espace artisan | 8 à 11 | mois 3 | Dépôt depuis le téléphone, photos et dictée guidées par l'IA, atelier sur la carte, suivi des ventes |
| V1.2 · La confiance | 12 à 15 | mois 4 | Avis vérifiés, QR code d'atelier, paiement protégé et carte bancaire, mesures |

Pour chaque étape :

1. Ouvre Claude Code dans le dossier basmarket, et lui seul, puis demande au chef d'orchestre de lancer la brique de l'étape avec son prompt. Claude Code lit d'abord CLAUDE.md, qui le renvoie au brief permanent AGENTS.md.
1. Laisse le gardien de la brique travailler sur sa branche, jamais directement sur la branche principale.
1. Fais relire la branche par les sous-agents relecteur-securite et testeur-parcours, qui ne l'ont pas construite, puis vérifie toi-même les critères d'acceptation, en préproduction, avec des données fictives.
1. Un critère échoue : renvoie au gardien le critère et ce que tu observes. Ne passe pas à la suite.
1. Tout est vert : fusionne la branche toi-même, puis note la date et le résultat dans le fichier `JOURNAL.md` du dépôt.

Trois règles de conduite :

- **Des tâches petites.** Une grosse demande sature l'agent, qui s'y perd. Une étape qui paraît trop lourde se coupe en deux.
- **Le code t'appartient.** Il vit sur ton GitHub et tourne sur tes comptes (Supabase, Cloudflare). L'agent construit, il n'héberge rien d'indispensable : c'est le principe de ton framework, ne pas rester captif d'un outil.
- **Pas de vraies données avant la section « Avant les vrais vendeurs ».** Jusque-là, seulement des vendeurs, des pièces et des commandes fictifs.

## Le framework appliqué à Basmarket

Ce dossier déroule les étapes 4 à 6 du socle de ton framework « De l'idée à la production », par tranches : V1, V1.1, V1.2. Claude Code n'y est qu'un outil d'exécution, remplaçable : tout ce qui compte vit en fichiers dans ton dépôt, et c'est toi qui décides.

### Le profil du projet

Profil proposé, à confirmer avec la skill profilage et le script d'activation, qui font foi. Le résultat s'écrit dans `docs/profil-du-projet.md`.

| Dimension | Niveau | Pourquoi |
|---|---|---|
| D1 · Distribution | 2 | Application web installable, grand public : Marocains, diaspora, touristes |
| D2 · Utilisateurs et données | 3 | Argent de tiers, coordonnées bancaires des vendeurs, adresses, position des ateliers, voix transcrite ; en cas de doute, le niveau le plus élevé |
| D3 · Décisions | 1 | Aucune décision automatique sur une personne : l'équipe vérifie les vendeurs, le vendeur fixe son prix. Passe à 2 si le compteur de colis refusés sert un jour à refuser le paiement à la livraison à un acheteur |
| D4 · Criticité | 2 | Une erreur de commission ou de reversement cause un tort financier à un artisan |
| D5 · Intégration | 2 | SMS, IA, transcription, carte, paiement par carte, hébergement |

Déclarations : modèle embarqué, oui (rédaction, traduction, transcription, fourchette de prix) ; interface exposée, non ; publication ouverte, non.

| Module | Intensité | Ce qu'il ajoute au dossier |
|---|---|---|
| M1 · Conformité | léger | Loi 09-08 et CNDP, vente à distance et protection du consommateur, encaissement pour compte de tiers, contenus déposés par des tiers : section « Avant les vrais vendeurs » |
| M2 · Modèles et équité | léger | Une fiche par modèle, un jeu d'évaluation en darija, arabe et français, des seuils, un rejeu à chaque changement : étape 10 |
| M5 · Surveillance | — | Indicateurs du lundi, colis refusés, incidents : étape 15 |
| M6 · Sécurité applicative | — | Règles d'accès testées, faux vendeurs, fraude à la livraison, secrets, relecture extérieure avant les vrais vendeurs |
| M7 · Accessibilité | — | Vendeurs peu à l'aise avec l'écrit : voix, icônes, grands boutons, contraste |
| M8 · Internationalisation | — | Six langues, arabe de droite à gauche, tifinagh, dirham |

### Le socle, tranche par tranche

Chaque tranche (V1, V1.1, V1.2) traverse les étapes 1 à 6 ; les étapes 7 à 9 arrivent quand une tranche sert de vrais vendeurs. On pense avant de dessiner, et on dessine avant de coder.

| Étape du socle | Pour Basmarket | Artefact dans `docs/` | Où, quand |
|---|---|---|---|
| 0 · Cadrer et profiler | Profil ci-dessus, dépôt, comptes | `profil-du-projet.md` | Étape 0 |
| 0.5 · Désirabilité et faisabilité | Test avec la vingtaine d'artisans et de commerçants ; hypothèse de commission à 10 % ; essai jetable de la dictée en darija | `risques.md` | Octobre ; section « Risques » |
| 1 · Spécifier | Écran par écran, à partir des 14 maquettes du deck ; questions tranchées par toi | `cahier-des-charges.md`, court | Avant la première brique |
| 2 · Architecture | La partie « technique » du brief, justifiée | `architecture.md`, une page | Avant la première brique |
| 3 · Expérience | Les 14 maquettes et la charte | `maquettes/` | Fait |
| 4 · Construire | Une brique à la fois, une tranche après l'autre | code, tests, `JOURNAL.md` | Étapes 1 à 15 |
| 5 · Brancher | SMS, IA, transcription, carte, paiement, chacun derrière un adaptateur | contrats des adaptateurs | Étapes 2, 10, 14 |
| 6 · Tester | Tests automatiques, relecture par un second agent, toi, puis cinq vendeurs | critères d'acceptation cochés | Chaque étape |
| 7 · Valeur | Commission de 10 % confrontée aux premières ventes | décision notée dans `decisions.md` | Fin de V1 |
| 8 · Production | La porte : textes légaux, sécurité, conformité | `porte-de-production.md` | Avant les vrais vendeurs |
| 9 · Exploiter, retirer | Indicateurs du lundi, incidents, fin de vie | `retrait.md` | Dès les vrais vendeurs |
| 10 · Capitaliser | Rétrospective en dix lignes après chaque tranche | `retro-V1.md`, `retro-V1.1.md`… | Fin de chaque tranche |

### L'agent exécute, l'humain décide

| L'agent fait | L'agent propose, et attend ton accord | L'agent ne touche pas |
|---|---|---|
| Code, tests, migrations en préproduction, données fictives, brouillons des textes d'interface, documentation | Nouvelle dépendance, changement d'architecture ou du modèle de données, texte montré aux vendeurs ou aux acheteurs, consignes données au modèle d'IA, seuils | Production, secrets, domaine, comptes (Supabase, Cloudflare, SMS, paiement), vraies données, fusion sur la branche principale, interrupteurs en production, argent |

Les rôles, sans cumul :

- **Toi, le décideur :** tu tranches, tu fusionnes, tu allumes les interrupteurs, tu tiens les secrets et la production.
- **Le gardien de brique, dans Claude Code,**** qui construit :** une étape à la fois, sur sa branche.
- **Deux sous-agents au contexte vierge, qui relisen****t :** relecteur-securite et testeur-parcours relisent chaque branche avant la fusion (règles d'accès, secrets, règles R1 à R12). Celui qui construit ne se relit jamais lui-même.
- **Iman, pour le métier :** elle relit les textes montrés aux vendeurs et aux acheteurs et accompagne les artisans.
- **Une relecture extérieure de la sécurité :** une fois, avant les vrais vendeurs.

D3 vaut 1 : le framework permet qu'une seule personne tienne les rôles humains, à condition de garder ces substituts (tests bloquants, relecture par un agent au contexte vierge, relecture humaine des textes, relecture extérieure de la sécurité).

### Réflexion ici, exécution dans Claude Code

La réflexion se fait dans ton Projet Claude « BASMA » et produit des fichiers ; Claude Code lit ces fichiers et exécute. Une question de fond qui surgit pendant une brique (changer une règle, une table, un parcours) s'arrête là : on revient ici, on met le fichier à jour, puis on relance la brique.

**Test de portabilité :** si Claude Code disparaissait demain, le dépôt, `AGENTS.md` et ce dossier suffiraient pour continuer avec un autre agent (Cursor, Manus).

## Claude Code : qui construit, et comment

Claude Code construit Basmarket brique par brique, avec la même organisation que celle que tu connais : un gardien par brique, un chef d'orchestre, deux relecteurs. Mais tout est recopié dans le dépôt `basmarket` : rien n'est partagé avec Deen4kids.

### Préparer Claude Code pour Basmarket

1. **Installer Claude Code**, si ce n'est pas déjà fait, en suivant la documentation officielle.
1. **Copier le dépôt sur ton ordinateur**, dans un dossier à lui, par exemple `Documents/basmarket`, loin du dossier de Deen4kids.
1. **Ouvrir Claude Code dans ce dossier, et seulement celui-là.** Si une séance montre des fichiers de Deen4kids, ferme-la et rouvre-la dans le bon dossier.
1. **Créer **`CLAUDE.md`** à la racine**, avec une seule consigne : « Lis d'abord AGENTS.md, puis docs/dossier-mvp.md. » Le brief reste dans `AGENTS.md`, lisible par n'importe quel autre agent.
1. **Créer les sous-agents de Basmarket** dans `.claude/agents/` : `chef-orchestre`, `gardien-brique`, `relecteur-securite`, `testeur-parcours`, `responsable-version`. Tu peux partir de tes modèles de Deen4kids, mais recopie-les et remplace tout ce qui parle de Deen4kids.
1. **Créer le dossier **`briques/` : une fiche par brique (`BM-01.md` à `BM-15.md`), la carte de propriété `carte.yml` (qui possède quel fichier, quelle table, quel interrupteur), la file de fusion `file-de-fusion.md`. Et le dossier `versions/` : `V1.md`, `V1.1.md`, `V1.2.md`.

Une fiche de brique contient, dans cet ordre : identité (numéro, nom, version, interrupteur, branches ouvertes), dépend de et sert à, ce qu'elle possède, son contrat (ce que les autres briques peuvent utiliser), ses promesses (les critères d'acceptation de l'étape), son état, et le journal de ses bugs.

### Les rôles

| Rôle | Qui | Fait | Ne fait jamais |
|---|---|---|---|
| Porteur | Toi | Tranches, fusionnes, allumes les interrupteurs, tiens les secrets et la production | — |
| Chef d'orchestre | Sous-agent `chef-orchestre` | Propose la brique suivante, prépare sa branche, tient la file de fusion, confie chaque bug à la bonne brique, écrit le point du vendredi | Fusionner, allumer, toucher la production, écrire le code d'une brique |
| Gardien de brique | Sous-agent `gardien-brique`, lancé avec la fiche `BM-xx.md` | Construit sa brique et ses tests, seulement dans ce qu'elle possède ; corrige ses bugs | Toucher une autre brique, changer son contrat sans ton accord, voir de vraies données |
| Relecteur de sécurité | Sous-agent `relecteur-securite` | Relit chaque branche : règles d'accès, données, secrets, règles R1 à R12 | Corriger lui-même |
| Testeur de parcours | Sous-agent `testeur-parcours` | Rejoue les parcours complets avant chaque fusion | Corriger lui-même |
| Responsable de version | Sous-agent `responsable-version`, lancé avec `versions/V1.md` (puis V1.1, V1.2) | Tient la date de gel, prépare le repli si une brique prend du retard, liste les interrupteurs à allumer | Décider du repli, allumer, écrire du code |

Celui qui construit ne se relit jamais : le gardien construit, deux autres sous-agents relisent, toi tu décides.

### Les briques

Chaque étape du dossier est une brique. La V1 se construit en file, une brique après l'autre ; ensuite, deux briques au plus avancent en même temps, et seulement si aucune ne dépend de l'autre.

| Brique | Étape | Dépend de | Interrupteur | Version | Peut avancer avec |
|---|---|---|---|---|---|
| BM-01 Socle | 1 | — | — | V1 | — |
| BM-02 Comptes et rôles | 2 | BM-01 | — | V1 | — |
| BM-03 Console | 3 | BM-02 | — | V1 | — |
| BM-04 Pièces et vitrine | 4 | BM-03 | `vitrine` | V1 | — |
| BM-05 Couffin et commande | 5 | BM-04 | `commande` | V1 | — |
| BM-06 Collectes et livraison | 6 | BM-05 | `collectes` | V1 | — |
| BM-07 Reversements | 7 | BM-06 | `reversements` | V1 | — |
| BM-08 Espace artisan | 8 | BM-07 | `espace_artisan` | V1.1 | — |
| BM-09 Photos guidées | 9 | BM-08 | `depot_vendeur` | V1.1 | BM-11 |
| BM-10 Dictée et fiche IA | 10 | BM-09 | `dictee`, `fiche_ia` | V1.1 | — |
| BM-11 Suivi côté artisan | 11 | BM-08 | `espace_artisan` | V1.1 | BM-09 |
| BM-12 Avis vérifiés | 12 | BM-07 | `avis` | V1.2 | BM-14 |
| BM-13 QR code d'atelier | 13 | BM-12 | `qr_atelier` | V1.2 | BM-15 |
| BM-14 Paiement protégé et carte | 14 | BM-07 | `paiement_carte` | V1.2 | BM-12 |
| BM-15 Mesures et fin de vie | 15 | BM-07 | — | V1.2 | BM-13 |

### Les règles de construction de Basmarket

Copiées de ta méthode, propres à ce dépôt :

1. Une brique = une branche (`brique/BM-xx-nom`, ou `bug/BM-xx-nom` pour une correction) ; deux briques au plus en même temps ; une fusion à la fois.
1. Une brique ne commence que quand celles dont elle dépend sont fusionnées, testées et allumées en préproduction.
1. Trois environnements : ton ordinateur, la préproduction, la production. Jamais d'essai en production.
1. Chaque fichier, table et interrupteur appartient à une seule brique (`briques/carte.yml`) ; une branche qui touche ce qui ne lui appartient pas est refusée.
1. Changer le contrat d'une brique demande l'accord de son gardien, le passage des tests des briques qui en dépendent, puis ton accord.
1. « Terminé » veut dire : tests verts, relecture faite, interrupteur éteint en production, démonstration en préproduction, fiche de la brique et `JOURNAL.md` à jour.
1. Un problème se règle au plus bas niveau possible : le gardien, puis le responsable de version, puis le chef d'orchestre, puis toi.

### Quand un bug arrive

1. Si des vendeurs ou des acheteurs sont touchés, tu éteins d'abord l'interrupteur de la brique, depuis la console.
1. Le chef d'orchestre ouvre une fiche de bug et trouve la brique propriétaire grâce à la carte.
1. Le gardien de cette brique reproduit le bug par un test qui échoue, puis le corrige sur une branche `bug/BM-xx-…`.
1. Les deux relecteurs vérifient, toute la suite de tests passe.
1. Tu fusionnes, puis tu rallumes l'interrupteur.

## Le brief permanent

Ce texte est le fichier AGENTS.md, à la racine du dépôt : CLAUDE.md y renvoie, et Claude Code le lit à chaque séance. Il dit à l'agent ce qu'est Basmarket, ce qu'il ne doit pas construire et les règles qu'il ne doit jamais enfreindre. Si une règle change, change-la ici d'abord.

```markdown
# Brief permanent · Basmarket by BASMA HOME

## Le produit
Basmarket est la place de marché web et mobile de BASMA HOME SARL (Fès, Maroc), sur le modèle de Rakuten. Artisans de la médina, commerçants et particuliers (objets d'occasion) déposent leurs pièces depuis leur téléphone. BASMA HOME vend, encaisse, livre, puis reverse le montant au vendeur moins une commission (10 % par défaut, ajustable par catégorie). Slogan : « La médina dans votre poche. » On commence par Fès.

## Le MVP, et rien d'autre
- V1 : place de marché ; vendeurs inscrits et vérifiés par l'équipe ; pièces publiées ; couffin et commande ; paiement à la livraison ; collectes dans les ateliers ; reversements.
- V1.1 : espace artisan ; dépôt guidé depuis le téléphone (photos, dictée, fiche proposée par l'IA) ; atelier placé sur la carte avec un repère ; suivi des ventes et des reversements.
- V1.2 : avis vérifiés sur 4 critères ; QR code d'atelier ; paiement protégé visible ; paiement par carte derrière un interrupteur éteint ; mesures.
- Hors MVP, ne pas construire : itinéraires à pied, carte des souks « près de vous », suivi du livreur en direct, applications iOS et Android natives. Le retrait à la boutique BASMA HOME (ouverture en janvier 2027) existe comme option derrière un interrupteur éteint.

## Les rôles
- Acheteur.
- Vendeur, de trois types : artisan, commerçant, particulier.
- Équipe BASMA HOME : administrateur, modérateur, coursier.

## Les règles non négociables
- R1. L'IA propose, l'humain valide : aucune fiche, traduction ou prix n'est publié sans la validation du vendeur. La première pièce de chaque vendeur est aussi relue par l'équipe.
- R2. La photo d'origine n'est jamais modifiée ni supprimée. L'IA ne fait que recadrer et corriger la lumière, sur une copie. L'acheteur peut toujours voir l'original.
- R3. Tout texte rédigé ou traduit par l'IA porte une mention : « rédigé avec l'IA, validé par le vendeur » ou « traduit par IA ».
- R4. Seul l'acheteur d'une commande livrée et confirmée, ou d'un achat sur place par QR code, peut laisser un avis.
- R5. L'argent d'une commande reste bloqué jusqu'à la confirmation de réception. Aucun reversement avant.
- R6. Un particulier ne vend que de l'occasion, dans les catégories autorisées. Interdit pour tous : alimentaire, cosmétiques et compléments d'occasion, médicaments, armes, contrefaçons.
- R7. Le suivi des colis refusés reste interne : jamais affiché publiquement.
- R8. Données personnelles (loi marocaine 09-08) : le minimum ; aucune pièce d'identité stockée dans l'application ; règles d'accès (RLS) fermées par défaut ; chaque vendeur ne voit que ses propres données.
- R9. Aucun secret (clé d'API, mot de passe) dans le code : tout passe par des variables d'environnement.
- R10. Chaque fonction visible naît derrière un interrupteur (table `interrupteurs`), éteint en production.
- R11. Chaque service extérieur (IA, transcription, SMS, carte, paiement) passe par un adaptateur qui a une doublure pour les tests.
- R12. Les migrations ajoutent, elles ne suppriment ni ne renomment jamais.

## La technique
- Application web installable sur téléphone (PWA), pensée d'abord pour le mobile : React, TypeScript, Vite, Tailwind.
- Supabase, région Union européenne : base Postgres, connexion, stockage des photos, fonctions serveur, règles d'accès et leurs tests.
- Hébergement sur Cloudflare Pages, domaine basmarket.app.
- Code sur GitHub (dépôt privé), une branche par étape, tests automatiques à chaque envoi (GitHub Actions).
- Deux environnements en ligne : préproduction et production (deux projets Supabase).
- Connexion par numéro de téléphone et code SMS ; courriel en secours.
- Langues : français (par défaut), arabe (de droite à gauche), anglais, espagnol, amazigh en tifinagh. La darija sert surtout à l'oral.
- Monnaie : dirham (DH).

## La charte « médina de Fès »
- Couleurs : Bois de porte #3A2417 (en-têtes, texte, navigation) ; Chaux #F4ECDD (fonds) ; Zellige #0F5B46 (actions principales) ; Bleu de Fès #1F4E96 (position, suivi) ; Safran #E2A42B (onglet actif, repères) ; Brique #A5401F (prix, étiquettes).
- Polices : Markazi Text (titres), Readex Pro (texte latin et arabe), Aref Ruqaa (quelques touches calligraphiées).
- Motifs : photos et vignettes dans une arche ; frise de zellige sous les en-têtes et la navigation.
- Vocabulaire : maâlem, souk, derb, bab, riad, couffin (le panier), marhba.
- Navigation acheteur : Médina · Couffin · Commandes · Vendre.
- Navigation vendeur : Atelier · Déposer · Collectes · Reversements.

## Ce que tu fais, proposes, ne touches pas
- Tu fais : code, tests, migrations en préproduction, données fictives, brouillons des textes d'interface, documentation.
- Tu proposes, et tu attends mon accord : nouvelle dépendance, changement d'architecture ou du modèle de données, texte montré aux vendeurs ou aux acheteurs, consignes données au modèle d'IA, seuils.
- Tu ne touches jamais : production, secrets, domaine, comptes (Supabase, Cloudflare, SMS, paiement), vraies données, fusion sur la branche principale, interrupteurs en production, argent.

## Ta façon de travailler
- Une séance = une brique du dossier (BM-01 à BM-15). Ne fais que ce que la brique demande.
- Travaille sur une branche `brique/BM-XX-nom`. Ne fusionne jamais toi-même.
- Écris les tests de l'étape et vérifie que ceux des étapes précédentes passent toujours.
- Données fictives seulement.
- Tu ne travailles que dans ce dépôt : aucun code, fichier, compte ni donnée partagé avec un autre projet.
- Une question de fond (règle, table, parcours) : arrête-toi et pose-la. Tu ne tranches pas.
- « Terminé » veut dire : tests verts, relecture faite par un autre agent, interrupteur éteint en production, JOURNAL.md à jour.
- À la fin, donne-moi : ce que tu as fait, les tests, les variables d'environnement à régler, et ce qu'il me reste à vérifier.
```

## Étape 0 · Tes comptes, avant Claude Code

Cette étape se fait sans agent, en une soirée environ. Elle garantit que le code, la base de données et le site t'appartiennent.

1. **Retrouver le code actuel de basmarket.app**Ouvre l'outil qui a servi à construire la version web actuelle (Manus ou un autre).
1. Cherche l'option qui exporte le code vers GitHub ou qui le télécharge en fichier zip.
1. Note où il se trouve. Si le code est introuvable, ce n'est pas grave : l'étape 1 repart de zéro et reprend seulement le contenu et la charte.
1. Ne touche pas au site en ligne : il reste tel quel jusqu'au basculement, à la fin de V1.

**Créer le dépôt GitHub**

1. Crée un compte sur github.com si tu n'en as pas.
1. Crée un dépôt privé nommé `basmarket`.
1. Si le code actuel existe, dépose-le dans ce dépôt.
1. Crée-le sous un compte ou une organisation au nom de BASMA HOME, distinct de celui de Deen4kids.

**Créer les deux bases Supabase**

1. Crée un compte sur supabase.com.
1. Crée un projet `basmarket-preprod`, région Europe (Paris si elle est proposée). Choisis un mot de passe de base solide et range-le dans ton gestionnaire de mots de passe.
1. Crée un second projet `basmarket-prod`, même région.
1. Pour chaque projet, note l'adresse du projet et la clé publique (« anon »). La clé secrète (« clé secrète de service ») ne se colle jamais dans une conversation avec un agent ni dans le code : elle se range dans les variables d'environnement de Cloudflare, à l'étape 1.

**Préparer l'hébergement sur Cloudflare**

1. Crée un compte sur cloudflare.com.
1. Ajoute le domaine basmarket.app à Cloudflare, sans encore changer ce vers quoi il pointe.
1. Crée un projet Pages relié au dépôt GitHub `basmarket` : la branche principale donnera la production, les autres branches des aperçus de préproduction.

**Les comptes qui viendront plus tard** (ouvre-les le moment venu, pas maintenant)

1. Étape 2 : un fournisseur de SMS pris en charge par Supabase, pour les codes de connexion.
1. Étape 10 : une clé d'API d'IA (Claude, par exemple) pour la rédaction et la traduction des fiches, et un service de transcription de la voix.
1. Étape 14 : une passerelle de paiement par carte marocaine, seulement après l'accord de ta banque et de l'expert-comptable.

**Ranger le dossier dans le dépôt**

1. Exporte ce dossier en Markdown.
1. Dépose-le dans le dépôt sous `docs/dossier-mvp.md`. Dépose aussi le brief permanent sous `AGENTS.md` à la racine, un fichier vide `JOURNAL.md`, et les maquettes du deck dans `docs/maquettes/`.

1. **Écrire les fichiers du framework, avec Claude**** dans ton Projet BASMA, pas avec l'agent qui code`docs/profil-du-projet.md` : le profil de la section « Le framework appliqué », confirmé par la skill profilage.
1. `docs/risques.md` : les risques de la dernière section, chacun avec sa parade et son responsable.
1. `docs/cahier-des-charges.md` : écran par écran, à partir des 14 maquettes, avec les questions que tu as tranchées. Court, mais Écrit avant la première brique.
1. `docs/architecture.md` : la partie « technique » du brief, avec une phrase qui justifie chaque choix.
1. `docs/decisions.md` : une ligne par décision, datée.

Étape 0 terminée quand : le dépôt privé existe, les deux projets Supabase existent, le projet Pages est relié au dépôt, les cinq fichiers du framework sont dans `docs/`, et aucune clé secrète n'est écrite nulle part en clair.

## Le modèle de données

Seize tables suffisent au MVP. Chacune naît à l'étape qui en a besoin, avec ses règles d'accès et leurs tests, jamais avant (R8, R12). Chaque gardien s'y réfère : ne renomme pas une table en cours de route.

| Table | Ce qu'elle contient | Champs principaux | Étape |
|---|---|---|---|
| `interrupteurs` | Les fonctions allumées ou éteintes | nom, allumé, commentaire | 1 |
| `profils` | Une personne : acheteur, vendeur ou membre de l'équipe | nom affiché, téléphone, langue préférée, rôles | 2 |
| `vendeurs` | Un atelier ou une boutique | profil, type (artisan, commerçant, particulier), nom de l'atelier, métier, souk, statut de vérification (en attente, vérifié, suspendu), modes de vente ; repère écrit et position ajoutés à l'étape 8 | 2 |
| `categories` | Céramique, cuir, cuivre et laiton, cèdre, babouches, tissage, occasion… | nom par langue, taux de commission (10 % par défaut), ouverte aux particuliers, interdite | 3 |
| `signalements` | Une pièce, un avis ou un vendeur signalé | cible, motif, auteur, statut, décision | 3 |
| `journal` | Chaque action de l'équipe | qui, quoi, quand, sur quoi | 3 |
| `pieces` | Une pièce en vente | vendeur, catégorie, titre, description, langue d'origine, prix (DH), état (neuf, occasion), mode de vente, délai si sur commande, stock, statut (brouillon, à relire, publiée, retirée), origine du texte | 4 |
| `photos` | Une photo d'une pièce | pièce, ordre, vue (face, détail, dos, à l'atelier), fichier d'origine, copie optimisée | 4 |
| `traductions` | Le texte d'une pièce dans une langue | pièce, langue, titre, description, origine (vendeur, IA), validée | 4 |
| `commandes` | Un achat | acheteur, mode de réception (adresse, atelier, riad, boutique), adresse ou repère, mode de paiement, statut, total | 5 |
| `lignes_commande` | Une pièce dans une commande | commande, pièce, vendeur, prix, commission calculée | 5 |
| `paiements` | L'argent d'une commande | commande, mode (à la livraison, carte), montant, statut (attendu, encaissé, bloqué, libéré, remboursé), dates | 5 |
| `collectes` | Un passage du coursier dans un atelier | coursier, vendeur, date, lignes concernées, code de remise, statut | 6 |
| `reversements` | Ce que BASMA HOME doit à un vendeur | vendeur, lignes, montant brut, commission, montant net, mode (virement, espèces), statut, date | 7 |
| `avis` | La note d'un acheteur sur un vendeur | vendeur, acheteur, commande ou achat sur place, quatre notes (accueil, conformité, délais, communication), commentaire, réponse du vendeur, statut de modération | 12 |
| `achats_sur_place` | Une vente faite à l'atelier, enregistrée par QR code | vendeur, montant, code à usage unique, acheteur une fois le code utilisé | 13 |

Une règle pour tout ce qui touche à l'argent : on ne modifie jamais un montant enregistré, on ajoute une ligne qui le corrige. L'historique reste complet.

## V1 · La place de marché (étapes 1 à 7)

À la fin de V1, un acheteur commande les pièces de plusieurs ateliers, paie à la livraison, et chaque vendeur est payé moins la commission. En V1, l'équipe saisit les fiches avec les vendeurs ; le dépôt par le vendeur lui-même arrive en V1.1. La console de l'équipe est construite avant la vitrine : on peut modérer avant de publier.

### Étape 1 · Le socle

**Objectif :** une application vide mais complète dans sa structure, installable, multilingue, déployée en préproduction.

```text
Étape 1 · Le socle. Lis d'abord AGENTS.md.
Si le dépôt contient déjà le code de basmarket.app, garde-le et adapte-le ; sinon, crée le projet.
1. Projet React + TypeScript + Vite + Tailwind, installable sur téléphone (PWA : manifeste, icône, pages déjà vues disponibles hors connexion).
2. La charte du brief dans un fichier de thème unique : couleurs, polices, arche, frise de zellige.
3. Les langues : français, arabe (de droite à gauche), anglais, espagnol, amazigh en tifinagh. Sélecteur de langue en haut. Tous les textes de l'interface dans des fichiers de traduction ; ceux en amazigh et en espagnol sont marqués « à relire ».
4. Supabase : connexion aux projets de préproduction et de production par variables d'environnement ; migrations dans supabase/migrations.
5. Table interrupteurs et ses règles d'accès : lecture pour tous, écriture pour l'équipe seulement. Un composant cache un écran quand son interrupteur est éteint.
6. La coquille de navigation acheteur (Médina, Couffin, Commandes, Vendre), écrans vides.
7. Tests automatiques (Vitest, tests des règles d'accès) lancés par GitHub Actions à chaque envoi ; chaque branche déployée en préproduction sur Cloudflare Pages.
8. Un README.md qui explique comment lancer le projet en local.
```

- L'adresse de préproduction s'ouvre sur ton téléphone et propose de l'ajouter à l'écran d'accueil.
- En arabe, tout l'écran passe de droite à gauche.
- Éteindre un interrupteur dans Supabase cache son écran, sans nouvelle version.
- Les tests sont verts sur GitHub.
- Une recherche de « clé secrète de service » dans le dépôt ne donne aucun résultat.

### Étape 2 · Comptes, rôles et demande pour devenir vendeur

**Objectif :** chacun se connecte avec son téléphone, et un vendeur attend d'être vérifié avant de vendre.

```text
Étape 2 · Comptes et rôles. Lis d'abord AGENTS.md.
1. Connexion par numéro de téléphone et code SMS (Supabase), le fournisseur de SMS derrière un adaptateur avec doublure ; préfixe +212 proposé par défaut ; courriel en secours.
2. Tables profils et vendeurs (voir le modèle de données), avec règles d'accès : chacun ne lit et ne modifie que son profil ; un vendeur ne voit que son atelier ; l'équipe voit tout.
3. Rôles : acheteur (par défaut), vendeur, administrateur, modérateur, coursier.
4. Parcours « Devenir vendeur » dans l'onglet Vendre : type (artisan, commerçant, particulier), nom de l'atelier, métier, souk. Le statut démarre « en attente ».
5. Un vendeur « en attente » ou « suspendu » ne peut rien publier.
6. Tests des règles d'accès : un vendeur ne lit jamais les données d'un autre ; aucun numéro de téléphone de vendeur n'est lisible par un acheteur.
7. Données fictives : 10 vendeurs, 5 acheteurs, 1 administrateur.
```

- En préproduction, tu te connectes avec un numéro fictif (la doublure affiche le code au lieu d'envoyer un SMS).
- Un compte fictif demande à devenir vendeur et reste « en attente ».
- Aucun numéro de téléphone de vendeur n'apparaît dans l'application côté acheteur.
- Les tests des règles d'accès sont verts.

### Étape 3 · La console de l'équipe

**Objectif :** l'équipe vérifie les vendeurs, règle les catégories et les commissions, traite les signalements, et tout est journalisé.

```text
Étape 3 · La console BASMA HOME. Lis d'abord AGENTS.md.
Un espace /console, réservé aux rôles administrateur et modérateur.
1. Vendeurs : liste, fiche, passage de « en attente » à « vérifié » ou « suspendu », avec un motif.
2. Catégories (table categories) : créer, traduire, fixer le taux de commission (10 % par défaut), ouvrir ou non aux particuliers, interdire. Crée les catégories de départ : céramique, cuir, cuivre et laiton, cèdre, babouches, tissage, occasion.
3. Signalements (table signalements) : liste, décision, retrait en un geste. Ajoute un bouton « Signaler » réutilisable par les écrans suivants.
4. Interrupteurs : allumer, éteindre.
5. Journal (table journal) : chaque action de la console enregistre qui, quoi, quand, sur quoi ; personne ne peut l'effacer.
6. Tests : un acheteur ou un vendeur n'entre jamais dans la console, même en tapant son adresse.
La file des pièces à relire sera ajoutée à l'étape 4.
```

- Tu vérifies un vendeur fictif : son statut change et une ligne apparaît au journal.
- Tu passes la commission d'une catégorie de 10 % à 8 %, puis tu reviens à 10 %.
- Un compte acheteur qui tape l'adresse de la console est refusé.

### Étape 4 · Les pièces et la vitrine

**Objectif :** des pièces fictives, relues par l'équipe, apparaissent dans la vitrine dans la langue de l'acheteur.

```text
Étape 4 · Les pièces et la vitrine. Lis d'abord AGENTS.md.
1. Tables pieces, photos, traductions (voir le modèle de données).
2. Dans la console : créer une pièce pour le compte d'un vendeur, avec jusqu'à 4 photos. La photo d'origine est stockée telle quelle (R2).
3. Dans la console : la file « à relire ». La première pièce de chaque vendeur passe par un modérateur avant publication.
4. Onglet Médina : pièces publiées par catégorie et par souk, recherche. Fiche produit : photos dans une arche, prix en DH, vendeur, souk, badge « Atelier vérifié », mode de vente, délai si fabrication sur commande, mention d'origine du texte (R3). Page de l'atelier avec ses pièces.
5. Langues : la fiche s'affiche dans la langue choisie si une traduction validée existe ; sinon dans sa langue d'origine, avec la mention « texte original en [langue] ».
6. Un vendeur « BASMA HOME » de type commerçant porte le catalogue propre de la boutique (quelques pièces fictives).
7. Règles : une pièce non publiée n'est jamais visible par un acheteur, même par son adresse directe ; un particulier ne publie qu'en « occasion », dans une catégorie ouverte aux particuliers (R6).
8. Données fictives : 30 pièces réparties entre les 10 vendeurs.
```

- Une pièce en « à relire » n'apparaît pas dans la vitrine, même par son adresse.
- Une pièce publiée s'affiche en arabe de droite à gauche quand tu choisis l'arabe.
- La photo d'origine reste accessible depuis la fiche.
- Un particulier fictif ne peut pas publier dans « céramique » en neuf.

### Étape 5 · Le couffin et la commande

**Objectif :** un acheteur commande, choisit comment recevoir, et paie à la livraison.

```text
Étape 5 · Couffin et commande. Lis d'abord AGENTS.md.
1. Tables commandes, lignes_commande, paiements.
2. Couffin : ajouter, retirer, quantité selon le stock ; pièces de plusieurs ateliers dans un même couffin.
3. Réception : livraison à une adresse au Maroc ; livraison au riad ou à l'hôtel (nom, derb, repère) ; retrait à l'atelier ; retrait à la boutique BASMA HOME derrière l'interrupteur retrait_boutique, éteint.
4. Paiement à la livraison seulement (la carte arrive à l'étape 14).
5. Frais de livraison : un montant par zone, réglé dans la console.
6. Commission calculée pour chaque ligne au taux de sa catégorie au moment de la commande, puis figée.
7. Statuts de commande : reçue, confirmée, collectée, en livraison, livrée, réception confirmée, refusée, annulée. Statuts de paiement : attendu, encaissé, bloqué, libéré, remboursé (R5).
8. Réception confirmée automatiquement si l'acheteur ne confirme ni ne signale rien après un délai réglé dans la console.
9. L'acheteur suit sa commande dans l'onglet Commandes ; le vendeur reçoit une alerte dans l'application (SMS derrière un interrupteur).
10. Console : liste des commandes, confirmation, annulation avec motif.
```

- Une commande avec les pièces de deux ateliers se passe de bout en bout.
- Tu changes le taux d'une catégorie : la commission des commandes déjà passées ne bouge pas.
- Le choix « retrait à la boutique » n'apparaît pas tant que l'interrupteur est éteint.
- Le stock baisse après la commande.

### Étape 6 · Collectes et livraison

**Objectif :** le coursier sait où prendre les colis, la remise est prouvée, et l'argent encaissé est suivi.

```text
Étape 6 · Collectes et livraison. Lis d'abord AGENTS.md.
1. Table collectes.
2. Écran coursier (rôle coursier), sur téléphone, avec de grands boutons : collectes du jour par atelier (souk, repère), lignes à prendre, code de remise en QR code ; « J'ai remis les colis » côté vendeur, « Colis pris » côté coursier.
3. Livraison : le coursier marque « livrée et payée » (montant encaissé) ou « refusée » avec un motif.
4. L'acheteur confirme « J'ai bien reçu ma commande » ou signale un problème ; l'argent passe alors de « bloqué » à « libéré ».
5. Colis refusés : un compteur par acheteur, visible dans la console seulement (R7).
```

- Le coursier fictif voit ses collectes du jour, dans l'ordre des ateliers.
- Un colis refusé n'apparaît nulle part côté acheteur ni côté vendeur.
- L'argent reste « bloqué » tant que la réception n'est pas confirmée.

### Étape 7 · Reversements et tableau de bord

**Objectif :** chaque vendeur est payé du bon montant, et l'équipe voit où en est l'argent.

```text
Étape 7 · Reversements. Lis d'abord AGENTS.md.
1. Table reversements.
2. Après la réception confirmée, chaque ligne devient « à reverser » : montant brut, commission, montant net.
3. Console : les lignes à reverser regroupées par vendeur ; marquer un reversement « versé » (virement ou espèces) avec date et référence ; journal.
4. Un écran simple où le vendeur voit ses lignes, la commission et le net.
5. Tableau de bord de la console : commandes du jour, montant encaissé, montant bloqué, montant à reverser, commissions du mois.
6. Tests : impossible de reverser une ligne dont la réception n'est pas confirmée ; net + commission = brut, au centime près.
```

- Pour une commande fictive de 300 DH à 10 %, le vendeur voit 270 DH net et la console 30 DH de commission.
- Le bouton « versé » refuse une ligne encore bloquée.
- Les montants du tableau de bord correspondent à tes commandes fictives.

**Fin de V1 :** rétrospective en dix lignes dans docs/retro-V1.md ; décision sur la commission (étape 7 du socle) dans docs/decisions.md ; puis la porte de production, section « Avant les vrais vendeurs ».

## V1.1 · L'espace artisan (étapes 8 à 11)

À la fin de V1.1, un artisan dépose seul une pièce depuis son téléphone, en trois gestes : photographier, raconter, publier. L'IA propose, l'artisan valide (R1). Chaque fonction s'allume progressivement : ton compte de test, puis trois vendeurs volontaires, puis tous.

### Étape 8 · L'espace artisan et l'atelier sur la carte

**Objectif :** le vendeur a son propre espace, et les acheteurs trouvent la porte de son atelier.

```text
Étape 8 · Espace artisan. Lis d'abord AGENTS.md.
1. Navigation vendeur (Atelier, Déposer, Collectes, Reversements), proposée à un vendeur vérifié à la place de la navigation acheteur ; il peut repasser côté acheteur.
2. Accueil « Atelier » : ventes du mois, prochain reversement, pièces en ligne ; bloc « Aujourd'hui » : collectes prévues, commandes à préparer. La note des acheteurs reste vide jusqu'à V1.2.
3. « Placer mon atelier sur la carte » : carte OpenStreetMap (Leaflet) derrière un adaptateur ; le vendeur déplace une épingle sur sa porte ; champ « un repère pour vous trouver » (ex. « sous l'arche verte, face à la fontaine ») ; choix du souk. Position facultative, enregistrée une fois : jamais de suivi en direct du vendeur.
4. « Mes façons de vendre » : je prépare et remets au coursier ; dépôt-vente à la boutique (derrière l'interrupteur retrait_boutique) ; fabrication sur commande, avec délai annoncé.
5. Page de l'atelier côté acheteur : petite carte avec l'épingle et le repère.
6. Accessibilité : grands boutons, icônes accompagnées d'un mot, contraste suffisant, tout l'espace en arabe et en français.
7. Interrupteur espace_artisan, éteint en production.
```

- Un vendeur fictif place son atelier dans la médina et écrit un repère ; l'acheteur les voit sur la page de l'atelier.
- Un vendeur qui refuse la position peut quand même vendre.
- L'espace s'utilise d'une main sur un petit téléphone, en arabe comme en français.

### Étape 9 · Déposer : les photos guidées

**Objectif :** des photos nettes et bien cadrées, sans jamais trahir la pièce.

```text
Étape 9 · Photos guidées. Lis d'abord AGENTS.md.
1. Parcours « Déposer une pièce » en trois étapes (photos, récit, prix) ; ici, la première.
2. Caméra du téléphone dans le navigateur, avec un gabarit en forme d'arche ; quatre vues proposées : face, détail, dos, à l'atelier.
3. Conseils en direct, calculés sur le téléphone : image trop sombre, floue, pièce trop petite dans l'arche. Pas de service extérieur à cette étape.
4. Copie optimisée : recadrage et correction de la lumière sur une copie. L'original est envoyé et gardé tel quel (R2) ; l'acheteur peut toujours l'afficher.
5. Photos compressées pour les réseaux lents ; l'envoi reprend si la connexion coupe.
6. La pièce est enregistrée en brouillon.
7. Interrupteur depot_vendeur, éteint en production.
```

- Une photo prise dans un atelier sombre déclenche le conseil « plus de lumière ».
- Sur la fiche, le bouton « photo d'origine » montre l'image non retouchée.
- Couper le réseau pendant l'envoi puis le rétablir : l'envoi reprend sans tout recommencer.

### Étape 10 · Déposer : la dictée et la fiche proposée

**Objectif :** l'artisan raconte sa pièce dans sa langue, l'IA propose une fiche, l'artisan la corrige et la valide.

Cette étape embarque deux modèles d'IA : le module M2 s'applique. **Avant la ****brique**, écris avec Claude `docs/fiche-modele-transcription.md` et `docs/fiche-modele-redaction.md` : fournisseur et version, usage, données envoyées, limites connues, jeu d'évaluation, seuils. Le jeu d'évaluation : une trentaine de descriptions dites par cinq vendeurs volontaires, en darija, en arabe et en français, avec leur accord écrit, les enregistrements effacés après la mesure. Les seuils, c'est toi qui les fixes : part des mots mal transcrits [__ %] au plus ; part des fiches acceptées sans correction de fond [__ %] au moins.

```text
Étape 10 · Dictée et fiche proposée. Lis d'abord AGENTS.md et les deux fiches de modèle dans docs/.
1. Deuxième étape du parcours « Déposer » : le vendeur choisit sa langue (darija, arabe, français) et raconte sa pièce à voix haute, ou tape son texte.
2. Transcription par le service décrit dans fiche-modele-transcription.md, derrière un adaptateur avec doublure. La transcription s'affiche et se corrige. Le son est effacé dès la transcription faite ; il n'est jamais conservé.
3. Une fonction serveur envoie le texte au modèle décrit dans fiche-modele-redaction.md, derrière un adaptateur avec doublure. Le modèle propose : titre, description (matière, dimensions, origine, état), catégorie, et une fourchette de prix calculée à partir des pièces publiées comparables de la même catégorie. Consigne au modèle : ne rien inventer ; ce qui n'a pas été dit reste vide, marqué [à compléter]. Aucune donnée personnelle n'est envoyée au modèle.
4. Écran « Fiche proposée » : le vendeur modifie, fixe lui-même son prix, puis touche « Valider la fiche » (R1). Rappel des produits interdits avant la validation (R6).
5. Traductions dans les autres langues de l'application, enregistrées avec l'origine « IA » et affichées avec la mention « traduit par IA » (R3). L'amazigh reste derrière l'interrupteur traduction_amazigh, éteint, tant qu'un locuteur n'a pas relu un échantillon.
6. Première pièce d'un vendeur : file « à relire » de la console ; les suivantes sont publiées dès la validation, sauf signalement.
7. Script de rejeu : il repasse le jeu d'évaluation (docs/evaluation/) et affiche les deux mesures ; il se lance à chaque changement de modèle ou de consigne.
8. Interrupteurs dictee et fiche_ia, éteints en production. Éteints, le vendeur tape sa fiche lui-même : le dépôt reste possible.
9. Chaque appel aux deux services est compté dans le journal (nombre, durée), pour suivre les coûts.
```

- Le script de rejeu donne les deux mesures ; tu les compares aux seuils avant d'allumer dictee et fiche_ia.
- Une description dictée sans dimensions donne une fiche avec [à compléter], jamais une dimension inventée.
- Une fiche n'est publiée qu'après « Valider la fiche ».
- Aucun fichier son ne reste dans le stockage après une dictée.
- Dictée et fiche IA éteintes, le vendeur publie encore en tapant son texte.

### Étape 11 · Collectes et reversements côté artisan

**Objectif :** l'artisan sait quand le coursier passe et quand il sera payé.

```text
Étape 11 · Suivi côté artisan. Lis d'abord AGENTS.md.
1. Onglet Collectes : collectes prévues, pièces à préparer, code de remise, bouton « J'ai remis les colis ».
2. Onglet Reversements : prochain reversement (montant, date) ; le chemin de l'argent en quatre étapes (l'acheteur paie, l'argent est bloqué, réception confirmée, reversé moins la commission) ; les lignes filtrables (toutes, en attente, reversées) ; le taux de commission de chaque catégorie.
3. Alertes dans l'application : nouvelle commande, collecte prévue, reversement versé.
4. Tests : un vendeur ne voit que ses propres lignes et ses propres montants.
```

- Pour une vente fictive, l'artisan suit les quatre étapes de l'argent jusqu'à « reversé ».
- Un vendeur fictif ne voit aucune ligne d'un autre vendeur.

**Fin de V1.1 :** rétrospective en dix lignes dans `docs/retro-V1.1.md` ; allume les interrupteurs pour trois vendeurs volontaires, puis pour tous si rien ne casse pendant une semaine.

## V1.2 · La confiance (étapes 12 à 15)

À la fin de V1.2, l'acheteur voit des avis qu'il peut croire et sait que son argent est protégé ; toi, tu vois chaque lundi si Basmarket marche. C'est aussi la tranche qui prépare le bilan chiffré de START 2.0.

### Étape 12 · Les avis vérifiés

**Objectif :** des avis sur quatre critères, laissés seulement par de vrais acheteurs.

```text
Étape 12 · Avis vérifiés. Lis d'abord AGENTS.md.
1. Table avis (voir le modèle de données).
2. Après « J'ai bien reçu ma commande », l'acheteur peut noter le vendeur de 1 à 5 sur quatre critères (accueil, conformité à la fiche, délais, communication) et laisser un commentaire. Un seul avis par commande et par vendeur (R4).
3. Le vendeur peut répondre publiquement, une fois par avis.
4. Bouton « Signaler » sur chaque avis et chaque réponse ; file de modération dans la console ; retrait avec motif, journalisé.
5. Page de l'atelier : note moyenne par critère, nombre d'avis, badge « Avis vérifié » sur chaque avis. Aucun classement des ateliers par note.
6. Tests : impossible de laisser un avis sans commande livrée et confirmée ; un vendeur ne peut ni modifier ni supprimer un avis.
7. Interrupteur avis, éteint en production.
```

- Un acheteur fictif sans commande livrée ne voit pas le bouton « Laisser un avis », et l'appel direct est refusé.
- Un avis signalé puis retiré disparaît, et le journal garde la trace du retrait.
- Aucun écran ne classe les ateliers par note.

### Étape 13 · Le QR code d'atelier et l'achat sur place

**Objectif :** le touriste qui achète dans l'atelier retrouve le vendeur, peut laisser un avis vérifié et recommander depuis chez lui.

```text
Étape 13 · QR code d'atelier. Lis d'abord AGENTS.md.
1. Table achats_sur_place.
2. Chaque atelier a un QR code fixe (affiche à imprimer depuis l'espace artisan) qui ouvre la page de l'atelier.
3. Après une vente sur place, le vendeur saisit le montant et obtient un code à usage unique (QR code) ; l'acheteur le scanne et peut laisser un avis vérifié, sans créer de compte s'il le souhaite (un numéro de téléphone suffit).
4. Ces ventes sur place ne passent pas par l'encaissement de BASMA HOME : aucune commission, aucun reversement.
5. L'acheteur peut suivre l'atelier et y recommander plus tard en ligne.
6. Tests : un code déjà utilisé est refusé ; un code expire après [__] jours.
7. Interrupteur qr_atelier, éteint en production.
```

- L'affiche QR code de l'atelier s'imprime en A5, lisible.
- Un code d'achat sur place ne sert qu'une fois.
- Une vente sur place n'apparaît pas dans les reversements.

### Étape 14 · Le paiement protégé et la carte bancaire

**Objectif :** l'acheteur voit que son argent est protégé ; la carte bancaire est prête, mais ne s'allume qu'après ton feu vert.

```text
Étape 14 · Paiement protégé et carte. Lis d'abord AGENTS.md.
1. Dans la commande, côté acheteur : un bandeau « L'argent reste bloqué jusqu'à votre confirmation de réception » et l'état du paiement.
2. Remboursement : depuis la console, une commande peut être remboursée en tout ou partie, avec motif ; le paiement passe à « remboursé », les lignes ne sont plus à reverser ; journal.
3. Paiement par carte : un adaptateur de passerelle de paiement avec sa doublure seulement. La doublure simule un paiement accepté, refusé, puis remboursé. Aucune passerelle réelle n'est branchée dans cette tâche.
4. La carte sert en priorité à la diaspora : commande depuis l'étranger, livraison à une adresse au Maroc.
5. Interrupteur paiement_carte, éteint en production.
6. Tests : aucun numéro de carte ne transite par nos serveurs ni par notre base (la passerelle s'en charge) ; un paiement refusé ne crée aucune commande confirmée.
```

- Le bandeau « argent bloqué » apparaît sur chaque commande en cours.
- Un remboursement partiel fictif met à jour les montants à reverser, au centime près.
- Le choix « Payer par carte » n'apparaît pas tant que l'interrupteur est éteint.

Le branchement d'une vraie passerelle (CMI ou autre) est une décision humaine, prise après l'accord de ta banque et l'avis de l'expert-comptable ; tu le fais dans une brique à part, avec les clés rangées par toi dans Cloudflare.

### Étape 15 · Les mesures, la surveillance et la fin de vie

**Objectif :** chaque lundi, un rapport dit si Basmarket marche ; un incident a sa procédure ; un vendeur peut partir avec ses données.

```text
Étape 15 · Mesures et fin de vie. Lis d'abord AGENTS.md.
1. Tableau des mesures dans la console, par semaine : artisans actifs, pièces publiées, ventes, délai moyen de reversement, colis refusés, note moyenne des artisans. Chiffres agrégés, sans nom de personne.
2. Rapport du lundi : un résumé de ces mesures envoyé à l'administrateur.
3. Alertes techniques : suivi des erreurs (Sentry, région UE) derrière un adaptateur ; alerte si une commande reste bloquée plus de [__] jours ou si un reversement dépasse [__] jours.
4. Export : un vendeur ou un acheteur télécharge toutes ses données (fichier lisible) ; suppression du compte sur demande, en gardant seulement ce que la loi impose pour l'argent (factures, reversements).
5. docs/incidents.md : la procédure en cas d'incident (qui prévenir, quel interrupteur éteindre, comment informer les vendeurs).
6. docs/retrait.md : ce qui se passe si Basmarket s'arrête (préavis aux vendeurs, reversement de tout ce qui est dû, export, suppression des données).
```

- Le tableau des mesures ne montre aucun nom ni numéro de téléphone.
- Un vendeur fictif exporte ses données, puis supprime son compte ; ses reversements restent dans la comptabilité.
- Tu relis `incidents.md` et `retrait.md` et tu les acceptes.

**Fin de V1.2 :** rétrospective dans `docs/retro-V1.2.md`, relecture du profil du projet, et bilan chiffré pour le pitch de fin de START 2.0.

## Avant les vrais vendeurs : la porte de production

C'est l'étape 8 du socle : aucune vraie donnée de vendeur ou d'acheteur n'entre dans Basmarket avant que chaque case ci-dessous soit cochée. Tu la passes une première fois à la fin de V1, puis tu la relis avant d'allumer V1.1 et V1.2. Tout ce qui est coché est noté dans `docs/porte-de-production.md`.

**Juridique et conformité (M1), avec le juriste et l'expert-comptable**

- Encaisser pour le compte des vendeurs : le cadre est validé (mandat, dépôt-vente comme le prévoient les statuts, ou partenaire agréé qui encaisse).
- Données personnelles (loi 09-08) : formalités auprès de la CNDP faites, y compris pour l'hébergement des données dans l'Union européenne, qui sort du Maroc.
- Politique de confidentialité, conditions générales d'utilisation, conditions de vente pour les acheteurs (vente à distance, retours), conditions pour les vendeurs (commission de 10 %, délais de reversement, produits interdits, retrait des pièces), mentions légales de BASMA HOME SARL.
- Contrats avec les sous-traitants qui touchent aux données : Supabase, Cloudflare, fournisseur de SMS, services d'IA.
- Facturation de la commission et TVA : traitement validé par l'expert-comptable.

**Sécurité (M6)**

- Relecture extérieure de la sécurité (une personne compétente qui n'a pas construit l'application) ; ses remarques bloquantes sont corrigées.
- Tous les tests des règles d'accès sont verts en production.
- Codes SMS limités : nombre d'essais et d'envois par numéro plafonnés, contre les envois massifs qui font exploser la facture.
- Sauvegarde de la base de production activée, et une restauration testée en préproduction.
- Les clés de production ne sont connues que de toi, rangées dans Cloudflare et Supabase.

**Exploitation (étape 9 du socle)**

- `incidents.md` et `retrait.md` écrits et relus (dès V1, en version courte ; complets à l'étape 15).
- Tu sais éteindre chaque interrupteur depuis la console, sans aide.
- Un indicateur au moins est regardé chaque lundi : ventes et colis refusés.

**Accueil des vendeurs, avec Iman**

- Conditions pour les vendeurs signées par chacun.
- Identité de chaque vendeur vue par l'équipe, jamais stockée dans l'application (R8).
- Trois vendeurs volontaires d'abord, pendant une semaine, puis le reste de la vingtaine.
- Une demi-heure d'accompagnement par vendeur, dans son atelier ou à la boutique.

**Le gel et l'ordre de repli**

Dix jours avant l'arrivée des vrais vendeurs, gel : plus aucune fonction nouvelle, seulement des corrections. Si V1 prend du retard, ces fonctions glissent à la tranche suivante, dans cet ordre : les alertes par SMS, la livraison au riad, les frais de livraison par zone (un tarif unique en attendant). On ne coupe jamais dans les règles d'accès, les tests, la sécurité des données ni le suivi de l'argent.

Une fois la porte passée, fais pointer basmarket.app vers la nouvelle version ; l'ancienne reste archivée dans le dépôt.

## Les risques et les questions à trancher

Les deux risques qui peuvent arrêter Basmarket sont juridiques, pas techniques : l'encaissement pour le compte des vendeurs et le transfert des données hors du Maroc. Ils se tranchent avant les vrais vendeurs. Ce tableau est le point de départ de `docs/risques.md` (étape 0.5 du socle), à relire à la fin de chaque tranche.

| Risque | Probabilité | Impact | Parade | Qui |
|---|---|---|---|---|
| Encaisser pour le compte des vendeurs relève de la réglementation des paiements | Moyenne | Arrête le modèle | Cadre validé avant les vrais vendeurs : mandat, dépôt-vente, ou partenaire agréé qui encaisse | Toi, juriste, expert-comptable |
| Données hébergées dans l'UE sans formalité CNDP pour le transfert | Moyenne | Arrête le lancement | Formalités CNDP avant les vrais vendeurs ; sinon hébergement au Maroc | Toi, juriste |
| Charge de travail : ton emploi, START 2.0 et la boutique en même temps | Élevée | Élevé | Tranches petites, gel, ordre de repli, agents sur les tâches répétitives | Toi |
| Les artisans n'adoptent pas l'outil | Moyenne | Élevé | V1 où l'équipe dépose pour eux ; accompagnement en boutique ; trois volontaires d'abord | Iman |
| Faux vendeurs, contrefaçons, produits interdits | Moyenne | Élevé | Vendeurs vérifiés, première pièce relue, signalement et retrait | Iman, équipe |
| Colis refusés à la livraison | Élevée | Moyen | Suivi interne, confirmation des premières commandes, frais ajustés | Équipe |
| La transcription de la darija est trop faible | Élevée | Moyen | Seuils mesurés (étape 10) ; dictée éteinte tant qu'ils ne sont pas atteints ; saisie au clavier toujours possible | Toi |
| Traduction automatique en amazigh peu fiable | Élevée | Faible | Interface relue par un locuteur ; fiches en amazigh éteintes | Iman |
| Envois massifs de codes SMS qui font exploser la facture | Moyenne | Moyen | Plafonds par numéro et par jour | Toi |
| Coûts de l'IA et des SMS par vendeur trop élevés | Moyenne | Moyen | Compteur de l'étape 10, plafond mensuel, alerte | Toi |
| Pas de passerelle de paiement par carte accessible | Moyenne | Moyen | Paiement à la livraison d'abord ; carte derrière un interrupteur | Toi |
| Captivité chez un outil d'agent | Moyenne | Moyen | Code sur GitHub, `AGENTS.md`, test de portabilité à chaque fin de tranche | Toi |

**Questions à trancher, par toi, avant l'étape qui en a besoin**

- Qui fait les collectes et les livraisons : l'équipe, un coursier salarié, un partenaire de livraison ? (étape 6)
- Comment les vendeurs sont payés : virement, espèces à la boutique, portefeuille mobile ? Où sont gardées leurs coordonnées bancaires ? (étape 7)
- Le délai après lequel la réception est confirmée automatiquement. (étape 5)
- Les frais de livraison par zone (Fès médina, Fès ville, reste du Maroc). (étape 5)
- Les taux de commission par catégorie, s'ils diffèrent des 10 %. (étape 3)
- Les seuils de la dictée et de la fiche proposée par l'IA. (étape 10)
- La durée de validité d'un code d'achat sur place. (étape 13)
- Les délais d'alerte pour une commande bloquée et pour un reversement en retard. (étape 15)
- Les catégories ouvertes aux particuliers. (étape 3)
