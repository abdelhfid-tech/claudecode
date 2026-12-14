# Temps d'écran et objectifs de réduction : ce que permettent iOS et Android, et ce que dit la science

Rapport de recherche pour le cahier des charges, rédigé le 4 décembre 2026.

> **Statut.**
> - Demande du 4 décembre 2026 : le temps d'écran entre dans le suivi de Deen4parents, avec des objectifs de réduction, en V1. Le principe est tranché ; les valeurs restaient ouvertes (**D-17**) : voir la mise à jour ci-dessous.
> - **Mise à jour, même jour** : D-17 est tranchée. Suggestion à − 20 %, rangs 11 et 12, et journée du budget **de Maghrib à Maghrib** (repli à minuit), et non de Fajr à Fajr comme le supposent les passages ci-dessous. Les remarques sur un planning qui ne commence pas à une heure ronde valent de la même façon pour Maghrib.
> - La conception est déjà écrite au dossier : cahier 7.8 (et lignes de 6.8, 16.2, 19, 20, 22), architecture 3.2, 3.3 et 4.2, registre RM-BUD-01 à 09 et RM-KS-05, risques R1, R2 et R7.
> - Ce rapport donne les preuves, leurs limites et leurs sources. Il ne modifie aucun autre fichier. La section 8 relève les points où la recherche et le dossier divergent.
> - Une action ne dépend pas de D-17 : créer l'identifiant `.Report` dès l'ouverture du compte Apple (D-2 : compte de la SARL dès son D-U-N-S, ou compte individuel de secours le 11 décembre), au plus tard le 18 décembre, et déposer sa demande Family Controls (Distribution), avec les autres identifiants (R1).
> - Le flou de la nudité n'est pas traité ici (D-18, `recherche/flou-nudite.md`).

**Méthode.** Deux lots de recherche : « temps-ecran-tech » (TE-01 à TE-24) et « objectifs-science » (OBJ, FB, REL, RAM, PLT, NUD). Chaque constat a ensuite été contrôlé par un vérificateur contradictoire : confirmé, corrigé ou invérifiable. Quand il est corrigé, ce rapport donne la version corrigée. Aucun constat n'a été réfuté en entier ; les affirmations retirées à l'intérieur d'un constat sont signalées. Les constats PLT du second lot recoupent souvent ceux du premier : ils sont fusionnés (par exemple « TE-12 et PLT-3 »). Un contre-examen des options a aussi été fait ; ses objections sont reprises en section 8.

**Convention de traçabilité.**
- **[LU]** : source primaire lue pendant la session du 4 décembre 2026, par l'agent de recherche ou par le vérificateur.
- **[RÉSUMÉ]** : seul un résumé ou un extrait a été lu.
- **[SECONDAIRE]** : presse, blog, site tiers ; à revérifier avant toute citation publique.
- **NON VÉRIFIÉ** : point non confirmé.

Les forums d'Apple sont lus comme des témoignages de développeurs. Une réponse d'Apple est signalée quand il y en a une.

Aucune citation religieuse n'est reproduite ici.

---

## 1. Réponse courte

1. **Oui pour un objectif de réduction, s'il prend la forme d'une limite et pas d'un tableau de bord.** Le meilleur essai connu (Allcott et al., 2022) mesure environ 22 minutes par jour de moins sur les apps visées (16 %), avec des limites quotidiennes par app. Environ la moitié de ce temps se reporte sur d'autres apps (OBJ-2).
2. **Le budget du dossier est plus doux que ce qui a été testé.** Chez Allcott, la limite fermait l'app et ne se levait pas tout de suite dans la plupart des bras. Les preuves pour une limite qu'on peut prolonger sont plus faibles : MyTime (23 personnes, sans groupe contrôle) et Zimmermann et Sobolev (baisse « plus petite et plus graduelle ») (OBJ-13, OBJ-14).
3. **Un chiffre seul n'a pas d'effet mesurable.** Des notifications d'usage excessif seules n'ont montré aucun effet, dans un petit essai (FB-1). L'auto-suivi aide surtout avec un objectif et une revue (FB-2). Un cadrage négatif nourrit la rumination (FB-4).
4. **Un délai d'environ 2 minutes avant de prolonger est la seule valeur étayée publiquement**, par un résumé de conférence : la tentation retombe en grande partie en 2 minutes (OBJ-4). Aucune valeur optimale n'est publiée.
5. **Dépasser une limite qu'on s'est fixée provoque des réactions du type « j'ai tout raté » le lendemain**, chez des buveurs sociaux (OBJ-11). Une réserve d'urgence annoncée à l'avance donne la meilleure reprise après un manque (Sharif et Shu, 2019, lu par une synthèse) (OBJ-10).
6. **iOS hors UE : l'app ne lit jamais les minutes.** Elle sait seulement qu'un seuil a été franchi, et ce seuil peut se déclencher trop tôt (TE-15, TE-16). L'extension Report affiche les minutes, à l'heure près, sur un mois environ, sans rien pouvoir renvoyer à l'app (TE-01 à TE-07).
7. **iOS dans l'UE : des données exactes existent depuis iOS 26.4**, mais une seule app par appareil peut les détenir, et seulement sur un appareil et un compte de l'UE. V2 (TE-12).
8. **Android : minutes exactes possibles**, si le service les additionne lui-même, car le système ne garde les événements que quelques jours (TE-20, TE-22).
9. **Règles.** Aucune donnée d'usage partagée, cercle compris (DPLA 3.3.3(P), TE-14). Rejets automatiques 2.5.1 vus même avec des autorisations correctes, sur toute la soumission (TE-11). Gratuité par prudence : la règle 4.10 vise la capacité elle-même (PLT-8).
10. **Cette semaine :** identifiant `.Report` et sa demande, après avoir relevé les suffixes réels générés par `react-native-device-activity` (TE-09, TE-10).

## 2. Ce que chaque plateforme permet

| | Lire les minutes dans l'app | Montrer les minutes | Réagir à une limite | Précision |
|---|---|---|---|---|
| **iOS hors UE** | Non | Oui, par l'extension Report, isolée de l'app | Seuil `DeviceActivityEvent`, que l'app ne peut pas vérifier | L'heure |
| **iOS dans l'UE, 26.4 et plus** | Oui, avec `approvedWithDataAccess`, une app par appareil | Oui | Oui | La minute, en théorie (V2) |
| **Android** | Oui, `UsageStatsManager`, événements gardés quelques jours | Oui, écran de l'app | Compteur du service | La minute |

---

## 3. Constats iOS

Chaque constat donne la version contrôlée. « Contrôle et sources » donne le verdict, ce qu'il a changé, puis les liens.

### 3.1 L'extension Report

