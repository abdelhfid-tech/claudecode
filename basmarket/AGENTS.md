# Brief permanent · Basmarket by BASMA HOME

## Le produit
Basmarket est la place de marché web et mobile de BASMA HOME SARL (Fès, Maroc), inspirée de Rakuten, sans galerie marchande : BASMA HOME vend et expédie, pas chaque marchand. Artisans de la médina, commerçants et particuliers (objets d'occasion) déposent leurs pièces depuis leur téléphone. BASMA HOME vend, encaisse, livre, puis reverse le montant au vendeur moins une commission (10 % par défaut, ajustable par catégorie). Slogan : « La médina dans votre poche. » On commence par Fès.

## Cap export (décision du porteur, 17 décembre 2026)
Le porteur veut « un truc comme Rakuten mais en mieux, et plus adapté aux artisans des médinas, pour l'export ». Basmarket devient la place de marché qui fait exporter les maâlems. L'acheteur à l'étranger (particulier, diaspora, décorateur, hôtel, boutique) achète une pièce d'atelier. BASMA HOME reste le vendeur : il encaisse, collecte, emballe, expédie et fait dédouaner par un transitaire ou un courtier. L'artisan fabrique, dit la vérité sur sa pièce, donne son accord sur chaque prix et chaque délai, remet sa pièce au coursier dans la médina et reçoit son dû en dirhams, sans jamais toucher à la douane, aux devises ni aux transporteurs. L'export ne réduit jamais son net. La vision complète, les faits sourcés et les briques de la V2 sont dans `docs/vision-export.md` : lis-le avant toute brique.
- Tout de suite, dès BM-04, chaque brique de V1 à V1.2 se construit « prête pour l'export », sans rien ouvrir à l'étranger. Voir la section « Compléments export » des fiches BM-04 à BM-08, BM-10 et BM-12 à BM-15 (BM-09 et BM-11 n'en ont pas besoin) :
  - une pièce porte ses dimensions, son poids, ses matières et son caractère fragile ;
  - une adresse est structurée avec un code pays ISO, et seul le Maroc est accepté avant la V2 ;
  - un téléphone est au format international ;
  - les montants restent en centimes de dirham, la monnaie de compte de BASMA HOME. La devise d'affichage et le taux figé arriveront en V2, écrits une seule fois, sur la commande (BM-16), par des colonnes ajoutées (R12).
- Ensuite vient la tranche V2 « L'export », avec les briques BM-16 à BM-37, et BM-38 en V2.1 (`versions/V2.md`). Construire n'attend pas les décisions ; allumer les attend. Rien de l'export ne s'allume sans le feu vert du porteur : un interrupteur par fonction, et l'ouverture se fait pays par pays et catégorie par catégorie (R10). Les interrupteurs d'export sont réservés à l'administrateur (BM-30). On démarre par un pilote assisté (BM-31) : des commandes export saisies par l'équipe, pour mesurer le coût réel avant d'ouvrir.
- Les règles R1 à R12 restent entières :
  - l'argent reste bloqué jusqu'à la réception confirmée, même quand l'acheteur reçoit à Montréal (R5) ;
  - chaque transporteur, passerelle, service de douane, source de taux de change et canal de vente passe par un adaptateur avec sa doublure (R11) ;
  - aucun agent n'ouvre de compte : ni transporteur, ni passerelle, ni guichet TVA, ni place de marché tierce.
- Restent au porteur, avec juriste, expert-comptable, banque ou transitaire : les décisions M1-1 à M1-23 du tableau de `docs/vision-export.md`, inscrites « en attente » dans `docs/decisions.md`. Les principales :
  - l'identité des artisans et leurs accords ; l'accord de l'atelier sur chaque prix et la relecture des traductions (précision de R1 proposée) ;
  - le cadre d'exportation de BASMA HOME : achat-revente, dépôt-vente ou mandat ;
  - le rapatriement des devises (Office des Changes) ;
  - la TVA et les droits dans les pays de destination ;
  - la conformité des produits par catégorie ;
  - le choix des transporteurs et de la passerelle de paiement ;
  - la politique de retour depuis l'étranger.

## Patrimoine de Fès (décisions du porteur, 17 décembre 2026)
« Tout est fait pour valoriser le patrimoine de Fès médina. » Fès el-Bali est inscrite au patrimoine mondial de l'UNESCO depuis 1981 : Basmarket en est la vitrine vivante, pas un bazar en ligne.
- **Chaque écran, chaque fiche, chaque texte se demande ce qu'il montre du savoir-faire de Fès.** Le maâlem est nommé s'il l'accepte (loi 09-08), avec son métier, sa technique et son souk (Seffarine, Chouara, Nejjarine, Attarine…). On emploie les mots justes : maâlem, souk, derb, bab, fondouk. Les photos sont de vrais ateliers et de vraies pièces, jamais des images de banque ni du folklore de carte postale.
- **Les textes sur le patrimoine sont des textes montrés aux acheteurs.** Histoire d'un métier, d'un souk, d'une technique : ce sont des brouillons, validés par le porteur ou par Iman, avec leurs sources notées. L'IA propose, l'humain valide (R1, R3).
- **Les mots protégés ne servent qu'à qui y a droit, preuve à l'appui.** « Zellige de Fès » est une marque de certification, « Morocco Handmade » un label d'État. Comme titre accolé à un nom, « maître-artisan » serait un statut de la loi 50-17 (à confirmer) ; « maâlem » reste le mot juste pour parler du métier. Pas de badge maison « équitable » ou « durable » (BM-22).
- **Le décor est fait de zellige.** Voir la charte ci-dessous et `docs/charte-zellige.md`.
- **On peut demander un stage d'artisanat chez un maâlem** via l'application : une initiation de quelques heures, un stage de plusieurs jours ou un apprentissage (BM-23).
- **On peut aussi passer commande à un atelier.** Trois cas :
  - une pièce en stock (BM-05) ;
  - une pièce « sur commande », sur le modèle de l'atelier, avec son délai (BM-04, BM-05) ;
  - une pièce sur mesure, avec demande, accord de l'atelier, devis, acompte et jalons en photo (BM-18).

  Le sur-mesure s'ouvre au Maroc d'abord (BM-18), puis à l'étranger (BM-35). La page d'un atelier et celle d'un stage proposent toujours « Commander à cet atelier ». Le libellé vient du profil : « … à ce maâlem » ou « … à cette maâlma » si la personne l'a choisi, « … à cette coopérative » pour une coopérative.
- **La coopérative a sa place.** C'est un vendeur de type artisan, certifié « coopérative » par l'équipe, avec ses membres (BM-22). La tisserande est nommée si elle l'accepte.
- **Les métiers et les souks de Fès ont leurs pages**, reliées aux ateliers, aux pièces et aux stages (BM-24).

## Le MVP, et rien d'autre
- V1 : place de marché ; vendeurs inscrits et vérifiés par l'équipe ; pièces publiées ; couffin et commande ; paiement à la livraison ; collectes dans les ateliers ; reversements.
- V1.1 : espace artisan ; dépôt guidé depuis le téléphone (photos, dictée, fiche proposée par l'IA) ; atelier placé sur la carte avec un repère ; suivi des ventes et des reversements.
- V1.2 : avis vérifiés sur 4 critères ; QR code d'atelier ; paiement protégé visible ; paiement par carte derrière un interrupteur éteint ; mesures.
- V2 · L'export (après V1.2, voir « Cap export » et `versions/V2.md`) : socle, métiers et souks de Fès, messages à l'artisan à la main, passeport et histoire de l'atelier, sur-mesure, stages ; pilote assisté ; vitrine internationale, pièce prête pour l'export, transport, hub, coût rendu, douane, paiement à l'étranger, contestations, retours, sur-mesure à l'étranger, Google ; zellige au m², espace pro, WhatsApp automatique, ce que le monde cherche. En V2.1 : les autres places de marché.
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
- Décor : le zellige, partout (décision du porteur, 17 décembre 2026). Ce sont des motifs de la géométrie fassie, comme l'étoile à huit branches, les rosaces et les bandes, dessinés par nous en SVG et jamais copiés d'une œuvre. On les pose dans les bandeaux, les cadres, les marges, les écrans d'attente et les icônes, jamais sous un texte. Ils sont légers et symétriques, donc justes aussi de droite à gauche. Les composants et utilitaires du socle sont décrits dans `docs/charte-zellige.md` : une brique les utilise, elle n'en invente pas d'autres.
- Vocabulaire : maâlem, souk, derb, bab, riad, couffin (le panier), marhba.
- Navigation acheteur : Médina · Couffin · Commandes · Vendre.
- Navigation vendeur : Atelier · Déposer · Collectes · Reversements.

## Ce que tu fais, proposes, ne touches pas
- Tu fais : code, tests, migrations en préproduction, données fictives, brouillons des textes d'interface, documentation.
- Tu proposes, et tu attends mon accord : nouvelle dépendance, changement d'architecture ou du modèle de données, texte montré aux vendeurs ou aux acheteurs, consignes données au modèle d'IA, seuils.
- Tu ne touches jamais : production, secrets, domaine, comptes (Supabase, Cloudflare, SMS, paiement), vraies données, fusion sur la branche principale, interrupteurs en production, argent.

## Ta façon de travailler
- Une séance = une brique du dossier (BM-01 à BM-15, puis BM-16 et suivantes pour la V2 « L'export »). Ne fais que ce que la brique demande.
- Travaille sur une branche `brique/BM-XX-nom`. Ne fusionne jamais toi-même.
- Écris les tests de l'étape et vérifie que ceux des étapes précédentes passent toujours.
- Données fictives seulement.
- Tu ne travailles que dans ce dépôt : aucun code, fichier, compte ni donnée partagé avec un autre projet.
- Une question de fond (règle, table, parcours) : arrête-toi et pose-la. Tu ne tranches pas.
- « Terminé » veut dire : tests verts, relecture faite par un autre agent, interrupteur éteint en production, JOURNAL.md à jour.
- À la fin, donne-moi : ce que tu as fait, les tests, les variables d'environnement à régler, et ce qu'il me reste à vérifier.


## Conventions techniques du dépôt (fixées par BM-01)

Ces conventions complètent « La technique ». Une brique qui veut en changer une le propose (elle ne tranche pas).

- **Où vit la logique.** Toute lecture et toute écriture passent par une fonction SQL du schéma `public` (appelée en RPC). Règles métier et règles d'accès (RLS) vivent en SQL, une seule fois, dans `supabase/migrations/`.
- **Fonctions SQL.** Nom en snake_case français ; paramètres préfixés `p_` ; retour `jsonb` (ou `void`) ; arguments complexes en `jsonb`. Erreur métier : `raise exception '<code_erreur>'` (minuscules et `_`), traduite côté interface par la clé `erreurs.<code_erreur>` dans les 5 langues. Refus de droits : `raise exception 'acces_refuse' using errcode = '42501'`.
- **Sécurité SQL.** RLS activée sur chaque table, fermée par défaut ; une politique par besoin, nommée `<table>_<qui>_<quoi>`. Les fonctions sont `security invoker` (RLS s'applique) ; `security definer` seulement si indispensable, avec `set search_path = public` et un contrôle explicite du rôle au début. Rôles : `public.a_le_role('<role>')`, `public.est_equipe()`.
- **Migrations.** Un fichier par brique au moins : `supabase/migrations/2026121800XX00_bmXX_<nom>.sql` (XX = numéro de brique). R12 : on ajoute, on ne supprime ni ne renomme jamais (`create or replace function` est permis pour faire évoluer une fonction en gardant sa signature). Ajouter une valeur permise, par exemple un nouveau statut de commande pour l'export, se fait en remplaçant une contrainte `check` par une plus large dans la même migration. C'est un ajout de valeurs, donc permis. Retirer une valeur permise ne l'est pas.
- **Argent.** Toujours en centimes entiers (`bigint`, suffixe `_centimes`). Un montant dans une autre devise (V2) s'écrit en unités mineures de cette devise (`bigint`, suffixe `_mineur`, avec son code ISO à côté) ; un taux de change en millionièmes (`taux_millioniemes` : 1 EUR = 10,80 DH s'écrit 10 800 000) ; un pourcentage en points de base (`_pb` : 1000 = 10 %). Jamais de flottant. On ne modifie jamais un montant enregistré : on ajoute une ligne qui le corrige. Côté interface : `src/lib/argent.ts`.
- **Données fictives.** `supabase/seed.sql`, une section par brique, idempotente. Jamais exécuté en production.
- **Client.** `useBackend().rpc('fonction', { p_x })`, ou `useRpc` / `useAction` (`src/lib/useRpc.ts`). Jamais d'accès direct aux tables depuis l'interface. `useRpc` garde la dernière réponse sur le téléphone (affichage instantané, lecture hors connexion, vidé à la déconnexion) : passer `{ cache: false }` pour la console et toute donnée à ne pas laisser sur un téléphone partagé. `depuisCache` indique des données affichées hors connexion.
- **Mode démo.** `__MODE_DEMO__` est une constante de build (vite.config.ts) : tout code propre à la démo (comptes fictifs, réinitialisation) est gardé par `if (__MODE_DEMO__)` pour disparaître du build de production. N'importer `src/data/demo/*` qu'en `import type` ou derrière ce garde.
- **Doublure (R11).** `src/data/demo/` : une vraie base Postgres (PGlite) dans le navigateur ou les tests, avec les mêmes migrations et les mêmes règles d'accès. `supabase/tests/shim-supabase.sql` imite `auth.uid()` et les rôles `anon` / `authenticated` ; il n'est jamais appliqué sur un vrai projet. Chaque service extérieur a son adaptateur dans `src/services/<service>/` avec une doublure.
- **Interrupteurs (R10), à l'écran ET côté serveur.** Chaque écran visible d'une brique est enveloppé dans `<Interrupteur nom="...">` ; l'interrupteur est créé éteint par la migration de la brique, et allumé par `seed.sql` en préproduction. Chaque fonction SQL d'écriture qui ouvre la fonctionnalité (créer une demande, une pièce, une commande, un avis, un paiement…) commence par `perform public.exiger_interrupteur('<nom>');` (erreur `fonction_eteinte`), avec un test qui le prouve. Les fonctions de suivi d'un objet existant et celles de la console n'en dépendent pas, sauf mention contraire de la fiche. `public.interrupteur_allume('<nom>')` pour une lecture conditionnelle.
- **Textes.** Aucun texte en dur dans l'interface : `src/i18n/locales/{fr,ar,en,es,zgh}.json`, mêmes clés partout (un test le vérifie). Français d'abord ; es et zgh marqués « à relire ».
- **Pour qui on construit (M7, M8).** Des artisans souvent peu à l'aise avec l'écrit, sur de petits téléphones Android, d'une main, avec un réseau lent ; des touristes et la diaspora en anglais, espagnol, français ; une équipe sur ordinateur. Donc : cibles tactiles d'au moins 44 px, une icône toujours accompagnée d'un mot, contraste AA, une action principale par écran, des messages courts et concrets, jamais de jargon ; chaque écran marche en arabe de droite à gauche (utiliser `ms-`/`me-`/`ps-`/`pe-`/`start`/`end`, jamais `ml-`/`mr-`/`left`/`right` pour la mise en page) ; images légères et chargées à la demande ; pas d'écran vide sans explication ni d'erreur sans action proposée.
- **Charte.** Couleurs et polices seulement depuis `src/index.css` (`bois`, `chaux`, `zellige`, `fes`, `safran`, `brique`; `font-titre`, `font-texte`, `font-calli`). Utilitaires : `arche`, `frise`, `btn-principal`, `btn-secondaire`, `btn-danger`, `carte`, `champ`, `etiquette`, `prix`.
- **Routes.** `src/routes.tsx`, une section par brique.
- **Tests.** `npm test` (Vitest). Règles d'accès et règles métier : `tests/db/bmXX-*.test.ts` avec `tests/aide/base.ts` (`nouvelleBase`, `creerUtilisateur`, `rpc`, `sql`, `admin`). Écrans : `tests/ui/bmXX-*.test.tsx` avec `tests/aide/rendu.tsx`. Chaque critère d'acceptation de l'étape a au moins un test qui porte son texte.
- **Outils de vérification.** Playwright est installé (`require('playwright')`, `chromium.launch()` sans option) : rejouer les parcours sur `npx vite preview` (mode démo), en émulant un petit Android (`devices['Galaxy S9+']` ou viewport 360×740), réseau lent (CDP `Network.emulateNetworkConditions`) et processeur lent (CDP `Emulation.setCPUThrottlingRate`, 4). Audit d'accessibilité : axe-core et Lighthouse sont installés hors du dépôt dans `/tmp/claude-0/s/032173440517/scratchpad/outils` (voir son README). Aucun outil de test ne s'ajoute aux dépendances du dépôt sans le noter dans `docs/decisions.md`.
- **Conventions de la V2 (BM-30 et suivantes).**
  - Les fonctions `console_*` marchent interrupteur éteint : elles exigent `exiger_equipe` ou `exiger_administrateur`, jamais un interrupteur. L'équipe prépare avant d'ouvrir.
  - Les interrupteurs dont le nom commence par `export_` ou `transporteur_`, et ceux de `interrupteurs_reserves`, sont réservés à l'administrateur. Hors migration, ils naissent par `creer_interrupteur_export`.
  - Une action sensible du journal est écrite par `journal_ecrire` depuis une fonction `security definer`, au participe passé, et inscrite dans `actions_journal_reservees` : `journaliser` ne peut pas l'imiter.
  - Un réglage qui ne doit pas être public est marqué `prive`.
  - On lit l'heure par `public.maintenant()`, jamais `now()` directement ; les tests avancent l'horloge (`avancerHorloge`). Les tâches planifiées s'inscrivent dans `taches_planifiees`.
  - Pour prévenir quelqu'un, une brique appelle `notifier` (BM-29) ; elle ne modifie pas les fonctions d'une autre brique sans l'accord de son gardien, écrit dans sa fiche.
  - Le courriel passe par l'adaptateur de BM-16, le SMS par celui de BM-29.
  - R1 à l'export : aucun prix ni délai ne part sans l'accord daté de l'atelier (devis, stage, prix pro, prix au m²).
  - Les migrations de la V2 sont nommées dans l'ordre de construction, pas dans l'ordre des numéros (`20270101SS0000_bmXX_<nom>.sql`, SS donné dans `briques/carte.yml`) : BM-30 doit passer avant BM-24, BM-29 ou BM-22. Proposition à confirmer par le porteur.
- **Avant de dire « terminé ».** `npm run typecheck && npm test && npm run build` passent ; `briques/BM-XX.md` et `JOURNAL.md` sont à jour.
