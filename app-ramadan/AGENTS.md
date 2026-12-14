# AGENTS.md

Consignes permanentes pour tout agent qui écrit le code de Deen4parents. Lis ce fichier en entier avant chaque session. Si ton outil a son propre fichier de consignes, il contient une seule ligne qui renvoie ici.

## 1. Ce qui fait foi

Dans cet ordre, en cas de contradiction :

1. `cahier-des-charges.md` : ce que fait le produit. Chaque exigence a un identifiant (EX-…) et un test.
2. `registre-des-modeles.md` et sa copie `config/registre.json` : tous les seuils et toutes les règles de décision.
3. `design/` : les planches validées, en 390 × 844 points.
4. `charte.md` : couleurs, typographie, composants, vocabulaire.
5. `architecture.md` : comment c'est construit.

**Si une question n'a pas de réponse dans ces fichiers, arrête-toi et pose-la.** N'invente ni un comportement, ni un texte, ni un seuil.

## 2. Ce que tu fais, ce que tu proposes, ce que tu ne touches pas

| Tu fais | Tu proposes, le décideur décide | Tu ne touches pas |
|---|---|---|
| Écrire, compiler, tester et versionner le code ; écrire la documentation technique ; prendre des captures ; rédiger des brouillons marqués comme tels. | L'architecture ; le choix d'une bibliothèque ; tout texte destiné aux utilisateurs qui n'est pas déjà dans le cahier ou les planches ; une couleur ou un composant hors charte ; un prix ; un seuil ; ton plan d'exécution, avant de l'exécuter. | Le registre et `config/registre.json` ; le corpus religieux (`contenus/corpus.json`), sauf pour corriger une faute de format signalée ; les textes juridiques ; les comptes Apple, Google et Supabase ; les soumissions aux stores ; les clés de signature et tout secret ; les données du serveur de production, ses sauvegardes et ses journaux ; les prix. |

Le produit agit sur des personnes : il bloque des apps et oriente vers un médecin. Tu ne travailles donc jamais sur des données de production, et tu ne publies jamais rien.

## 3. Stack et commandes

