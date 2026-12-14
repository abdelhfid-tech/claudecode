# Les comptes de Deen4parents : authentification, données, chiffrement (D-20)

- **Date** : 14 décembre 2026.
- **Statut** : proposition. Rien n'est tranché. Le décideur décide ([D-20](../decisions.md#d-20-comptes-de-deen4parents)).
- **Demande du décideur** : des comptes pour tout le monde, et les données sur un serveur (« Tout, compte obligatoire », 14 décembre). Deux contraintes posées le même jour :
  1. **Ne jamais nommer explicitement la pornographie ni l'alcool dans l'interface.**
  2. **Toute donnée sensible stockée hors du téléphone est chiffrée de bout en bout.**
- **Nom** : ce document dit « Deen4parents » ([D-4, ajustement 7](../decisions.md#d-4-nom-de-lapp)). Les autres fichiers disent encore « Deen4grands » : le renommage vient après D-20.
- **Repris de** : `recherche/forfaits-parents-enfants-all.md` (section « Comment les deux apps reconnaissent le forfait »), `architecture.md` 6 et 9, `cahier-des-charges.md` 16. Ce document les précise ; il ne les modifie pas tant que D-20 n'est pas tranchée.
- **Relecture obligatoire** : un spécialiste de sécurité relit la section 4 avant la première ligne de code (`AGENTS.md` 5.5, risque R9).

## En bref

1. **Le compte naît en silence** au premier lancement : un identifiant aléatoire et une clé propre au téléphone. Aucun écran de connexion, aucun courriel, aucun mot de passe.
2. **Le serveur ne lit en clair que ce que les achats exigent** : l'identifiant, les droits (Pass) et des dates. Tout le reste part dans un **coffre chiffré de bout en bout**, en paquets opaques et de taille arrondie : le serveur ne sait même pas lequel vient de l'espace discret.
3. **Une clé maîtresse naît sur le téléphone et n'en sort jamais en clair.** On la retrouve sur un nouveau téléphone par le trousseau d'Apple, le Block Store de Google, ou une **clé de secours** à noter (seul passage entre iPhone et Android).
4. **Les achats ne se perdent jamais**, même si la clé se perd : « Protéger mon compte » relie le compte à Apple ou Google, et le Pass revient. Seul l'historique chiffré peut se perdre, et l'app le dit.
5. **Aucun mot explicite** : ni dans l'interface, ni sur le serveur, ni dans une notification, un identifiant de produit ou un nom de table. Le module Alcool prend un nom neutre (proposition : « Garder l'esprit clair »).
6. **Le nom Deen4parents tient pour le marché anglophone**, avec une précaution déjà prévue : la première ligne des fiches dit que l'app sert à ses propres habitudes (section 7).

## 1. Ce que le compte doit permettre

| Besoin | D'où il vient | Ce qu'il faut côté serveur |
|---|---|---|
| Retrouver ses données en changeant de téléphone | « Tout, compte obligatoire » | un coffre chiffré |
| Retrouver un Pass acheté, et un Pass offert par lien | D-9, forfaits | un registre des droits lisible par le serveur |
| Émettre le bon Famille+ (Pass foyer, 2.0) | forfaits | une clé de signature des bons |
| Garder la cordée sans la relier au compte | `architecture.md` 6.2 | rien de nouveau : la clé de la cordée voyage dans le coffre |
| Tout effacer en un geste | EX-DON-04, règle Apple 5.1.1(v) | une suppression immédiate du compte, du coffre et des droits |
| Marcher en mode avion | EX-DON-05 | le téléphone reste la source de vérité ; le coffre suit |

## 2. Authentification

### 2.1 Création, sans écran

- Au premier lancement, le téléphone tire un **identifiant de compte** aléatoire (128 bits) et une **paire de clés d'appareil** (P-256), créée dans la Secure Enclave sur iPhone et dans le Keystore (StrongBox si présent) sur Android. La clé privée ne quitte jamais la puce.
- Il envoie l'identifiant et la clé publique. Le serveur crée le compte. Aucune donnée personnelle n'est demandée, ce qui tient face à la règle 5.1.1(v) d'Apple : « If your app doesn't include significant account-based features, let people use it without a login » ([Apple](https://developer.apple.com/app-store/review/guidelines/)).
- Hors réseau, le compte est créé localement et envoyé au retour du réseau. Rien n'attend le serveur (EX-DON-05).

### 2.2 Chaque session

- Le serveur envoie un défi aléatoire ; le téléphone le signe avec sa clé d'appareil ; le serveur vérifie avec la clé publique enregistrée et rend un **jeton de session** de 1 heure (signé par le serveur, jamais stocké en clair).
- Pas de mot de passe, donc rien à voler par hameçonnage, et rien à retenir.

### 2.3 « Protéger mon compte » (facultatif, proposé une fois)

| Moyen | Ce qu'il rend sur un nouveau téléphone | Ce que le serveur garde |
|---|---|---|
| Se connecter avec Apple (iPhone) | le compte et les Pass ; le contenu seulement si la clé maîtresse revient aussi (2.4) | une empreinte HMAC de l'identifiant Apple, calculée avec un secret du serveur |
| Se connecter avec Google (Android) | idem | une empreinte HMAC de l'identifiant Google |
| Clé de secours (24 mots) | le compte, les Pass **et** le contenu, sur n'importe quel téléphone, iPhone ou Android | l'empreinte d'un jeton tiré de la clé, et la clé maîtresse enveloppée (illisible sans la clé de secours) |
| Lien par courriel | **non proposé** : il laisserait un courriel « Deen4parents » dans la boîte d'un téléphone parfois partagé | — |

- Sign in with Apple donne le même identifiant à toutes les apps d'une même équipe ([WWDC 2022, session 10122](https://developer.apple.com/videos/play/wwdc2022/10122/)). Le serveur n'en garde donc qu'une empreinte avec son propre secret : on ne peut pas rapprocher la base de Deen4parents de celle d'une autre app par cet identifiant.
- Les jetons d'Apple et de Google sont vérifiés par nos fonctions HTTP (clés publiques des deux fournisseurs). **Pas d'authentification Supabase** : le serveur reste remplaçable en une journée, comme celui de la cordée (`architecture.md` 6.6).

### 2.4 Retrouver la clé maîtresse

Le contenu ne revient que si la clé maîtresse revient. Trois chemins, dans cet ordre :

1. **Trousseau iCloud** (iPhone vers iPhone) : la clé enveloppée y est rangée en élément synchronisé. Apple chiffre le trousseau iCloud de bout en bout ([Apple, sécurité des données iCloud](https://support.apple.com/102651)).
2. **Block Store de Google** (Android vers Android) : 4 Ko par entrée, chiffré de bout en bout si l'appareil a un code de verrouillage et Android 9 ou plus ; restauration depuis le nuage sur Android 12 et plus (Pixel : Android 9) ([Google](https://developer.android.com/identity/block-store)). Ces conditions sont à tester au prototype.
3. **Clé de secours** : le seul chemin entre iPhone et Android, et le seul qui ne dépend ni d'Apple ni de Google.

Si aucun ne marche, le compte et les Pass reviennent, l'historique non. C'est le prix du chiffrement de bout en bout, déjà accepté dans l'étude des forfaits ; l'écran « Protéger mon compte » le dit en une phrase.

## 3. Modèle de données

### 3.1 Sur le serveur (schéma `compte`, projet Supabase de Paris, séparé de la cordée)

| Table | Colonnes | Lu en clair par le serveur |
|---|---|---|
| `comptes` | `id` (aléatoire), `cree_le` (jour), `vu_le` (semaine), `etat` (actif, à effacer) | oui ; dates arrondies pour ne pas dessiner un rythme de vie |
| `appareils` | `id`, `compte_id`, `cle_publique`, `cree_le`, `revoque_le` | oui |
| `liens` | `compte_id`, `fournisseur` (apple, google), `empreinte` | oui, mais seulement une empreinte |
| `secours` | `compte_id`, `jeton_empreinte`, `cle_enveloppee`, `version` | l'enveloppe reste illisible |
| `coffre` | `compte_id`, `objet_id` (aléatoire), `version`, `chiffre`, `modifie_le` (jour) | **non** : ni le type d'objet, ni le contenu |
| `droits` | `compte_id`, `produit`, `fin`, `plateforme`, `transaction_empreinte` | oui : les stores l'exigent |
| `bons` (2.0) | voir l'étude des forfaits | oui, sans le foyer Deen4kids |

- **Aucune colonne ne dit ce qu'est un objet du coffre.** Le type (habitude, plan, mois clos, espace discret, clé de cordée) est **dans** le texte chiffré. Chaque paquet est complété jusqu'à une taille fixe (1, 4, 16 ou 64 Ko) : le serveur ne peut pas deviner qu'un paquet vient de l'espace discret par sa taille.
- **Identifiants de produits neutres** : `pass_60j`, `pass_an`, `pass_offert`. Rien dans un reçu ne parle d'un module.
- **La cordée reste à part** : ses tables ne portent aucun identifiant de compte (`architecture.md` 6.2). Seule sa clé voyage, chiffrée, dans le coffre.
- **Aucune donnée de Temps d'écran** : le contrat d'Apple (DPLA 3.3.3(P)) interdit de la partager (EX-BUD-04). Restent sur le téléphone : jetons d'apps, ligne de base, budget, minutes par app sur Android, autorisation Family Controls, table partagée. Sur un nouveau téléphone, l'app redemande le choix des apps.
- **Jamais conservée** : la case « Orienter vite » du module Regard (RM-ORI-02).

### 3.2 Sur le téléphone

Rien ne change par rapport à `architecture.md` 9 : base SQLite chiffrée, clé dans le trousseau ou le Keystore, espace discret derrière Face ID. Le téléphone reste la **source de vérité** ; le coffre n'en est qu'une copie chiffrée.

### 3.3 Synchronisation

- Un objet = une ligne du coffre, avec un numéro de version. En cas de conflit (deux téléphones actifs), la version la plus haute gagne ; un mois clos ne change plus une fois écrit.
- Envoi à la fermeture de l'app et au retour du réseau, jamais pendant un Stop ni dans une extension.

## 4. Chiffrement

### 4.1 Les clés

| Clé | Naissance | Sert à | Où elle vit |
|---|---|---|---|
| Clé d'appareil (P-256) | Secure Enclave ou Keystore | prouver l'appareil (2.2) | la puce, jamais exportée |
| **Clé maîtresse** (256 bits) | tirée au hasard sur le téléphone | dériver les deux clés ci-dessous | trousseau ou Keystore ; enveloppée dans le trousseau iCloud, le Block Store et l'entrée `secours` |
| Clé du contenu | HKDF(clé maîtresse, `contenu`) | chiffrer habitudes, plans, mois clos, scènes, clé de cordée | dérivée en mémoire |
| Clé discrète | HKDF(clé maîtresse, `discret`) | chiffrer l'espace discret | dérivée seulement après Face ID, Touch ID ou le code |
| Clé de secours (24 mots) | tirée au hasard, montrée une fois | envelopper la clé maîtresse ; dériver le jeton de récupération | sur papier, chez l'utilisateur |

- **Algorithme** : XChaCha20-Poly1305 (libsodium), le même que la cordée. Les données associées lient chaque paquet à son compte, son `objet_id` et sa version : le serveur ne peut ni échanger deux paquets, ni rejouer une vieille version sans que le téléphone le voie.
- La clé de secours est aléatoire (256 bits) : pas besoin de fonction lente comme Argon2. Si le décideur préfère une phrase choisie par l'utilisateur, il faut Argon2id, et la sécurité baisse.

### 4.2 Ce qu'un attaquant obtient

| Qui | Ce qu'il voit | Ce qu'il ne voit pas |
|---|---|---|
| Quelqu'un qui vole la base du serveur | des identifiants aléatoires, des Pass et leurs dates, des empreintes, des paquets illisibles de taille arrondie | toute habitude, l'existence d'un espace discret, l'identifiant Apple ou Google |
| L'éditeur, ou une réquisition | la même chose | idem : il n'a pas la clé |
| L'hébergeur | en plus, l'adresse IP de chaque requête (durée de ses journaux à vérifier, à écrire dans l'AIPD) | idem |
| Apple ou Google | qu'un compte de store a acheté un Pass de Deen4parents | le contenu |
| Un proche avec le téléphone déverrouillé | l'app et ses écrans ordinaires | l'espace discret, derrière Face ID ; aucun mot explicite à l'écran (section 5) |

### 4.3 Limites, dites honnêtement

- Le serveur voit **quand** un compte écrit et **combien** de paquets il garde.
- Un téléphone compromis (logiciel espion) lit tout ce que l'utilisateur lit. Aucun chiffrement n'y peut rien.
- Une clé perdue sans trousseau, sans Block Store et sans clé de secours fait perdre l'historique.

## 5. Discrétion : aucun mot explicite

La contrainte du décideur s'applique partout où quelqu'un d'autre que l'utilisateur pourrait lire : l'interface, les notifications, le widget, le serveur, les reçus.

| Où | Règle proposée |
|---|---|
| Nom du module Alcool | **« Garder l'esprit clair »** (« Keep a clear mind »), en écho à « Garder mon regard » (« Guard my gaze »). Proposition de l'agent, à valider par le décideur et le référent. |
| Module Regard | « Garder mon regard » ne nomme rien : il reste. |
| Écran 16 (repérage de sécurité) | Titre « Pour ta sécurité ». Les quatre questions décrivent des signes (tremblements, sueurs, malaise quand tu arrêtes d'un coup) sans le mot. Formulation à faire valider par l'addictologue : la sécurité passe avant la discrétion. |
| Choix des habitudes (écran 14) | Les deux modules apparaissent sous leur nom neutre, avec « 18 ans et plus » et une phrase d'explication à l'ouverture seulement. |
| Notifications, widget, Centre de contrôle | Textes génériques (« Ta fenêtre commence ») ; aucun aperçu pour l'espace discret (EX-NOT-03). |
| Serveur, reçus, identifiants de produits, journaux | Aucun nom de module ; types d'objets dans le texte chiffré seulement (3.1). |
| Code | Les noms techniques des modules qui pourraient fuir (fichiers exportés, liens, chaînes visibles) sont neutres : `module_a`, `module_b`. Les noms internes du code peuvent rester. |

**Conséquence** : EX-HAB-04 (« ni le mot "alcool" ni le nom du module Regard hors de l'espace discret, de l'écran 14 et de l'écran 16 ») se durcit : **le mot n'apparaît nulle part dans l'interface**. La CI ajoute « alcool », « porno », « pornographie », « alcohol », « porn » à sa liste de mots interdits dans `contenus/*.json`.

**Ce qui reste explicite, et pourquoi** : la fiche des stores et le questionnaire de classification doivent rester exacts (Apple, règle 2.3 ; questionnaire IARC chez Google). Ils peuvent rester sobres (« habitudes », « bien-être »), mais pas mentir. Ce ne sont pas des écrans de l'app.

## 6. Cycle de vie du compte

- **Tout effacer** : depuis Moi, en un geste. Le serveur supprime le compte, ses appareils, ses liens, son entrée de secours, son coffre et ses droits dans la minute ; le téléphone oublie la clé maîtresse, ce qui rend illisible toute copie restée dans une sauvegarde du serveur (durée des sauvegardes Supabase à vérifier, à écrire dans l'AIPD). L'écran prévient qu'un Pass en cours est perdu.
- **Révoquer un téléphone** : depuis Moi, liste des appareils (« iPhone, ajouté en mars »). Le serveur refuse ses défis.
- **Compte inactif** : effacé après 25 mois sans connexion (proposition, à valider avec le juriste), avec un avis dans l'app 30 jours avant, jamais par courriel.

## 7. Le nom « Deen4parents » pour le marché anglophone

Vérifié le 14 décembre 2026, en complément de [D-4, ajustement 7](../decisions.md#d-4-nom-de-lapp).

| Point | Constat | Verdict |
|---|---|---|
| Lecture | « Deen » est connu des musulmans anglophones ; « 4 » se lit « for », comme dans Deen4kids. « parents » s'écrit pareil en français et en anglais. | bon |
| Homonymes | Aucune app, aucun site ni aucun compte « Deen4parents » ou « Deen 4 parents » trouvé par recherche web. | libre à ce jour |
| Voisinage sur l'App Store | Le créneau est encombré de noms en « Deen » : [Deen Guard](https://apps.apple.com/us/app/-/id6758766559), [DeenUnlock](https://apps.apple.com/app/id6761636845), [FocusDeen](https://apps.apple.com/app/id6762575973), [Deenback](https://apps.apple.com/app/id6755876142), [Muslim Mode : Deen & Discipline](https://apps.apple.com/us/app/-/id6742805345). La différence se fait sur « 4parents ». | acceptable ; « Deen » seul n'est pas protégeable |
| Attente d'un contrôle parental | En anglais, « parents » appelle « parental control » ([Kahf Kids: Parental Control](https://apps.apple.com/app/id6605937095) sort sur la même recherche). Deen4parents n'en a pas (D-3). | risque connu, parade déjà prévue : la fiche commence par « for parents and other adults, for your own habits » |
| Public sans enfant | Un jeune de 16 à 25 ans peut ne pas s'y reconnaître. | risque connu, accepté le 14 décembre |
| Discrétion | Sur l'écran d'accueil d'un téléphone partagé, « Deen4parents » ne dit rien d'une habitude. | conforme à la contrainte du décideur |
| Marques | Rien trouvé sous DEEN4PARENTS. Au Royaume-Uni, « Deen Stop » est déposée en classe 9 depuis le 5 août 2026 ([UKIPO](https://www.ipo.gov.uk/t-tmj/tm-journals/2026-033/UK00004426352.html)) ; aux États-Unis, « DEEN » est demandée pour des vêtements seulement ([Justia](https://trademarks.justia.com/994/21/deen-99421489.html)). | pas de conflit vu ; **recherche formelle à faire** (USPTO, UKIPO, EUIPO, OMPIC, classes 9 et 42) |
| Domaines | deen4parents.app, .com et .fr étaient libres le 14 décembre selon D-4. Non revérifié ici (accès réseau bloqué). | **acheter avant toute annonce** ; ajouter .co.uk si le Royaume-Uni est visé |

**Recommandation** : garder Deen4parents. Conditions : la première ligne des fiches anglaises, la demande d'autorisation Family Controls qui dit « for your own habits », la recherche de marque et l'achat des domaines avant l'annonce.

## 8. Coût et calendrier

- Estimation de l'agent, sans prototype : **30 à 45 h** pour les deux plateformes (création silencieuse, défi signé, coffre, synchronisation, clé de secours, trousseau iCloud et Block Store, Apple et Google, Tout effacer, tests communs dans `core-tests/`), plus la relecture de sécurité.
- Le budget est déjà serré (R7). Ordre de coupe proposé, du dernier ajouté au premier retiré : Block Store, puis Sign in with Google et Apple, puis le coffre. **Le compte silencieux et la clé de secours restent** si le coffre sort en mise à jour.
- Le compte dans la première version, ou en mise à jour : à trancher avec D-10 (AIPD), le 4 janvier. Les Pass de 2027 n'en ont pas besoin : la bibliothèque d'achats du store suffit.

## 9. Ce que D-20 change dans les autres fichiers (si elle est tranchée ainsi)

- `cahier-des-charges.md` 16.1 : « Pas de compte obligatoire » et « Données non collectées » tombent. 16.2 : nouvelles lignes (identifiant de compte, empreintes, droits, coffre chiffré). 16.3 : EX-DON-01 et EX-DON-06 réécrites (« aucune donnée de l'inventaire ne quitte l'appareil **en clair** »). 7 : EX-HAB-04 durcie (section 5).
- `architecture.md` : nouvelle section « Comptes et coffre », reprise des sections 2 à 4 ; section 9 inchangée.
- `AGENTS.md` 4.2 : la règle « aucune donnée ne quitte l'appareil » devient « aucune donnée ne quitte l'appareil en clair, hors registre des droits » ; 4.4 : les mots interdits de la section 5.
- `risques.md` R9 : le coffre s'ajoute à la cordée dans la relecture de sécurité.
- Étiquettes de confidentialité : Apple, « Identifiants » et « Achats », liés à l'utilisateur, sans pistage ; que le coffre chiffré échappe à la déclaration (Apple vise les données gardées « in a readable form », [Apple](https://developer.apple.com/app-store/app-privacy-details/)) est **à confirmer avec le juriste**. Google n'oblige pas à déclarer des données chiffrées de bout en bout ([Google](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en)).

## 10. Questions au décideur

| Question | Recommandation |
|---|---|
| Compte créé en silence, ou avec un écran de connexion ? | En silence. |
| Authentification maison ou Supabase ? | Maison (défi signé, jetons d'Apple et de Google vérifiés par nos fonctions). |
| Moyens de « Protéger mon compte » ? | Apple, Google et clé de secours ; jamais de lien par courriel. |
| L'espace discret dans le coffre chiffré, ou seulement sur le téléphone ? | Dans le coffre, avec sa propre clé et des paquets indistinguables ; un réglage « garder l'espace discret sur ce téléphone seulement » pour qui le veut. |
| Nom neutre du module Alcool ? | « Garder l'esprit clair » ; le référent et l'addictologue relisent. |
| Clé de secours : 24 mots tirés au hasard, ou phrase choisie ? | 24 mots tirés au hasard. |
| Effacement d'un compte inactif ? | Après 25 mois, avec un avis dans l'app ; durée à valider avec le juriste. |
| Le compte en V1 ou en mise à jour ? | Avec D-10, le 4 janvier ; le compte silencieux et la clé de secours au minimum en V1 si le temps le permet. |

## Sources

- Apple, [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) (5.1.1(v), 2.3).
- Apple, [WWDC 2022, session 10122](https://developer.apple.com/videos/play/wwdc2022/10122/) (identifiant Sign in with Apple par équipe).
- Apple, [Vue d'ensemble de la sécurité des données iCloud](https://support.apple.com/102651) (trousseau chiffré de bout en bout).
- Apple, [App privacy details](https://developer.apple.com/app-store/app-privacy-details/).
- Google, [Block Store](https://developer.android.com/identity/block-store), lu le 14 décembre 2026.
- Google, [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en).
- UKIPO, [Trade Mark Journal 2026/033, UK00004426352](https://www.ipo.gov.uk/t-tmj/tm-journals/2026-033/UK00004426352.html).
- Justia, [DEEN, 99421489](https://trademarks.justia.com/994/21/deen-99421489.html).
- App Store, fiches citées en section 7, consultées le 14 décembre 2026.
