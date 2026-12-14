# Flouter la nudité sur le téléphone : ce qui est faisable sur iOS et Android (archive)

Rapport de recherche pour le cahier des charges, rédigé le 4 décembre 2026.

> **Statut.**
> - Question posée le 4 décembre 2026 : Deen4parents peut-elle flouter la nudité, y compris dans les autres apps ?
> - Décision du décideur : **reporté** (« on laisse pour une autre fois »).
> - Le filtre des sites pour adultes déjà prévu au cahier (section 7.5) reste en V1 : filtre du système sur iOS, guide vers un DNS privé filtrant sur Android (section 6.8).
> - Ce rapport sert à reprendre le sujet après l'Aïd. Il archive ce qui est faisable, ce qui ne l'est pas et ce que la recherche a trouvé. Ce n'est pas un plan : rien de ce qui touche au flou n'est à construire maintenant, et rien n'est à déposer chez Apple ou Google pour ce sujet.
> - Une seule partie appelle une action avant la V1, et elle ne concerne pas le flou : la **section 5**.
> - Complément du 6 décembre 2026 : les extensions de navigateur, existantes ou faites par Deen4parents (**section 9**). Conclusion inchangée.

**Méthode.** Deux lots de recherche (« flou-ios » ; « flou-android-science »), puis un contrôle contradictoire de chaque constat par un vérificateur. Chaque constat porte le verdict du vérificateur : confirmé ou corrigé. Quand il est corrigé, ce rapport donne la version corrigée. Aucun constat n'a été réfuté en entier ; les affirmations écartées à l'intérieur d'un constat sont retirées ou signalées.

**Convention de traçabilité.**
- **[LU]** : source primaire lue pendant la session du 4 décembre 2026, par l'agent de recherche ou par le vérificateur.
- **[RÉSUMÉ]** : seul un résumé ou un extrait renvoyé par la recherche a été lu.
- **[SECONDAIRE]** : presse, blog, site tiers ou concurrent ; à revérifier avant toute citation publique.
- **NON VÉRIFIÉ** : point non confirmé.

Aucune citation religieuse n'est reproduite ici. Le texte coranique est désigné par sa référence seulement.

---

## 1. Réponse courte

1. **iOS, dans Instagram, TikTok et les autres apps : impossible.** Aucune API ne donne accès à ce qu'une autre app affiche (F3, F21). Aucune app de l'App Store ne le fait (F13).
2. **iOS, dans Safari seulement : faisable, mais coûteux.** Il faut une extension web Safari avec un modèle sur l'appareil : 15 à 25 jours de travail avec l'évaluation, une revue plus délicate, une classification d'âge sans doute 18+, et rien hors de Safari. Pas avant la V2 (F8 à F12, F17).
3. **Android : seulement par un service d'accessibilité, et seulement à partir d'Android 11.** Les autres voies ne tiennent pas (MediaProjection, simple calque). Cette voie ajoute un risque à l'examen Play et une notification système qui casse la discrétion 24 heures après l'activation (« [service] peut afficher et contrôler votre écran »). Elle est exclue en V1 par EX-AND-04 et AGENTS.md 4.1 (AND-1 à AND-5, AND-15).
4. **Aucune preuve de bénéfice.** Aucun essai ne montre qu'un flou réduit la consommation de pornographie chez des adultes motivés (SCI-1, F16). Les bloqueurs sont décrits comme une barrière de plus, contournable et insuffisante seule (SCI-2).
5. **Deux effets contraires plausibles.** La curiosité : une image floue est un moyen classique de la provoquer (SCI-4). Les scrupules : un outil qui promet de tout protéger ou qui compte les images peut devenir un rituel de vérification (SCI-6). Ce sont des extrapolations, pas des résultats sur la pornographie.
6. **Les classifieurs se trompent, et plus souvent sur les femmes.** F1 de 0,60 à 0,78 pour la catégorie « Sexual » (UnsafeBench v3) ; femmes plus souvent classées à tort (FAccT 2024) (F15, AND-13).
7. **Règle à garder pour la suite** : flouter seulement « la nudité ou les contenus sexuels », jamais selon le genre ou le visage (REL-1 à REL-4).
8. **Possible plus tard, à faible coût** : des guides vers des réglages qui existent déjà, avec des textes honnêtes (section 3).
9. **À traiter maintenant, hors flou** : le calque du verrou Android ne s'affiche pas sur les téléphones à faible mémoire (AND-14), et la classification d'âge d'Apple pourrait dépasser 16+ à cause des modules tabac et alcool (section 5).

---

## 2. Ce que chaque plateforme permet

| | Dans les autres apps | Dans le navigateur | Dans la messagerie du système |
|---|---|---|---|
| **iOS** | Non (aucune API) | Safari seulement, par extension (V2 au plus tôt) | Oui, par le réglage d'Apple (Messages, AirDrop, FaceTime) |
| **Android** | Par accessibilité seulement, Android 11 et plus | Firefox seulement, par une extension tierce ; Chrome sans extensions (mise à jour et autres navigateurs : section 9.2) | Oui, par Google Messages |

---

## 3. À faible coût, plus tard : guider vers des réglages qui existent déjà

Si le sujet est repris, la voie la moins chère est un écran de guidage dans le module Regard (18+, espace discret). Deen4parents ne lit rien et ne vérifie rien : elle explique et ouvre les Réglages quand c'est possible. Effort estimé après contrôle : 0,5 à 1 jour sur iOS, 2 à 3 jours sur Android (captures sur quatre marques, cas d'Android 8, vérification de la disponibilité sur place, paragraphe « comment l'enlever »).

| Réglage | Ce qu'il couvre | Ce qu'il ne couvre pas | Points d'attention |
|---|---|---|---|
| **Apple, « Avertissements relatifs au contenu sensible »** (Réglages > Confidentialité et sécurité), iOS 17 et plus | Photos et vidéos de nudité dans Messages, AirDrop, affiches de contact, FaceTime, albums partagés, sélecteur de photos de certaines apps, Apple Watch | Safari, fils d'Instagram et de TikTok | Aucun lien direct : `openSettingsURLString` ouvre la page de Deen4parents, le texte dit de revenir à l'accueil de Réglages. Pour les 13 à 17 ans, la Sécurité des communications est active par défaut depuis iOS 26 (F1, F5, F6) |
| **Google Messages, avertissements de contenu sensible** | Images et vidéos de nudité reçues dans Google Messages, analysées sur l'appareil | WhatsApp, Instagram, Snapchat | Désactivé par défaut chez l'adulte. Disponibilité en France, en Belgique et au Maghreb, libellés français : NON VÉRIFIÉ (AND-9) |
| **SafeSearch sur « Filtrer »** | Résultats explicites de la recherche Google | Le reste du web, les apps | Un adulte le défait en deux gestes ; varie selon le pays (AND-10) |
| **DNS privé filtrant**, Android 9 et plus (`adult-filter-dns.cleanbrowsing.org`) | Sites pour adultes ; SafeSearch imposé sur Google et Bing | Images dans les apps ; apps qui ont leur propre résolveur | Le fournisseur voit le nom des sites. Niveau gratuit bridé. Un résolveur injoignable coupe toute résolution DNS. Carte masquée sous Android 9 (AND-11) |

Deux compléments possibles : passer l'écran en noir et blanc le soir (gain modeste, `sci-numerique.md` C7), et la protection contre la nudité des messages privés d'Instagram, à vérifier d'abord (section 4.3).

**Règles d'honnêteté** (à reporter aux sections 15 et 20 du cahier si un guide est fait) :
- dire ce que le réglage couvre et ce qu'il ne couvre pas, dans la même phrase ;
- ne jamais promettre une protection ; écrire « Aucun filtre n'est complet » ; jamais « bouclier anti-haram », « protège ton regard à 100 % », « zéro image », « purifie ton fil », « bloque tout » ;
- aucun compteur : aucun chiffre d'images floutées ou bloquées, ni affiché, ni stocké, ni envoyé ;
- écrire « nudité ou contenus sexuels » ; jamais « femmes », jamais de classement par genre ou par visage ;
- nommer le tiers qui voit quelque chose (fournisseur DNS, Google, Meta) ;
- présenter une image qui passe comme un moment de choix, pas comme une faute ; ne pas inviter à « afficher quand même » ;
- aucune URL de réglages non documentée (`App-Prefs:`, `prefs:root`) ;
- garder seulement « fait ou pas fait », sur l'appareil, dans l'espace discret ; dans Regard, c'est une donnée de l'article 9 à inscrire à l'inventaire (cahier 16.2) ; au plus un rappel, jamais nominatif ;
- pour une page neutre ouverte aux 16 et 17 ans (si D-3 le permet) : ni le mot Regard ni le mot pornographie, et dire que la protection d'Apple est sans doute déjà active pour eux ;
- citation religieuse éventuelle : seulement Coran 24:30-31, tirée de `contenus/corpus.json` (`[[CITATION À FOURNIR : baisser le regard]]`), jamais le hadith contesté dit du « premier regard ».

Textes proposés par la recherche, à garder comme brouillons :
- iOS [BROUILLON] : « Ce réglage d'Apple floute les photos et vidéos qui pourraient montrer de la nudité, avant que tu les voies, dans Messages, AirDrop, FaceTime et les albums partagés. Tu restes libre de les afficher. Il ne floute rien dans Safari, Instagram ou TikTok. Apple ne sait pas ce qui a été flouté, et Deen4parents non plus. Aucun filtre n'est complet. »
- Android, pied d'écran [BROUILLON] : « Ces réglages ralentissent. Ils ne protègent pas de tout. Si une image passe, ce n'est pas un échec : détourne les yeux, change d'écran ou appuie sur Stop. »

---

## 4. Pour la V2

### 4.1 Options étudiées, après contrôle

| Option | Plateforme | Faisable | Effort après contrôle | Avis du vérificateur | Classement |
|---|---|---|---|---|---|
| A. Guide vers le réglage d'Apple | iOS 17+ | oui | 0,5 à 1 j | Juste. « C'est fait » à inscrire en 16.2 | Section 3 |
| B. Lire l'état du réglage par l'entitlement SCA | iOS 17+ | partiel | 0,5 à 1 j | Ajoute un interrupteur visible dans Réglages > Deen4parents ; doc contradictoire | À écarter |
| C. Bloqueur de contenu Safari « images coupées » | Safari | oui | 3 à 5 j avec tests sur appareil | Annexe 7 du DPLA et règle 4.4 s'appliquent ; laisse passer `data:`, `blob:`, canvas | V2, à comparer avec D |
| D. Extension Safari de flou, modèle local | Safari, iOS 18+ | partiel | 15 à 25 j avec l'évaluation | Mémoire et accès aux pixels moins bloquants que prévu ; vidéo sous-estimée | V2 sous conditions |
| E. Navigateur intégré à Deen4parents | iOS | partiel | 10 à 15 j | Personne ne quittera Instagram pour lui | À écarter |
| F. SCA dans le gestionnaire natif de l'extension | iOS 17+ | NON VÉRIFIÉ | sans objet | Plausible, déconseillé (DPLA, règle 2.5.1) | À écarter |
| G. Flou dans les apps tierces | iOS | non | sans objet | Aucune API | Impossible |
| H. VPN, MDM, ReplayKit | iOS | non pour Deen4parents | sans objet | Juste ; le filtre d'URL d'iOS 26 n'est pas un VPN (4.3) | À écarter |
| Guide « Réglages qui aident » | Android | oui | 2 à 3 j | Ajouter Instagram ; dire que CleanBrowsing gratuit est bridé | Section 3 |
| Pause de nuit et Stop (déjà en V1) | Android, iOS | oui, sauf téléphones à faible mémoire | nul | « Meilleure disponible » trop fort : la preuve sur la friction porte sur le numérique en général | V1 (section 5) |
| Flou par zones via accessibilité | Android 11+ | partiel | 4 à 8 sem., plus 2 à 4 sem. d'examen ; détecteur à entraîner ou acheter | Risque Play « moyen, délais imprévisibles » ; 3 captures par seconde au plus | Déconseillé |
| Voile plein écran via accessibilité | Android 11+ | partiel | 2 à 4 sem. de prototype, plus l'examen | Un classifieur MIT suffit ; chaque faux positif coupe tout l'écran | V2, prototype sous conditions |
| MediaProjection | Android | irréaliste | sans objet | Pour des raisons d'expérience, pas d'interdiction écrite | À écarter |
| ContentSafetyManager (API 37.2) | Android 17+ | non aujourd'hui | sans objet | Ouverture du rôle aux apps tierces : inconnue | Veille |
| Firefox et l'extension HaramBlur | Firefox Android | partiel | un paragraphe | Floute aussi des visages ; licence contradictoire | Ne pas la nommer |
| VPN local filtrant | Android 8+ | oui techniquement | compte Organisation, déclaration | Précédents sur Play ; recevabilité d'un VPN purement local floue | Exclu en V1 (EX-AND-04) |

