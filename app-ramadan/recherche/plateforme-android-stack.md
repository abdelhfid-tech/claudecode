# Junna : faisabilité technique Android (fin 2026) et choix de stack pour livrer en 9 semaines

*Rapport de recherche, 4 décembre 2026. Domaine : Android, politiques Google Play, stack, backend, coûts.*

> **Mise à jour (D-2, 4 décembre 2026).** Sur les comptes et l'éditeur, ce rapport est dépassé : la SARL marocaine du décideur publie sur l'App Store (compte individuel en secours), le décideur en personne sur Google Play ; la SASU n'est plus prévue ; test fermé Google au plus tard le 26 décembre. Voir `decisions.md`, D-2.

**Méthode et limites.** J'ai fait 19 recherches web, puis lu directement une quarantaine de pages : documentation Android, aide Play Console, pages de prix, StatCounter, GitHub. Après la 19e recherche, le budget de recherche partagé entre agents était épuisé. J'ai alors vérifié le reste en lisant directement des pages officielles dont je connaissais l'adresse. Plusieurs pages ont été lues à travers un outil qui résume le contenu ; leurs citations sont fidèles au sens, mais pas toujours mot pour mot. Les mentions « (de mémoire) » signalent ce que je sais sans l'avoir relu ici. Les mentions **NON VÉRIFIÉ** signalent ce que je n'ai pas pu confirmer.

---

## Résumé exécutif

1. **Bloquer des apps sur Android est faisable** sans privilège système. Le système le plus sûr pour la publication combine trois pièces : un service de premier plan, `UsageStatsManager` interrogé toutes les secondes environ, et un écran par-dessus les autres apps (`SYSTEM_ALERT_WINDOW`). Le service d'accessibilité réagit plus vite, mais Google Play l'examine de près.
2. **Trois pièges Play peuvent bloquer le calendrier.**
   - Un compte personnel récent doit passer un test fermé : 12 testeurs inscrits sans interruption pendant 14 jours, puis jusqu'à 7 jours d'examen.
   - `VpnService` et les apps « médicales » exigent un **compte Organisation** (avec un numéro D-U-N-S).
   - Or la déclaration santé de Play range les « programmes de sortie d'addiction » dans la catégorie Médical.
3. **Les alarmes exactes ne sont pas acquises.** `USE_EXACT_ALARM` est réservé aux réveils, minuteurs et calendriers. Junna devra demander `SCHEDULE_EXACT_ALARM`, refusé par défaut, ou s'en passer grâce au service de premier plan.
4. **Le filtrage de contenu adulte par VPN local est à exclure de la v1** sur Play. On peut guider l'utilisateur vers un DNS privé filtrant ; sur iOS, Screen Time fournit un filtre web.
5. **Aucune protection légitime contre la désinstallation** n'existe pour une app grand public. C'est cohérent avec la promesse « sans preuve exigée ».
6. **Parts de marché (StatCounter, novembre 2026).** Android domine au Maghreb (78 à 87 %), au Sénégal (73 %) et en France (65 %). Mais chez les 18-24 ans en France, iOS était majoritaire en 2024 (52 %, Credoc/Arcep).
7. **Stack recommandée :** React Native + Expo (dev client). Deux modules natifs : Kotlin pour le verrou Android, et `react-native-device-activity` + Swift pour iOS. Calcul des horaires avec `adhan-js` (licence MIT). Backend Supabase hébergé à Paris ou Francfort, en option. Paiements via RevenueCat. Analytique minimale (Aptabase ou TelemetryDeck).
8. **Plan :** « les deux plateformes ». Le pipeline Android démarre en premier parce que l'horloge de 14 jours est incompressible. iOS dépend de l'entitlement Family Controls. Coût d'exploitation estimé : moins de 50 $/mois à 1 000 utilisateurs, et environ 300 à 900 $/mois à 100 000.

---

## 1. Constats détaillés

### A. Moyens de bloquer des apps sur Android

#### A1. `UsageStatsManager` : détecter l'app au premier plan sans accessibilité
- **Énoncé.** `UsageStatsManager` donne l'historique d'usage et les événements, par exemple « telle activité est passée au premier plan ». Il faut la permission `PACKAGE_USAGE_STATS`, que l'utilisateur accorde lui-même dans les Réglages (« Accès aux données d'utilisation »). On ne reçoit pas d'événement en direct : il faut **interroger** le système à intervalle régulier.
- **Preuve.**
  - La doc dit : « *declaring the permission implies intention to use the API and the user of the device still needs to grant permission through the Settings application* ».
  - Pour `queryEvents` : « *Events are only kept by the system for a few days* ». Depuis Android 11, la méthode renvoie `null` si l'utilisateur n'a pas déverrouillé l'appareil.
  - Un développeur rapporte en 2026 un interrogeage toutes les **800 ms environ**, contre **moins de 100 ms** avec l'accessibilité. Il jugeait l'écart « imperceptible » pour une app de bien-être.
