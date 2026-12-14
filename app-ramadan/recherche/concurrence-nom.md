# Analyse concurrentielle et disponibilité du nom — projet « Junna »

> **Archive.** Rapport daté, conservé tel quel. Le nom public est « Deen4parents », tranché le 14 décembre 2026 : voir `decisions.md`, D-4.

*Rapport de recherche, 4 décembre 2026. Domaine : concurrence (partie A) et noms (partie B).*

> **Méthode et limites.** J'ai fait 20 recherches web abouties, puis le quota de recherche partagé de la session a été épuisé : 3 recherches sur les noms (Junna, Waqfa, Fitra) ont été refusées. J'ai ensuite lu directement des pages connues : fiches App Store via WebFetch ou curl, sites d'éditeurs, PNAS/PMC, Wikipédia, documentation Apple. J'ai aussi vérifié les noms de domaine dans les registres officiels (RDAP, via rdap.org). Je n'ai **pas** interrogé le moteur de recherche de l'App Store ni celui de Google Play. Pour les noms candidats, les **homonymes sur les stores** ne sont donc établis que lorsque je les ai croisés par ailleurs. Sinon, c'est indiqué « NON VÉRIFIÉ ».
> **Lecture des fiches App Store.** Les notes et les nombres d'avis sont propres à chaque vitrine (US par défaut, FR quand c'est précisé). Exemple : SalahMode a 171 notes aux US et 11 en France. Les pages affichent les dates de version sans l'année. Quand j'indique une année, je l'ai déduite (copyright © 2026, contexte) et elle est marquée comme telle. Les étiquettes de confidentialité sont déclarées par les développeurs et ne sont pas vérifiées par Apple.
> Ce que je sais **de mémoire**, sans l'avoir relu dans une source pendant cette session, est signalé « (de mémoire) ».

---

## Résumé exécutif

1. **ALERTE NOM :** une app iPhone **« Junna »**, au **même concept** (verrou de prière, minutes gagnées par la prière, le zikr et le Coran) et au **même hadith** (« الصوم جنة », « Junna means shield »), est annoncée « Coming soon on the App Store » par **GMBR Ltd** (Londres) sur getjunna.com. Le domaine a été enregistré le 20/10/2026. Les langues prévues sont l'anglais et le turc, le prix 39,99 £/an. En France, junna.fr est déjà utilisé par un SaaS pour PME (« JUNNA »). **Le nom Junna doit être abandonné ou fortement composé.**
2. Le verrou de prière musulman compte **plus de 20 apps iOS**, presque toutes lancées entre fin 2025 et 2026. Aucune n'a décollé : 1 à 215 notes aux US. Les équivalents chrétiens dépassent 9 800 à 13 000 notes. La catégorie est **encombrée mais pas conquise**.
3. Les fonctions suivantes sont **déjà banalisées** : blocage automatique à l'adhan (Screen Time API), bouton « J'ai prié », séries, mode règles, mode Ramadan, déverrouillage par dhikr ou Coran, scan du tapis ou de la caméra, sorties d'urgence, abonnement avec essai gratuit.
4. Ce qui manque : un **protocole STOP fondé sur des preuves** dans un cadre musulman, une offre **francophone avec traction**, **Android**, une **vie privée vérifiable**, des **cercles agrégés anonymes** et un **artefact partageable à l'Aïd**.
5. La croissance virale des apps chrétiennes de verrou repose sur une **machine de distribution** (multicomptes TikTok, dizaines de vidéos par jour, Spark Ads). Le bouche-à-oreille spontané n'y est pas pour grand-chose. Les chiffres viennent des fondateurs ou d'agences et ne sont pas audités.
6. Les preuves scientifiques des apps restent modestes. **one sec** (PNAS 2023) rapporte −57 % d'ouvertures, mais sans groupe contrôle. Dans l'expérience contrôlée, **le message de délibération seul n'a eu aucun effet**. Les ECR d'apps anti-tabac (e-Tabac Info Service, Smoke Free) sont **nuls en intention de traiter**.
7. Aucun des 10 noms candidats n'est libre en .com. Muraqaba, Sawm et Junna ont déjà une app homonyme ou un projet concurrent. Qif sonne comme « kif » (cannabis au Maroc). Hima peut se lire « fièvre » en arabe non vocalisé.

---

## PARTIE A — Concurrence

### A1. Verrouillage par la prière pour musulmans (groupe 1)

Tableau de synthèse (fiches App Store US sauf mention ; lues le 4/12/2026).