### 4.2 Conditions avant toute construction

**Extension Safari de flou (option D).**
- Essai technique de 3 jours : mémoire sur un iPhone SE ou un iPhone 11 ; accès aux pixels des images et vidéos d'autres origines ; iOS 18, 26 et 27.
- Mesure des faux positifs sur un jeu d'images du quotidien varié : femmes, peaux claires et foncées, vêtements couvrants, sport, bébés, images médicales.
- Décisions : âge (16+ ou 18+ ; les apps comparables sont 18+) ; nom neutre de l'extension, visible dans Réglages > Safari > Extensions et à déclarer dans la fiche (règle 4.4, EX-HAB-04) ; prix (cahier, section 19 ; la règle 4.4 n'impose pas la gratuité).
- Principes : flou léger préventif jusqu'à l'analyse ; pause par site ; désactivée par défaut, avec une explication sur la navigation privée ; état et panneau seulement sur iOS 26.2 et plus ; « mode démonstration » qui floute toutes les images, pour montrer l'interface au reviewer sans contenu sensible (règle 1.1.4).
- Si l'option C est préférée : dans une version complète, jamais en mise à jour pendant le Ramadan. App Store Connect refuse une nouvelle version tant que la précédente n'est pas « Ready for Distribution », et les délais de revue observés vont d'une semaine à plus de 50 jours (`plateforme-ios.md`, 18.2).

**Voile Android par accessibilité.** Huit conditions :
1. traitement 100 % local ;
2. aucun compteur ni historique de détections ;
3. pas de « touche pour voir » immédiat : voile opaque aux couleurs de la charte, sans image dessous, boutons « Stop » et « Revenir à l'écran dans 10 s » ;
4. nudité seulement ;
5. Android 11 et plus ;
6. tests de batterie sur Tecno ;
7. bêta consentie qui mesure la consommation déclarée, la détresse et le signal de scrupules ;
8. validation par l'addictologue et le référent religieux, puis décision écrite qui modifie EX-AND-04 et AGENTS.md 4.1.

De préférence dans une app compagnon séparée, au nom neutre (autre paquet, autre fiche), pour isoler l'examen Play et la discrétion. Avec un VPN, il faudrait un compte Organisation sur Play, à prévoir des semaines à l'avance. Modèle MIT ou propriétaire, seuils inscrits au registre des modèles. La notification système à 24 heures reste : la discrétion ne peut pas être promise.

**Communes aux deux plateformes.**
- Jamais de flou, de masque ou de classement selon le genre ou le visage. Fixer la liste exacte des classes du modèle : exclure FACE_FEMALE, FACE_MALE et les classes « COVERED ».
- Aucun journal, aucun compteur, rien de transmis (D-12).
- Garde-fou : si l'utilisateur relève le signal « scrupules » ou dit vérifier sans cesse, l'app propose de couper l'outil plutôt que de le durcir, et renvoie vers le repérage des scrupules (cahier 7.5).
- Bouton pour afficher : le lot iOS proposait « Afficher » toujours disponible après 3 secondes, le lot Android aucun « touche pour voir » immédiat. À trancher (section 7).

### 4.3 Pistes et manques signalés par le vérificateur

