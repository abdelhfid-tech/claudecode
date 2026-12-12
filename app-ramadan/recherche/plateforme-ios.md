# Faisabilité technique iOS : blocage d'apps, bouton STOP, détection de « tunnel »

*État au 4 décembre 2026. Rapport de recherche pour le cahier des charges. Lancement visé avant le Ramadan 2027 (vers le 8 février 2027, soit environ 9 semaines).*

> **Mise à jour.** Certains passages sont dépassés ou à nuancer. La liste et les corrections sont dans `recherche/temps-ecran-objectifs.md`, section 8.3. En cas d'écart, ce rapport-là et le cahier des charges priment.

Conventions. **[Doc Apple]** = lu dans la documentation officielle (pages `.md` de developer.apple.com, consultées le 4/12/2026). **[Forum]** = témoignage de développeur, donc anecdotique. **[Mémoire]** = connaissance antérieure non revérifiée pendant cette recherche. **NON VÉRIFIÉ** = je n'ai trouvé aucune source fiable.

---

## Résumé exécutif

1. **Faisable.** Bloquer des apps à l'heure des prières et jusqu'à ce que l'utilisateur valide sa prière est faisable avec l'API Screen Time (FamilyControls, ManagedSettings, DeviceActivity) et une autorisation « individuelle » (iOS 16 et plus). Une dizaine de concurrents le font déjà.
2. **Goulot n°1 : l'entitlement Family Controls (Distribution).** Il faut une demande **par bundle ID** (l'app plus chaque extension), et les délais observés vont de 1 jour à plus de 2 mois. **Sans cet entitlement, ni TestFlight ni l'App Store.** Il faut le demander cette semaine.
3. **Goulot n°2 : la revue App Store.** Apple annonce 50 % des soumissions examinées en moins de 24 h et 90 % en moins de 48 h. En octobre et novembre 2026, les forums signalent pourtant des attentes de 2 à 7 semaines, parfois plus. La marge de calendrier est très faible.
4. **Le bouton STOP est faisable sans ouvrir l'app** depuis le Centre de contrôle, l'écran verrouillé, le bouton Action, l'Apple Watch (watchOS 26), une Live Activity ou Back Tap, grâce aux App Intents. En revanche, **iOS ne dit jamais quelle app est au premier plan** : STOP ne peut bloquer qu'une liste choisie à l'avance.
5. **Aucune « détection de tunnel » automatique fiable.** Il n'y a ni accès au défilement, ni à l'app active, ni au contenu de l'écran. Le seul signal est un **seuil de temps cumulé** par app ou catégorie (DeviceActivityEvent). Ce seuil est bogué sur iOS 26 : il se déclenche parfois sans usage réel (bug reconnu par Apple, non corrigé de façon certaine).
6. **Nouveautés utiles.** Depuis iOS 26.4, le bouclier peut proposer un sous-menu de 3 choix. Depuis iOS 26.5, **le bouclier peut ouvrir l'app** (`openParentalControlsApp`). AlarmKit (iOS 26) sonne malgré le mode silencieux et Concentration, ce qui convient à l'adhan et au suhur. iOS 27 (sorti le 14/09/2026) n'ajoute aucune API Screen Time.
7. **Contournement inévitable.** En autorisation individuelle, l'utilisateur peut toujours révoquer l'accès ou supprimer l'app. Depuis iOS 26.4, la révocation peut être protégée par le **code Temps d'écran**, si l'utilisateur en définit un (source tierce). Une parade honnête : confier ce code à un proche.
8. **Piège de monétisation.** La règle App Review **4.10 interdit de monétiser les « Screen Time APIs »**. Le blocage doit rester gratuit. La partie payante doit porter sur une valeur propre (programme de 30 jours, contenus).

---

## 0. Contexte de version : ce n'est plus « iOS 18 / iOS 26 » mais « iOS 26 / iOS 27 »