- **iOS** : projet Xcode dans `ios/`. App en SwiftUI, extensions en Swift (Monitor, ShieldConfiguration, ShieldAction, Report, widgets), cœur Swift dans le paquet `Core`. Version minimale : iOS 18.
- **Android** : projet Gradle dans `android/`. App en Kotlin avec Jetpack Compose, service de premier plan, cœur Kotlin dans le module `core`. API minimale 29 (Android 10), API cible 36 (`targetSdkVersion`), [exigée par Google Play](https://support.google.com/googleplay/android-developer/answer/11926878) depuis le 31 août 2026.
- **Cœurs** : un par plateforme, sans dépendance à l'interface. Les deux passent les mêmes cas de test, dans `core-tests/` (JSON). Une règle ajoutée à un cœur l'est aussi à l'autre, dans le même changement, avec son cas commun.
- **Serveur** : `serveur/` (migrations SQL, fonctions HTTP, tests pgTAP des règles d'accès), Supabase région Paris. Jusqu'au 14 décembre 2026, il ne portait que la cordée. Depuis D-20 (comptes obligatoires), il porte aussi les comptes, le coffre chiffré de chaque compte et les droits du Pass (cahier, section 16.4 ; `architecture.md`, section 15).

| Action | Commande |
|---|---|
| Tests du cœur Swift | `swift test --package-path ios/Core` |
| Tests du cœur Kotlin | `./gradlew :core:test` (dans `android/`) |
| Construire l'app iOS | `xcodebuild -project ios/<Projet>.xcodeproj -scheme <App> build` |
| Lancer sur Android branché | `./gradlew :app:installDebug` (dans `android/`) |
| Contrôles de la CI en local | `./ci/run.sh` |

Les commandes sont à créer à l'initialisation du dépôt avec ces noms ; `<Projet>` et `<App>` sont fixés à ce moment-là. Le build iOS demande un Mac avec Xcode. Le simulateur iOS ne fait pas tourner les API Temps d'écran : le verrou se teste sur appareil réel, sans Xcode branché pour les tests d'endurance.

## 4. Règles qui ne se discutent pas

### 4.1 Blocage

- **En cas de doute, le blocage s'ouvre.** Tout bouclier a une heure de fin inscrite dans la table partagée ; tout réveil d'extension, tout passage du service Android et toute ouverture de l'app lèvent les boucliers expirés (`architecture.md`, section 4.3).
- Le bouton « Mes apps restent bloquées » fonctionne hors ligne, sans compte ni session, et lève tout en moins de 2 secondes.
- **Le compte n'est jamais sur le chemin du blocage.** Les extensions et le service n'appellent jamais le serveur. Une session expirée, un compte supprimé ou un serveur en panne ne posent ni ne gardent aucun bouclier (EX-CPT-03, EX-CPT-04).
- Jamais de `denyAppRemoval`, de service d'accessibilité Android ni de VPN en V1.
- L'interface (Compose) n'est jamais sur le chemin du blocage Android : seul le service le porte.
- Les extensions et le service ne calculent pas d'horaires : ils lisent la table partagée.

### 4.2 Données

- Une donnée de l'inventaire du cahier (section 16.2) ne quitte l'appareil que comme le dit sa colonne « Quitte l'appareil », et seulement vers le serveur du compte ou celui de la cordée. Ce qui part dans le coffre est chiffré sur le téléphone, avec une clé que l'éditeur n'a pas, par les bibliothèques du système ; aucune primitive écrite à la main. Le serveur ne lit en clair que ce que la section 16.2 marque « oui, lisible » : l'adresse, le consentement, le Pass, des dates et les sessions. Une donnée marquée « non » ne part jamais, même chiffrée (cahier, section 16.4). Jusqu'au 14 décembre 2026, cette règle disait : « Aucune donnée de l'inventaire ne quitte l'appareil, sauf les messages chiffrés de la cordée ». D-20 rend le compte obligatoire et envoie les données au serveur ; le chiffrement de bout en bout est la réponse du porteur (« c'est chiffré »).
- **Aucun kit tiers** d'analyse, de publicité, d'attribution, de rapport de plantage, de mise à jour à distance ou de gestion des achats. Une nouvelle dépendance qui ouvre une connexion réseau exige l'accord écrit du décideur.
- Aucune donnée personnelle dans les journaux, même en développement : ni habitude, ni horaire de prière déclaré, ni pseudonyme, ni contenu de l'espace discret, ni adresse e-mail, ni code de connexion, ni jeton de session, ni clé.
- La table partagée (App Group, SharedPreferences) ne contient aucune donnée sensible, ni jeton de session, ni identifiant de compte, ni adresse e-mail.
- **Cloisonnement avec Deen4kids.** Deux comptes séparés (D-20, question 1, tranchée le 14 décembre 2026) : tu ne crées aucun lien avec Deen4kids : ni identifiant, ni session, ni table, ni clé, ni domaine, ni groupe d'apps ou de trousseau, ni service tiers commun. Le compte ne cherche pas si Deen4kids est installée ; seule l'exemption du verrou la reconnaît, sur le téléphone (cahier, section 5.7).
- **Cadre de l'Aïd [D-21].** Le bouton de l'écran 10 ouvre une adresse fixe du site dans le navigateur du système. Tu n'écris ni code d'impression ni code de PDF pour le cadre, et tu n'ajoutes aucun paramètre à l'adresse (cahier, section 11.1).
- Aucune clé secrète dans le code ni dans le dépôt. Les secrets vivent dans le coffre du service de build.

### 4.3 Contenus religieux

- **Tu n'écris jamais de citation religieuse** : ni verset, ni hadith, ni parole attribuée, ni invocation, même « pour tester ». Un texte religieux vient seulement de `contenus/corpus.json`, par son identifiant.
- S'il manque une citation, laisse l'emplacement `[[CITATION À FOURNIR : thème]]` et signale-le.
- Respecte la liste des textes interdits (cahier, section 14). La CI la vérifie.
- Aucun déverrouillage conditionné à une lecture, une récitation ou une invocation. Aucun compteur, badge ou classement d'actes d'adoration. Aucun historique de prière au-delà du jour en cours.

### 4.4 Langage

- **Aucun texte en dur** : toutes les chaînes vont dans `contenus/fr.json`. Tu reprends mot pour mot les textes du cahier et des planches ; pour un texte manquant, tu écris un brouillon marqué `[BROUILLON]` et tu le signales.
- **Grille de vocabulaire** (cahier, sections 15 et 20) : jamais traiter, soigner, guérir, sevrage, thérapie, thérapeutique, cliniquement, diagnostic, dépendance, rechute, addict, accro, ni série, streak, jours d'affilée, ni impossible, inviolable, incontournable à propos du verrou. La CI échoue sur ces mots.
- **Mots de Deen4kids, jamais dans Deen4parents** : cercle → cordée ; mosaïque → mon mois, les trente carreaux ; pièce (d'un carreau) → la fenêtre ; zellige → carreau ; gardien, témoin → proche de confiance ; espace parent → espace discret.
- Tutoiement neutre, sans genre. Pas de point d'exclamation de victoire. Pas de rouge.

### 4.5 Interface

- Couleurs, typographies, rayons et espacements viennent de `charte.md`. Aucun nouveau composant sans accord.
- Le carreau se dessine à partir de `design/motifs.json`, qui ne contient que le motif Grenade : cinq polygones dans le carré unité, toujours dans l'ordre Fajr, Dhuhr, Asr, Maghrib, nuit. Le joint s'obtient en décalant chaque part vers l'intérieur, comme `inset` dans `design/source/motifs/geom.js`. Ne le redessine pas à la main, n'ajoute aucun motif et n'en propose aucun choix à l'utilisateur sans accord (cahier, section 4.10).
- Accessibilité : contrastes AA, tailles de texte dynamiques jusqu'à AX3, libellés VoiceOver et TalkBack (« Fenêtre Asr à Maghrib, tenue »), zones tactiles de 44 points, et une alternative en texte à toute animation continue.
- L'arabe s'affiche avec une police qui le prend en charge, en `dir="rtl"`, isolé du texte français.
- Heures au format français : « 18 h 17 ».

### 4.6 Achats

- Rien de ce que le cahier déclare gratuit (section 19) ne passe derrière un achat.
- Aucun écran d'achat pendant un Stop, après un écart, dans l'espace discret, ni du soir de J20 au matin de l'Aïd, sauf l'offre de la veille de l'Aïd.

## 5. Méthode de travail

1. **Plan d'abord.** Avant chaque lot, écris un plan court : fichiers touchés, exigences couvertes (identifiants EX-…), tests ajoutés. Attends l'accord du décideur.
2. **Placeholders d'abord, branchement ensuite** : écrans avec données de démonstration, puis la logique réelle.
3. **Un lot, un commit**, avec un message qui cite les identifiants d'exigences. Pousse sur la branche de travail ; jamais sur la branche principale sans accord.
4. **Tests** : chaque exigence des cœurs a son cas dans `core-tests/`, exécuté par les deux cœurs. Les dates de test sont celles du cahier (Paris, 12°, 19/02/2027).
5. **Revue humaine obligatoire** pour tout changement qui touche au stockage, au chiffrement, au moteur de planification, aux boucliers, au serveur (comptes, coffre chiffré, cordée), à la connexion et aux sessions, aux règles d'accès, à la suppression du compte, à la vérification des achats et aux modèles de courriels.
6. **Ordre de construction** : celui de `risques.md`, R7. On ne commence un rang qu'une fois le précédent testé.

## 6. Ce qu'on attend d'une session

À la fin de chaque session, écris dans `journal-agent.md` : ce qui est fait, les exigences couvertes, ce qui reste, les questions posées au décideur, les écarts avec les planches. Ce fichier remplace la mémoire de la conversation.
