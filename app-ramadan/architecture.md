# Architecture

Étape 2 du framework. Ce fichier dit sur quoi le produit repose, comment chaque flux du cahier des charges circule, ce qui se passe en cas de panne et ce que coûtent les services. Il est écrit pour l'agent codeur et pour l'exploitant.

- **Date** : 4 décembre 2026.
- **Statut** : recommandation, à valider par le décideur après le prototype de la semaine 1 (`risques.md`, section 4). Les choix marqués **[D-n]** sont dans `decisions.md`.
- **Ordre de priorité** : le cahier des charges décrit *quoi*, ce fichier décrit *comment*. En cas de contradiction, le cahier gagne et ce fichier est corrigé.

## 1. Les choix structurants

| Choix | Décision recommandée | Raison |
|---|---|---|
| Local ou distant | **Tout sur l'appareil**, sauf la cordée (chiffrée de bout en bout) et un fichier de configuration public en lecture seule. | Données religieuses et de santé (article 9 du RGPD) ; objectif « Données non collectées » ; fonctionnement en mode avion (EX-DON-05). |
| Plateformes | iOS et Android pour le Ramadan 2027 **[D-1]**, tranché le 11 décembre 2026. | Public francophone et maghrébin où Android pèse lourd ; peu de concurrents sérieux sur Android. Android porte le verrou complet si l'autorisation d'Apple tarde. |
| Stack **[D-8]** | **Natif**, tranché le 11 décembre 2026 : **SwiftUI** pour l'app iOS et ses extensions (Swift), **Kotlin avec Jetpack Compose** pour l'app Android et son service. | Accès direct aux API de Temps d'écran et d'Android, sans couche intermédiaire ; la dernière version de `react-native-device-activity` date du 19 février 2026. Coût : deux interfaces à écrire, et deux implémentations du cœur (ligne suivante). |
| Cœur | **Un cœur par plateforme**, en Swift et en Kotlin, tenus identiques par des cas de test communs (`core-tests/`, section 4.5), dont les horaires de référence d'[adhan-testdata](https://github.com/batoulapps/adhan-testdata). Recommandation de l'agent. | Chaque app se construit avec ses seuls outils (Xcode, Gradle). Kotlin Multiplatform donnerait un seul cœur, mais ajouterait un cadriciel Kotlin dans le projet Xcode : écarté en V1. |
| Version minimale **[D-13]** | **iOS 18** ; **Android 10 (API 29)**, tranché le 11 décembre 2026 ; API cible 36 (`targetSdkVersion`), exigée par Google Play depuis le 31 août 2026 ([Google Play](https://support.google.com/googleplay/android-developer/answer/11926878)). | iOS 18 apporte les contrôles du Centre de contrôle, qui portent Stop ; AlarmKit (iOS 26) et l'ouverture de l'app depuis le bouclier (iOS 26.5) sont conditionnels. Android 10 : moins de cas à tester ; les téléphones sous Android 8 et 9 sont exclus. |
| Serveur | **Supabase**, région **Paris (`eu-west-3`)**, pour la cordée seulement. | Postgres standard, remplaçable (section 6.6). La région « Europe » générique peut tomber hors de l'UE. ([Supabase](https://supabase.com/docs/guides/platform/regions)) |
| Kits tiers | **Aucun** kit d'analyse, de publicité, d'attribution ni de rapport de plantage. **Pas de RevenueCat ni de mise à jour à distance du code en V1.** | Ces services reçoivent des identifiants d'installation ou des historiques d'achat, ce qui contredit l'étiquette visée. Les achats passent directement par StoreKit 2 et Google Play Billing (section 10.2). |

## 2. Schéma d'ensemble

```mermaid
flowchart LR
  subgraph Tel["Téléphone de l'utilisateur"]
    subgraph App["App (SwiftUI sur iOS, Compose sur Android)"]
      UI["Écrans, programme, Ton mois, Stop"]
      Core["Cœur Swift ou Kotlin : horaires (Adhan), fenêtres, compteurs"]
      DB[("Base locale chiffrée\nhabitudes, espace discret, plans,\nmois clos")]
      Crypto["Chiffrement de la cordée\n(libsodium)"]
    end
    Shared[("Table partagée\nhoraires 30 j, pauses,\nheures de fin")]
    subgraph iOS["iOS (Swift)"]
      Mon["Extension Monitor\nplanification glissante"]
      ShC["Extension ShieldConfiguration\ntextes du bouclier"]
      ShA["Extension ShieldAction\nJ'ai prié, posé, secours"]
      Wid["Extension widgets\nécran verrouillé, cordée, contrôle Stop"]
      Rep["Extension Report\nMon temps d'écran, lecture seule"]
      MS["ManagedSettings\nmagasins nommés"]
    end
    subgraph And["Android (Kotlin)"]
      Svc["Service de premier plan\nboucle 0,75 s"]
      Ovl["Écran superposé"]
      Tile["Tuile Stop, notification"]
    end
  end
  Cfg["Fichier de configuration public signé\ndates des mois, annuaire, interrupteurs, paquets de leçons"]
  Srv[("Serveur de la cordée\nSupabase Paris\nmessages chiffrés seulement")]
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
  Crypto -- "messages chiffrés, jeton de cordée" --> Srv
  UI -- "StoreKit 2, Play Billing" --> Store
```

Version texte, pour les lecteurs qui n'affichent pas le schéma :

```
          ┌─────────────────────────── téléphone ───────────────────────────┐
          │  App (Swift/Kotlin) ── cœur : horaires, fenêtres ──► table partagée│
          │     │  base locale chiffrée (sensible)            │                │
          │     │                                    iOS : Monitor, Shield*,  │
          │     │                                    widgets ─► ManagedSettings│
          │     │                                    Android : service ─► écran│
          └─────┼──────────────────────────────────────────────────────────────┘
                ├─► config publique signée (lecture seule)
                ├─► serveur de la cordée, Paris (messages chiffrés)
                └─► stores (achats)
```

## 3. Les composants

### 3.1 Le dépôt

Un seul dépôt, créé sur un compte du décideur.

| Dossier | Contenu |
|---|---|
| `ios/` | Le projet Xcode : l'app SwiftUI, les extensions (Monitor, ShieldConfiguration, ShieldAction, Report, widgets) et le cœur Swift (paquet `Core`, testé seul). |
| `android/` | Le projet Gradle : l'app Compose, le service, l'écran superposé, la tuile, la santé du verrou, et le cœur Kotlin (module `core`, testé seul). |
| `core-tests/` | Les cas de test communs aux deux cœurs, en JSON : horaires de référence, fenêtres, bornes des mois, compteurs, objectif du jour, règles du verrou, plafond de notifications. Les deux cœurs les passent tous. |
| `contenus/` | `corpus.json`, les leçons, les chaînes de l'interface (`fr.json`). |
| `config/` | `registre.json` (copie du registre, hors de portée de l'agent), le schéma du fichier de configuration public, la clé publique de signature. |
| `serveur/` | Migrations SQL et fonctions de la cordée. |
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
| Widgets (WidgetKit) | Widget d'écran verrouillé, widget de la cordée, contrôle Stop (iOS 18). | non, sauf si Stop écrit lui-même dans ManagedSettings (voir 5.2) |

- Un **App Group** commun porte la table partagée.
- Les identifiants sont créés tous ensemble dès l'ouverture du compte Apple (D-2 : compte de la SARL dès son D-U-N-S, ou compte individuel de secours le 11 décembre), au plus tard le 18 décembre, puis l'autorisation est demandée pour chacun (risque R1). Le Report a son propre identifiant, à créer avec les autres.
- **Cible Report** : une cible Xcode ordinaire, avec le point d'extension `com.apple.deviceactivityui.report-extension`.
- **Noms des identifiants** : sans bibliothèque intermédiaire, Deen4grands choisit les suffixes. `<base>` = `com.<nom-de-la-sarl>.fenetres` (choix du décideur, 9 décembre 2026 ; nom exact de la SARL à fournir) ; extensions `<base>.Monitor`, `<base>.ShieldConfiguration`, `<base>.ShieldAction`, `<base>.Report`, `<base>.Widgets` ; App Group `group.<base>`. Les suffixes imposés par `react-native-device-activity` (`.ActivityMonitorExtension`, relevés le 9 décembre) ne servent plus depuis D-8. La demande Family Controls est faite aussi pour les widgets, au cas où Stop écrirait lui-même dans ManagedSettings (section 5.2). Seul le titulaire du compte peut déposer les demandes ([Apple](https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement)).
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
| Relevé du temps d'écran | Totaux par app et par fenêtre de prière, à la minute, dans la base chiffrée, exclus de la sauvegarde, gardés 40 jours (cahier, section 7.8). La ligne de base vient de `queryUsageStats`, sur les jours disponibles. |

**Téléphones à faible mémoire.** Depuis Android 10, `SYSTEM_ALERT_WINDOW` ne peut pas être accordée sur les téléphones Android Go et à faible mémoire : `canDrawOverlays()` y reste faux ([changements de comportement d'Android 10](https://developer.android.com/about/versions/10/behavior-changes-all)). L'app le détecte avec `ActivityManager.isLowRamDevice()` et le dit à l'accueil (EX-AND-05). Sur ces téléphones, l'accueil ne propose pas « Verrou inactif : réparer » (EX-AND-03) : aucune réparation n'existe. Le comportement des versions Go 11 à 16 et du Tecno de test reste à vérifier (`risques.md`, R6).

**Pas de service d'accessibilité ni de VPN en V1** (EX-AND-04). L'interface n'est jamais sur le chemin du blocage : la configuration passe par la table partagée (SharedPreferences), et le service est autonome.

## 4. Le moteur de planification

C'est le composant le plus risqué (risque R4). Il est isolé, testé seul, puis sur appareils.

### 4.1 La table partagée

- L'app calcule les horaires avec Adhan (`adhan-swift` sur iOS, `adhan-kotlin` sur Android, licence MIT) pour les **30 jours à venir**, à chaque ouverture, à chaque changement de lieu, de méthode ou de fuseau, et une fois par jour en tâche de fond quand le système le permet.
- Elle écrit une table compacte dans l'App Group (iOS) ou les SharedPreferences (Android) : pour chaque jour, les instants Fajr, lever du soleil, Dhuhr, Asr, Maghrib, Isha et milieu de la nuit, en secondes UTC, plus le fuseau. Elle y ajoute les réglages du verrou (niveau, prières actives, iqama, vendredi), les jetons opaques des apps à mettre en pause et ceux des apps toujours ouvertes (section 4.2). Depuis iOS 26.5, ces jetons peuvent expirer. L'app écoute `TokenExpiryMessage`, rafraîchit les jetons avec `refresh` et réécrit la table ([Apple](https://developer.apple.com/documentation/managedsettings/managedsettingsstore/tokenexpirymessage)).
- **Les extensions et le service ne calculent jamais d'horaires.** Ils lisent la table. Il existe donc une implémentation du calcul par plateforme, pas davantage, et les cas communs de `core-tests/` les tiennent identiques.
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
- **Apps toujours ouvertes** (cahier, section 5.7). La table partagée garde leurs jetons en deux listes : celle que l'utilisateur choisit (Messages et Plans, Téléphone et Réglages si le prototype montre qu'iOS les bloque, puis ses 10 apps au plus) et la place de Deen4kids, une app au plus, remplie par le bouton « Ajouter Deen4kids ». Apple ne donne à l'app que des jetons opaques, choisis dans le sélecteur du système ([Apple, FamilyActivityPicker](https://developer.apple.com/documentation/familycontrols/familyactivitypicker)) : seule cette place distingue Deen4kids des autres apps de la liste, et la tient hors du plafond de 10. Les jetons des deux listes s'appliquent dans les magasins `priere`, `stop`, `friction` et `budget` :
  - ils sont retirés de `shield.applications` avant l'écriture de chaque magasin. Ce retrait compare des jetons. `Token` est comparable (`Equatable`, [Apple](https://developer.apple.com/documentation/managedsettings/token)), mais la documentation ne dit pas qu'une même app garde toujours le même jeton. Des développeurs signalent des jetons qui changent et ne sont plus égaux ([forum 814571](https://developer.apple.com/forums/thread/814571), [forum 825251](https://developer.apple.com/forums/thread/825251)). Si Deen4kids est aussi choisie seule comme app à risque, son retrait est donc à vérifier au prototype (EX-VER-15) ;
  - une catégorie choisie est posée avec `.specific(_:except:)`, et « tout sauf l'essentiel » avec `.all(except:)`, ces jetons en exception. Apple le permet : les exceptions restent ouvertes même si leur catégorie est en pause ([Apple](https://developer.apple.com/documentation/managedsettings/shieldsettings/activitycategorypolicy/specific(_:except:))). Apple accepte 50 exceptions au plus ([Apple](https://developer.apple.com/documentation/managedsettings/shieldsettings/activitycategorypolicy/all(except:))) ; les deux listes en comptent 15 au plus ;
  - le jeton de Deen4kids est aussi retiré de la sélection des seuils du budget et de l'invitation tunnel. Mais un seuil (`DeviceActivityEvent`) n'accepte aucune exception ([Apple](https://developer.apple.com/documentation/deviceactivity/deviceactivityevent/init(applications:categories:webdomains:threshold:includespastactivity:))) : si une catégorie de cette sélection contient Deen4kids, son temps compte encore dans le budget et l'invitation tunnel. Elle n'est pas mise en pause pour autant. À vérifier au prototype ;
  - le magasin `filtre` (filtre web) ne pose pas de bouclier d'app : il n'est pas concerné.

  ManagedSettings décrit aussi `Application(bundleIdentifier:)` ([Apple](https://developer.apple.com/documentation/managedsettings/application/init(bundleidentifier:))), sans dire que l'objet obtenu porte un jeton utilisable dans un bouclier. Sa propriété `token` est facultative ([Apple](https://developer.apple.com/documentation/managedsettings/application/token)), et un développeur signale qu'elle reste vide ([forum 762941](https://developer.apple.com/forums/thread/762941)). L'identifiant d'une app n'est lisible que dans l'extension ShieldConfiguration ([Apple](https://developer.apple.com/documentation/managedsettings/application/bundleidentifier)). Une exemption automatique sur iOS est donc peu probable : à vérifier au prototype. Si elle marche, elle remplace le bouton, avec l'accord du décideur.

  Pour ce Ramadan, Deen4kids est prévue en app web seulement ; les stores viennent dans une version suivante (dépôt de Deen4kids, `architecture.md`, ligne « Pile validée (D-32) »). Qu'une app web ajoutée à l'écran d'accueil apparaisse dans le sélecteur, comme app ou comme site, et qu'elle reste ouverte quand Safari est en pause (« tout sauf l'essentiel », ou Safari choisi comme app à risque), est à vérifier au prototype.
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
- **Apps toujours ouvertes** (cahier, section 5.7). Le service ne pose jamais l'écran superposé sur un paquet de la liste, quelle que soit la règle : pause de prière, « tout sauf l'essentiel » compris, Stop, friction, budget. Deen4kids y entre d'office, sans geste de l'utilisateur, par son identifiant de paquet écrit dans le code : à reporter quand il sera fixé ; il suivra le domaine de Deen4kids (dépôt de Deen4kids, `architecture.md`, section 2.6). Le service compare cet identifiant au paquet au premier plan : si Deen4kids n'est pas installée, la règle ne change rien. Il ne compte pas non plus le temps de Deen4kids dans l'invitation tunnel ni dans le budget. Pour savoir si elle est installée (liste des apps toujours ouvertes dans Réglages), l'app déclare ce paquet dans `<queries>` ([Android, visibilité des paquets](https://developer.android.com/training/package-visibility/declaring)), sans `QUERY_ALL_PACKAGES` (`recherche/plateforme-android-stack.md`, B5). Tant que Deen4kids n'est qu'une app web (section 4.2), elle n'a pas cet identifiant. Installée depuis Chrome, elle reçoit un paquet de la forme `org.chromium.webapk.<empreinte>`, tirée de son manifeste ([Chromium, identifiants des apps web](https://chromium.googlesource.com/chromium/src/+/HEAD/components/webapps/docs/identifiers.md)). Ce que voit le service au premier plan, ce paquet ou le navigateur, est à vérifier au prototype.

### 4.5 Tests du moteur

| Niveau | Cas |
|---|---|
| Tests des deux cœurs sur `core-tests/` | Horaires de référence d'adhan-testdata. Paris, 12°, 19/02/2027 : 06 h 43, 13 h 04, 15 h 48, 18 h 17, 19 h 26 ; Asr hanafite 16 h 30 (EX-VER-07). Passage de minuit. Changement d'heure du 28 mars 2027. Assouplir à 14 h, durcir à 14 h (EX-VER-03). Journée en Pause (EX-VER-10). Compteur qui ne décroît jamais, en tests de propriétés (EX-FEN-03). Bornes des mois (section 9.1) : mois de 29 et de 30 jours ; début au Maghrib (1er Ramadan 1448 le lundi 8 février 2027 : le mois commence au Maghrib du dimanche 7 février) ; décalage d'un jour ; fermeture au Maghrib qui ouvre le mois suivant. Un cas ajouté à `core-tests/` est exécuté par les deux cœurs. |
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
  - à tester au jour 3, pour confirmer D-5 : une activité de garde de 15 minutes avec un `warningTime` de 5 ou 10 minutes. L'extension reçoit `intervalWillEndWarning` 10 ou 5 minutes après le début et lève le magasin `stop` ([Apple](https://developer.apple.com/documentation/deviceactivity/deviceactivityschedule/warningtime)).
- **Conséquence** : si le quatrième moyen échoue et que l'utilisateur n'agit pas, une pause de 10 minutes peut durer jusqu'à 15 minutes. Si le prototype montre que c'est gênant, les durées proposées deviennent 15, 20 et 30 minutes. Le décideur tranche, puis le registre (RM-STP-01) est mis à jour.

## 6. La cordée chiffrée de bout en bout

Conception de l'auteur, à faire relire par un spécialiste de sécurité avant l'ouverture des cordées (risque R9).

### 6.1 Clés et lien d'invitation

- Le créateur génère, sur son téléphone, un identifiant de cordée aléatoire (128 bits) et une **clé de cordée** aléatoire (256 bits).
- Le lien d'invitation a la forme `https://<domaine>/c/#<identifiant>.<clé>`. La partie après `#` n'est jamais envoyée au serveur par le navigateur.
- Le lien ouvre l'app par lien universel (iOS) ou lien d'app (Android). Si l'app n'est pas installée, la page statique explique comment l'installer, puis demande de rouvrir le lien : sans kit d'attribution, le lien ne survit pas à l'installation.
- Une **capacité d'accès** est dérivée de la clé (HKDF, étiquette `acces`). Le serveur n'en garde qu'une empreinte. Il ne voit jamais la clé.

### 6.2 Ce qui est envoyé

| Message | Contenu chiffré (XChaCha20-Poly1305, clé de la cordée) | Ce que le serveur voit en clair |
|---|---|---|
| Fiche de membre | pseudonyme | identifiant de la cordée, jeton de membre aléatoire propre à la cordée, empreinte d'un jeton de suppression |
| Réponse du matin | engagement tenu : oui ou non ; date | identifiant de la cordée, date, empreinte d'un jeton de suppression ; **aucun jeton de membre** |
| Encouragement | identifiant d'un message fixe | identifiant de la cordée, date |

- **Les réponses ne portent aucun identifiant de membre.** Ni le serveur ni les autres membres ne peuvent relier une réponse à une fiche.
- Le serveur refuse plus de réponses par jour qu'il n'y a de fiches dans la cordée.
- Les téléphones téléchargent les messages des 7 derniers jours, les déchiffrent et comptent. Le total ne s'affiche que si la cordée compte **au moins 5 membres** (EX-CER-01, registre RM-CER-01) et si **au moins 5 ont répondu** pour la nuit. Ce second seuil n'est ni dans le registre ni dans le cahier : il y entre après accord du décideur.
- **Quitter** : le téléphone envoie les jetons de suppression de tous ses messages, gardés localement. Le serveur les efface sous 24 heures (EX-CER-05). Un téléphone perdu ne peut pas le faire : ses messages partent avec la purge de fin de cordée.
- **Purge** : une tâche quotidienne (`pg_cron`) efface les cordées 30 jours après la fin de Chawwal (RM-CER-03).

### 6.3 Notifications de la cordée

- Pas de notification envoyée par le serveur en V1 : un jeton de notification identifierait l'appareil.
- Le téléphone récupère les messages à l'ouverture et pendant les rafraîchissements en arrière-plan que le système accorde. La notification « 5 sur 6 ont tenu la nuit » est locale, et n'arrive que si un rafraîchissement a eu lieu.
- Le widget de la cordée se met à jour selon le calendrier de WidgetKit, ou du widget Android.

### 6.4 Limites, dites honnêtement

- Le serveur voit le **nombre** de messages par cordée et par jour.
- L'hébergeur voit l'adresse IP de chaque requête. Elle n'est stockée dans aucune table. La durée de conservation des journaux de l'hébergeur est **à vérifier** et doit figurer dans l'AIPD.
- Quiconque possède le lien d'invitation peut lire les totaux de la cordée. Le lien se partage donc en privé, et une cordée peut être recréée.

### 6.5 Interface du serveur

- Trois fonctions HTTP (Edge Functions) : créer une cordée, déposer un message, lire les messages d'une cordée depuis une date.
- Chaque appel présente la capacité d'accès. Les tables ne sont pas exposées directement : la clé anonyme de Supabase n'a aucun droit sur elles.
- Délai d'expiration de 10 secondes. En cas de panne, l'écran de la cordée affiche le dernier état connu, avec sa date, et rien d'autre ne change dans l'app.

### 6.6 Remplaçabilité

Le serveur n'utilise que du Postgres standard et trois fonctions HTTP sans dépendance propre à Supabase (ni authentification Supabase, ni temps réel). Il peut être déplacé chez un autre hébergeur européen (Scaleway, OVHcloud) en une journée. Les données étant chiffrées et éphémères, il n'y a rien à migrer d'autre que les cordées en cours.

## 7. Le fichier de configuration public

- Un fichier JSON statique, **signé** (Ed25519). La clé publique est embarquée dans l'app. Un fichier mal signé est ignoré.
- **Contenu** :
  - le premier jour de chaque mois hégirien, pour chaque source de dates de la liste du cahier (section 5.9) : chaque mois, et plus seulement le Ramadan et l'Aïd (D-19, section 9.1) ;
  - l'annuaire des lignes d'aide, avec les dates de vérification ;
  - les interrupteurs de sécurité (registre, section 9) ;
  - la version minimale prise en charge ;
  - le manifeste des paquets de leçons (section 8).
- **Hébergement** statique, sans journal d'accès conservé par l'éditeur. La requête ne porte aucun identifiant, aucun paramètre et aucun en-tête propre à l'utilisateur.
- **Lecture** à l'ouverture de l'app et une fois par jour au plus en tâche de fond. En cas d'échec, la dernière version valide est utilisée, puis la version embarquée.
- **Publication** : le décideur signe le fichier sur son poste. Ni l'agent codeur ni la CI ne détiennent la clé privée. Les dates couvrant chaque mois, la publication suit les annonces des sources, mois après mois.

## 8. Les contenus

- **Embarqués dans l'app** : le corpus relu, la phase 0, les leçons J1 à J10, tous les textes de sécurité et l'annuaire.
- **Paquets de leçons** (J11 à J30, Chawwal, consolidation) : fichiers de **texte seulement**, signés comme la configuration, téléchargés en avance. Aucun code n'est téléchargé (règle 2.5.2 de l'App Store). Si un paquet manque, la leçon du jour devient une révision embarquée.
- Chaque leçon est indexée sur le **jour n du Ramadan de l'utilisateur**, jamais sur une date (EX-VER-09). Les carreaux, eux, suivent le mois hégirien en cours (section 9.1).
- Une entrée du corpus sans relecteur ni date de relecture ne s'affiche pas (EX-REL-01). La règle vaut aussi pour les paquets.
- Texte arabe du Coran : Tanzil, sans modification, avec mention.

## 9. Données sur l'appareil

| Donnée | Stockage | Protection |
|---|---|---|
| Habitudes, plans, scènes futures, notes vocales, états des fenêtres | base SQLite chiffrée, dans le conteneur de l'app | clé dans le trousseau (iOS) ou le Keystore (Android), accessible seulement appareil déverrouillé ; protection de fichier complète ; exclue de la sauvegarde |
| Espace discret (Alcool, Regard) | même base, tables séparées | déchiffrées seulement après Face ID, Touch ID ou le code ; reverrouillage après 60 s en arrière-plan |
| Table partagée | App Group, SharedPreferences | aucune donnée sensible (section 4.1) ; « budget utilisé aujourd'hui » y figure et s'efface au début de la journée suivante |
| Minutes d'usage par app et par fenêtre (Android) | base SQLite chiffrée | exclues de la sauvegarde ; effacées après 40 jours |
| Mois clos, un par mois hégirien | même base SQLite chiffrée | même protection ; exclus de la sauvegarde ; gardés jusqu'à « Tout effacer » (section 9.1) |
| Réglages ordinaires | stockage clé-valeur | exclus de la sauvegarde |

- **Bibliothèques** : SQLCipher Community Edition (licence de type BSD), par `SQLCipher.swift` (Swift Package Manager) sur iOS et `net.zetetic:sqlcipher-android` sur Android ([Zetetic](https://www.zetetic.net/sqlcipher/ios-tutorial/), [SQLCipher Android](https://github.com/sqlcipher/sqlcipher-android)). Clé dans le trousseau (iOS) et le Keystore (Android).
- **Clé sur Android** : la restriction « appareil déverrouillé » (`setUnlockedDeviceRequired`, Android 9 et plus) est toujours disponible avec Android 10 minimum. Le code Kotlin l'appelle directement. Google signale des bogues jusqu'à Android 14 : comportement à vérifier sur les quatre téléphones de test ([KeyGenParameterSpec.Builder](https://developer.android.com/reference/android/security/keystore/KeyGenParameterSpec.Builder)).
- **Sauvegarde** : exclusion de la sauvegarde iCloud et de la sauvegarde Android (`dataExtractionRules` pour Android 12 et plus, `fullBackupContent` pour Android 10 et 11 ; [Android](https://developer.android.com/identity/data/autobackup)).
- **Export** : un fichier chiffré par une phrase choisie (dérivation Argon2id, chiffrement XChaCha20-Poly1305), partagé par la feuille de partage du système.
- **Tout effacer** : supprime la base et la clé, donc les mois clos, vide la table partagée et les magasins de réglages, quitte les cordées (EX-DON-04).

### 9.1 Le mois hégirien et les mois clos

Le mois de l'app est le mois hégirien en cours, et plus seulement le Ramadan (D-19, tranchée le 14 décembre 2026 ; cahier, section 4.11). Chaque mois a 29 ou 30 jours, un carreau par jour. Le Ramadan est l'un de ces mois ; ses leçons et ses phases restent indexées sur le jour n du Ramadan de l'utilisateur (section 8).

**Bornes du mois.** Le cœur les calcule ; les cas communs sont dans `core-tests/` (section 4.5).
- Un jour du mois va de Maghrib à Maghrib, comme la journée du budget (D-17). Le mois commence au Maghrib qui ouvre son premier jour : pour un 1er Ramadan 1448 le lundi 8 février 2027, au Maghrib du dimanche 7 février. Le Maghrib vient des horaires calculés (section 4.1).
- Une fenêtre appartient au jour où elle commence (cahier, section 4.1). Avec des jours de Maghrib à Maghrib, la fenêtre de Maghrib à Isha et la nuit ouvrent donc le carreau, et les fenêtres de Fajr à Maghrib le ferment. Le dernier carreau est complet au Maghrib qui ouvre le mois suivant (cahier, sections 4.1 et 4.11). Le décideur a choisi cette borne le 14 décembre 2026, et les planches 01, 04 et 09 la suivent (`charte.md`, section 9). L'accord avec la Pause, qui va de Fajr à Fajr, est **à trancher** (cahier, section 4.11).
- Le repli de minuit à minuit prévu pour le budget (D-17, section 4.2) vient d'une limite des activités de surveillance d'iOS. Les bornes des mois ne passent par aucune activité : le cœur les calcule seul.

**Début de chaque mois.**
- Le premier jour de chaque mois vient de la source de dates choisie par l'utilisateur (cahier, section 5.9), lue dans le fichier de configuration public (section 7).
- Ramadan et Chawwal : la question du soir du 29 (« … commence-t-il demain pour toi ? ») fixe le début ; le 1er Chawwal est le jour de l'Aïd. La réponse de l'utilisateur prime toujours.
- Autres mois : pas de question. Un réglage décale d'un jour le début d'un mois ; le choix de l'utilisateur prime sur la source.
- La réponse du soir du 29 et le décalage sont gardés dans l'enregistrement du mois (ci-dessous). Rien ne quitte l'appareil.
- Si aucune date n'est connue pour le mois suivant (source sans annonce, fichier injoignable, version embarquée trop ancienne), le comportement est **à décider**. Un mois hégirien n'a jamais plus de 30 jours, ce qui borne l'attente.

**Modèle de données.**
- Un enregistrement par mois hégirien : l'année et le mois hégiriens, le premier jour retenu, la réponse du soir du 29 ou le décalage s'il y en a, le nombre de jours (29 ou 30), et pour chaque jour les états de ses cinq fenêtres, tels que « Ton mois » les montre (cahier, sections 4.2, 4.7 et 4.11).
- Seul le mois en cours change, sous la réserve qui suit. Au Maghrib qui ouvre le mois suivant, il devient un mois clos : il est rangé dans « Mes mois », et « Ton mois » repart sur une grille vide.
- Deux règles regardent en arrière et touchent encore le dernier carreau d'un mois clos, jusqu'au Fajr qui suit la fermeture : l'écart déclaré après coup sur l'une des deux dernières fenêtres achevées (EX-FEN-04), et la reprise d'une fenêtre en terre quand la fenêtre suivante, la première du mois nouveau, est tenue (EX-FEN-05). Un décalage du début du mois réglé après coup toucherait aussi un mois clos (cahier, section 4.11). Mettre à jour le mois clos ou le figer à sa fermeture : **à trancher** par le décideur.
- La trentième case en contour seul d'un mois de 29 jours est un rendu (`charte.md`, section 2.2), pas une donnée.
- Aucun historique de prière : les états portent sur les habitudes, jamais sur la prière (cahier, section 4.7 ; `AGENTS.md`, 4.3).
- **Stockage** : la base SQLite chiffrée, avec la même protection que les états des fenêtres, hors de la sauvegarde, jamais dans la table partagée (section 4.1). Les mois clos restent sur l'appareil jusqu'à « Tout effacer », qui les supprime avec le reste (EX-DON-04).
- **Aucune sortie** : aucun mois ne quitte l'appareil. En V1, seule la carte de l'Aïd se partage (cahier, section 11) ; aucun autre mois n'a de carte.
- **Après le parcours de 90 jours**, les fenêtres et les carreaux continuent mois après mois. Gratuit ou payant : section 10.2.

## 10. Notifications, alarmes, achats

### 10.1 Notifications et alarmes

- **Notifications locales seulement.** Un planificateur dans `core/` applique le plafond de 6 par jour et l'ordre de priorité du registre (RM-NOT-01).
- **Horizon de 2 jours** : iOS limite à 64 le nombre de notifications locales en attente.
- **Niveau urgent** (`timeSensitive` sur iOS) pour le préavis de pause et l'invitation tunnel seulement.
- **Alarmes** : AlarmKit sur iOS 26 et plus ; alarme exacte sur Android, si l'utilisateur l'autorise.

### 10.2 Achats

- **StoreKit 2** et **Google Play Billing Library**, appelés directement, sans bibliothèque tierce ni serveur.
- Vérification des achats sur l'appareil. Aucune vérification serveur n'est nécessaire : « Je ne peux pas payer » débloque le Pass sans condition (EX-VAL-03), une fraude n'a donc pas d'enjeu.
- **Produits** : trois achats non renouvelables (Pass 60 jours à 4,99 €, 9,99 € et 14,99 €), et des codes d'offre pour « Offrir un Pass ». Côté Apple, les codes d'offre couvrent ces achats depuis iOS 16.3. Mais c'est l'éditeur qui crée les codes dans App Store Connect : un utilisateur ne peut pas en acheter un ([Apple](https://developer.apple.com/documentation/storekit/supporting-offer-codes-in-your-app)). Le chemin qui remet un code à celui qui offre est **à décrire** avec D-9. Côté Google, **à vérifier**.
- **Après J90** : les fenêtres et les carreaux continuent mois après mois (D-19, section 9.1). Ce qui est gratuit ou payant après le parcours de 90 jours n'est pas tranché : la question reste ouverte avec D-9.

## 11. Chaque flux du cahier a un chemin

| Flux (section du cahier) | Chemin |
|---|---|
| Horaires et fenêtres (4, 5.8) | cœur Swift ou Kotlin (Adhan) → base locale et table partagée |
| Verrou des prières (5) | table partagée → Monitor et ManagedSettings (iOS) ; service et écran superposé (Android) |
| Apps toujours ouvertes, Deen4kids comprise (5.7) | jetons en exception dans les magasins `priere`, `stop`, `friction` et `budget` (iOS, section 4.2) ; paquets jamais couverts par l'écran superposé (Android, section 4.4) |
| J'ai prié, téléphone posé, secours (5.4, 5.5) | ShieldAction ou écran superposé → app → table partagée ; capteur d'orientation app ouverte |
| Stop (6.1 à 6.4) | section 5 |
| Invitation tunnel (6.5) | `DeviceActivityEvent` dans Monitor (iOS), temps cumulé du service (Android) → notification locale urgente |
| Friction (6.6) | magasin `friction` → bouclier → ShieldAction → séance de 10 min (activité de garde ; sans action, jusqu'à 15 min, comme Stop, section 5.3). Une activité de garde dure au moins 15 minutes. Pour reposer le bouclier à 10 minutes, tester une activité de 15 minutes avec un `warningTime` de 5 minutes (`intervalWillEndWarning`). Sinon, la séance dure 15 minutes et le cahier (6.6) le dit. |
| Budget du jour (7.8) | `DeviceActivityEvent` dans Monitor → magasin `budget` → bouclier → ShieldAction → app : attente de 2 min, puis garde de 15 min (iOS) ; temps cumulé du service → écran superposé (Android) |
| Mon temps d'écran (7.8) | extension Report (iOS) ; base locale chiffrée (Android) ; aucune sortie |
| Habitudes, espace discret (7) | base locale chiffrée |
| Ton mois, Mes mois (4.7, 4.11, 12) | cœur (bornes des mois) → base locale chiffrée (section 9.1) ; aucune sortie |
| Après un écart (8) | app → base locale ; aucune sortie |
| Programme et leçons (9) | contenus embarqués et paquets signés (section 8) |
| Cordée et widget (10) | section 6 |
| Cartes partagées (11) | rendu sur l'appareil → feuille de partage ; aucune requête (EX-PAR-02) |
| Notifications (13) | planificateur local (section 10.1) |
| Dates des mois hégiriens, Ramadan et Aïd compris ; annuaire, interrupteurs (5.9, 17, 18) | fichier de configuration public (section 7) ; bornes des mois par le cœur (section 9.1) |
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
| Tests des deux cœurs sur les cas communs de `core-tests/` | section 4.5 |

## 13. Coûts de base

Estimations à confirmer ; ce ne sont pas des devis. Sources : [Supabase](https://supabase.com/pricing), [Apple](https://developer.apple.com/programs/), rapport Android, section O.

| Poste | 1 000 utilisateurs actifs | 10 000 | 100 000 |
|---|---|---|---|
| Supabase (cordée) | 0 à 25 USD par mois | 25 USD | 25 à 110 USD |
| Builds iOS (Xcode Cloud : 25 heures par mois incluses dans l'abonnement Apple) ; builds Android sur l'ordinateur du décideur | 0 USD par mois | 0 USD | à vérifier au-delà de 25 heures |
| Hébergement statique (site, configuration) | 0 à 10 € par mois | idem | idem |
| Comptes développeur | 99 USD par an (Apple) ; 25 USD une fois (Google) | idem | idem |
| Commission des stores sur le Pass | 15 % (programmes pour petites entreprises) | idem | idem |
| **Total hors commission** | **environ 0 à 35 USD par mois** | **environ 25 à 35 USD** | **environ 25 à 120 USD** |

Sans analyse ni mise à jour à distance, les deux postes les plus chers du rapport Android disparaissent.

## 14. Critère de sortie de l'étape 2

- [x] Chaque flux du cahier a un chemin (section 11).
- [x] Le choix local ou distant est justifié (section 1).
- [x] Aucun service ne dépend d'un fournisseur non remplaçable pour des données de personnes (section 6.6 ; aucune donnée personnelle en clair hors de l'appareil).
- [x] Stack tranchée par le décideur le 11 décembre 2026 : natif (D-8).
- [x] Version minimale tranchée le 11 décembre 2026 : iOS 18, Android 10 (D-13).
