# Architecture

Étape 2 du framework. Ce fichier dit sur quoi le produit repose, comment chaque flux du cahier des charges circule, ce qui se passe en cas de panne et ce que coûtent les services. Il est écrit pour l'agent codeur et pour l'exploitant.

- **Date** : 4 décembre 2026.
- **Statut** : recommandation, à valider par le décideur après le prototype de la semaine 1 (`risques.md`, section 4). Les choix marqués **[D-n]** sont dans `decisions.md`.
- **Ordre de priorité** : le cahier des charges décrit *quoi*, ce fichier décrit *comment*. En cas de contradiction, le cahier gagne et ce fichier est corrigé.

## 1. Les choix structurants

| Choix | Décision recommandée | Raison |
|---|---|---|
| Local ou distant | **Tout sur l'appareil**, sauf le cercle (chiffré de bout en bout) et un fichier de configuration public en lecture seule. | Données religieuses et de santé (article 9 du RGPD) ; objectif « Données non collectées » ; fonctionnement en mode avion (EX-DON-05). |
| Plateformes | iOS et Android pour le Ramadan 2027 **[D-1]**. | Public francophone et maghrébin où Android pèse lourd ; peu de concurrents sérieux sur Android. |
| Stack **[D-8]** | **React Native avec Expo** (client de développement, prebuild, plugins de configuration), en TypeScript. Le blocage est natif : Swift pour les extensions iOS, Kotlin pour le service Android. | Une seule interface pour deux plateformes en cinq semaines ; `react-native-device-activity` emballe déjà les extensions Temps d'écran ; `adhan-js` est la bibliothèque officielle de calcul des horaires. |
| Repli | iOS en **SwiftUI natif** si le prototype du jour 1 échoue, ou si un développeur iOS confirmé rejoint le projet. | Accès direct aux API, sans couche intermédiaire. Coût : une seconde interface, donc Android en périmètre réduit ou en mise à jour. |
| Version minimale **[D-13]** | **iOS 18** ; **Android 8.0 (API 26)**, API cible 36 (`targetSdkVersion`), exigée par Google Play depuis le 31 août 2026 ([Google Play](https://support.google.com/googleplay/android-developer/answer/11926878)). | iOS 18 apporte les contrôles du Centre de contrôle, qui portent Stop ; AlarmKit (iOS 26) et l'ouverture de l'app depuis le bouclier (iOS 26.5) sont conditionnels. Le public visé garde des téléphones Android anciens. |
| Serveur | **Supabase**, région **Paris (`eu-west-3`)**, pour le cercle seulement. | Postgres standard, remplaçable (section 6.6). La région « Europe » générique peut tomber hors de l'UE. ([Supabase](https://supabase.com/docs/guides/platform/regions)) |
| Kits tiers | **Aucun** kit d'analyse, de publicité, d'attribution ni de rapport de plantage. **Pas de RevenueCat ni de mise à jour à distance du code (EAS Update) en V1.** | Ces services reçoivent des identifiants d'installation ou des historiques d'achat, ce qui contredit l'étiquette visée. Les achats passent directement par StoreKit 2 et Google Play Billing (section 10.2). |

## 2. Schéma d'ensemble

```mermaid
flowchart LR
  subgraph Tel["Téléphone de l'utilisateur"]
    subgraph App["App (React Native, TypeScript)"]
      UI["Écrans, programme, mosaïque, Stop"]
      Core["Cœur : horaires (adhan-js), fenêtres, compteurs"]
      DB[("Base locale chiffrée\nhabitudes, espace discret, plans")]
      Crypto["Chiffrement du cercle\n(libsodium)"]
    end
    Shared[("Table partagée\nhoraires 30 j, pauses,\nheures de fin")]
    subgraph iOS["iOS (Swift)"]
      Mon["Extension Monitor\nplanification glissante"]
      ShC["Extension ShieldConfiguration\ntextes du bouclier"]
      ShA["Extension ShieldAction\nJ'ai prié, posé, secours"]
      Wid["Extension widgets\nécran verrouillé, cercle, contrôle Stop"]
      Rep["Extension Report\nMon temps d'écran, lecture seule"]
      MS["ManagedSettings\nmagasins nommés"]
    end
    subgraph And["Android (Kotlin)"]
      Svc["Service de premier plan\nboucle 0,75 s"]
      Ovl["Écran superposé"]
      Tile["Tuile Stop, notification"]
    end
  end
  Cfg["Fichier de configuration public signé\ndates, annuaire, interrupteurs, paquets de leçons"]
  Srv[("Serveur du cercle\nSupabase Paris\nmessages chiffrés seulement")]
  Store["App Store, Google Play\nachats"]

  UI --> Core --> Shared
  Core --> DB
  Shared --> Mon --> MS
  ShC --> Shared
  ShA --> MS
  Wid --> MS
  Shared --> Rep
  Shared --> Svc --> Ovl
  Tile --> Svc
  App -- "lecture seule, sans donnée personnelle" --> Cfg
  Crypto -- "messages chiffrés, jeton de cercle" --> Srv
  UI -- "StoreKit 2, Play Billing" --> Store
```

Version texte, pour les lecteurs qui n'affichent pas le schéma :

```
          ┌─────────────────────────── téléphone ───────────────────────────┐
          │  App (RN/TS) ── cœur : horaires, fenêtres ──► table partagée      │
          │     │  base locale chiffrée (sensible)            │                │
          │     │                                    iOS : Monitor, Shield*,  │
          │     │                                    widgets ─► ManagedSettings│
          │     │                                    Android : service ─► écran│
          └─────┼──────────────────────────────────────────────────────────────┘
                ├─► config publique signée (lecture seule)
                ├─► serveur du cercle, Paris (messages chiffrés)
                └─► stores (achats)
```

## 3. Les composants

### 3.1 Le dépôt

Un seul dépôt, créé sur un compte du décideur.

| Dossier | Contenu |
|---|---|
| `app/` | L'app Expo : écrans, navigation, état, chaînes. |
| `core/` | La logique pure en TypeScript, sans dépendance à React Native : horaires, fenêtres, compteurs, objectif du jour, règles du verrou, plafond de notifications. Testée seule. |
| `targets/ios/` | Le Swift des extensions (Monitor, ShieldConfiguration, ShieldAction, Report, widgets), ajouté par plugin de configuration. |
| `modules/verrou-android/` | Le module Expo en Kotlin : service, écran superposé, tuile, santé du verrou. |
| `contenus/` | `corpus.json`, les leçons, les chaînes de l'interface (`fr.json`). |
| `config/` | `registre.json` (copie du registre, hors de portée de l'agent), le schéma du fichier de configuration public, la clé publique de signature. |
| `serveur/` | Migrations SQL et fonctions du cercle. |
| `site/` | Le site statique : page d'invitation, politique de confidentialité, mentions légales, CGU, « Ce que nous ne faisons pas », `security.txt`. |
| `ci/` | Les contrôles automatiques (section 12). |

### 3.2 Les cibles iOS

| Cible | Rôle | Autorisation Family Controls |
|---|---|---|
| App | Interface, calcul des horaires, écriture de la table partagée, Stop au premier plan. | oui |
| Monitor (`DeviceActivityMonitor`) | Pose et lève les boucliers de prière, recharge l'horizon de planification, reçoit les seuils tunnel. | oui |
| ShieldConfiguration | Textes et couleurs des boucliers, lus dans la table partagée. | oui |
| ShieldAction | Boutons du bouclier : « J'ai prié », « Poser le téléphone », « Sortie de secours », « Continuer » (friction), « Prolonger » et « Ce chiffre me semble faux » (budget). | oui |
| Report (`DeviceActivityReport`) | Dessine la vue « Mon temps d'écran » (cahier, section 7.8) à partir des données du système. Lit l'App Group (jetons des apps à risque, budget, fenêtres du jour) ; ne peut rien écrire, rien envoyer, et l'app ne voit pas ce qu'elle affiche. Données à l'heure près, sur un mois environ ; peut-être seulement depuis l'autorisation (non vérifié). Filtre `users: .all` (autorisation individuelle) ; un filtre `.iPhone` garde tous les iPhone du compte. | oui |
| Widgets (WidgetKit) | Widget d'écran verrouillé, widget du cercle, contrôle Stop (iOS 18). | non, sauf si Stop écrit lui-même dans ManagedSettings (voir 5.2) |

- Un **App Group** commun porte la table partagée.
- Les identifiants sont créés tous ensemble dès l'ouverture du compte Apple (D-2 : compte de la SARL dès son D-U-N-S, ou compte individuel de secours le 11 décembre), au plus tard le 18 décembre, puis l'autorisation est demandée pour chacun (risque R1). Le Report a son propre identifiant, à créer avec les autres.
- **Génération de la cible Report** : ni `react-native-device-activity` ni son fork de cibles (`@kingstinct/expo-apple-targets`) n'ont de type Report. Proposition : un plugin de configuration maison qui reprend le code du plugin Report d'`expo-screen-time` 0.4.0 (licence MIT), en gardant l'orthographe exacte du point d'extension `com.apple.deviceactivityui.report-extension`. Ajouter un second plugin de cibles risquerait de lire deux fois `targets/` (non vérifié). Décision d'architecture à prendre au démarrage (D-17).
- **Noms des identifiants** : la bibliothèque `react-native-device-activity` génère les cibles Monitor, ShieldConfiguration et ShieldAction avec des suffixes qui lui sont propres (`<base>.ActivityMonitorExtension`, `.ShieldConfiguration`, `.ShieldAction`). Avant de créer les identifiants chez Apple, lancer `expo prebuild` une fois et relever chaque `PRODUCT_BUNDLE_IDENTIFIER` dans le projet Xcode généré. Sa commande de préparation recopie aussi ses fichiers dans `targets/` : régler `copyToTargetFolder: false` pour ne pas écraser le code de Mahla.
- **Relevé du 9 décembre 2026** (`react-native-device-activity` 0.6.1, Expo SDK 58, `expo prebuild` sur un projet d'essai) : `<base>.ActivityMonitorExtension`, `<base>.ShieldAction`, `<base>.ShieldConfiguration`. Le README de la bibliothèque écrit `.ActivityMonitor`, à tort. Le Report et les widgets sont des cibles de Mahla : leurs suffixes sont fixés à `<base>.Report` et `<base>.Widgets`. App Group : `group.<base>`. La demande Family Controls est faite aussi pour les widgets, au cas où Stop écrirait lui-même dans ManagedSettings (section 5.2). Seul le titulaire du compte peut déposer les demandes ([Apple](https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement)). La dernière version de la bibliothèque date du 19 février 2026 : à surveiller au démarrage (D-8).
- L'extension Monitor a une limite de mémoire basse : 6 Mo selon un développeur, chiffre non officiel. Elle ne lit que la table partagée, au format compact, et n'embarque aucune bibliothèque lourde.

### 3.3 Le module Android

| Pièce | Rôle |
|---|---|
| Service de premier plan, type `specialUse` | Une boucle toutes les 0,75 seconde lit `UsageStatsManager` pour connaître l'app au premier plan. Elle compare l'heure à la table partagée et pose l'écran superposé si une règle s'applique. Elle mesure le temps cumulé des apps à risque pour l'invitation tunnel et le budget du jour, et l'additionne elle-même : `queryEvents` ne garde que quelques jours d'événements. |
| Écran superposé (`SYSTEM_ALERT_WINDOW`) | Les équivalents des boucliers, avec les mêmes textes que sur iOS. |
| Notification permanente | Exigée par le service. Elle annonce la prochaine prière et porte l'action Stop. Depuis Android 14, l'utilisateur peut la balayer, téléphone déverrouillé. Le service continue, mais l'action Stop disparaît : la tuile reste le chemin sûr ([changements de comportement d'Android 14](https://developer.android.com/about/versions/14/behavior-changes-all)). |
| Tuile des réglages rapides | Stop. |
| Récepteur de démarrage | Relance le service après un redémarrage. La compatibilité du type `specialUse` avec un lancement au démarrage sur Android 15 est **à vérifier**. |
| Battement de cœur | Le service écrit l'heure de son dernier passage. Si elle date de plus de 2 minutes quand l'app s'ouvre, l'accueil affiche « Verrou inactif : réparer » (EX-AND-03). |
| Relevé du temps d'écran | Totaux par app et par fenêtre de prière, à la minute, dans la base chiffrée, exclus de la sauvegarde, gardés 40 jours (cahier, section 7.8). Sur Android 8 et 8.1, le système ne donne pas les événements d'écran éteint : le service écoute `ACTION_SCREEN_OFF`. La ligne de base vient de `queryUsageStats`, sur les jours disponibles. |

**Téléphones à faible mémoire.** Depuis Android 10, `SYSTEM_ALERT_WINDOW` ne peut pas être accordée sur les téléphones Android Go et à faible mémoire : `canDrawOverlays()` y reste faux ([changements de comportement d'Android 10](https://developer.android.com/about/versions/10/behavior-changes-all)). L'app le détecte avec `ActivityManager.isLowRamDevice()` et le dit à l'accueil (EX-AND-05). Sur ces téléphones, l'accueil ne propose pas « Verrou inactif : réparer » (EX-AND-03) : aucune réparation n'existe. Le comportement des versions Go 11 à 16 et du Tecno de test reste à vérifier (`risques.md`, R6).

**Pas de service d'accessibilité ni de VPN en V1** (EX-AND-04). Le moteur JavaScript n'est jamais sur le chemin du blocage : la configuration passe par la table partagée (SharedPreferences), et le service est autonome.

## 4. Le moteur de planification

C'est le composant le plus risqué (risque R4). Il est isolé, testé seul, puis sur appareils.

### 4.1 La table partagée

- L'app calcule les horaires avec `adhan-js` pour les **30 jours à venir**, à chaque ouverture, à chaque changement de lieu, de méthode ou de fuseau, et une fois par jour en tâche de fond quand le système le permet.
- Elle écrit une table compacte dans l'App Group (iOS) ou les SharedPreferences (Android) : pour chaque jour, les instants Fajr, lever du soleil, Dhuhr, Asr, Maghrib, Isha et milieu de la nuit, en secondes UTC, plus le fuseau. Elle y ajoute les réglages du verrou (niveau, prières actives, iqama, vendredi) et les jetons opaques des apps à mettre en pause. Depuis iOS 26.5, ces jetons peuvent expirer. L'app écoute `TokenExpiryMessage`, rafraîchit les jetons avec `refresh` et réécrit la table ([Apple](https://developer.apple.com/documentation/managedsettings/managedsettingsstore/tokenexpirymessage)).
- **Les extensions et le service ne calculent jamais d'horaires.** Ils lisent la table. Il n'existe donc qu'une implémentation du calcul.
- **La table ne contient aucune donnée sensible** : ni habitude, ni espace discret, ni écart. Elle est lisible tant que l'appareil a été déverrouillé une fois depuis le démarrage (`completeUntilFirstUserAuthentication`), car l'extension doit pouvoir poser un bouclier à Fajr, téléphone verrouillé. L'état du verrou du jour y figure et s'efface au Fajr suivant (EX-REL-03).
- Si l'app n'a pas été ouverte depuis 30 jours, la table est épuisée : le verrou s'arrête (ouverture en cas de panne) et une notification invite à ouvrir l'app.

### 4.2 Planification sur iOS

- **Une activité par pause de prière et par jour**, nommée avec la date (`pause-asr-20270219`), non répétitive. Début : adhan plus le délai du niveau, ou l'iqama. Fin : fin du temps de la prière (registre RM-VER-06).
- **La pause d'Isha traverse minuit** (fin vers 0 h 30 à Paris en février) : elle est découpée en deux activités. Chaque activité doit durer au moins 15 minutes, sinon iOS la refuse ([Apple](https://developer.apple.com/documentation/deviceactivity/deviceactivitycenter/monitoringerror/intervaltooshort)). Or la fin tombe vers 0 h 08 à Strasbourg en février (12°). Si la partie après minuit dure moins de 15 minutes, la pause se lève à minuit. Le prototype du jour 2 teste ce cas.
- **Fenêtres surveillées pour l'invitation tunnel** : seulement la fenêtre en cours et la suivante, réarmées à chaque début de fenêtre.
- **Budget d'activités**, dans la limite de 20 imposée par iOS :

| Usage | Activités |
|---|---|
| Pauses de prière, aujourd'hui et demain | 10 au plus (12 avec le découpage d'Isha) |
| Fenêtres surveillées (tunnel) | 2 |
| Gardes de Stop et de friction | 2 |
| Budget du jour (seuil et avertissement à 5 minutes, sur la journée en cours) | 1, ou 2 pendant le passage à la journée suivante. La garde de 15 minutes de « Prolonger » prend la place de la garde de friction, inutile quand le budget est utilisé. |
| Réserve | 2 au moins |

- **Recharge de l'horizon** par l'app à chaque ouverture, et par l'extension Monitor à chaque `intervalDidStart` et `intervalDidEnd`.
- **Garde contre les fins parasites** : arrêter ou relancer une activité déclenche `intervalDidEnd`. L'extension ignore une fin reçue plus d'une minute avant l'heure de fin inscrite dans la table. Une activité en cours n'est jamais relancée sous le même nom.
- **Magasins nommés** : un `ManagedSettingsStore` par motif (`priere`, `stop`, `friction`, `budget`, `filtre`). Lever l'un ne touche pas aux autres. Quand le budget est utilisé, `budget` remplace `friction` jusqu'à la fin de la journée.
- **Budget du jour** : un `DeviceActivityEvent` sur la sélection des apps à risque, seuil égal au budget, avec `warningTime` de 5 minutes. La journée va de Maghrib à Maghrib (D-17) si le prototype (jour 2) montre que ce réarmement quotidien tient ; sinon, une activité répétitive de minuit à minuit. La relève du budget tombe à l'heure où finit la pause d'Asr et où commence la fenêtre de Maghrib ; la pause de Maghrib suit 5 à 15 minutes plus tard, ou à l'iqama. Le prototype vérifie que ces activités se relaient sans dépasser la limite d'iOS. « Prolonger » ouvre une garde de 15 minutes, le minimum d'iOS. Le seuil est posé sans `includesPastActivity` : le premier jour, il compte depuis l'activation. Un changement de budget s'applique à la journée suivante, car relancer une activité en cours est interdit (garde contre les fins parasites) et remettrait son compteur à zéro.
- **Seuils peu fiables** : des développeurs signalent des seuils déclenchés trop tôt, ou à usage compté deux fois. Avec `includesPastActivity`, le comptage part de l'heure ronde précédente. Un iPad ou un Mac qui partage Temps d'écran avec le même compte peut faire atteindre le seuil de l'iPhone (signalé sur les forums, [fil 857674](https://developer.apple.com/forums/thread/857674)). D'où « Ce chiffre me semble faux », qui lève le magasin `budget` pour la journée, et l'interrupteur RM-KS-05 par version d'iOS.
- **Lecture des minutes** : l'app iOS ne lit aucune minute d'usage en V1 (EX-BUD-06). Seule l'extension Report les affiche. L'accès aux données exactes, ouvert dans l'Union européenne depuis iOS 26.4, est en V2 (cahier, section 22).
- **Heure automatique** : `requireAutomaticDateAndTime` n'est posé que dans le magasin `priere`, pendant une pause (EX-VER-06).
- **Pas de `denyAppRemoval` en V1.** Des réglages restés coincés après désinstallation sont signalés sur les forums d'Apple ([forum 818905](https://developer.apple.com/forums/thread/818905)).

### 4.3 Ouverture en cas de panne

Le principe vaut sur les deux plateformes : **en cas de doute, le blocage s'ouvre.**

1. Chaque bouclier est inscrit dans la table avec son motif et son **heure de fin**.
2. À chaque réveil d'une extension, à chaque passage du service Android et à chaque ouverture de l'app, tout bouclier dont l'heure de fin est passée est levé.
3. **« Mes apps restent bloquées »** (Réglages et FAQ) vide tous les magasins, arrête toutes les surveillances et suspend le verrou jusqu'à ce que l'utilisateur le réactive. Il fonctionne hors ligne, en moins de 2 secondes (EX-MES-03).
4. **Interrupteurs à distance** : le fichier de configuration public peut désactiver le verrou, l'invitation tunnel ou la friction, globalement ou pour une version du système (registre, section 9). Ils ne peuvent qu'assouplir.
5. **Sortie de secours** toujours disponible, y compris en niveau Strict, après 30 secondes.
6. **Désinstallation** : sur iOS, le système retire les réglages de l'app. Les bogues connus sont suivis dans la FAQ, avec la marche à suivre (révoquer l'accès dans Réglages, Temps d'écran).

### 4.4 Android

- La boucle du service lit la table à chaque passage. Elle n'a pas besoin d'alarme exacte pour le verrou.
- Les alarmes exactes servent seulement à l'alarme de Fajr et du suhoor, avec l'autorisation « Alarmes et rappels » demandée à l'utilisateur. `USE_EXACT_ALARM` est réservée aux apps de réveil et n'est pas utilisée.
- Sur Android 13 et plus, l'heure du système est comparée à l'heure du réseau (`SystemClock.currentNetworkTimeClock`) : une heure manifestement modifiée est ignorée (cahier, section 6.8). Avant Android 13, l'app vérifie seulement que l'heure automatique est activée ([SystemClock](https://developer.android.com/reference/android/os/SystemClock)).

### 4.5 Tests du moteur

| Niveau | Cas |
|---|---|
| Tests unitaires de `core/` | Paris, 12°, 19/02/2027 : 06 h 43, 13 h 04, 15 h 48, 18 h 17, 19 h 26 ; Asr hanafite 16 h 30 (EX-VER-07). Passage de minuit. Changement d'heure du 28 mars 2027. Assouplir à 14 h, durcir à 14 h (EX-VER-03). Journée en Pause (EX-VER-10). Compteur qui ne décroît jamais, en tests de propriétés (EX-FEN-03). |
| Appareils réels | 3 iPhone (iOS 18, 26.5, 27) et 4 Android (Samsung, Xiaomi, Tecno, Pixel), 7 jours d'usage normal, sans Xcode branché : aucun bouclier coincé, chaque pause posée et levée à la minute près. Budget du jour : seuil atteint à 5 minutes près, deux jours de suite ; un iPhone couplé à un Mac sous macOS 27, partage entre appareils activé, pour voir si l'usage du Mac compte. |

## 5. Le bouton Stop

### 5.1 Chemins

| Point d'entrée | iOS | Android |
|---|---|---|
| Accueil | App au premier plan : écrit le magasin `stop`, ouvre le protocole. | Idem, la règle passe au service. |
| Centre de contrôle, écran verrouillé, bouton Action | Contrôle iOS 18 (`ControlWidget`). | Tuile des réglages rapides. |
| Notification tunnel, notification permanente | Action de notification. | Action de notification. |
| Bouclier | ShieldAction, puis ouverture de l'app (iOS 26.5) ou notification locale (avant 26.5). | Bouton de l'écran superposé. |

### 5.2 Stop sans ouvrir l'app

- **Option A**, à valider au jour 3 du prototype : le contrôle appelle un `LiveActivityIntent`. Le système lance l'app en arrière-plan, sans l'ouvrir. L'app écrit le magasin `stop`, puis démarre une Live Activity « Pause : 10 min » en V1.1.
- **Option B**, le repli : un `OpenIntent` ouvre l'app sur le protocole, et la pause commence à l'ouverture.
- Le cahier prévoit les deux cas (section 6.2, risque R3).

### 5.3 Durée de la pause

- iOS impose un intervalle de surveillance d'au moins 15 minutes. Une pause Stop de 5 ou 10 minutes est donc levée par l'un de ces quatre moyens, au premier qui survient :
  - l'app, si elle est au premier plan à l'heure de fin ;
  - le bouclier lui-même : passé l'heure de fin, son bouton principal devient « Rouvrir » et ShieldAction lève le magasin `stop` ;
  - une activité de garde de 15 minutes, dont la fin lève tout bouclier expiré ;
  - à tester au jour 3, avant de trancher D-5 : une activité de garde de 15 minutes avec un `warningTime` de 5 ou 10 minutes. L'extension reçoit `intervalWillEndWarning` 10 ou 5 minutes après le début et lève le magasin `stop` ([Apple](https://developer.apple.com/documentation/deviceactivity/deviceactivityschedule/warningtime)).
- **Conséquence** : si le quatrième moyen échoue et que l'utilisateur n'agit pas, une pause de 10 minutes peut durer jusqu'à 15 minutes. Si le prototype montre que c'est gênant, les durées proposées deviennent 15, 20 et 30 minutes. Le décideur tranche, puis le registre (RM-STP-01) est mis à jour.

## 6. Le cercle chiffré de bout en bout

Conception de l'auteur, à faire relire par un spécialiste de sécurité avant l'ouverture des cercles (risque R9).

### 6.1 Clés et lien d'invitation

- Le créateur génère, sur son téléphone, un identifiant de cercle aléatoire (128 bits) et une **clé de cercle** aléatoire (256 bits).
- Le lien d'invitation a la forme `https://<domaine>/c/#<identifiant>.<clé>`. La partie après `#` n'est jamais envoyée au serveur par le navigateur.
- Le lien ouvre l'app par lien universel (iOS) ou lien d'app (Android). Si l'app n'est pas installée, la page statique explique comment l'installer, puis demande de rouvrir le lien : sans kit d'attribution, le lien ne survit pas à l'installation.
- Une **capacité d'accès** est dérivée de la clé (HKDF, étiquette `acces`). Le serveur n'en garde qu'une empreinte. Il ne voit jamais la clé.

### 6.2 Ce qui est envoyé

| Message | Contenu chiffré (XChaCha20-Poly1305, clé du cercle) | Ce que le serveur voit en clair |
|---|---|---|
| Fiche de membre | pseudonyme | identifiant du cercle, jeton de membre aléatoire propre au cercle, empreinte d'un jeton de suppression |
| Réponse du matin | engagement tenu : oui ou non ; date | identifiant du cercle, date, empreinte d'un jeton de suppression ; **aucun jeton de membre** |
| Encouragement | identifiant d'un message fixe | identifiant du cercle, date |

- **Les réponses ne portent aucun identifiant de membre.** Ni le serveur ni les autres membres ne peuvent relier une réponse à une fiche.
- Le serveur refuse plus de réponses par jour qu'il n'y a de fiches dans le cercle.
- Les téléphones téléchargent les messages des 7 derniers jours, les déchiffrent et comptent. Le total ne s'affiche que si le cercle compte **au moins 5 membres** (EX-CER-01, registre RM-CER-01) et si **au moins 5 ont répondu** pour la nuit. Ce second seuil n'est ni dans le registre ni dans le cahier : il y entre après accord du décideur.
- **Quitter** : le téléphone envoie les jetons de suppression de tous ses messages, gardés localement. Le serveur les efface sous 24 heures (EX-CER-05). Un téléphone perdu ne peut pas le faire : ses messages partent avec la purge de fin de cercle.
- **Purge** : une tâche quotidienne (`pg_cron`) efface les cercles 30 jours après la fin de Chawwal (RM-CER-03).

### 6.3 Notifications du cercle

- Pas de notification envoyée par le serveur en V1 : un jeton de notification identifierait l'appareil.
- Le téléphone récupère les messages à l'ouverture et pendant les rafraîchissements en arrière-plan que le système accorde. La notification « 5 sur 6 ont tenu la nuit » est locale, et n'arrive que si un rafraîchissement a eu lieu.
- Le widget du cercle se met à jour selon le calendrier de WidgetKit, ou du widget Android.

### 6.4 Limites, dites honnêtement

- Le serveur voit le **nombre** de messages par cercle et par jour.
- L'hébergeur voit l'adresse IP de chaque requête. Elle n'est stockée dans aucune table. La durée de conservation des journaux de l'hébergeur est **à vérifier** et doit figurer dans l'AIPD.
- Quiconque possède le lien d'invitation peut lire les totaux du cercle. Le lien se partage donc en privé, et un cercle peut être recréé.

### 6.5 Interface du serveur

- Trois fonctions HTTP (Edge Functions) : créer un cercle, déposer un message, lire les messages d'un cercle depuis une date.
- Chaque appel présente la capacité d'accès. Les tables ne sont pas exposées directement : la clé anonyme de Supabase n'a aucun droit sur elles.
- Délai d'expiration de 10 secondes. En cas de panne, l'écran du cercle affiche le dernier état connu, avec sa date, et rien d'autre ne change dans l'app.

### 6.6 Remplaçabilité

Le serveur n'utilise que du Postgres standard et trois fonctions HTTP sans dépendance propre à Supabase (ni authentification Supabase, ni temps réel). Il peut être déplacé chez un autre hébergeur européen (Scaleway, OVHcloud) en une journée. Les données étant chiffrées et éphémères, il n'y a rien à migrer d'autre que les cercles en cours.

## 7. Le fichier de configuration public

- Un fichier JSON statique, **signé** (Ed25519). La clé publique est embarquée dans l'app. Un fichier mal signé est ignoré.
- **Contenu** :
  - les dates annoncées par chaque autorité (cahier, section 5.9) ;
  - l'annuaire des lignes d'aide, avec les dates de vérification ;
  - les interrupteurs de sécurité (registre, section 9) ;
  - la version minimale prise en charge ;
  - le manifeste des paquets de leçons (section 8).
- **Hébergement** statique, sans journal d'accès conservé par l'éditeur. La requête ne porte aucun identifiant, aucun paramètre et aucun en-tête propre à l'utilisateur.
- **Lecture** à l'ouverture de l'app et une fois par jour au plus en tâche de fond. En cas d'échec, la dernière version valide est utilisée, puis la version embarquée.
- **Publication** : le décideur signe le fichier sur son poste. Ni l'agent codeur ni la CI ne détiennent la clé privée.

## 8. Les contenus

- **Embarqués dans l'app** : le corpus relu, la phase 0, les leçons J1 à J10, tous les textes de sécurité et l'annuaire.
- **Paquets de leçons** (J11 à J30, Chawwal, consolidation) : fichiers de **texte seulement**, signés comme la configuration, téléchargés en avance. Aucun code n'est téléchargé (règle 2.5.2 de l'App Store). Si un paquet manque, la leçon du jour devient une révision embarquée.
- Chaque leçon est indexée sur le **jour n du Ramadan de l'utilisateur**, jamais sur une date (EX-VER-09).
- Une entrée du corpus sans relecteur ni date de relecture ne s'affiche pas (EX-REL-01). La règle vaut aussi pour les paquets.
- Texte arabe du Coran : Tanzil, sans modification, avec mention.

## 9. Données sur l'appareil

| Donnée | Stockage | Protection |
|---|---|---|
| Habitudes, plans, scènes futures, notes vocales, états des fenêtres | base SQLite chiffrée, dans le conteneur de l'app | clé dans le trousseau (iOS) ou le Keystore (Android), accessible seulement appareil déverrouillé ; protection de fichier complète ; exclue de la sauvegarde |
| Espace discret (Alcool, Regard) | même base, tables séparées | déchiffrées seulement après Face ID, Touch ID ou le code ; reverrouillage après 60 s en arrière-plan |
| Table partagée | App Group, SharedPreferences | aucune donnée sensible (section 4.1) ; « budget utilisé aujourd'hui » y figure et s'efface au début de la journée suivante |
| Minutes d'usage par app et par fenêtre (Android) | base SQLite chiffrée | exclues de la sauvegarde ; effacées après 40 jours |
| Réglages ordinaires | stockage clé-valeur | exclus de la sauvegarde |

- **Bibliothèques** : `expo-sqlite` avec SQLCipher, et `expo-secure-store` pour la clé. La prise en charge de SQLCipher par `expo-sqlite` est **à vérifier** au démarrage du projet. Sinon, une bibliothèque équivalente sera proposée au décideur.
- **Clé sur Android** : la restriction « appareil déverrouillé » (`setUnlockedDeviceRequired`) n'existe qu'à partir d'Android 9. Google signale des bogues jusqu'à Android 14, et `expo-secure-store` ne l'expose pas. Module natif ou autre protection à proposer au décideur ([KeyGenParameterSpec.Builder](https://developer.android.com/reference/android/security/keystore/KeyGenParameterSpec.Builder)).
- **Sauvegarde** : exclusion de la sauvegarde iCloud et de la sauvegarde Android (`dataExtractionRules` pour Android 12 et plus, `fullBackupContent` pour Android 8 à 11 ; [Android](https://developer.android.com/identity/data/autobackup)).
- **Export** : un fichier chiffré par une phrase choisie (dérivation Argon2id, chiffrement XChaCha20-Poly1305), partagé par la feuille de partage du système.
- **Tout effacer** : supprime la base et la clé, vide la table partagée et les magasins de réglages, quitte les cercles (EX-DON-04).

## 10. Notifications, alarmes, achats

### 10.1 Notifications et alarmes

- **Notifications locales seulement.** Un planificateur dans `core/` applique le plafond de 6 par jour et l'ordre de priorité du registre (RM-NOT-01).
- **Horizon de 2 jours** : iOS limite à 64 le nombre de notifications locales en attente.
- **Niveau urgent** (`timeSensitive` sur iOS) pour le préavis de pause et l'invitation tunnel seulement.
- **Alarmes** : AlarmKit sur iOS 26 et plus ; alarme exacte sur Android, si l'utilisateur l'autorise.

### 10.2 Achats

- **StoreKit 2** et **Google Play Billing**, appelés par une bibliothèque libre sans serveur (`expo-iap` ou `react-native-iap`, à choisir avec le décideur).
- Vérification des achats sur l'appareil. Aucune vérification serveur n'est nécessaire : « Je ne peux pas payer » débloque le Pass sans condition (EX-VAL-03), une fraude n'a donc pas d'enjeu.
- **Produits** : trois achats non renouvelables (Pass 60 jours à 4,99 €, 9,99 € et 14,99 €), et des codes d'offre pour « Offrir un Pass ». Côté Apple, les codes d'offre couvrent ces achats depuis iOS 16.3. Mais c'est l'éditeur qui crée les codes dans App Store Connect : un utilisateur ne peut pas en acheter un ([Apple](https://developer.apple.com/documentation/storekit/supporting-offer-codes-in-your-app)). Le chemin qui remet un code à celui qui offre est **à décrire** avec D-9. Côté Google, **à vérifier**.

## 11. Chaque flux du cahier a un chemin

| Flux (section du cahier) | Chemin |
|---|---|
| Horaires et fenêtres (4, 5.8) | `core/` (adhan-js) → base locale et table partagée |
| Verrou des prières (5) | table partagée → Monitor et ManagedSettings (iOS) ; service et écran superposé (Android) |
| J'ai prié, téléphone posé, secours (5.4, 5.5) | ShieldAction ou écran superposé → app → table partagée ; capteur d'orientation app ouverte |
| Stop (6.1 à 6.4) | section 5 |
| Invitation tunnel (6.5) | `DeviceActivityEvent` dans Monitor (iOS), temps cumulé du service (Android) → notification locale urgente |
| Friction (6.6) | magasin `friction` → bouclier → ShieldAction → séance de 10 min (activité de garde ; sans action, jusqu'à 15 min, comme Stop, section 5.3). Une activité de garde dure au moins 15 minutes. Pour reposer le bouclier à 10 minutes, tester une activité de 15 minutes avec un `warningTime` de 5 minutes (`intervalWillEndWarning`). Sinon, la séance dure 15 minutes et le cahier (6.6) le dit. |
| Budget du jour (7.8) | `DeviceActivityEvent` dans Monitor → magasin `budget` → bouclier → ShieldAction → app : attente de 2 min, puis garde de 15 min (iOS) ; temps cumulé du service → écran superposé (Android) |
| Mon temps d'écran (7.8) | extension Report (iOS) ; base locale chiffrée (Android) ; aucune sortie |
| Habitudes, espace discret (7) | base locale chiffrée |
| Après un écart (8) | app → base locale ; aucune sortie |
| Programme et leçons (9) | contenus embarqués et paquets signés (section 8) |
| Cercle et widget (10) | section 6 |
| Cartes partagées (11) | rendu sur l'appareil → feuille de partage ; aucune requête (EX-PAR-02) |
| Notifications (13) | planificateur local (section 10.1) |
| Dates du Ramadan, annuaire, interrupteurs (5.9, 17, 18) | fichier de configuration public (section 7) |
| Mesure (18) | consoles des stores ; cohorte de bêta ; formulaire prérempli envoyé par l'utilisateur |
| Pass (19) | StoreKit 2, Play Billing (section 10.2) |
| Export, effacement (16) | section 9 |

## 12. Contrôles automatiques (CI)

| Contrôle | Exigence |
|---|---|
| Aucun terme interdit dans les chaînes, la fiche des stores et le site (grille de vocabulaire) | EX-CNF-01, EX-CNF-05, EX-FEN-06 |
| Aucun texte de la liste interdite dans le dépôt (références et premiers mots) | EX-REL-02 |
| Toute entrée affichée du corpus a un relecteur et une date | EX-REL-01 |
| Toute modification de `config/registre.json` a sa ligne dans le journal du registre | registre, règles |
| Dates de vérification de l'annuaire de moins de 60 jours avant soumission | EX-SEC-02 |
| Aucune dépendance réseau hors liste autorisée (analyse des dépendances et des domaines contactés) | EX-DON-02 |
| Aucun texte en dur dans le code de l'interface | EX-LNG-01 |
| Tests unitaires et de propriétés de `core/` | section 4.5 |

## 13. Coûts de base

Estimations à confirmer ; ce ne sont pas des devis. Sources : [Supabase](https://supabase.com/pricing), [Expo](https://expo.dev/pricing), [Apple](https://developer.apple.com/programs/), rapport Android, section O.

| Poste | 1 000 utilisateurs actifs | 10 000 | 100 000 |
|---|---|---|---|
| Supabase (cercle) | 0 à 25 USD par mois | 25 USD | 25 à 110 USD |
| Builds EAS | 0 à 19 USD par mois | 19 USD | 19 à 199 USD |
| Hébergement statique (site, configuration) | 0 à 10 € par mois | idem | idem |
| Comptes développeur | 99 USD par an (Apple) ; 25 USD une fois (Google) | idem | idem |
| Commission des stores sur le Pass | 15 % (programmes pour petites entreprises) | idem | idem |
| **Total hors commission** | **environ 10 à 50 USD par mois** | **environ 45 à 60 USD** | **environ 60 à 320 USD** |

Sans analyse ni mise à jour à distance, les deux postes les plus chers du rapport Android disparaissent.

## 14. Critère de sortie de l'étape 2

- [x] Chaque flux du cahier a un chemin (section 11).
- [x] Le choix local ou distant est justifié (section 1).
- [x] Aucun service ne dépend d'un fournisseur non remplaçable pour des données de personnes (section 6.6 ; aucune donnée personnelle en clair hors de l'appareil).
- [ ] Stack confirmée par le prototype du jour 1 et par le décideur (D-8).
- [ ] Version minimale confirmée (D-13).