**Énoncé.** iOS 27 est sorti le 14 septembre 2026. Fin novembre 2026, il équipe environ 61 % des appareils mesurés par TelemetryDeck, contre 32 % pour iOS 26 et 5,4 % pour iOS 18. StatCounter, qui mesure le trafic web, donne environ 35 % pour iOS 27 et 26,8 % pour iOS 26.6.
- Preuve : [AppleInsider, « iOS 27 arrives on September 14 »](https://appleinsider.com/articles/26/09/09/ios-27-arrives-on-september-14-heres-what-youll-get) ; [TelemetryDeck](https://telemetrydeck.com/survey/apple/iOS/majorSystemVersions/) ; [StatCounter](https://gs.statcounter.com/ios-version-market-share/).
- Un développeur a revérifié le SDK iOS 27.0 et conclut que « *adds no new, deprecated or renamed APIs in FamilyControls* » (ni dans ManagedSettings et DeviceActivity). Toutes les nouveautés récentes datent d'iOS 26.4 et 26.5. Source : [Siddhu7007, screen-time-api-agent-skill v1.1.0](https://github.com/Siddhu7007/screen-time-api-agent-skill/releases/tag/v1.1.0).
- Un éditeur concurrent écrit que les nouveautés Screen Time d'iOS 27 visent surtout les comptes enfants (Time Allowances, Ask to Browse) et que « *Third-party apps continue to work normally on iOS 27* » : [Habit Doom, juillet 2026](https://habitdoom.com/blog/ios-27-screen-time-changes).
- **Confiance** : élevée pour la date de sortie, moyenne pour les parts de marché (sources tierces) et pour « aucune nouvelle API » (vérification d'un tiers, cohérente avec les pages Apple consultées).
- **Implication.** Il faut tester sur iOS 26.x et 27.x en priorité, iOS 18 en second. Version minimale : **iOS 18** avec des fonctions conditionnelles (`if #available`), ou **iOS 26** pour simplifier, ce qui perd environ 5 à 7 % du parc. C'est une décision produit à prendre (voir les questions ouvertes).

---

## 1. Les trois frameworks Screen Time et l'autorisation individuelle

### Constat 1.1 : architecture
**Énoncé.** Screen Time repose sur trois frameworks :
- **FamilyControls** : autorisation et sélecteur d'apps `FamilyActivityPicker`, qui renvoie des *tokens* opaques et non des noms d'apps.
- **ManagedSettings** : appliquer des restrictions (bouclier ou *shield*, filtre web, interdiction de supprimer des apps, etc.) via `ManagedSettingsStore`.
- **DeviceActivity** : planifier des fenêtres horaires et des seuils d'usage, avec une extension `DeviceActivityMonitor` réveillée par le système.

Les extensions possibles sont *Device Activity Monitor*, *Device Activity Report*, *Shield Action* et *Shield Configuration*. L'app et ses extensions sont des **processus séparés** qui communiquent par un App Group (UserDefaults partagés).
- Preuve : [Doc Apple, Requesting the Family Controls entitlement](https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement) ; [Doc Apple, ManagedSettingsStore](https://developer.apple.com/documentation/managedsettings/managedsettingsstore) ; [Doc Apple, DeviceActivity](https://developer.apple.com/documentation/deviceactivity). Les processus séparés et l'impossibilité de partager une base SwiftData ou Core Data viennent de [Habit Doom](https://habitdoom.com/blog/apple-screen-time-api-guide).
- **Confiance** : élevée.
- **Implication.** L'architecture minimale compte **4 cibles** : app, Monitor, ShieldConfiguration, ShieldAction. Une 5e s'ajoute si l'on affiche des statistiques (Report). L'état partagé passe par l'App Group et doit être **validé avant toute écriture** : un décodage raté suivi d'une écriture vide peut effacer la configuration de blocage, selon Habit Doom.

### Constat 1.2 : autorisation individuelle
**Énoncé.** `requestAuthorization(for: .individual)` est disponible depuis iOS 16. L'utilisateur s'autorise lui-même par Face ID ou Touch ID. Apple précise : « *the system removes any restrictions that prevent the user from bypassing parental controls so the user can delete an authorized app or sign out of iCloud as needed.* » À l'inverse, en autorisation `.child`, un parent doit valider et l'enfant ne peut ni supprimer l'app ni se déconnecter d'iCloud.
- Preuve : [Doc Apple, requestAuthorization(for:)](https://developer.apple.com/documentation/familycontrols/authorizationcenter/requestauthorization(for:)) ; [Doc Apple, FamilyControls (vue d'ensemble)](https://developer.apple.com/documentation/familycontrols).
- **Confiance** : élevée.
- **Implication.** Le contrat est un **engagement volontaire**, pas une contrainte. Le produit doit être conçu pour un utilisateur qui *veut* être aidé, et assumer qu'il peut tout désactiver (voir section 9). Rien dans la communication ne doit laisser croire que l'app est « inviolable ».

### Constat 1.3 : statut `approvedWithDataAccess` (iOS 26.4, UE uniquement)
**Énoncé.** Depuis iOS 26.4, un nouveau statut `approvedWithDataAccess` et la classe `FamilyActivityData` donnent accès aux identifiants réels des apps installées, aux domaines visités et aux catégories. `DeviceActivityData.activityData(filteredBy:using:)` permet d'**exporter** les données d'usage. Apple précise : « *Customer installations of your app can only use the method on devices located in the EU that are signed in with an Apple Account with an EU country or region.* » Il faut en plus l'entitlement `com.apple.developer.family-controls.app-and-website-usage`.
- Preuve : [Doc Apple, FamilyActivityData](https://developer.apple.com/documentation/familycontrols/familyactivitydata) ; [Doc Apple, activityData(filteredBy:using:)](https://developer.apple.com/documentation/deviceactivity/deviceactivitydata/activitydata(filteredby:using:)) ; [Doc Apple, entitlement app-and-website-usage](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.family-controls.app-and-website-usage).
- **Confiance** : élevée sur l'existence et la restriction à l'UE. **NON VÉRIFIÉ** : faut-il une demande d'approbation pour cet entitlement ? Comment le consentement est-il présenté ? Une source tierce affirme qu'une seule app par appareil peut détenir cet accès ([Siddhu7007](https://github.com/Siddhu7007/screen-time-api-agent-skill/releases/tag/v1.1.0)).
- **Implication.** Pour des utilisateurs **en France ou ailleurs dans l'UE** sur iOS ≥ 26.4, des statistiques réelles et exportables (« carte de progrès » partageable) deviennent **possibles en théorie**. C'est trop incertain pour le MVP de 9 semaines : à garder comme piste v2, à prototyper seulement si l'équipe a de la marge.

---

## 2. Entitlement Family Controls (Distribution) : procédure et délais RÉELS

### Constat 2.1 : procédure officielle
**Énoncé.** C'est le **titulaire du compte développeur** (Account Holder) qui doit faire la demande, via le [formulaire Family Controls distribution](https://developer.apple.com/contact/request/family-controls-distribution) ou l'onglet *Capability Requests* de Certificates, Identifiers & Profiles. Apple écrit : « *If your app includes a Screen Time API app extension such as Device Activity Monitor, Device Activity Report, Shield Action, or Shield Configuration, submit the same request for the extension.* » Une fois la demande approuvée, la capability apparaît « Assigned ». Il faut alors vérifier que *Provisioning Support* couvre bien Development, Ad Hoc et App Store. La documentation Xcode ajoute : « *When you submit your app to TestFlight and the App Store, request permission…* »
- Preuve : [Doc Apple, Requesting the Family Controls entitlement](https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement) ; [Doc Apple, Configuring Family Controls](https://developer.apple.com/documentation/xcode/configuring-family-controls).
- **Confiance** : élevée.
- **Implication.** Il faut créer **tout de suite** tous les bundle IDs définitifs : `app`, `.Monitor`, `.ShieldConfiguration`, `.ShieldAction`, et `.Report` si besoin. Il faut ensuite **une demande par bundle ID**. Un changement de bundle ID après coup relance la procédure ([Forum 804107](https://developer.apple.com/forums/thread/804107)). Attention à la casse : un forum signale un blocage dû à une différence de casse ([Forum 819979](https://developer.apple.com/forums/thread/819979)).

### Constat 2.2 : délais observés
**Énoncé.** Apple ne publie **aucun délai**. Les forums rapportent :
- approbations **en 1 à quelques jours** ([Forum 812332](https://developer.apple.com/forums/thread/812332) : « *both were approved within a few days* ») ;
- **3 à 5 semaines** ([Forum 744094 « 4+ weeks »](https://developer.apple.com/forums/thread/744094), [Forum 725036 « 3+ weeks »](https://developer.apple.com/forums/thread/725036)) ;
- **près d'un mois sans réponse** (demande du 21/04/2026, [Forum 827181](https://developer.apple.com/forums/thread/827181)) ;
- des **extensions bloquées en « Submitted »** alors que l'app principale est approuvée ([Forum 774455](https://developer.apple.com/forums/thread/774455), [809208](https://developer.apple.com/forums/thread/809208), [824192](https://developer.apple.com/forums/thread/824192)).

La seule réponse d'Apple (DTS) est : « *Please file a code-level support ticket with your team ID* ».
- **Confiance** : moyenne. Les témoignages sont anecdotiques et biaisés vers les problèmes, mais nombreux et cohérents.
- **Implication.** Il faut compter **2 à 4 semaines** et prévoir le pire (plus de 6 semaines, surtout avec les fêtes de fin d'année). La demande doit être **détaillée** (usage individuel, prière, bien-être, captures de maquettes). En l'absence de réponse après 10 jours, ouvrir un ticket DTS. **Tant que l'entitlement manque, pas de TestFlight** : seuls des builds de développement installés depuis Xcode sont possibles. Le dépôt react-native-device-activity le confirme : « *Until all approvals are granted, you are limited to local Xcode development builds* » ([GitHub kingstinct](https://github.com/kingstinct/react-native-device-activity)). Une **bêta publique virale avant le Ramadan dépend donc entièrement de cet entitlement**.

---

## 3. Le bouclier (shield) : ce qu'il peut afficher et faire

### Constat 3.1 : contenu du bouclier
**Énoncé.** `ShieldConfiguration` (iOS 15 et plus) permet de régler : le flou d'arrière-plan, la couleur de fond, l'icône, le titre, le sous-titre, le libellé et la couleur du bouton principal, et le libellé d'un bouton secondaire. **Depuis iOS 26.4**, `secondaryButtonSubmenuItems` ajoute un sous-menu de **3 éléments au maximum**, gérés par `ShieldAction.first/second/thirdSecondarySubmenuItemPressed` ; le système ajoute un bouton Annuler. Aucune vue SwiftUI libre n'est possible : seulement ces champs.
- Preuve : [Doc Apple, ShieldConfiguration](https://developer.apple.com/documentation/managedsettingsui/shieldconfiguration) ; [Doc Apple, secondaryButtonSubmenuItems](https://developer.apple.com/documentation/managedsettingsui/shieldconfiguration/secondarybuttonsubmenuitems) ; [Doc Apple, ShieldAction](https://developer.apple.com/documentation/managedsettings/shieldaction).
- **Confiance** : élevée.
- **Implication.** Le bouclier « prière » peut afficher par exemple : « Il est l'heure de Dhuhr. Ta fenêtre reprend après la prière ». Le sous-menu à 3 choix (iOS ≥ 26.4) peut proposer « J'ai prié », « Je prie maintenant », « Urgence ». Le texte peut varier en lisant l'App Group (heure, prière, compteur), mais il reste **sobre et statique** : l'animation ou la respiration guidée se fait dans l'app.

### Constat 3.2 : ouvrir l'app depuis le bouclier
**Énoncé.** `ShieldActionResponse` propose `close`, `defer`, `none` et, **depuis iOS 26.5 seulement**, `openParentalControlsApp` : « *open your parental controls app that is responsible for shielding the application* ». Avant iOS 26.5, Apple DTS indiquait qu'aucune API ne permettait au bouclier d'ouvrir l'app parente. L'astuce `NSExtensionContext.open(url)` ne fait que fermer le bouclier. Le contournement courant consiste à **poster une notification locale** depuis l'extension : un toucher sur la notification ouvre l'app.
- Preuve : [Doc Apple, openParentalControlsApp (iOS 26.5+)](https://developer.apple.com/documentation/managedsettings/shieldactionresponse/openparentalcontrolsapp) ; [DEV, « The iOS Screen Time API in 2026 »](https://dev.to/twillywill/the-ios-screen-time-api-in-2026-what-apples-docs-dont-tell-you-151e) ; [PR GitHub crashcards](https://github.com/AdvayMonga/crashcards/pull/22).
- **Confiance** : élevée pour l'API 26.5. Moyenne pour le contournement par notification : il échoue si l'utilisateur a désactivé les notifications.
- **Implication.** Le bouton « Valider ma prière » ou « STOP » du bouclier ouvre directement l'app sur iOS ≥ 26.5, soit la majorité du parc fin 2026. Sur iOS < 26.5, on utilise la notification locale. On **ne peut pas renvoyer l'utilisateur vers l'app bloquée** : seulement vers notre app.

---

## 4. Limites dures de l'API

### Constat 4.1 : les plafonds documentés
**Énoncé.**
- **20 activités** surveillées simultanément au maximum par l'app et ses extensions : « *The maximum number of activities that can be monitored at one time by an app and its extensions is twenty.* »
- Intervalle **minimum de 15 minutes** : « *The minimum interval length for monitoring device activity is fifteen minutes.* »
- **50 tokens d'apps** par bouclier : « *Your app can shield up to 50 application tokens at once.* » Au-delà, **aucune erreur** n'est levée et rien n'est bloqué ([Forum 733361](https://developer.apple.com/forums/thread/733361)).
- Une limite de 50 domaines par liste du filtre web est signalée par la bibliothèque react-native-device-activity. Un intervalle maximal d'**une semaine** est signalé par une source tierce (**NON VÉRIFIÉ** chez Apple).
- Preuve : [Doc Apple, excessiveActivities](https://developer.apple.com/documentation/deviceactivity/deviceactivitycenter/monitoringerror/excessiveactivities) ; [Doc Apple, intervalTooShort](https://developer.apple.com/documentation/deviceactivity/deviceactivitycenter/monitoringerror/intervaltooshort) ; [Doc Apple, ShieldSettings.applications](https://developer.apple.com/documentation/managedsettings/shieldsettings/applications-swift.property).
- **Confiance** : élevée (documentation Apple).
- **Implication.** Pour bloquer « tout sauf l'essentiel », utiliser les **catégories** (`applicationCategories` avec `.all(except:)`) plutôt que des listes d'apps. Plafonner la sélection d'apps à 50 dans l'interface. Les 5 fenêtres de prière du jour et les 5 du lendemain font 10 activités, ce qui laisse 10 slots pour les seuils et les sessions STOP.

### Constat 4.2 : catégories et web
**Énoncé.** Choisir une catégorie dans le sélecteur renvoie un **token de catégorie**, pas la liste des apps qu'elle contient. Les apps « Toujours autorisées » dans Temps d'écran ne sont jamais couvertes par un blocage par catégorie. Il faut aussi bloquer `webDomains` : sinon, « *users can access Instagram through Safari* ».
- Preuve : [Forum 727230](https://developer.apple.com/forums/thread/727230), [Forum 729891](https://developer.apple.com/forums/thread/729891) ; [Habit Doom](https://habitdoom.com/blog/apple-screen-time-api-guide) ; [DEV twillywill](https://dev.to/twillywill/the-ios-screen-time-api-in-2026-what-apples-docs-dont-tell-you-151e).
- **Confiance** : moyenne (forums concordants).
- **Implication.** Le parcours d'accueil doit proposer de bloquer à la fois les **apps et les sites** des réseaux sociaux, et prévenir que les apps « toujours autorisées » échappent au blocage.

---

## 5. Fiabilité des seuils d'usage (DeviceActivityEvent) et bugs par version

### Constat 5.1 : déclenchements fantômes sur iOS 26 (bug reconnu par Apple)
**Énoncé.** Sur iOS 26.x, `eventDidReachThreshold` se déclenche **sans usage réel** (0 minute dans Temps d'écran). Cela arrive souvent à la première prise en main du matin ou **pendant la charge**. Les signalements couvrent 26.0 (bêta 1), 26.2, 26.3, 26.4 final, et encore 26.5.2. La réponse d'Apple (DTS) est : « *This is a known issue that is currently being investigated.* » Le bug touche aussi les limites d'apps natives d'Apple. Des tickets Feedback existent : FB18061981, FB18927456, FB21267341, FB21450954. En août 2026, un développeur décrit encore le problème sur 26.x et un **sur-comptage sur iOS 18.x** : un seuil de 10 minutes atteint après environ 5 minutes d'usage réel.
- Preuve : [Forum 809410](https://developer.apple.com/forums/thread/809410) ; [Forum 814559](https://developer.apple.com/forums/thread/814559) ; [Forum 811305](https://developer.apple.com/forums/thread/811305) ; [Forum 840907](https://developer.apple.com/forums/thread/840907) ; [Forum 793747](https://developer.apple.com/forums/thread/793747).
- **Confiance** : élevée sur l'existence du bug. Le statut sur iOS 27 est **NON VÉRIFIÉ**.
- **Implication.** **Ne jamais punir automatiquement sur un seuil.** Un seuil doit déclencher une *invitation* (notification « Tu es peut-être dans un tunnel ? ») et non un blocage dur ou un échec de la série. Il faut aussi des **garde-fous côté app** :
  - vérifier l'heure locale et l'heure d'armement (tolérance de 5 s) ;
  - ignorer les rafales de seuils déclenchés en moins de 3 s ;
  - réarmer le moniteur.
  C'est ce que décrit [DEV twillywill](https://dev.to/twillywill/the-ios-screen-time-api-in-2026-what-apples-docs-dont-tell-you-151e).

### Constat 5.2 : autres comportements surprenants
**Énoncé.**
- `stopMonitoring`, ou `startMonitoring` sur un nom d'activité déjà actif, **déclenche `intervalDidEnd`**. Cela peut rebloquer ou débloquer au mauvais moment.
- Un planning non répétitif qui commence « maintenant » est reporté au lendemain.
- Les composantes complètes année, mois et jour rendent les rappels peu fiables.
- Au-delà d'environ 45 minutes, la planification devient peu fiable, selon un éditeur : règle empirique non documentée.
- Une tâche async peut être suspendue en cours de route : il ne faut jamais se fier à un simple booléen « débloqué ».
- Preuve : [DEV twillywill](https://dev.to/twillywill/the-ios-screen-time-api-in-2026-what-apples-docs-dont-tell-you-151e) ; [Habit Doom](https://habitdoom.com/blog/apple-screen-time-api-guide) ; [Forum 724804](https://developer.apple.com/forums/thread/724804).
- **Confiance** : moyenne (observations de développeurs).
- **Implication.** Prévoir un **module « moteur de planification »** isolé, testé sur appareils réels, avec des noms d'activités tournants et des horodatages de garde. C'est le composant le plus risqué techniquement.

---

## 6. Planifier des horaires de prière qui changent chaque jour

**Énoncé.**
- `DeviceActivitySchedule` utilise des `DateComponents` (heure, minute) avec un `repeats` optionnel et un `warningTime`.
- Un nom d'activité ne porte **qu'un seul planning** : le dernier écrase le précédent.
- Les horaires de prière bougent d'environ 1 à 2 minutes par jour, donc un planning répétitif ne convient pas.
- La stratégie usuelle consiste à créer **une activité par fenêtre et par jour** (`fajr-2027-02-10`, etc.), avec `repeats: false`, sur un horizon glissant de 24 à 48 h. On replanifie depuis l'app (à chaque ouverture) et depuis l'extension Monitor (dans `intervalDidStart` ou `intervalDidEnd`).
- **Le bouclier persiste** tant que l'app ne le retire pas : les réglages ManagedSettings restent en place jusqu'à leur remise à `nil`. On peut donc poser le bouclier à l'adhan (`intervalDidStart`) et ne le lever qu'à la validation de la prière.
- La fenêtre Isha → Fajr traverse minuit. Des comportements délicats autour de minuit sont signalés (**NON VÉRIFIÉ** en détail) : il vaut mieux la découper en deux.
- Preuve : [Doc Apple, DeviceActivitySchedule](https://developer.apple.com/documentation/deviceactivity/deviceactivityschedule) ; [Forum 724804](https://developer.apple.com/forums/thread/724804) ; [Forum 783153](https://developer.apple.com/forums/thread/783153).
- **Confiance** : moyenne. Le mécanisme est documenté, mais la robustesse dépend de tests réels.
- **Implication.** C'est cohérent avec le concept : **la « fenêtre entre deux prières » correspond exactement à un intervalle DeviceActivity**. Il faut planifier au moins 48 h d'avance (au cas où l'app n'est pas ouverte), et prévoir un mode dégradé si l'extension n'est pas réveillée : notification de rappel. Le calcul des horaires (méthode, madhhab pour Asr, latitude élevée) se fait **sur l'appareil**.

---

## 7. `denyAppRemoval` et autres réglages en autorisation individuelle

### Constat 7.1 : `denyAppRemoval` n'offre aucune garantie
**Énoncé.** `ApplicationSettings.denyAppRemoval` est décrit comme un « *Boolean value that indicates whether to prevent the user from removing applications* ». En autorisation individuelle, la révocation reste possible à tout moment. Apple écrit : « *After you revoke authorization… the system no longer enforces restrictions, such as preventing the user from deleting your app.* » Une réponse sur les forums précise : « *application.denyAppRemoval isn't guaranteed to prevent your app from being deleted with .individual authorization* ». Des bugs sont signalés : réglages `denyAppRemoval` et `denyAppInstallation` « coincés » après la désinstallation ([Forum 818905](https://developer.apple.com/forums/thread/818905)), et **bouclier toujours actif après la désinstallation**, ce qui a valu à un développeur d'être accusé de « malware » ([Forum 802242](https://developer.apple.com/forums/thread/802242)).
- Preuve : [Doc Apple, ApplicationSettings](https://developer.apple.com/documentation/managedsettings/applicationsettings) ; [Doc Apple, revokeAuthorization](https://developer.apple.com/documentation/familycontrols/authorizationcenter/revokeauthorization(completionhandler:)) ; [Forum 729637](https://developer.apple.com/forums/thread/729637) ; [Forum 708000](https://developer.apple.com/forums/thread/708000).
- **Confiance** : élevée.
- **Implication.**
  - Proposer `denyAppRemoval` **uniquement en option**, pour la durée d'un défi (par exemple les 10 derniers jours du Ramadan), avec un consentement explicite.
  - Le désactiver automatiquement à la fin du défi.
  - Toujours garder une **sortie de secours** dans l'app (bouton « Tout débloquer »).
  - Prévoir une FAQ : « Si des apps restent bloquées après désinstallation, réinstallez l'app puis touchez "Tout débloquer" ».

### Constat 7.2 : autres réglages utiles
**Énoncé.** `ManagedSettingsStore` couvre notamment `dateAndTime.requireAutomaticDateAndTime`, qui empêche de changer l'heure de l'appareil, ainsi que `account`, `passcode`, `cellular`, `siri`, `appStore`, `media`, `safari` et `webContent`. Depuis iOS 26.5, la gestion des magasins nommés est plus fine : `stores`, `isActive`, `deleteStore()`, ainsi que l'expiration et le rafraîchissement des tokens (`tokensDidExpire`, `refresh`).
- Preuve : [Doc Apple, ManagedSettingsStore](https://developer.apple.com/documentation/managedsettings/managedsettingsstore) ; [Doc Apple, DateAndTimeSettings](https://developer.apple.com/documentation/managedsettings/dateandtimesettings).
- **Confiance** : élevée sur l'existence de ces réglages. Leur efficacité en autorisation individuelle n'a pas été testée.
- **Implication.** `requireAutomaticDateAndTime` empêche le contournement classique qui consiste à avancer l'heure pour « sauter » une prière. Il faut prévoir la gestion des **tokens expirés** (iOS 26.5+), sinon la sélection de l'utilisateur peut silencieusement ne plus rien bloquer. Le déclencheur de cette expiration est **NON VÉRIFIÉ**.

---

## 8. Filtre de contenu adulte (`webContent.blockedByFilter`)

**Énoncé.** `WebContentSettings.FilterPolicy` propose quatre modes : `.auto(_:except:)` (« *The system blocks adult content* »), `.specific(_:)`, `.all(except:)` et `.none`. Un bug iOS 26 est signalé : `.specific(domains)` **ne fonctionne pas dans Safari**, mais fonctionne dans Chrome et Firefox, alors que `.all(except:)` fonctionne ([Forum 805209](https://developer.apple.com/forums/thread/805209)). La couverture exacte de `.auto` n'est pas documentée publiquement (navigation privée, apps hors WebKit, réseaux sociaux intégrés) : **NON VÉRIFIÉ**.
- Preuve : [Doc Apple, FilterPolicy](https://developer.apple.com/documentation/managedsettings/webcontentsettings/filterpolicy).
- **Confiance** : élevée pour l'API, faible pour son efficacité réelle.
- **Implication.**
  - Le filtre adulte `.auto` est un **socle gratuit et activable en un geste** pour le volet pornographie, à présenter honnêtement : il filtre les sites web, pas les contenus présents dans les apps de réseaux sociaux.
  - Le compléter par le blocage d'apps et le bouton STOP.
  - Ne jamais promettre « 100 % de blocage ».
  - Le tester sur Safari, Chrome, en navigation privée et dans les vues web intégrées aux apps.

---

## 9. Comment l'utilisateur peut contourner, et les parades honnêtes

| Contournement | Possible ? | Parade honnête |
|---|---|---|
| Révoquer l'accès Temps d'écran de l'app (Réglages) | Oui, par Face ID ou code de l'appareil. **Depuis iOS 26.4**, l'opération exige le **code Temps d'écran** *si* l'utilisateur en a activé un. Point signalé par [Tech Lockdown, avril 2026](https://www.techlockdown.com/articles/ios26-update-screen-time-protected-app-permissions), éditeur tiers, confiance moyenne | Proposer un mode « **Gardien** » : l'utilisateur crée un code Temps d'écran et le confie à un proche (conjoint, frère ou sœur, ami de mosquée). Détecter la révocation (statut d'autorisation au lancement) et en faire un **moment de dialogue** sans culpabilisation |
| Supprimer l'app | Oui en mode individuel (voir 7.1) | `denyAppRemoval` en option pendant un défi. Message d'accueil : « Si tu supprimes l'app, rien n'est perdu, reviens quand tu veux » |
| Changer l'heure | Oui sauf avec `requireAutomaticDateAndTime` | Activer ce réglage pendant les fenêtres de prière |
| Passer par le web au lieu de l'app | Oui si les domaines ne sont pas bloqués | Bloquer les apps *et* les domaines |
| Toucher « J'ai prié » sans prier | Toujours possible | Ne pas prétendre vérifier la foi. Proposer des modes de validation progressifs (section 14) et un ton de *niyya* (intention), pas de surveillance |
| Réinitialisation ou nouvel appareil | Oui | Aucune |

- **Implication.** Le contournement sera toujours possible : la **valeur** doit venir de la reprise après l'écart (« 5 nouveaux départs par jour ») et non de l'impossibilité de tricher. C'est un argument fort pour le concept de fenêtre plutôt que de série de jours.

---

## 10. DeviceActivityReport et (im)possibilité d'exporter les données d'usage

**Énoncé.** `DeviceActivityReport` affiche une vue SwiftUI fournie par une extension **sandboxée** : « *This sandbox prevents your extension from making network requests or moving sensitive content outside the extension's address space.* » L'app ne peut donc **ni lire ni envoyer** les minutes d'usage. Seule exception : l'UE, à partir d'iOS 26.4, avec l'entitlement dédié (constat 1.3). Un contournement courant consiste à **reconstituer l'usage approximatif** par une « échelle de seuils » (événements à 5, 10, 15 min…) enregistrée dans l'App Group, mais il est exposé au bug du constat 5.1.
- Preuve : [Doc Apple, DeviceActivityReport](https://developer.apple.com/documentation/deviceactivity/deviceactivityreport) ; [DEV twillywill](https://dev.to/twillywill/the-ios-screen-time-api-in-2026-what-apples-docs-dont-tell-you-151e).
- **Confiance** : élevée.
- **Implication.**
  - Les **cartes de partage virales** (« −40 % de temps d'écran ») ne peuvent pas être générées avec des chiffres exacts hors UE.
  - Les métriques de progrès doivent reposer sur les **événements propres à l'app** : prières validées, STOP utilisés, tunnels évités, fenêtres « propres ».
  - L'utilisateur peut toujours faire une capture de la vue Report, mais l'app ne voit pas le chiffre.

---

## 11. Offrir un bouton STOP accessible depuis une autre app

**Fait structurant** : iOS ne fournit **aucune API pour connaître l'app au premier plan** ni pour lire l'écran. STOP ne peut donc pas « bloquer l'app où je suis ». Il peut seulement :
- (a) appliquer un bouclier à une **sélection d'apps « tunnel » choisie à l'avance** ;
- (b) ouvrir notre app sur le protocole STOP.

### Constat 11.1 : Controls (iOS 18+) : Centre de contrôle, écran verrouillé, bouton Action
**Énoncé.** « *A control allows your app to execute an action, launch your app to a specific view… from Control Center, the Lock Screen, or by using the Action button.* » Pour ouvrir l'app, il faut un `OpenIntent`, avec une condition : « *the Target Membership of the app intent [must] be set to both the app and the widget extension* ». Les forums signalent des échecs (erreur `LNActionExecutorErrorDomain 2018`, `perform()` non appelé) : [Forum 762479](https://developer.apple.com/forums/thread/762479), [Forum 764706](https://developer.apple.com/forums/thread/764706), [Forum 789371](https://developer.apple.com/forums/thread/789371).
- Preuve : [Doc Apple, Creating controls to perform actions across the system](https://developer.apple.com/documentation/widgetkit/creating-controls-to-perform-actions-across-the-system).
- **Confiance** : élevée pour l'API, moyenne pour la fiabilité.
- **Implication.** Le **contrôle « STOP »** est le canal principal : 1 geste depuis n'importe quelle app (glisser vers le bas, toucher). Il doit être expliqué pendant l'accueil, car l'utilisateur doit l'ajouter lui-même au Centre de contrôle.

### Constat 11.2 : exécuter STOP sans ouvrir l'app (LiveActivityIntent)
**Énoncé.** Par défaut, l'intent d'un widget ou d'une Live Activity s'exécute dans le processus de l'**extension widget**, qui n'a pas l'entitlement Family Controls. L'entitlement ne vise que les 4 types d'extensions Screen Time. En revanche, « *if the intent conforms to … LiveActivityIntent … the system performs the app intent in the app's process* ». Et pour `LiveActivityIntent` : « *the system launches your app process without opening the app* ».
- Preuve : [Doc Apple, Adding interactivity to widgets and Live Activities](https://developer.apple.com/documentation/widgetkit/adding-interactivity-to-widgets-and-live-activities) ; [Doc Apple, LiveActivityIntent](https://developer.apple.com/documentation/appintents/liveactivityintent).
- **Confiance** : élevée sur le processus d'exécution. Qu'un `ManagedSettingsStore` écrit depuis ce lancement en arrière-plan s'applique bien est **NON VÉRIFIÉ**. C'est à prototyper en semaine 1.
- **Implication.** Un STOP « 1 geste, bouclier immédiat, sans ouvrir l'app » est **plausible** : l'app est lancée en arrière-plan, pose le bouclier sur la sélection « tunnel » et démarre une Live Activity « STOP : 10 min de pause ». C'est le **scénario à valider en priorité**. Le repli fiable est `OpenIntent`, qui ouvre l'app sur l'écran du protocole.

### Constat 11.3 : Live Activity et Dynamic Island
**Énoncé.**
- Une Live Activity dure « *up to eight hours* » et reste au maximum 12 h sur l'écran verrouillé.
- Ses boutons fonctionnent dans les présentations **étendue** (appui long sur la Dynamic Island) et **écran verrouillé**, mais « *On a locked device, buttons and toggles are inactive* ».
- Elle se démarre normalement au premier plan, ou en arrière-plan via `LiveActivityIntent` ou une notification push ActivityKit.
- Les données sont limitées à 4 Ko.
- Preuve : [Doc Apple, Displaying live data with Live Activities](https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities).
- **Confiance** : élevée.
- **Implication.** Quand l'utilisateur valide une prière dans l'app (donc au premier plan), on démarre une Live Activity « Fenêtre Dhuhr → Asr » avec compte à rebours et bouton STOP. **C'est le STOP le plus visible pendant qu'on est dans une autre app.** La plupart des fenêtres durent moins de 8 h ; Isha → Fajr peut dépasser 8 h selon la saison. Risque App Review faible à moyen, car l'usage reste « temps réel ». L'utilisateur peut désactiver les Live Activities.

### Constat 11.4 : bouton Action, Back Tap, Siri, widgets, Apple Watch
**Énoncé.**
- **Bouton Action** : présent sur les iPhone 15 Pro et 15 Pro Max, toute la gamme 16 (16e compris), 17, 17 Pro et Air ([Apple Support, modèles avec bouton Action](https://support.apple.com/en-bh/guide/iphone/aside/iph44c8b4227/26/ios/26)). On peut lui assigner un Control ou un raccourci.
- **Back Tap** (double ou triple tape au dos, iPhone 8 et suivants) : il lance un raccourci réglé par l'utilisateur dans Accessibilité > Toucher ([Apple Support 111772](https://support.apple.com/111772) ; [Guide Raccourcis](https://support.apple.com/guide/shortcuts/apd897693606/ios)).
- **Siri et App Shortcuts** : la phrase doit contenir le nom de l'app ([Mémoire], WWDC22). « Siri AI » est ouvert aux développeurs en préversion (iOS 27.3 bêta), **indisponible dans l'UE**, avec soumissions App Store « au printemps » ([Apple Developer News, 3/11/2026](https://developer.apple.com/news/?id=gdk2umrf)) : **hors périmètre** pour février 2027.
- **Widgets interactifs** : écran d'accueil (toutes tailles) et écran verrouillé (`accessoryCircular`/`accessoryRectangular`, iOS 17+), boutons inactifs quand l'appareil est verrouillé ([Doc Apple](https://developer.apple.com/documentation/widgetkit/adding-interactivity-to-widgets-and-live-activities)).
- **Apple Watch (watchOS 26)** : les contrôles iOS sont **automatiquement partagés** avec la montre, et l'action **s'exécute sur l'iPhone**. En revanche, « *controls whose actions foreground the iPhone app will not appear on Apple Watch* » ([WWDC25 session 334](https://developer.apple.com/videos/play/wwdc2025/334/)).
- **Confiance** : élevée (doc et support Apple), moyenne pour la montre (session WWDC, non testé).
- **Implication.** Back Tap, bouton Action et montre **demandent une configuration par l'utilisateur** : en faire un écran d'accueil optionnel « Choisis ton geste STOP ». Pour que STOP apparaisse sur la montre, l'intent doit agir **en arrière-plan** (pas d'`OpenIntent`), ce qui renforce l'intérêt du constat 11.2.

### Synthèse STOP (classement par effort et valeur)
1. **Bouclier + sous-menu** : toujours visible quand on ouvre une app bloquée. Effort faible.
2. **Control STOP** (Centre de contrôle, écran verrouillé, bouton Action) : effort faible à moyen.
3. **Live Activity de fenêtre** avec bouton STOP : effort moyen.
4. **Notification time-sensitive** sur seuil, avec action « STOP » : effort faible.
5. **Back Tap, Watch, widget** : effort faible, mais dépend de la configuration par l'utilisateur.
6. Siri AI : pas avant le printemps 2027.

---

## 12. Détection de « tunnel » : ce qui est possible honnêtement

**Énoncé.** Les seuls signaux disponibles sont :
- (a) le **temps cumulé** par app, catégorie ou domaine dans un intervalle (`DeviceActivityEvent`, avec `includesPastActivity` depuis iOS 17.4) ;
- (b) le **nombre d'ouvertures** bloquées, mesurable via les appels à l'extension ShieldConfiguration.

Il n'existe ni signal de défilement, ni « session continue », ni app au premier plan, ni capteurs en arrière-plan. Un ingénieur Apple DTS écrit sur les forums : « *If your app is suspended in the background, there's no way to wake it up based on accelerometer input* ». La citation est tirée d'une synthèse de recherche ; le fil exact est à confirmer parmi [Forum 18964](https://developer.apple.com/forums/thread/18964), [Forum 852709](https://developer.apple.com/forums/thread/852709) et [Forum 841001](https://developer.apple.com/forums/thread/841001).
- **Confiance** : élevée.
- **Implication.**
  - La « détection » doit être formulée comme une **auto-déclaration assistée**. Exemple : « 20 min de réseaux sociaux dans cette fenêtre : tu es peut-être dans un tunnel ? [STOP] [Je gère] », envoyée en notification *time-sensitive* depuis l'extension Monitor.
  - Il faut l'étalonner prudemment à cause des déclenchements fantômes (constat 5.1).
  - Le message marketing ne doit **jamais** parler d'« IA qui détecte ton tunnel » : c'est impossible sur iOS sans données d'écran, et ce serait trompeur au sens de la règle 2.3.1.

---

## 13. AlarmKit (iOS 26+) pour l'adhan et le suhur ; notifications time-sensitive

### Constat 13.1 : AlarmKit
**Énoncé.** Une alarme AlarmKit « *overrides both a device's focus and silent mode, if necessary* ». Elle demande l'autorisation de l'utilisateur (clé `NSAlarmKitUsageDescription` obligatoire). Elle accepte des plannings `.fixed(Date)` (ponctuel) ou `.relative` (hebdomadaire), avec un bouton secondaire « Open » qui lance l'app ou des intents personnalisés. L'alerte est relayée sur l'Apple Watch. Une extension widget est exigée pour le compte à rebours. Plusieurs apps musulmanes l'utilisent déjà pour Fajr et l'adhan : Barakah, OneMuslim, Auto Fajr Alarm, Wake Up – Fajr Alarm.

**Bugs de sons personnalisés :**
- son système joué à la place du son choisi sur iOS 26.0, corrigé en 26.1 ([Forum 802620](https://developer.apple.com/forums/thread/802620)) ;
- sur 26.5, il faut écrire `.named("fichier.caf")` **avec l'extension** ([Forum 836432](https://developer.apple.com/forums/thread/836432)) ;
- rapports de lecture unique, sans boucle ([Forum 797172](https://developer.apple.com/forums/thread/797172)).

- Preuve : [Doc Apple, AlarmKit](https://developer.apple.com/documentation/alarmkit) ; [Doc Apple, Scheduling an alarm with AlarmKit](https://developer.apple.com/documentation/alarmkit/scheduling-an-alarm-with-alarmkit) ; [Doc Apple, Alarm.Schedule](https://developer.apple.com/documentation/alarmkit/alarm/schedule-swift.enum) ; listes App Store : [Barakah](https://apps.apple.com/app/id6782983180), [Auto Fajr Alarm](https://apps.apple.com/us/app/id6759966377).
- **Confiance** : élevée pour l'API, moyenne pour les sons.
- **Implication.** Proposer AlarmKit **en option** pour Fajr et le **réveil du suhur** pendant le Ramadan : c'est un usage d'alarme légitime. Pour les autres prières, une notification suffit, pour ne pas être intrusif. Le bouton « Open » de l'alarme ouvre l'écran de début de fenêtre. Il faut tester les sons d'adhan (format CAF, durée, boucle) sur 26.x et 27.x. Le nombre maximal d'alarmes par app est **NON VÉRIFIÉ**.

### Constat 13.2 : notifications time-sensitive
**Énoncé.** `.timeSensitive` : « *presents the notification immediately, lights up the screen, can play a sound, and breaks through system notification controls* » (résumé et Concentration). L'utilisateur peut désactiver ce privilège. La capability Xcode « Time Sensitive Notifications » est requise ([Mémoire] : pas de demande à Apple).
- Preuve : [Doc Apple, timeSensitive](https://developer.apple.com/documentation/usernotifications/unnotificationinterruptionlevel/timesensitive).
- **Confiance** : élevée.
- **Implication.** C'est le bon niveau pour « Adhan dans 5 min, tes apps vont se mettre en pause » et pour l'invitation « tunnel ». À **ne pas abuser** : la règle 4.5.4 interdit l'usage promotionnel des notifications sans consentement.

---

## 14. Vérifier la prière : NFC, mouvement, proximité, caméra ; ce que font les concurrents

### Constat 14.1 : pratiques des concurrents
**Énoncé.**
- La majorité des apps « prayer lock » valident par **auto-déclaration** (« J'ai prié ») : 5Locks, Niyat, FivePrayer, Salah Lock, Taqwa, Go Pray ([Niyat, 14/09/2026](https://niyatapp.com/articles/apps-that-block-your-phone-until-you-pray), éditeur concurrent).
- Certaines utilisent un **minuteur** de prière : PrayLock, de 5 s à 5 min ([praylock.com](https://www.praylock.com/)).
- D'autres utilisent la **caméra** :
  - Sutre compte les rak'ahs sur l'appareil, sans stocker les images ([App Store Sutre](https://apps.apple.com/us/app/sutre-prayer-lock-times/id6817067275)) ;
  - SalahMode reconnaît les postures par IA ([App Store SalahMode](https://apps.apple.com/app/id6758681934)) ;
  - Prayer Pause et prayd font **scanner le tapis de prière** ([prayd.app](https://www.prayd.app/)).
- « Sujood » utiliserait le **capteur de proximité** ([mwm.ai, fiche Sujood](https://mwm.ai/apps/2026-sujood-app/6763619303), NON VÉRIFIÉ).
- **Confiance** : moyenne (descriptions d'éditeurs, sans évaluation indépendante).
- **Implication.** La vérification par caméra est déjà prise, et elle est intrusive. Un différenciateur plus respectueux : **validation par l'intention, avec un rituel court** (voir 14.2), et vérification « forte » **optionnelle**.

### Constat 14.2 : faisabilité de chaque méthode
- **Mouvement (téléphone posé à plat ou face contre la table)** : faisable **seulement app ouverte au premier plan**. On utilise CoreMotion ou l'orientation `faceDown` et on garde l'écran allumé. Aucun réveil sur capteur en arrière-plan n'est possible (constat 12). Exemple de rituel : « Pose ton téléphone face contre le tapis : la fenêtre s'ouvre quand tu le reprends après ≥ N minutes ». Confiance élevée sur la contrainte du premier plan.
- **Proximité** (`UIDevice.proximityMonitoringEnabled`, [Mémoire]) : premier plan uniquement. Détection approximative du sujood, et l'écran s'éteint quand un objet est proche. Confiance moyenne.
- **NFC (modèle Brick)** :
  - Brick demande d'ouvrir l'app pour « bricker » ou « débricker ». Elle offre **5 déverrouillages d'urgence non renouvelables** et un « Strict Mode » qui empêche la suppression ([Brick, Emergency Unbricks](https://getbrick.com/pages/emergency-unbricks)).
  - La lecture NFC en arrière-plan existe (iPhone XS et suivants) mais affiche une notification à toucher, ne marche qu'avec des **liens universels** et pas quand l'appareil n'a jamais été déverrouillé ([Doc Apple, Background tag reading](https://developer.apple.com/documentation/corenfc/adding-support-for-background-tag-reading)).
  - Implication : une étiquette NFC collée sous le tapis de prière, scannée depuis l'app, ferait un **rituel physique fort**. Mais cela demande un objet à distribuer ou à vendre : **hors périmètre en 9 semaines**, à garder pour une v2 ou un partenariat (tapis connecté).
- **Caméra** : faisable (Vision ou Core ML sur l'appareil). La règle **2.5.14** impose un « *explicit user consent and… clear visual and/or audible indication when recording* ». Le traitement doit rester local. Risque d'image : surveillance de l'acte religieux. **Déconseillé pour le MVP.**
- **Implication globale.** Pour le MVP : « J'ai prié » + **rituel de transition** de 10 à 20 s dans l'app (respiration, dou'a ou dhikr). En option : « téléphone posé face contre le tapis pendant la prière » (premier plan). Cela offre une vérification **douce et différenciante** sans caméra.

---

## 15. Appels d'urgence et apps essentielles

**Énoncé.**
- Avec `.all()`, certaines apps système semblent ne pas être bloquées : Téléphone, Messages, FaceTime, Plans, Horloge, Réglages ([Forum 727230](https://developer.apple.com/forums/thread/727230) ; NON VÉRIFIÉ chez Apple).
- Les apps « Toujours autorisées » de Temps d'écran échappent aux blocages par catégorie ([Forum 729891](https://developer.apple.com/forums/thread/729891)).
- L'app qui pose le bouclier est exemptée de `.all` ([Doc Apple, applicationCategories](https://developer.apple.com/documentation/managedsettings/shieldsettings/applicationcategories-swift.property)).
- L'appel d'urgence (SOS via les boutons latéraux, et « Urgence » sur l'écran de code) relève du système, hors de portée de ManagedSettings ([Mémoire]).
- **Confiance** : moyenne.
- **Implication.**
  - Ne **jamais** proposer de « verrouiller tout le téléphone ».
  - Utiliser `.all(except: …)` avec une liste blanche par défaut : téléphone, messages, cartes, banque, apps de santé, apps de transport, plus notre app pour le Coran et les dou'as.
  - Afficher dans le bouclier un rappel : « Les appels et l'urgence restent disponibles ».
  - Dans la fiche App Store et la note de review, préciser que l'app ne bloque pas les communications essentielles.

---

## 16. Simulateur vs appareil réel

**Énoncé.** Sur simulateur, l'autorisation échoue (`FamilyControlsError Code=3`), le sélecteur est vide ou limité aux catégories, et l'extension Monitor ne s'exécute pas. Le constat est le même sur le simulateur iOS 26. Une source signale aussi un comportement différent sur appareil réel **sans Xcode attaché** (« *It failed completely on a real device when Xcode was not attached* »).
- Preuve : [Forum 732949](https://developer.apple.com/forums/thread/732949) ; [Forum 759456](https://developer.apple.com/forums/thread/759456) ; [DEV twillywill](https://dev.to/twillywill/the-ios-screen-time-api-in-2026-what-apples-docs-dont-tell-you-151e) ; [Habit Doom](https://habitdoom.com/blog/apple-screen-time-api-guide).
- **Confiance** : élevée.
- **Implication.** Budget matériel : **au moins 3 iPhone physiques** (iOS 18.x, 26.x ≥ 26.5, 27.x), plus si possible une Apple Watch. Les tests se font **sans débogueur attaché**, sur plusieurs jours, en charge et hors charge, pour reproduire le bug du constat 5.1. Les tests automatisés ne couvrent que la logique pure (calcul des horaires, machine à états des fenêtres).

---

## 17. Bibliothèques Flutter et React Native/Expo

| Bibliothèque | Dernière version (date) | Couverture | Remarques |
|---|---|---|---|
| **react-native-device-activity** (kingstinct) | 0.6.1 (19/02/2026, npm) | FamilyControls, ManagedSettings (bouclier, filtre web), DeviceActivity, extensions ShieldConfiguration, ShieldAction, Monitor via plugin Expo | La plus complète. Environ 183 étoiles. Pas d'Expo Go (dev client). Picker SwiftUI qui peut planter. Statut d'autorisation parfois faux. Écouteurs actifs seulement quand l'app vit. [GitHub](https://github.com/kingstinct/react-native-device-activity) |
| **expo-app-blocker** | 0.1.79 (19/11/2026, npm) | iOS : FamilyControls, ManagedSettings, DeviceActivity. Android : UsageStats + overlay | Jeune (0.1.x), maintenance individuelle. [jsDelivr README](https://cdn.jsdelivr.net/npm/expo-app-blocker@0.1.77/README.md) |
| react-native-screen-time-api | 0.3.9 (20/01/2025) | Partielle | Auteur : « *far from complete* ». À éviter |
| **flutter_family_controls** | 0.0.7 (03/11/2026, pub.dev) | Autorisation, sélecteur, restrictions ManagedSettings | Pas de DeviceActivity documenté. Version 0.0.x |
| flutter_screentime | 0.1.5 (22/03/2026) | Modèles d'extensions ; l'app hôte gère les cibles | Une bonne part du natif reste à écrire |
| app_blocker | 2.2.0 (10/08/2026) | iOS : FamilyControls et ManagedSettings ; **pas de planification iOS** (DeviceActivity non intégré, d'après la description pub.dev consultée) | Insuffisant pour les horaires de prière |
| managed_settings_ios | 0.1.0 (09/03/2026) | Blocage simple | Minimal |

Versions et dates relevées sur les registres npm et pub.dev le 4/12/2026.
- **Confiance** : élevée pour les versions, moyenne pour l'évaluation qualitative.
- **Implication.** **Quel que soit le framework, les 4 extensions sont du Swift natif** : bouclier, Monitor, Controls, Live Activity, AlarmKit. Une app cross-platform ne fait gagner du temps que sur l'interface « contenu » (programme de 30 jours). Recommandation pour 9 semaines :
  - **SwiftUI natif** si l'équipe a un développeur iOS confirmé : c'est le moins de couches face à une API capricieuse ;
  - sinon **Expo + react-native-device-activity**, en acceptant d'écrire du Swift pour les Controls, la Live Activity et AlarmKit.
  - Flutter est le moins outillé pour DeviceActivity.

---

## 18. App Review : règles pertinentes et délais

### Constat 18.1 : règles clés (Guidelines mises à jour le 16/10/2026)
- **4.10, Monetizing Built-In Capabilities** : « *You may not monetize built-in capabilities provided by the hardware or operating system, such as … Screen Time APIs.* » RevenueCat conseille d'adosser l'abonnement à d'autres valeurs ([RevenueCat](https://www.revenuecat.com/blog/growth/the-ultimate-guide-to-app-store-rejections)). Dans les faits, de nombreux bloqueurs facturent quand même (Opal…). **Risque réel de rejet si le paywall bloque l'accès au blocage.**
- **2.5.1** : utiliser les API « *for their intended purposes* ». Un rejet a été signalé pour usage de `blockedApplications` afin de « cacher » des apps ([Forum 776058](https://developer.apple.com/forums/thread/776058)).
- **2.3.1** : pas de marketing trompeur, et décrire précisément les fonctions dans les notes de review.
- **2.5.14** : consentement et indicateur visible pour la caméra et le micro.
- **1.4.1** : examen renforcé des apps médicales.
- **5.1.1(ix)** : les apps de « *healthcare* » doivent être soumises par une **entité légale**. Pour une app de bien-être sans prétention médicale, ce n'est pas exigé, mais un compte **Organisation** réduit le risque (**interprétation** ; création [Mémoire] : numéro D-U-N-S, délai NON VÉRIFIÉ).
- **3.1.2** : abonnements auto-renouvelables d'au moins 7 jours avec une « *ongoing value* ».
- **4.5.4** : notifications non requises pour fonctionner, pas de promotion sans consentement.
- **1.1.1** : pas de contenu dénigrant une religion. Aucune règle spécifique aux apps religieuses n'a été trouvée.
- **Nouveaux descripteurs d'âge** : à remplir **avant le 12/01/2027** pour toute soumission ([Apple News, 2/11/2026](https://developer.apple.com/news/?id=yxkh08us)). Les mentions de pornographie, d'alcool et de tabac, même en prévention, doivent être déclarées honnêtement dans le questionnaire d'âge (règle 2.3.6).
- Source : [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/).
- **Confiance** : élevée pour le texte, moyenne pour l'interprétation de la règle 4.10.
- **Implication.**
  - **Gratuit** : blocage à la prière, STOP, filtre adulte.
  - **Premium** : programme de 30 jours, contenus audio, statistiques avancées, thèmes, mode famille.
  - Le formuler ainsi dans la note de review : « Les fonctions Screen Time sont gratuites ».
  - Éviter tout vocabulaire médical (« traiter l'addiction ») : parler d'**habitudes** et de **bien-être**, avec un renvoi vers des professionnels (numéros d'aide).

### Constat 18.2 : délais de review
**Énoncé.**
- Officiellement : « *typically reviewing at least 50% of submissions in less than 24 hours and 90% in less than 48 hours* ». Une révision accélérée est possible pour un « *event-related app* » ([Apple, App Review](https://developer.apple.com/distribute/app-review/)).
- **Constaté en octobre et novembre 2026** sur le mégafil des forums : attentes de **1 semaine à plus de 50 jours**, couramment 2 à 4 semaines. Des expéditions accélérées ont été « approuvées » sans effet pendant des semaines. Le support répond « *it's taking longer at the moment* » ([Forum 852670](https://developer.apple.com/forums/thread/852670?page=6) ; [Forum 856150](https://developer.apple.com/forums/thread/856150)).
- Un tiers attribue la hausse à l'afflux d'apps codées avec l'IA (+60 % de sorties au T1 2026 selon Appfigures, via [PTKD](https://ptkd.com/journal/apple-review-taking-longer-than-usual-2025)). C'est une interprétation, pas une déclaration d'Apple.
- Fêtes de fin d'année : Apple a annoncé par le passé (2021) des reviews plus lentes du 23 au 27 décembre ([Apple News 2021](https://developer.apple.com/news/?id=y4fgrhhe)). L'avis 2026 n'avait **pas** été publié au 4/12/2026.
- **Confiance** : élevée sur le chiffre officiel, moyenne sur les délais réels (biais de sélection des forums).
- **Implication.**
  - Viser une **première soumission complète au plus tard autour du 5 janvier 2027**, idéalement fin décembre.
  - Prévoir **au moins un cycle de rejet**.
  - Préparer dès le départ une note de review très détaillée : vidéo du parcours, explication de l'autorisation individuelle, liste blanche, gratuité du blocage.
  - Demander une révision accélérée en citant le **Ramadan comme événement daté**.

---

## 19. Précommande et mise en avant (Featuring)

### Constat 19.1 : précommande
**Énoncé.**
- « *Once your app has been submitted and reviewed by App Review, you can publish your pre-order.* »
- Pour une nouvelle app, la date de sortie se situe entre **2 et 180 jours** après la publication de la précommande.
- Le jour J, l'app « *automatically downloads onto the devices of people who have pre-ordered* », avec une notification.
- Apple ne prévient pas les précommandeurs d'un changement de date.
- Règle 2.3.11 : l'app en précommande doit être « *complete and deliverable as submitted* ».
- Preuve : [Apple, Pre-orders](https://developer.apple.com/app-store/pre-orders/) ; [App Store Connect Help, Publish for pre-order](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/publish-for-pre-order).
- **Confiance** : élevée.
- **Implication.** Une précommande n'est utile que si un **build complet est approuvé tôt** (début janvier). Elle donne alors un **lien App Store** à diffuser pour la campagne virale, et l'installation automatique le jour J, à placer quelques jours **avant** le 1er Ramadan pour laisser le temps de l'accueil et de l'autorisation. Si le build n'est pas prêt, une page d'attente sur le web avec capture d'e-mails sert de plan B.

### Constat 19.2 : nominations pour mise en avant
**Énoncé.**
- Nominations via **App Store Connect > Featuring Nominations**, de type *App Launch* (« *launch or pre-order of your new app* »), *New Content* ou *App Enhancements*.
- Délai : « *minimum lead time of 3 weeks* » selon la page d'aide, « *minimum of two weeks* » et « *up to three months in advance* » recommandés selon la page Getting Featured.
- On peut joindre jusqu'à 5 URL, dont un lien TestFlight public.
- Rôles habilités : Account Holder, Admin, App Manager, Marketing.
- Preuve : [Apple, Getting featured](https://developer.apple.com/app-store/getting-featured/) ; [App Store Connect Help, Nominate your app](https://developer.apple.com/help/app-store-connect/manage-featuring-nominations/nominate-your-app-for-featuring/).
- **Confiance** : élevée.
- **Implication.** **Soumettre la nomination « App Launch » d'ici mi-décembre 2026**, soit plus de 7 semaines avant le Ramadan. Il faut pour cela que l'app existe dans App Store Connect (fiche créée, bundle ID). La nomination doit mettre en avant l'angle « Ramadan 2027, fenêtres entre les prières, approche fondée sur la science », avec des **localisations** (FR, AR, EN) et des pays ciblés. Une seconde nomination « In-App Event » peut viser les **10 dernières nuits**. L'éditorial Apple met souvent en avant le Ramadan dans certaines régions ([Mémoire], non garanti).

---

## 20. Conclusion : ce qui est faisable en 9 semaines, risqué, impossible

### Faisable (confiance élevée), sous réserve de l'entitlement
- Autorisation individuelle, sélection d'apps, de catégories et de domaines « tunnel ».
- Bouclier automatique à chaque adhan, levé à la validation de la prière, avec planification glissante sur 48 h.
- Bouclier personnalisé : textes dynamiques, et sur iOS ≥ 26.4 sous-menu à 3 choix ; sur iOS ≥ 26.5 ouverture directe de l'app.
- Contrôle STOP (Centre de contrôle, écran verrouillé, bouton Action) qui ouvre l'app sur le protocole.
- Notifications time-sensitive, AlarmKit en option pour Fajr et le suhur (iOS 26+).
- Filtre adulte `.auto` en option ; `requireAutomaticDateAndTime` pendant les fenêtres.
- Métriques internes (prières validées, STOP, fenêtres propres) et cartes de partage fondées sur ces métriques.

### Risqué (à prototyper en semaine 1 ou 2, avec un plan B)
- **Obtention de l'entitlement à temps**, pour 4 ou 5 bundle IDs : risque n°1 du projet.
- **Délai de review** en janvier 2027 : risque n°2.
- STOP **sans ouvrir l'app** via `LiveActivityIntent` (bouclier posé depuis l'app lancée en arrière-plan) et son apparition sur l'Apple Watch.
- Live Activity « fenêtre » avec bouton STOP : durée de 8 h, perception par App Review.
- Invitations « tunnel » sur seuils d'usage, à cause des faux positifs d'iOS 26.
- Robustesse de la planification (minuit, `intervalDidEnd` parasites, réveils manqués de l'extension).
- `denyAppRemoval` (bugs de réglages coincés) : à garder en option, voire à reporter.
- Monétisation au regard de la règle 4.10.

### Impossible sur iOS (à ne pas promettre)
- Savoir quelle app est ouverte, lire l'écran, détecter le défilement ou le contenu pornographique dans une app.
- Détecter un « tunnel » automatiquement en temps réel.
- Empêcher définitivement un adulte de révoquer l'autorisation ou de supprimer l'app. Seule parade partielle : le code Temps d'écran confié à un tiers, sur iOS ≥ 26.4.
- Lire ou exporter les minutes d'usage **hors UE**. Dans l'UE, possible sur iOS ≥ 26.4 avec un entitlement supplémentaire, mais incertain.
- Réagir à un capteur (mouvement, proximité) quand l'app est en arrière-plan.
- Bloquer les appels d'urgence. C'est d'ailleurs souhaitable.
- Intégrer Siri AI avant le printemps 2027 ; non disponible dans l'UE.

### Démarches à lancer CETTE SEMAINE (avant le 11 décembre 2026)
1. **Compte Apple Developer** : vérifier qu'il existe, que le titulaire est disponible et s'il s'agit d'un compte Organisation. Si un compte Organisation est à créer : numéro D-U-N-S tout de suite (délai NON VÉRIFIÉ).
2. **Créer les bundle IDs définitifs** (app, Monitor, ShieldConfiguration, ShieldAction, Report si besoin, widget) et l'App Group.
3. **Déposer les demandes Family Controls (Distribution)**, une par bundle ID concerné, avec une description détaillée : usage individuel et volontaire, prière, bien-être, captures de maquettes.
4. **Créer la fiche de l'app dans App Store Connect** (nom réservé, langues FR, AR, EN) et **déposer la nomination « App Launch »** (minimum 3 semaines, donc avant le 15 décembre au plus tard).
5. **Prototype technique de 5 jours sur 3 iPhone réels** :
   - autorisation, bouclier à heure fixe, levée par l'app ;
   - Control STOP avec `OpenIntent` ;
   - test de `LiveActivityIntent` qui pose un bouclier ;
   - seuil de 15 minutes ;
   - alarme AlarmKit avec un son d'adhan.
6. **Décider** de la version iOS minimale (18 ou 26) et du framework (SwiftUI natif recommandé).
7. **Préparer le dossier de review** : vidéo, note pour l'examinateur, politique de confidentialité, réponses au questionnaire d'âge (nouveaux descripteurs avant le 12/01/2027).
8. **Calendrier cible** :
   - 4 décembre au 3 janvier : développement ;
   - TestFlight dès l'arrivée de l'entitlement ;
   - **soumission vers le 3 au 5 janvier** ;
   - précommande dès l'approbation ;
   - **sortie entre le 1er et le 5 février 2027** ;
   - marge pour un rejet.

---

## Pièges et idées reçues

- **« On va détecter le scroll compulsif par IA. »** Faux sur iOS : aucun accès à l'app au premier plan ni à l'écran. Seuls des seuils de temps cumulé existent, et ils sont bogués sur iOS 26.
- **« Le blocage est inviolable. »** Faux en autorisation individuelle : l'utilisateur peut révoquer l'accès et supprimer l'app. Le dire honnêtement.
- **« `denyAppRemoval` empêche de désinstaller. »** Pas garanti en mode individuel, et des réglages restent parfois « coincés ».
- **« Le bouclier peut afficher une animation ou un exercice de respiration. »** Non : seulement icône, titre, sous-titre, deux boutons et un sous-menu de 3 éléments (iOS ≥ 26.4).
- **« Le bouclier ne peut pas ouvrir l'app. »** C'était vrai jusqu'à iOS 26.5, qui a ajouté `openParentalControlsApp`. Avant 26.5, il reste la notification locale.
- **« On testera sur simulateur. »** Impossible : il faut des appareils réels, sans Xcode attaché.
- **« L'entitlement de l'app suffit. »** Non : il faut une demande pour **chaque** extension.
- **« Apple examine en 24 h. »** C'est la moyenne officielle. Fin 2026, les forums montrent des semaines d'attente.
- **« On peut faire payer le blocage. »** La règle 4.10 l'interdit explicitement pour les API Screen Time.
- **« iOS 18 / 26 est la version actuelle. »** iOS 27 est sorti le 14/09/2026 et domine le parc mesuré par TelemetryDeck.
- **« Une Live Activity peut rester affichée toute la journée. »** Non : 8 h actives, au maximum 12 h sur l'écran verrouillé.
- **« Le téléphone posé face contre la table peut être détecté en permanence. »** Seulement app ouverte au premier plan.

---

## Questions ouvertes

1. Un `ManagedSettingsStore` modifié depuis un `LiveActivityIntent` (app lancée en arrière-plan, sans interface) s'applique-t-il immédiatement ? C'est à prototyper. La réponse conditionne le STOP « sans ouvrir l'app » et sa disponibilité sur l'Apple Watch.
2. Le bug des seuils fantômes est-il corrigé sur iOS 27.x ? Aucune source trouvée sur 27.
3. Quelle version iOS minimale : 18 (plus large, davantage de code conditionnel) ou 26 (AlarmKit natif, code plus simple) ? Cela dépend du parc de la cible, qui inclut probablement des iPhone plus anciens hors d'Europe.
4. L'entitlement UE `app-and-website-usage` exige-t-il une approbation séparée ? Une seule app par appareil peut-elle vraiment le détenir ? Cela ouvrirait des statistiques réelles pour les utilisateurs européens.
5. Comment App Review traitera-t-elle un abonnement adossé à une app de blocage (règle 4.10) et des contenus sur la pornographie et l'alcool (questionnaire d'âge, note 16+ ou 18+ ?) ?

---

## Liste des sources

### Documentation Apple (consultée le 4/12/2026)
- https://developer.apple.com/documentation/familycontrols
- https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement
- https://developer.apple.com/contact/request/family-controls-distribution
- https://developer.apple.com/documentation/xcode/configuring-family-controls
- https://developer.apple.com/documentation/familycontrols/authorizationcenter/requestauthorization(for:)
- https://developer.apple.com/documentation/familycontrols/authorizationcenter/revokeauthorization(completionhandler:)
- https://developer.apple.com/documentation/familycontrols/familycontrolsmember/individual
- https://developer.apple.com/documentation/familycontrols/authorizationstatus
- https://developer.apple.com/documentation/familycontrols/familyactivitydata
- https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.family-controls.app-and-website-usage
- https://developer.apple.com/documentation/deviceactivity
- https://developer.apple.com/documentation/deviceactivity/deviceactivityschedule
- https://developer.apple.com/documentation/deviceactivity/deviceactivitycenter/monitoringerror/excessiveactivities
- https://developer.apple.com/documentation/deviceactivity/deviceactivitycenter/monitoringerror/intervaltooshort
- https://developer.apple.com/documentation/deviceactivity/deviceactivityreport
- https://developer.apple.com/documentation/deviceactivity/deviceactivitydata/activitydata(filteredby:using:)
- https://developer.apple.com/documentation/managedsettings/managedsettingsstore
- https://developer.apple.com/documentation/managedsettings/shieldsettings
- https://developer.apple.com/documentation/managedsettings/shieldsettings/applications-swift.property
- https://developer.apple.com/documentation/managedsettings/shieldsettings/applicationcategories-swift.property
- https://developer.apple.com/documentation/managedsettings/shieldactionresponse
- https://developer.apple.com/documentation/managedsettings/shieldactionresponse/openparentalcontrolsapp
- https://developer.apple.com/documentation/managedsettings/shieldaction
- https://developer.apple.com/documentation/managedsettingsui/shieldconfiguration
- https://developer.apple.com/documentation/managedsettingsui/shieldconfiguration/secondarybuttonsubmenuitems
- https://developer.apple.com/documentation/managedsettings/applicationsettings
- https://developer.apple.com/documentation/managedsettings/webcontentsettings/filterpolicy
- https://developer.apple.com/documentation/managedsettings/dateandtimesettings
- https://developer.apple.com/documentation/widgetkit/creating-controls-to-perform-actions-across-the-system
- https://developer.apple.com/documentation/widgetkit/adding-interactivity-to-widgets-and-live-activities
- https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities
- https://developer.apple.com/documentation/appintents/liveactivityintent
- https://developer.apple.com/documentation/appintents/appshortcutsprovider
- https://developer.apple.com/documentation/alarmkit
- https://developer.apple.com/documentation/alarmkit/scheduling-an-alarm-with-alarmkit
- https://developer.apple.com/documentation/alarmkit/alarm/schedule-swift.enum
- https://developer.apple.com/documentation/usernotifications/unnotificationinterruptionlevel/timesensitive
- https://developer.apple.com/documentation/corenfc/adding-support-for-background-tag-reading
- https://developer.apple.com/videos/play/wwdc2025/334/

### Règles, distribution, actualités Apple
- https://developer.apple.com/app-store/review/guidelines/ (mise à jour du 16/10/2026)
- https://developer.apple.com/distribute/app-review/
- https://developer.apple.com/app-store/pre-orders/
- https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/publish-for-pre-order
- https://developer.apple.com/app-store/getting-featured/
- https://developer.apple.com/help/app-store-connect/manage-featuring-nominations/nominate-your-app-for-featuring/
- https://developer.apple.com/news/?id=y4fgrhhe (fêtes, 2021)
- https://developer.apple.com/news/?id=yxkh08us (descripteurs d'âge, 12/01/2027)
- https://developer.apple.com/news/?id=gdk2umrf (Siri AI, préversion)
- https://support.apple.com/111772 (Back Tap)
- https://support.apple.com/guide/shortcuts/apd897693606/ios
- https://support.apple.com/en-bh/guide/iphone/aside/iph44c8b4227/26/ios/26 (modèles avec bouton Action)

### Forums développeurs Apple
- Entitlement : https://developer.apple.com/forums/thread/827181 · /812332 · /744094 · /725036 · /774455 · /809208 · /824192 · /804107 · /819979
- Seuils et bugs : https://developer.apple.com/forums/thread/809410 · /814559 · /811305 · /793747 · /840907 · /724804 · /783153
- Réglages : https://developer.apple.com/forums/thread/729637 · /708000 · /818905 · /802242 · /733361 · /727230 · /729891 · /805209 · /776058
- Controls : https://developer.apple.com/forums/thread/762479 · /764706 · /789371
- AlarmKit : https://developer.apple.com/forums/thread/802620 · /836432 · /797172
- Simulateur : https://developer.apple.com/forums/thread/732949 · /759456
- Capteurs : https://developer.apple.com/forums/thread/18964 · /841001
- Review : https://developer.apple.com/forums/thread/852670?page=6 · /856150

### Retours de développeurs, blogs, GitHub, registres
- https://dev.to/twillywill/the-ios-screen-time-api-in-2026-what-apples-docs-dont-tell-you-151e
- https://habitdoom.com/blog/apple-screen-time-api-guide
- https://habitdoom.com/blog/ios-27-screen-time-changes
- https://github.com/Siddhu7007/screen-time-api-agent-skill/releases/tag/v1.1.0
- https://github.com/AdvayMonga/crashcards/pull/22
- https://github.com/kingstinct/react-native-device-activity
- https://registry.npmjs.org/react-native-device-activity · https://registry.npmjs.org/expo-app-blocker · https://cdn.jsdelivr.net/npm/expo-app-blocker@0.1.77/README.md
- https://pub.dev/packages/flutter_family_controls · https://pub.dev/packages/flutter_screentime · https://pub.dev/packages/app_blocker · https://pub.dev/packages/managed_settings_ios
- https://www.techlockdown.com/articles/ios26-update-screen-time-protected-app-permissions
- https://www.revenuecat.com/blog/growth/the-ultimate-guide-to-app-store-rejections
- https://ptkd.com/journal/apple-review-taking-longer-than-usual-2025

### Marché, versions, concurrents
- https://appleinsider.com/articles/26/09/09/ios-27-arrives-on-september-14-heres-what-youll-get
- https://telemetrydeck.com/survey/apple/iOS/majorSystemVersions/
- https://gs.statcounter.com/ios-version-market-share/
- https://niyatapp.com/articles/apps-that-block-your-phone-until-you-pray
- https://apps.apple.com/us/app/sutre-prayer-lock-times/id6817067275
- https://apps.apple.com/app/id6758681934 (SalahMode)
- https://www.praylock.com/
- https://www.prayd.app/
- https://mwm.ai/apps/2026-sujood-app/6763619303
- https://apps.apple.com/app/id6782983180 (Barakah)
- https://apps.apple.com/us/app/id6759966377 (Auto Fajr Alarm)
- https://getbrick.com/pages/emergency-unbricks
- https://codeberg.org/PossiblyAxolotl/ios-brick
