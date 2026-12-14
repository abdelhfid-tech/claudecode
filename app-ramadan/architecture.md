# Architecture

Étape 2 du framework. Ce fichier dit sur quoi le produit repose, comment chaque flux du cahier des charges circule, ce qui se passe en cas de panne et ce que coûtent les services. Il est écrit pour l'agent codeur et pour l'exploitant.

- **Date** : 4 décembre 2026.
- **Mise à jour du 14 décembre 2026 (D-20)** : comptes obligatoires et données sur le serveur, chiffrées de bout en bout. Sections 1, 2, 3, 4.1, 4.3, 6, 7, 9, 9.1, 10 à 14 revues ; nouvelle section 15. Le principe est tranché ; le moyen est proposé, à trancher.
- **Statut** : recommandation, à valider par le décideur après le prototype de la semaine 1 (`risques.md`, section 4). Les choix marqués **[D-n]** sont dans `decisions.md`.
- **Ordre de priorité** : le cahier des charges décrit *quoi*, ce fichier décrit *comment*. En cas de contradiction, le cahier gagne et ce fichier est corrigé.

## 1. Les choix structurants

| Choix | Décision recommandée | Raison |
|---|---|---|
| Local ou distant **[D-20]** | **Compte obligatoire ; le téléphone reste la source, et une copie chiffrée de bout en bout part sur le serveur** (tranché le 14 décembre 2026 ; moyen proposé, section 15). Tout ce qui décrit la personne est chiffré sur le téléphone avant de partir ; le serveur ne lit que l'adresse, l'état du Pass et des dates. **Restent sur l'appareil** : données de Temps d'écran, jetons d'apps, état du verrou du jour, coordonnées, et la liste de la section 15.4. Plus la cordée (chiffrée, canal à part) et un fichier de configuration public en lecture seule. *Jusqu'au 14 décembre 2026 : tout sur l'appareil, sauf la cordée et le fichier de configuration.* | Le forfait « all » de Deen4parents et Deen4kids ne se reconnaît d'une app à l'autre que par un compte (règles 3.1.1 et 3.1.3(b) d'Apple). Données religieuses et de santé (article 9 du RGPD), d'où le chiffrement de bout en bout. Le verrou marche en mode avion (EX-DON-05). L'objectif « Données non collectées » est abandonné : l'adresse, l'identifiant et les achats sont collectés (D-20). |
| Plateformes | iOS et Android pour le Ramadan 2027 **[D-1]**, tranché le 11 décembre 2026. | Public francophone et maghrébin où Android pèse lourd ; peu de concurrents sérieux sur Android. Android porte le verrou complet si l'autorisation d'Apple tarde. |
| Stack **[D-8]** | **Natif**, tranché le 11 décembre 2026 : **SwiftUI** pour l'app iOS et ses extensions (Swift), **Kotlin avec Jetpack Compose** pour l'app Android et son service. | Accès direct aux API de Temps d'écran et d'Android, sans couche intermédiaire ; la dernière version de `react-native-device-activity` date du 19 février 2026. Coût : deux interfaces à écrire, et deux implémentations du cœur (ligne suivante). |
| Cœur | **Un cœur par plateforme**, en Swift et en Kotlin, tenus identiques par des cas de test communs (`core-tests/`, section 4.5), dont les horaires de référence d'[adhan-testdata](https://github.com/batoulapps/adhan-testdata). Recommandation de l'agent. | Chaque app se construit avec ses seuls outils (Xcode, Gradle). Kotlin Multiplatform donnerait un seul cœur, mais ajouterait un cadriciel Kotlin dans le projet Xcode : écarté en V1. |
| Version minimale **[D-13]** | **iOS 18** ; **Android 10 (API 29)**, tranché le 11 décembre 2026 ; API cible 36 (`targetSdkVersion`), exigée par Google Play depuis le 31 août 2026 ([Google Play](https://support.google.com/googleplay/android-developer/answer/11926878)). | iOS 18 apporte les contrôles du Centre de contrôle, qui portent Stop ; AlarmKit (iOS 26) et l'ouverture de l'app depuis le bouclier (iOS 26.5) sont conditionnels. Android 10 : moins de cas à tester ; les téléphones sous Android 8 et 9 sont exclus. |
| Serveur | **Supabase**, région **Paris (`eu-west-3`)**. Depuis D-20 : comptes, coffre chiffré, droits du Pass et cordée (section 15.3), dans une organisation Supabase propre à Deen4parents (proposé). *Jusqu'au 14 décembre 2026 : pour la cordée seulement.* | Postgres standard, remplaçable (sections 6.6 et 15.3). La région « Europe » générique peut tomber hors de l'UE. ([Supabase](https://supabase.com/docs/guides/platform/regions)) |
| Compte **[D-20]** | Adresse e-mail et code à 6 chiffres reçu par courriel, sans mot de passe ; propre à Deen4parents, sans lien avec Deen4kids avant la 2.0 (proposé, section 15.2). | Le plus simple qui reconnaît un achat sur un autre appareil. Pas de connexion avec Apple ni Google en V1 (règle 4.8). |
| Chiffrement des données **[D-20]** | De bout en bout : clé de 256 bits créée sur le téléphone, AES-256-GCM, CryptoKit (iOS) et Tink (Android) ; la clé suit par le trousseau iCloud ou Block Store, plus une clé de secours (proposé, section 15.5). | « Ou alors c'est chiffré trouve le bon moyen » (le porteur, 14 décembre 2026). Même l'éditeur ne peut pas savoir quelles habitudes une personne suit. |
| Kits tiers | **Aucun** kit d'analyse, de publicité, d'attribution ni de rapport de plantage. **Pas de RevenueCat ni de mise à jour à distance du code en V1.** Ni Firebase ni Sentry, que Deen4kids utilise. | Ces services reçoivent des identifiants d'installation ou des historiques d'achat. Cela contredisait l'étiquette « Données non collectées », qui n'est plus visée depuis D-20. La règle reste : aucun tiers ne doit pouvoir relier un appareil à l'usage d'une app religieuse (`AGENTS.md`, 4.2). Les achats passent directement par StoreKit 2 et Google Play Billing (section 10.2). |

## 2. Schéma d'ensemble

```mermaid
flowchart LR
  subgraph Tel["Téléphone de l'utilisateur"]
    subgraph App["App (SwiftUI sur iOS, Compose sur Android)"]
      UI["Écrans, programme, Ton mois, Stop, Mon compte"]
      Core["Cœur Swift ou Kotlin : horaires (Adhan), fenêtres, compteurs"]
      DB[("Base locale chiffrée\nhabitudes, espace discret, plans,\nmois clos, file d'envoi")]
      Crypto["Chiffrement de la cordée\n(libsodium)"]
      Vault["Coffre : chiffrement de bout en bout\n(CryptoKit, Tink)"]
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
  subgraph Sup["Supabase Paris, organisation Deen4parents (D-20)"]
    Acc[("Comptes, coffre, droits du Pass\nadresse lisible ; blocs illisibles")]
    Srv[("Cordée\nmessages chiffrés, sans session")]
  end
  Key[("Trousseau iCloud ou Block Store\nclé de compte seulement,\nchiffrée de bout en bout")]
  Mail["Fournisseur de courriel\ncode de connexion"]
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
  DB --> Vault
  Vault -- "blocs chiffrés, session du compte" --> Acc
  Vault -- "clé de compte" --> Key
  Acc -- "code à 6 chiffres" --> Mail
  UI -- "StoreKit 2, Play Billing" --> Store
  UI -- "transaction signée" --> Acc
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
                ├─► config publique signée (lecture seule, sans session)
                ├─► serveur Deen4parents, Paris : compte, Pass, coffre (blocs chiffrés)
                │       └─► fournisseur de courriel (code de connexion)
                ├─► serveur de la cordée, Paris (messages chiffrés, sans session)
                ├─► trousseau iCloud ou Block Store (clé de compte seulement)
                └─► stores (achats)
```

Depuis D-20 (14 décembre 2026), le compte et le coffre ne sont jamais sur le chemin du blocage : les extensions iOS et le service Android n'appellent aucun serveur (section 15.7).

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
| `serveur/` | Migrations SQL et fonctions de la cordée. Depuis D-20 : aussi les fonctions du compte, du coffre, des droits du Pass et de la suppression, et les tests pgTAP des droits d'accès (section 15.3). |
| `site/` | Le site statique : page d'invitation, politique de confidentialité, mentions légales, CGU, « Ce que nous ne faisons pas », `security.txt`. Depuis D-20 : la page web de suppression du compte, exigée par Google Play (section 15.8), et les CGU qui couvrent le compte. Depuis D-21 : les pages `cadre/` et `frame/` et leurs 4 PDF fixes (cahier, section 11.1). |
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
- **Noms des identifiants** : sans bibliothèque intermédiaire, Deen4parents choisit les suffixes. `<base>` = `com.<nom-de-la-sarl>.fenetres` (choix du décideur, 9 décembre 2026 ; nom exact de la SARL à fournir) ; extensions `<base>.Monitor`, `<base>.ShieldConfiguration`, `<base>.ShieldAction`, `<base>.Report`, `<base>.Widgets` ; App Group `group.<base>`. Les suffixes imposés par `react-native-device-activity` (`.ActivityMonitorExtension`, relevés le 9 décembre) ne servent plus depuis D-8. La demande Family Controls est faite aussi pour les widgets, au cas où Stop écrirait lui-même dans ManagedSettings (section 5.2). Seul le titulaire du compte peut déposer les demandes ([Apple](https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement)).
- L'extension Monitor a une limite de mémoire basse : 6 Mo selon un développeur, chiffre non officiel. Elle ne lit que la table partagée, au format compact, et n'embarque aucune bibliothèque lourde.
- **Depuis D-20, proposé** : le domaine associé du site (`webcredentials:`) permet d'enregistrer la clé de secours dans l'app Mots de passe (section 15.5). Aucune extension n'accède au compte, au coffre ni au réseau du compte. Les identifiants, le groupe d'apps et les catégories de notifications gardent des noms neutres, sans nom d'habitude (section 15.9).

### 3.3 Le module Android

| Pièce | Rôle |
|---|---|
| Service de premier plan, type `specialUse` | Une boucle toutes les 0,75 seconde lit `UsageStatsManager` pour connaître l'app au premier plan. Elle compare l'heure à la table partagée et pose l'écran superposé si une règle s'applique. Elle mesure le temps cumulé des apps à risque pour l'invitation tunnel et le budget du jour, et l'additionne elle-même : `queryEvents` ne garde que quelques jours d'événements. |
| Écran superposé (`SYSTEM_ALERT_WINDOW`) | Les équivalents des boucliers, avec les mêmes textes que sur iOS. |
| Notification permanente | Exigée par le service. Elle annonce la prochaine prière et porte l'action Stop. Depuis Android 14, l'utilisateur peut la balayer, téléphone déverrouillé. Le service continue, mais l'action Stop disparaît : la tuile reste le chemin sûr ([changements de comportement d'Android 14](https://developer.android.com/about/versions/14/behavior-changes-all)). |
| Tuile des réglages rapides | Stop. |
| Récepteur de démarrage | Relance le service après un redémarrage. La compatibilité du type `specialUse` avec un lancement au démarrage sur Android 15 est **à vérifier**. |
| Battement de cœur | Le service écrit l'heure de son dernier passage. Si elle date de plus de 2 minutes quand l'app s'ouvre, l'accueil affiche « Verrou inactif : réparer » (EX-AND-03). |
| Relevé du temps d'écran | Totaux par app et par fenêtre de prière, à la minute, dans la base chiffrée, exclus de la sauvegarde, gardés 40 jours (cahier, section 7.8). La ligne de base vient de `queryUsageStats`, sur les jours disponibles. Depuis D-20 : jamais envoyés au serveur, même chiffrés (proposé, section 15.4). |

**Téléphones à faible mémoire.** Depuis Android 10, `SYSTEM_ALERT_WINDOW` ne peut pas être accordée sur les téléphones Android Go et à faible mémoire : `canDrawOverlays()` y reste faux ([changements de comportement d'Android 10](https://developer.android.com/about/versions/10/behavior-changes-all)). L'app le détecte avec `ActivityManager.isLowRamDevice()` et le dit à l'accueil (EX-AND-05). Sur ces téléphones, l'accueil ne propose pas « Verrou inactif : réparer » (EX-AND-03) : aucune réparation n'existe. Le comportement des versions Go 11 à 16 et du Tecno de test reste à vérifier (`risques.md`, R6).

**Pas de service d'accessibilité ni de VPN en V1** (EX-AND-04). L'interface n'est jamais sur le chemin du blocage : la configuration passe par la table partagée (SharedPreferences), et le service est autonome.

## 4. Le moteur de planification

C'est le composant le plus risqué (risque R4). Il est isolé, testé seul, puis sur appareils.

### 4.1 La table partagée

- L'app calcule les horaires avec Adhan (`adhan-swift` sur iOS, `adhan-kotlin` sur Android, licence MIT) pour les **30 jours à venir**, à chaque ouverture, à chaque changement de lieu, de méthode ou de fuseau, et une fois par jour en tâche de fond quand le système le permet.
- Elle écrit une table compacte dans l'App Group (iOS) ou les SharedPreferences (Android) : pour chaque jour, les instants Fajr, lever du soleil, Dhuhr, Asr, Maghrib, Isha et milieu de la nuit, en secondes UTC, plus le fuseau. Elle y ajoute les réglages du verrou (niveau, prières actives, iqama, vendredi), les jetons opaques des apps à mettre en pause et ceux des apps toujours ouvertes (section 4.2). Depuis iOS 26.5, ces jetons peuvent expirer. L'app écoute `TokenExpiryMessage`, rafraîchit les jetons avec `refresh` et réécrit la table ([Apple](https://developer.apple.com/documentation/managedsettings/managedsettingsstore/tokenexpirymessage)).
- **Les extensions et le service ne calculent jamais d'horaires.** Ils lisent la table. Il existe donc une implémentation du calcul par plateforme, pas davantage, et les cas communs de `core-tests/` les tiennent identiques.
- **La table ne contient aucune donnée sensible** : ni habitude, ni espace discret, ni écart. Depuis D-20, ni jeton de session, ni identifiant de compte, ni adresse e-mail, ni clé du coffre. Elle est lisible tant que l'appareil a été déverrouillé une fois depuis le démarrage (`completeUntilFirstUserAuthentication`), car l'extension doit pouvoir poser un bouclier à Fajr, téléphone verrouillé. L'état du verrou du jour y figure et s'efface au Fajr suivant (EX-REL-03). Il ne part jamais au serveur, même chiffré : les sauvegardes du serveur garderaient des jours passés (proposé, section 15.4).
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
7. **Le compte n'est jamais sur le chemin du blocage** (D-20). Une session expirée, un compte supprimé depuis un autre téléphone, un serveur en panne ou un courriel qui n'arrive pas ne posent aucun bouclier et n'en retiennent aucun. « Mes apps restent bloquées » marche aussi sans compte, sans session et avant la création du compte (section 15.7).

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

**Depuis D-20 (14 décembre 2026), proposé.** La cordée garde son canal à part : ses requêtes ne portent ni jeton de session ni identifiant de compte (EX-CER-02), et un test réseau le vérifie. Les clés des cordées rejointes sont sauvegardées dans le bloc 0 du coffre, chiffré (section 15.4) : un nouveau téléphone retrouve ses cordées. La relecture couvre aussi le schéma de clés du coffre (section 15.5).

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

- Pas de notification envoyée par le serveur en V1 : un jeton de notification identifierait l'appareil. Depuis D-20, le serveur du compte connaît déjà le compte ; la règle reste, pour que rien ne relie un appareil à une cordée, et parce qu'aucun kit de notification n'est ajouté (proposé).
- Le téléphone récupère les messages à l'ouverture et pendant les rafraîchissements en arrière-plan que le système accorde. La notification « 5 sur 6 ont tenu la nuit » est locale, et n'arrive que si un rafraîchissement a eu lieu.
- Le widget de la cordée se met à jour selon le calendrier de WidgetKit, ou du widget Android.

### 6.4 Limites, dites honnêtement

- Le serveur voit le **nombre** de messages par cordée et par jour.
- L'hébergeur voit l'adresse IP de chaque requête. Elle n'est stockée dans aucune table. La durée de conservation des journaux de l'hébergeur est **à vérifier** et doit figurer dans l'AIPD. Mise à jour du 14 décembre 2026 : sur l'offre Pro, les journaux de la plateforme sont gardés 7 jours ([Supabase](https://supabase.com/docs/guides/platform/logs)). Avec D-20, Supabase Auth garde aussi l'adresse IP et le type d'appareil des sessions du compte (section 15.3) ; les requêtes de la cordée, elles, ne portent pas la session.
- Quiconque possède le lien d'invitation peut lire les totaux de la cordée. Le lien se partage donc en privé, et une cordée peut être recréée.

### 6.5 Interface du serveur

- Trois fonctions HTTP (Edge Functions) : créer une cordée, déposer un message, lire les messages d'une cordée depuis une date.
- Chaque appel présente la capacité d'accès. Les tables ne sont pas exposées directement : la clé anonyme de Supabase n'a aucun droit sur elles. Depuis D-20, la même règle vaut pour les tables du compte et du coffre, vérifiée par des tests pgTAP (section 15.3).
- Délai d'expiration de 10 secondes. En cas de panne, l'écran de la cordée affiche le dernier état connu, avec sa date, et rien d'autre ne change dans l'app.

### 6.6 Remplaçabilité

Le serveur n'utilise que du Postgres standard et trois fonctions HTTP sans dépendance propre à Supabase (ni authentification Supabase, ni temps réel). Il peut être déplacé chez un autre hébergeur européen (Scaleway, OVHcloud) en une journée. Les données étant chiffrées et éphémères, il n'y a rien à migrer d'autre que les cordées en cours.

**Depuis D-20 (14 décembre 2026), ce paragraphe ne vaut plus que pour la cordée.** Le compte utilise Supabase Auth (proposé), et les comptes, les droits du Pass et les coffres sont à migrer avec elle. La sortie reste possible (Postgres standard, fonctions simples, coffres illisibles par l'hébergeur), mais elle est plus lourde, et « en une journée » n'est plus réaliste (durée à estimer). Procédure de sortie : section 15.3.

## 7. Le fichier de configuration public

- Un fichier JSON statique, **signé** (Ed25519). La clé publique est embarquée dans l'app. Un fichier mal signé est ignoré.
- **Contenu** :
  - le premier jour de chaque mois hégirien, pour chaque source de dates de la liste du cahier (section 5.9) : chaque mois, et plus seulement le Ramadan et l'Aïd (D-19, section 9.1) ;
  - l'annuaire des lignes d'aide, avec les dates de vérification ;
  - les interrupteurs de sécurité (registre, section 9) ;
  - la version minimale prise en charge ;
  - le manifeste des paquets de leçons (section 8).
- **Hébergement** statique, sans journal d'accès conservé par l'éditeur. La requête ne porte aucun identifiant, aucun paramètre et aucun en-tête propre à l'utilisateur. Depuis D-20, cela reste vrai avec un compte : le fichier se lit sans session, et un test réseau le vérifie.
- **Lecture** à l'ouverture de l'app et une fois par jour au plus en tâche de fond. En cas d'échec, la dernière version valide est utilisée, puis la version embarquée.
- **Publication** : le décideur signe le fichier sur son poste. Ni l'agent codeur ni la CI ne détiennent la clé privée. Les dates couvrant chaque mois, la publication suit les annonces des sources, mois après mois.

## 8. Les contenus

- **Embarqués dans l'app** : le corpus relu, la phase 0, les leçons J1 à J10, tous les textes de sécurité et l'annuaire.
- **Paquets de leçons** (J11 à J30, Chawwal, consolidation) : fichiers de **texte seulement**, signés comme la configuration, téléchargés en avance. Aucun code n'est téléchargé (règle 2.5.2 de l'App Store). Si un paquet manque, la leçon du jour devient une révision embarquée.
- Chaque leçon est indexée sur le **jour n du Ramadan de l'utilisateur**, jamais sur une date (EX-VER-09). Les carreaux, eux, suivent le mois hégirien en cours (section 9.1).
- Une entrée du corpus sans relecteur ni date de relecture ne s'affiche pas (EX-REL-01). La règle vaut aussi pour les paquets.
- Texte arabe du Coran : Tanzil, sans modification, avec mention.

## 9. Données sur l'appareil

Depuis D-20 (14 décembre 2026), le téléphone reste la source : le coffre du serveur n'est qu'une copie chiffrée de bout en bout (section 15). La dernière colonne dit ce qui en part.

| Donnée | Stockage | Protection | Au serveur depuis D-20 (proposé, section 15.4) |
|---|---|---|---|
| Habitudes, plans, scènes futures, notes vocales, états des fenêtres | base SQLite chiffrée, dans le conteneur de l'app | clé dans le trousseau (iOS) ou le Keystore (Android), accessible seulement appareil déverrouillé ; protection de fichier complète ; exclue de la sauvegarde | blocs 0 et 1 du coffre, chiffrés ; les notes vocales restent sur le téléphone en V1 |
| Espace discret (Alcool, Regard) | même base, tables séparées | déchiffrées seulement après Face ID, Touch ID ou le code ; reverrouillage après 60 s en arrière-plan | bloc 2 du coffre, chiffré avec une sous-clé en plus |
| Table partagée | App Group, SharedPreferences | aucune donnée sensible (section 4.1) ; « budget utilisé aujourd'hui » y figure et s'efface au début de la journée suivante | jamais |
| Minutes d'usage par app et par fenêtre (Android) | base SQLite chiffrée | exclues de la sauvegarde ; effacées après 40 jours | jamais |
| Mois clos, un par mois hégirien | même base SQLite chiffrée | même protection ; exclus de la sauvegarde ; gardés jusqu'à « Effacer ce téléphone » ou « Supprimer mon compte » (section 9.1) | bloc 1 du coffre, chiffré |
| Réglages ordinaires | stockage clé-valeur | exclus de la sauvegarde | bloc 0 du coffre, chiffré ; jamais les coordonnées |
| Clé de compte **[D-20]** | trousseau synchronisé (iOS) ; Block Store (Android) | chiffrés de bout en bout par Apple et Google ; jamais envoyée en clair (section 15.5) | seulement enveloppée par la clé de secours, ou par le secret d'un transfert |
| Jeton de session **[D-20]** | trousseau `ThisDeviceOnly` (iOS) ; Keystore (Android) | jamais synchronisé, jamais dans la table partagée, jamais dans un journal | présenté au serveur du compte, jamais à celui de la cordée |
| File d'envoi du coffre **[D-20]** | même base SQLite chiffrée | même protection | part groupée, chiffrée (section 15.6) |

- **Bibliothèques** : SQLCipher Community Edition (licence de type BSD), par `SQLCipher.swift` (Swift Package Manager) sur iOS et `net.zetetic:sqlcipher-android` sur Android ([Zetetic](https://www.zetetic.net/sqlcipher/ios-tutorial/), [SQLCipher Android](https://github.com/sqlcipher/sqlcipher-android)). Clé dans le trousseau (iOS) et le Keystore (Android).
- **Clé sur Android** : la restriction « appareil déverrouillé » (`setUnlockedDeviceRequired`, Android 9 et plus) est toujours disponible avec Android 10 minimum. Le code Kotlin l'appelle directement. Google signale des bogues jusqu'à Android 14 : comportement à vérifier sur les quatre téléphones de test ([KeyGenParameterSpec.Builder](https://developer.android.com/reference/android/security/keystore/KeyGenParameterSpec.Builder)).
- **Sauvegarde** : exclusion de la sauvegarde iCloud et de la sauvegarde Android (`dataExtractionRules` pour Android 12 et plus, `fullBackupContent` pour Android 10 et 11 ; [Android](https://developer.android.com/identity/data/autobackup)). Depuis D-20, la copie de sauvegarde est le coffre chiffré du serveur. Seule la clé de compte va dans le trousseau iCloud, jamais le coffre : la règle 5.1.3(ii) d'Apple (pas de données de santé dans iCloud) ne semble pas touchée (à vérifier).
- **Export** : un fichier chiffré par une phrase choisie (dérivation Argon2id, chiffrement XChaCha20-Poly1305), partagé par la feuille de partage du système. Depuis D-20 : aussi un export lisible (JSON), après Face ID ou le code, car le serveur ne peut rendre que du chiffré (RGPD, art. 15 et 20 ; section 15.8).
- **Effacer** : depuis D-20 (proposé), trois gestes distincts (section 15.8). « Effacer ce téléphone » supprime la base et la clé locale, donc les mois clos de ce téléphone, vide la table partagée et les magasins de réglages, lève les boucliers ; il ne touche ni au compte, ni au coffre, ni aux cordées (EX-DON-04). « Supprimer mon compte » fait tout cela, quitte les cordées et efface le compte et le coffre sur le serveur (EX-CPT-15). « Effacer l'espace discret » ne vise que l'espace discret (sous-clé et bloc 2). *Jusqu'au 14 décembre 2026, un seul geste, « Tout effacer », supprimait tout et quittait les cordées.*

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
- La réponse du soir du 29 et le décalage sont gardés dans l'enregistrement du mois (ci-dessous). Jusqu'au 14 décembre 2026, rien ne quittait l'appareil. Depuis D-20, rien ne part en clair : l'enregistrement part dans le bloc 1 du coffre, chiffré de bout en bout (section 15.4).
- Si aucune date n'est connue pour le mois suivant (source sans annonce, fichier injoignable, version embarquée trop ancienne), le comportement est **à décider**. Un mois hégirien n'a jamais plus de 30 jours, ce qui borne l'attente.

**Modèle de données.**
- Un enregistrement par mois hégirien : l'année et le mois hégiriens, le premier jour retenu, la réponse du soir du 29 ou le décalage s'il y en a, le nombre de jours (29 ou 30), et pour chaque jour les états de ses cinq fenêtres, tels que « Ton mois » les montre (cahier, sections 4.2, 4.7 et 4.11).
- Seul le mois en cours change, sous la réserve qui suit. Au Maghrib qui ouvre le mois suivant, il devient un mois clos : il est rangé dans « Mes mois », et « Ton mois » repart sur une grille vide.
- Deux règles regardent en arrière et touchent encore le dernier carreau d'un mois clos, jusqu'au Fajr qui suit la fermeture : l'écart déclaré après coup sur l'une des deux dernières fenêtres achevées (EX-FEN-04), et la reprise d'une fenêtre en terre quand la fenêtre suivante, la première du mois nouveau, est tenue (EX-FEN-05). Un décalage du début du mois réglé après coup toucherait aussi un mois clos (cahier, section 4.11). Mettre à jour le mois clos ou le figer à sa fermeture : **à trancher** par le décideur.
- La trentième case en contour seul d'un mois de 29 jours est un rendu (`charte.md`, section 2.2), pas une donnée.
- Aucun historique de prière : les états portent sur les habitudes, jamais sur la prière (cahier, section 4.7 ; `AGENTS.md`, 4.3).
- **Stockage** : la base SQLite chiffrée, avec la même protection que les états des fenêtres, hors de la sauvegarde, jamais dans la table partagée (section 4.1). Depuis D-20 (proposé) : une copie chiffrée des mois clos part dans le bloc 1 du coffre ; « Supprimer mon compte » efface les deux (EX-CPT-15), « Effacer ce téléphone » la copie locale seulement (EX-DON-04 ; section 15.8). *Jusqu'au 14 décembre 2026 : les mois clos restaient sur l'appareil jusqu'à « Tout effacer ».* La durée de conservation (RM-FEN-04) s'applique sur le téléphone, qui réécrit ensuite le coffre ; le serveur ne peut pas purger ce qu'il ne lit pas.
- **Aucune sortie en clair** : jusqu'au 14 décembre 2026, aucun mois ne quittait l'appareil ; depuis D-20, les mois partent seulement chiffrés, dans le coffre, que l'éditeur ne peut pas lire. En V1, seule la carte de l'Aïd se partage (cahier, section 11) ; aucun autre mois n'a de carte.
- **Après le parcours de 90 jours**, les fenêtres et les carreaux continuent mois après mois. Gratuit ou payant : section 10.2.

## 10. Notifications, alarmes, achats

### 10.1 Notifications et alarmes

- **Notifications locales seulement.** Un planificateur dans `core/` applique le plafond de 6 par jour et l'ordre de priorité du registre (RM-NOT-01). Depuis D-20, le serveur du compte n'envoie aucune notification non plus (proposé). Les textes restent neutres ; rien pour l'espace discret par défaut (EX-NOT-02, EX-NOT-03). Les courriels du compte suivent la même discrétion (section 15.9).
- **Horizon de 2 jours** : iOS limite à 64 le nombre de notifications locales en attente.
- **Niveau urgent** (`timeSensitive` sur iOS) pour le préavis de pause et l'invitation tunnel seulement.
- **Alarmes** : AlarmKit sur iOS 26 et plus ; alarme exacte sur Android, si l'utilisateur l'autorise.

### 10.2 Achats

- **StoreKit 2** et **Google Play Billing Library**, appelés directement, sans bibliothèque tierce. *Jusqu'au 14 décembre 2026 : sans serveur.*
- Vérification des achats sur l'appareil. Aucun contrôle anti-fraude n'est nécessaire : « Je ne peux pas payer » débloque le Pass sans condition (EX-VAL-03), une fraude n'a donc pas d'enjeu. Depuis D-20, le serveur vérifie la signature d'un achat seulement pour l'enregistrer (point suivant).
- **Depuis D-20, proposé : le serveur garde les droits du Pass.** But : retrouver le Pass sur un autre téléphone, puis émettre le bon du forfait « all » en 2.0 (section 15.10). Ce n'est pas un contrôle anti-fraude.
  - L'app envoie la transaction signée par le store à la fonction `droit-enregistrer`, qui en vérifie la signature et garde : produit au nom neutre (`pass_60j`), date de fin, plateforme, empreinte de la transaction, `appAccountToken` aléatoire. Aucune habitude.
  - Sans réseau, StoreKit 2 et Play Billing gardent l'état sur l'appareil. Si le serveur et l'appareil ne sont pas d'accord, l'appareil gagne jusqu'à la vérification suivante.
  - Plus tard : les notifications serveur d'Apple et de Google (remboursement), et la vérification par l'App Store Server API et la Google Play Developer API (à vérifier au moment de les brancher).
  - Tout achat reconnu dans une app doit aussi y être en vente (règle 3.1.3(b), [Apple](https://developer.apple.com/app-store/review/guidelines/)).
  - Libellés neutres : « Pass 60 jours » (« 60-day Pass »). Le reçu d'un organisateur de famille Apple ou Google porte ce nom ([Apple](https://support.apple.com/en-ie/108774)).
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
| Mon temps d'écran (7.8) | extension Report (iOS) ; base locale chiffrée (Android) ; aucune sortie, même avec le compte (DPLA 3.3.3(P), section 15.4) |
| Habitudes, espace discret (7) | base locale chiffrée → coffre chiffré de bout en bout, blocs 0 et 2 (D-20, section 15) |
| Ton mois, Mes mois (4.7, 4.11, 12) | cœur (bornes des mois) → base locale chiffrée (section 9.1) → bloc 1 du coffre ; aucune sortie en clair |
| Après un écart (8) | app → base locale → bloc 1 du coffre, envoi groupé avec un délai tiré au hasard, jamais juste après l'écart ; aucune sortie en clair |
| Sécurité alcool (7.4, 17) | depuis l'espace discret, à l'activation du module ; ou depuis « Besoin d'aide maintenant », par une ligne neutre, sans compte, sans Face ID, sans réseau (EX-SEC-01, section 15.9) |
| Compte : création, connexion, nouveau téléphone (D-20) | app → Supabase Auth (code par courriel) ; clé par le trousseau iCloud, Block Store, l'ancien téléphone ou la clé de secours (sections 15.2 et 15.5) |
| Sauvegarde du coffre (D-20) | base locale → file d'envoi → fonctions `coffre-*` (section 15.6) ; jamais depuis une extension |
| Supprimer mon compte (D-20) | app → cordées quittées → `supprimer-compte` → effacement local ; page web pour Google Play (section 15.8) |
| Programme et leçons (9) | contenus embarqués et paquets signés (section 8) |
| Cordée et widget (10) | section 6 |
| Cartes partagées (11) | rendu sur l'appareil → feuille de partage ; aucune requête (EX-PAR-02) |
| Cadre de l'Aïd (11.1, D-21) | fichier fixe du site ; l'app ouvre l'adresse dans le navigateur du système ; ni requête de l'app, ni code d'impression (EX-PAR-05) |
| Notifications (13) | planificateur local (section 10.1) |
| Dates des mois hégiriens, Ramadan et Aïd compris ; annuaire, interrupteurs (5.9, 17, 18) | fichier de configuration public (section 7) ; bornes des mois par le cœur (section 9.1) |
| Mesure (18) | consoles des stores ; cohorte de bêta ; formulaire prérempli envoyé par l'utilisateur |
| Pass (19) | StoreKit 2, Play Billing (section 10.2) → droits enregistrés au serveur du compte (D-20) |
| Export, effacement (16) | sections 9 et 15.8 |

## 12. Contrôles automatiques (CI)

| Contrôle | Exigence |
|---|---|
| Aucun terme interdit dans les chaînes, la fiche des stores et le site (grille de vocabulaire) | EX-CNF-01, EX-CNF-05, EX-FEN-06 |
| Aucun texte de la liste interdite dans le dépôt (références et premiers mots) | EX-REL-02 |
| Toute entrée affichée du corpus a un relecteur et une date | EX-REL-01 |
| Toute modification de `config/registre.json` a sa ligne dans le journal du registre | registre, règles |
| Dates de vérification de l'annuaire de moins de 60 jours avant soumission | EX-SEC-02 |
| Aucune dépendance réseau hors liste autorisée (analyse des dépendances et des domaines contactés). Depuis D-20, la liste compte le domaine du serveur du compte ; ni Firebase ni Sentry. | EX-DON-02 |
| Aucun texte en dur dans le code de l'interface | EX-LNG-01 |
| Tests des deux cœurs sur les cas communs de `core-tests/` | section 4.5 |
| Aucun mot sensible (liste à valider) dans les noms du serveur, les identifiants de produits, les liens profonds, les identifiants d'extensions, les catégories de notifications, les modèles de courriels et les fichiers des fiches | D-20, section 15.9 |
| Tests pgTAP : aucun rôle `anon` ou `authenticated` ne lit ni n'écrit une table | D-20, section 15.3 |
| Test réseau : aucune requête de la cordée ni du fichier de configuration ne porte de jeton de session ; aucune donnée de la liste « reste sur le téléphone » ne part, même chiffrée | EX-CER-02, D-20, section 15.4 |
| Vecteurs de test communs du coffre : un bloc écrit par iOS se lit sur Android, et l'inverse ; un bloc rejoué ou échangé est refusé | D-20, section 15.5 |
| Texte des 4 PDF du cadre de l'Aïd (`pdftotext`) et des pages `cadre` et `frame` dans la recherche des termes interdits, des mots surveillés et des mots de Deen4kids | EX-PAR-08 (D-21) |
| Contrôle `qpdf` des 4 PDF du cadre : ni formulaire, ni script, ni lien, ni fichier joint ; empreinte SHA-256 du fichier servi égale à celle du fichier validé | EX-PAR-04 (D-21) |

## 13. Coûts de base

Estimations à confirmer ; ce ne sont pas des devis. Sources : [Supabase](https://supabase.com/pricing), [Apple](https://developer.apple.com/programs/), rapport Android, section O.

| Poste | 1 000 utilisateurs actifs | 10 000 | 100 000 |
|---|---|---|---|
| Supabase Pro, production : comptes, coffre, droits du Pass, cordée (depuis D-20) | 25 USD par mois | 25 USD | 25 USD, plus une instance plus grande si besoin (environ +15 USD, à vérifier) |
| Supabase, préproduction (depuis D-20) | environ 10 USD par mois (instance Micro, à vérifier) | idem | idem |
| Courriel du code de connexion (depuis D-20 ; Scaleway TEM proposé, prix à vérifier) | 0 € | 0 à 5 € par mois | à vérifier |
| Builds iOS (Xcode Cloud : 25 heures par mois incluses dans l'abonnement Apple) ; builds Android sur l'ordinateur du décideur | 0 USD par mois | 0 USD | à vérifier au-delà de 25 heures |
| Hébergement statique (site, configuration) | 0 à 10 € par mois | idem | idem |
| Comptes développeur | 99 USD par an (Apple) ; 25 USD une fois (Google) | idem | idem |
| Commission des stores sur le Pass | 15 % (programmes pour petites entreprises) | idem | idem |
| **Total hors commission** (calcul) | **environ 35 à 45 USD par mois** | **environ 35 à 50 USD** | **environ 60 à 120 USD** |

Sans analyse ni mise à jour à distance, les deux postes les plus chers du rapport Android disparaissent.

**Ce que D-20 change (14 décembre 2026).** Avant D-20, le serveur ne portait que la cordée : 0 à 25 USD par mois pour Supabase, et un total d'environ 0 à 35 USD par mois à 1 000 utilisateurs. Avec un compte pour tous, le serveur tourne dès le premier jour, avec sauvegardes : l'offre Pro devient nécessaire. Le document de conception compte environ 35 à 45 USD par mois pour le serveur et le courriel jusqu'à 10 000 utilisateurs, et 60 à 110 USD vers 100 000 (calcul, `recherche/comptes-deen4parents.md`) ; le total ci-dessus y ajoute l'hébergement statique. Écartés : la restauration à la minute (PITR, 100 USD par mois) et l'offre Team de Supabase (599 USD par mois), évitée par une organisation propre à Deen4parents ([Supabase](https://supabase.com/pricing)). Coûts uniques : une relecture extérieure du schéma de clés (quelques milliers d'euros, sur devis, à vérifier) ; le juriste (AIPD, CGU, politique, base légale, ANSSI), sur devis.

## 14. Critère de sortie de l'étape 2

- [x] Chaque flux du cahier a un chemin (section 11).
- [ ] Le choix local ou distant est justifié (section 1). *Coché le 4 décembre ; décoché le 14 décembre 2026 : D-20 change ce choix. Nouvelle justification en sections 1 et 15, à valider avec les questions de D-20.*
- [ ] Aucun service ne dépend d'un fournisseur non remplaçable pour des données de personnes (sections 6.6 et 15.3). *Coché le 4 décembre ; décoché le 14 décembre 2026 : l'adresse e-mail et les droits du Pass sont désormais en clair sur le serveur, et Supabase Auth est proposé. Procédure de sortie à écrire et à tester (section 15.3).*
- [ ] Compte, coffre chiffré, synchronisation et suppression (section 15) validés par le décideur, questions 1 à 12 de D-20 tranchées.
- [ ] Schéma de clés du coffre relu par un spécialiste extérieur : léger avant P5, complet avant la 2.0 (proposé).
- [x] Stack tranchée par le décideur le 11 décembre 2026 : natif (D-8).
- [x] Version minimale tranchée le 11 décembre 2026 : iOS 18, Android 10 (D-13).

## 15. Comptes, serveur et coffre chiffré (D-20)

Section ajoutée le 14 décembre 2026. Ce jour-là, le porteur a tranché : tout le monde crée un compte, et les données de l'app vont sur le serveur (« Tout, compte obligatoire », D-20). Il a précisé, mot pour mot : « On n'est pas obligé de parler de porno ou d'alcool » ; « Ou alors c'est chiffré trouve le bon moyen ». Cette section décrit le moyen proposé : un coffre chiffré de bout en bout, que l'éditeur ne peut pas lire, et aucun mot visible sur ces deux sujets. Source : `recherche/comptes-deen4parents.md`, avec ses liens.

**Statut.** Le compte obligatoire et l'envoi des données au serveur sont tranchés. Tout le reste de cette section est **proposé, à trancher** (D-20, « À trancher » ; les 29 questions de `recherche/comptes-deen4parents.md`). Revue humaine obligatoire pour tout ce qui suit (`AGENTS.md`, 5.5).

### 15.1 Principes

1. **Le téléphone reste la source.** Le coffre du serveur est une copie chiffrée, pour retrouver ses données sur un nouveau téléphone.
2. **Chiffré avant de partir.** Tout ce qui décrit la personne est chiffré sur le téléphone, avec une clé que l'éditeur n'a pas.
3. **Le serveur lit le moins possible.** En clair : l'adresse e-mail, un identifiant aléatoire, des dates, la version du texte accepté, les droits du Pass. Rien d'autre.
4. **Le compte n'est jamais sur le chemin du blocage** (section 15.7).
5. **Rien de visible** : aucun nom, aucune valeur en clair, aucun courriel ne parle d'une habitude (section 15.9).
6. **Aucun lien avec Deen4kids** avant le bon signé de la 2.0 (section 15.10).

### 15.2 Le compte

- **Qui.** Toute personne de 16 ans et plus (D-3). Le compte se crée juste après la question d'âge, jamais avant. Avant 16 ans, aucune adresse n'est demandée, rien n'est envoyé ni gardé.
- **Comment, en V1.** Une adresse e-mail, puis un code à 6 chiffres reçu par courriel (envoi de code de Supabase Auth). Pas de mot de passe, pas de lien. Le code marche quand le courriel est lu sur un autre appareil, et il n'y a pas de lien à intercepter.
- **Valeurs** (à inscrire au registre, entrées RM-CPT, statut « Proposé ») : code à usage unique, valable 15 minutes ; 5 demandes par heure et par adresse ; reconnexion après 90 jours sans usage ; un seul téléphone actif en V1 (section 15.8).
- **Pas de connexion avec Apple ni Google en V1.** Un compte propre à l'app ne déclenche pas la règle 4.8 d'Apple ; ajouter Google l'imposerait ([Apple](https://developer.apple.com/app-store/review/guidelines/)).
- **Session.** Le jeton de rafraîchissement va dans le trousseau en `ThisDeviceOnly` (iOS) ou le Keystore (Android). Jamais synchronisé, jamais dans la table partagée, jamais dans un journal. Aucune déconnexion automatique pendant l'usage.
- **Se déconnecter** ne touche pas au verrou. Les données locales restent, chiffrées. Pour tout retirer du téléphone : « Effacer ce téléphone » (section 15.8).
- **Un seul téléphone actif en V1.** Un second téléphone affiche : « Ce compte est utilisé sur un autre téléphone. L'utiliser ici ? ». L'ancien garde son verrou local, mais n'écrit plus dans le coffre.
- **Règle 5.1.1(v) d'Apple** : « If your app doesn't include significant account-based features, let people use it without a login ». Les notes de revue disent ce que le compte apporte : sauvegarde chiffrée, changement de téléphone, Pass valable sur iPhone et Android, cordées gardées au changement de téléphone, puis le forfait commun en 2.0. L'adresse ne sert qu'à se connecter : pas de lettre d'information.
- **Compte de revue.** Apple et Google demandent un accès de démonstration ; un code envoyé par courriel ne leur arrive pas. Proposé : un code fixe accepté pour une seule adresse de revue, actif seulement pendant les revues.
- **Variante en repli : un compte sans adresse**, créé en silence au premier lancement (`recherche/forfaits-parents-enfants-all.md`). Pour : aucune liste d'adresses, aucun fournisseur de courriel. Contre : pas de reconnexion par courriel ; la page web de suppression doit identifier le compte autrement. Repli si Apple refuse au titre de 5.1.1(v).

### 15.3 Le serveur

- **Où.** Supabase, région Paris (`eu-west-3`), offre Pro, dans **une organisation Supabase propre à Deen4parents**, avec la cordée dedans. Sur l'offre Pro, un membre d'une organisation voit tous ses projets ; des rôles par projet demandent l'offre Team ([Supabase](https://supabase.com/pricing)).
- **Trois environnements** : local (Docker, données fictives), préproduction, production. L'agent n'a jamais accès à la production, à ses sauvegardes ni à ses journaux (`AGENTS.md`, section 2).

| Schéma et table | Contenu | Lisible par le serveur |
|---|---|---|
| `auth.users`, `auth.sessions` (Supabase Auth) | adresse, dates ; adresse IP et type d'appareil des sessions | oui |
| `compte.consentements` | version du texte accepté, date | oui |
| `droits.pass` | produit au nom neutre, date de fin, plateforme, empreinte de la transaction, `appAccountToken` aléatoire | oui |
| `coffre.blocs` | 3 blocs par compte, toujours présents : version, palier de taille, contenu chiffré, date de dernière écriture arrondie à la semaine | contenu : non |
| `coffre.enveloppes` | la clé de compte chiffrée par la clé de secours | non |
| `coffre.transferts` | la clé de compte chiffrée pour un nouveau téléphone ; effacée après lecture ou au bout de 10 minutes | non |
| `cordee.*` | inchangé (section 6) : aucun identifiant de compte | messages : non |

- **Pseudonyme.** Les tables `coffre` et `droits` ne portent pas l'identifiant du compte, mais `compte_ref = HMAC-SHA256(k_pseudo, identifiant)`. Le secret `k_pseudo` n'existe que dans les secrets des fonctions. Une copie volée de la base ne relie donc ni un coffre ni un Pass à une adresse. L'éditeur, qui détient le secret, le peut encore.
- **Aucune table exposée.** L'API REST n'expose aucune table. Les droits d'accès par ligne (RLS) sont actifs, sans aucune politique : seules les fonctions lisent et écrivent. Des tests pgTAP vérifient en CI qu'aucun rôle `anon` ou `authenticated` ne lit une table, comme dans le canevas Deen4kids (section 12).
- **Fonctions** (Edge Functions) : `coffre-lire` ; `coffre-ecrire` (refusée si la version a changé entre-temps ; taille imposée au palier) ; `enveloppe` ; `transfert` ; `droit-enregistrer` (section 10.2) ; `supprimer-compte` ; les trois fonctions de la cordée, inchangées (section 6.5). Plus tard : les notifications serveur d'Apple et de Google.
- **Appels** en HTTP simple, sans bibliothèque cliente qui ajouterait ses propres en-têtes (à vérifier au moment du choix).
- **Courriel.** Un serveur d'envoi à soi : l'envoi intégré de Supabase plafonne à 2 courriels par heure ([Supabase](https://supabase.com/docs/guides/auth/rate-limits)). Fournisseur à trancher (D-20, question 3) : Scaleway Transactional Email proposé, opéré depuis la France (lieu des données et prix à vérifier) ; Resend garde métadonnées et journaux aux États-Unis, quelle que soit la région d'envoi ([Resend](https://resend.com/docs/dashboard/domains/regions)). Domaine d'envoi propre ; suivi des ouvertures et des clics coupé.
- **Sauvegardes et journaux.** Sauvegardes quotidiennes gardées 7 jours ([Supabase](https://supabase.com/docs/guides/platform/backups)), sans restauration à la minute : le téléphone fait foi. Journaux de la plateforme gardés 7 jours ([Supabase](https://supabase.com/docs/guides/platform/logs)). Écriture du journal d'audit de l'authentification dans la base coupée ([Supabase](https://supabase.com/docs/guides/auth/audit-logs)). Sessions expirées purgées. Aucune adresse IP dans nos propres tables. Les fonctions journalisent le statut et la durée, jamais le corps des requêtes.
- **Ce que voient Supabase, AWS ou une réquisition.** Les adresses, les identifiants, les dates, les droits du Pass, les tailles et versions des blocs, les adresses IP des sessions et des journaux (7 jours). Jamais le contenu. Supabase Inc. est une société américaine ; son équipe de support peut accéder aux données si on lui demande de l'aide ([Supabase](https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq)) : ne jamais ouvrir de ticket avec des données réelles.
- **Qui lit quoi.** La personne lit tout, sur ses appareils. L'éditeur lit l'adresse, les dates et le Pass, par la console : deux personnes au plus, avec double authentification. Personne d'autre ne lit le contenu.
- **Sortie.** Postgres standard et fonctions simples : on peut déménager, et les coffres restent illisibles pendant le déménagement. Mais il faut migrer les comptes, les droits du Pass, les coffres et l'authentification (section 6.6). Procédure à écrire et à tester ; durée à estimer.

### 15.4 Ce qui part, ce qui reste

**Ce qui part au serveur.**

| Donnée | Lisible par le serveur | Pourquoi |
|---|---|---|
| Adresse e-mail, identifiant aléatoire, date de création (au jour) | oui | se connecter, recevoir le code |
| Version et date du texte accepté | oui | preuve du consentement (RGPD, art. 7.1) ; un consentement général au coffre, jamais un détail par module |
| Droits du Pass | oui | retrouver le Pass sur un autre téléphone ; plus tard, le bon du forfait « all » |
| Adresse IP et type d'appareil des sessions | oui | inévitable avec Supabase Auth ; journaux de 7 jours |
| Version, palier de taille et date de dernière écriture (à la semaine) de chaque bloc | oui | synchroniser ; purger les comptes abandonnés |
| **Bloc 0** : habitudes choisies et leurs noms, modules actifs, réglages du verrou, de Stop et de la friction, limites du budget (jamais l'usage), mode Confiance activé ou non, langue, méthode de calcul, nom de la ville, tranche d'âge, jours de jeûne à rattraper si l'option est active, clés des cordées rejointes | **non** | retrouver ses réglages et ses cordées sur un nouveau téléphone |
| **Bloc 1** : fenêtres tenues, écarts et leurs dates, compteur, « Mon mois », mois clos, plans, phrases, scènes futures en texte, leçons vues | **non** | retrouver son histoire |
| **Bloc 2** : espace discret (habitudes discrètes, leur journal) | **non**, avec une sous-clé en plus | rempli d'octets aléatoires s'il ne sert pas |
| Enveloppe de secours, transfert par QR code | **non** | retrouver la clé |

**Ce qui reste sur le téléphone**, même chiffré, jamais envoyé.

| Donnée | Pourquoi |
|---|---|
| Données de Temps d'écran : minutes, apps utilisées, budget utilisé, fausses alertes | Contrat d'Apple, DPLA 3.3.3(P) ([Apple](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/)) ; l'extension Report n'a pas de réseau ([Apple](https://developer.apple.com/documentation/deviceactivity/deviceactivityreport)). EX-BUD-04 tient. |
| Jetons d'apps et autorisation Family Controls | Opaques, et annulés si l'autorisation est retirée ([Apple](https://developer.apple.com/documentation/familycontrols/familyactivityselection)). Sur un nouveau téléphone, on rechoisit ses apps. |
| Table partagée (horaires, fins de boucliers) | Les extensions et le service ne lisent qu'elle (section 4.1). |
| État du verrou du jour | Aucun historique de prière (`AGENTS.md`, 4.3 ; EX-REL-03) : les sauvegardes du serveur garderaient des jours passés, même chiffrés. |
| Coordonnées, même arrondies | Cahier, section 5.8. Seul le nom de la ville part, chiffré (à trancher). |
| Minutes d'usage Android (40 jours) | Même règle que sur iPhone ; le texte de l'écran « Mon temps d'écran » reste vrai. |
| Signal du flou de la nudité (après l'Aïd, D-18) | DPLA 3.3.3(N). |
| Case « Orienter vite » | Jamais conservée. |
| Résultat du repérage alcool | Sur un nouveau téléphone, refaire les questions de sécurité protège (D-11). |
| Notes vocales de 60 secondes (V1) | Lourdes, et c'est une voix (à trancher). |
| Base SQLCipher et sa clé, jeton de session, verrou local de l'espace discret | `ThisDeviceOnly`, exclus des sauvegardes. |

**Ce qui cache l'usage.**
- Toujours 3 blocs, présents dès la création du compte, au même palier de taille (64 Ko, puis 128 Ko, et ainsi de suite), même vides : le serveur ne peut pas savoir si l'espace discret sert.
- Envoi groupé, à l'ouverture ou au passage en arrière-plan, après un délai tiré au hasard. Jamais juste après un écart.
- Volume : environ 200 Ko par compte, soit environ 2 Go pour 10 000 comptes (calcul, à vérifier).

**Ce que le serveur voit malgré tout** : le rythme d'usage. Les heures de connexion et d'envoi, à la semaine près en base, à l'heure près dans les journaux de 7 jours.

### 15.5 Le chiffrement et la clé

**Le schéma.** Une clé de données chiffre le coffre ; chaque moyen d'y accéder garde sa propre copie enveloppée ([Yubico](https://developers.yubico.com/WebAuthn/Concepts/PRF_Extension/Developers_Guide_to_PRF.html)).
- **Clé de compte** : 256 bits aléatoires, créés sur le premier téléphone, après le premier code. Jamais envoyée en clair.
- **Sous-clés** tirées par HKDF-SHA256 : coffre (blocs 0 et 1), discret (bloc 2, en plus), transfert.
- **Chiffrement** : AES-256-GCM, nonce aléatoire de 96 bits. Données associées : identifiant du compte, numéro du bloc, version, format. Un bloc ne peut être ni rejoué ni échangé avec un autre.
- **Bibliothèques** : CryptoKit sur iOS ; Tink (ou `javax.crypto`) sur Android. Aucune primitive écrite à la main. Mêmes vecteurs de test sur les deux plateformes (section 12).
- **Le code reçu par courriel ouvre le compte, jamais le coffre.** Une boîte e-mail volée ne donne que des blocs illisibles, espace discret compris.

**Où vit la clé, sans mot de passe en plus.**
1. **iPhone : trousseau iCloud.** Un élément synchronisé (`kSecAttrSynchronizable`, `kSecAttrAccessibleAfterFirstUnlock`), au nom de service neutre. Le trousseau iCloud est chiffré de bout en bout, même sans la protection avancée des données ([Apple](https://support.apple.com/en-us/102651)). Si le trousseau iCloud est coupé, la clé reste sur ce téléphone ; l'app ne peut sans doute pas le savoir (à vérifier), d'où la clé de secours.
2. **Android : Block Store.** Une entrée de 32 octets. La sauvegarde dans le nuage s'active seulement si `isEndToEndEncryptionAvailable()` répond oui (Android 9 et plus, avec un verrouillage d'écran). Restauration depuis le nuage : Android 12 et plus, Pixel dès Android 9 ([Android](https://developer.android.com/identity/block-store)). Sinon, Block Store ne sert qu'au transfert direct entre deux téléphones. Google oriente la reconnexion vers Restore Credentials : ce stockage peut changer.
3. **Clé de secours.** 128 bits aléatoires, montrés une fois : 26 caractères en groupes, et un QR code à imprimer. Titre neutre : « Clé de secours Deen4parents » (« Deen4parents recovery key »). On peut l'enregistrer dans l'app Mots de passe ou le gestionnaire de Google (domaine associé du site, section 3.2), ou l'écrire. Elle n'est jamais envoyée par courriel. Le serveur garde la clé de compte enveloppée par elle. Pour retrouver le coffre, il faut **le code reçu par courriel et la clé de secours** : l'un sans l'autre ne suffit pas. Aléatoire, elle n'a rien à deviner : pas besoin de dérivation lente ([1Password](https://support.1password.com/secret-key-security/)). Obligatoire si aucune copie chiffrée du système n'est active ; sinon « Plus tard », avec un rappel hors Stop, hors écart, hors espace discret (à trancher).
4. **Depuis l'ancien téléphone (QR code).** L'ancien téléphone affiche un QR code qui porte un secret aléatoire de 256 bits. Il chiffre la clé de compte avec ce secret et dépose le résultat sur le serveur. Le nouveau téléphone, connecté au même compte, scanne, télécharge et déchiffre ; le serveur efface. Le secret ne passe jamais par le serveur. Tout est symétrique. C'est la voie d'iPhone vers Android, et l'inverse. Peut passer en 1.1 si le temps manque.
5. **V2 : passkey avec l'extension PRF.** Documentée sur iOS 18 ([Apple](https://developer.apple.com/documentation/authenticationservices/asauthorizationpublickeycredentialprfassertioninput-swift.struct)), pas pour les apps Android natives ([Android](https://developer.android.com/identity/passkeys/create-passkeys)). Après le Ramadan.

**Sur un nouveau téléphone.** Après le code, l'app cherche la clé dans le trousseau ou Block Store. Si elle la trouve, le coffre s'ouvre sans rien demander. Sinon, trois choix : « Depuis mon ancien téléphone », « Avec ma clé de secours », « Repartir de zéro ». Puis la personne redonne l'autorisation Temps d'écran (ou les autorisations d'Android) et rechoisit ses apps. Le verrou ne marche pas tant que ces autorisations manquent ; l'écran le dit.

**L'espace discret : un second verrou, local.** Une copie de la sous-clé discrète est gardée sous contrôle biométrique (`SecAccessControl` en `ThisDeviceOnly` ; Keystore avec `setUserAuthenticationRequired`). Limite : Face ID retombe sur le code du téléphone, et un proche qui connaît ce code ouvre l'espace discret. Un code propre à l'espace discret est une option, après l'Aïd (à trancher).

**Identifiant Apple partagé en famille.** La clé synchronisée peut arriver sur l'iPad d'un enfant. Parade : la session reste `ThisDeviceOnly` ; il faut le code reçu par courriel, puis Face ID et une nouvelle confirmation d'âge sur chaque appareil.

**Si tout est perdu** (téléphone, trousseau ou sauvegarde Google, clé de secours) :
- Le coffre est perdu pour toujours. Personne ne peut le rouvrir, pas même l'éditeur ([WP250](https://ec.europa.eu/newsroom/article29/items/612052)).
- Le compte, l'adresse et le Pass restent. « Repartir de zéro » crée une nouvelle clé et efface l'ancien coffre.
- Le verrou, Stop et l'aide marchent sans coffre. Pour une cordée, on redemande un lien d'invitation.
- Texte proposé, montré avant la création du compte et dans les CGU : « Si tu perds ce téléphone et ta clé de secours, personne ne peut rouvrir tes données, pas même nous. Ton compte et ton Pass restent. »
- Cette perte est-elle une violation au sens de l'article 33 du RGPD ? À vérifier avec le juriste.

**Transfert de l'app vers la SARL (D-14).** Le groupe d'accès du trousseau commence par le préfixe d'équipe. Si le transfert le change, la clé synchronisée peut devenir illisible, et chacun devrait passer par sa clé de secours ou son ancien téléphone. À vérifier auprès d'Apple avant tout transfert.

**Conformité liée au chiffrement** (détail dans D-20).
- Apple : CryptoKit seul ne demande aucun document à l'export ; libsodium (cordée, export) et peut-être SQLCipher (à vérifier) demandent de joindre la déclaration française ; fixer `ITSAppUsesNonExemptEncryption` en conséquence ([Apple](https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption)). Question ouverte : faire passer aussi la cordée et l'export au chiffrement du système (D-20, question 8).
- France : déclaration à l'ANSSI avant la mise à disposition (D-20, question 9).
- Relecture extérieure du schéma de clés : légère avant P5, complète avant la 2.0 (proposé).

### 15.6 Synchronisation

- **File locale.** Les changements attendent dans une file, dans la base chiffrée. Ils partent groupés quand le réseau revient (`BGAppRefreshTask` sur iOS, WorkManager sur Android), jamais depuis une extension ni depuis le service de blocage.
- **Un seul téléphone actif en V1.** Chaque bloc a une version ; l'écriture est refusée si la version a changé entre-temps (section 15.2).
- **Règles de fusion, écrites dès maintenant pour la 1.x** (plusieurs téléphones, après l'Aïd) : on réunit les fenêtres et les écarts, chacun repéré par un identifiant aléatoire ; le compteur prend le plus grand (EX-FEN-03) ; les réglages suivent le dernier écrit, champ par champ ; un assouplissement du verrou venu d'un autre téléphone attend le Fajr suivant, un durcissement s'applique tout de suite. La fusion se fait sur le téléphone : le serveur ne lit rien.
- **Durées de conservation.** Le serveur ne lit pas le coffre : les durées du registre (RM-FEN-04 et suivantes) s'appliquent sur le téléphone, qui réécrit ensuite les blocs. L'ancien bloc reste 7 jours dans les sauvegardes, illisible.

### 15.7 Sans réseau, sans compte

- **Le compte ne garde jamais une porte.** Le verrou, Stop, « Besoin d'aide maintenant » et « Mes apps restent bloquées » marchent sans réseau, sans session et sans coffre, en moins de 2 secondes (EX-MES-03, EX-SEC-01). Les extensions et le service Android n'appellent jamais le serveur.
- **À l'heure de la prière**, les horaires sont calculés et les boucliers posés par l'appareil. Une session expirée, un compte supprimé depuis un autre téléphone ou un serveur en panne ne changent rien. « En cas de doute, le blocage s'ouvre » tient (section 4.3).
- **Jamais de code demandé** pendant un verrou, un Stop, après un écart ou dans l'espace discret : seulement depuis Moi, puis Mon compte.
- **Première ouverture sans réseau.** L'aide marche. La création du compte attend le réseau, et le reste de l'accueil aussi, puisque D-20 met le compte d'abord. Un « compte en attente » est possible (à trancher ; recommandation : non).
- **Le Pass sans réseau** : section 10.2.
- **Le fichier de configuration public** se lit sans session (section 7).
- **Panne du courriel** pendant le pic de J1 à J3 : l'accueil se bloque. Surveiller l'envoi et sa limite. Un interrupteur « entrée sans compte en cas de panne » toucherait à D-20 : à trancher par le porteur.

### 15.8 Effacement, export, conservation

**Supprimer mon compte** (Moi, puis Mon compte), exigé dans l'app par Apple, règle 5.1.1(v) ([Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/)), et par Google ([Google](https://support.google.com/googleplay/android-developer/answer/13327111)) :
1. Un écran dit ce qui sera effacé, puis une confirmation (Face ID ou code du téléphone). Ni courriel, ni support, ni simple désactivation à la place.
2. En ligne, le téléphone quitte d'abord ses cordées avec ses jetons de suppression (section 6.2). Puis `supprimer-compte` efface les blocs, les enveloppes, les droits, les consentements et la ligne de `auth.users`.
3. Sur le téléphone : la clé est effacée du trousseau (donc sur tous les appareils du même identifiant Apple), de Block Store (`deleteBytes`), puis la base locale et la table partagée. Les boucliers se lèvent (EX-DON-04).
4. Hors ligne : l'effacement local est immédiat ; celui du serveur part dès le retour du réseau. L'écran le dit.
5. Un Pass se gère chez Apple ou Google : l'écran le dit et ouvre la bonne page.
6. Un courriel neutre confirme : objet « Compte supprimé ».

**Page web** `deen4parents.app/supprimer` : adresse, code, confirmation. Texte neutre. Lien déclaré dans Data safety. À mettre en ligne avant P3 si Google l'exige dès le test fermé (à vérifier).

**Trois gestes distincts**, dans Mon compte et Mes données :
- « Effacer ce téléphone » : local seulement ;
- « Supprimer mon compte » : tout, serveur et téléphone ;
- « Effacer l'espace discret » : détruit la sous-clé discrète et remplit de nouveau le bloc 2 d'octets aléatoires, au même palier ; le serveur ne voit pas la différence.

**Les sauvegardes.** Les lignes effacées restent jusqu'à 7 jours dans les sauvegardes quotidiennes ([Supabase](https://supabase.com/docs/guides/platform/backups)). Les blocs y sont illisibles et leur clé n'existe plus : c'est un effacement par la clé, dont la valeur juridique est à vérifier. L'adresse, elle, y reste 7 jours : la politique de confidentialité le dit.

**Export (RGPD, art. 15 et 20).** Le serveur ne peut rendre que du chiffré. L'export lisible se fait dans l'app : un fichier JSON, après Face ID ou le code, en plus de l'export chiffré par une phrase (section 9). Une demande reçue par courriel obtient ce que le serveur garde en clair (adresse, dates, Pass, liste des blocs) et un renvoi vers l'export de l'app.

**Durées proposées** (entrées RM-CPT du registre, toutes « Proposé », à trancher) :

| Donnée | Durée proposée |
|---|---|
| Code de connexion | 15 minutes, une seule fois |
| Demandes de code | 5 par heure et par adresse |
| Session | tant qu'elle sert ; reconnexion après 90 jours sans usage |
| Transfert par QR code | 10 minutes, effacé après lecture |
| Compte inactif | 24 mois sans connexion, puis un courriel neutre, puis effacement 30 jours après. 12 mois effaceraient une personne qui n'ouvre l'app qu'au Ramadan : une année lunaire dure 354 ou 355 jours. |
| Journaux de la plateforme | 7 jours, sans corps de requête |
| Sauvegardes | 7 jours |
| Preuve du consentement | vie du compte, plus le délai de prescription (à vérifier avec le juriste) |
| Droits du Pass | vie du compte ; ensuite ce que la loi impose (à vérifier avec l'expert-comptable) |
| Téléphones actifs | 1 en V1 |

### 15.9 Rien de visible

Règle du porteur, le 14 décembre 2026 : « On n'est pas obligé de parler de porno ou d'alcool ». Ce qui suit est proposé ; les textes de l'interface sont dans le cahier (section 7.9).

- **Sur le serveur.** Aucun des mots alcool, alcohol, porno, porn, regard, gaze, nudité, nudity, sexe (liste à valider) dans les tables, colonnes, valeurs d'énumération, chemins d'API, fonctions, identifiants de produits, chemins des liens profonds, identifiants d'extensions et de groupes d'apps, catégories de notifications, modèles de courriels et fichiers des fiches des stores. Un test en CI les cherche et fait échouer le build (section 12).
- **Dans le code**, les deux modules discrets portent des noms internes neutres : `discret_a` (Regard) et `discret_b` (Alcool).
- **Aucune preuve de consentement par module** en clair : elle dirait au serveur qui suit tel module.
- **Courriels.** Expéditeur « Deen4parents », domaine d'envoi propre. Objet « Code de connexion ». Texte impersonnel, sans « tu » ni « vous », car il peut s'afficher dans une boîte partagée : « Code de connexion : 482 913. Valable une fois, pendant 15 minutes. Demande inattendue ? Ce message peut être ignoré. » Pas d'image chargée à distance, pas de texte d'aperçu caché, pas de suivi. Aucun courriel ne parle de la clé de secours. Trois modèles : code de connexion, compte supprimé, compte inactif ; en français et en anglais.
- **Achats** : « Pass 60 jours » (« 60-day Pass ») ; descriptions sans habitude (section 10.2).
- **Notifications** locales et neutres ; rien pour l'espace discret par défaut (section 10.1).
- **Widgets, Spotlight, Siri, Centre de contrôle** : jamais un nom de module (à vérifier pour Spotlight et Siri).
- **Sélecteur d'apps** : l'espace discret est masqué avant la capture d'iOS ([Apple](https://developer.apple.com/documentation/uikit/preparing-your-ui-to-run-in-the-background)) ; `FLAG_SECURE` sur ses écrans Android ([Android](https://developer.android.com/security/fraud-prevention/activities)).
- **Dans l'app.** À l'écran 14, une seule ligne « Une habitude discrète » (« 18 ans et plus, derrière Face ID »), pour la tranche 18 ans et plus seulement ; la toucher demande une confirmation d'âge et Face ID, puis ouvre le choix dans l'espace discret. Dans l'espace discret, chaque module est décrit en clair ; noms par défaut « Mon cap » et « Mon choix », que l'on peut changer ; icônes géométriques.
- **Écran 16, « Sécurité alcool »** : il reste, car il protège. Deux chemins, sans que le mot paraisse ailleurs : dans l'espace discret, automatiquement quand on active « Mon choix », après le repérage (EX-HAB-01) ; depuis « Besoin d'aide maintenant », par la ligne neutre « Arrêter d'un coup peut être risqué : lire avant » (« Stopping all at once can be risky: read first »), sans compte, sans Face ID, sans réseau (EX-SEC-01).
- **Notes de revue** : elles disent tout, en clair, aux examinateurs (règle 2.3.1 d'Apple ; « Deceptive Behavior » de Google). Taire ces modules aux examinateurs serait tromper ; ne pas les montrer en vitrine ne l'est pas, tant que rien n'est faux.
- **Limites.** Le code de l'app contient les textes de l'espace discret : les cacher ferait une fonction cachée. La classification affiche une mention générique (« alcool, tabac ou drogues ») : on ne l'évite pas sans mentir.

### 15.10 Lien avec Deen4kids

**Deux comptes séparés** (proposé, D-20, question 1).
- Sont séparés : organisations et projets Supabase, clés, domaines et domaines d'envoi, groupes d'apps et de trousseau, noms de paquets, secrets de build. Aucune connexion avec Apple groupée : sous une même équipe, Apple donne le même identifiant aux apps groupées ([WWDC 2022](https://developer.apple.com/videos/play/wwdc2022/10122/)).
- Aucun service tiers commun : Deen4kids utilise Firebase Messaging et Sentry (canevas Deen4kids) ; Deen4parents n'en utilise aucun.
- Un parent qui utilise les deux apps a deux comptes, même avec la même adresse. Le compte Deen4parents ne cherche pas si Deen4kids est installée. La règle « Deen4kids toujours ouverte » (sections 4.2 et 4.4) regarde le paquet sur le téléphone, sans rien relier entre les comptes.
- Les membres d'un foyer Deen4kids ne voient rien de Deen4parents : rien n'est dans leur base.
- Si un côté fuit : une fuite de Deen4parents livre des adresses, des Pass et des blocs illisibles, aucun foyer, aucun enfant ; une fuite de Deen4kids ne livre rien de Deen4parents.

**Le forfait « all », en 2.0, pas avant.** Famille+ n'existe pas avant la 2.0 de Deen4kids, vers le 15 octobre 2027 (canevas Deen4kids). Pour le Ramadan 2027, le compte sert à la sauvegarde, au changement de téléphone, au Pass sur plusieurs appareils et à la suppression. Ensuite, le bon (`recherche/forfaits-parents-enfants-all.md`) :
1. Le parent achète le Pass foyer dans Deen4parents.
2. Le serveur de Deen4parents crée un bon : un identifiant aléatoire, le produit, la date de fin, signé Ed25519 par une clé réservée aux bons.
3. Le bon passe par le téléphone (lien universel avec le bon après `#`, ou QR code), jamais d'un serveur à l'autre.
4. Deen4kids vérifie la signature hors ligne. Son serveur ne garde qu'une empreinte du bon, pour qu'il serve une fois, et la date de fin sur le foyer. Il ne connaît ni l'adresse ni le compte Deen4parents.
5. En cas de remboursement, Deen4parents publie une liste statique signée des empreintes annulées.

- **Préalables** : un même éditeur pour les deux apps sur chaque store ; l'accord écrit d'Apple et de Google. Le seul chemin écrit d'Apple pour plusieurs apps est un abonnement auto-renouvelable équivalent dans chaque app ([Apple](https://developer.apple.com/documentation/storekit/offering-a-subscription-across-multiple-apps)) ; tout achat reconnu doit aussi être en vente dans l'app qui le reconnaît (règle 3.1.3(b)). Une question écrite à App Review avant de construire.
- **Limite.** Qui lit les deux bases avec leurs secrets peut relier un payeur à un foyer, tant que Deen4parents garde le lien entre le bon et le compte. Ce lien est effacé après le délai de remboursement (durée à vérifier). À écrire dans l'AIPD.
- **À vérifier.** La section 4.2 dit que Deen4kids n'est qu'une app web jusqu'à l'Aïd (ancien dépôt, D-32). Le canevas Deen4kids partagé le 14 décembre 2026 décrit une app mobile Flutter (iPhone, Android). L'écart touche la règle « toujours ouverte » (sections 4.2 et 4.4), pas les comptes.

**Le cadre de l'Aïd (D-21).** Le cadre de l'Aïd nomme Deen4kids sur une page publique, sans lien cliquable, sans identifiant, sans service commun. Rien ne passe d'une app à l'autre (cahier, section 11.1). Que Deen4kids soit une app web ou une app Flutter à l'Aïd (« À vérifier », plus haut) ne change rien au cadre.

### 15.11 Ce qui sort pour le Ramadan 2027

- **Version minimale** : un seul téléphone actif, sans forfait « all » ni passkey. Faisable si les questions 1 à 12 de D-20 sont tranchées avant le 18 décembre (P2).
- **Charge** : environ 2 à 3 semaines d'agent en plus pour les deux plateformes, sur environ 5 (à vérifier).
- **Calendrier proposé.**
  - 16 au 26 décembre : schéma, fonctions, tests pgTAP, écrans du compte, clé dans le trousseau et Block Store, bloc 0. Le test fermé Android (P3, 26 décembre) peut partir sans compte.
  - 28 décembre au 8 janvier : clé de secours, nouveau téléphone, suppression dans l'app et page web, blocs 1 et 2, test des mots en CI.
  - 4 au 8 janvier (P4) : soumission iOS du socle avec le compte minimal.
  - 20 janvier (P5) : espace discret et cordée ; transfert par QR code s'il est prêt.
- **Si le temps manque, ordre de coupe proposé** : le transfert par QR code passe en 1.1 ; sur un Android sans chiffrement de bout en bout disponible, seule la clé de secours sert. On ne coupe jamais la clé de secours, la suppression du compte ni le test des mots.
- **Si le compte n'est pas prêt le 8 janvier** : soumettre le socle sans compte, puis ajouter le compte avant P5. C'est une exception temporaire à D-20, acceptée d'avance par le porteur le 14 décembre (D-20, question 10).
- **Après l'Aïd** : plusieurs téléphones actifs et fusion ; code propre à l'espace discret ; réglage pour téléphone partagé ; passkey PRF (V2). Avec la 2.0 de Deen4kids : Pass d'un an lié au compte, Pass foyer et bon.