| App (développeur) | 1re version visible | Langues | Prix (US) | Notes US | Vérification / déverrouillage | Confidentialité déclarée |
|---|---|---|---|---|---|---|
| **Prayer Pause** (Prayer Pause LLC) | historique ≥ 1.5.9 (12 juil.) ; avis dès le 7 févr. (année non affichée) | EN, AR, UR | 4,99 $ ; 49,99 $/an ; 79,99 $ à vie | **4,8 (215)** | « Honor » (confirmer) ; « Proof Mode » (scan du lieu de prière à la caméra) ; 5 tâches d'unlock (dhikr, Coran, quiz, réflexion, dua) | Pistage (achats, identifiants, usage) et publicité tierce déclarés, alors que la description promet un blocage « entirely on your device » |
| **SalahMode** (Raukin LLC) | 1.0 le 17 févr. (2026 déduit) | EN, AR, FR, MS | de 2,99 $/sem. à 39,99 $/an ; 19,99 $ à vie | **4,7 (171)** ; FR : 4,6 (11) | IA de détection de posture (qiyam, rukû', sujûd), proximité GPS d'une mosquée, scan du tapis ; mode Ramadan | Pistage (identifiants) ; e-mail et ID liés |
| **DeenLock** (N. Tadili Hassani) | 1.0 le 14/11/2025 | EN | abonnement obligatoire (12,99 $/mois ; 19,99 à 34,99 $/an) | 4,7 (98) | Light (pause courte) / Hard (« prayer is confirmed », méthode non décrite) | Localisation approximative pour l'analytique ; nom et e-mail |
| **5Locks** (Luna Bitar / Sol Studios) | 1.0 le 25 févr. | EN, AR, FR, TR | 19,99 $/an… | 4,6 (56) ; FR : 5,0 (7) | « Mark your salah as complete » (honneur) | Pistage et publicité tierce déclarés alors que la description dit « We don't track you » |
| **FocusDeen** (C. A. Doucouré / NoPlan Technologies) | 1.0.1 le 18 mai | **EN, FR** | 3,99 $/sem. ; 49,99 $/an | 4,6 (28) | « confirm you prayed » ; mode Jumu'a ; verrou nocturne Isha → minuit ; « Deen Score » | Diagnostics déclarés pour la publicité tierce |
| **Salah Lock** (roner reked) | 1.1.4 le 5 mars | EN, AR, FR, ID, TR, UR | gratuit, sans IAP | 4,7 (19) | « confirming your prayer » ; fenêtre de −5 à +15 min | « Data Not Collected » |
| **Nafs: Muslim Focus** (M. Ewis) | 1.0.0 le 20 avr. | EN, AR, FR, TR | de 7,99 $/mois à 89,99 $ à vie | 4,5 (17) | non décrit ; mode menstruel | Non lié : localisation, nom, ID |
| **PrayLock: Salah** (R. Sevim) | 1.0 le 15 avr. | EN, AR, BN, **FR**, ID, MS, TR, UR | 1,99 $/sem. ; 3,99 $/mois ; 29,99 $ à vie | 4,4 (14) | fenêtre automatique ; bouton « I prayed » dans les notes de version | Localisation précise liée |
| **Quran Mode** (M. Hameed) | 1.0 le 20 mai | EN | 6,99 $/mois ; 39,99 à 59,99 $/an | 4,9 (14) | lire, écouter ou scanner le Coran ; **photo du tapis** ; classement entre amis ; contrôle parental | Nom, e-mail, **photos**, ID liés |
| **Muslim Focus: Prayer Lock** (Zenbyte, Turquie) | 1.0 le 21 févr. | EN | 4,99 $/mois ; 24,99 à 34,99 $/an | 4,5 (2) | **flux d'intention avant d'ouvrir une app** (verset et dhikr), grâce de 10 min, « Nafs Score » | « Data Not Collected » |
| **Go Pray** (A. Elgazar / Simkins & Elgazar) | 1.1.0 le 2 nov. (≈ nov. 2026) | EN, AR | 2,99 $/mois ; 19,99 $/an | 5,0 (1) | « I prayed » ; pause de 10 à 90 min ; **pas de séries ni de scores** ; 5 sorties d'urgence par an ; cause caritative au choix | Rien de lié ; RevenueCat reçoit un ID anonyme |
| **Ibadah Focus** (Moussa Zekak) | 1.0.2 le 25 mars | EN + AR | gratuit + Premium | FR : pas assez d'avis | tâches (salat, pages de Coran, dhikr, tasbih) ; « I need more time » ; **qadâ' des séries 2 fois par mois** ; mode famille avec PIN | « no data collection » (description) |
| **Junna (GMBR Ltd)** — *pré-lancement* | site seulement (getjunna.com, domaine du 20/10/2026) | EN, TR | 39,99 £/an ; 6,99 £/mois ; 7 jours gratuits | — | **Minutes gagnées** par la prière (+15), une page de Coran (+6), un tour de zikr (+5). Quand le crédit est épuisé, les apps attendent la prière suivante. « Not praying today ». Un jour de grâce par semaine. Pas de série cassée. | « Nothing » sur leurs serveurs ; iCloud privé ; pas de compte |

Autres apps vues dans les résultats, non détaillées : Taqwa: Prayer Lock, Salah Guard, Salat Lock, Prayer Lock: Muslim, Khushu (Prayer Lock Focus), Tadkir, Deen Guard, DeenUnlock, Muslim Mode, SalahScreen, Deenback.

**Corrections au brief :**
- **« Pray Screen Time »** n'est pas une app musulmane. C'est l'app **chrétienne** *Pray Screen* (Manifest Automation) : 4,9 sur 9 800 notes, 32 langues.
- **SalahSync** apparaissait dans les résultats (vitrine autrichienne, id6758184148), mais la fiche renvoie **404** aux US et en Autriche le 4/12/2026. Retrait possible : NON VÉRIFIÉ.

**Plaintes récurrentes relevées :**
- **Paywall** : DeenLock (« I hate the fact I have to pay », abonnement obligatoire) ; Nafs (« most of the features are behind a paywall »).
- **Blocage qui ne marche pas** : Salah Lock (« It's not blocking my apps »).
- **Usurpation de nom** : Nafs, accusée d'imiter « nafs – Muslim Companion ». Un avis affirme que plus de 30 personnes l'ont signalée ; c'est NON VÉRIFIÉ.
- **Écart entre promesses et étiquettes de confidentialité** : Prayer Pause, 5Locks.

Le nombre d'avis visibles est faible : l'absence de plainte ne prouve rien.

**Constat A1-1 — Catégorie pleine en nombre, vide en traction.**
- *Preuve :* la meilleure app musulmane de verrou a 215 notes aux US (Prayer Pause). En face : Bible Mode 13 000, Pray Screen 9 800.
- *Sources :* fiches App Store citées.
- *Confiance :* moyenne. Le nombre de notes est un indicateur imparfait des téléchargements, et je n'ai pas eu accès à Sensor Tower ni à Appfigures.
- *Implication :* le premier qui prendra la catégorie la prendra par la **distribution** et l'**angle**, pas par la fonction de verrou. Le verrou reste un prérequis.

**Constat A1-2 — La vérification de la prière est soit déclarative, soit intrusive.**
- *Preuve :* déclaratif chez Go Pray, 5Locks, FocusDeen et Prayer Pause (mode Honor). Intrusif chez SalahMode (caméra, posture analysée par IA, GPS de mosquée) et chez Quran Mode et Prayer Pause (scan du tapis).
- *Confiance :* élevée (descriptions des fiches).
- *Implication :* l'option « téléphone posé face contre le tapis 6 minutes » se place entre les deux : vérification passive, sans caméra ni preuve. **Je n'ai vu aucun concurrent le faire** (NON VÉRIFIÉ exhaustivement). C'est un argument « vie privée et adab » à mettre en avant. La faisabilité technique (capteurs en arrière-plan sous iOS) relève du rapport plateforme.

**Constat A1-3 — Les fonctions « sans culpabilité » se banalisent.**
- *Preuve :*
  - Mode règles : Nafs (« Menstrual Mode »), Prayer Pause (« Period Pause »), Junna-GMBR (« Not praying today »).
  - Grâce ou rattrapage de série : Prayer Pause (« grace »), Ibadah Focus (qadâ' deux fois par mois), Junna-GMBR (un jour de grâce par semaine).
  - Go Pray revendique « no streaks, scores, or missed-prayer charts ».
- *Confiance :* élevée.
- *Implication :* « pas de série punitive » n'est plus un différenciateur. Il faut aller plus loin : unité de progrès = fenêtre entre deux prières, carreau de zellige, mosaïque. Le mode règles est **obligatoire dès la V1**.

**Constat A1-4 — Le concept « la prière remet le compteur à zéro » est en partie occupé.**
- *Preuve :* chez Junna-GMBR, quand les minutes sont épuisées, « your apps wait for the next prayer ». Prayer Pause propose des sessions verrouillées « until the next prayer ». FocusDeen a un verrou nocturne de l'Isha à minuit.
- *Confiance :* élevée.
- *Implication :* la fenêtre entre deux prières comme **unité de progrès** (5 nouveaux départs, carreaux, mosaïque) reste originale. La prière comme **borne de verrou** ne l'est plus.

**Constat A1-5 — Le français est présent, mais seulement dans des apps sans traction.**
- *Preuve :* le français figure chez SalahMode, 5Locks, Salah Lock, Nafs, PrayLock et FocusDeen (dont le développeur est francophone). Leurs nombres de notes en France sont minimes : SalahMode 11, 5Locks 7.
- *Confiance :* moyenne.
- *Implication :* aucune app de verrou ne domine le marché francophone (France, Belgique, Maghreb, Afrique de l'Ouest). C'est une fenêtre réelle, à condition d'être **pensée en français** et pas seulement traduite.

**Constat A1-6 — Le marché est presque entièrement iOS.**
- *Preuve :*
  - Les fiches s'appuient explicitement sur l'API Screen Time d'Apple.
  - Junna-GMBR : « Is it on Android? Not yet… built on Apple's Screen Time ».
  - « PrayerLock » sur Google Play affiche « 50+ » téléchargements.
- *Sources :* getjunna.com ; play.google.com/store/apps/details?id=com.prayerlock.
- *Confiance :* moyenne (pas d'inventaire Google Play complet).
- *Implication :* **Android est un espace vide**. Mais Google Play encadre l'usage des services d'accessibilité : divulgation bien visible exigée pour les apps qui ne sont pas des outils d'accessibilité. Covenant Eyes a été retirée de Google Play le 21/09/2022 et réintégrée le 01/03/2023 (voir A4). C'est un risque de rejet à traiter dans le rapport Android.

**Constat A1-7 — L'iOS exige une autorisation Apple préalable.**
- *Preuve :* la documentation Family Controls indique : « Before submitting your app to the App Store, you must [request permission] to use the entitlement. »
- *Source :* https://developer.apple.com/documentation/familycontrols (JSON de la page lu le 4/12/2026).
- *Confiance :* élevée.
- *Implication :* le **délai d'obtention de l'entitlement Family Controls (Distribution)** est sur le chemin critique des 9 semaines. Il faut le demander **dès maintenant**.

### A2. Équivalents chrétiens devenus viraux (groupe 2) — étude de cas

| App | Données | Source |
|---|---|---|
| **Bible Mode** (Friday Labs LLC) | 4,9 (**13 000 notes**) ; sortie le 30/04/2025 selon un résultat de recherche ; EN, FR, DE, KO, PT, ES ; déverrouillage par **scan d'une Bible papier ouverte** ou par une réflexion sur un verset ; « Supporter » de 4,99 à 59,99 $ | apps.apple.com/us/app/id6744124873 |
| **Pray Screen** (Manifest Automation) | 4,9 (**9 800 notes**), 32 langues ; plaintes : **publicités obligatoires pour finir la prière** (« two 30 second ads »), restauration d'achat en panne, apps restées bloquées | apps.apple.com/us/app/id6737241669 |
| **Holy Focus** (E. Karayel) | 1.0 le 24/05/2025 ; 4,8 (157) ; jusqu'à 77,90 $/an | apps.apple.com/us/app/id6744828672 |
| **PrayScreen** (étude de cas d'agence) | « 100,000 installs and $50,000 » de MRR en 3 mois ; plus de 10 M de vues ; formats problème-solution, diaporamas « faits de foi » avec cliffhanger, quiz « Are you smart enough » ; CPI iOS US de 0,40 $ ; **contient aussi de la pub payante** malgré le titre « zero paid ads » | startupspells.com (15/04/2025), chiffres attribués à l'agence Plutus Media |
| **Prayer Lock** (Mal Baron, solo) | app écrite en 3 jours ; **12 comptes TikTok, environ 40 vidéos/jour** ; il a fallu environ 40 publications pour trouver un format qui marche ; vidéos à plus de 10 000 vues relancées en **Spark Ads** à partir de 20 $/jour ; 10 k$ puis 15 k$ puis 21 k$ de revenus mensuels (oct.-déc.) ; environ 58 000 téléchargements ; 49,99 $/an ou 9,99 $/sem. ; offre de reconquête à 20 $ quand on ferme le paywall | provenstartups.com (chiffres « founder-reported… unaudited ») |

**Constat A2-1 — La viralité observée est une distribution industrialisée.**
- *Preuve :* les deux cas documentés reposent sur plusieurs comptes, un fort volume de publications, des tests de formats et l'amplification payante des gagnants.
- *Confiance :* faible à moyenne. Ce sont des chiffres de fondateurs ou d'agences, non audités, et parfois contradictoires.
- *Implication :* pour viser le Ramadan 2027 (environ 9 semaines), la **production de contenus doit commencer avant que l'app soit finie** : plusieurs comptes FR, AR et EN, des formats à tester, un budget Spark Ads. La mosaïque de l'Aïd est un bon artefact partageable, mais elle n'arrive qu'à la fin du mois. Il faut des artefacts partageables **dès le jour 1** (carreau du jour).

**Constat A2-2 — Un objet physique de déverrouillage marque les esprits.**
- *Preuve :* Bible Mode se déverrouille en scannant une Bible papier ; Brick est un palet NFC (voir A3).
- *Confiance :* moyenne.
- *Implication :* le **tapis de prière** joue le même rôle d'objet symbolique (téléphone face contre le tapis). C'est un geste filmable pour TikTok, sans caméra intrusive.

**Constat A2-3 — Les publicités dans un acte de culte sont rejetées.**
- *Preuve :* chez Pray Screen, des avis se plaignent de publicités obligatoires pour finir la prière et déverrouiller.
- *Confiance :* moyenne (avis individuels).
- *Implication :* **zéro publicité**, surtout dans le flux de prière ou du bouton STOP.

Je n'ai pas vérifié pendant cette session les cas Hallow et Pray.com, ni leurs campagnes de Carême et publicités du Super Bowl (de mémoire, NON VÉRIFIÉ). L'enseignement probable est que les temps liturgiques (Carême, et pour nous Ramadan) provoquent des pics : à confirmer.

### A3. Temps d'écran (groupe 3)

| App | Faits vérifiés | Source |
|---|---|---|
| **one sec** (riedel.wtf apps S.L.) | FR : 4,8 (5 833 notes). Étude PNAS 2023 (Grüning, Riedel, Lorenz-Spreen ; DOI 10.1073/pnas.2213114120) : 719 personnes recrutées, 280 sur 6 semaines, **pas de groupe contrôle**. 36 % des tentatives d'ouverture abandonnées ; tentatives −37 % (166 → 105 par utilisateur et par semaine) ; ouvertures réelles −57 %. Expérience contrôlée préenregistrée (N = 500) : **l'option de renoncer** est le composant le plus efficace ; le délai de 10 s aide aussi ; **le message de délibération seul n'a pas d'effet** ; la combinaison complète ne fait pas mieux que l'option seule. Conflit d'intérêts : un auteur a créé l'app. | PMC9974409 ; App Store FR |
| one sec (suite) | CHI 2024 (Haliburton et al., 1 039 utilisateurs) : les frictions réduisent les tentatives ; les utilisateurs font des **pauses** dans l'intervention et **rechutent vite** pendant ces pauses. *Lu seulement dans un résumé de recherche : PDF non lu, détails NON VÉRIFIÉS.* | medien.ifi.lmu.de (haliburton2024chi.pdf) |
| **Opal** (Opal OS) | FR : 4,7 (14 147) ; le site revendique « 200k+ ratings » ; « Hard Mode » sans issue ; « Focus Gems » ; chiffres auto-déclarés non sourcés (« 90% improved mental health ») | opalapp.com ; App Store FR |
| **ScreenZen** | Gratuit, financé par les dons ; pause et invites avant ouverture ; plus de 500 000 utilisateurs mensuels revendiqués ; iOS, Android, macOS, Windows | screenzen.co |
| **Jomo** (Jomo SAS, **Paris**) | FR : 4,7 (environ 1 800) ; 11 langues ; « Verrous » avec exercice pour déverrouiller, « Routines » pour gagner du temps d'écran, Squads, **tags NFC** ; Plus : 6,99 €/mois, 29,99 €/an, 99,99 € à vie ; étiquette : beaucoup de données liées (contact, contenu, usage) | apps.apple.com/fr/app/id1609960918 |
| **Brick** | Palet NFC à **59 $**, sans abonnement ; on le touche pour verrouiller et déverrouiller ; iOS 17+ et Android 12+ | getbrick.com (via résultats de recherche) |
| Clearspace, Freedom, Forest | **Non consultés** dans cette session (quota épuisé). De mémoire : Forest = arbre virtuel qui pousse pendant la concentration ; Freedom = blocage multi-appareils. NON VÉRIFIÉ. | — |

**Constat A3-1 — Le contenu religieux affiché avant l'ouverture est probablement le composant le moins actif.**
- *Preuve :* dans l'expérience contrôlée de one sec, le message seul est sans effet ; l'option de renoncer et la friction agissent.
- *Confiance :* moyenne. Il s'agit d'un seul essai, sur des vidéos virales et non sur les apps réelles des participants.
- *Implication :* le bouton STOP et les écrans de blocage doivent d'abord offrir une **sortie active et facile** (« je ferme », « je change de geste ») et une **friction courte**. Le verset est un complément, pas le mécanisme. Muslim Focus et Pray Screen reposent surtout sur le message.

**Constat A3-2 — Les rechutes pendant les pauses sont attendues.**
- *Preuve :* CHI 2024 (voir tableau).
- *Confiance :* faible à moyenne (résumé seulement).
- *Implication :* concevoir le **retour après une interruption** (après le Ramadan, après les règles, après un voyage) comme un moment clé, sans culpabiliser.

**Constat A3-3 — Un concurrent français local existe : Jomo.**
- *Preuve :* fiche FR ci-dessus.
- *Confiance :* élevée.
- *Implication :* Jomo couvre déjà en français les « verrous avec exercice », les routines et l'usage de tags NFC. Mais il n'a **pas** de dimension prière ni Ramadan. Il sert de référence de qualité d'interface et de prix (29,99 €/an).

### A4. Arrêt de la pornographie (groupe 4)

| App | Faits | Source |
|---|---|---|
| **Quittr** (A. Slater, C. McLaren) | 1,3 à 1,5 M de téléchargements selon la presse ; environ **500 000 $/mois** selon 404 Media. **Fuite de données** (404 Media, 10/03/2026) : âges, fréquence de masturbation et ressenti de « centaines de milliers » d'utilisateurs, **dont beaucoup de mineurs**. Failles signalées par au moins 3 personnes et niées au départ. Le site promet « Panic Button », IA « Melius », séries, « Orbs », forum, bloqueur, et des **affirmations pseudo-scientifiques** (testostérone, « rewire your brain »). La fiche App Store id6532588521 renvoie **404** (US et FR) le 4/12/2026 : retrait ou changement d'ID NON VÉRIFIÉ. | 404media.co ; quittrapp.com ; theweek.com |
| **Brainbuddy** | « Craving control », TCC, filtre, communauté ; cadre « dopamine dependency… new dopamine pathways » sans citation | brainbuddyapp.com |
| **Relay** | Petits groupes, check-in quotidien, journal des envies ; **149 $/an** ; pseudonymes possibles ; « proven » sans données | joinrelay.app |
| **Covenant Eyes** | Captures d'écran envoyées à un « allié » ; critiques de « shameware » ; utilisation coercitive dans des Églises ; usage par des tribunaux dans au moins 5 États (WIRED, via relais) ; retrait de Google Play le 21/09/2022, réintégration le 01/03/2023 (motif : politique anti-malware, débat sur l'API d'accessibilité) | christianpost.com ; churchleaders.com ; covenanteyes.com |
| **Fortify** | Site injoignable (erreur DNS) : NON VÉRIFIÉ | — |
| **Apps musulmanes anti-porno** | Lower Your Gaze (classement entre membres), Jahada (13 notes), Return, Tawba, PurePath, Deenback, **« Nafs: Control Your Gaze »** : catégorie déjà active, faible traction apparente, aucune preuve clinique trouvée | fiches App Store (résultats de recherche) |

**Constat A4-1 — La confidentialité est l'enjeu n°1 du module « Garder mon regard ».**
- *Preuve :* la fuite Quittr (mineurs, données sexuelles) et les controverses Covenant Eyes.
- *Confiance :* élevée (404 Media, presse).
- *Implication :*
  - **Aucune donnée intime côté serveur.** Pas de journal d'envies sexuelles synchronisé.
  - Les cercles ne voient que des agrégats. **Jamais de capture d'écran ni d'« allié » qui surveille.**
  - Viser l'étiquette Apple « Data Not Collected », que Salah Lock, Muslim Focus, Pillars et Mawaqit affichent.
  - Ce choix doit être affiché dans le marketing.

**Constat A4-2 — Le « bouton panique » est banal dans le porno, absent du verrou de prière.**
- *Preuve :* Quittr (« Panic Button ») et Brainbuddy (« craving control ») l'ont. Aucune app musulmane de verrou consultée ne propose de **protocole d'envie**. Elles agissent à l'heure de la prière, pas au moment du « tunnel ».
- *Confiance :* moyenne.
- *Implication :* le **bouton STOP fondé sur un protocole** (respirer, observer l'envie, changer de geste, prévoir) est le **différenciateur central** du côté musulman. Il doit rester modeste dans ses promesses (voir Pièges).

### A5. Tabac et alcool (groupe 5)

| App | Faits | Source |
|---|---|---|
| **Kwit** (Strasbourg) | FR : 4,6 (**30 641 notes**). Plus de 60 succès débloquables. Référencée parmi les outils de l'OMS (presse régionale). Environ 1 M€ de chiffre d'affaires en 2023 (CB Insights, à vérifier). Application alcool **Sobero** lancée en décembre 2022. | App Store FR ; rcf.fr ; lejournaldesentreprises.com |
| **Tabac info service** (Assurance Maladie) | FR : 4,3 (2 894). **ECR pragmatique** (BMJ Open 2020, Affret et al., DOI 10.1136/bmjopen-2020-039515, N = 2 806) : abstinence de 7 jours à 6 mois de **12,6 % contre 13,7 % (n.s.)** en intention de traiter. Chez les utilisateurs très engagés, 17,6 % contre 12,9 % (analyse non randomisée). | santepubliquefrance.fr ; App Store FR |
| **Smoke Free** | ECR exploratoire de 2019 (Crane et al., N = 28 112, non préenregistré, suivi très faible) en faveur de la version complète. **ECR pragmatique ASSET 2024 (JMIR, N = 3 143) : 6,8 % contre 7,0 %, RR 0,97 (IC 95 % 0,75-1,26), nul.** | pmc.ncbi.nlm.nih.gov/articles/PMC6347038 ; jmir.org/2024/1/e50963 |
| QuitSure, Reframe, Sunnyside, Try Dry, I Am Sober | **Non consultés** (quota épuisé). NON VÉRIFIÉ. | — |

**Constat A5-1 — Proposer une app ne suffit pas à faire arrêter de fumer.**
- *Preuve :* deux ECR pragmatiques nuls en intention de traiter (e-TIS, ASSET). Les effets n'apparaissent que chez les engagés, ce qui est un biais de sélection.
- *Confiance :* élevée.
- *Implication :*
  - Ne **rien promettre** sur l'arrêt du tabac.
  - Pour la cigarette, **orienter vers Tabac Info Service (39 89) et vers les substituts nicotiniques**, plutôt que de réinventer un programme.
  - Le Ramadan offre une abstinence diurne naturelle : le levier, c'est l'**après-iftar**.

**Constat A5-2 — Kwit est la référence française de gamification sobre et non jugeante.**
- *Preuve :* fiche et presse ci-dessus.
- *Confiance :* moyenne.
- *Implication :* partenariat ou renvoi plutôt que concurrence frontale.

### A6. Super-apps musulmanes (groupe 6)

| App | Faits | Source |
|---|---|---|
| **Muslim Pro** (Bitsmedia) | FR : 4,6 (**559 118 notes**). **Scandale de 2020** : données de localisation vendues via X-Mode à des sous-traitants de l'armée américaine (Vice, 16/11/2020). Muslim Pro a ensuite rompu avec X-Mode. | App Store FR ; vice.com ; religionnews.com |
| **Mawaqit** (origine française) | FR : 4,8 (**240 088 notes**). « Gratuite et sans publicité ». « Aucune donnée collectée ». Horaires fournis par les mosquées. Plus de 400 000 utilisateurs revendiqués (HelloAsso, chiffre non daté et incohérent). | App Store FR ; helloasso.com |
| **Pillars** (The Pillars Group Ltd, UK) | FR : 4,8 (282). Née en réaction au scandale Muslim Pro. Calcul local, « Data Not Collected », pas de publicité. | App Store ; buzzfeednews.com |
| **Quranly** | Habitude de lecture du Coran, gratuite, sans publicité (résultat de recherche) | — |
| **Apps « Ramadan »** | Ramly (classement entre amis), Thabit, **Sawm: Ramadan Fasting Tracker** (homonyme d'un nom candidat), Iman Track, Ramadan Checklist, Ramadan Planner | fiches App Store (résultats) |
| Athan, Tarteel, Sajda | **Non consultées** (quota épuisé). NON VÉRIFIÉ. | — |

**Constat A6-1 — Les géants ne verrouillent pas, et leur base est en France.**
- *Preuve :* Muslim Pro et Mawaqit dominent en nombre de notes en France. D'après leurs descriptions, aucun ne fait de verrouillage d'apps (NON VÉRIFIÉ pour leurs dernières versions).
- *Confiance :* moyenne.
- *Implication :*
  - Risque stratégique : si Muslim Pro ou Mawaqit ajoute un verrou, la catégorie est écrasée. L'angle « addictions et STOP » est plus défendable que l'angle « verrou ».
  - Ne pas refaire les horaires, la Qibla ou le Coran au-delà du minimum.
  - Envisager les **horaires Mawaqit de la mosquée locale** comme source : intégration à étudier, NON VÉRIFIÉ techniquement.

**Constat A6-2 — La confiance est un actif rare dans la communauté.**
- *Preuve :* l'affaire Muslim Pro et X-Mode, et la naissance de Pillars en réaction.
- *Confiance :* élevée.
- *Implication :* la promesse « vos prières et vos luttes ne quittent pas votre téléphone » doit être **vérifiable** : étiquette Apple, pas de SDK publicitaire ni d'analytique tierce, idéalement un audit.

### A7. Carte des espaces vides

**Déjà banalisé (prérequis, à ne pas vendre comme différenciant)**
- Blocage automatique aux heures de prière via Screen Time ; « J'ai prié » ; pause de X minutes ; sorties d'urgence limitées.
- Déverrouillage par tâche de culte : dhikr, page de Coran, quiz, dua.
- Vérification intrusive : caméra, posture, scan du tapis, GPS de mosquée.
- Séries avec grâce ou qadâ', mode règles, mode voyage, mode Ramadan (Tarawih, suhûr, iftar), mode Jumu'a.
- Horaires, Qibla, lecteur de Coran, tasbih, widgets, Live Activities.
- Abonnement avec 3 à 7 jours d'essai ; hebdomadaire 2 à 5 $, annuel 20 à 60 $, à vie 20 à 90 $.
- Classements entre amis (Quran Mode, Ramly, Lower Your Gaze).

**Peu ou pas couvert (cohérent avec le projet)**
1. **Protocole STOP du « tunnel »** (envie, scroll compulsif) en cadre musulman, avec contenu fondé sur des preuves. Personne ne le fait parmi les apps de verrou consultées.
2. **Multi-addiction pendant le Ramadan** (écran, regard, cigarette) dans une seule app. Chaque concurrent couvre une seule addiction (NON VÉRIFIÉ exhaustivement).
3. **Unité de progrès = fenêtre entre deux prières**, avec visualisation en carreau puis en mosaïque partageable à l'Aïd. Aucun équivalent vu. Junna-GMBR est le plus proche (crédit de minutes remis à la prière), mais sans cette mise en forme.
4. **Cercles anonymes agrégés** (« combien ont tenu, jamais qui »), à l'opposé des classements et des alliés qui surveillent.
5. **Vérification non intrusive et sans preuve exigée** (téléphone face contre le tapis).
6. **Francophone d'abord**, avec une vraie traction ; **Android**.
7. **Confidentialité vérifiable et affirmations scientifiques honnêtes**, dans une catégorie où les étiquettes contredisent souvent les promesses.

---

## PARTIE B — Noms

Méthode : registres RDAP (rdap.org) pour .com, .app et .fr, lus le 4/12/2026, et visite des sites actifs. « Libre » veut dire que le registre répond 404 : le domaine est probablement disponible, à confirmer chez un registraire. Le sens des mots arabes vient de ma connaissance linguistique (de mémoire) sauf mention. Les homonymes sur les stores sont NON VÉRIFIÉS sauf mention, faute de quota de recherche.

| Nom | Domaines (.com / .app / .fr) | Homonymes et marques constatés | Sens gênants | Verdict |
|---|---|---|---|---|
| **Junna** | pris (1999) / **pris le 09/07/2026, parqué chez Hostinger** / **pris le 03/10/2026 : « JUNNA · Planning, journées et factures pour les petites entreprises »** ; getjunna.com pris le 20/10/2026 | **App « Junna » de GMBR Ltd, même concept et même hadith, « Coming soon » sur iPhone (EN, TR)**. SaaS français JUNNA (autre secteur, mais même nom en France). | Pour un arabophone, confusion probable avec *Janna* (paradis), de même racine (de mémoire). Prononciation française [ʒy-na] acceptable. | **Rouge. À abandonner** comme nom principal : conflit direct sur les stores et risque de marque. |
| **Junnah** | pris (2014) / pris (29/09/2025) / **libre** | Contenu non identifié | Mêmes remarques que Junna ; le « h » final est muet en français | Orange : trop proche de Junna-GMBR |
| **Waqfa** | pris (2014) / pris (11/06/2026, Cloudflare, erreur 530) / **libre** | NON VÉRIFIÉ | *Waqfa ihtijâjiyya* = « sit-in de protestation » : connotation politique au Maghreb et en Égypte. Proximité avec *waqf* (fondation pieuse, finance islamique). Sens positif : *yawm al-waqfa* (Arafat) (de mémoire). | Orange |
| **Qif** | pris (1996) / pris (2025) / pris (2023) | QIF est aussi un format de fichier comptable (de mémoire) | **Homophone de « kif » : nom marocain du cannabis, et « kiffer » en argot** (Wikipédia FR, vérifié). Désastreux pour une app anti-addiction. Le *q* est imprononçable pour beaucoup de francophones et d'anglophones. | **Rouge** |
| **Hima** | pris (1994) / pris (2024) / pris (2023) | **HIMA = « Harmony Intelligent Mobility Alliance », marque auto initiée par Huawei** ; peuple Hima ; *ḥimā* = zone protégée islamique (Wikipédia EN, vérifié). HIMA, société allemande de sécurité industrielle (de mémoire, NON VÉRIFIÉ). | **حمى non vocalisé se lit aussi *ḥummā* = « fièvre »** (de mémoire, fiable). En japonais *hima* = temps libre, ennui (de mémoire). | Rouge à orange |
| **Imsak** | pris (2000, registraire turc) / **libre** / **libre** | Terme générique des calendriers de Ramadan (*imsakiye* en turc, de mémoire) | « Constipation » en arabe médical (signalé dans le brief) ; trop générique | Rouge |
| **Bayn** | pris (2002) / pris (01/03/2026 : boutique en ligne arabe « باين ») / pris (14/06/2026) | Service e-commerce « باين » | En anglais, se prononce comme **« bane »** (fléau). En français, proche de **« baïne »**, piège de plage mortel du Sud-Ouest (Wikipédia FR, vérifié). En dialecte, *bāyin* = « évident ». | Rouge |
| **Khams** | pris (2014) / **libre** / **libre** | NON VÉRIFIÉ | Le *kh* est difficile en français et en anglais. Association avec *khamsa* (main de Fatma, amulette jugée problématique par beaucoup de musulmans) (de mémoire). | Orange à rouge |
| **Sawm** | pris (2004) / pris (2019) / **libre** | **App « Sawm: Ramadan Fasting Tracker »** (Super Simple Learning Ltd, 1 note) | Terme religieux générique, peu protégeable ; prononciation incertaine en français (« saoum ») | Rouge |
| **Muraqaba** | pris (2014) / pris (2020) / **libre** | **App « Muraqaba » de méditation musulmane** (muraqaba.app, plus de 80 méditations) | Terme soufi : risque de rejet dans une partie du public ; long | **Rouge** |
| **Fitra** | pris (1997) / pris (30/03/2026 : coaching ouzbek « FITRA ») / pris (2025) | Site FITRA (Ouzbékistan) | En Asie du Sud, *fitra* désigne la zakât al-fitr (de mémoire) ; très générique | Rouge à orange |

**Propositions supplémentaires** (courtes, prononçables en français, en arabe et en anglais). Les homonymes sur les stores sont tous NON VÉRIFIÉS.

| Nom | Sens | Domaines (.com / .app / .fr) | Risques |
|---|---|---|---|
| **Mahla** (مهلاً, *mahlan*) | « doucement, attends », la sémantique exacte du bouton STOP ; *ʿalā mahlik* = « prends ton temps » (de mémoire) | pris (2003) / pris (24/08/2026) / pris (2022) ; mahlan.fr **libre**, mahlan.app pris le 06/11/2026 | Prénom féminin persan (de mémoire). Bonne prononciation dans les trois langues. |
| **Zellij** / **Zelij** | le zellige, cohérent avec le carreau et la mosaïque | zellij.com « Launching soon » / zellij.app **libre** / zellij.fr parqué (22/07/2026) ; zelij.app **libre** | **Zellij est un logiciel connu (multiplexeur de terminal, zellij.dev)** dans la même classe « logiciel ». Mot d'artisanat générique, faible pour une marque. |
| **Wiqaya** (وقاية) | « protection, prévention », même racine que *taqwa* (de mémoire) | pris (2000) / pris (12/11/2025) / pris (31/07/2026) | Plus long ; le *q* se prononce « k » en français, ce qui va |
| **Lahza** (لحظة) | « un instant » : l'instant du STOP | pris / pris (site « Lahza ») / pris (08/02/2026) | Graphies concurrentes (lahza, lahdha, lahtha) |
| **Niyya** (نية) | « intention » | pris / pris (**expire le 08/12/2026**, à surveiller) / pris | Probablement très utilisé (NON VÉRIFIÉ) |

**Constat B-1 — Tous les mots arabes courts sont pris en .com, et la plupart des .app l'ont été en 2025-2026.**
- *Preuve :* RDAP (tableau). Plusieurs .app et .fr ont été déposés entre juin et novembre 2026 (junna, waqfa, bayn, fitra, mahla, mahlan, wiqaya, zellij). C'est cohérent avec la ruée sur cette catégorie, mais la motivation de ces dépôts n'est pas vérifiée.
- *Confiance :* élevée pour les dates d'enregistrement.
- *Implication :*
  - Nom de domaine composé (ex. « get[nom].app », « [nom]app.com »). junnaapp.com et getjunna.app répondent 404.
  - Ce qui compte vraiment : un **nom d'app distinctif sur l'App Store** et une **recherche de marque INPI, EUIPO et WIPO** en classes 9 et 42 (et 41 et 44 selon le contenu). Recherche de marque non effectuée : NON VÉRIFIÉ.

**Constat B-2 — Les noms trop proches d'une app existante attirent des accusations publiques.**
- *Preuve :* Nafs, accusée d'imiter « nafs – Muslim Companion » dans ses avis ; « Nafs: Control Your Gaze » coexiste avec elle.
- *Confiance :* moyenne.
- *Implication :* un nom proche d'un concurrent coûte des notes, ce qui est grave quand toute la catégorie a moins de 250 avis.

---

## Pièges et idées reçues

1. **« Le verrou de prière va nous différencier. »** Faux. Il existe au moins 20 apps, y compris une homonyme (Junna-GMBR).
2. **« Afficher un verset avant d'ouvrir Instagram suffit. »** Dans l'expérience contrôlée de one sec, le message de délibération seul n'a pas eu d'effet. Ce sont l'option de renoncer et la friction qui agissent (PNAS 2023).
3. **« −57 % d'usage grâce à one sec. »** Chiffre sans groupe contrôle, sur 280 personnes restées 6 semaines, avec un auteur qui a créé l'app. À ne jamais citer comme effet causal.
4. **« Les apps d'arrêt du tabac marchent. »** Deux ECR pragmatiques sont nuls en intention de traiter (e-TIS 2020, ASSET 2024). L'effet chez les utilisateurs engagés est un biais de sélection.
5. **Pseudo-science du marché porno** : « rewire your brain », « dopamine pathways », hausse de testostérone (Quittr, Brainbuddy), « proven » sans données (Relay). Ne pas reprendre ces formulations.
6. **Chiffres de croissance virale** (PrayScreen 50 k$ de MRR, Prayer Lock 21 k$/mois, Quittr 500 k$/mois) : déclarés par des fondateurs ou des agences, non audités et contradictoires. « Zero paid ads » est contredit dans le même article.
7. **« Privé » dans la description ≠ privé dans les faits.** Prayer Pause et 5Locks déclarent pistage et publicité tierce tout en promettant le contraire. Il faut vérifier sa propre étiquette.
8. **La surveillance par un tiers (Covenant Eyes) n'est pas une « responsabilisation » neutre** : accusations de « shameware » et d'usage coercitif.
9. **Imposer une preuve de prière** (caméra, posture) coûte en confiance et pose une question religieuse (ostentation, intrusion dans l'intimité du culte). Le choix « sans preuve exigée » est défendable et différenciant.

## Questions ouvertes

1. **Le nom.** Le porteur est-il lié à GMBR Ltd ou à junna.fr ? Rien ne l'indique. Faut-il basculer dès maintenant vers un autre nom (Mahla ? un nom composé ?) avant toute production de contenu ?
2. Quels sont les **vrais volumes de téléchargement** des apps musulmanes de verrou (Sensor Tower, Appfigures) ? Le nombre d'avis ne suffit pas.
3. **Muslim Pro, Mawaqit ou Athan** préparent-ils un verrou d'apps pour le Ramadan 2027 ? Si oui, quel positionnement garder ?
4. **Android** : une V1 Android est-elle réaliste en 9 semaines, vu la politique Google Play sur l'API d'accessibilité et le précédent Covenant Eyes ? Sinon, quelle offre de repli pour une audience francophone et maghrébine où Android pèse lourd (part chiffrée NON VÉRIFIÉE) ?
5. Recherche de **marques INPI, EUIPO et WIPO** et **recherche manuelle dans l'App Store et Google Play** pour les noms finalistes : non faites ici, quota de recherche épuisé.

---

## Liste des sources (URL)

**Fiches App Store (lues le 4/12/2026)**
- PrayLock : https://apps.apple.com/us/app/id6762054218
- SalahMode : https://apps.apple.com/us/app/id6758681934 (FR : https://apps.apple.com/fr/app/id6758681934)
- Go Pray : https://apps.apple.com/us/app/id6827228665
- Prayer Pause : https://apps.apple.com/us/app/id6757287456
- 5Locks : https://apps.apple.com/us/app/id6758130133
- Salah Lock : https://apps.apple.com/us/app/id6758355513
- DeenLock : https://apps.apple.com/us/app/id6753090394
- Nafs: Muslim Focus : https://apps.apple.com/us/app/id6761731737
- Quran Mode : https://apps.apple.com/us/app/id6762499681
- Muslim Focus : https://apps.apple.com/us/app/id6759345458
- FocusDeen : https://apps.apple.com/us/app/id6762575973
- Ibadah Focus : https://apps.apple.com/fr/app/id6759218868
- SalahSync (404 le 4/12/2026) : https://apps.apple.com/at/app/salahsync/id6758184148
- Pray Screen : https://apps.apple.com/us/app/id6737241669
- Bible Mode : https://apps.apple.com/us/app/id6744124873
- Holy Focus : https://apps.apple.com/us/app/id6744828672
- Jomo : https://apps.apple.com/fr/app/id1609960918
- Opal : https://apps.apple.com/fr/app/id1497465230
- one sec : https://apps.apple.com/fr/app/id1532875441
- Kwit : https://apps.apple.com/fr/app/id525441365
- Tabac info service : https://apps.apple.com/fr/app/tabac-info-service-lappli/id1138311639
- Muslim Pro : https://apps.apple.com/fr/app/id388389451
- Mawaqit : https://apps.apple.com/fr/app/id1460522683
- Pillars : https://apps.apple.com/fr/app/id1559086853
- Sawm : https://apps.apple.com/us/app/id6758103759
- Quittr (404) : https://apps.apple.com/us/app/id6532588521

**Autres fiches (via résultats de recherche) :** Lower Your Gaze https://apps.apple.com/app/id6759469580 · Jahada https://apps.apple.com/app/id6744385001 · Nafs: Control Your Gaze https://apps.apple.com/us/app/id6762494633 · Covenant Eyes https://apps.apple.com/us/app/covenant-eyes/id335318146 · PrayerLock (Google Play) https://play.google.com/store/apps/details?id=com.prayerlock

**Sites d'éditeurs**
- https://getjunna.com · https://getjunna.com/privacy/ · https://getjunna.com/terms/
- https://junna.fr · https://muraqaba.app · https://zellij.dev
- https://quittrapp.com · https://opalapp.com · https://www.screenzen.co · https://www.joinrelay.app · https://www.brainbuddyapp.com
- https://getbrick.com/products/the-brick

**Science**
- Grüning, Riedel, Lorenz-Spreen (2023), PNAS 120(8):e2213114120, https://doi.org/10.1073/pnas.2213114120 (texte complet : https://pmc.ncbi.nlm.nih.gov/articles/PMC9974409)
- Haliburton et al. (2024), CHI : https://www.medien.ifi.lmu.de/pubdb/publications/pub/haliburton2024chi/haliburton2024chi.pdf (résumé seulement)
- Affret et al. (2020), BMJ Open, DOI 10.1136/bmjopen-2020-039515 : https://www.santepubliquefrance.fr/docs/article/effectiveness-e-tabac-info-service-application-smoking-cessation-a-pragmatic-randomised-controlled
- Crane et al. (2019), Smoke Free, essai exploratoire : https://pmc.ncbi.nlm.nih.gov/articles/PMC6347038
- ASSET (2024), JMIR : https://www.jmir.org/2024/1/e50963/

**Presse et études de cas**
- https://www.404media.co/viral-quittr-porn-addiction-app-exposed-the-masturbation-habits-of-hundreds-of-thousands-of-users/
- https://theweek.com/health/the-app-tackling-porn-addiction
- https://startupspells.com/p/prayscreen-christian-app-50k-mrr-tiktok-growth
- https://provenstartups.com/projects/prayer-lock-faith-phone-blocker-app
- https://www.vice.com/en/article/muslim-pro-location-data-military-xmode
- https://religionnews.com/?p=3863456
- https://www.buzzfeednews.com/article/ikrd/pillars-app
- https://www.christianpost.com/news/covenant-eyes-privacy-concerns-warns-against-spying.html
- https://churchleaders.com/news/435095-covenant-eyes-responds-to-accusations-shameware.html
- https://www.covenanteyes.com/blog/hey-google-its-time-to-reinstate-covenant-eyes-in-the-play-store/
- https://support.google.com/googleplay/android-developer/answer/10964491 (politique sur les services d'accessibilité)
- https://www.helloasso.com/associations/mawaqit
- https://www.rcf.fr/articles/actualite/mois-sans-tabac-lapplication-strasbourgeoise-kwit-reconnue-par-loms-qui-vous

**Documentation et références**
- Apple Family Controls : https://developer.apple.com/documentation/familycontrols
- Wikipédia : https://fr.wikipedia.org/wiki/Kif · https://en.wikipedia.org/wiki/Hima · https://fr.wikipedia.org/wiki/Baïne
- Registres RDAP : https://rdap.org/domain/<nom> (lu le 4/12/2026)