1. **Filtre d'URL d'iOS 26 (`NEURLFilterManager`).** [LU] Selon Apple, il « examines all URL requests sent via WebKit and the URLSession API » : il couvrirait Safari, Chrome et les navigateurs intégrés aux apps, là où une extension échoue. Vie privée : filtre de Bloom sur l'appareil et requêtes chiffrées (PIR) vers un serveur que l'on héberge ; configuration enregistrée dans le compte développeur. C'est un blocage d'URL, pas un flou, avec un serveur et une liste à maintenir. Des requêtes chiffrées quittent l'appareil : à confronter à D-12. Piste plus pertinente que D pour les navigateurs intégrés. Sources : [Apple, URL filters](https://developer.apple.com/documentation/networkextension/url-filters) ; [Apple, NEURLFilterManager](https://developer.apple.com/documentation/networkextension/neurlfiltermanager).
2. **DNS chiffré sur iOS (`NEDNSSettingsManager`, iOS 14).** [LU] Équivalent iOS du DNS privé d'Android, avec un résolveur public de filtrage familial. L'utilisateur l'active dans Réglages ; l'entitlement Network Extension s'ajoute par la capability Xcode. Les requêtes DNS partent vers un tiers. Risque store et respect de la promesse : NON VÉRIFIÉ. Source : [Apple, NEDNSSettingsManager](https://developer.apple.com/documentation/networkextension/nednssettingsmanager).
3. **Instagram, messages privés.** [LU] Meta propose aux adultes, en option, une protection contre la nudité dans les messages privés (avril 2024). Instagram est une porte d'entrée majeure (SCI-5). Chemin dans l'app et disponibilité dans l'UE : NON VÉRIFIÉ. Source : [Meta, avril 2024](https://about.fb.com/news/2024/04/new-tools-to-help-protect-against-sextortion-and-intimate-image-abuse/).
4. **Licences.** AGPL-3.0 : code de HaramBlur, NudeNet, et Ultralytics YOLOv8 sur lequel reposent les détecteurs NudeNet v3. Incompatible avec une app fermée sans publier son code. MIT : nsfwjs, qui classe seulement l'image entière. Apache-2.0 : Marqo, Falconsai, AdamCodd. Un flou par zones demande un détecteur sous licence compatible, à entraîner ou à acheter (F14, AND-13).
5. **Biais des classifieurs, chiffres corrigés.** UnsafeBench v3 : F1 de 0,60 à 0,78 pour la catégorie Sexual selon le modèle et le type d'image, moyenne proche de 0,8 tous classificateurs confondus (et non les valeurs du préprint v1). FAccT 2024 : femmes plus souvent classées à tort. Aucun audit de nsfwjs ni de Marqo : une mesure propre est obligatoire (F15, AND-13).
6. **Ados sur iOS.** [LU] Depuis iOS 26, la Sécurité des communications et les filtres web sont actifs par défaut pour les 13 à 17 ans, quel que soit le compte. Source : [Apple Newsroom, juin 2025](https://www.apple.com/newsroom/2025/06/apple-expands-tools-to-help-parents-protect-kids-and-teens-online/).
7. **Calendrier App Store.** [LU] Pas de nouvelle version tant que la précédente n'est pas « Ready for Distribution ». Source : [App Store Connect, nouvelle version](https://developer.apple.com/help/app-store-connect/update-your-app/create-a-new-version).
8. **Discrétion.** Sur iOS, la règle 4.4 oblige à déclarer l'extension dans la fiche, et son nom apparaît dans Réglages > Safari > Extensions. Sur Android, la notification d'AOSP à 24 heures est l'argument le plus solide (AND-15).
9. **Safari 27.** [LU] Correctif des requêtes XHR d'autres origines depuis une extension ; aucune nouvelle API de blocage pour iOS. Source : [Safari 27, notes de version](https://developer.apple.com/documentation/safari-release-notes/safari-27-release-notes).
10. **Flou de fenêtre du système** (Android 12 et plus) : un voile flou sans lecture des pixels, coupé en économie de batterie avant Android 17 QPR2. Comportement avec un calque et les touches : NON VÉRIFIÉ (AND-2).
11. **Politique Play.** La règle « Device and Network Abuse » sur les apps qui interfèrent avec l'interface d'autres apps n'a pas été relue pour un calque de flou sur Instagram ou TikTok. Les pages Play sur l'accessibilité et le VPN n'affichent pas de date.
12. **Précédents Play à jour.** Covenant Eyes et Accountable2You ont été réintégrés en mars 2023 ; Victory Shield et Canopy sont en ligne (AND-6). Le dossier `sci-porno.md` D1 est périmé sur ce point.

### 4.4 Corrections proposées aux autres fichiers (non appliquées)

- `plateforme-ios.md` : section 11, écrire « aucune API pour lire l'écran sans action visible de l'utilisateur » ; section 8, couverture de `.auto` toujours non vérifiée (F7) ; sections 0 et 17, ajouter SCVideoStreamAnalyzer (26.0), `detectedTypes` (27.0) et `SFSafariExtensionManager` (26.2) ; section 18.1, navigateur intégré = 16+, apps de flou comparables = 18+.
- `plateforme-android-stack.md` : section E, noms d'hôtes DNS vérifiés, Android 9 et plus, coupure en cas de résolveur injoignable, apps qui contournent, réglage réservé au propriétaire de l'appareil ; sections E et A2, capture par accessibilité, calques de confiance, précédent HaramBlur, Protection avancée d'Android 17, MediaProjection inutilisable ; sections A3 et D, Android Go (section 5).
- `sci-porno.md` : D1, précédents Play à jour ; D2, renvoyer vers ce rapport et ajouter Fernandez et al. (2021) et FAccT 2024.
- `islam-psycho.md`, table L, ligne sur le regard : responsabilité de celui qui regarde, symétrique ; ne justifie pas un flou des femmes ; avis divergents sur les images habillées regardées sans désir.
- Cahier 7.5 : sur Android, le filtre est un guide en plusieurs étapes ; ajouter « ni Instagram, ni TikTok, ni les navigateurs intégrés aux apps » et « nudité ou contenus sexuels seulement, jamais selon le genre ». Cahier 6.8 : condition « Android 9 et plus » pour le DNS. Cahier 22 : ajouter « Flou de la nudité », reporté ; la ligne « Accessibilité Android (niveau Strict), V1.1 » ne doit pas devenir une porte d'entrée implicite pour un flou.
- `decisions.md` : une décision « Flou de la nudité : reporté », avec la règle « jamais selon le genre ou le visage ». AGENTS.md 4.1 : « aucune extension Safari ni entitlement SensitiveContentAnalysis en V1 ». `architecture.md` 3.2 : une future extension Safari est une nouvelle cible, sans Family Controls, qui partage l'App Group.

---

## 5. À traiter maintenant, hors flou

> Cette section ne dépend pas de la décision sur le flou. Elle touche le verrou Android de la V1 et la classification d'âge.

### 5.1 Le bouclier Android ne s'affiche pas sur les téléphones à faible mémoire (AND-14)

**Ce qui est vérifié.**
- [LU] Changements de comportement d'Android 10 : « Apps running on Android 10 (Go edition) devices cannot receive the SYSTEM_ALERT_WINDOW permission ». `canDrawOverlays()` renvoie toujours `false` et la demande d'autorisation est refusée. Seule exception : une app qui avait l'autorisation avant la mise à jour depuis Android 9.
- [LU] Code AOSP actuel (branche main, `AppOpsManager.java`) : `getSystemAlertWindowDefault()` renvoie `MODE_IGNORED` sur tout appareil à faible mémoire (`isLowRamDeviceStatic`) qui n'est pas une TV, avec le commentaire « system alert window is disable on low ram phones starting from Q ». La règle n'a donc pas disparu du code, et elle vise tous les téléphones à faible mémoire, pas seulement l'édition Go d'Android 10.
- Conséquence : le bouclier par calque de la V1 et la bulle Stop (EX-AND-01) ne s'afficheront pas sur ces téléphones.

**Ce qui n'est pas vérifié.**
- Le comportement réel des éditions Go d'Android 11 à 16 : seul le code de la branche main a été lu, aucune version publiée n'a été testée sur un appareil. NON VÉRIFIÉ.
- La part des modèles Go ou à faible mémoire chez Tecno et itel, et dans le public visé (Maghreb, Afrique de l'Ouest). NON VÉRIFIÉ.
- Si le Tecno de test est une édition Go. NON VÉRIFIÉ.
- La notification plein écran comme repli : Play la réserverait aux appels et aux alarmes depuis Android 14 (NON VÉRIFIÉ dans cette session). Elle n'est pas une issue à prévoir.

**Actions proposées au décideur.**
1. Cette semaine, vérifier si le Tecno de test est une édition Go ; sinon, en emprunter une.
2. Détecter `ActivityManager.isLowRamDevice()` au premier lancement.
3. Le dire honnêtement à l'accueil, avant toute promesse de verrou (texte à écrire, en [BROUILLON]).
4. Décider : exclure ces appareils, ou les servir en mode dégradé (notifications seulement ; `risques.md` R6 cite fenêtres, mosaïque, Stop par notification, sans verrou).
5. Ajouter un appareil Go aux tests d'EX-AND-01 (aujourd'hui Samsung, Xiaomi, Tecno, Pixel).
6. Reporter le risque dans `plateforme-android-stack.md` (A3 et D) et dans le cahier (6.8, EX-AND-01). Le point est déjà repris dans `risques.md`, R6.

Sources : [Android 10, changements de comportement](https://developer.android.com/about/versions/10/behavior-changes-all) ; [AOSP, AppOpsManager.java](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/core/java/android/app/AppOpsManager.java).

### 5.2 Classification d'âge : renvoi vers D-3

- [LU] Le barème actuel d'App Store Connect classe 18+ « Frequent alcohol, tobacco, or drug use or references ». Il classe 16+ l'accès web non restreint, et 18+ la nudité ou le contenu sexuel fréquents.
- D-3 vise une classification 16+ sur les deux stores. Les modules 7.3 (Cigarette, chicha, vape) et 7.4 (Alcool) pourraient suffire à classer l'app 18+, indépendamment du flou.
- NON VÉRIFIÉ : si les références de Deen4parents comptent comme « fréquentes » au sens d'Apple. La classification sur Google Play n'a pas été étudiée.
- Action proposée : remplir le questionnaire d'âge d'App Store Connect avant l'échéance de D-3 (18 décembre). D-3 prévoit déjà que la note d'Apple prime si elle est plus élevée.

Source : [App Store Connect, valeurs de classification d'âge](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/).

### 5.3 Guide DNS déjà prévu en V1 (cahier 6.8) : trois faits vérifiés

- Le DNS privé n'existe qu'à partir d'Android 9 ; l'app vise Android 8 : masquer la carte en dessous (AND-11).
- Un résolveur injoignable prive de toute résolution DNS : le guide doit dire comment revenir à « Automatique ».
- Noms d'hôtes vérifiés : `adult-filter-dns.cleanbrowsing.org` (impose SafeSearch, niveau gratuit bridé) ou `family.cloudflare-dns.com` (SafeSearch non documenté).

---

## 6. Constats détaillés

Chaque constat donne la version contrôlée. « Contrôle » indique le verdict du vérificateur et ce qu'il a changé.

### 6.1 iOS

### F1. SensitiveContentAnalysis n'analyse que les médias que l'app lui passe
- **Constat.** [LU] SCA analyse une image (CGImage ou fichier) ou un fichier vidéo que l'app lui donne (iOS 17 et plus), et un flux vidéo d'appel (SCVideoStreamAnalyzer, iOS 26.0). Depuis iOS 27.0, `detectedTypes` distingue `sexuallyExplicit` et `goreOrViolence`. Si ni l'avertissement pour adultes ni la Sécurité des communications n'est actif, `analysisPolicy` vaut `disabled` et l'initialiseur du flux lève une erreur. Une page de test (QR code, profil, redémarrage) permet de tester sans contenu sensible.
- **Contrôle : confirmé.** Depuis iOS 26, la Sécurité des communications est active par défaut pour les 13 à 17 ans : pour les 16 et 17 ans, `analysisPolicy` n'est donc probablement pas `disabled`. **Sources :** [SCA](https://developer.apple.com/documentation/sensitivecontentanalysis) ; [Détecter la nudité](https://developer.apple.com/documentation/sensitivecontentanalysis/detecting-nudity-in-media-and-providing-intervention-options) ; [SCVideoStreamAnalyzer](https://developer.apple.com/documentation/sensitivecontentanalysis/scvideostreamanalyzer) ; [init](https://developer.apple.com/documentation/sensitivecontentanalysis/scvideostreamanalyzer/init(participantuuid:streamdirection:)) ; [detectedTypes](https://developer.apple.com/documentation/sensitivecontentanalysis/scsensitivityanalysis/detectedtypes) ; [ContentType](https://developer.apple.com/documentation/sensitivecontentanalysis/scsensitivityanalysis/contenttype) ; [Test](https://developer.apple.com/documentation/sensitivecontentanalysis/testing-your-app-s-response-to-sensitive-media) ; [Apple Newsroom, juin 2025](https://www.apple.com/newsroom/2025/06/apple-expands-tools-to-help-parents-protect-kids-and-teens-online/).

### F2. L'entitlement SCA est en libre-service
- **Constat.** [LU] Tout membre d'une équipe payante ajoute `com.apple.developer.sensitivecontentanalysis.client` par la capability Xcode, après signature du contrat. Refusé aux comptes Enterprise et gratuits. Sans lui, le framework ne renvoie aucun résultat positif. Aucune demande à déposer.
- **Contrôle : confirmé.** **Sources :** [Entitlement](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.sensitivecontentanalysis.client) ; [Détecter la nudité](https://developer.apple.com/documentation/sensitivecontentanalysis/detecting-nudity-in-media-and-providing-intervention-options).

### F3. Aucun flou possible dans les apps tierces sur iOS
- **Constat.** [LU] SCA ne voit que ce que l'app lui passe : rien de ce qu'affichent Instagram, TikTok ou Safari. iOS n'offre aucune API pour lire l'écran sans action visible de l'utilisateur (F21). Le contrat interdit de faire sortir de l'appareil le résultat d'une analyse (DPLA, 3.3.3 N).
- **Contrôle : corrigé.** Le constat initial disait que le contrat « réserve » SCA aux médias envoyés et reçus dans l'app. C'est une définition, pas une clause d'usage. La doc d'Apple vise plus large (« externally sourced images or video »). L'impossibilité vient de l'absence d'accès au contenu des autres apps, pas du contrat. **Sources :** [DPLA](https://developer.apple.com/programs/apple-developer-program-license-agreement/) ; [SCA](https://developer.apple.com/documentation/sensitivecontentanalysis) ; [Détecter la nudité](https://developer.apple.com/documentation/sensitivecontentanalysis/detecting-nudity-in-media-and-providing-intervention-options).

### F4. Deen4parents n'a pas d'usage évident de SCA aujourd'hui
- **Constat.** [LU] Le cercle ne transporte que du texte chiffré (cahier 16.2). Ajouter SCA seulement pour lire l'état du réglage s'écarterait de l'usage prévu des API (règle 2.5.1, mise à jour du 16/10/2026). C'est une interprétation : aucun refus documenté.
- **Contrôle : confirmé.** Si le cercle acceptait un jour des images, SCA deviendrait un usage prévu par Apple. **Sources :** [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) ; [DPLA](https://developer.apple.com/programs/apple-developer-program-license-agreement/) ; [SCA](https://developer.apple.com/documentation/sensitivecontentanalysis).

### F5. L'état du réglage ne se lit qu'indirectement, et la doc se contredit
- **Constat.** [LU] Seul l'entitlement permet de déduire l'état (`analysisPolicy` différent de `disabled`). Aucun lien profond documenté vers le panneau : `openSettingsURLString` n'ouvre que la page de l'app ; `App-Prefs:` et `prefs:root` ne sont pas publics et exposent à un refus. La doc se contredit sur le sens de `simpleInterventions` et `descriptiveInterventions`.
- **Contrôle : confirmé.** La page `disabled` mentionne un interrupteur « Sensitive Content Warnings » dans les réglages de l'app : il apparaîtrait dans Réglages > Deen4parents, visible sur un téléphone partagé. Forum 691712 non lu (anti-robot). **Sources :** [SCSensitivityAnalysisPolicy](https://developer.apple.com/documentation/sensitivecontentanalysis/scsensitivityanalysispolicy) ; [analysisPolicy](https://developer.apple.com/documentation/sensitivecontentanalysis/scsensitivityanalyzer/analysispolicy) ; [disabled](https://developer.apple.com/documentation/sensitivecontentanalysis/scsensitivityanalysispolicy/disabled) ; [openSettingsURLString](https://developer.apple.com/documentation/uikit/uiapplication/opensettingsurlstring) ; [Forum 100471](https://developer.apple.com/forums/thread/100471) ; [Forum 691712](https://developer.apple.com/forums/thread/691712) (non lu).

### F6. Le réglage d'Apple vers lequel guider
- **Constat.** [LU] « Avertissements relatifs au contenu sensible » (Réglages > Confidentialité et sécurité), iOS 17 et plus, activé par l'utilisateur. Il floute la nudité possible dans Messages, AirDrop, les affiches de contact, FaceTime, les albums partagés, le sélecteur de photos de certaines apps et l'Apple Watch jumelée. Violence : iOS 27, pas en appel FaceTime en direct. Ni Safari, ni les fils d'Instagram ou de TikTok, sauf adoption du framework (aucune liste publique). Apple ne reçoit aucune indication.
- **Contrôle : confirmé** (fiches en-us du 14/09/2026, fr-fr du 29/09/2026). Ajouts : actif pour toutes les apps prises en charge, avec gestion app par app ; le bouton Signaler envoie le contenu à Apple. Article MacObserver non lu (403). **Sources :** [Apple 105071 en-us](https://support.apple.com/en-us/105071) ; [Apple 105071 fr-fr](https://support.apple.com/fr-fr/105071) ; [MacObserver](https://www.macobserver.com/news/ios-27-communication-safety-gore-warnings-four-operating-systems/) (non lu).

### F7. Le filtre « Limiter les sites pour adultes » : couverture non documentée
- **Constat.** [LU] `webContent` en `.auto` (iOS 15) : « The system blocks adult content », sans détail. Actif par défaut pour les moins de 18 ans (assistance 105121, 26/10/2026 ; l'âge varie selon le pays d'après le guide de sécurité des enfants). [SECONDAIRE] SlashGear : blocage aussi dans Chrome et en navigation privée ; 9to5Mac (2018) disait l'inverse. Navigateurs intégrés (WKWebView) : NON VÉRIFIÉ.
- **Contrôle : confirmé.** Le test sur appareil reste indispensable. Complément du 6 décembre : le filtre est codé dans WebKit et ne juge que les pages et les cadres, jamais les images (section 9.1, point 6). **Sources :** [FilterPolicy](https://developer.apple.com/documentation/managedsettings/webcontentsettings/filterpolicy) ; [Apple 105121](https://support.apple.com/en-us/105121) ; [Guide de sécurité des enfants](https://support.apple.com/guide/child-safety/jymj24zqwaek/web) ; [SlashGear](https://www.slashgear.com/1664851/how-to-block-websites-iphone-safari-chrome) ; [9to5Mac, 2018](https://9to5mac.com/2018/01/09/limit-adult-content-block-private-browsing-safari-iphone-ipad/).

### F8. Une extension web Safari est possible, avec des contraintes
- **Constat.** [LU] iOS 15 et plus ; manifeste v3 ; arrière-plan non persistant ; `webRequest` non pris en charge ; les scripts de contenu ne parlent pas au code natif ; l'app ne peut pas écrire au JavaScript (partage par App Group). L'utilisateur active l'extension ; le contrat interdit d'automatiser cette activation (annexe 7).
- **Contrôle : confirmé.** L'état se lit par `getStateOfExtension(withIdentifier:completionHandler:)` (iOS 26.2). `openExtensionsSettings` date d'iOS 26.2 et échoue si l'app n'est pas au premier plan. Avant 26.2, aucune vérification possible. **Sources :** [Extensions web Safari](https://developer.apple.com/documentation/safariservices/safari-web-extensions) ; [Compatibilité](https://developer.apple.com/documentation/safariservices/assessing-your-safari-web-extension-s-browser-compatibility) ; [Messages](https://developer.apple.com/documentation/safariservices/messaging-between-the-app-and-javascript-in-a-safari-web-extension) ; [Optimisation](https://developer.apple.com/documentation/safariservices/optimizing-your-web-extension-for-safari) ; [SFSafariExtensionManager](https://developer.apple.com/documentation/safariservices/sfsafariextensionmanager) ; [openExtensionsSettings](https://developer.apple.com/documentation/safariservices/sfsafarisettings/openextensionssettings(foridentifiers:completionhandler:)) ; [DPLA](https://developer.apple.com/programs/apple-developer-program-license-agreement/).

### F9. Navigation privée
- **Constat.** [LU] Depuis Safari 17, les extensions qui lisent les pages sont désactivées par défaut en navigation privée ; un interrupteur les autorise. [SECONDAIRE] Les bloqueurs de contenu restent actifs par défaut.
- **Contrôle : confirmé.** Argument pour un bloqueur (option C) face à une extension de flou (option D). **Sources :** [WebKit, Private Browsing 2.0](https://webkit.org/blog/14445/private-browsing-2-0/) ; [Gadget Hacks](https://ios.gadgethacks.com/how-to/safaris-private-browsing-mode-just-made-your-private-tabs-way-more-private-ios-17-0385430/).

### F10. Une extension ne couvre que Safari
- **Constat.** [LU] SFSafariViewController prend en charge le blocage de contenu ; les WKWebView des apps non (bug WebKit 190961, WONTFIX). Chrome et Firefox sur iOS n'ont pas d'extensions.
- **Contrôle : confirmé.** Navigateur Orion non vérifié. Moteurs alternatifs autorisés dans l'UE depuis iOS 17.4 : aucun cas d'extension confirmé (NON VÉRIFIÉ). **Sources :** [SFSafariViewController](https://developer.apple.com/documentation/safariservices/sfsafariviewcontroller) ; [WebKit 190961](https://bugs.webkit.org/show_bug.cgi?id=190961) ; [Mozilla, Firefox iOS](https://support.mozilla.org/en-US/kb/add-ons-firefox-ios) ; [Mozilla, question 1520694](https://support.mozilla.org/questions/1520694) ; [DeniedPixels](https://apps.apple.com/us/app/deniedpixels/id6761439350).

### F11. Accès aux pixels des images d'autres origines
- **Constat.** [LU] Une image d'une autre origine dessinée dans un canvas le « contamine » : `getImageData` échoue. Le contournement passe par l'arrière-plan de l'extension.
- **Contrôle : corrigé.** Le risque était surestimé. Un ingénieur Apple (fil 654839, 2020) : les requêtes CORS sont permises en arrière-plan si les domaines figurent dans les permissions. Les échecs de 2022 et 2023 touchent le service worker du manifeste v3 (contournement : scripts d'arrière-plan classiques). Safari 27 corrige les XHR d'autres origines. Fil 775294 non lu (429). Le prototype reste nécessaire, surtout pour la vidéo. **Sources :** [Forum 654839](https://developer.apple.com/forums/thread/654839) ; [Forum 775294](https://developer.apple.com/forums/thread/775294) (non lu) ; [Mozilla 1318565](https://bugzilla.mozilla.org/show_bug.cgi?id=1318565) ; [Safari 27](https://developer.apple.com/documentation/safari-release-notes/safari-27-release-notes).

### F12. Mémoire et performance
- **Constat.** [SECONDAIRE] Sur iOS 26.2, une page Safari plante vers 100 Mo (iPhone SE 3) ou 200 Mo (iPad 8), sans exception interceptable ; `runtime.sendMessage` est limité à 64 Mo. [LU] Le gestionnaire natif d'une extension a 80 Mo depuis iOS 15.1. WebKit 304810 : modèles ONNX en échec sur iOS 26. Apple ne publie aucune limite.
- **Contrôle : corrigé.** La limite de 6 Mo (iOS 15.0) était périmée. Le ticket tfjs 8733 (fermé le 24/11/2026 pour inactivité) décrit des images vidéo mal orientées en WebGPU sur iOS 26, pas des modèles en échec : il touche l'échantillonnage vidéo. Ticket onnxruntime 26480 non lu (404) : NON VÉRIFIÉ. **Sources :** [Lapcat Software, 2026](https://lapcatsoftware.com/articles/2026/1/7.html) ; [Forum 687642](https://developer.apple.com/forums/thread/687642) ; [WebKit 304810](https://bugs.webkit.org/show_bug.cgi?id=304810) ; [tfjs 8733](https://github.com/tensorflow/tfjs/issues/8733) ; [onnxruntime 26480](https://github.com/microsoft/onnxruntime/issues/26480) (non lu).

### F13. Ce que font les produits existants sur iOS
- **Constat.** [LU] Fiches App Store du 4/12/2026. Aucun produit ne filtre l'intérieur des apps natives. HaramBlur iOS est un navigateur intégré (Core ML, 16+, iOS 16 et plus, 4,2 sur 13 notes, historique de navigation lié à l'utilisateur). PixelBlocker (18+, 239,2 Mo, iOS 17, aussi un navigateur) et DeniedPixels (18+, 4,7 sur 45 notes, « Données non collectées », 174,7 Mo, iOS 17) sont de vraies extensions Safari avec modèle local, gratuites avec achats intégrés. Canopy passe par un VPN et un profil MDM.
- **Contrôle : confirmé.** Fiche Chrome de SafeGaze non chargée : le renvoi vers le navigateur Kahf reste NON VÉRIFIÉ. **Sources :** [HaramBlur iOS](https://apps.apple.com/gb/app/id6741595731) ; [PixelBlocker](https://apps.apple.com/ge/app/pixelblocker/id6771509410) ; [DeniedPixels](https://apps.apple.com/us/app/deniedpixels/id6761439350) ; [SafeGaze](https://chromewebstore.google.com/detail/safegaze-browser-extensio/aaddkkmpkpcnchdggomfaehpagbekalb) (non lu) ; [TechLockdown](https://www.techlockdown.com/articles/canopy-parental-control-iphone-review) ; [Canopy](https://support.canopy.us/portal/en/kb/articles/canopy-with-other-vpn).

### F14. Licences du code et des modèles
- **Constat.** [LU] HaramBlur : AGPL-3.0, Human et nsfwjs, option « flouter un genre choisi » par inférence du genre à partir du visage. nsfwjs : MIT, 3,5 Mo, 224 px, 90 à 93 % annoncés, 5 classes dont « Sexy ». Marqo : Apache-2.0, 5,6 M de paramètres, 384 px, 98,56 % sur un jeu propriétaire (test de 20 000 images). Falconsai et AdamCodd : Apache-2.0, environ 86 M de paramètres, trop lourds. Chiffres autodéclarés. [SECONDAIRE] Précédent du retrait de VLC en 2011.
- **Contrôle : confirmé.** Ne pas reprendre la fonction de flou par genre. **Sources :** [HaramBlur](https://github.com/alganzory/HaramBlur) ; [nsfwjs](https://github.com/infinitered/nsfwjs) ; [Marqo](https://huggingface.co/Marqo/nsfw-image-detection-384) ; [Falconsai](https://huggingface.co/Falconsai/nsfw_image_detection) ; [AdamCodd](https://huggingface.co/AdamCodd/vit-base-nsfw-detector) ; [Engadget, 2011](https://www.engadget.com/2011-01-09-the-gpl-the-app-store-and-you.html).

### F15. Biais des classifieurs
- **Constat.** [LU] Audit de trois classifieurs (FAccT 2024) : les femmes sont plus souvent classées à tort NSFW, même dans la vie quotidienne, de même que les peaux claires et les plus jeunes. Sur des œuvres d'art (Riccio et al., ECCV 2024) : 21,5 à 47,9 % de faux positifs. Rien sur les vêtements couvrants, le hijab ou les peaux foncées dans ce contexte.
- **Contrôle : confirmé.** Les classifieurs audités servent à filtrer des jeux de données ; ni nsfwjs ni Marqo n'ont été audités. Le biais est transposé par analogie. **Sources :** [FAccT 2024](https://facctconference.org/static/papers24/facct24-78.pdf) ; [arXiv 2409.17156](https://arxiv.org/abs/2409.17156).

### F16. Le flou réduit-il la consommation ? On ne sait pas
- **Constat.** [LU] Aucun essai randomisé sur un flou ou un avertissement de nudité chez l'adulte (recherche non exhaustive). Filtrage sans effet protecteur mesurable chez les adolescents. Sur des images violentes : 26,09 % de ressenti négatif en moins avec un flou complet, mais 6,54 % seulement des participants reconnaissent alors le sujet ; 107 participants, ressenti autodéclaré, sans mesure du comportement.
- **Contrôle : confirmé.** **Sources :** [Przybylski et Nash, 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6101267/) ; [arXiv 2307.10334](https://arxiv.org/abs/2307.10334) ; [Children's Commissioner, 2023](https://www.childrenscommissioner.gov.uk/resource/a-lot-of-it-is-actually-just-abuse-young-people-and-pornography/).

### F17. Règles d'Apple pour une extension de flou
- **Constat.** [LU] Règle 4.4 : extension décrite dans le texte de la fiche ; ni marketing, ni publicité, ni achat dans l'extension. 4.4.2 : pas plus de sites que nécessaire. Annexe 7 du DPLA : but unique, pas de regroupement avec une app au but différent. Règles 2.5.1, 2.5.16, 1.1.4 (aucune nudité dans l'app ni les captures), 2.3.6. Barème : 16+ pour l'accès web non restreint, 18+ pour la nudité fréquente. Les deux extensions comparables sont 18+.
- **Contrôle : corrigé.** La règle n'impose pas la gratuité : elle interdit les achats dans l'extension, pas un abonnement de l'app hôte. La déclaration dans la fiche heurte le cahier 7.5 : il faut un libellé neutre. L'annexe 7 vise aussi un bloqueur de contenu (option C). **Sources :** [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) ; [DPLA](https://developer.apple.com/programs/apple-developer-program-license-agreement/) ; [Classification d'âge](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/) ; [PixelBlocker](https://apps.apple.com/ge/app/pixelblocker/id6771509410) ; [DeniedPixels](https://apps.apple.com/us/app/deniedpixels/id6761439350).

### F18. Vie privée
- **Constat.** [LU] Un traitement fait seulement sur l'appareil n'est pas une « collecte » : « Données non collectées » reste possible. L'accès à tous les sites (`<all_urls>`) affiche une autorisation intimidante ; Apple conseille de l'éviter. Tout garder sur l'appareil, sans journal, s'accorde avec D-12.
- **Contrôle : confirmé.** Depuis Safari 17, l'accès accordé à un site vaut pour tous les profils et la navigation privée. **Sources :** [App Privacy Details](https://developer.apple.com/app-store/app-privacy-details/) ; [Permissions des extensions](https://developer.apple.com/documentation/safariservices/managing-safari-web-extension-permissions).

### F19. Variante sans IA : un bloqueur de contenu Safari
- **Constat.** [LU] Des règles JSON bloquent les ressources `image` et `media`, sauf sur une liste de sites. Le bloqueur ne connaît ni l'historique ni les sites visités. L'app lit son état et recharge ses règles (`SFContentBlockerManager`). Pas d'horaire natif.
- **Contrôle : confirmé.** Recharger depuis l'extension Monitor : NON VÉRIFIÉ. Images `data:` ou `blob:`, canvas et vidéo en flux adaptatif probablement non couverts (NON VÉRIFIÉ). Une règle `css-display-none` serait un complément à tester. **Sources :** [Créer un bloqueur](https://developer.apple.com/documentation/safariservices/creating-a-content-blocker) ; [SFContentBlockerManager](https://developer.apple.com/documentation/safariservices/sfcontentblockermanager) ; [getStateOfContentBlocker](https://developer.apple.com/documentation/safariservices/sfcontentblockermanager/getstateofcontentblocker(withidentifier:completionhandler:)) ; [SFSafariViewController](https://developer.apple.com/documentation/safariservices/sfsafariviewcontroller).

### F20. Intégration à Expo
- **Constat.** [LU] Une extension Safari est une cible iOS à part, avec son bundle ID, sans Family Controls ni approbation. `expo-apple-targets` propose les types `safari` et `content-blocker`, avec l'avertissement « I haven't tested all of these and they may not work ».
- **Contrôle : confirmé.** L'empaquetage par App Store Connect crée sa propre fiche d'app : hors sujet pour Deen4parents. Cohabitation avec react-native-device-activity : NON VÉRIFIÉ. **Sources :** [expo-apple-targets](https://github.com/EvanBacon/expo-apple-targets) ; [@kingstinct/expo-apple-targets](https://www.npmjs.com/package/@kingstinct/expo-apple-targets) ; [Empaquetage](https://developer.apple.com/documentation/safariservices/packaging-and-distributing-safari-web-extensions-with-app-store-connect) ; [Family Controls](https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement).

### F21. Pistes écartées : ReplayKit, VPN, MDM
- **Constat.** [SECONDAIRE] Une extension de diffusion ReplayKit reçoit l'écran, mais l'utilisateur la lance lui-même, un indicateur reste visible, la mémoire plafonne vers 50 Mo (témoignages de 2020) et elle ne superpose rien. [LU] Règle 2.5.14 : consentement et indication visible. Le VPN est exclu en V1 (AGENTS.md 4.1).
- **Contrôle : confirmé.** Le filtre d'URL d'iOS 26 n'est ni un VPN ni un MDM (4.3). **Sources :** [Forum 651367](https://developer.apple.com/forums/thread/651367) ; [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/).

### 6.2 Android

### AND-1. MediaProjection : irréaliste pour un flou permanent
- **Constat.** [LU] Consentement avant chaque session ; jeton à usage unique ; depuis Android 15 QPR1, puce visible et arrêt au verrouillage ; service de type mediaProjection.
- **Contrôle : corrigé.** La liste Play des usages est « non-exhaustive » : notre cas serait jugé au cas par cas, pas interdit. L'arrêt au verrouillage ne vaut que sur Android 15 QPR1 et plus. La conclusion tient pour des raisons d'expérience (une autorisation à chaque déverrouillage, puce rouge). Coût en batterie non sourcé. **Sources :** [Android, MediaProjection](https://developer.android.com/media/grow/media-projection) ; [Play, types de service](https://support.google.com/googleplay/android-developer/answer/13392821?hl=en).

### AND-2. Un simple calque ne voit pas l'écran
- **Constat.** [LU] Android 12 bloque les touches qui traversent un calque `TYPE_APPLICATION_OVERLAY`. Passent : fenêtres de confiance (accessibilité, saisie, assistant), fenêtres invisibles, calques d'opacité cumulée au plus 0,8. Un calque ne bloque les touches que dans sa zone.
- **Contrôle : corrigé.** Le vrai verrou est la vue : un calque ignore le contenu de l'écran ; il faut l'accessibilité ou MediaProjection pour détecter. Flou de fenêtre du système (Android 12 et plus) : NON VÉRIFIÉ. **Sources :** [Android 12, touches non fiables](https://developer.android.com/about/versions/12/behavior-changes-all#untrusted-touch-events) ; [AOSP, flou de fenêtre](https://source.android.com/docs/core/display/window-blurs).

### AND-3. La voie réelle : l'accessibilité, à partir d'Android 11
- **Constat.** [LU] `takeScreenshot` (API 30), `takeScreenshotOfWindow` (API 34), capacité `canTakeScreenshot`, usage prévu pour la compréhension de l'écran par apprentissage automatique. [LU] Code AOSP : 333 ms au minimum entre deux captures, soit 3 par seconde au plus. Cela explique le délai de 1 à 2 s de HaramBlur et limite le flou des vidéos.
- **Contrôle : corrigé** (les 333 ms, cités de mémoire, sont maintenant vérifiés). Sur Android 8 à 10, l'accessibilité lit l'arbre des vues (URL, textes), mais ne détecte pas une image nue. **Sources :** [AccessibilityService](https://developer.android.com/reference/android/accessibilityservice/AccessibilityService) ; [AOSP, AccessibilityService.java](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/core/java/android/accessibilityservice/AccessibilityService.java) ; [AOSP, AbstractAccessibilityServiceConnection.java](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/services/accessibility/java/com/android/server/accessibility/AbstractAccessibilityServiceConnection.java).

### AND-4. Politique Play sur l'accessibilité
- **Constat.** [LU] Une app de bien-être n'est pas un outil d'accessibilité. Il faut une divulgation dans l'app elle-même, un consentement actif, un formulaire et une vidéo. Actions autonomes interdites ; automatisation à règles fixes permise. Rien sur le contrôle parental ou le filtrage.
- **Contrôle : confirmé.** La page n'affiche aucune date de mise à jour. **Sources :** [Play, accessibilité](https://support.google.com/googleplay/android-developer/answer/10964491?hl=en).

### AND-5. Précédent : HaramBlur sur Google Play
- **Constat.** [LU] Fiche du 4/12/2026 : 500 k téléchargements et plus, 4,8 sur 15,1 k avis, mise à jour le 24/11/2026, « No data collected », traitement local déclaré, blocage d'apps et empêchement de la désinstallation. Avis : batterie, délai de 1 à 2 s, dessins ratés. [SECONDAIRE] AppGoblin : sortie le 17/11/2025, environ 764 k installations.
- **Contrôle : corrigé.** Un an de présence montre que Play tolère ce modèle à ce jour, pas qu'il l'accepte par principe (suspensions de 2022, AND-6). L'usage de `takeScreenshot` est une déduction. **Sources :** [HaramBlur, Play](https://play.google.com/store/apps/details?id=com.haramblur) ; [AppGoblin](https://appgoblin.info/apps/com.haramblur).

### AND-6. Les autres apps du même genre sur Play
- **Constat.** [LU] BlockerX (5 M et plus, 30/11/2026) bloque des sites adultes par l'accessibilité, avec calque et VPN facultatif, et partage des données avec des tiers. Il bloque, il ne floute pas.
- **Contrôle : corrigé.** Covenant Eyes et Accountable2You, suspendus le 21/09/2022, ont été réintégrés en mars 2023. Covenant Eyes « Victory Shield » est sur Play (accessibilité, administrateur d'appareil, VPN, captures envoyées à un allié). Canopy passe par « the filters in our remote servers » : il n'est pas local, ce qui contredit D-12. [SECONDAIRE] SafetyDetectives et AirDroid (concurrent). **Sources :** [BlockerX](https://play.google.com/store/apps/details?id=io.funswitch.blocker) ; [Covenant Eyes](https://play.google.com/store/apps/details?id=com.covenanteyes.androidservice) ; [Canopy](https://play.google.com/store/apps/details?id=com.canopy.vpn.filter) ; [Christian Post](https://www.christianpost.com/news/covenant-eyes-privacy-concerns-warns-against-spying.html) ; [Baptist Press](https://www.baptistpress.com/resource-library/news/covenant-eyes-app-reinstated-in-google-play-store/) ; [SafetyDetectives](https://www.safetydetectives.com/best-parental-control/canopy/) ; [AirDroid](https://www.airdroid.com/parental-insights/canopy-vs-covenant-eyes/).

### AND-7. Android 17 et la Protection avancée
- **Constat.** [LU] Billet Google du 1er octobre 2026 : avec la Protection avancée, Android 17 réserve l'accessibilité aux outils d'accessibilité vérifiés. Mode facultatif, pour des personnes à risque : impact marginal.
- **Contrôle : corrigé.** Le billet ne dit pas que les autorisations déjà accordées sont révoquées ; seules des sources secondaires le disent. Le message « Restricted by Advanced Protection » (Android Authority, non lu) : NON VÉRIFIÉ. **Sources :** [Google, octobre 2026](https://blog.google/security/android-advanced-protection-updates/) ; [The Hacker News, mars 2026](https://thehackernews.com/2026/03/android-17-blocks-non-accessibility.html) ; [The Hacker News, octobre 2026](https://thehackernews.com/2026/10/android-17-advanced-protection-locks.html) ; [Malwarebytes](https://www.malwarebytes.com/blog/mobile/2026/03/google-cracks-down-on-android-apps-abusing-accessibility) ; [Android Authority](https://www.androidauthority.com/android-17-beta-2-advanced-protection-mode-accessibility-apps-3648860) (non lu) ; [Mode Protection avancée](https://developer.android.com/privacy-and-security/advanced-protection-mode).

### AND-8. ContentSafetyManager (API 37.2) : à surveiller
- **Constat.** [LU] Une app peut faire classer son propre contenu (autorisé, avertissement, bloqué, non classé). Le service du rôle ROLE_CONTENT_SAFETY se déclare avec `privateComputeCore`. Ce n'est pas un flou de l'écran : il ne joue que dans les apps qui adoptent l'API.
- **Contrôle : confirmé.** Une app qualifiée peut demander un rôle avec consentement : « rôle réservé au système » reste une hypothèse. Calendrier de diffusion : NON VÉRIFIÉ. **Sources :** [ContentSafetyManager](https://developer.android.com/reference/android/app/contentsafety/ContentSafetyManager) ; [ContentSafetyAppService](https://developer.android.com/reference/android/service/contentsafety/ContentSafetyAppService) ; [RoleManager](https://developer.android.com/reference/android/app/role/RoleManager#ROLE_CONTENT_SAFETY) ; [ClassifiableContent](https://developer.android.com/reference/kotlin/android/app/contentsafety/ClassifiableContent) ; [Cybernews](https://cybernews.com/security/android-content-safety-manager-api-privacy-concerns/).

### AND-9. Google Messages floute la nudité reçue
- **Constat.** [LU] Flou des images et vidéos de nudité dans Google Messages, sur l'appareil, imparfait selon Google. Adultes : désactivé par défaut ; 13 à 17 ans non supervisés : activé par défaut ; comptes supervisés : non désactivable. Chemin : Paramètres de Messages > Protection et sécurité. SafetyCore (Android 9 et plus) ne partage pas les résultats avec Google.
- **Contrôle : confirmé.** Disponibilité en France, en Belgique et au Maghreb, libellés français : NON VÉRIFIÉ. **Sources :** [Aide Google Messages](https://support.google.com/messages/answer/15724426?hl=en) ; [SafetyCore](https://support.google.com/product-documentation/answer/16001929?hl=en).

### AND-10. SafeSearch « Filtrer »
- **Constat.** [LU] Filtrer retire les résultats explicites ; Flouter est le réglage par défaut des adultes et laisse texte et liens. Verrouillage par Family Link, école, administrateur ou `forcesafesearch.google.com`. Réglages variables selon le pays.
- **Contrôle : confirmé.** Un adulte désactive Filtrer en deux gestes. Seul le DNS CleanBrowsing le verrouille dans les faits. **Sources :** [Aide SafeSearch](https://support.google.com/websearch/answer/510?hl=en) ; [CleanBrowsing](https://cleanbrowsing.org/filters/).

### AND-11. DNS privé familial
- **Constat.** [LU] Android 9 et plus seulement. `setGlobalPrivateDnsModeSpecifiedHost` (API 29) est réservé au propriétaire de l'appareil. Cloudflare : `family.cloudflare-dns.com`, SafeSearch non documenté. CleanBrowsing : `adult-filter-dns.cleanbrowsing.org` (SafeSearch imposé) ou `family-filter-dns.cleanbrowsing.org` (en plus YouTube restreint, proxys, VPN, Reddit) ; gratuit mais « throttled ». Sites web seulement ; certaines apps contournent (Firefox a un DoH facultatif).
- **Contrôle : corrigé.** Un résolveur injoignable cause une « hard error » qui prive de toute résolution DNS (et non un réseau « sans Internet »). Libellé affiché par Android : NON VÉRIFIÉ. **Sources :** [Cloudflare](https://developers.cloudflare.com/1.1.1.1/setup/) ; [CleanBrowsing](https://cleanbrowsing.org/filters/) ; [DevicePolicyManager](https://developer.android.com/reference/android/app/admin/DevicePolicyManager) ; [Google Public DNS](https://developers.google.com/speed/public-dns/docs/dns-over-tls) ; [Google, 2018](https://security.googleblog.com/2018/04/dns-over-tls-support-in-android-p.html) ; [Mozilla](https://blog.mozilla.org/en/firefox/dns-android/) ; [TechRepublic](https://www.techrepublic.com/article/how-to-enable-dns-over-tls-in-android-pie/) ; [Bayton](https://bayton.org/android/android-enterprise-faq/amapi-private-dns-management/).

### AND-12. Navigateurs Android et extensions
- **Constat.** [SECONDAIRE] Chrome sur téléphone n'accepte pas d'extensions. [LU] Firefox accepte HaramBlur : version 0.4.1, mise à jour le 20/08/2025, 2 174 utilisateurs par jour, aucun badge, permissions `<all_urls>` et `webRequest`. Samsung Internet : extensions en bêta fermée.
- **Contrôle : corrigé.** Licence contradictoire (AGPL sur GitHub, « all-rights-reserved » chez Mozilla). L'extension floute aussi les visages (Human). Le chiffre de 5 bloqueurs chez Samsung n'est pas confirmé. Edge et Yandex : non évalués. Mis à jour le 6 décembre : section 9.2. **Sources :** [Mozilla, API](https://addons.mozilla.org/api/v5/addons/addon/haramblur/) ; [Mozilla, fiche](https://addons.mozilla.org/firefox/addon/haramblur/) ; [HaramBlur](https://github.com/alganzory/HaramBlur) ; [Samsung, développeurs](https://developer.samsung.com/internet/android/extension-guide.html) ; [Samsung, aide](https://www.samsung.com/us/support/answer/ANS10010468/) ; [Android Authority](https://www.androidauthority.com/try-new-chrome-for-android-with-extensions-3569268).

### AND-13. Modèles de détection : licences et qualité
- **Constat.** [LU] NudeNet est sous AGPL-3.0, et ses détecteurs v3 reposent sur Ultralytics YOLOv8, lui aussi AGPL-3.0. nsfwjs est sous MIT mais classe l'image entière. UnsafeBench v3 (ACM CCS 2025), catégorie Sexual, F1 : images réelles, NSFW_Detector 0,783, NudeNet 0,650 ; images générées, 0,678 et 0,596. nsfwjs non testé. NudeNet renvoie aussi FACE_FEMALE, FACE_MALE et des classes « COVERED ».
- **Contrôle : corrigé.** Les chiffres de départ venaient du préprint v1. Le problème de licence est plus large qu'annoncé. **Sources :** [NudeNet](https://github.com/notAI-tech/NudeNet) ; [nsfwjs](https://github.com/infinitered/nsfwjs) ; [Ultralytics](https://github.com/ultralytics/ultralytics) ; [UnsafeBench](https://arxiv.org/abs/2405.03486) ; [UnsafeBench v3](https://arxiv.org/html/2405.03486v3).

### AND-14. Hors flou : pas de calque sur les téléphones à faible mémoire
- **Constat.** [LU] Sur Android 10 Go, et selon le code actuel sur tout téléphone à faible mémoire, l'autorisation d'afficher par-dessus les autres apps ne peut pas être accordée. Détail en section 5.1.
- **Contrôle : confirmé et renforcé** par le code AOSP actuel. Part des modèles Go chez Tecno et itel : NON VÉRIFIÉ. **Sources :** [Android 10](https://developer.android.com/about/versions/10/behavior-changes-all) ; [AOSP, AppOpsManager.java](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/core/java/android/app/AppOpsManager.java).

### AND-15. L'accessibilité casse la discrétion
- **Constat.** [LU] Le nom du service est libre : « Regard » n'a pas besoin d'y figurer. Mais le code AOSP programme une notification système 24 heures après l'activation d'un service qui n'est pas un outil d'accessibilité : « Vérifiez les paramètres d'accès » ; « [nom du service] peut afficher et contrôler votre écran. Appuyez ici pour en savoir plus. » Play exige aussi une divulgation dans l'app et dans la vidéo.
- **Contrôle : corrigé** (la déduction de départ repose maintenant sur le code). Libellés des surcouches Samsung, Xiaomi, Tecno : NON VÉRIFIÉ. **Sources :** [AOSP, PolicyWarningUIController](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/services/accessibility/java/com/android/server/accessibility/PolicyWarningUIController.java) ; [AOSP, textes français](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/core/res/res/values-fr/strings.xml) ; [Play, accessibilité](https://support.google.com/googleplay/android-developer/answer/10964491?hl=en) ; [Settings](https://developer.android.com/reference/android/provider/Settings#ACTION_ACCESSIBILITY_SETTINGS).

### 6.3 Science

### SCI-1. Aucune évaluation de l'effet des flous sur la consommation
- **Constat.** [LU] Aucune évaluation publiée de HaramBlur, de Canopy ni des avertissements d'Apple et de Google chez des adultes motivés. Seuls chiffres, de Meta (2025), sur des images reçues : 99 % gardent la protection ; plus de 40 % des images floutées restent floutées, donc près de 6 sur 10 sont ouvertes. Chiffres déclarés, sans méthode publiée.
- **Contrôle : confirmé.** Recherche complémentaire : Henry et al. (2022) jugent l'utilité des apps incertaine faute d'études ; [SECONDAIRE] l'enquête d'Ever Accountable est faite par le vendeur ; celle de la Heritage Foundation ne teste aucun logiciel. **Sources :** [Meta, juillet 2025](https://about.fb.com/news/2025/07/expanding-teen-account-protections-child-safety-features/) ; [Henry et al., 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9614626/) ; [Ever Accountable](https://ar.everaccountable.com/research/accountability-vs-blocking-study) ; [Heritage Foundation](https://www.heritage.org/big-tech/report/parents-survey-online-filters-and-blocking-software-still-only-work-sometimes) ; [Google Messages](https://support.google.com/messages/answer/15724426?hl=en) ; [Apple 105071](https://support.apple.com/en-us/105071).

### SCI-2. Les bloqueurs : une barrière de plus, pas une solution
- **Constat.** [LU] Fernandez, Kuss et Griffiths (2021) : 104 journaux d'hommes sur un forum d'abstinence. Les bloqueurs sont contournables mais créent « one extra barrier » au moment de vulnérabilité ; « useful but not sufficient » ; le soutien social compte davantage. Przybylski et Nash (2018) : chez les adolescents, le filtrage n'a pas d'effet protecteur notable.
- **Contrôle : confirmé.** Étude qualitative ; bloqueurs, pas flous ; hommes seulement. **Sources :** [Fernandez et al., 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC7889567/) ; [Przybylski et Nash, 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6101267/).

### SCI-3. Le contrôle du stimulus : présent dans les programmes, jamais mesuré seul
- **Constat.** [LU] Méta-analyse de 2025 (20 études, 2 021 participants) : TCC et ACT agissent sur l'usage, peu sur l'envie, avec un risque de biais élevé. Hands-off traite des situations à risque, sans filtre. Un psychologue de Yaqeen (2026) relie l'aménagement de l'environnement au fait de baisser le regard. Aucun essai n'isole cet ingrédient.
- **Contrôle : confirmé.** Protocoles ACT de Crosby et Twohig non relus. **Sources :** [López-Pinar et al., 2025](https://real.mtak.hu/222949/1/2006-article-p630.pdf) ; [Bőthe et al., Hands-off](https://pmc.ncbi.nlm.nih.gov/articles/PMC8987418/) ; [PubMed 40677854](https://pubmed.ncbi.nlm.nih.gov/40677854/) ; [Yaqeen, 2026](https://yaqeeninstitute.org/read/paper/lowering-the-gaze-prophetic-solutions-to-pornography-in-an-age-of-endless-temptation).

### SCI-4. Effet contraire plausible : la curiosité
- **Constat.** [LU] Jepma et al. (2012, 19 participants) : des images floues sont un moyen classique d'induire la curiosité. Hsee et Ruan (2016) : l'incertitude pousse à s'exposer à des stimuli désagréables. [RÉSUMÉ] Bushman et Stack (1996) : les avertissements augmentent l'intérêt pour la violence télévisée. [RÉSUMÉ] Bridgland et al. (2024) : les avertissements accroissent l'anxiété d'anticipation (d = 0,43), sans effet notable sur l'évitement (d = 0,06).
- **Contrôle : confirmé.** Aucune étude ne porte sur la pornographie : extrapolation à signaler. **Sources :** [Jepma et al.](https://www.frontiersin.org/journals/behavioral-neuroscience/articles/10.3389/fnbeh.2012.00005/full) ; [Hsee et Ruan](https://journals.sagepub.com/doi/10.1177/0956797616631733) ; [APS, curiosité](https://www.psychologicalscience.org/news/releases/curiosity-leads-us-to-seek-out-unpleasant-even-painful-outcomes.html) ; [Bushman et Stack](https://doi.org/10.1037/1076-898X.2.3.207) ; [Bridgland et al.](https://doi.org/10.1177/21677026231186625) ; [APS, avertissements](https://www.psychologicalscience.org/news/2023-october-content-warnings-distress.html).

### SCI-5. Risque de faux sentiment de sécurité
- **Constat.** [LU] Chaque outil couvre une petite partie de l'écran, avec retard et erreurs (F1 de 0,60 à 0,78). Children's Commissioner (2023, jeunes de 16 à 21 ans) : Twitter en tête, puis les sites pornographiques dédiés, puis Instagram et Snapchat. Promettre une protection serait trompeur.
- **Contrôle : corrigé.** Chiffres F1 de la v3. Le constat initial omettait les sites dédiés : le DNS filtrant couvre ce canal, ce qui renforce le guide DNS. **Sources :** [Children's Commissioner](https://www.childrenscommissioner.gov.uk/resource/a-lot-of-it-is-actually-just-abuse-young-people-and-pornography/) ; [UnsafeBench v3](https://arxiv.org/html/2405.03486v3) ; [HaramBlur, Play](https://play.google.com/store/apps/details?id=com.haramblur).

### SCI-6. Effet contraire plausible : les scrupules
- **Constat.** [LU] IOCDF : parmi les compulsions de scrupulosité, la confession excessive, la recherche répétée de réassurance et l'évitement des déclencheurs. Le traitement est l'exposition avec prévention de la réponse. Un outil qui promet de tout protéger, compte les images ou floute toutes les femmes risque de devenir un rituel de vérification (parcours A).
- **Contrôle : confirmé**, comme hypothèse cohérente avec le modèle du TOC, pas comme résultat d'étude. **Sources :** [IOCDF](https://iocdf.org/faith-ocd/what-is-ocd-scrupulosity) ; [Siev et al., 2017](https://works.swarthmore.edu/fac-psychology/1088) ; [Yaqeen, TOC religieux](https://yaqeeninstitute.org/read/paper/overcoming-intrusive-thoughts-and-religious-ocd-prophetic-guidance-on-moral-scrupulosity) (non relu).

### 6.4 Religion et éthique

### REL-1. Coran 24:30-31 : une responsabilité de celui qui regarde
- **Constat.** [LU] L'ordre de baisser le regard est formulé de la même façon pour les croyants (24:30) et les croyantes (24:31). La responsabilité porte sur celui qui regarde.
- **Contrôle : confirmé.** La symétrie vaut pour le regard, pas pour tout le passage. Un outil neutre quant au genre est une déduction de produit, pas un avis juridique : elle relève du référent religieux. **Sources :** [Coran 24:30-31](https://quran.com/24/30-31) ; [Yaqeen, 2026](https://yaqeeninstitute.org/read/paper/lowering-the-gaze-prophetic-solutions-to-pornography-in-an-age-of-endless-temptation).

### REL-2. Avis des savants : convergence sur la nudité, divergence sur le reste
- **Constat.** [LU] Deux réponses de SeekersGuidance (F. Rabbani ; Y. Weltch, hanafite) interdisent de regarder délibérément ce qui est interdit au regard, à l'écran aussi, et le contenu pornographique en toutes circonstances. Elles admettent une vidéo où des femmes apparaissent, sans désir ni regard sur les parties interdites. [RÉSUMÉ] Position chaféite plus stricte. IslamWeb plus restrictif.
- **Contrôle : corrigé.** C'est une convergence observée sur trois ou quatre sites, pas un consensus établi. Position chaféite : NON VÉRIFIÉ. Flouter la nudité correspond au point de convergence ; flouter toutes les femmes suit l'avis le plus strict. **Sources :** [SeekersGuidance, images](https://seekersguidance.org/answers/general-counsel/pictures-and-television/) ; [SeekersGuidance, vidéos](https://seekersguidance.org/answers/hanafi-fiqh/can-i-watch-videos-in-which-women-are-present/) ; [IslamWeb 265648](https://www.islamweb.net/en/printfatwa.php?id=265648) ; [IslamWeb 87380](https://islamweb.net/en/fatwa/87380/avoiding-use-of-the-internet-for-haram-purposes).

### REL-3. HaramBlur propose un flou par genre
- **Constat.** [LU] App Store : « Everyone, Men only, or Women only ». Extension : flou d'un genre choisi et des visages. Pour une app française, risque d'image ; exclut les utilisatrices ; contredit la symétrie de 24:30-31.
- **Contrôle : confirmé.** Absence de polémique publique : recherche limitée. **Sources :** [HaramBlur iOS](https://apps.apple.com/app/id6741595731) ; [HaramBlur](https://github.com/alganzory/HaramBlur) ; [HaramBlur, Play](https://play.google.com/store/apps/details?id=com.haramblur).

### REL-4. Un flou par genre serait aussi techniquement biaisé
- **Constat.** [LU] Gender Shades (2018) : jusqu'à 34,7 % d'erreurs chez les femmes à peau foncée, au plus 0,8 % chez les hommes à peau claire.
- **Contrôle : corrigé.** « Échouerait d'abord sur les visages maghrébins et africains » est une extrapolation : l'étude classe la peau sur l'échelle de Fitzpatrick, pas selon l'origine, et date de 2018. Point solide : classer le genre automatiquement est faillible et biaisé. Les étiquettes genrées de NudeNet feraient entrer ce biais dans un flou mal paramétré. **Sources :** [Buolamwini et Gebru, 2018](https://proceedings.mlr.press/v81/buolamwini18a.html) ; [NudeNet](https://github.com/notAI-tech/NudeNet).

### REL-5. Le discours clinique musulman repéré
- **Constat.** [LU] Yaqeen (J. Khokhar, 2026) relie le regard à la gestion de l'attention et de l'environnement, à l'ACT et à la miséricorde, sans honte, et cite des outils parmi d'autres. Aucune ressource clinique francophone équivalente trouvée.
- **Contrôle : confirmé.** Recherche en français limitée. **Sources :** [Yaqeen, 2026](https://yaqeeninstitute.org/read/paper/lowering-the-gaze-prophetic-solutions-to-pornography-in-an-age-of-endless-temptation) ; [IslamQA 171173](https://islamqa.info/fr/answers/171173).

---

## 7. Questions ouvertes

**Décisions produit**
1. Faut-il inscrire dans `decisions.md` « Flou de la nudité : reporté », avec la règle « jamais selon le genre ou le visage », pour que les agents de code ne l'ajoutent pas d'eux-mêmes ?
2. Si un guide est fait : vit-il seulement dans le module Regard (18+), ou aussi dans une page neutre dès 16 ans (D-3) ?
3. Pour un outil de flou en V2 : accepter une classification 18+, ou réserver l'outil aux 18 ans et plus ?
4. Que flouter : la nudité seulement, ou aussi le « suggestif » (classe « Sexy » de nsfwjs) ?
5. Faut-il un bouton pour afficher l'image, et avec quel délai ? Le lot iOS proposait 3 secondes, le lot Android aucun « touche pour voir » immédiat.
6. La promesse de confiance supporte-t-elle l'autorisation « accès à tous les sites » d'une extension Safari, ou des requêtes chiffrées vers un serveur (filtre d'URL d'iOS 26) ?
7. Pour Android : une app compagnon séparée, au nom neutre ?

**Validation religieuse et clinique**
8. Le référent religieux valide-t-il « nudité et contenus sexuels seulement, jamais selon le genre », et le choix de ne renvoyer qu'à Coran 24:30-31, sans le hadith dit du « premier regard » ?
9. L'addictologue valide-t-il l'absence de « touche pour voir » et de tout compteur, notamment pour le parcours A ?

**Vérifications techniques**
10. Le filtre `.auto`, déjà en V1, couvre-t-il Chrome, la navigation privée et les navigateurs intégrés sur iOS 18, 26 et 27 ? Test sur appareil prévu en semaine 1.
11. Pour les 16 et 17 ans, la Sécurité des communications masque-t-elle ou remplace-t-elle le réglage pour adultes ?
12. Instagram, TikTok, Snapchat ou WhatsApp ont-ils adopté SCA pour les médias reçus ? Aucune liste publique.
13. L'extension Monitor de Temps d'écran peut-elle recharger un bloqueur de contenu pour appliquer un horaire ?
14. `NEURLFilterManager` et `NEDNSSettingsManager` : risque store, coût d'un serveur, compatibilité avec D-12 ?
15. Google Messages : disponibilité en France, en Belgique, en Suisse et au Maghreb, et libellés français exacts ?
16. Instagram : la protection contre la nudité des messages privés est-elle activable par un adulte en France, et par quel chemin ?
17. Cloudflare 1.1.1.3 impose-t-il SafeSearch ? Sinon, CleanBrowsing reste le choix par défaut, malgré son niveau gratuit bridé.
18. ROLE_CONTENT_SAFETY est-il ouvert à une app tierce sur Play, et quand l'API 37.2 arrivera-t-elle sur les téléphones grand public ?
19. Quel coût en batterie pour un modèle local sur un Tecno d'entrée de gamme ? La fréquence maximale de capture est vérifiée : 3 par seconde.
20. Android Go : la règle vaut-elle sur les éditions 11 à 16 publiées, et combien de téléphones Go compte le public visé ? (section 5.1)
21. La règle Play « Device and Network Abuse » admet-elle un calque de flou posé sur Instagram ou TikTok ?

---

## 8. Sources

Les liens de chaque constat sont donnés en section 6, et ceux des pistes du vérificateur en section 4.3. Cette liste les regroupe par nature.

- **Apple, documentation et règles [LU]** : SensitiveContentAnalysis, Safari Web Extensions, SFContentBlockerManager, ManagedSettings, Network Extension, App Review Guidelines (16/10/2026), DPLA, App Store Connect, assistance 105071 et 105121, Apple Newsroom (juin 2025), notes de Safari 27, blog WebKit.
- **Android et Google [LU]** : référence Android (AccessibilityService, MediaProjection, ContentSafetyManager, DevicePolicyManager, changements d'Android 10 et 12), code AOSP (branche main), politiques Play (accessibilité, types de service), aide Google Messages, SafeSearch, SafetyCore, Google Public DNS, billet Google d'octobre 2026.
- **Fiches des stores, lues le 4/12/2026 [LU]** : HaramBlur (App Store, Play, Mozilla), PixelBlocker, DeniedPixels, BlockerX, Covenant Eyes, Canopy.
- **Code et modèles [LU]** : dépôts GitHub de HaramBlur, nsfwjs, NudeNet, Ultralytics, expo-apple-targets ; fiches Hugging Face de Marqo, Falconsai, AdamCodd.
- **Science [LU]** : FAccT 2024, UnsafeBench v3, Riccio et al. (ECCV 2024), arXiv 2307.10334, Przybylski et Nash (2018), Fernandez et al. (2021), López-Pinar et al. (2025), Jepma et al. (2012), Hsee et Ruan (2016), Gender Shades (2018), IOCDF, Children's Commissioner (2023), Meta (2024, 2025).
- **Science [RÉSUMÉ]** : Bushman et Stack (1996), Bridgland et al. (2024), position chaféite citant Ramli.
- **Religion [LU]** : quran.com (référence seulement), SeekersGuidance, IslamWeb, Yaqeen Institute, IslamQA.
- **[SECONDAIRE]** : Lapcat Software, SlashGear, 9to5Mac, Gadget Hacks, TechLockdown, Engadget, AppGoblin, The Hacker News, Malwarebytes, Cybernews, TechRepublic, Bayton, Christian Post, Baptist Press, SafetyDetectives, AirDroid (concurrent), Ever Accountable (vendeur), Heritage Foundation.
- **Non lues (NON VÉRIFIÉ)** : forums Apple 691712 (anti-robot) et 775294 (429), ticket onnxruntime 26480 (404), fiche Chrome de SafeGaze (page vide), MacObserver (403), Android Authority sur Android 17 (403), navigateur Orion, article de Yaqeen sur le TOC religieux, protocoles ACT de Crosby et Twohig.
- **Fichiers du dossier relus pour le contrôle** : `plateforme-ios.md` (8, 9, 18.2), `sci-porno.md` (D1, D2), `cahier-des-charges.md` (2, 7.5, 16.2, 20, 22), `AGENTS.md` (4.1).

**Limites de cette recherche.**
- Les recherches de littérature (essais sur le flou, ressources cliniques francophones, polémiques) ne sont pas exhaustives.
- Aucun test sur appareil n'a été fait : tout ce qui touche à Android Go, à la mémoire des extensions et à la couverture du filtre `.auto` reste à mesurer.
- Les fiches des stores et les politiques changent vite : relire les points marqués [LU] avant de reprendre le sujet après l'Aïd.

---

## 9. Complément du 6 décembre 2026 : les extensions de navigateur

**Question du décideur.** « Et des plugins de navigateur pour flouter ou bloquer les images impudiques ? Chrome, Safari, etc. » Deux sens possibles : recommander des extensions qui existent déjà, ou faire une extension Deen4parents. Les deux sont traités.

**Méthode.** Trois lots de recherche : les extensions existantes, les navigateurs qui acceptent des extensions, et le coût d'une extension Deen4parents. Un vérificateur a ensuite contrôlé chaque lot. Même convention de traçabilité que le reste du rapport. Aucune extension n'a été installée : les réglages réels n'ont pas été vus.

### 9.1 Réponse courte

1. **Sur téléphone, une extension touche peu de monde.** Chrome n'accepte aucune extension, ni sur Android ni sur iPhone (NAV-3). Seuls Safari sur iPhone et Firefox sur Android les acceptent vraiment. Edge, Vivaldi Android et Orion les acceptent aussi, mais ils sont marginaux. En pages vues mobiles (novembre 2026), Safari et Firefox réunis pèsent environ 30 % en France, 42 % en Belgique, 18 % au Maroc, et 11 % en Algérie comme en Tunisie. La part réelle sera plus basse, et on ne peut pas la chiffrer.
2. **Sur ordinateur, c'est possible** dans Chrome, Edge, Firefox et Safari sur Mac. Mais Deen4parents est une app de téléphone, et une extension d'ordinateur ne peut pas parler à l'app sans compte ni serveur.
3. **Aucune extension existante ne respecte les règles de Deen4parents** : nudité seulement, analyse sur l'appareil, aucun compteur, aucune promesse de protection (9.3).
4. **Une extension faite par Deen4parents coûterait 17 à 26 jours** pour Chrome et Edge, et 23 à 37 jours en ajoutant Firefox et Safari sur Mac. C'est une estimation de l'agent, non vérifiée. L'attente des boutiques et l'entretien ne sont pas comptés (9.4).
5. **Rien n'est à faire avant le Ramadan.** La décision D-18 ne change pas.
6. **Un point utile pour la V1, hors flou.** Le filtre de contenu adulte d'iOS que Deen4parents pose déjà (`.auto`) est codé dans WebKit, le moteur de Safari. WebKit ne juge que les pages entières et les cadres, jamais les images d'une page autorisée. Il agit donc sans doute aussi dans Chrome sur iPhone et dans les navigateurs intégrés aux apps. C'est une déduction tirée du code : Apple ne le documente pas. Ajouté au jour 1 du prototype (`risques.md`, section 4).

### 9.2 Les navigateurs de téléphone

| Navigateur | Extensions en décembre 2026 | Part des pages vues mobiles, novembre 2026 (France, Belgique, Maroc) |
|---|---|---|
| Chrome, Android et iPhone | Non (NAV-3). Sur iPhone, le code de Chrome utilise l'API d'extensions de WebKit, mais pour une seule extension intégrée | 63 %, 51 %, 77 % |
| Safari, iPhone | Oui : extensions web depuis iOS 15, et bloqueurs de contenu | 28 %, 41 %, 18 % |
| Firefox, Android | Oui, de tout éditeur, depuis le 14 décembre 2023 | 1,7 %, 0,8 %, 0,3 % |
| Edge, Android et iPhone | Catalogue choisi par Microsoft. État exact en décembre 2026 non vérifié | marginal |
| Samsung Internet, renommé « Samsung Browser » en mars 2026 | Extensions en bêta fermée ; bloqueurs au format Adblock Plus validés par Samsung | non isolé |
| Vivaldi, Android | Extensions du Chrome Web Store depuis la version 8.2 (10 septembre 2026) | marginal |
| Orion, iPhone | Extensions Chrome et Firefox en bêta, avec des API limitées | marginal |
| Kiwi | Arrêté en janvier 2025 | — |

Les parts de StatCounter comptent des pages vues, pas des personnes. Elles mélangent Android et iPhone pour Firefox et Edge, et rangent certains navigateurs Chromium dans « Chrome ». Au Maghreb, Chrome pèse 85 à 86 % en Algérie et en Tunisie.

### 9.3 Les extensions existantes

| Famille | Exemples | Pourquoi Deen4parents ne peut pas la citer |
|---|---|---|
| Faites pour un public musulman | HaramBlur (80 000 utilisateurs sur Chrome), PordaAI, SafeGaze, NoHaram, HaramBlock, Haya Shield, PureSight | Toutes floutent aussi selon le genre, le visage ou la « awrah ». Dans le code public de HaramBlur, le réglage par défaut floute les visages de femmes (`blurFemale: true`). HaramBlur collecte aussi des données, alors que son site dit le contraire. Le code de ses versions en ligne n'est pas public |
| Génériques, avec un modèle local | NSFW Filter (Chrome et Edge sur ordinateur, GPL-3.0, gratuite), Wingman Jr. (Firefox) | Les plus proches des règles. Mais toutes deux affichent un compteur d'images bloquées. NSFW Filter est en anglais seulement. Son modèle par défaut (Marqo) signale plus souvent des femmes habillées : 7,5 % des photos de femmes seules contre 1,1 % des photos d'hommes seuls, sur 1 488 photos ordinaires (mesure d'un tiers, petit échantillon) |
| Outils de « censure » | DeniedPixels, Serenfix, PixelBlocker | Deux d'entre elles servent ouvertement une pratique fétichiste, et la troisième sans doute aussi. Ne jamais les nommer |
| Responsabilité | Covenant Eyes, Ever Accountable, Accountable2You, Truple, Canopy | Elles envoient des rapports ou des captures à un tiers, ou analysent sur un serveur |
| Bloqueurs par liste | BlockerX, BlockSite, QUITTR, Al-Hudud, BlockNSFW | Séries, statistiques, badges ou « ami qui garde la clé » |

**Option neutre sans extension.** Chrome sur ordinateur peut masquer toutes les images, sur tous les sites ou site par site (réglage « Images » des autorisations de site). Il ne fait aucun tri et ne compte rien. Chrome Android n'a pas ce réglage.

**Précaution pour un guide.** Plusieurs copies aux noms presque identiques circulent sur Firefox (« Haram Blur – AI NSFW Image Blocker », « Halal View »). Un guide qui cite un nom générique risque d'envoyer vers une copie.

### 9.4 Une extension faite par Deen4parents

- **Technique : faisable.** Un modèle local (nsfwjs, licence MIT) tourne dans un document offscreen de Chrome. Pour lire les pixels d'une image d'un autre site, l'extension doit la télécharger une seconde fois. La vidéo reste partielle. HaramBlur procède déjà ainsi, mais son code (AGPL) ne peut pas être repris. Une seule base de code (WXT) peut viser Chrome, Edge, Firefox et Safari.
- **Entretien.** TensorFlow.js, sur lequel repose nsfwjs, n'a plus de version stable depuis octobre 2024 ; Google présente LiteRT.js comme son successeur. Sur Firefox et Safari, le modèle est déchargé après une période d'inactivité et doit être rechargé.
- **Boutiques.** Le Chrome Web Store admet ce type d'extension. Il faut déclarer les données, même traitées sur l'appareil, publier une politique de confidentialité et justifier l'accès à tous les sites. L'examen prend de quelques jours à quelques semaines. Firefox exige un code source qu'il peut reconstruire, et la fiche d'Edge ne doit citer aucun autre navigateur.
- **Discrétion.** D-2 publie sur Google avec le compte personnel du décideur. Une extension déclarée « trader » afficherait son adresse et son téléphone personnels sur la fiche.
- **Lien avec l'app.** Sans compte ni serveur, aucun : ce serait un produit séparé, avec son propre nom.
- **Public.** Les avis récents de HaramBlur saluent le flou « des femmes » et des « visages non mahram ». Une extension qui floute seulement la nudité s'expose à des avis négatifs et à des demandes contraires aux règles de Deen4parents.

### 9.5 Ce qui reste au décideur, après l'Aïd

- Citer une extension dans un guide : aucune ne passe. Si le décideur le veut malgré tout, NSFW Filter est la moins éloignée, avec une mise en garde sur son compteur et sur son modèle, et une décision écrite.
- Une phrase neutre qui explique pourquoi Deen4parents ne recommande aucune extension « anti-haram », sans en nommer aucune : à décider avec les textes du module Regard.
- Une extension Deen4parents : seulement si le flou est repris (D-18), et après l'extension Safari sur iPhone, qui touche plus de monde.

### 9.6 Sources principales

- Navigateurs : [Mozilla, extensions sur Firefox Android](https://blog.mozilla.org/addons/2023/12/14/a-new-world-of-open-extensions-on-firefox-for-android-has-arrived/) [LU] ; [Android Police, mars 2026](https://www.androidpolice.com/chrome-doesnt-have-extensions-on-android-so-i-found-a-browser-that-does/) [SECONDAIRE] ; [Android Authority, Edge Android](https://www.androidauthority.com/microsoft-edge-extensions-android-3535402/) [SECONDAIRE] ; [Vivaldi 8.2](https://vivaldi.com/blog/vivaldi-on-mobile-8-2/) [LU] ; [Samsung, bloqueurs](https://developer.samsung.com/internet/android/adblockers-guide.html) [LU] ; [Kagi, Orion iOS](https://help.kagi.com/orion/browser-extensions/ios-ipados-extensions.html) [LU] ; [Apple, extensions web Safari](https://developer.apple.com/documentation/safariservices/safari-web-extensions) [LU] ; [Apple, WKWebExtension](https://developer.apple.com/documentation/webkit/wkwebextension) [LU].
- Parts de marché : StatCounter, [France](https://gs.statcounter.com/browser-market-share/mobile/france), [Belgique](https://gs.statcounter.com/browser-market-share/mobile/belgium), [Maroc](https://gs.statcounter.com/browser-market-share/mobile/morocco), [Algérie](https://gs.statcounter.com/browser-market-share/mobile/algeria), [Tunisie](https://gs.statcounter.com/browser-market-share/mobile/tunisia), [FAQ](https://gs.statcounter.com/faq) [LU].
- Filtre d'iOS : [Apple, blockedByFilter](https://developer.apple.com/documentation/managedsettings/webcontentsettings/blockedbyfilter-swift.property) [LU] ; [WebKit, NetworkResourceLoader.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/NetworkProcess/NetworkResourceLoader.cpp) [LU] ; [WebKit, ParentalControlsContentFilter.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/cocoa/ParentalControlsContentFilter.mm) [LU].
- Extensions : [HaramBlur, Chrome Web Store](https://chromewebstore.google.com/detail/haramblur-blur-haram-nsfw/pbcoegikffnadpahojjhgdladmmddeji) [LU] ; [HaramBlur, réglages par défaut du code public](https://raw.githubusercontent.com/alganzory/HaramBlur/main/src/constants.js) [LU] ; [HaramBlur, API Mozilla](https://addons.mozilla.org/api/v5/addons/addon/haramblur/) [LU] ; [NSFW Filter](https://chromewebstore.google.com/detail/nsfw-filter/kmgagnlkckiamnenbpigfaljmanlbbhh) et [son compteur](https://raw.githubusercontent.com/nsfw-filter/nsfw-filter/master/src/popup/components/Production/index.tsx) [LU] ; [Wingman Jr.](https://addons.mozilla.org/api/v5/addons/addon/wingman-jr-filter/) [LU] ; [NoHaram, mesure du modèle Marqo par genre](https://raw.githubusercontent.com/mohamedsadiqaguenaou/NoHaram/main/README.md) [LU] ; [Aide Chrome, images](https://support.google.com/chrome/answer/114662?hl=en&co=GENIE.Platform%3DDesktop) [LU].
- Extension Deen4parents : [Chrome, offscreen](https://developer.chrome.com/docs/extensions/reference/api/offscreen) [LU] ; [nsfwjs](https://github.com/infinitered/nsfwjs) [LU] ; [Google, LiteRT.js](https://developers.googleblog.com/en/litertjs-googles-high-performance-web-ai-inference/) [LU] ; [WXT](https://wxt.dev/guide/essentials/target-different-browsers.html) [LU] ; [Chrome Web Store, règles](https://developer.chrome.com/docs/webstore/program-policies/policies) [LU] ; [Chrome Web Store, vendeurs](https://developer.chrome.com/docs/webstore/program-policies/trader-verification-faq) [LU] ; [Chrome Web Store, examen](https://developer.chrome.com/docs/webstore/review-process) [LU] ; [Microsoft, publier sur Edge](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension) [LU].