- **Sources :** [UsageStatsManager, doc Android](https://developer.android.com/reference/android/app/usage/UsageStatsManager) ; [retour de développeur, dev.to, 2026](https://dev.to/lui61140/why-i-removed-accessibilityservice-from-my-android-app-and-finally-got-into-play-store-4i52).
- **Confiance :** élevée pour l'API, moyenne pour la latence (une seule source).
- **Implication.**
  - C'est le **socle du verrou « ferme »** et de la pause d'apps déclenchée par STOP.
  - Le contrôle doit tourner dans un service de premier plan (voir A4).
  - Il faut un écran d'onboarding qui envoie vers `Settings.ACTION_USAGE_ACCESS_SETTINGS`.
  - Prévoir un délai de 0,5 à 1 s avant que le bouclier s'affiche : c'est acceptable.

#### A2. `AccessibilityService` : plus réactif, mais très encadré sur Play
- **Énoncé.** Un service d'accessibilité reçoit en direct les changements de fenêtre. Il peut aussi lire le contenu de l'écran, par exemple une URL dans un navigateur. Sur Play, une app qui n'aide pas des personnes handicapées ne peut pas se déclarer « outil d'accessibilité » (`isAccessibilityTool`). Elle doit alors remplir quatre conditions.
- **Preuve.** Les quatre exigences de la politique Play :
  1. Un **avertissement bien visible dans l'app**, pendant l'usage normal, distinct des autres avertissements. Il ne peut pas se trouver seulement dans la politique de confidentialité.
  2. Un **consentement actif** de l'utilisateur.
  3. Un **formulaire de déclaration**.
  4. Une **vidéo** qui montre l'avertissement, le parcours d'acceptation, le parcours de refus et la fonction qui utilise l'API.

  Autres points de la politique :
  - Elle cite les « *monitoring apps* », les « *automation tools* » et les « *launchers* » parmi les apps qui ne sont **pas** des outils d'accessibilité.
  - Depuis la mise à jour d'octobre 2025, il est interdit de « *autonomously initiate, plan, and execute actions or decisions* ». Une automatisation à règles fixes reste permise (« *deterministic, rule-based automation* »).
  - La page des permissions ajoute : « *The Accessibility API is prohibited from being used to bypass Android security and privacy controls* ».
  - Un usage trompeur ou non déclaré peut entraîner la suspension de l'app ou la fermeture du compte.

  Retour de terrain : une app Flutter/Kotlin de limitation d'écran a été **rejetée 4 fois** pour avertissement insuffisant. Elle a été acceptée 2 jours après le retrait du service d'accessibilité.
- **Sources :** [Politique Play, AccessibilityService](https://support.google.com/googleplay/android-developer/answer/10964491?hl=en) ; [Permissions et API sensibles](https://support.google.com/googleplay/android-developer/answer/9888170?hl=en) ; [dev.to](https://dev.to/lui61140/why-i-removed-accessibilityservice-from-my-android-app-and-finally-got-into-play-store-4i52).
- **Confiance :** élevée.
- **Implication.**
  - Ne pas mettre l'accessibilité dans le chemin critique de la v1.
  - Si on l'ajoute pour le niveau « strict » ou pour « Garder mon regard » :
    - en faire une option **désactivée par défaut**, avec un écran d'avertissement conforme au mot près ;
    - tourner la vidéo de déclaration dès la semaine 4 ;
    - prévoir au moins un rejet dans le planning.
  - Ne jamais cocher `isAccessibilityTool`, ce qui serait trompeur.

#### A3. Superposition `SYSTEM_ALERT_WINDOW` : l'écran de blocage et la bulle STOP
- **Énoncé.** La permission spéciale « Afficher par-dessus d'autres applis » permet de poser l'écran de blocage par-dessus l'app à risque (fenêtre `TYPE_APPLICATION_OVERLAY`), ou d'afficher une bulle flottante. Android 15 a réduit une exemption : pour une app qui cible Android 15, détenir cette permission ne suffit plus pour lancer un service de premier plan depuis l'arrière-plan.
- **Preuve :** « *The app now needs to have the `SYSTEM_ALERT_WINDOW` permission and also have a visible overlay window* ». À défaut, le système lève `ForegroundServiceStartNotAllowedException`.
- **Source :** [Changements de comportement d'Android 15](https://developer.android.com/about/versions/15/behavior-changes-15).
- **Confiance :** élevée.
- **Implication.**
  - Démarrer le service de premier plan pendant l'onboarding, quand l'app est visible, puis le garder vivant.
  - Ne pas compter sur l'overlay pour le relancer.
  - Ordre recommandé : afficher l'overlay, *puis* démarrer le service, si jamais une relance est nécessaire.

#### A4. Service de premier plan : obligatoire, avec un type déclaré
- **Énoncé.**
  - Depuis Android 14, chaque service de premier plan doit déclarer un **type** dans le manifeste. Sinon le système lève `MissingForegroundServiceTypeException`.
  - Les types utilisés doivent aussi être déclarés dans Play Console, page « Contenu de l'app ». Google indique que tous les types sont soumis à examen.
  - Pour un verrou qui surveille l'app au premier plan, aucun type standard ne convient vraiment. Le type `specialUse` existe pour ces cas.
  - Android 15 interdit aux récepteurs `BOOT_COMPLETED` de lancer certains types : `dataSync`, `camera`, `mediaPlayback`, `phoneCall`, `mediaProjection`, `microphone`.
  - Android 16 resserre les quotas des tâches de fond (`JobScheduler` et WorkManager), même pendant un service de premier plan.
- **Sources :**
  - [Types obligatoires, Android 14](https://developer.android.com/about/versions/14/changes/fgs-types-required) et [liste des types](https://developer.android.com/develop/background-work/services/fgs/service-types), d'après les résultats de recherche ;
  - [Exigences Play pour les services de premier plan](https://support.google.com/googleplay/android-developer/answer/13392821), d'après les résultats de recherche ;
  - [Android 15](https://developer.android.com/about/versions/15/behavior-changes-15) ;
  - [Android 16](https://developer.android.com/about/versions/16/behavior-changes-all).
- **Confiance :** élevée pour l'obligation. **NON VÉRIFIÉ** : le détail de l'examen Play pour `specialUse` (texte et vidéo exigés ?). De mémoire, il faut une justification dans le manifeste (`PROPERTY_SPECIAL_USE_FGS_SUBTYPE`).
- **Implication.**
  - Un seul service de premier plan, de type `specialUse`, porte tout le verrou Android : surveillance, horaires de prière, capteur « face contre le tapis ».
  - Sa notification permanente doit être **utile**. Elle annonce la prochaine prière et contient une action « STOP ». C'est aussi un point d'accès gratuit au bouton STOP.
  - Au redémarrage, ne pas lancer de type interdit ; tester sur Android 15 et 16.

#### A5. Synthèse : le verrou à trois niveaux, côté Android

| Niveau | Mécanisme Android proposé | Risque Play | Robustesse |
|---|---|---|---|
| Doux | Notification plein écran ou rappel. Pas de blocage, seulement des rappels insistants | Faible. **Attention :** `USE_FULL_SCREEN_INTENT` n'est accordé d'office qu'aux réveils et aux appels ([politique](https://support.google.com/googleplay/android-developer/answer/9888170?hl=en)) | Faible |
| Ferme | Service de premier plan `specialUse` + `UsageStatsManager` + overlay qui bloque les apps choisies jusqu'à « J'ai prié » ou 6 minutes face contre le tapis | Moyen : déclaration du type de service | Moyenne, car dépend du fabricant (voir D) |
| Strict | Ferme + service d'accessibilité optionnel (réaction immédiate, sortie plus difficile) | Élevé : déclaration accessibilité + vidéo | Bonne, mais l'utilisateur peut toujours désactiver |

Dans tous les cas, garder une **liste blanche** : téléphone, SMS, urgences, cartes, Coran, et la note de 6 minutes. L'utilisateur garde toujours une sortie.

### B. Politiques Google Play et calendrier de publication

#### B1. Test fermé obligatoire : 12 testeurs, 14 jours, puis examen
- **Énoncé.**
  - Concernés : les **comptes personnels créés après le 13 novembre 2023**.
  - Il faut un test fermé avec **au moins 12 testeurs**, inscrits **sans interruption pendant les 14 jours** qui précèdent la demande d'accès à la production.
  - L'examen de la demande prend « *usually seven days or less* » et « *can occasionally take longer* ».
  - Le formulaire demande : la facilité de recrutement, les retours obtenus, les changements faits, le public cible, une estimation d'installations la première année, et ce qui montre que l'app est prête.
  - Si l'engagement des testeurs est jugé insuffisant, Google peut demander de prolonger le test.
- **Source :** [Exigences de test, aide Play Console](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en).
- **Confiance :** élevée.
- **Implication (calendrier).** Démarrer le test fermé **au plus tard vers le 26 décembre** :
  - 14 jours de test, demande vers le 9 janvier, examen d'environ 7 jours ;
  - production possible vers le **16-20 janvier**, soit environ 3 semaines de promotion avant le Ramadan.
  - Recruter **20 à 25 testeurs**, parmi les proches et les mosquées partenaires, pour absorber les départs.
  - Ne pas acheter de « testeurs » (des offres Fiverr existent) : il y a un risque de signal d'engagement faible. **NON VÉRIFIÉ** : comment Google détecte ces faux testeurs.
  - Si le porteur a un compte personnel **créé avant le 13/11/2023** ou un **compte Organisation**, l'obligation ne s'applique pas. La page ne vise que les comptes personnels récents. Des sources secondaires confirment l'exemption des comptes Organisation ; la page officielle ne le dit pas explicitement.

#### B2. Déclaration santé obligatoire : l'addiction est rangée en « Médical »
- **Énoncé.** **Toutes** les apps publiées doivent remplir la déclaration « Health apps », même celles qui n'ont aucune fonction de santé. La catégorie **Médical** inclut « *Mental and Behavioral Health (includes addiction recovery programs)* ». La catégorie « Santé et forme » inclut « *Stress Management, Relaxation, Mental Acuity (includes meditation)* ». Les apps qui sont des dispositifs médicaux au sens du règlement européen (MDR) ont des obligations de publication supplémentaires.
- **Source :** [Déclaration Health apps](https://support.google.com/googleplay/android-developer/answer/14738291?hl=en).
- **Confiance :** élevée.
- **Implication.** Voir B3 : la case cochée peut imposer un compte Organisation. Pour la v1, il faut un **cadrage produit sans prétention médicale** : « habitudes », « maîtrise de soi », « bien-être spirituel », sans promesse de guérir une addiction. Le choix de catégorie doit être décidé et documenté (question ouverte Q1).

#### B3. Compte Organisation obligatoire pour VPN et apps « médicales »
- **Énoncé.** Play impose un compte Organisation, avec numéro D-U-N-S, notamment pour :
  - « *Health apps, such as medical apps and human subjects research apps* » ;
  - « *Apps approved to use the VpnService class* ».
- **Source :** [Choisir un type de compte développeur](https://support.google.com/googleplay/android-developer/answer/13634885?hl=en).
- **Confiance :** élevée pour le texte. **NON VÉRIFIÉ** :
  - si cocher « Mental and Behavioral Health » suffit à exiger un compte Organisation ;
  - le délai d'obtention d'un D-U-N-S (« jusqu'à 30 jours » selon une source secondaire).
- **Implication.** Deux options :
  - **(a)** demander un D-U-N-S **cette semaine** et publier depuis un compte Organisation (ce qui supprime aussi la règle des 12 testeurs) ;
  - **(b)** rester en compte personnel, ce qui exclut le VPN et la catégorie médicale en v1.

  Côté iOS, le rapport voisin signale la règle 5.1.1(ix) (« healthcare » soumis par une entité légale).

#### B4. `VpnService` : réservé et risqué pour un filtre local
- **Énoncé.** Seules les apps dont le VPN est la fonction centrale peuvent ouvrir un tunnel. Les exceptions listées concernent des apps « *that require a remote server for core functionality* » : contrôle parental, sécurité de l'appareil (pare-feu), outils réseau, navigateurs, opérateurs. La politique impose aussi :
  - le chiffrement jusqu'au point de sortie du tunnel ;
  - une mention dans la fiche Play ;
  - aucune manipulation du trafic à des fins de monétisation : « *Any manipulation of ads that can impact monetization will result in rejection* ».
- **Sources :** [Déclaration VpnService](https://support.google.com/googleplay/android-developer/answer/12564964?hl=en) ; [Permissions et API sensibles](https://support.google.com/googleplay/android-developer/answer/9888170?hl=en).
- **Confiance :** élevée pour le texte. **NON VÉRIFIÉ** : un filtre DNS **purement local**, sans serveur distant, entre-t-il dans une exception ? Le texte ne le dit pas.
- **Implication.** **Pas de VPN en v1.** Trois raisons cumulées : compte Organisation obligatoire, zone grise pour un filtre local, et risque de bloquer de la publicité par effet de bord. De mémoire, un seul VPN peut être actif à la fois, ce qui crée un conflit avec les VPN des utilisateurs. Pour « Garder mon regard », voir E.

#### B5. `QUERY_ALL_PACKAGES` : ne pas en dépendre
- **Énoncé.** Les usages permis cités sont : recherche sur l'appareil, antivirus, gestionnaires de fichiers, navigateurs. Les apps de bien-être numérique et de contrôle parental ne sont pas nommées. La règle : on ne peut pas utiliser cette permission si une déclaration de visibilité ciblée suffit.
- **Source :** [Usages permis de QUERY_ALL_PACKAGES](https://support.google.com/googleplay/android-developer/answer/10158779?hl=en).
- **Confiance :** élevée.
- **Implication.** Pour choisir les apps à risque, utiliser une liste de noms de paquets connus (Instagram, TikTok, Snapchat, YouTube, X, navigateurs) déclarée dans `<queries>`, plus une requête par intent `LAUNCHER` (à valider). Éviter `QUERY_ALL_PACKAGES`, qui alourdit l'examen.

#### B6. Niveau d'API cible : Android 16 (API 36) obligatoire
- **Énoncé.** Depuis le 31 août 2026, « *New apps and app updates must target Android 16 (API level 36) or higher* ». Une prolongation jusqu'au 1er novembre 2026 était possible ; elle est passée.
- **Source :** [Exigence de niveau d'API cible](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en).
- **Confiance :** élevée.
- **Implication.** Le framework choisi doit compiler en API 36. Vérifier la version du SDK Expo ou Flutter en semaine 1 (**NON VÉRIFIÉ** : quelles versions le font).

#### B7. Vérification des développeurs Android : rien de bloquant via Play pour 2027
- **Énoncé.**
  - Depuis le 30 septembre 2026, les protections s'appliquent aux installations depuis des « participating stores » au Brésil, en Indonésie, à Singapour et en Thaïlande.
  - L'extension mondiale est prévue « *in 2027* », sans date précise.
  - Play Console enregistre automatiquement « *99% of apps* ».
  - Des comptes à distribution limitée (50 appareils) et un parcours « avancé » pour les utilisateurs avertis ont été lancés en août 2026.
- **Source :** [Android developer verification](https://developer.android.com/developer-verification).
- **Confiance :** élevée.
- **Implication.** Publier sur Play règle la question. Une éventuelle version « hors Play », par exemple avec VPN, demanderait une vérification d'identité, et sa distribution deviendrait plus difficile en 2027. **À éviter.**

### C. Horaires de prière, alarmes et son

#### C1. `USE_EXACT_ALARM` ne concerne pas Junna ; `SCHEDULE_EXACT_ALARM` est refusé par défaut
- **Énoncé.**
  - Sur Android 14 et plus, `SCHEDULE_EXACT_ALARM` « *is no longer being pre-granted to most newly installed apps targeting Android 13 and higher* ». L'utilisateur doit l'accorder dans « Alarmes et rappels ».
  - `USE_EXACT_ALARM` est accordé dès l'installation. Mais Play ne l'autorise que si « *The app is an alarm or timer app* » ou « *a calendar app that shows event notifications* ».
  - Les apps présentes dans la liste blanche d'économie d'énergie peuvent appeler `setExact()` sans cette permission.
  - Solutions de repli documentées : `setWindow()` (fenêtre minimale de **10 minutes**) et `setAndAllowWhileIdle()`.
- **Sources :** [Alarmes exactes refusées par défaut, Android 14](https://developer.android.com/about/versions/14/changes/schedule-exact-alarms) ; [politique Play](https://support.google.com/googleplay/android-developer/answer/9888170?hl=en).
- **Confiance :** élevée.
- **Implication.**
  - Ne **pas** déclarer `USE_EXACT_ALARM`, au risque d'un rejet. Le cas « app de prière qui sonne l'adhan comme un réveil » est discutable et **NON VÉRIFIÉ**.
  - Architecture proposée : **le service de premier plan, déjà actif, vérifie l'heure à chaque boucle** et déclenche le verrou à la seconde. Les alarmes ne servent qu'à **relancer** le service s'il a été tué.
  - Demander `SCHEDULE_EXACT_ALARM` en option (« rappels à la minute ») avec un repli propre.
  - De mémoire, Play limite aussi la demande `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` à certains cas (**NON VÉRIFIÉ**). On peut toutefois guider l'utilisateur vers le réglage de batterie.

#### C2. Android 17 : la lecture de l'adhan en arrière-plan devient plus encadrée
- **Énoncé.** Pour les apps qui ciblent Android 17, toute action audio en arrière-plan exige un service de premier plan. Ce service doit soit avoir des droits d'usage au premier plan, soit détenir **la permission d'alarme exacte avec un flux `USAGE_ALARM`**. Pour toutes les apps, les appels audio hors d'un état valide échouent sans erreur visible.
- **Sources :** [Android 17, toutes les apps](https://developer.android.com/about/versions/17/behavior-changes-all) ; [Android 17, apps qui le ciblent](https://developer.android.com/about/versions/17/behavior-changes-17).
- **Confiance :** élevée.
- **Implication.** L'obligation de cibler Android 17 sur Play n'arrivera probablement qu'en août 2027 (de mémoire, sur le rythme annuel ; **NON VÉRIFIÉ**). Il faut quand même concevoir l'adhan comme une **notification avec son** plutôt qu'une lecture audio libre. Tester dès maintenant sur un appareil Android 17.

#### C3. Bibliothèque `adhan` : MIT, implémentations officielles en Swift, JS et Kotlin
- **Énoncé.**
  - Licence MIT. Calculs tirés de *Astronomical Algorithms* de Jean Meeus. Jeu de tests partagé entre les langages (`adhan-testdata`).
  - Implémentations officielles de Batoul Apps : **Swift, JavaScript, Kotlin**. La version **Dart** est une adaptation communautaire (`adhan_dart` 2.0.1 sur pub.dev).
  - Méthodes disponibles (Fajr / Isha) :

    | Méthode | Fajr | Isha |
    |---|---|---|
    | MWL (Ligue islamique mondiale) | 18° | 17° |
    | Egyptian | 19,5° | 17,5° |
    | Karachi | 18° | 18° |
    | Umm al-Qura | 18,5° | Maghrib + 90 min |
    | Dubai | 18,2° | 18,2° |
    | Qatar | 18° | Maghrib + 90 min |
    | Kuwait | 18° | 17,5° |
    | Moonsighting Committee | 18° | 18° + ajustements saisonniers |
    | Singapore | 20° | 18° |
    | Turkey | approximation Diyanet | approximation Diyanet |
    | Tehran | 17,7° | 14° |
    | ISNA | 15° | 15° |
    | Other | angles personnalisés | angles personnalisés |

  - Règles pour les hautes latitudes :
    - `MiddleOfTheNight` ;
    - `SeventhOfTheNight`, « recommended » au-delà de 48° ;
    - `TwilightAngle` ;
    - `HighLatitudeRule.recommended()` choisit la règle selon les coordonnées. La méthode Moonsighting Committee applique d'elle-même la règle du 1/7 à partir de 55°.
  - **Aucune méthode prédéfinie** pour la France (UOIF), le Maroc, l'Algérie ou la Tunisie.
  - Pour `adhan_dart`, la doc pub.dev donne deux seuils contradictoires (48° et 55°).
- **Sources :** [batoulapps/adhan](https://github.com/batoulapps/adhan) ; [METHODS.md d'adhan-js](https://github.com/batoulapps/adhan-js/blob/master/METHODS.md) ; [adhan_dart sur pub.dev](https://pub.dev/packages/adhan_dart).
- **Confiance :** élevée.
- **Implication.**
  - Utiliser `adhan-js` avec React Native, ou `adhan-kotlin` + `adhan-swift` en natif.
  - Créer des **profils par pays** avec la méthode `Other` et des angles personnalisés. De mémoire, sans vérification : UOIF 12°/12°, Maroc (Habous) environ 19°/17°. **Chaque valeur est à faire valider par un référent religieux.**
  - Permettre des **décalages en minutes, prière par prière**, pour s'aligner sur le calendrier de la mosquée locale. C'est essentiel : le verrou se déclenche sur ces heures.
  - Le Ramadan 2027 tombe en février-mars. À Paris (48,9° N) et Bruxelles (50,8° N), l'angle de 18° est atteint en hiver. Le problème des hautes latitudes ne pèse donc **pas** sur le lancement. Il reviendra pour une rétention en été (inférence astronomique, à confirmer par calcul).

### D. Fiabilité : les fabricants qui tuent les services

- **Énoncé.** Le classement de dontkillmyapp.com (du pire au moins pire) note sur 5 la tendance à tuer les services en arrière-plan.

  | Rang | Fabricant | Note sur 5 (5 = pire) |
  |---|---|---|
  | 1 | Huawei | 5 |
  | 2 | Xiaomi | 5 |
  | 3 | OnePlus | 5 |
  | 4 | Samsung | 5 (« *especially after Android P* ») |
  | 8 | Oppo | 4 |
  | 11 | Vivo | 3 |
  | 12 | realme | 3 |
  | 15 | Tecno | 3 |
  | Hors classement | AOSP / Pixel, Nokia | 0 |

  Honor n'est pas listé. La page n'affiche pas de date de mise à jour.
- **Source :** [dontkillmyapp.com](https://dontkillmyapp.com/).
- **Confiance :** moyenne. La source est communautaire, non datée, et les classements de presse de 2019-2021 divergent.
- **Implication.** Les marques les plus vendues au Maghreb et en Afrique de l'Ouest (Samsung, Xiaomi, Oppo, Tecno/Infinix ; parts **NON VÉRIFIÉES**) sont parmi les pires. Le verrou Android doit donc :
  1. proposer un **onboarding par marque** : démarrage automatique, batterie « sans restriction », verrouillage de l'app dans la liste des apps récentes ;
  2. surveiller sa propre santé (le service vit-il encore ? heure du dernier contrôle) et afficher « Verrou inactif : réparer » ;
  3. relancer le service par alarme ou WorkManager ;
  4. être testé sur de vrais Xiaomi, Samsung et Tecno dès la semaine 1.

  Sans cela, les avis Play diront : « le verrou ne marche pas ».

### E. Filtrer le contenu adulte (« Garder mon regard »)

- **Énoncé.** Trois voies techniques existent sur Android, toutes imparfaites.
  1. **VPN local avec filtrage DNS** : exclu en v1 (voir B3 et B4).
  2. **Accessibilité** qui lit l'URL ou le titre dans le navigateur : interdit si c'est trompeur, très risqué à l'examen, et sensible pour la vie privée.
  3. **DNS privé** (Réglages > Réseau > DNS privé) pointant vers un résolveur familial. De mémoire, une app tierce ne peut pas régler ce DNS elle-même : `setGlobalPrivateDnsModeSpecifiedHost` est réservé au « device owner » (**NON VÉRIFIÉ** ; page de référence tronquée).

  Asymétrie importante : sur iOS, `react-native-device-activity` expose un filtrage web en modes `auto`, `specific` et `all` via ManagedSettings.
- **Sources :** [politiques VPN](https://support.google.com/googleplay/android-developer/answer/12564964?hl=en) et [accessibilité](https://support.google.com/googleplay/android-developer/answer/10964491?hl=en) ; [react-native-device-activity](https://github.com/kingstinct/react-native-device-activity).
- **Confiance :** moyenne.
- **Implication.**
  - Android v1 : un **guide pas à pas** pour activer un DNS privé familial. Noms d'hôtes à vérifier, de mémoire : `family.cloudflare-dns.com`, filtre adulte de CleanBrowsing (**NON VÉRIFIÉ**).
  - Le module reste centré sur l'**accompagnement** (STOP, protocole, regard) plutôt que sur un filtre exhaustif.
  - iOS v1 : filtre web `auto` si l'entitlement est obtenu.
  - Ne jamais envoyer au serveur ni à l'analytique quoi que ce soit qui révèle ce module.

### F. Protection contre la désinstallation

- **Énoncé.** Avec une app « administrateur de l'appareil », « *users need to first unregister the app as an administrator* » avant de la désinstaller. Mais cette API vise les usages d'entreprise, et plusieurs de ses règles sont **dépréciées depuis Android 9**.
- **Source :** [Device Administration API](https://developer.android.com/work/device-admin).
- **Confiance :** élevée pour l'API. **NON VÉRIFIÉ** : la position actuelle de Play sur l'administrateur d'appareil dans une app grand public.
- **Implication.**
  - **Ne pas protéger contre la désinstallation.** C'est cohérent avec « sans preuve exigée » et le principe d'autonomie.
  - Une friction douce à l'intérieur de l'app suffit (délai, message, « préviens ton cercle »).
  - Détourner l'accessibilité pour bloquer l'écran de désinstallation risquerait d'enfreindre la règle contre le contournement des contrôles de sécurité.

### G. Un bouton STOP accessible par-dessus une autre app

- **Énoncé.** Quatre options officielles existent ; une cinquième est à éviter.
  1. **Tuile des réglages rapides** (`TileService`). Depuis Android 13, `requestAddTileService()` propose à l'utilisateur d'ajouter la tuile en un geste. `startActivityAndCollapse()` ouvre une activité et referme le panneau ; `showDialog()` affiche un dialogue. Google recommande au plus 2 tuiles, et de ne pas les utiliser pour simplement ouvrir l'app.
  2. **Action dans la notification du service de premier plan.**
  3. **Bulle flottante** dessinée avec `SYSTEM_ALERT_WINDOW`, à la manière des « chat heads ».
  4. **Raccourci d'app ou widget.**
  5. **L'API Bubbles officielle**, à éviter : elle est réservée aux **conversations** depuis Android 11 (raccourci de partage, `Person`). Android 17 en fait un mode de fenêtre où l'utilisateur peut mettre n'importe quelle app en bulle.
- **Sources :** [Tuiles des réglages rapides](https://developer.android.com/develop/ui/views/quicksettings-tiles) ; [Bubbles](https://developer.android.com/develop/ui/views/notifications/bubbles).
- **Confiance :** élevée.
- **Implication.**
  - STOP disponible à trois endroits : action de la notification permanente, tuile (ajout proposé au premier usage), bulle flottante optionnelle et déplaçable.
  - Le geste doit ouvrir en **moins d'une seconde** une activité plein écran qui lance le protocole et met en pause les apps à risque.
  - La bulle flottante reste optionnelle, car elle gêne visuellement et dépend de la permission overlay.

### H. « Téléphone face contre le tapis pendant 6 minutes » : un risque technique à prototyper

- **Énoncé.** Pour détecter « face vers le bas », il faut l'accéléromètre et le capteur de proximité **pendant que l'écran est éteint**. De mémoire, depuis Android 9, une app en arrière-plan ne reçoit plus d'événements des capteurs continus : il faut un service de premier plan, et parfois un verrou d'éveil (**NON VÉRIFIÉ** dans cette session).
- **Confiance :** faible (non vérifié).
- **Implication.** Prototype en **semaine 1** sur Samsung, Xiaomi et Pixel :
  1. l'écran de verrou est affiché ;
  2. l'utilisateur retourne le téléphone et l'écran s'éteint ;
  3. le compteur de 6 minutes continue-t-il ?

  Repli possible : décompte de 6 minutes **sans capteur**, avec le message « pose ton téléphone ». C'est cohérent avec l'esprit « sans preuve ».

### I. Parts de marché iOS / Android

| Pays | Android | iOS | Mois | Source |
|---|---|---|---|---|
| France | 65,37 % | 34,61 % | nov. 2026 | [StatCounter](https://gs.statcounter.com/os-market-share/mobile/france) |
| Belgique | 53,22 % | 46,77 % | nov. 2026 | [StatCounter](https://gs.statcounter.com/os-market-share/mobile/belgium) |
| Maroc | 77,82 % | 22,16 % | nov. 2026 | [StatCounter](https://gs.statcounter.com/os-market-share/mobile/morocco) |
| Algérie | 87,40 % | 12,58 % | nov. 2026 | [StatCounter](https://gs.statcounter.com/os-market-share/mobile/algeria) |
| Tunisie | 84,64 % | 15,34 % | nov. 2026 | [StatCounter](https://gs.statcounter.com/os-market-share/mobile/tunisia) |
| Sénégal | 73,09 % | 26,91 % | nov. 2026 | [StatCounter](https://gs.statcounter.com/os-market-share/mobile/senegal) |
| Côte d'Ivoire | NON VÉRIFIÉ | NON VÉRIFIÉ | — | page non lisible sans JavaScript |

- **Chez les jeunes (France).** Selon le Credoc pour l'Arcep, la part d'iOS chez les **18-24 ans** est passée de **39 % en 2019 à 52 % en 2024**. Android équipe 80 % des 40-69 ans. Source : [Fnac L'Éclaireur, 8 avril 2025](https://leclaireur.fnac.com/article/586715-ios-contre-android-le-fosse-generationnel-se-creuse-en-france/), qui cite le [Baromètre du numérique de l'Arcep](https://www.arcep.fr/cartes-et-donnees/nos-publications-chiffrees/barometre-du-numerique/le-barometre-du-numerique-edition-2025.html). Je n'ai pas trouvé de chiffre pour les 15-30 ans au Maghreb ni en Afrique de l'Ouest (**NON VÉRIFIÉ**).
- **Confiance :** moyenne.
  - StatCounter mesure des **pages vues sur le web**, pas le parc installé.
  - Les valeurs mensuelles varient beaucoup : au Maroc, de 68 % à 78 % pour Android selon les mois de 2026.
  - Le chiffre 18-24 ans provient d'une source secondaire qui cite le Credoc.
- **Implication.** Les deux plateformes sont indispensables.
  - Les **jeunes Français**, cœur de la viralité TikTok/Instagram, sont à peu près à **moitié sur iPhone**.
  - Le **Maghreb et l'Afrique** sont à **75-87 % sur Android**.
  - Un lancement sur une seule plateforme sacrifierait soit la viralité en France, soit l'Afrique du Nord et de l'Ouest.

### J. Stack : comparaison pour 9 semaines avec un agent d'IA comme codeur

**Constat transversal.** Quel que soit le framework :
- le verrou Android est du **Kotlin natif** : service de premier plan, UsageStats, overlay, tuile, accessibilité éventuelle ;
- les extensions Screen Time d'iOS sont du **Swift natif** : ShieldConfiguration, ShieldAction, DeviceActivityMonitor (voir le rapport iOS voisin).

Le framework multiplateforme ne fait gagner du temps que sur l'**interface « contenu »** : zellige, programme de 30 jours, cercles, partage de la mosaïque, paiements.

#### J1. Flutter
- **Pour.**
  - Rendu 2D très bon pour le zellige (`CustomPainter`).
  - Paquets existants :
    - `app_blocker` 2.x : accessibilité sur Android ; FamilyControls sur iOS, mais sans planification DeviceActivity d'après le rapport iOS ;
    - `flutter_family_controls`, iOS seulement, en version 0.0.x ;
    - `adhan_dart`, portage communautaire.
- **Contre.**
  - Les extensions iOS se configurent à la main dans Xcode : pas d'équivalent des plugins de configuration Expo.
  - Les paquets de blocage sont jeunes et maintenus par une seule personne.
  - `app_blocker` 2.x mise justement sur l'accessibilité, le mécanisme le plus risqué sur Play.
- **Sources :** [app_blocker](https://pub.dev/packages/app_blocker) ; [flutter_family_controls](https://pub.dev/packages/flutter_family_controls) ; rapport iOS voisin.
- **Confiance :** moyenne.

#### J2. React Native + Expo
- **Pour.**
  - `react-native-device-activity` (MIT, iOS) ajoute par plugin de configuration les cibles `ActivityMonitorExtension`, `ShieldAction` et `ShieldConfiguration`. Il gère le bouclier, la planification et le filtrage web. C'est la partie iOS la plus difficile, déjà emballée.
  - `adhan-js` est l'implémentation **officielle**.
  - L'API Expo Modules sert à écrire le module Kotlin du verrou.
  - `expo-app-blocker` couvre iOS et Android (UsageStats + overlay), mais il est jeune (0.1.x). C'est une base à lire, pas une dépendance.
- **Contre.**
  - Pas d'Expo Go : il faut un dev client.
  - Le picker SwiftUI peut planter, et le statut d'autorisation est parfois faux.
  - L'entitlement Family Controls est nécessaire même pour les builds de développement Expo.
  - Le moteur JS ne doit **pas** porter le verrou Android : la logique de blocage reste 100 % Kotlin, et la configuration passe par un stockage partagé.
- **Sources :** [react-native-device-activity](https://github.com/kingstinct/react-native-device-activity) ; [adhan-js](https://github.com/batoulapps/adhan-js/blob/master/METHODS.md) ; rapport iOS voisin.
- **Confiance :** moyenne à élevée.

#### J3. Natif Swift + Kotlin
- **Pour :** accès direct à toutes les API, aucune couche intermédiaire ; `adhan-swift` et `adhan-kotlin` sont officiels.
- **Contre :** **deux interfaces** complètes (zellige, programme, cercles, paiements, onboarding) à écrire et tester en 9 semaines.
- **Confiance :** élevée sur le principe, mais c'est une estimation de charge.

#### J4. Kotlin Multiplatform + Compose Multiplatform
- **Pour :**
  - Compose Multiplatform pour iOS est **stable depuis la version 1.8.0 (mai 2025)** ;
  - logique et interface en Kotlin, avec un Android natif sans couche intermédiaire.
- **Contre :**
  - les extensions iOS restent en Swift ;
  - écosystème plus mince (SDK de paiement, analytique : **NON VÉRIFIÉ**) ;
  - moins d'exemples publics pour un agent d'IA (jugement).
- **Source :** [JetBrains, Compose Multiplatform 1.8.0](https://blog.jetbrains.com/kotlin/2025/05/compose-multiplatform-1-8-0-released-compose-multiplatform-for-ios-is-stable-and-production-ready/).
- **Confiance :** élevée pour la stabilité, faible pour le reste.

#### J5. Tableau de synthèse
Notes de 1 à 5 (5 = meilleur). Ce sont des jugements de l'auteur fondés sur les constats ci-dessus, pas des mesures.

| Critère | Flutter | RN + Expo | Natif ×2 | KMP / CMP |
|---|---|---|---|---|
| Couverture Screen Time iOS déjà disponible | 2 | 4 | 5 | 2 |
| Verrou Android (natif dans tous les cas) | 3 | 3 | 5 | 5 |
| Interface partagée (zellige, programme) | 5 | 4 | 1 | 4 |
| Calcul des horaires (bibliothèque officielle) | 3 (port communautaire) | 5 | 5 | 5 |
| Fiabilité avec un agent d'IA (jugement) | 4 | 5 | 3 | 3 |
| Risque sur le calendrier de 9 semaines | moyen | **le plus faible** | élevé | moyen à élevé |

### K. Données : stockage local chiffré, synchronisation, chiffrement de bout en bout

- **Stockage local.**
  - Énoncé : `androidx.security:security-crypto` (EncryptedSharedPreferences, EncryptedFile) a **déprécié toutes ses API** « *in favour of existing platform APIs and direct use of Android Keystore* » (version 1.1.0-alpha07, avril 2025 ; stable 1.1.0, juillet 2025).
  - Source : [notes de version AndroidX Security](https://developer.android.com/jetpack/androidx/releases/security).
  - Confiance : élevée.
  - Implication : une clé dans Android Keystore (en RN : `expo-secure-store` pour la clé, de mémoire) chiffre une base SQLite, avec SQLCipher ou un équivalent (**NON VÉRIFIÉ** pour les bibliothèques RN précises).
  - Ce qui est sensible doit **rester sur l'appareil** : type d'addiction, rechutes, journal du protocole STOP, horaires réels de prière. Utiliser une app « pour musulmans » révèle déjà une conviction religieuse. De mémoire, c'est une donnée sensible au sens de l'article 9 du RGPD : à faire confirmer par le volet juridique.
- **Backend européen.**
  - Énoncé : Supabase propose six régions européennes :

    | Ville | Code AWS |
    |---|---|
    | Paris | `eu-west-3` |
    | Francfort | `eu-central-1` |
    | Irlande | `eu-west-1` |
    | Stockholm | `eu-north-1` |
    | Zurich, hors UE | `eu-central-2` |
    | Londres, hors UE | `eu-west-2` |

    La région ne peut pas être changée après coup. La région « Europe générale » peut tomber à Londres ou à Zurich, hors UE.
  - Source : [régions Supabase](https://supabase.com/docs/guides/platform/regions).
  - Confiance : élevée.
  - Implication : choisir explicitement **Paris (`eu-west-3`)**, pas la région « Europe » générique. Alternatives possibles (**NON VÉRIFIÉ** dans cette session) : Firebase en région UE, Appwrite Cloud, ou un Postgres auto-hébergé chez Scaleway ou OVH.
- **Cercles « combien ont tenu, jamais qui ».**
  - Si chaque membre envoie « j'ai tenu » avec son identifiant, **le serveur sait qui**.
  - Piste : chaque appareil chiffre son statut avec une clé de cercle partagée (libsodium, enveloppe scellée) et l'envoie **sans identifiant de membre**. Le serveur ne stocke que des blobs par cercle et par fenêtre. Les clients comptent localement.
  - Limites :
    - le nombre d'envois est visible du serveur, ce qui reste acceptable ;
    - les adresses IP et les jetons d'authentification peuvent relier un envoi à une personne : il faut un jeton anonyme par cercle ;
    - dans un cercle de 2 ou 3 personnes, un total révèle les individus : imposer **au moins 5 membres** avant d'afficher un total.
  - Statut : conception de l'auteur, non tirée d'une source. À valider par un spécialiste en sécurité.

### L. Analytique respectueuse de la vie privée

| Outil | Offre gratuite | Paliers payants | Hébergement | Remarques | Source |
|---|---|---|---|---|---|
| **Aptabase** | 20 000 événements/mois | 10 $ (200 k), 20 $ (1 M), 40 $ (2 M), 75 $ (5 M), 140 $ (10 M), 240 $ (20 M) | UE ou US, au choix | Pas de dépassement facturé : la collecte s'arrête | [aptabase.com/pricing](https://aptabase.com/pricing) |
| **PostHog** | 1 M d'événements/mois ; 2 500 enregistrements de session mobile | 0,00005 $ par événement entre 1 et 2 M, puis dégressif | Cloud US ou UE au choix (ville **NON VÉRIFIÉE**) | — | [posthog.com/pricing](https://posthog.com/pricing) |
| **TelemetryDeck** | prix **NON VÉRIFIÉS** (page 404) | — | « Augsburg and Hamburg, Germany » | Anonymisation sur l'appareil ; affirme ne pas exiger de bannière de consentement ; SDK Swift, Kotlin, React Native, Flutter | [telemetrydeck.com](https://telemetrydeck.com/) |

- **Confiance :** élevée pour les prix lus ; faible pour l'affirmation « pas de consentement », qui est une **affirmation du vendeur** à faire valider (position de la CNIL : **NON VÉRIFIÉ**).
- **Implication.**
  - Pas plus de **5 événements par utilisateur et par jour**, tous agrégés et sans contenu : « fenêtre tenue », « STOP lancé », « protocole terminé ». Ne jamais nommer le module « Garder mon regard » ni le type d'addiction.
  - **Aucun enregistrement de session** : risque de capturer des écrans sensibles.
  - Préférer Aptabase (UE, prix lisibles) ou TelemetryDeck. PostHog UE est trop riche et donc trop tentant.

### M. Paiements

- **RevenueCat.** Gratuit jusqu'à **2 500 $ de revenus suivis par mois**, puis **1 %** de ces revenus. Toutes les fonctions sont incluses. Source : [revenuecat.com/pricing](https://www.revenuecat.com/pricing). Confiance : élevée.
- **Google Play** (page des frais lue via un résumé ; libellés des lignes un peu ambigus) :
  - aux **États-Unis, dans l'EEE et au Royaume-Uni**, depuis le **30 juin 2026** :
    - abonnements auto-renouvelables : **10 % + 5 % de frais de facturation** ;
    - autres achats : 20 % + 5 % pour les nouvelles installations, 25 % + 5 % pour les installations existantes ;
    - taux réduits pour les participants à « Apps Experience » ;
  - dans les **autres marchés** (Maghreb, Afrique de l'Ouest) : abonnements à **15 %** ; palier de 15 % sur le premier million de dollars, 30 % au-delà.
  - Source : [frais de service Play](https://support.google.com/googleplay/android-developer/answer/112622?hl=en). Confiance : **moyenne**. Des articles de presse donnent des chiffres contradictoires sur la réforme qui a suivi l'accord Epic.
- **Apple.**
  - Small Business Program : **15 %** sous 1 M$ de revenus annuels.
  - « *For developers on the alternative terms in the EU in the App Store Small Business Program and for subscriptions after their first year, Apple will offer a further reduced commission of 10%.* »
  - Abonnements après un an, conditions standard : 15 % (de mémoire).
  - Source : [Small Business Program](https://developer.apple.com/app-store/small-business-program/). Confiance : moyenne. Les conditions UE détaillées sont **NON VÉRIFIÉES** ici (voir le rapport iOS).
- **Implication.**
  - Le verrou de prière et STOP doivent rester **gratuits**, pour la viralité. Côté iOS, la règle 4.10 interdit de faire payer l'accès aux API Screen Time (voir le rapport iOS).
  - Modèle possible : abonnement « soutien » ou contenu (programme de 30 jours approfondi, cercles étendus), avec des **prix régionaux** pour le Maghreb et l'Afrique de l'Ouest.
  - Une commission réelle d'environ 15 % sur Android en UE est à budgéter.

### N. Notifications

- **Énoncé.** FCM est gratuit sur les deux formules Firebase (Spark et Blaze). Les horaires de prière se calculent **sur l'appareil**, donc les rappels peuvent être entièrement **locaux** : aucun serveur n'est nécessaire.
- **Source :** [tarifs Firebase](https://firebase.google.com/pricing).
- **Confiance :** élevée.
- **Implication.**
  - Notifications locales pour les prières et le verrou. Push distant seulement pour les cercles et les annonces.
  - De mémoire : sur Android 13 et plus, la permission `POST_NOTIFICATIONS` se demande à l'exécution. Elle conditionne aussi la notification du service de premier plan.

### O. Coûts mensuels estimés

**Hypothèses.** « Utilisateurs » = utilisateurs actifs par mois. Environ 75 événements d'analytique par utilisateur et par mois. Backend utilisé seulement pour les cercles et la synchronisation optionnelle. Les commissions des stores, proportionnelles au revenu, sont exclues.

| Poste | 1 000 utilisateurs | 10 000 | 100 000 | Base |
|---|---|---|---|---|
| Supabase | 0 $ (gratuit) ou 25 $ (Pro, conseillé) | 25 $ | 25 $ + calcul éventuel (**NON VÉRIFIÉ**), environ 25 à 110 $ | Pro : 100 k MAU, 8 Go inclus ; 0,00325 $/MAU au-delà |
| Analytique (Aptabase) | 10 $ (≈ 75 k évts) | 20 $ (≈ 750 k) | 140 $ (≈ 7,5 M) | grille Aptabase |
| Mises à jour à distance EAS (option) | 0 $ (Free : 1 000 MAU) | ≈ 54 $ (Starter : 19 $ + 7 000 × 0,005 $) | ≈ 449 $ (Production : 199 $ + 50 000 × 0,005 $) | [expo.dev/pricing](https://expo.dev/pricing) |
| Builds EAS | 0 à 19 $ | 19 $ | 19 à 199 $ | Free : 15 builds par plateforme |
| RevenueCat | 0 $ | 0 $ probablement | ≈ 1 % du revenu suivi s'il dépasse 2 500 $ | — |
| FCM / APNs | 0 $ | 0 $ | 0 $ | — |
| Comptes développeur (de mémoire) | ≈ 8 $/mois (Apple 99 $/an) ; Google 25 $ une seule fois | idem | idem | — |
| **Total indicatif** | **≈ 10 à 50 $** | **≈ 70 à 130 $** | **≈ 330 à 900 $** | — |

- **Implication.**
  - Le premier poste à 100 000 utilisateurs est l'**OTA EAS Update**. On peut le désactiver, ou l'auto-héberger (**NON VÉRIFIÉ**).
  - Vient ensuite l'analytique, qu'il faut garder sobre.
  - Le reste est négligeable. Ce sont des estimations, pas des devis.

---

## P. Recommandation de stack et plan

### Stack recommandée
1. **Application :** React Native + Expo (dev client, prebuild et plugins de configuration), compilée pour l'API 36.
2. **Verrou Android :** un module Expo en Kotlin, autonome (le moteur JS n'intervient pas dans le chemin critique). Il comprend :
   - un service de premier plan `specialUse` ;
   - un contrôle `UsageStatsManager` toutes les 0,5 à 1 s ;
   - l'overlay de blocage, le déclenchement des horaires dans la boucle du service, la détection « face contre le tapis » ;
   - la notification avec l'action STOP, la tuile des réglages rapides et une bulle optionnelle ;
   - un service d'accessibilité **optionnel, livré seulement en v1.1** après un premier passage d'examen.
3. **Verrou iOS :** `react-native-device-activity`, quitte à le forker, plus le Swift propre à Junna (voir le rapport iOS).
4. **Horaires :** `adhan-js`, avec profils par pays (méthode `Other`), décalages par mosquée et règle des hautes latitudes recommandée.
5. **Données :** locales et chiffrées par défaut (clé Keychain/Keystore, SQLite chiffrée). Supabase à Paris seulement pour les cercles chiffrés de bout en bout et une sauvegarde optionnelle.
6. **Paiements :** RevenueCat. **Analytique :** Aptabase UE ou TelemetryDeck, 5 événements par jour au maximum, sans enregistrement de session. **Notifications :** locales, FCM/APNs pour les cercles.

**Pourquoi pas les autres options ?**
- **Natif ×2** double l'interface en 9 semaines.
- **Flutter** n'a ni équivalent mûr de `react-native-device-activity` ni plugins de configuration pour les extensions iOS.
- **KMP** est séduisant pour Android, mais plus lent côté iOS et pour l'écosystème.
- **Repli :** SwiftUI natif pour iOS si l'équipe compte un développeur iOS confirmé (avis du rapport iOS).

### Plan : les deux plateformes, avec le pipeline Android en premier
Semaines comptées à partir du 4 décembre 2026.

- **S1 (4-10 déc.)**
  - Vérifier le **type et la date de création du compte Play**. Demander un **D-U-N-S** si un compte Organisation est retenu.
  - Demander l'**entitlement Family Controls** pour tous les bundle IDs.
  - Prototypes Android sur Xiaomi, Samsung, Tecno et Pixel : service + UsageStats + overlay, survie à 24 h, capteur « face vers le bas ».
  - Fixer les angles de calcul par pays avec un référent religieux.
- **S2-S3 (11-24 déc.)**
  - Cœur de l'app : fenêtres entre les prières, zellige, STOP, programme J1-J10.
  - Piste de test interne Play, puis **ouverture du test fermé au plus tard le 26 décembre** avec 20 à 25 testeurs.
  - Déclarations Play : santé (catégorie non médicale), type de service de premier plan, sécurité des données.
- **S4-S6 (25 déc.-14 janv.)**
  - Le test fermé tourne. Corrections. Cercles chiffrés de bout en bout. Paiements.
  - TestFlight dès que l'entitlement arrive.
  - Demande d'accès à la production Play vers le **9 janvier**.
- **S7 (15-21 janv.)** : production Play (examen d'environ 7 jours). Envoi à l'App Store.
- **S8-S9 (22 janv.-5 févr.)** : lancement public, campagne, tests de charge des cercles. Gel des fonctions ; corrections seulement.

**Risques et parades.**

| Risque | Parade |
|---|---|
| (1) Entitlement Apple tardif | iOS sort avec un verrou « doux » (rappels) ; Android porte le verrou complet |
| (2) Rejet Play lié à la déclaration du type de service ou à la santé | Formulations sans prétention médicale ; vidéo prête ; marge d'une semaine |
| (3) Services tués par les fabricants | Onboarding par marque et surveillance de la santé du verrou |
| (4) Testeurs qui décrochent pendant le test fermé | 20 à 25 testeurs, suivi quotidien |
| (5) Examens plus lents pendant les fêtes de fin d'année (**NON VÉRIFIÉ**) | Avancer chaque envoi de quelques jours |
| (6) Calendrier trop serré | Livrer d'abord **Android + iOS « doux »**, puis le verrou iOS complet en mise à jour pendant le Ramadan |

---

## 2. Pièges et idées reçues

1. **« On peut empêcher la désinstallation. »** Non, pas de façon légitime : l'API administrateur d'appareil vise l'entreprise et est en partie dépréciée. Détourner l'accessibilité pour cela expose à la suspension.
2. **« C'est une app d'horaires de prière, donc `USE_EXACT_ALARM`. »** Non : la permission est réservée aux réveils, minuteurs et calendriers.
3. **« Un VPN local pour filtrer le porno, c'est simple. »** Non : compte Organisation, exceptions qui supposent un serveur distant, risque de toucher la publicité, conflit avec les VPN existants, batterie.
4. **« Il suffit de cocher `isAccessibilityTool`. »** Non : c'est réservé aux apps pour personnes handicapées, et faux = trompeur = suspension.
5. **« Les bulles Android pour le bouton STOP. »** L'API Bubbles est réservée aux conversations. Utiliser la tuile, l'action de notification ou une bulle par overlay.
6. **« Le paquet Flutter ou React Native fait tout. »** Les paquets de blocage sont jeunes (0.x) et maintenus par une seule personne. Le verrou est du natif à posséder.
7. **« StatCounter = parc installé. »** Non : c'est la part des pages vues sur le web, avec de fortes variations d'un mois à l'autre.
8. **« Les 12 testeurs, c'est une formalité. »** L'inscription doit être continue pendant 14 jours, l'engagement est évalué, et l'examen ajoute jusqu'à 7 jours, parfois plus.
9. **« L'offre gratuite de Supabase suffit en production. »** Les projets gratuits sont mis en pause après une semaine d'inactivité, avec 500 Mo seulement. Prendre Pro pour la production.
10. **« TelemetryDeck dispense de consentement. »** C'est une affirmation du vendeur, à valider juridiquement.
11. **« EncryptedSharedPreferences pour chiffrer. »** Cette API est dépréciée depuis 2025. Utiliser Keystore directement.
12. **« Le problème des hautes latitudes touche le Ramadan 2027. »** Peu probable en février-mars pour Paris et Bruxelles. Il touchera la rétention en été.

---

## 3. Questions ouvertes

1. **Déclaration santé.** Un programme « sortie du porno, de la cigarette, de l'alcool » à cadrage spirituel doit-il cocher « Mental and Behavioral Health (addiction recovery) » ? Si oui, faut-il un compte Organisation ? À poser au support Play, ou à trancher en créant d'emblée un compte Organisation.
2. **Compte Play existant.** Le porteur a-t-il un compte personnel créé avant le 13 novembre 2023 (exempté du test de 14 jours) ? Sinon, D-U-N-S ou test fermé ?
3. **Accessibilité.** Un examinateur Play acceptera-t-il en 2027 un service d'accessibilité pour bloquer des apps dans une app de prière ? Le seul retour de terrain trouvé est un échec répété.
4. **« Face contre le tapis ».** Le capteur fonctionne-t-il écran éteint chez Xiaomi et Samsung avec un service `specialUse` ? Prototype en semaine 1.
5. **Cercles « jamais qui ».** Quel protocole précis (jeton anonyme, taille minimale du cercle, libsodium) garantit l'anonymat même face au serveur, pour un coût de développement compatible avec 9 semaines ?

---

## 4. Liste des sources (URL)

**Politiques Google Play**
- https://support.google.com/googleplay/android-developer/answer/10964491 (politique AccessibilityService)
- https://support.google.com/googleplay/android-developer/answer/9888170 (permissions sensibles : alarmes exactes, VPN, `QUERY_ALL_PACKAGES`, intents plein écran)
- https://support.google.com/googleplay/android-developer/answer/12564964 (déclaration VpnService)
- https://support.google.com/googleplay/android-developer/answer/14151465 (exigences de test pour les nouveaux comptes personnels)
- https://support.google.com/googleplay/android-developer/answer/14738291 (déclaration Health apps)
- https://support.google.com/googleplay/android-developer/answer/13634885 (types de compte ; Organisation obligatoire)
- https://support.google.com/googleplay/android-developer/answer/10158779 (`QUERY_ALL_PACKAGES`)
- https://support.google.com/googleplay/android-developer/answer/11926878 (niveau d'API cible)
- https://support.google.com/googleplay/android-developer/answer/112622 (frais de service)
- https://support.google.com/googleplay/android-developer/answer/13392821 (services de premier plan et intents plein écran ; vu en résultat de recherche seulement)

**Documentation Android**
- https://developer.android.com/about/versions/14/changes/schedule-exact-alarms
- https://developer.android.com/about/versions/14/changes/fgs-types-required (résultat de recherche)
- https://developer.android.com/develop/background-work/services/fgs/service-types (résultat de recherche)
- https://developer.android.com/about/versions/15/behavior-changes-15
- https://developer.android.com/about/versions/16/behavior-changes-all
- https://developer.android.com/about/versions/17/behavior-changes-all
- https://developer.android.com/about/versions/17/behavior-changes-17
- https://developer.android.com/privacy-and-security/advanced-protection-mode
- https://developer.android.com/reference/android/app/usage/UsageStatsManager
- https://developer.android.com/develop/ui/views/quicksettings-tiles
- https://developer.android.com/develop/ui/views/notifications/bubbles
- https://developer.android.com/work/device-admin
- https://developer.android.com/developer-verification
- https://developer.android.com/jetpack/androidx/releases/security

**Fiabilité et retours de développeurs**
- https://dontkillmyapp.com/
- https://dev.to/lui61140/why-i-removed-accessibilityservice-from-my-android-app-and-finally-got-into-play-store-4i52
- https://proandroiddev.com/how-to-get-12-testers-for-google-play-closed-testing-and-actually-pass-6a2ab52a0779 (secondaire, résultat de recherche)

**Parts de marché**
- https://gs.statcounter.com/os-market-share/mobile/france
- https://gs.statcounter.com/os-market-share/mobile/belgium
- https://gs.statcounter.com/os-market-share/mobile/morocco
- https://gs.statcounter.com/os-market-share/mobile/algeria
- https://gs.statcounter.com/os-market-share/mobile/tunisia
- https://gs.statcounter.com/os-market-share/mobile/senegal
- https://gs.statcounter.com/os-market-share/mobile/ivory-coast (non lisible)
- https://leclaireur.fnac.com/article/586715-ios-contre-android-le-fosse-generationnel-se-creuse-en-france/
- https://www.arcep.fr/cartes-et-donnees/nos-publications-chiffrees/barometre-du-numerique/le-barometre-du-numerique-edition-2025.html (résultat de recherche)

**Stack et bibliothèques**
- https://github.com/batoulapps/adhan
- https://github.com/batoulapps/adhan-js/blob/master/METHODS.md
- https://pub.dev/packages/adhan_dart (résultat de recherche)
- https://github.com/kingstinct/react-native-device-activity
- https://pub.dev/packages/app_blocker (résultat de recherche)
- https://pub.dev/packages/flutter_family_controls (résultat de recherche)
- https://blog.jetbrains.com/kotlin/2025/05/compose-multiplatform-1-8-0-released-compose-multiplatform-for-ios-is-stable-and-production-ready/

**Backend, analytique, paiements, services**
- https://supabase.com/docs/guides/platform/regions
- https://supabase.com/pricing
- https://telemetrydeck.com/
- https://aptabase.com/pricing
- https://posthog.com/pricing
- https://www.revenuecat.com/pricing
- https://developer.apple.com/app-store/small-business-program/
- https://expo.dev/pricing
- https://firebase.google.com/pricing

**Rapport voisin cité :** /tmp/claude-0/s/097610769023/scratchpad/research/plateforme-ios.md (entitlement Family Controls, comparaison des bibliothèques Screen Time, règles App Review).