### TE-01 et PLT-1. Une vue isolée, dessinée par une extension
- **Constat.** [LU] `DeviceActivityReport` (iOS 16 et plus) affiche dans l'app une vue SwiftUI produite par une extension séparée. Point d'extension : `com.apple.deviceactivityui.report-extension`. L'app définit ses propres contextes. L'extension reçoit les données d'usage ; l'app hôte ne les reçoit jamais. Apple : le bac à sable « prevents your extension from making network requests or moving sensitive content outside the extension's address space ».
- **Contrôle et sources.** Confirmé. L'Info.plist d'`expo-screen-time` 0.4.0 utilise ce point d'extension, sans `NSExtensionPrincipalClass`. En juillet 2026, un dépôt a été bloqué par une faute dans cet identifiant (`com.apple.deviceactivity.report-extension`) : l'orthographe exacte compte. [DeviceActivityReport](https://developer.apple.com/documentation/deviceactivity/deviceactivityreport) ; [expo-screen-time](https://www.npmjs.com/package/expo-screen-time).

### TE-02. Précision à l'heure, pas à la minute
- **Constat.** [LU] Le filtre accepte des segments horaires, quotidiens ou hebdomadaires. En segment horaire, iOS ignore les minutes : il prend le début de l'heure de départ et la fin de l'heure d'arrivée. Chaque segment donne `totalActivityDuration`, `longestActivity`, `firstPickup` et `totalPickupsWithoutApplicationActivity` ; par catégorie puis par app, la durée, les prises en main et les notifications.
- **Contrôle et sources.** Corrigé sur l'exemple. Avec la méthode de référence du cahier (Paris, 12°, 19/02/2027), Maghrib à Isha va de 18 h 17 à 19 h 26, soit 1 h 09. Arrondie à l'heure, la fenêtre est mesurée de 18 h à 20 h : 2 h comptées pour 69 min réelles, donc jusqu'à environ 50 min hors fenêtre. [hourly(during:)](https://developer.apple.com/documentation/deviceactivity/deviceactivityfilter/segmentinterval-swift.enum/hourly(during:)) ; [DeviceActivityFilter](https://developer.apple.com/documentation/deviceactivity/deviceactivityfilter) ; [ActivitySegment](https://developer.apple.com/documentation/deviceactivity/deviceactivitydata/activitysegment).

### TE-03. Le filtre : utilisateurs, appareils, jetons
- **Constat.** [LU] `DeviceActivityFilter` choisit les utilisateurs, les appareils (un ensemble vide veut dire tous ceux qui partagent Temps d'écran) et les jetons d'apps, de catégories et de domaines du sélecteur. Le rapport peut donc se limiter aux apps à risque.
- **Contrôle et sources.** Confirmé, avec deux précisions. En autorisation individuelle, il faut `users: .all` ; l'exemple d'Apple utilise `.children`, fait pour le contrôle parental. Un filtre `.iPhone` garde tous les iPhone du compte qui partagent leurs données, pas seulement l'appareil en main. [DeviceActivityFilter](https://developer.apple.com/documentation/deviceactivity/deviceactivityfilter).

### TE-04 et PLT-5. Lecture de l'App Group oui, écriture et envoi non
- **Constat.** [LU] L'extension lit les UserDefaults de l'App Group (horaires, budget, jetons). Ses écritures sont ignorées sans erreur. Réseau, fichiers, notifications locales, presse-papiers et iCloud lui sont fermés. Rien de ce qu'elle calcule ne revient vers l'app.
- **Contrôle et sources.** Confirmé. Ce n'est pas un défaut mais un choix d'Apple. Fil 818297 (iOS 18.3, mars 2026) : réponse acceptée « this is on purpose to preserve user privacy », approuvée par Quinn (DTS). Fil 817516 : sa réponse parle d'un « read-only sandbox, so that the appex can't export that sensitive data ». Le fil 809823 signale que l'app hôte peut reconstituer des données à partir du rapport, ce qu'Apple Security a classé « expected behavior » : ne rien construire là-dessus (règle 2.5.1). [Forum 710909](https://developer.apple.com/forums/thread/710909) ; [Forum 818297](https://developer.apple.com/forums/thread/818297) ; [Forum 817516](https://developer.apple.com/forums/thread/817516) ; [Forum 809823](https://developer.apple.com/forums/thread/809823).

### TE-05. Mémoire : aucun chiffre officiel
- **Constat.** [LU] Aucune limite mémoire n'est documentée. Un développeur avance environ 100 Mo pour l'extension Report (fil 737355, 2023), sans source. Les 6 Mo du Monitor viennent d'une demande d'évolution du développeur de one sec (fil 823431, avril 2026).
- **Contrôle et sources.** Corrigé. Aucune page ne relie ces chiffres à des journaux de plantage, comme le disait le constat initial. DTS renvoie seulement à Feedback Assistant. Que FB22279215 et FB23081099 soient encore ouverts en octobre 2026 est NON VÉRIFIÉ. Les deux chiffres restent non officiels. [Forum 737355](https://developer.apple.com/forums/thread/737355) ; [Forum 823431](https://developer.apple.com/forums/thread/823431).

### TE-06. Bugs connus du rapport
- **Constat.** [LU] Rapport vierge avec des filtres hebdomadaires ou mensuels en build release (avril 2024, encore signalé en janvier 2026) ; palliatif rapporté par un développeur : recréer la vue avec un nouvel identifiant. Rapport qui disparaît après un passage en arrière-plan. Sur iOS 26.4, en build de développement, extension jamais lancée.
- **Contrôle et sources.** Confirmé. Dans le fil 821625, le Monitor ne se lançait pas non plus (erreur de sandbox 159) : tout l'environnement est touché, pas seulement Report. Aucun fil propre à iOS 27 : comportement sur 27.x NON VÉRIFIÉ. [Forum 750698](https://developer.apple.com/forums/thread/750698) ; [Forum 821625](https://developer.apple.com/forums/thread/821625) ; [Forum 796329](https://developer.apple.com/forums/thread/796329).

### TE-07. Un mois de données, à partir de l'autorisation
- **Constat.** [LU] Un ingénieur d'Apple (octobre 2022) : le rapport donne « up to a month of device activity data from that date onward ». La comparaison à J-7 n'est donc possible qu'après 7 jours d'autorisation. Une comparaison entre la fin du Ramadan et J-3 (environ 33 jours) risque de sortir de la période conservée.
- **Contrôle et sources.** Corrigé. La citation est exacte, mais le fil 730624 ne « confirme » rien : un seul développeur y écrit que les données ne deviennent accessibles qu'après l'installation, sans réponse d'Apple. L'absence d'historique avant l'autorisation et la durée exacte de conservation sont NON VÉRIFIÉES. [Forum 718683](https://developer.apple.com/forums/thread/718683) ; [Forum 730624](https://developer.apple.com/forums/thread/730624).

### 3.2 Seuils et planification

### TE-15 et PLT-2. Comment comptent les seuils
- **Constat.** [LU] Un seuil `DeviceActivityEvent` compte le temps au premier plan pendant l'intervalle, dans le fuseau de la date de début. `startMonitoring(_:during:events:)` prend plusieurs événements et remplace l'activité si elle existe. La limite de 20 porte sur les activités, pas sur les événements. `intervalDidStart` et `intervalDidEnd` ne sont appelés que si l'appareil est utilisé. Un budget quotidien tient en 1 activité et 1 événement, avec l'avertissement natif `warningTime` (exemple d'Apple : seuil de 30 min, avertissement 5 min avant).
- **Contrôle et sources.** TE-15 confirmé ; PLT-2 corrigé sur trois points. `warningTime` appartient au planning et vaut pour tous ses événements : un second avertissement exige un second événement. Avec `includesPastActivity` (iOS 17.4), si la plage ne commence pas à une heure ronde, l'usage compte depuis l'heure ronde précédente : un budget armé à Fajr, 6 h 47, compterait depuis 6 h 00. « 1 activité » ne vaut que pour un planning répétitif ; un planning de Fajr à Fajr doit être réarmé chaque jour et peut demander 2 activités à la relève. Nuance ajoutée : modifier un seuil sur une activité en cours oblige à rappeler `startMonitoring` sous le même nom, ce qui déclenche `intervalDidEnd` et remet le cumul à zéro, sauf avec `includesPastActivity`. Aucun plafond d'événements par activité n'est documenté. Le minimum de 15 minutes par intervalle de surveillance est rappelé par le dossier (architecture 5.3). [DeviceActivityEvent](https://developer.apple.com/documentation/deviceactivity/deviceactivityevent) ; [includesPastActivity](https://developer.apple.com/documentation/deviceactivity/deviceactivityevent/includespastactivity) ; [DeviceActivityCenter](https://developer.apple.com/documentation/deviceactivity/deviceactivitycenter) ; [warningTime](https://developer.apple.com/documentation/deviceactivity/deviceactivityschedule/warningtime) ; [excessiveActivities](https://developer.apple.com/documentation/deviceactivity/deviceactivitycenter/monitoringerror/excessiveactivities).

### TE-16 et PLT-6. Seuils fantômes et usage sur-compté
- **Constat.** [LU] Le bug des seuils fantômes n'est pas corrigé. Le statut « fix attempt » de FB18061981 pour iOS 26.5 bêta 1 est rapporté par un développeur, pas par Apple ; le bug est encore signalé sur 26.5.2 (juillet 2026) et probablement 26.6 (août). Réponse acceptée de DTS : « known issue that is currently being investigated ». D'autres tickets décrivent des seuils jamais déclenchés, y compris pour les limites natives (FB13696022, FB18351583, FB21320644, FB22304617), et des données d'usage corrompues, jusqu'à des centaines d'heures sur des sites web (FB22304617, FB17777429, FB18464235).
- **Contrôle et sources.** TE-16 confirmé ; PLT-6 invérifiable pour iOS 27 (un seul témoignage, octobre 2026, de seuils déclenchés trop tôt). Le fil 840907 (août 2026, sans réponse d'Apple) décrit un sur-comptage sur iOS 26.x et 18.x : un seuil de 10 minutes atteint après environ 5 minutes. Les garde-fous de 5 s et 3 s ne l'attrapent pas. Valider localement le temps écoulé marche pour un minuteur, pas pour un seuil d'usage : l'app ne peut pas vérifier qu'un budget est vraiment épuisé. Les données corrompues s'afficheraient aussi telles quelles dans la vue Report. [Forum 809410](https://developer.apple.com/forums/thread/809410) ; [Forum 819997](https://developer.apple.com/forums/thread/819997) ; [Forum 840907](https://developer.apple.com/forums/thread/840907).

### TE-17. L'usage du Mac peut compter dans les seuils de l'iPhone
- **Constat.** [LU] Un développeur décrit un seuil iPhone atteint à cause d'un onglet Instagram ouvert en arrière-plan sur le Mac (FB25576930, FB24363336). Un seuil peut donc être atteint sans que l'iPhone soit touché.
- **Contrôle et sources.** Corrigé. Le fil ne nomme pas « Partager entre appareils » : le lien avec ce réglage est une déduction. La page d'aide iOS 27 confirme que ce réglage partage limites et données d'usage entre iPhone, iPad et Mac, si tous sont sous iOS 27, iPadOS 27 et macOS 27. Aucune réponse d'Apple ni version précisée. [Forum 857674](https://developer.apple.com/forums/thread/857674) ; [Apple, Temps d'écran pour soi](https://support.apple.com/guide/iphone/set-up-screen-time-for-yourself-iphbfa595995/ios).

### 3.3 Identifiants, bibliothèques et autorisations

### TE-08. Aucune bibliothèque de la chaîne actuelle ne génère Report
- **Constat.** [LU] `react-native-device-activity` 0.6.1 (19/02/2026) ne fournit que ShieldConfiguration, ShieldAction et ActivityMonitor. `@bacons/apple-targets` 5.0.0 n'a pas de type Report. `expo-screen-time` 0.4.0 (MIT, mis à jour le 23/11/2026, Expo SDK 54 ou plus) génère ses quatre extensions, Report comprise, par son propre plugin Xcode, avec Swift Charts et des segments horaires. Son README dit à tort que l'utilisateur ne peut pas la désactiver sur iOS.
- **Contrôle et sources.** Corrigé. `react-native-device-activity` n'utilise pas `@bacons/apple-targets` mais son propre fork, `@kingstinct/expo-apple-targets` 0.1.19, figé depuis janvier 2025, sans type Report. Ce que fait `@bacons/apple-targets` ne s'applique donc pas. L'ajouter en parallèle ferait lire deux fois `./targets` (cibles en double possibles, NON VÉRIFIÉ). `expo-screen-time` contient aussi un calcul d'usage Android (`ReportUsageSource.kt`), utile comme référence ; son service d'accessibilité, désactivé par défaut, ne doit pas être activé (EX-AND-04). [react-native-device-activity](https://www.npmjs.com/package/react-native-device-activity) ; [@bacons/apple-targets](https://www.npmjs.com/package/@bacons/apple-targets) ; [expo-screen-time](https://www.npmjs.com/package/expo-screen-time).

### TE-09. Les suffixes réels et `copyToTargetFolder`
- **Constat.** [LU] Le README de `react-native-device-activity` annonce `.ActivityMonitor`, `.ShieldAction` et `.ShieldConfiguration`. Un identifiant changé après le dépôt relance la demande Family Controls.
- **Contrôle et sources.** Corrigé. Le fork kingstinct dérive l'identifiant du nom du dossier, et `createConfig` ne fixe aucun `bundleIdentifier` : le code produit `<base>.ActivityMonitorExtension`, ni le `.ActivityMonitor` du README ni le `.Monitor` d'origine du dossier. Le plugin recopie son dossier `targets/` à chaque prebuild (`copyToTargetFolder` vaut `true` par défaut) avec `fs.cpSync`, qui écrase les fichiers (vérifié avec Node 22) : tout réglage à la main est perdu, sauf avec `copyToTargetFolder: false`. Action : lancer `npx expo prebuild` une fois, relever chaque `PRODUCT_BUNDLE_IDENTIFIER`, puis enregistrer ces identifiants, casse comprise. Pour `.Report`, choisir et figer l'identifiant avant de déposer. Fil 804107 non relu (limite de requêtes). [react-native-device-activity](https://www.npmjs.com/package/react-native-device-activity) ; [@bacons/apple-targets](https://www.npmjs.com/package/@bacons/apple-targets) ; [Forum 804107](https://developer.apple.com/forums/thread/804107).

### TE-10 et PLT-4. Report demande son propre identifiant et sa propre autorisation
- **Constat.** [LU] Comme Monitor et les deux extensions Shield, l'extension Report doit faire l'objet d'une demande Family Controls (Distribution), avec son propre identifiant. Apple : « If your app includes a Screen Time API app extension, submit the same request for the extension ».
- **Contrôle et sources.** Confirmé. Le contre-examen ajoute que, fin 2025, des fils signalent une extension Report qui passe la validation d'App Store Connect ou qui s'installe, mais pas les deux (clé `NSExtensionPrincipalClass`, erreur 3002 ; fils 809227, 812380, 812661, 800227, issue non lue). Ce risque ne se teste qu'avec un envoi signé en Distribution, donc après l'approbation. Pour tester en TestFlight avant le 8 janvier, il faut l'approbation vers le 28 décembre ; l'examen ralentit d'habitude la dernière semaine de décembre. [Demander l'autorisation Family Controls](https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement) ; [Configurer Family Controls](https://developer.apple.com/documentation/xcode/configuring-family-controls).

### 3.4 Règles d'Apple

### TE-11 et PLT-8. Règles 2.5.1 et 4.10
- **Constat.** [LU] Règles mises à jour le 16/10/2026. 2.5.1 : API publiques seulement, et l'intégration doit figurer dans la description de l'app. 4.10 : cite les « Screen Time APIs » parmi les capacités qu'on ne peut pas monétiser.
- **Contrôle et sources.** Corrigé sur deux points. (1) La déduction initiale (« une cible Report sans autorisation risque le rejet ») est inversée par les fils : entre juillet et novembre 2026, le rejet automatique 2.5.1 frappe des apps dont l'autorisation est attribuée et présente dans toutes les cibles, vérifiée avec `codesign`. Une seule de ces apps avait une extension Report. Les soumissions restent bloquées deux semaines ou plus, sans réponse aux appels ni aux tickets. Le risque pèse donc sur toute la soumission du 8 janvier. Hypothèse de la communauté, NON VÉRIFIÉE : un binaire ou un framework dynamique (widget, pods en `use_frameworks`) qui lie FamilyControls, ManagedSettings ou DeviceActivity sans autorisation déclencherait l'alerte. (2) La règle 4.10 interdit de monétiser la capacité elle-même ; rien n'y dit qu'une fonction qui s'appuie sur ces API doit être gratuite, et de nombreux bloqueurs payants existent. La gratuité est prudente, pas démontrée obligatoire. [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) ; [Forum 838802](https://developer.apple.com/forums/thread/838802) ; [Forum 858509](https://developer.apple.com/forums/thread/858509).

### TE-14. Contrat développeur, clause 3.3.3(P)
- **Constat.** [LU] Le DPLA (29/10/2026) limite les données d'usage obtenues par Family Controls à un contrôle familial ou à la gestion de son propre appareil, sans partage au-delà de la personne et de son appareil, sans publicité ni courtier en données.
- **Contrôle et sources.** Corrigé : la citation était incomplète. (1) La clause commence par une condition d'objet principal : l'app doit avoir pour « primary purpose » le contrôle parental ou la « personal device usage management ». La demande d'autorisation et la fiche de l'App Store doivent présenter Deen4parents ainsi, pas d'abord comme une app de contenus religieux. (2) L'interdiction vise les données reçues « through the Family Controls Framework or otherwise » : un indicateur tiré d'un seuil (« budget utilisé ») est une donnée d'usage et ne doit jamais alimenter le cercle, même par un message automatique. [DPLA](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/).

### TE-19. Aucun lien public vers les réglages Temps d'écran
- **Constat.** [LU] `openSettingsURLString` n'ouvre que les réglages de l'app. Le schéma `App-Prefs` est privé. Le guide vers les limites natives doit être un pas-à-pas en texte.
- **Contrôle et sources.** Confirmé. L'exclusion d'`App-Prefs` tient à l'usage et à la règle 2.5.1 ; aucun texte d'Apple ne le nomme. [openSettingsURLString](https://developer.apple.com/documentation/uikit/uiapplication/opensettingsurlstring) ; [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/).

### 3.5 Données exactes dans l'Union européenne

### TE-12 et PLT-3. Ce qu'offre iOS 26.4, et pour qui
- **Constat.** [LU] Statut `approvedWithDataAccess`, classe `FamilyActivityData`, méthode `activityData(filteredBy:using:)` (politique `.cached` ou `.live`), autorisation `com.apple.developer.family-controls.app-and-website-usage`. Pour les clients : appareil situé dans l'UE et compte Apple d'un pays de l'UE. En développement : partout, avec un profil fourni par Apple. « Only one app at a time can hold this authorization status » : si une autre app l'obtient, notre statut repasse à `.notDetermined`. France et Belgique couvertes ; Suisse, Maghreb et séjours hors UE (Omra par exemple) non.
- **Contrôle et sources.** Confirmé. Le retour à `.notDetermined` ne touche qu'une app qui a demandé cet accès : notre statut `.approved` actuel ne bouge pas tant que nous ne le demandons pas. Le contre-examen ajoute que les données comprennent les domaines visités, qui peuvent révéler la vie sexuelle (RGPD, article 9) : une AIPD serait obligatoire. [approvedWithDataAccess](https://developer.apple.com/documentation/familycontrols/authorizationstatus/approvedwithdataaccess) ; [FamilyActivityData](https://developer.apple.com/documentation/familycontrols/familyactivitydata) ; [activityData(filteredBy:using:)](https://developer.apple.com/documentation/deviceactivity/deviceactivitydata/activitydata(filteredby:using:)) ; [Autorisation app-and-website-usage](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.family-controls.app-and-website-usage).

### TE-13. Ce qui reste inconnu sur l'accès UE
- **Constat.** [LU] Le SDK iOS 27.0 n'a rien changé dans FamilyControls, ManagedSettings et DeviceActivity. NON VÉRIFIÉ : approbation Apple distincte pour l'autorisation ; consentement « tout ou rien » ; application de 3.3.3(P) à ces données ; autorisation d'un score abstrait. Un build App Store a renvoyé `.approved` hors UE (cause : la région).
- **Contrôle et sources.** Corrigé. Le fil 857037 n'a aucune réponse, donc aucun renvoi de DTS. Quinn ne renvoie aux rendez-vous App Review de 30 minutes que dans le fil 837242, sur le score abstrait. Le fil 856132 (Suisse) est sans réponse. Les pages d'Apple ne listent aucun symbole nouveau, ce qui est cohérent avec l'absence de changement en 27.0 sans le prouver. [Siddhu7007](https://github.com/Siddhu7007/screen-time-api-agent-skill/releases/tag/v1.1.0) (non lu) ; [Forum 857037](https://developer.apple.com/forums/thread/857037) ; [Forum 837242](https://developer.apple.com/forums/thread/837242) ; [Forum 844541](https://developer.apple.com/forums/thread/844541) (non lu) ; [Forum 856132](https://developer.apple.com/forums/thread/856132).

### 3.6 Limites natives d'iOS

### TE-18 et PLT-9. Limites d'apps (iOS 26), Horaires et Temps alloués (iOS 27)
- **Constat.** [LU] iOS 26 : limites par app ou par catégorie, avec jours personnalisés ; « By default, Screen Time limits can be ignored once reached ». iOS 27 : Horaires et Temps alloués (Divertissement, Jeux, Réseaux sociaux, plus un total quotidien), « Match Screen Time Schedule », « Always Allowed », tous les appareils sous iOS 27. Aucune API tierce nouvelle.
- **Contrôle et sources.** Corrigé. Pour empêcher de passer outre, la page iOS 26 ne décrit que « Block at Downtime » avec un code Temps d'écran ; l'option « Bloquer à la fin de la limite » n'y figure pas (NON VÉRIFIÉ). La page iOS 27 ne dit pas si un Temps alloué peut être ignoré (NON VÉRIFIÉ). [SECONDAIRE] 9to5Mac traite les Temps alloués dans le cadre des comptes enfants, sans le dire explicitement ; Habit Doom (juillet 2026) dit qu'ils visent les comptes enfants gérés par un parent. Qu'un adulte puisse s'en servir pour lui-même reste incertain. [Apple, limites iOS 26](https://support.apple.com/guide/iphone/iphb0c7313c9/26/ios/26) ; [Apple, Horaires et Temps alloués](https://support.apple.com/guide/iphone/set-schedules-and-time-allowances-iphb0c7313c9/ios) ; [9to5Mac, septembre 2026](https://9to5mac.com/2026/09/14/heres-whats-new-with-parental-control-features-in-ios-27-ipados-27-and-macos-27/) ; [9to5Mac, juin 2026](https://9to5mac.com/2026/06/10/apple-is-giving-screen-time-and-parental-controls-a-long-overdue-upgrade-in-ios-27/).

---

## 4. Constats Android

### TE-20 et PLT-7. UsageStatsManager : des événements gardés quelques jours
- **Constat.** [LU] `queryEvents` donne des événements horodatés, mais « Events are only kept by the system for a few days », et renvoie null si l'utilisateur est verrouillé. `queryUsageStats` élargit les bornes à des intervalles entiers : il ne convient pas à une fenêtre de prière. `PACKAGE_USAGE_STATS` s'accorde dans les Réglages (appop). La nouvelle `queryAppUsageDuration` (version 37.2) exige `QUERY_APP_USAGE` (internal|role) : inaccessible à Deen4parents. Android 17 ne change rien aux statistiques d'usage.
- **Contrôle et sources.** Confirmé. `queryAppUsageDuration` est limitée à 30 jours et alignée sur le calendrier ; le rôle qui donne `QUERY_APP_USAGE` reste NON VÉRIFIÉ. Une variante `queryEvents(UsageEventsQuery)` (API 35) filtre par type. Les données traitées seulement sur l'appareil n'ont pas à être déclarées comme collectées sur Google Play. Conséquence : le service doit cumuler les minutes au fil de l'eau. [UsageStatsManager](https://developer.android.com/reference/android/app/usage/UsageStatsManager) ; [Manifest.permission](https://developer.android.com/reference/android/Manifest.permission) ; [Android 17](https://developer.android.com/about/versions/17/behavior-changes-all) ; [Play, Sécurité des données](https://support.google.com/googleplay/android-developer/answer/10787469).

### TE-21. Bien-être numérique : ni lecture ni réglage par une app tierce
- **Constat.** [LU] `registerAppUsageLimitObserver` est une SystemApi cachée qui exige `OBSERVE_APP_USAGE` et `SUSPEND_APPS`, absentes de la référence publique. Seul un guide en texte par marque est possible, sans lien profond garanti.
- **Contrôle et sources.** Confirmé dans le source AOSP (`@SystemApi @hide`), sauf pour « the active supervision app » (rôle de contrôle parental, Family Link). [Source AOSP](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/core/java/android/app/usage/UsageStatsManager.java) ; [Manifest.permission](https://developer.android.com/reference/android/Manifest.permission).

### TE-22. Minutes exactes par fenêtre : ce qu'il faut gérer
- **Constat.** [LU] Reconstruire le temps à partir des paires d'événements de reprise et de pause, par paquet, avec plusieurs activités par app ; fermer une session à l'extinction de l'écran ; enregistrer les totaux localement.
- **Contrôle et sources.** Corrigé : la référence tranche les niveaux d'API laissés ouverts. `SCREEN_INTERACTIVE`, `SCREEN_NON_INTERACTIVE` et `KEYGUARD_SHOWN` datent de l'API 28 ; `ACTIVITY_RESUMED`, `ACTIVITY_PAUSED` et `DEVICE_SHUTDOWN` de l'API 29 ; `MOVE_TO_FOREGROUND` et `MOVE_TO_BACKGROUND` de l'API 21, dépréciés en 29. Sur Android 8.0 et 8.1 (API 26 et 27), aucun événement d'écran : le service doit écouter `ACTION_SCREEN_OFF`. Comportement de Xiaomi et Tecno à l'extinction : NON VÉRIFIÉ. Le contre-examen ajoute que le service mesure déjà le temps cumulé toutes les 0,75 s pour l'invitation tunnel : les minutes par fenêtre en sont un sous-produit, et le fichier doit être exclu de la sauvegarde automatique. [UsageEvents.Event](https://developer.android.com/reference/android/app/usage/UsageEvents.Event) ; [Ticket 118564471](https://issuetracker.google.com/issues/118564471) (non lu).

### TE-23. Google Play : autorisation spéciale et inventaire des apps
- **Constat.** [LU] Aucune déclaration propre à `PACKAGE_USAGE_STATS` n'a été trouvée. Les données des autorisations spéciales sont « personal and sensitive ». Il faut diriger vers la page des Réglages, et une divulgation bien visible quand l'accès peut surprendre.
- **Contrôle et sources.** Confirmé. La page demande un formulaire pour `QUERY_ALL_PACKAGES` « and any other high-risk permissions », formule vague ; l'absence de formulaire en 2026 reste NON VÉRIFIÉE. Lister les apps installées à l'écran relève de l'inventaire des apps : passer par `<queries>` sur l'intent `LAUNCHER`, pas par `QUERY_ALL_PACKAGES` (déjà recommandé par `plateforme-android-stack.md`, B5). [Play, autorisations](https://support.google.com/googleplay/android-developer/answer/9888170) ; [Play, données utilisateur](https://support.google.com/googleplay/android-developer/answer/10144311) ; [Play, Sécurité des données](https://support.google.com/googleplay/android-developer/answer/10787469).

---

## 5. Constats science : limites et objectifs

### OBJ-2 et TE-24. Allcott et al. (2022) : le levier mesuré
- **Constat.** [LU] Essai sur 1 933 personnes (âge moyen 34 ans). Limites quotidiennes par app, choisies dans un parcours guidé, avec avertissements 5 et 1 minute avant. Résultat : moins 22 min par jour (16 %) sur les apps visées, 19 min la dernière semaine ; environ la moitié (12 min par jour) se reporte sur d'autres apps. Consentement à payer : 4,20 $ pour 3 semaines.
- **Contrôle et sources.** Confirmé, avec des nuances qui comptent. (a) Les limites « forced participants to stop using the relevant app » ; un report n'était possible qu'après un délai tiré au sort (0, 2, 5 ou 20 min) ou pas du tout. Un bras sur cinq pouvait lever la limite sans délai, un autre jamais. Ce n'est pas un budget doux. (b) Toute modification, durcissement compris, prenait effet le lendemain : « assouplir le lendemain, durcir tout de suite » est un choix de conception du dossier, pas un résultat de l'essai (TE-24 corrigé). (c) Les 53 min par jour sont une « limit tightness » (la baisse qu'auraient produite les limites appliquées à l'usage de référence), pas un objectif déclaré. (d) La note Hamilton trouve des effets semblables chez les moins de 30 ans. L'analyse par délai n'est pas publiée. [Allcott et al., NBER w28936](https://www.nber.org/system/files/working_papers/w28936/w28936.pdf) ; [Note Hamilton, juin 2026](https://www.brookings.edu/wp-content/uploads/2026/06/20260602_THP_Song_SocialMedia_Paper.pdf).

### OBJ-4. La tentation retombe en 2 minutes environ
- **Constat.** [RÉSUMÉ] L'article « Flexibility through Delay » (Allcott, Maxted, Meyer) n'est pas publié au 4 décembre 2026 (« Manuscript in preparation » dans la note Hamilton).
- **Contrôle et sources.** Corrigé : il existe des données publiques. Le résumé du programme de l'AEA (janvier 2023) indique que les participants tirés vers un délai court posent des limites plus serrées et les assouplissent plus souvent, que « much of the temptation to use social media decays within two minutes », et que le délai ferait mieux que la flexibilité immédiate d'iOS et d'Android. Aucune valeur optimale n'est publiée. [Note Hamilton](https://www.brookings.edu/wp-content/uploads/2026/06/20260602_THP_Song_SocialMedia_Paper.pdf) ; résumé de l'AEA : pas de lien conservé dans le lot.

### OBJ-3. Des limites proposées et guidées
- **Constat.** [LU] La note Hamilton (juin 2026) recommande des limites proposées et guidées, voire réglées par défaut : « simply offering limit functionality » donne moins d'effet. Environ 40 % des participants voulaient réduire leur usage de plus de 20 %. Effet de 24 min par jour (17 %) des semaines 4 à 9.
- **Contrôle et sources.** Confirmé, avec deux précisions. Les limites « par défaut » sont recommandées aux pouvoirs publics, pour les plateformes et les fabricants, pas à une app tierce. L'effet « remains stable across periods » et dure six semaines après la dernière enquête. La note relève que Temps d'écran et Bien-être numérique se lèvent immédiatement, présente la friction comme une question ouverte et juge l'engagement moins pertinent chez les adolescents. [Note Hamilton](https://www.brookings.edu/wp-content/uploads/2026/06/20260602_THP_Song_SocialMedia_Paper.pdf).

### OBJ-12. Wellspent : une limite par séance
- **Constat.** [LU] Essai randomisé de 3 semaines, 70 utilisateurs d'iPhone (âge moyen 26,2 ans, 67 % de femmes). Limite par séance sur l'app choisie, rappel plein écran, choix « quitter ou continuer ». Résultat : -29,35 min par jour (IC de -42,79 à -15,99). Critères psychologiques principaux nuls.
- **Contrôle et sources.** Confirmé. Usage problématique du smartphone : -0,46 (IC de -0,80 à -0,11), estimation non standardisée. Ce dispositif ressemble à la friction du cahier (6.6), pas à un budget quotidien. [Wellspent, JMIR mHealth 2026](https://mhealth.jmir.org/2026/1/e56824) ; [TU Delft](https://repository.tudelft.nl/record/uuid:73274ac2-cd88-446f-9657-5eaba8e2d7bc).

### OBJ-13. MyTime : la preuve la plus proche d'un budget doux, et la plus faible
- **Constat.** [LU] 23 utilisateurs Android (4 hommes, 25 à 60 ans), une semaine de référence puis une semaine d'intervention, sans groupe contrôle. -24 min par jour (21 %) sur les apps jugées « perte de temps » ; apps utiles inchangées (p = 0,364) ; -33 min par jour (11 %) au total.
- **Contrôle et sources.** Confirmé. La limite quotidienne était douce : un message « Time's up », puis une prolongation possible. Les auteurs ont rangé 78 apps non nommées avec les apps « perte de temps ». [MyTime](https://homes.cs.washington.edu/~yoshi/papers/MyTimeCameraReady.pdf).

### OBJ-14. Limites fixées par soi : un effet plus petit et plus lent
- **Constat.** [RÉSUMÉ] Zimmermann et Sobolev, essai de terrain préenregistré, N = 112. Les niveaux de gris réduisent tout de suite le temps d'écran mesuré ; l'engagement sur des limites de temps produit une baisse « smaller and more gradual ».
- **Contrôle et sources.** Confirmé par le résumé (Europe PMC). Aucun effet immédiat sur le bien-être ni sur les résultats scolaires. Cyberpsychology, Behavior, and Social Networking, 2023, 26:42-49. [PubMed 36577008](https://pubmed.ncbi.nlm.nih.gov/36577008/).

### OBJ-5. Un plafond bas et identique pour tous n'est pas tenu
- **Constat.** [LU] Communiqué de l'APS (20 août 2026) : 644 utilisateurs d'iPhone de moins de 30 ans, environ 3 h par jour au départ, plafond de 30 min pendant 3 semaines. 10 % restent sous le plafond au moins une semaine, moins de 5 % pendant deux semaines. Étude 4 (N = 229, plafond de 60 min avec rappels) : plus de la moitié ne le tiennent aucun jour. Aucun gain de bien-être.
- **Contrôle et sources.** Confirmé. [SECONDAIRE] Les N par étude, les réductions de « 10 % or 20 % » attribuées aux auteurs et les « 18 modèles sur 19 » viennent de PsyPost seulement. Limite de transposition : le plafond était fixé par les chercheurs, identique pour tous ; l'existence d'un outil de blocage est NON VÉRIFIÉE. Article sous presse non lu. [APS, août 2026](https://www.psychologicalscience.org/news/2026-aug-young-adults-social-media-well-being.html) ; [PsyPost](https://www.psypost.org/does-limiting-instagram-and-tiktok-actually-improve-mental-health-new-research-tells-another-story/).

### OBJ-1. Les outils d'autocontrôle : un effet tant qu'ils sont actifs
- **Constat.** [LU] Méta-analyse de Monge Roffarello et De Russis (ACM TOCHI 30(4), 2023) : g = 0,47 (IC de 0,27 à 0,68) sur le temps passé, 255 participants, durée moyenne de 22,57 jours (écart-type 10,43). 7 études sur 35 seulement ont un vrai groupe contrôle.
- **Contrôle et sources.** Corrigé : trois précisions. (1) 9 études étaient éligibles ; 2 ont été retirées comme valeurs aberrantes avant d'obtenir une hétérogénéité faible (I² = 0 %). (2) Le retour au niveau de référence après retrait de l'outil repose sur 2 études, en « preliminary analysis ». (3) Le g compare phase de référence et phase d'intervention, même dans les études contrôlées. Intervalle de prédiction de 0,03 à 0,91. [Monge Roffarello et De Russis](https://iris.polito.it/bitstream/11583/2972709/1/dwbreview.pdf) ; [DOI 10.1145/3571810](https://doi.org/10.1145/3571810).

### OBJ-6. Se fixer un objectif : un effet modeste mais fiable
- **Constat.** [LU] Méta-analyse d'Epton et al. : 141 articles, 384 tailles d'effet, N = 16 523, d = 0,34 (IC de 0,28 à 0,41). Effet plus fort si l'objectif est difficile (d = 0,45), public (β = 0,41) ou collectif (β = 0,48). Aucune différence selon qui fixe l'objectif.
- **Contrôle et sources.** Confirmé. Les auteurs écrivent « difficult but achievable » ; les objectifs jugés improbables n'ont pas pu être analysés (k = 10). Objectif fixé en ligne ou par ordinateur : β = -0,46, sur k = 20 seulement. [Epton et al.](https://dspace.stir.ac.uk/bitstream/1893/25978/1/goal%20meta%20(2017.09.25).pdf).

### OBJ-7. Un objectif qui s'ajuste s'use moins
- **Constat.** [LU] Un objectif ajusté aux jours récents résiste mieux à l'usure qu'un objectif fixe (essai sur la marche).
- **Contrôle et sources.** Corrigé. « Gain initial identique » est faux : l'objectif fixe donne une hausse initiale plus forte (2 630 contre 2 149 pas par jour, p = 0,095, non significatif). Le déclin de 7,7 contre 18,3 pas par jour, chaque jour, est exact. Le chiffre de +1 030 pas par jour à 110 jours (p = 0,028) ne concorde pas avec le coefficient rapporté (b = 515) : à vérifier avant de citer. Population : adultes en surpoids ou obèses, moins d'un quart d'hommes. Transposition au temps d'écran : extrapolation. [PMC5372290](https://pmc.ncbi.nlm.nih.gov/articles/PMC5372290).

### OBJ-8. Un objectif en fourchette fait davantage reprendre
- **Constat.** [RÉSUMÉ] Un objectif en fourchette (« 2 à 4 ») fait davantage se réengager qu'un nombre unique, par le sentiment d'accomplissement.
- **Contrôle et sources.** Invérifiable en partie. Référence exacte (Journal of Consumer Research 40(3):444-459). « Sans changer le résultat moyen » n'apparaît pas dans le résumé : NON VÉRIFIÉ tant que l'article n'est pas lu. [JCR, DOI 10.1086/670766](https://ideas.repec.org/a/oup/jconrs/doi10.1086-670766.html).

### OBJ-9. Règle quotidienne ou hebdomadaire : argument retiré
- **Constat.** [RÉSUMÉ] Le lot affirmait qu'une règle quotidienne aide la maîtrise de soi, alors qu'une règle à la semaine laisse « compenser demain ».
- **Contrôle et sources.** Invérifiable. Le résumé dit seulement que le cadre large donne en général de meilleures décisions, que les gens l'adoptent rarement, et qu'un cadre étroit peut parfois mieux faire. L'argument quotidien contre hebdomadaire n'y figure pas ; le PDF est un scan illisible. Ce rapport ne le reprend pas. [Journal of Risk and Uncertainty, 1999](https://ideas.repec.org/a/kap/jrisku/v19y1999i1-3p171-97.html).

### OBJ-10. Réserve d'urgence (Sharif et Shu, 2019)
- **Constat.** [SECONDAIRE] Après un objectif manqué, un objectif strict sans marge donne la plus faible reprise ; une réserve d'urgence annoncée à l'avance donne la meilleure. Les quatre taux de reprise confirmés vont de 37 % à 55 %.
- **Contrôle et sources.** Corrigé sur l'attribution. Ces taux viennent de Sharif et Shu, « Nudging persistence after failure through emergency reserves », OBHDP (2019), et non d'un article du JMR de 2017. Plus de 270 étudiants et employés, un mois ; objectif à 120 % de la ligne de base ; « facile » = 5 jours sur 7, « strict » = 7 jours sur 7 sans marge. Taux confirmés par la synthèse de l'UCLA Anderson Review ; article primaire non lu (NON VÉRIFIÉ). [DOI 10.1016/j.obhdp.2019.01.004](https://doi.org/10.1016/j.obhdp.2019.01.004) ; `recherche/sci-habitudes-pedagogie.md` (D2).

### OBJ-11. Dépasser sa propre limite : la réaction du lendemain
- **Constat.** [LU] Après un manque, une lecture binaire (« j'ai tout raté ») favorise l'abandon. L'effet n'est pas observé partout, mais l'éviter ne coûte rien.
- **Contrôle et sources.** Corrigé et précisé. Hendershot et al. : chez des buveurs sociaux qui dépassaient des limites qu'ils s'étaient fixées (modération, pas abstinence), « Limit violations were predictive of responses consistent with the AVE the following day » (effet de violation de l'abstinence). C'est l'analogue direct d'un budget quotidien. Chez des fumeurs, l'adaptation réduit un second écart le même jour. Tomiyama et al. : relevés horaires sur 2 jours (N = 127), puis 89 personnes sur 8 jours ; aucune suralimentation après l'écart. [PMC3163190](https://pmc.ncbi.nlm.nih.gov/articles/PMC3163190) ; [eScholarship 2zq475m8](https://escholarship.org/uc/item/2zq475m8).

## 6. Constats science : le retour d'information

### FB-1. Notifications d'usage excessif seules : aucun effet montré
- **Constat.** [RÉSUMÉ] Aucun effet sur l'usage problématique ni sur l'usage mesuré (temps et vérifications).
- **Contrôle et sources.** Confirmé, mais l'essai est petit : 73 participants, 82 % de femmes, 3 groupes, un mois. Lire « aucune preuve d'effet », pas « preuve d'absence d'effet ». [British Library](https://eld.bl.uk/catalog/100094507754_0x000001).

### FB-2. L'auto-suivi aide surtout avec un objectif
- **Constat.** [RÉSUMÉ] Méta-analyse de 122 évaluations (N = 44 747), effet global 0,31. Auto-suivi associé à une autre technique issue de la théorie du contrôle (objectif, retour, revue de l'objectif) : 0,42 contre 0,26.
- **Contrôle et sources.** Confirmé. Domaine : alimentation et activité physique ; transposition au temps d'écran par extrapolation. [PubMed 19916637](https://pubmed.ncbi.nlm.nih.gov/19916637/).

### FB-3. Suivre ses progrès : effet moyen, plus fort quand c'est rapporté
- **Constat.** [RÉSUMÉ] Harkin et al. : 138 études, N = 19 951, d = 0,40 (IC de 0,32 à 0,48). Effet plus fort quand le résultat est consigné ou rapporté.
- **Contrôle et sources.** Confirmé dans le résumé primaire. « Rapporté » ne veut pas dire public. Le vérificateur suggère un compte anonyme dans le cercle ; mais « budget tenu » est une donnée d'usage au sens du DPLA (TE-14) et ne peut pas alimenter le cercle. `recherche/sci-habitudes-pedagogie.md` (C5).

### FB-4. Le cadrage des chiffres compte
- **Constat.** [LU] n = 18, plan intra-sujets. Un cadrage négatif des données de temps d'écran augmente la rumination et réduit l'auto-compassion ; un cadrage positif favorise la réflexion.
- **Contrôle et sources.** Confirmé. PACM IMWUT 7(4), article 169, décembre 2023. Petit échantillon. [Chalmers](https://research.chalmers.se/publication/539521/file/539521_Fulltext.pdf).

### FB-5. Ce que les utilisateurs font des chiffres
- **Constat.** [RÉSUMÉ] 25 étudiants, 2 semaines, estimation quotidienne de leur usage puis comparaison avec l'usage réel : +10 % d'affect positif, outil jugé moyennement utile. Les participants sous-estiment leurs apps de productivité et de réseaux.
- **Contrôle et sources.** Corrigé. Méthodes mixtes, pas seulement qualitatives. Le résumé ne parle ni de culpabilité ni de justifications (seul le titre le suggère) : cette partie du constat initial est retirée. Prépublication non évaluée, révisée en janvier 2026. [arXiv 2509.21860](https://arxiv.org/html/2509.21860v1).

### FB-6. Mesurer une activité qu'on aime en réduit le plaisir
- **Constat.** [LU] Six expériences (marche, lecture) : mesurer augmente la quantité faite mais réduit le plaisir, l'envie de continuer et le bien-être.
- **Contrôle et sources.** Confirmé. L'effet s'atténue quand l'activité est présentée comme un travail utile pour apprendre. L'argument contre tout compteur d'actes d'adoration est une extrapolation. [Etkin, Wharton](https://marketing.wharton.upenn.edu/wp-content/uploads/2016/10/Etkin-Jordan-11-12-15-Hidden-Cost.pdf).

### FB-7. Le temps d'écran estimé de mémoire n'est pas fiable
- **Constat.** [LU] Parry et al. (2021) : 106 tailles d'effet ; corrélation entre usage estimé et usage mesuré de r = 0,38 (IC de 0,33 à 0,42) ; déclarations rarement exactes. Une ligne de base estimée ne peut pas servir à calculer un objectif.
- **Contrôle et sources.** Confirmé. La valeur concerne les estimations de mémoire, pas une valeur recopiée depuis Temps d'écran. [Nature Human Behaviour](https://www.nature.com/articles/s41562-021-01117-5).

### FB-8. Stratégies de déconnexion et sentiment d'excès
- **Constat.** [LU] Dekker, Sumter et Baumgartner (2026), 6 vagues, N = 1 674, échantillon représentatif des Pays-Bas. Les stratégies techniques (minuteurs, suivi, notifications coupées) ne vont pas avec un sentiment d'usage excessif plus faible, et se sentir plus en excès que d'habitude ne pousse pas à agir.
- **Contrôle et sources.** Corrigé. Étude observationnelle, temps d'écran déclaré. L'association positive n'existe qu'entre personnes (qui utilise plus de stratégies se sent plus en excès, ce qui peut refléter qui les adopte) ; au sein d'une même personne, elle est nulle. Le plan ne permet pas de dire, au sens causal, que ces stratégies « ne réduisent pas » le sentiment d'excès. [DOI 10.1177/14614448241303113](https://doi.org/10.1177/14614448241303113) ; [UvA](https://pure.uva.nl/ws/files/296636591/Unraveling_the_dynamics_of_perceived_smartphone_overuse_and_disconnection_strategies.pdf).

### FB-9. Aucune étude de Dekker et Baumgartner sur l'affichage du temps d'écran
- **Constat.** NON VÉRIFIÉ. Aucune étude de ces auteurs ne porte sur l'effet de l'affichage du temps d'écran. Leur étude sur les niveaux de gris (2024, Mobile Media & Communication, N = 84) est citée dans le dossier d'après son résumé seulement.
- **Contrôle et sources.** Invérifiable : aucune contre-preuve trouvée. `recherche/sci-numerique.md` (C7).

## 7. Ramadan et religion

### RAM-1. Le trafic internet pendant le Ramadan
- **Constat.** [SECONDAIRE] Cloudflare (Ramadan 2022, trafic national) : forte hausse avant l'aube (+25 à +119 % entre 4 h et 4 h 59, par rapport au dimanche d'avant le Ramadan), baisse au coucher du soleil (-36 à -45 %).
- **Contrôle et sources.** Corrigé. Les hausses du soir après le Ramadan (+44 à +101 %) comparent le 4 mai au mercredi précédent, pendant le Ramadan : elles mesurent le retour du soir à la normale après le creux de l'iftar, pas une hausse au-dessus du niveau d'avant. Pour le produit, la nuit et le suhoor comptent plus que l'après-iftar. [Cloudflare](https://blog.cloudflare.com/how-ramadan-shows-up-in-internet-trends).

### RAM-2. Le sommeil pendant le Ramadan
- **Constat.** [LU] Faris (2020), revue systématique : 24 études, 646 participants (âge médian 23,7 ans, 73 % d'hommes, 12 pays). Sommeil de 7,2 h avant le Ramadan et 6,4 h pendant (g = -0,43, I² = 78 %) ; somnolence de jour à peine changée (Epworth de 6,1 à 7,0, g = -0,06).
- **Contrôle et sources.** Corrigé. La conclusion du lot (« la nuit est le créneau où un budget protège le plus ») ne découle pas de cette revue : elle ne mesure pas les écrans, et la perte de sommeil tient d'abord au suhoor. Conclusion retirée. [Springer Medizin](https://www.springermedizin.de/effect-of-diurnal-fasting-on-sleep-during-ramadan-a-systematic-r/18073896).

### RAM-3. Aucune mesure individuelle du temps d'écran pendant le Ramadan
- **Constat.** [SECONDAIRE] Aucune étude évaluée par les pairs n'a mesuré passivement le temps d'écran individuel pendant le Ramadan. Seuls existent des sondages déclaratifs.
- **Contrôle et sources.** Corrigé sur la source. Le sondage Üsküdar porte sur la Turquie (15 à 65 ans) et se contredit : 81 % disent que leur usage a augmenté, 8 % seulement à une autre question. Données industrielles passives : selon Adjust, sessions d'apps +6 % pendant le Ramadan 2025 et -3 % dans les deux semaines après l'Aïd (région METAP) [SECONDAIRE, extrait seulement, page non lue]. [Üsküdar](https://uskudar.edu.tr/en/new/social-media-usage-increased-during-ramadan/82708).

### RAM-4. Le rebond après l'Aïd
- **Constat.** [LU] Synthèse de OBJ-1 et OBJ-2 : l'effet d'un outil tient tant que l'outil reste en place, pas au-delà.
- **Contrôle et sources.** Corrigé. L'argument Cloudflare est retiré (RAM-1). Restent : l'extinction au retrait de l'outil, sur une analyse préliminaire de 2 études (OBJ-1) ; chez Allcott, l'effet « remains stable » tant que la limite reste active (OBJ-2). La donnée Adjust (-3 % de sessions après l'Aïd) va plutôt contre un rebond massif immédiat, mais elle est industrielle et non vérifiée. [Monge Roffarello et De Russis](https://iris.polito.it/bitstream/11583/2972709/1/dwbreview.pdf) ; [Allcott et al.](https://www.nber.org/system/files/working_papers/w28936/w28936.pdf).

### REL-1. Les minutes d'écran relèvent des habitudes ordinaires
- **Constat.** NON VÉRIFIÉ. Les minutes passées sur les apps relèvent des habitudes ordinaires ('adat), pas du culte : on peut les suivre si les chiffres restent privés et masquables.
- **Contrôle et sources.** Invérifiable. Le dossier cite des références de hadiths [LU], mais la règle « 'adat permises, 'ibadat sur texte » y est marquée [mémoire]. Le lien avec le riya' (ostentation dans l'adoration) est discutable : si le temps d'écran relève des 'adat, le risque d'un partage tient plutôt au sitr et à la comparaison sociale. À faire trancher par le référent religieux. `recherche/islam-psycho.md` (C12, C20, C27).

### NUD-1. Hors lot : le flou de la nudité
- **Constat et contrôle.** Corrigé, et traité à part (D-18, `recherche/flou-nudite.md`). Impossible dans les autres apps sur iOS ; voies Android exclues en V1 ; un guide vers l'avertissement de contenu sensible du système reste possible. [SensitiveContentAnalysis](https://developer.apple.com/documentation/sensitivecontentanalysis).

---

## 8. Ce que dit le dossier, et où la recherche diverge

Dossier relu le 4 décembre 2026 : cahier 6.5 à 6.8, 7.2, 7.8, 16.2, 18 à 20, 22 ; architecture 3.1 à 3.3, 4.2, 4.5, 5.3 ; registre RM-BUD-01 à 09, RM-KS-05, RM-TUN, RM-FRI ; décision D-17 ; risques R1, R2, R7.

### 8.1 Correspondance

| Point du dossier | Où | Appui | Lecture |
|---|---|---|---|
| Un budget, pas un tableau de bord ; aucune minute sur l'accueil | cahier 7.8, EX-BUD-03 | FB-1, FB-2, FB-4, OBJ-1 | Concorde. Les preuves du « chiffre seul sans effet » sont faibles (FB-1 petit, FB-8 observationnel). |
| Un budget utilisé n'est pas un écart ; mosaïque inchangée | cahier 7.8, EX-BUD-01 | OBJ-11 | Concorde. |
| Périmètre : apps à risque, jamais le total | cahier 7.8 | OBJ-13, OBJ-2 | Concorde. Le total en ligne fine dans la vue répond au report vers d'autres apps. |
| Ligne de base recopiée ou mesurée, jamais estimée | cahier 7.8, RM-BUD-01 | FB-7 | Concorde. La durée de 7 jours est un jugement. |
| Suggestion à -20 %, plancher de 30 min ; pas de 5 min, 15 min au moins | RM-BUD-02, 03 | OBJ-3, OBJ-5, OBJ-6 | Choix de conception : aucun essai n'a testé ces valeurs. |
| Avertissement 5 min avant | RM-BUD-04, cahier 6.8 | OBJ-2, PLT-2 | Concorde (Allcott avertissait à 5 et 1 min). |
| Attente de 2 min avant « Prolonger » | RM-BUD-05, EX-BUD-02 | OBJ-4, OBJ-2 | Appui faible : un résumé de conférence ; 2 min est l'un des délais tirés au sort chez Allcott. |
| Séance de 15 min | RM-BUD-06 | TE-15, architecture 5.3 | Contrainte de plateforme, pas une valeur testée. |
| « Prolonger » sans limite de nombre | cahier 7.8 | OBJ-2, OBJ-13, OBJ-14 | Plus doux que l'essai cité par D-17 (8.2, point 1). |
| Resserrer tout de suite, élargir le lendemain | cahier 7.8 | TE-24 | Choix de conception, dit comme tel au cahier. Coût iOS non compté (8.2, point 2). |
| Paliers de 10 %, repère 5 jours sur 7, rien de J28 à J37 | RM-BUD-07 | OBJ-7, OBJ-10 | Choix de conception, inspiré d'études hors écran (marche, objectifs en laboratoire). |
| Journée de Fajr à Fajr, repli à minuit | RM-BUD-08, architecture 4.2 | PLT-2, TE-15, RAM-1 | Concorde ; un point manque (8.2, point 3). |
| « Ce chiffre me semble faux » ; interrupteur RM-KS-05 | cahier 7.8, RM-KS-05 | TE-16, PLT-6 | Concorde ; la surveillance manque (8.2, point 5). |
| Vue Report : l'app ne voit pas les chiffres, à l'heure, un mois | cahier 7.8, architecture 3.2 | TE-01 à TE-07 | Concorde ; deux formulations à ajuster (8.2, points 6 et 7). |
| Android : minutes par le service, `ACTION_SCREEN_OFF` sur 8 et 8.1, hors sauvegarde, 40 jours | architecture 3.3, RM-BUD-09, 16.2 | TE-20, TE-22 | Concorde. 40 jours est un jugement. |
| Identifiants : suffixes générés, `copyToTargetFolder: false`, Report en semaine 1 | architecture 3.2, R1 | TE-08 à TE-10 | Concorde ; un choix d'outillage manque (8.2, point 8). |
| Données d'usage jamais partagées, « budget utilisé » compris | cahier 7.8, 16.2, 20 | TE-14 | Concorde ; la clause d'objet principal manque (8.2, point 9). |
| Gratuité par prudence | cahier 19, 20 | TE-11, PLT-8 | Concorde avec la lecture corrigée de la règle 4.10. |
| Accès UE en V2 ; aucun appel à `activityData` | cahier 22, EX-BUD-06 | TE-12, TE-13 | Concorde ; raisons à compléter (8.3). |
| Pas de friction renforcée ; réserve d'urgence en V1.1 | cahier 22 | contre-examen, OBJ-10, OBJ-11 | Concorde pour la friction ; la réserve est un choix (8.2, point 4). |
| Budget gardé après l'Aïd | cahier 7.8 | OBJ-1, RAM-4 | Prudent ; l'extinction au retrait repose sur 2 études (8.2, point 15). |
| Rangs 11 et 12 de l'ordre de coupe ; Report de 6 à 8 jours | R7, D-17 | contre-examen de l'option Report | Concorde. |

### 8.2 Écarts et choix non étayés

1. **D-17 cite Allcott pour un budget plus doux que celui d'Allcott.** D-17 rappelle « environ 16 % de temps en moins ». Dans l'essai, la limite fermait l'app et ne se levait pas tout de suite dans la plupart des bras (OBJ-2). Le budget du cahier se prolonge sans limite après 2 minutes. Les preuves d'une limite douce sont plus faibles (OBJ-13, OBJ-14). Proposition : écrire dans D-17 que l'effet attendu est plus faible et incertain, et ne citer ni 16 % ni 22 min dans un texte public.
2. **« Resserrer tout de suite » a un coût sur iOS que l'architecture ne compte pas.** Changer le seuil d'une activité en cours oblige à rappeler `startMonitoring` sous le même nom : cela déclenche `intervalDidEnd`, ce que l'architecture 4.2 interdit, et remet le cumul à zéro, sauf avec `includesPastActivity` (TE-15). Il faut une nouvelle activité et une garde : une place de la réserve, qui passerait de 2 à 1, et 0,5 à 1 jour de travail. Le registre n'a pas de ligne pour cette règle. La garde de 15 min de « Prolonger » n'a pas non plus de ligne dans le tableau des activités : dire si elle prend la place des gardes de friction.
3. **`includesPastActivity` pour le budget : non tranché.** Avec, un budget armé à 6 h 47 compte l'usage depuis 6 h 00, donc une partie de l'usage d'avant Fajr (PLT-2). Sans, tout réarmement en cours de journée repart de zéro. L'architecture 4.2 décrit l'effet sans dire si le budget l'utilise.
4. **Jours dans le budget sur iOS : un compteur nourri par un signal invérifiable.** Le seuil peut se déclencher trop tôt, jusqu'à deux fois trop vite (PLT-6), et l'app ne peut pas le vérifier. Le contre-examen juge qu'un compteur automatique heurte l'esprit du cahier 4.3 (aucun signal technique ne marque un écart) et propose un compteur déclaratif ou confirmable sur iOS. Le cahier ne dit pas non plus si un jour levé par « Ce chiffre me semble faux » compte comme tenu. La réserve d'urgence, la parade la mieux étayée contre la réaction du lendemain (OBJ-10, OBJ-11), est reportée en V1.1 (cahier 22) : c'est un choix, pas une conclusion de la recherche.
5. **Surveillance du budget absente du cahier 18.** RM-KS-05 existe, mais le cahier 18 n'a pas de ligne « Fausses alertes budget », ne cite pas le budget parmi les interrupteurs, et aucun seuil n'est fixé (l'équivalent de RM-TUN-06, 20 %). Les fausses alertes sont comptées sur l'appareil : seuls les testeurs de la bêta peuvent les remonter.
6. **Totaux par fenêtre sur iOS : « ≈ » sous-estime l'erreur.** Pour Maghrib à Isha le 19/02/2027, 69 min réelles sont mesurées sur 2 h, soit jusqu'à environ 50 min hors fenêtre (TE-02). Proposition : afficher sur iOS une plage horaire (« entre 18 h et 20 h ») ou pas de total par fenêtre. La même limite touche la ligne de base « sur ses fenêtres à risque » du cahier 7.2.
7. **« Le rapport ne montre que les jours qui suivent l'autorisation » est affirmé, pas vérifié.** Seule la citation « up to a month ... from that date onward » est sourcée ; l'absence d'historique antérieur repose sur un développeur (TE-07). La conséquence pratique ne change pas : pendant les 7 premiers jours d'autorisation, la ligne de base iOS se recopie depuis Réglages. Le cahier 7.8 met les deux voies au même rang : préciser que Réglages est la voie par défaut au début.
8. **La façon de générer la cible Report n'est pas décidée.** `react-native-device-activity` et son fork n'ont pas de type Report (TE-08). Il faut un plugin maison qui reprend le code MIT d'`expo-screen-time`, ou un second plugin de cibles (double lecture de `./targets` possible, NON VÉRIFIÉ). AGENTS.md (section 3) fixe la bibliothèque : c'est une décision d'architecture pour le décideur. Ajouter les risques de l'envoi signé (`NSExtensionPrincipalClass`, erreur 3002) et de l'orthographe du point d'extension (TE-01, TE-10).
9. **Conformité Apple : deux points manquent au cahier 20.** (a) Règle 2.5.1 : la description de l'App Store doit mentionner l'intégration Temps d'écran (TE-11). (b) DPLA 3.3.3(P) : la demande d'autorisation et la fiche doivent présenter Deen4parents d'abord comme un outil de gestion de son propre usage du téléphone (TE-14). R1, parade 2, va dans ce sens sans le dire.
10. **R2, parade 5 : la vérification `otool -L` est mal décrite.** Le risque ne porte pas sur un « cadre privé ». Selon une hypothèse NON VÉRIFIÉE, il porte sur un widget ou un framework dynamique qui lie FamilyControls, ManagedSettings ou DeviceActivity sans autorisation (TE-11).
11. **Report en mise à jour « vers le 25 janvier » : à ne pas compter pour la ligne de base.** Avec des examens de 1 à 7 semaines (R2) et des blocages 2.5.1 de deux semaines ou plus, une mise à jour soumise vers le 25 janvier peut ne pas être en ligne à J-3, vers le 5 février. R1 (parade 5) et R7 (rang 12) devraient dire « soumise vers le 25 janvier », et la ligne de base passer par Réglages.
12. **L'usage d'un autre appareil peut consommer le budget de l'iPhone.** Ni l'architecture 4.2 (« Seuils peu fiables ») ni le plan de test (4.5) ne citent le Mac (TE-17). Le filtre de la vue doit utiliser `users: .all`, et un filtre `.iPhone` garde tous les iPhone du compte (TE-03). Ajouter au plan de test un iPhone couplé à un Mac sous macOS 27, partage entre appareils activé.
13. **Données corrompues affichées telles quelles.** Des tickets décrivent des centaines d'heures sur des sites web (TE-16). La vue Report les afficherait sans que l'app le sache. À prévoir dans la FAQ et le plan de test, avec les rapports vierges (TE-06).
14. **Guide « Ajouter une limite du téléphone » : à écrire honnêtement.** Sur iOS 26, une limite s'ignore par défaut ; seul un code confié à un proche la rend bloquante (mode Gardien, cahier 5.10). Sur iOS 27, l'usage des Temps alloués par un adulte pour lui-même est incertain (TE-18). Sur Android, les minuteurs se désactivent dans les Réglages. Valeur attendue : faible à moyenne sans gardien.
15. **« Les effets de ce type d'outil s'éteignent quand on le retire » (cahier 7.8, Après l'Aïd).** Raisonnable, mais repose sur une analyse préliminaire de 2 études (OBJ-1). Garder comme motif de prudence, pas comme fait établi dans un texte destiné à l'utilisateur.

### 8.3 Corrections proposées aux autres fichiers (non appliquées)

- **`recherche/plateforme-ios.md`.** 1.3 : « une seule app par appareil » est confirmé par Apple ; ajouter appareil et compte de l'UE, développement possible partout, rien de changé dans le SDK 27.0. Section 2 et liste d'actions : remplacer `.Monitor` et « `.Report` si besoin » par les suffixes réels et « Report : oui ». 5.1 : FB18061981 « fix attempt » rapporté par un développeur, bug encore vu en 26.5.2 et 26.6 ; ajouter les tickets de seuils jamais déclenchés et FB25576930 (Mac). 10 : lecture seule de l'App Group, voulue par Apple ; heure ; un mois. 17 : aucune cible Report dans `react-native-device-activity` ; `expo-screen-time` 0.4.0.
- **`recherche/sci-numerique.md`.** C3 : avertissements, délais tirés au sort, report de 12 min par jour, « limit tightness » de 53 min, note Hamilton (24 min, 17 %) ; nuancer « réduit durablement ». C4 et C15 : durée moyenne de 22,57 jours (pas une médiane de 21 jours), 7 études sur 35 avec groupe contrôle, retour au niveau de référence sur 2 études. C6 : la piste de -10 à -20 % est [SECONDAIRE, PsyPost]. C10 : Cloudflare [SECONDAIRE] et Faris. C12 : séparer le rappel seul de la limite avec interruption (Wellspent) ; ajouter Dekker, Sumter et Baumgartner (2026).
- **Cahier 22, ligne « Données réelles de temps d'écran (UE) ».** Ajouter : appareil et compte de l'UE seulement, perte hors UE (Omra), clause 3.3.3(P), domaines visités pouvant relever de l'article 9 (AIPD).

---

## 9. Questions ouvertes

**Décisions (D-17, avant le 18 décembre)**
1. Suggestion à -20 %, à -10 %, ou aucune ?
2. Attente avant « Prolonger » : 2 min (proposé) ou autre ? La seule donnée publique est un résumé (OBJ-4).
3. Jours dans le budget sur iOS : comptés automatiquement, ou confirmés par l'utilisateur ? Un jour levé par « Ce chiffre me semble faux » compte-t-il comme tenu ?
4. Réserve d'urgence annoncée à l'avance dès la V1, ou en V1.1 comme prévu ?
5. Génération de la cible Report : plugin maison à partir d'`expo-screen-time`, ou second plugin de cibles ?
6. « Budget utilisé » dans le groupe d'apps (choix actuel) ou dans le stockage privé de l'app ? Revue humaine prévue (architecture 4.1).
7. Seuil d'alerte pour basculer RM-KS-05, comme RM-TUN-06 pour l'invitation tunnel ?

**Vérifications techniques (prototype)**
8. `DeviceActivityCenter` accepte-t-il un planning de Fajr à Fajr qui traverse minuit (environ 24 h) ? Combien d'événements une activité peut-elle porter ?
9. Seuils fantômes et sur-comptage sur iOS 27.x ? À mesurer par version, avec le taux de « Ce chiffre me semble faux ».
10. La vue Report s'affiche-t-elle de façon fiable en TestFlight sur 26.x et 27.x ? L'envoi signé passe-t-il validation et installation (erreur 3002) ?
11. Rétention exacte du rapport, et existence d'un historique antérieur à l'autorisation ?
12. Faut-il conseiller de couper le partage entre appareils ?
13. Android 8 et 9, Xiaomi, Tecno : les événements de pause arrivent-ils de façon fiable à l'extinction de l'écran ?
14. Combien de jours `queryUsageStats` garde-t-il pour une ligne de base dès l'installation ?
15. Google Play exige-t-il en 2026 une déclaration pour `PACKAGE_USAGE_STATS` ?

**Stores et contrat**
16. Les Temps alloués d'iOS 27 sont-ils ouverts à un adulte pour lui-même, et bloquants une fois atteints ?
17. Pour une V2 dans l'UE : approbation distincte d'`app-and-website-usage`, consentement tout ou rien, application de 3.3.3(P) aux données d'`activityData` ? À poser lors d'un rendez-vous App Review de 30 minutes.
18. Si une autre app prend l'accès UE et que notre statut repasse à `.notDetermined`, les boucliers déjà posés sont-ils levés ? À tester sur un appareil de l'UE avant toute V2.

**Validation**
19. Référent religieux : suivre les minutes passées sur les apps, si le suivi reste privé et masquable ? Le risque d'un partage relève-t-il du sitr plutôt que du riya' ?
20. Addictologue : le texte du budget utilisé et l'absence de message le lendemain suffisent-ils face à la réaction décrite par Hendershot ?
21. 16 et 17 ans : la note Hamilton juge l'engagement moins pertinent chez les adolescents. Faut-il un réglage différent ?

---

## 10. Sources

Les liens de chaque constat sont donnés aux sections 3 à 7. Cette liste les regroupe par nature.

- **Apple, documentation [LU]** : DeviceActivityReport, DeviceActivityFilter (segment horaire, ActivitySegment), DeviceActivityEvent, includesPastActivity, DeviceActivityCenter et excessiveActivities, DeviceActivitySchedule.warningTime, demande d'autorisation Family Controls, Configurer Family Controls (Xcode), approvedWithDataAccess, FamilyActivityData, activityData(filteredBy:using:), autorisation app-and-website-usage, openSettingsURLString, SensitiveContentAnalysis.
- **Apple, règles et contrat [LU]** : App Review Guidelines (16/10/2026), DPLA (29/10/2026).
- **Apple, assistance [LU]** : Temps d'écran pour soi (iOS 27), limites d'apps (iOS 26), Horaires et Temps alloués (iOS 27).
- **Forums d'Apple [LU], témoignages** : 710909, 718683, 730624, 737355, 750698, 796329, 809410, 809823, 817516, 818297, 819997, 821625, 823431, 837242, 838802, 840907, 856132, 857037, 857674, 858509.
- **Android et Google [LU]** : UsageStatsManager, UsageEvents.Event, Manifest.permission, changements d'Android 17, source AOSP de UsageStatsManager, aide Play (autorisations, données utilisateur, Sécurité des données).
- **Paquets npm [LU]** : react-native-device-activity 0.6.1, @bacons/apple-targets 5.0.0, expo-screen-time 0.4.0.
- **Science [LU]** : Allcott et al. (NBER w28936), note Hamilton (juin 2026), Monge Roffarello et De Russis (2023), Epton et al., essai sur la marche (PMC5372290), Hendershot et al. et Tomiyama et al., Wellspent (JMIR mHealth 2026, TU Delft), MyTime, Chalmers (IMWUT 2023), Etkin, Parry et al. (2021), Dekker, Sumter et Baumgartner (2026), Faris (2020), communiqué de l'APS (août 2026).
- **Science [RÉSUMÉ]** : Zimmermann et Sobolev (2023), thèse de la British Library (FB-1), méta-analyse de l'auto-suivi (PubMed 19916637), Harkin et al., objectif en fourchette (JCR), cadrage des choix (Journal of Risk and Uncertainty, 1999), arXiv 2509.21860, résumé du programme de l'AEA (janvier 2023).
- **[SECONDAIRE]** : PsyPost, 9to5Mac (juin et septembre 2026), Habit Doom, Cloudflare (2022), sondage Üsküdar, Adjust (METAP 2025), UCLA Anderson Review (pour Sharif et Shu).
- **Non lus (NON VÉRIFIÉ)** : page GitHub de Siddhu7007 ; forums 804107 et 844541 ; issue des fils 809227, 812380, 812661 et 800227 ; ticket Google 118564471 ; article primaire de Sharif et Shu ; article sous presse sur les plafonds (APS) ; page d'Adjust (erreur 429).
- **Fichiers du dossier cités par les lots** : `cahier-des-charges.md`, `architecture.md`, `registre-des-modeles.md`, `decisions.md`, `risques.md`, `recherche/plateforme-ios.md`, `recherche/plateforme-android-stack.md`, `recherche/sci-numerique.md`, `recherche/sci-habitudes-pedagogie.md`, `recherche/islam-psycho.md`.

**Limites de cette recherche.**
- Aucun test sur appareil : seuils, réarmement à Fajr, rendu de la vue Report et minutes Android restent à mesurer en prototype.
- Les forums d'Apple sont des témoignages, rarement confirmés par Apple.
- La science porte sur de petits échantillons ou des domaines voisins (marche, alcool, alimentation) ; les extrapolations sont signalées.
- Règles, contrat et pages d'assistance changent vite : relire les points marqués [LU] avant la soumission du 8 janvier.
