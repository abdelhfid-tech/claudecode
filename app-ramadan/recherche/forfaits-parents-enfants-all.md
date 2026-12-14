# Forfaits parents, enfants et « all » : Deen4parents et Deen4kids

- **Date** : 14 décembre 2026.
- **Statut** : proposition. Rien n'est tranché. Le porteur décide. Ce document ne change ni le dépôt de Deen4kids, ni son canevas, ni les autres fichiers de ce dépôt.
- **Demande du porteur** : « Imagine qu'on a plusieurs forfait (parents, enfants, all) propose une approche / Propose la meilleure approche. » Avant : « Imagine 3 abonnements différents (kids, parents, family) ». Puis, le même jour : Deen4parents aura des comptes, obligatoires pour tout le monde, et ses données iront sur un serveur (« Tout, compte obligatoire »).
- **Méthode** : trois propositions écrites sous trois angles (vie privée, revenu, rituel de la famille), notées par un jury, puis fondues en une seule. Elles reposent sur trois recherches du 14 décembre 2026 : règles des stores, contraintes des deux dépôts, marché.
- **Conventions** : un prix est une proposition. « (calcul) » : calculé ici, avec 20 % de TVA et 15 % de commission des stores (programmes pour petites entreprises, dont celui d'[Apple](https://developer.apple.com/app-store/small-business-program/)). « à vérifier » : pas de source lue.
- **Nom de l'app** : « Deen4parents », le nom unique choisi le 14 décembre, en français comme en anglais (`decisions.md`, D-4, ajustement 7). Ce document a d'abord été écrit avec « Deen4grands » ; il a été renommé le même jour. « Pass parents » n'est qu'un nom de travail : le nom affiché reste « Pass ».
- **Sources du côté Deen4kids** : le canevas partagé par le porteur le 14 décembre 2026 (« voici l'approche deen4kids »), cité par planche. Il décrit l'approche actuelle. L'ancien dépôt `carnet-de-ramadan` est cité pour mémoire ; quand il contredit le canevas, l'écart est signalé, pas tranché.

## En bref

1. Trois Pass d'une année lunaire, sans renouvellement automatique : le **Pass parents** (forfait parents), **Famille+** (forfait enfants) et le **Pass foyer** (forfait all). Une seule règle : « Le Ramadan est offert ; le reste de l'année se prend en Pass. »
2. Au Ramadan 2027, seul le forfait parents existe : c'est le Pass de 60 jours de [D-9](../decisions.md#L160). Famille+ et le Pass foyer arrivent avec la 2.0 de Deen4kids, vers le 15 octobre 2027.
3. Deux comptes séparés, deux bases séparées. Le Pass foyer se vend seulement dans Deen4parents. Il donne un « bon Famille+ » que le parent administrateur active dans Deen4kids. Rien ne va de Deen4kids vers Deen4parents.
4. Deen4kids ne garde jamais l'origine d'un Famille+. La vue enfant ne montre rien de payant. Le Pass foyer couvre Deen4parents pour le payeur seul.
5. Préalables du Pass foyer : un même éditeur pour les deux apps sur chaque store, et l'accord écrit d'Apple et de Google.

## Les trois forfaits

| Forfait (mot du porteur) | Nom affiché | Pour qui | Ce qu'il ouvre | Prix au choix | Durée | Où on l'achète | Dès quand |
|---|---|---|---|---|---|---|---|
| **Forfait parents** | **Pass parents** ; « Pass » dans l'app et sur les stores | une personne de 16 ans et plus, pour elle-même | « la suite » de Deen4parents, après l'Aïd | 2027 : 4,99, 9,99 ou 14,99 € ; ensuite : 19,99, 34,99 ou 49,99 € | 60 jours en 2027 (D-9) ; ensuite une année lunaire | Deen4parents seulement | veille de l'Aïd 2027 |
| **Forfait enfants** | **Famille+** (nom du canevas) | un foyer Deen4kids : tous ses enfants, jusqu'à dix | les nouveautés de la 2.0 et après, dont « Ma bibliothèque » | 24,99, 39,99 ou 59,99 € par foyer | une année lunaire | Deen4kids seulement, espace parent | 2.0, vers le 15 octobre 2027 |
| **Forfait all** | **Pass foyer** (« Household Pass ») : « Deen4parents pour toi, Famille+ pour tes enfants » | le payeur, et un foyer Deen4kids | le Pass parents du payeur et un bon Famille+ | 34,99, 59,99 ou 84,99 € | une année lunaire | Deen4parents seulement | avec la 2.0 de Deen4kids, au plus tôt |

- Une année lunaire dure 354 ou 355 jours. Prise la veille de l'Aïd, elle court d'une Aïd à l'autre.
- Nature des produits : « abonnement non renouvelable » sur l'App Store ; produit ponctuel sur Google Play. Aucun ne se renouvelle tout seul.

### Ce qui ne tient pas dans l'idée de départ, et la forme qui la sauve

| Idée de départ | Pourquoi elle ne tient pas | La forme qui la sauve |
|---|---|---|
| Un abonnement « all » unique, vendu dans les deux apps, comme Apple One. | Apple ne décrit qu'un chemin pour plusieurs apps : un abonnement auto-renouvelable « séparé et équivalent » dans chaque app, un même compte développeur ([Apple, abonnements](https://developer.apple.com/app-store/subscriptions/)), un compte qui relie l'utilisateur d'une app à l'autre, et un serveur ([Apple](https://developer.apple.com/documentation/storekit/offering-a-subscription-across-multiple-apps)). Deen4kids devrait alors vendre une offre qui nomme Deen4parents (règle 3.1.2(c)) : c'est contraire à la règle « aucun lien de Deen4kids vers Deen4parents », et à la politique Familles de Google, qui exclut l'alcool de ce qui est montré aux enfants ([Google](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en)). Les Suites d'Apple ne s'achètent qu'à partir d'iOS 27 ([Apple](https://developer.apple.com/app-store/subscriptions/bundles-and-suites/)), alors que Deen4parents accepte iOS 18 ([D-13](../decisions.md#L188)) ; un pack d'apps prend la note d'âge la plus haute et montre le lien en public ([Apple](https://developer.apple.com/app-store/app-bundles/)). | Le **Pass foyer**, vendu seulement dans Deen4parents, qui remet un bon Famille+ activé dans Deen4kids. Un achat, deux apps, et aucun lien dans l'autre sens. |
| Un forfait « all » pour toute la famille, Deen4parents compris pour le conjoint et les adolescents. | [D-3](../decisions.md#L74) : aucun mode parental, aucun droit d'un parent sur le Deen4parents d'un autre. Si le payeur couvrait son conjoint, il saurait s'il utilise une app qui parle de porno et d'alcool (données de l'article 9 du RGPD). | Le Pass foyer couvre Deen4parents **pour le payeur seul**. L'autre adulte prend son propre Pass, ou reçoit un Pass offert, sans que personne sache s'il s'en sert. |
| « Forfait parents ». | Avec le nom unique « Deen4parents » ([D-4, ajustement 7](../decisions.md#L124)), il se lit « forfait Deen4parents », en français comme en anglais. Il fait attendre un contrôle parental que l'app n'a pas ([D-4](../decisions.md#L109)). Il ne couvre pas l'autre parent. | Le nom affiché est « Pass ». Le contrôle parental payant prévu en 2.x par le canevas n'y entre jamais. |
| « Forfait enfants ». | On ne vend rien à l'enfant. Famille+ n'existe pas avant la 2.0 (canevas, planche FeuilleRoute). Le parcours du Ramadan 2027 est promis gratuit (campagne LaunchGood), et Deen4kids est gelée du 14 janvier au lendemain de l'Aïd. | Famille+, acheté et géré par le parent administrateur, à partir d'octobre 2027, avec le Ramadan gratuit chaque année. |
| Des « abonnements ». | Un renouvellement automatique oblige les deux serveurs à suivre l'état d'un abonnement d'une app à l'autre. Il ajoute la résiliation électronique (article L215-1-1). Le cahier dit « abonnement annuel à tester après le Ramadan, pas avant » ([cahier, l. 1109](../cahier-des-charges.md#L1109)). | Des Pass non renouvelables, qui reviennent à chaque Aïd. L'abonnement reste une option, à tester si le taux de rachat mesuré est trop bas. |
| « Offrir un Pass » par code d'offre. | Un code d'offre ne se vend pas et ne se remet pas contre un paiement ([Apple, Schedule 2, article 3.13](https://developer.apple.com/support/downloads/terms/schedules/Schedule-2-and-3-English.pdf) ; [conditions des codes promo de Google](https://play.google/promo-code-developer-terms/)). | Un achat intégré « Pass à offrir », puis un lien cadeau à usage unique. Apple permet d'offrir un article vendu en achat intégré (règle 3.1.1). Les codes restent gratuits : associations, presse. |
| Un compte obligatoire avec un écran de connexion dès l'accueil. | Règle 5.1.1(v) : « If your app doesn't include significant account-based features, let people use it without a login » ([Apple](https://developer.apple.com/app-store/review/guidelines/)). Le verrou et Stop marchent sans compte. Un écran de plus avant le pic de J1 coûte des installations. | Un compte pour tout le monde, créé en silence au premier lancement. La connexion (Apple, Google ou clé de secours) ne sert qu'à changer de téléphone. |

### Forfait parents : le Pass parents (Deen4parents)

**Pour qui.**
- Une personne de 16 ans et plus, pour ses propres habitudes, sur son propre compte Deen4parents.
- Un Pass couvre une seule personne. Il ne couvre ni l'autre parent, ni un adolescent du foyer (D-3).
- En 2027, le Pass de 60 jours est vérifié sur l'appareil : il vaut sur les appareils du même compte Apple ou Google, pas d'iPhone à Android. À partir du Pass d'un an, il suit le compte Deen4parents : il vaut sur tous les appareils de la personne, iPhone et Android.

**Ce qu'il ouvre.**
- « La suite » du [cahier, section 19](../cahier-des-charges.md#L1082) : Chawwal, la consolidation jusqu'à J90, les nouveaux cycles, les bilans approfondis, les scènes futures audio.
- Proposition : les « nouveaux cycles » suivent les mois lunaires. Le soir où la grille du mois suivant commence ([D-19](../decisions.md#L254)), un cycle court s'ouvre pour le mois. Son contenu reste à écrire, puis à faire relire par le référent religieux.
- C'est cette valeur, mois après mois, qui justifie un Pass d'un an. L'écran d'achat dit ce qu'il ouvre (règle 3.1.2(c)).

**Ce qui reste gratuit.**
- Toute la liste gratuite du cahier, à vie : verrou, Stop, friction, invitation tunnel, budget du jour, « Mon temps d'écran », filtre, « Ton mois », cordée et son widget, carte de l'Aïd, écran de sécurité alcool, aide immédiate.
- Tout le programme du Ramadan, de la phase 0 à J30, chaque année.
- L'exemption de Deen4kids, qui passe par Temps d'écran (règle 4.10 ; [D-4, point 6](../decisions.md#L123)).
- Proposition pour la question ouverte de D-9 (après J90) : les fenêtres, la grille de chaque mois lunaire et « Mes mois » restent gratuits. Ce sont les mois de la personne. Les faire payer reviendrait à garder ses propres données en otage.
- Le compte, la copie chiffrée, l'export et « Tout effacer ».
- « Je ne peux pas payer » ouvre le Pass, de 60 jours ou d'un an, sans question ni justificatif (EX-VAL-03).

**Prix et durée.**
- **Ramadan 2027 : D-9 sans changement.** Pass de 60 jours, de J31 à J90 (du 10 mars au 8 mai 2027). 4,99 €, 9,99 € ou 14,99 € au choix. Il en reste environ 3,53 €, 7,08 € ou 10,62 € (calcul). D-9 est à trancher le 25 janvier (P6), et le Pass doit être en ligne avant le 7 mars (P9) ([lancement](../lancement.md#L50)).
- **Ensuite : le Pass d'un an**, une année lunaire à partir de l'achat, qui ne se renouvelle jamais tout seul. 19,99 €, 34,99 € ou 49,99 € au choix. Il en reste environ 14,16 €, 24,78 € ou 35,41 € (calcul).
- Repères relevés le 14 décembre 2026 sur l'App Store France : [Muslim Pro](https://apps.apple.com/fr/app/id388389451) 34,99 € par an ; [Quranly](https://apps.apple.com/fr/app/quranly/id1559233786) 34,99 ou 35,99 € ; [Pillars](https://apps.apple.com/fr/app/id1559086853) 49,99 ou 59,99 €. Verrous de prière sur l'App Store américain : de 24,99 $ par an ([SalahMode](https://apps.apple.com/app/id6758681934)) à 44,99 $ ([Sunnah Lock](https://apps.apple.com/app/id6806224887)). Prix annuel médian d'environ 39 à 40 $ en Europe de l'Ouest ([RevenueCat 2026](https://www.revenuecat.com/state-of-subscription-apps-2026/)).
- Ramené à l'année, le Pass de 60 jours vaut environ 30, 61 ou 91 € (calcul) : le Pass d'un an coûte moins cher par jour.
- **Quand.** En vente dès J90 (8 mai 2027) si les premiers cycles sont écrits et relus. Sinon, première offre à la veille de l'Aïd 2028 (date à vérifier). Pas à la veille de l'Aïd 2027 : on ne vend pas onze mois d'un contenu qui n'est pas encore écrit.
- **Pourquoi un Pass, pas un abonnement.**
  - Il revient au moment du rituel : la veille de l'Aïd, quand la personne découvre son mois.
  - Pas de tacite reconduction, donc pas de résiliation électronique à prévoir (L215-1-1). L'accord exprès pour renoncer à la rétractation reste dû (L221-28).
  - Le bon du Pass foyer reste simple : une date, sans renouvellement à suivre entre deux serveurs.
  - Sur Google Play, la récompense de préinscription doit être un produit ponctuel créé pour l'occasion ; un abonnement ne le peut pas ([recherche, croissance](croissance-viralite.md#L298)). Un « Pass Sha'ban » offert reste possible.
  - Le prix de ce choix : il faut racheter. Chez [Slopes](https://blog.curtisherbert.com/slopes-diaries-29-a-disappearing-trick/), 62 % des acheteurs d'un pass de saison n'ont rien racheté la saison suivante (un seul cas, non musulman, 2019). Pour un abonnement annuel, le premier renouvellement va de 23 à 40 % selon la catégorie (médiane, [RevenueCat 2026](https://www.revenuecat.com/state-of-subscription-apps-2026/)). Les deux sont du même ordre.
  - L'abonnement auto-renouvelable reste une option, à tester si le taux de rachat mesuré dans les consoles à l'Aïd 2028 est trop bas.
- Prix régionaux pour le Maghreb et l'Afrique de l'Ouest (D-9).
- **Offrir.** Un achat intégré « Pass à offrir », puis un lien cadeau à usage unique, créé par le serveur. La personne qui le reçoit l'ouvre dans Deen4parents, sur son propre compte. À faire valider par Apple et par Google. Si le serveur n'est pas prêt avant le 7 mars, « Offrir un Pass » arrive après l'Aïd.

**Où on l'achète.**
- Dans Deen4parents seulement, à deux endroits : l'offre de la veille de l'Aïd, et Moi > Mes achats, à côté du lien « Gérer mes achats » déjà prévu.
- Jamais pendant un Stop, après un écart, dans l'espace discret, ni du soir de J20 au matin de l'Aïd, sauf l'offre de la veille (EX-VAL-02, [AGENTS 4.6](../AGENTS.md#L82)). Aucune relance par notification ni dans le widget.
- Porte : la feuille de paiement du store (Face ID, code ou mot de passe). Avec le réglage « Des enfants utilisent parfois ce téléphone », Mes achats passe aussi derrière Face ID (section « Le téléphone partagé »).
- Le partage familial d'Apple n'est jamais activé sur ces produits. Chez Apple, ce choix ne peut plus être annulé ; et un achat non renouvelable n'y entre pas ([Apple](https://developer.apple.com/documentation/storekit/supporting-family-sharing-in-your-app)).
- Pas de vente sur le web, et aucune incitation à payer ailleurs (règle 3.1.3).

**Comment ça marche.**
- **iPhone.** StoreKit 2, sans kit tiers ([AGENTS 4.2](../AGENTS.md#L52)).
  - Produits : trois Pass de 60 jours et trois Pass d'un an en « abonnement non renouvelable », et « Pass à offrir » en consommable. La page de création d'Apple n'a aucun champ de durée pour ce type de produit ([Apple](https://developer.apple.com/help/app-store-connect/manage-subscriptions/create-non-renewing-subscriptions)) : l'app, puis le serveur, fixe la date de fin.
  - L'achat porte l'identifiant aléatoire du compte dans `appAccountToken`, qu'Apple renvoie dans la transaction ([Apple](https://developer.apple.com/documentation/storekit/product/purchaseoption/appaccounttoken(_:))).
  - En 2027 : vérification sur l'appareil, comme prévu ([architecture 10.2](../architecture.md#L346)). `Transaction.currentEntitlements` rend aussi les achats non renouvelables, même terminés ([Apple](https://developer.apple.com/documentation/storekit/transaction/currententitlements)) : l'app calcule la fin à partir de la date d'achat.
  - À partir du Pass d'un an : le serveur de Deen4parents vérifie la preuve signée, inscrit la date de fin dans le registre des droits et suit les remboursements par les [notifications du serveur d'Apple](https://developer.apple.com/documentation/appstoreservernotifications).
- **Android.** Google Play Billing.
  - En 2027 : un produit ponctuel par saison (« Pass 2027 »), jamais consommé, pour que la bibliothèque le rende encore sans serveur après une réinstallation (à vérifier).
  - Ensuite : des produits ponctuels consommables, rachetables chaque année. `setObfuscatedAccountId` porte une empreinte du compte ([Android](https://developer.android.com/reference/com/android/billingclient/api/BillingFlowParams.Builder)). Le serveur vérifie l'achat avec l'API Google Play Developer et suit les achats annulés : pour un produit ponctuel, Google envoie un avis d'achat annulé (`voidedPurchaseNotification`) ([notifications en temps réel](https://developer.android.com/google/play/billing/rtdn-reference)).
- **D'une plateforme à l'autre.** À partir du Pass d'un an, un Pass pris sur iPhone vaut sur Android, et l'inverse, grâce au compte. C'est permis parce que le Pass est aussi vendu dans l'app de chaque plateforme (règle 3.1.3(b) ; [Google](https://support.google.com/googleplay/android-developer/answer/10281818?hl=en)).
- **Hors ligne.** L'app garde le dernier droit connu et sa date. Aucune fonction gratuite n'attend le réseau (EX-DON-05).
- **« Je ne peux pas payer ».** Un drapeau sur le téléphone, recopié dans la copie chiffrée. Le serveur ne sait pas qui n'a pas pu payer.

### Forfait enfants : Famille+ (Deen4kids)

**Pour qui.**
- Le foyer Deen4kids : tous ses enfants (jusqu'à dix, sans surcoût, CDC §3.3 de Deen4kids, cité dans `carnet-de-ramadan/deen4kids-extrait.md`), le parent administrateur et le second parent.
- Le parent administrateur l'achète et le gère. Le second parent voit le statut. L'enfant et le cercle familial ne voient rien. La console voit le statut seulement (canevas, planche « Rôles et données »).
- Rien n'est vendu à l'enfant. Famille+ ne contient jamais Deen4parents, ni pour un enfant, ni pour un adolescent de 16 ou 17 ans (D-3).
- Nom affiché : « Famille+ ». Jamais « enfants » dans un nom de produit visible sur une fiche (règles 2.3.8 et 5.1.4 ; à vérifier).

**Ce qu'il ouvre.** Le canevas place « Famille+ et Ma bibliothèque » en 2.0 (briques B24 et B25). Son contenu n'est pas fixé (note de cadrage, section 9, point 4, citée dans `carnet-de-ramadan/deen4kids-extrait.md`). Proposition, à fixer par le porteur :
1. « Ma bibliothèque » : les histoires en voix humaine et les quiz de l'année, à réécouter.
2. Le rendez-vous de chaque mois lunaire : une halaqa de la nouvelle lune pour toute la famille, relue par le comité. Il suit le même calendrier que les grilles de Deen4parents, sans jamais les nommer.
3. Un quota élevé de vérification de la récitation par IA et de conseils à la demande. La vérification coûte chaque mois (serveur de voix dans l'UE) ; le coût des conseils dépend de la façon dont l'API Claude sert (à vérifier).
4. Les récits et les templates : gratuits ou dans Famille+, question déjà ouverte dans la note de cadrage.
5. Les temps de la saison 2 qui tombent hors du parcours du Ramadan (Rajab, début de Sha'ban, Chawwal, version 2.1) : gratuits ou dans Famille+, à trancher. La campagne LaunchGood annonce cette initiation comme la suite que financera le surplus des dons (canevas, planche LgCampagneFR) : la mettre dans Famille+ est à dire clairement aux donateurs.

Règle proposée : **Famille+ n'ajoute que du neuf.** Il ne reprend rien de ce qui était gratuit avant la 2.0. Le quota gratuit de vérification par IA est annoncé dès la 1.2, et celui des conseils à la demande dès la 1.3, pour ne rien retirer ensuite.

N'en font pas partie :
- les étoiles, les niveaux ou les parures, qui ne se vendent jamais (D-03 de l'ancien dépôt ; règle à écrire dans le canevas) ;
- le « Contrôle parental, service payant » prévu en 2.x. S'il repose sur Temps d'écran, la règle 4.10 interdit de le faire payer ([Apple](https://developer.apple.com/app-store/review/guidelines/)). Et dans un forfait « parents », il ruinerait la parade du nom Deen4parents.

**Ce qui reste gratuit.**
- Tout ce qui sort avant la 2.0 : le MVP (se préparer, la halaqa du soir, le jeûne adapté, les prières, les gestes, les qualités, la lanterne, le Coran à écouter, lire et réciter avec le parent témoin, la zakat al-fitr expliquée, la carte de l'Aïd, le kit imprimable) ; le cercle familial (1.1) ; les histoires, quiz, cartes, arabe et anglais (1.2) ; le wird (1.3).
- Le parcours du Ramadan : gratuit en 2027, comme le promet la campagne LaunchGood. Proposition : gratuit chaque année, dans les deux apps. C'est déjà la réponse publique de Deen4parents, « Tout le Ramadan est gratuit, à vie » ([lancement](../lancement.md#L144)), et la meilleure parade commune au reproche de « monétiser la foi » ([R10](../risques.md#L158)).
- Le quota de base de vérification par IA et de conseils à la demande, l'export, la suppression.
- « Je ne peux pas payer » : proposé, un par foyer et par an, sans question.

**Prix et durée.**
- Pas avant la 2.0, vers le 15 octobre 2027.
- Format proposé : **Famille+ pour une année lunaire**, sans renouvellement, par foyer. C'est un écart avec le canevas, qui parle d'« abonnements Famille+ » : au porteur de choisir.
- 24,99 €, 39,99 € ou 59,99 € au choix. Il en reste environ 17,70 €, 28,33 € ou 42,49 € (calcul).
- Repères relevés sur l'App Store France le 14 décembre 2026 : [Miraj](https://apps.apple.com/fr/app/id1222528421) 27,99 € par an au plus bas ; [Muslim Story](https://apps.apple.com/fr/app/muslim-story/id6450928102) 59,99 € par an, « un seul abonnement pour toute la famille » ; [Lingokids](https://apps.apple.com/FR/app/id1002043426) 71,99 € par an pour 4 profils ; [Quran Era](https://apps.apple.com/fr/app/quran-era/id1582134218) 79,99 € ; [Muslim Kids TV](https://apps.apple.com/fr/app/muslim-kids-tv/id1189900377) 89,99 €. Le palier haut égale Muslim Story ; le palier bas est sous le marché, parce que le Ramadan reste gratuit et que Famille+ ne fait qu'ajouter.
- Une partie du public vit sous le niveau de vie médian : l'[Insee](https://www.insee.fr/fr/statistiques/7941405) relève un taux de pauvreté de 30,6 % chez les immigrés, contre 14,5 % pour tous (données 2021 ; c'est l'origine migratoire, pas la religion). D'où les trois paliers et la porte gratuite.
- Les coûts récurrents de Deen4kids (Supabase, Resend, Firebase, Sentry, serveur de voix, API Claude) ne sont chiffrés nulle part : à vérifier.
- **Offrir Famille+.** Proposition : tout adulte du foyer ou du cercle familial peut l'offrir depuis son téléphone ; c'est le cadeau de l'Aïd des grands-parents. L'activation reste au parent administrateur. Cela change la règle du canevas (seul l'administrateur gère l'abonnement).

**Où on l'achète.**
- Dans Deen4kids seulement : espace parent > Réglages du foyer > Famille+. Seul le parent administrateur voit le bouton d'achat (et, si le porteur l'accepte, le bouton « Offrir » pour le cercle familial).
- Pour passer de la vue enfant à l'espace parent : la porte parentale, une tâche d'adulte. La règle 1.3 d'Apple ne l'exige que dans la catégorie Enfants ; la proposition l'applique dans tous les cas. Ensuite, la feuille de paiement du store.
- Vue enfant : ni prix, ni cadenas, ni badge. Un contenu non compris est absent ; il n'est pas affiché grisé.
- Moments : une fois après l'Aïd, mais jamais sur l'écran des cartes de l'Aïd que le parent montre aux enfants (canevas, planche MvpAid) ; puis à l'arrivée de la 2.0. Aucune proposition du premier jour du Ramadan à l'Aïd.
- Une notification au seul parent administrateur, jamais entre Icha et Fajr.
- Deen4parents et le Pass foyer ne sont nommés nulle part dans Deen4kids.

**Comment ça marche.**
- Les comptes de Deen4kids ne changent pas : connexion par lien envoyé par courriel, foyers et rôles, Supabase à Paris, règles d'accès par foyer et par rôle testées par pgTAP (canevas, planche ArchiTech).
- Le foyer porte une seule date : `famille_plus_jusqu_au`. Règles d'accès : le parent administrateur lit et gère ; le second parent lit ; l'enfant et le cercle familial n'ont aucun accès ; la console lit le statut.
- **iPhone et Android.** Un module d'achat de Flutter (à choisir) appelle StoreKit 2 et Google Play Billing. Produits non renouvelables sur l'App Store, ponctuels consommables sur Google Play ; « Offrir Famille+ » en consommable. L'identifiant aléatoire du parent administrateur va dans `appAccountToken` et `obfuscatedAccountId`.
- Une fonction du serveur de Deen4kids vérifie l'achat, avec sa propre clé de l'API du serveur d'Apple et l'API Google Play Developer. Elle suit les remboursements.
- **Toute entrée de Famille+ s'écrit de la même façon dans la table du foyer** : un identifiant aléatoire, et un nombre de jours ajoutés après la fin en cours. Achat sur place, cadeau d'un proche ou bon du Pass foyer : la table ne les distingue pas, rien ne se perd, l'origine n'y est jamais gardée. Les preuves d'achat de Deen4kids (achat sur place, cadeau) sont gardées à part pour suivre les remboursements ; le lien entre un cadeau et son acheteur est effacé après le délai de remboursement (durée à vérifier).
- Le second parent profite de Famille+ sur son téléphone sans payer une seconde fois : c'est le serveur qui ouvre l'accès. Le partage familial des stores ne sert à rien ici (Google ne partage aucun achat intégré, [Google Play](https://support.google.com/googleplay/answer/7007852?hl=en)).
- Construction : la brique B24 naît éteinte (PR-06). Le canevas ne lui donne pas encore de brique de console ; s'il en faut une (statut, remboursements), elle est construite et allumée d'abord (PR-08) (canevas, planche OrdreConstruction).
- Avec la vente, les déclarations des stores changent (questionnaire IARC, achats de biens numériques). La catégorie Enfants d'Apple et le public cible déclaré chez Google sont à trancher avant la soumission de la 2.0.

### Forfait all : le Pass foyer

**Pour qui.**
- Le parent qui utilise les deux apps et veut payer une seule fois.
- Deen4parents pour le payeur seul : un adulte, jamais un adolescent (D-3).
- Famille+ pour un foyer Deen4kids : le sien, ou celui à qui il transmet le bon.
- Le second adulte n'est pas couvert dans Deen4parents. Sinon, le payeur saurait si son conjoint utilise l'app. Il prend son propre Pass, ou reçoit un Pass offert par lien.
- Nom : « Pass foyer » (« Household Pass »), toujours avec sa ligne « Deen4parents pour toi, Famille+ pour tes enfants », pour que personne ne croie que tout le foyer reçoit Deen4parents. « Famille » ferait doublon avec Famille+ et laisserait croire que les enfants ont accès à Deen4parents ; « parents » fait attendre un contrôle parental ; une nouvelle marque en « Deen4… » ajoute du risque de marque (D-4). « Foyer » n'est pas dans la liste des mots de Deen4kids interdits dans Deen4parents ([AGENTS 4.4](../AGENTS.md#L67)).

**Ce qu'il ouvre.** Le Pass parents d'un an et un bon Famille+ d'un an. Les jours s'ajoutent à ce que la personne ou le foyer a déjà : rien n'est payé deux fois (Apple insiste sur ce point pour un achat qui sert à plusieurs apps). Rien d'autre : ni données communes, ni vue croisée.

**Ce qui reste gratuit.** La somme des deux listes gratuites. « Je ne peux pas payer » existe dans chaque app, pour sa propre part ; il n'y a pas de Pass foyer solidaire à part.

**Prix et durée.**
- Une année lunaire, sans renouvellement. 34,99 €, 59,99 € ou 84,99 € au choix. Il en reste environ 24,78 €, 42,49 € ou 60,20 € (calcul).
- C'est 20 à 23 % de moins que les deux Pass pris à part (44,98, 74,98 ou 109,98 €), et 1,7 fois le Pass parents au prix du milieu (calcul).
- Repères : les formules famille coûtent de 1,30 fois le prix seul ([Apple One Famille](https://www.apple.com/fr/apple-one/)) à 1,75 fois ([Spotify Premium Famille](https://www.spotify.com/fr/premium/) ; [Pillars](https://apps.apple.com/fr/app/id1559086853) famille, 87,90 ou 104,99 €) ; [Coran Pro](https://apps.apple.com/FR/app/id537070378) en famille, 1,33 fois. Muslim Pro vend un « 2 en 1 » avec Qalbox au prix de Muslim Pro seul (34,99 €).
- Précédent : au Ramadan 2025, Muslim Pro et Durioo+ (vidéos pour enfants) ont fait une offre croisée, chacun sur sa propre plateforme ([communiqué](https://www.gobi.vc/news/bitsmedia-and-durioo-forge-strategic-alliance-to-transform-the-digital-muslim-experience-for-ramadan-2025)).
- **Quand.** Pas au Ramadan 2027 : la part Famille+ n'existe pas. Au plus tôt avec la 2.0 de Deen4kids (octobre 2027), et seulement si les conditions plus bas sont réunies. Première mise en avant à la veille de l'Aïd 2028.

**Où on l'achète.**
- Dans Deen4parents seulement, dans Moi > Mes achats. À la veille de l'Aïd, l'offre présente le Pass parents ; une ligne discrète mène au Pass foyer. Mêmes moments interdits que pour le Pass parents.
- Jamais dans Deen4kids, ni sur les fiches et les captures des stores, ni dans la campagne LaunchGood.
- L'écran nomme « Famille+ de Deen4kids », pour dire ce qu'on achète (règle 3.1.2(c)). Le sens des adultes vers les enfants est permis. Il décrit Famille+ avec des mots neutres, sans « cercle familial », « espace parent » ni « témoin ».
- Sur le store, le produit porte un nom neutre (« Pass foyer, 1 an ») et n'est pas mis en avant sur la fiche.

**Comment ça marche.** Par un bon signé, d'une seule app vers l'autre : détail dans la section suivante.

**Conditions avant de le construire.**
- Un même éditeur pour les deux apps sur chaque store. Sinon, le bon vend le service d'une autre société : il faudrait un contrat entre les deux et l'accord d'Apple (à vérifier).
- L'accord écrit d'Apple et de Google sur le bon. Le chemin écrit d'Apple pour plusieurs apps ne parle que d'abonnements auto-renouvelables, avec un équivalent dans chaque app ([Apple](https://developer.apple.com/documentation/storekit/offering-a-subscription-across-multiple-apps)). Chez Google, le chemin écrit est la vente croisée : même compte de développeur, un serveur, et un accord de Google pour chaque paire d'apps, demandé à un « partner manager » ([Google](https://developer.android.com/google/play/billing/cross-sell)). Elle montre le nom et l'icône de l'app qui possède le produit.
- Le domaine de Deen4kids pour les liens universels : deen4kids.app n'est pas enregistré ([D-4](../decisions.md#L113)).
- **Repli** si Apple ou Google refuse : deux Pass séparés, sans aucun lien technique. Les trois prix au choix permettent déjà à une famille qui paie les deux de prendre le palier bas. Un vrai abonnement commun obligerait Deen4kids à le vendre aussi et à nommer Deen4parents : la règle du 14 décembre l'interdit.

## Comment les deux apps reconnaissent le forfait (comptes)

### Le principe

- Deux comptes, deux bases, aucune table commune.
- Un seul passage : un bon signé, de Deen4parents vers Deen4kids. C'est le seul élément présent des deux côtés (limite et parade dans « Le bon Famille+ »).
- Deen4kids n'appelle jamais Deen4parents. Deen4parents ne connaît pas le foyer. Deen4kids ne connaît ni le compte Deen4parents, ni le produit acheté.

### Le compte Deen4parents (proposition, conçue en parallèle)

- **Obligatoire, sans écran de connexion.** Chaque personne a un compte dès le premier lancement. Il naît en silence : un identifiant aléatoire et une clé propre au téléphone. Aucune donnée personnelle n'est demandée. C'est la forme qui tient face à la règle 5.1.1(v) : « Apps may not require users to enter personal information to function, except when directly relevant to the core functionality of the app or required by law » ([Apple](https://developer.apple.com/app-store/review/guidelines/)).
- **Pour changer de téléphone** : « Protéger mon compte », avec « Se connecter avec Apple » sur iPhone, Google sur Android, ou une clé de secours à noter (utile pour passer d'iPhone à Android). La connexion par lien envoyé par courriel reste possible, mais elle met un courriel dans la boîte du téléphone partagé : expéditeur et objet neutres si le porteur la garde.
- **Identifiant d'Apple.** Sign in with Apple donne le même identifiant à toutes les apps d'une même équipe ([WWDC 2022](https://developer.apple.com/videos/play/wwdc2022/10122/)). Sous un même éditeur, chaque serveur n'en garde donc qu'une empreinte, calculée avec son propre secret : sans les deux secrets, on ne peut pas rapprocher les deux bases par cet identifiant. Deen4kids se connecte par courriel et n'utilise pas Sign in with Apple, d'après le canevas.
- **Chiffrement de bout en bout du contenu** : habitudes, espace discret, plans, mois clos, scènes, clé de la cordée. La clé des données naît sur le téléphone et n'en sort jamais en clair. Elle se retrouve par le trousseau synchronisé d'Apple ou de Google (à vérifier), ou par la clé de secours. Le serveur garde une copie illisible.
- **Ce que le serveur lit en clair** : seulement ce dont les forfaits ont besoin. L'identifiant aléatoire, l'empreinte de l'identifiant Apple ou Google, le registre des droits, des dates. L'hébergeur voit aussi l'adresse IP des requêtes (durée de ses journaux à vérifier).
- **Ce qui reste sur l'appareil, par contrainte technique** :
  - les jetons d'apps de Temps d'écran, opaques et liés à l'appareil (à refaire sur un nouveau téléphone, à vérifier) ;
  - les données d'usage : budget, ligne de base, « budget utilisé », minutes par app sur Android. Le contrat d'Apple (DPLA 3.3.3(P)) interdit de partager les données de Temps d'écran (EX-BUD-04, [cahier 7.8](../cahier-des-charges.md#L651)) ;
  - l'autorisation Family Controls, propre à l'appareil ;
  - la table partagée entre l'app et ses extensions ;
  - la case « Orienter vite » du module Regard, jamais conservée.
- **L'espace discret** (Alcool, Regard) : dans la copie chiffrée, ou seulement sur le téléphone. Décision du porteur.
- **La cordée reste à part.** Ses tables ne portent aucun identifiant de compte, et le jeton de membre n'est jamais relié au compte ([architecture 6.2](../architecture.md#L237)). La clé de la cordée voyage dans la copie chiffrée.
- **Où.** Dans le projet Supabase de Deen4parents, à Paris (celui de la cordée), dans un schéma séparé. Jamais dans le projet de Deen4kids. Vérifier soi-même les jetons d'Apple et de Google dans les fonctions HTTP garde le serveur remplaçable ([architecture 6.6](../architecture.md#L269)) ; l'authentification de Supabase irait plus vite. Décision du porteur.
- **Mode avion.** Tout marche (EX-DON-05). La copie part quand le réseau revient.
- **Suppression.** « Tout effacer » supprime aussi le compte, la copie et le registre des droits, depuis l'app (règle 5.1.1(v)). L'écran prévient qu'un Pass en cours peut se perdre sur Android, où un produit consommé n'est plus rendu par la bibliothèque (à vérifier).
- **Étiquettes de confidentialité.** « Données non collectées » tombe : l'identifiant du compte est une donnée collectée, et les achats sont liés au compte. Google n'oblige pas à déclarer des données chiffrées de bout en bout, illisibles par le développeur ([Google](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en)). Apple ne parle pas du chiffrement ; sa définition de « collecter » vise des données gardées « in a readable form » ([Apple](https://developer.apple.com/app-store/app-privacy-details/)). Que la copie chiffrée échappe à la déclaration est à voir avec le juriste.

### Le registre des droits de Deen4parents

- Une ligne par droit : compte, produit, date de fin, plateforme, empreinte de la transaction d'origine.
- Il est rempli par la vérification des achats, puis tenu à jour par les notifications d'Apple et de Google (remboursements, annulations).
- Il garde aussi les bons émis (identifiant aléatoire, empreinte de la transaction) et les liens cadeaux (identifiant, utilisé ou non). Le lien entre celui qui offre et celui qui reçoit, comme le lien entre un bon et le compte du payeur, est effacé après le délai de remboursement (durée à vérifier).
- Il ne garde jamais le foyer Deen4kids qui a reçu un bon.

### Le bon Famille+ (Pass foyer vers Deen4kids)

1. **Achat.** Le payeur achète le Pass foyer dans Deen4parents. Le serveur de Deen4parents vérifie l'achat, inscrit le Pass parents d'un an sur son compte et crée un bon : un identifiant aléatoire, le type « famille_plus », 355 jours, la date d'émission. Le bon est signé par une clé réservée aux bons (pas la clé du fichier de configuration), gardée dans le coffre du serveur.
2. **Passage.** Deen4parents affiche « Activer Famille+ dans Deen4kids ». L'app ouvre Deen4kids par lien universel (iPhone) ou lien d'app (Android) : `https://<domaine de Deen4kids>/bon#<bon signé>`. Le chemin ne nomme pas Deen4parents. Le bon est après le « # » : aucun navigateur ne l'envoie à un serveur, comme pour l'invitation à la cordée ([architecture 6.1](../architecture.md#L230)). Si Deen4kids n'est pas sur ce téléphone, le payeur partage le lien au parent administrateur.
3. **Porte.** Deen4kids ouvre l'espace parent derrière la porte parentale, jamais la vue enfant. Seul le parent administrateur valide. L'écran est neutre et identique à celui d'un cadeau d'un proche : « Un Famille+ offert pour ce foyer. L'activer ? »
4. **Vérification.** Le serveur de Deen4kids vérifie la signature avec la clé publique des bons, sans appeler Deen4parents. Il refuse un bon déjà utilisé. Il ajoute 355 jours après la fin en cours.
5. **Ce qu'il garde.** Une empreinte de l'identifiant du bon, calculée avec un secret propre à Deen4kids, et la date. Ni le produit, ni le compte, ni la clé qui a signé.
6. **Remboursement.** Le serveur de Deen4parents publie une liste signée des bons annulés, en fichier statique. Le serveur de Deen4kids la lit une fois par jour, calcule l'empreinte de chaque bon de la liste et retire les jours restants. Aucun serveur n'appelle l'autre, et rien ne remonte du foyer. (Proposition de la synthèse ; à faire relire par un spécialiste de sécurité.)
7. **Suppression du compte.** Si le payeur efface son compte Deen4parents, Famille+ reste au foyer jusqu'à sa date.

Comme Deen4kids écrit de la même façon un achat sur place, un cadeau d'un proche et un bon du Pass foyer, quelqu'un qui lit sa base ne peut pas en déduire qu'un parent utilise Deen4parents. Cela suppose deux choses : que « Offrir Famille+ » existe, sinon tout bon reçu viendrait forcément du Pass foyer ; et que le lien entre un cadeau et son acheteur soit effacé dans Deen4kids après le délai de remboursement, sinon un bon se distingue d'un cadeau parce qu'il n'a pas d'acheteur.

**Limite.** Le bon est le seul élément présent dans les deux bases. Qui lit les deux, avec leurs secrets (l'éditeur, ou une fuite des deux), peut relier un compte Deen4parents à un foyer, tant que Deen4parents garde le lien entre le bon et le compte. Parade proposée : ce lien est effacé après le délai de remboursement (durée à vérifier). Ensuite, seul le fait qu'un bon a été émis reste.

### Pourquoi pas un compte commun

- Les données de Deen4parents relèvent de l'article 9 du RGPD (pratique religieuse, vie sexuelle, alcool). Dans la base du foyer, le second parent, le cercle familial, le comité, la console et Cowork ont des rôles : une seule règle d'accès fausse suffirait.
- Un adolescent de 16 ou 17 ans peut être « enfant » dans un foyer Deen4kids et avoir son propre Deen4parents, sans aucun droit du parent dessus (D-3).
- Les deux apps peuvent avoir deux responsables différents ([D-2](../decisions.md#L46) ; canevas, planche LgFiche).
- Une fuite d'une base n'expose pas l'autre ([R9](../risques.md#L144)).

### Ce que chacun sait

| | Serveur de Deen4parents | Serveur de Deen4kids | Apple et Google |
|---|---|---|---|
| **Sait** | identifiant aléatoire, empreinte de l'identifiant Apple ou Google, droits et dates, bons émis et annulés (le lien entre un bon et le compte, jusqu'à la fin du délai de remboursement), adresse IP dans les journaux de l'hébergeur | foyer, rôles, prénoms ou surnoms (canevas), date de fin de Famille+, empreintes des bons utilisés | les achats et les comptes de store |
| **Ne sait pas** | le contenu (chiffré), le foyer, les enfants, qui n'a pas pu payer | le compte Deen4parents, le produit acheté, l'origine d'un Famille+ | le contenu des apps |

## Le téléphone partagé avec les enfants

Les enfants de 7 à 10 ans utilisent Deen4kids sur le téléphone du parent (vue enfant). Deen4parents est sur ce même téléphone, et les deux icônes se ressemblent ([D-4, point 5](../decisions.md#L122)). Ce que l'approche prévoit :

**Dans Deen4kids.**
- La vue enfant ne montre jamais d'achat, de statut Famille+, ni le nom ou un lien de Deen4parents. Les contenus de Famille+ y apparaissent comme les autres, sans étiquette.
- Le lien d'un bon ouvre l'espace parent derrière la porte parentale. Si la vue enfant est ouverte, rien ne s'affiche tant que la porte n'est pas franchie.
- Deen4kids ne garde pas l'origine d'un Famille+ : ni l'enfant, ni le second parent, ni le cercle familial, ni la console ne peuvent la découvrir, même si une règle d'accès est fausse.
- La fin de Famille+ est annoncée au seul parent administrateur, jamais entre Icha et Fajr, sans dire d'où venait le Pass.

**Dans Deen4parents.**
- Un réglage proposé une fois à l'accueil, puis dans Moi : « Des enfants utilisent parfois ce téléphone ». Il met Mes achats derrière Face ID ou le code, coupe l'aperçu des notifications, et conseille de verrouiller l'app par Face ID, ce que permet iOS 18 ([MacRumors](https://www.macrumors.com/how-to/ios-18-how-to-lock-and-hide-iphone-apps/)), ou par le verrou de l'app sur Android. À vérifier au prototype : ni Stop depuis le Centre de contrôle, ni le widget ne doivent en être ralentis.
- L'écran du Pass foyer est le seul qui nomme Deen4kids. Il est dans Moi ; jamais dans une notification, dans le widget, ni dans l'offre principale.
- Aucune notification d'achat, aucune relance.
- Connexion par Apple ou Google plutôt que par courriel : aucun courriel « Deen4parents » dans la boîte du téléphone.
- Paiement par la feuille du store (Face ID ou mot de passe) : un enfant ne peut pas acheter par erreur. Sur Android, l'app conseille de demander l'authentification pour tous les achats dans Google Play (réglage par défaut à vérifier).
- Deen4kids reste toujours ouverte, même quand Deen4parents verrouille. C'est une fonction Temps d'écran : gratuite, hors de tout forfait.

**Ce qu'on ne peut pas cacher, et qu'on dit.**
- L'historique d'achats du compte Apple ou Google, et les reçus envoyés par courriel.
- Avec le partage familial d'Apple, c'est l'organisateur de la famille qui paie les achats de tous, sauf si le partage des achats est coupé ; il peut consulter l'historique d'achats ([Apple](https://support.apple.com/108774)). Avec « Demander l'autorisation », l'achat d'un adolescent est soumis à l'organisateur. « Je ne peux pas payer » évite ce passage.
- Un Pass non renouvelable n'apparaît probablement pas dans la liste « Abonnements » des réglages de l'iPhone (à vérifier) ; il reste dans l'historique d'achats.
- Une ligne avant l'achat le dit : « Si tu fais partie d'un partage familial avec partage des achats, l'organisateur paie et peut voir cet achat. »

## Calendrier

| Quand | Deen4parents | Deen4kids |
|---|---|---|
| Avant le 8 janvier 2027 (P4) | Le compte peut entrer dans la première version ; s'il n'est pas prêt, le Pass de 2027 n'en a pas besoin (vérification sur l'appareil, architecture 10.2). | 1.1 vers le 14 janvier, puis gel du Ramadan. Campagne LaunchGood du 4 janvier au 5 février : aucune annonce de forfait. |
| 25 janvier (P6) | D-9 tranchée : Pass de 60 jours, « Pass à offrir », gratuité après J90. Produits créés. | — |
| Vers le 8 février (J1, S10) | Version avec le Pass soumise, le Pass caché jusqu'à sa date ([lancement, S10](../lancement.md#L81)). | Parcours du Ramadan gratuit. |
| Avant le 7 mars (P9) | Pass de 60 jours en ligne ; offre de la veille de l'Aïd. « Offrir un Pass » si le serveur est prêt, sinon après l'Aïd. | Rien à vendre. |
| Vers le 15 avril 2027 (1.2) | — | Annonce du quota gratuit de vérification par IA. Rien de payant. |
| 8 mai 2027 (J90) | Fin du Pass de 60 jours. Gratuité élargie (« Mes mois », grille de chaque mois). Pass d'un an en vente si les premiers cycles sont écrits et relus. | — |
| Vers le 15 juin 2027 (1.3) | — | Annonce du quota gratuit de conseils à la demande. Rien de payant (option : avancer Famille+ si les coûts l'imposent). |
| Vers le 15 octobre 2027 (2.0) | Pass foyer ouvert, seulement avec un éditeur commun et l'accord écrit d'Apple et de Google. | Famille+ (B24, console d'abord), « Offrir Famille+ », bons. |
| Ramadan 2028 (vers la fin janvier 2028, à vérifier) | Ramadan gratuit. Veille de l'Aïd : Pass d'un an, et une ligne vers le Pass foyer. | Parcours gratuit. Après l'Aïd : une proposition de Famille+. |
| Aïd 2028 | Mesure du taux de rachat dans les consoles ; décider s'il faut tester un abonnement. | Idem pour Famille+. |

## Ce que ça change dans les décisions existantes

Tout ce qui suit est à proposer au porteur. Rien n'est modifié dans ce dépôt, ni dans le dépôt ou le canevas de Deen4kids.

### Deen4parents

- **[D-9](../decisions.md#L160) et le Pass.**
  - Le Pass de 60 jours de 2027 ne change pas : J31 à J90, 4,99, 9,99 ou 14,99 €.
  - « Offrir un Pass » ne passe plus par un code d'offre vendu : un achat intégré « Pass à offrir », puis un lien cadeau. Les codes d'offre restent gratuits (associations, presse).
  - Après J90 : « Mes mois », les fenêtres et la grille de chaque mois restent gratuits ; le cycle de chaque mois, les bilans approfondis et l'audio sont payants.
  - Le Pass d'un an lunaire : 19,99, 34,99 ou 49,99 €, dès J90 si le contenu est prêt.
- **[Cahier 19, l. 1109](../cahier-des-charges.md#L1109).** « Un abonnement annuel pour les cycles suivants est à tester après le Ramadan » devient « Un Pass d'un an, non renouvelable, après le Ramadan ; un abonnement seulement si le taux de rachat mesuré le justifie ».
- **[Architecture 10.2](../architecture.md#L346).** « Vérification des achats sur l'appareil, sans serveur » reste vrai pour 2027. À partir du Pass d'un an, la vérification passe par le serveur, liée au compte. Les codes d'offre ne servent plus à « Offrir ».
- **Les textes qui disent « tout reste sur l'appareil » ou « pas de compte »**, à réécrire avec la décision du 14 décembre : [cahier 16.1](../cahier-des-charges.md#L957) et 16.2, [cahier 22](../cahier-des-charges.md#L1217) (« contraire au principe »), EX-DON-01, [architecture 1](../architecture.md#L9), [AGENTS 4.2](../AGENTS.md#L52), la parade de [R9](../risques.md#L144), la réponse « Que faites-vous des données ? » ([lancement](../lancement.md#L143)), la page « Ce que nous ne faisons pas ». Phrase proposée : « Tes données sont chiffrées sur ton téléphone avant de partir. Nous ne pouvons pas les lire. »
- **[D-10](../decisions.md#L171).** Avec des comptes et des données sur le serveur, l'AIPD couvre toute l'app, et elle doit être prête avant la version qui porte le compte.
- **[D-12](../decisions.md#L183).** Les comptes n'obligent à aucun indicateur d'usage : la recommandation tient. On mesure les ventes dans les consoles et par le nombre de Pass dans le registre.
- **[D-2](../decisions.md#L46) et [D-14](../decisions.md#L194).** Le Pass foyer suppose le même éditeur pour les deux apps sur chaque store. À décider tôt : l'identifiant Sign in with Apple, l'App Group et l'autorisation Family Controls sont liés à l'équipe.
- **[D-4, point 6](../decisions.md#L123) et architecture 4.2 et 4.4.** Ils disent que Deen4kids n'est qu'une app web jusqu'à l'Aïd. Le canevas décrit une app Flutter publiée dans les stores dès le 10 décembre 2026. Les achats, les bons et les liens universels ne valent que pour l'app native.
- **decisions.md.** Écrire les décisions du 14 décembre qui n'y sont pas encore : Deen4kids app compagnon ; aucun lien de Deen4kids vers Deen4parents ; compte obligatoire et données sur un serveur (la « décision sur les comptes », D-20, que cite déjà [D-4, ajustement 7](../decisions.md#L124)) ; règles de prudence (rien de Deen4parents visible par le foyer Deen4kids, aucune mention dans la vue enfant, données de l'article 9).

### Deen4kids (à proposer au porteur)

- **Famille+.** « Abonnements Famille+ » (canevas, planche ArchiTech) devient « Famille+ pour une année lunaire, sans renouvellement, par foyer », si le porteur garde ce format. Règle « Famille+ n'ajoute que du neuf ». Quota gratuit de vérification par IA annoncé dès la 1.2.
- **Rôles et données.** Une ligne « origine de Famille+ : jamais gardée ». « Offrir Famille+ » ouvert au cercle familial, si le porteur l'accepte ; l'activation reste au parent administrateur.
- **Gratuité du Ramadan.** La promesse LaunchGood couvre 2027. Proposition : le parcours du Ramadan gratuit chaque année.
- **« Rien à vendre à l'enfant ».** À écrire noir sur blanc dans le canevas : aucun achat ni aucune étoile, niveau ou parure vendus dans la vue enfant.
- **LaunchGood.**
  - Aucun palier ne donne un forfait ni Famille+. Une fonction ouverte contre un don fait hors de l'app contournerait l'achat intégré (règle 3.1.1).
  - Le palier de 100 € (« accès en avant-première aux nouveautés ») ne peut pas passer par TestFlight (règle 2.2). À reformuler, par exemple en présentation en avant-première.
  - Le statut « famille fondatrice » se limite à la liste des soutiens.
  - Ne pas annoncer de forfait payant pendant la campagne (du 4 janvier au 5 février 2027) : cela renforce son caractère commercial, alors que LaunchGood doit accepter un projet porté par une société.
  - Le kit imprimable reste gratuit pour tous ; c'est aussi la contrepartie du palier de 25 €, ce que la page doit dire clairement.
- **Contrôle parental payant (2.x).** Hors de tout forfait. S'il repose sur Temps d'écran, la règle 4.10 interdit de le faire payer.
- **Licences.** Avant de vendre Famille+, l'accord écrit de la Quran Foundation doit couvrir un usage payant (canevas, planche ArchiTech : « accord écrit à obtenir »).

### L'ancien dépôt (`carnet-de-ramadan`)

- **D-03** (« points visibles, jamais échangeables », pas de boutique ni de cadeau acheté avec des points) : compatible avec l'approche, qui ne vend rien dans la vue enfant.
- **D-48 et D-49** (boutique d'impression dans l'espace parent après l'Aïd, fichier à imprimer chez soi gratuit) : absente du canevas. Si elle revient, elle se paie hors des stores (règle 3.1.3(e) ; Google interdit sa facturation pour les biens physiques), hors des forfaits, et les prénoms sortent du foyer à la commande. À trancher à part.
- **Cahier 11.2** (2027 gratuit et sans abonnement, puis un achat unique d'environ 4,99 €) : le Pass d'un an se situe entre cet achat unique et les abonnements du canevas.

## Différences entre le canevas et l'ancien dépôt

Signalées sans les trancher. Le canevas décrit l'approche actuelle.

| Sujet | Ancien dépôt (`carnet-de-ramadan`) | Canevas du 14 décembre 2026 |
|---|---|---|
| Identité | « Carnet de Ramadan », 6 à 11 ans ; D-01 : « App distincte. Deen4kids est en pause. » | Deen4kids, « le compagnon du Ramadan », 7 à 10 ans ; autres tranches en 2.x |
| Technique | App web (PWA) sans serveur, Capacitor pour les stores après l'Aïd (D-32) | App Flutter (iPhone, Android), Supabase à Paris, MVP le 10 décembre 2026 |
| Comptes | Aucun ; second parent sur le même téléphone avec le même code | Lien par courriel, foyers, rôles, console Deen4admins |
| Diffusion | Web jusqu'à l'Aïd ; France seule au lancement « pour rester hors de COPPA » | Stores dès le MVP ; « parents musulmans du monde entier » ; arabe et anglais en 1.2 |
| Recette | 2027 gratuit, sans abonnement ; puis achat unique d'environ 4,99 € ; pas de juriste pour la V1, mais un juriste requis avant toute vente (D-30 ; cahier 11.2) | Abonnements Famille+ vendus par les stores à partir de la 2.0 ; contrôle parental payant en 2.x |
| Boutique d'impression | Oui, après l'Aïd (D-48, D-49) | Absente ; carte de l'Aïd à l'écran ou imprimée, kit imprimable |
| « Rien à vendre à l'enfant » | Écrit : aucun lien, aucun achat, aucun partage dans la vue enfant (RO-14, EX-02, D-03) | Non écrit ; découle des rôles (l'enfant ne voit rien de l'abonnement) |
| Kit imprimable | Gratuit sur le site | Dans le MVP, et contrepartie du palier LaunchGood de 25 € |
| Coûts | Environ 10 à 20 € de domaine la première année, 0 € d'hébergement | Supabase, Resend, Firebase, Sentry, serveur de voix, API Claude ; aucun chiffre (à vérifier) |
| Éditeur | Au nom du porteur, puis la société marocaine (D-27) | « Porté par [nom de la société] », lieu France (LgFiche) ; l'extrait parle d'une filiale de la holding du porteur |

Les documents de Deen4parents citent encore l'ancien dépôt comme « dépôt de Deen4kids » (D-4, point 6 ; [architecture](../architecture.md#L168)).

## Risques

- **Apple peut refuser le Pass foyer.** Le seul chemin écrit pour deux apps est un abonnement auto-renouvelable, équivalent dans chaque app, sous un même compte développeur. Un Pass vendu dans une seule app et relié par un bon n'y est pas décrit. Parade : une question écrite à App Review avant de construire ; repli sur deux Pass séparés.
- **Le bon et le lien cadeau lus comme un « mécanisme maison ».** La règle 3.1.1 interdit les clés de licence et les QR codes. Parade : chaque bon et chaque lien naissent d'un achat intégré, ce que la même règle permet d'offrir. Validation écrite d'Apple et de Google.
- **Éditeurs différents.** Deen4parents est sur le compte Apple individuel et le compte Google personnel du porteur (D-2). Deen4kids serait publiée par une société en France ou une filiale (à vérifier). Une société marocaine ne peut pas vendre sur Google Play. Transférer une app touche à l'autorisation Family Controls (D-14).
- **Même éditeur, lien public.** Sous un même compte, les deux apps apparaîtront probablement côte à côte dans « Autres apps de ce développeur » (à vérifier). Ce lien existe déjà par le nom « Deen4 » (D-4).
- **Une clé de l'API d'Apple vaut sans doute pour toutes les apps d'une équipe** (à vérifier). Chaque serveur garde la sienne, et le serveur de Deen4kids n'interroge jamais les achats de Deen4parents.
- **Données de l'article 9 sur un serveur.** C'est l'« actif toxique » de [R9](../risques.md#L144) (Muslim Pro en 2020, Quittr en 2026). Parade : contenu chiffré de bout en bout, projet séparé, registre réduit au minimum, AIPD de toute l'app. Si la SARL marocaine est responsable : autorisation de la CNDP et sans doute un représentant dans l'Union (D-2).
- **Clé perdue.** Sans clé de secours ni trousseau, l'historique est perdu ; le support ne peut rien. Le verrou, le programme et les Pass restent (le registre est en clair).
- **Règle 5.1.1(v).** Un écran de connexion obligatoire risque un refus et coûte des installations. Parade : le compte créé en silence.
- **Calendrier (R7).** Comptes, copie chiffrée et suppression du compte dans deux apps natives avant P4 alourdissent le rang 9 (Pass avant J28). Parade : le Pass de 2027 n'a pas besoin du compte ; « Offrir » peut venir après l'Aïd.
- **Téléphone partagé.** Un enfant qui ouvre Deen4parents peut voir l'écran du Pass foyer, qui nomme les deux apps. Parade : Mes achats derrière Face ID, verrouillage de l'app proposé. Les reçus et l'historique du store restent visibles.
- **Recette.** Un Pass sans renouvellement rapporte moins si les familles ne le reprennent pas (62 % de non-rachat chez Slopes, un seul cas). Les coûts récurrents de Deen4kids ne sont pas chiffrés. Parade : l'offre revient à chaque Aïd ; mesure dans les consoles ; abonnement en option.
- **Trois prix pour un même contenu.** App Review pourrait les lire comme des variantes du même produit (règle 3.1.2(b)). Précédent : « Ramadan: Prayer & Quran » vend un accès à vie à 1,99, 4,99, 9,99 ou 19,99 $ au choix ([App Store](https://apps.apple.com/app/id987002069)).
- **Retirer du gratuit.** Des fonctions gratuites en 1.2 et 1.3 qui deviendraient payantes en 2.0 provoqueraient de la colère. Parade : Famille+ n'ajoute que du neuf.
- **Contenus.** Un cycle par mois lunaire, ce sont onze cycles par an à écrire et à faire relire, avec des validateurs déjà rares ([R8](../risques.md#L135)). Parade : des cycles courts, repris d'une année à l'autre.
- **« Monétiser la foi » (R10).** Des Pass dans deux apps religieuses. Parade : le Ramadan gratuit chaque année dans les deux, « Je ne peux pas payer », aucun compte à rebours.
- **Catégorie Enfants de Deen4kids** non tranchée. Hors de cette catégorie, le nom risque la règle 5.1.4 ; dedans, Sentry et Firebase sont à revoir. Dans tous les cas, l'achat se fait derrière une porte parentale.
- **Diffusion mondiale de Deen4kids.** La campagne vise les « parents musulmans du monde entier ». Aux États-Unis, la loi COPPA s'applique aussi à un éditeur étranger dont le service vise des enfants ; elle demande l'accord vérifiable d'un parent avant de collecter une donnée d'un enfant de moins de 13 ans, et un enregistrement de sa voix en est une ([FTC](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions)). L'ancien dépôt limitait la diffusion à la France pour cette raison. À trancher avec le juriste avant de vendre Famille+ hors de l'UE.
- **Licences.** Accord écrit de la Quran Foundation pour un usage payant ; la traduction Hamidullah n'est permise qu'en usage non commercial, si elle est utilisée (à vérifier).

## Décisions à prendre par le porteur

| Question | Recommandation | Échéance |
|---|---|---|
| Format des trois forfaits : Pass d'une année lunaire sans renouvellement, ou abonnement annuel auto-renouvelable ? | Pass pour les trois ; l'abonnement seulement si le taux de rachat mesuré à l'Aïd 2028 est trop bas. | avec D-9, 25 janvier |
| D-9 pour 2027 : garder le Pass de 60 jours tel quel ? | Oui : J31 à J90, 4,99, 9,99 ou 14,99 €. | 25 janvier |
| « Offrir un Pass » : par code d'offre ou par achat intégré et lien cadeau ? | Achat intégré « Pass à offrir » et lien cadeau ; codes gratuits seulement. Après l'Aïd si le serveur n'est pas prêt. | 25 janvier |
| Après J90, qu'est-ce qui reste gratuit ? | La liste du cahier, « Mes mois », les fenêtres et la grille de chaque mois ; payants : le cycle du mois, les bilans approfondis, l'audio. | 25 janvier |
| Le Pass d'un an : dès J90 en 2027, ou à la veille de l'Aïd 2028 ? | Dès J90 si les premiers cycles sont écrits et relus ; sinon 2028. Prix : 19,99, 34,99 ou 49,99 €. | 25 janvier |
| Le compte Deen4parents : créé en silence, ou avec un écran de connexion ? | En silence ; « Protéger mon compte » avec Apple, Google ou une clé de secours. | avant P4, 8 janvier |
| Connexion par lien envoyé par courriel dans Deen4parents ? | Non par défaut (téléphone partagé) ; si oui, expéditeur et objet neutres. | avant P4 |
| Chiffrement de bout en bout du contenu de Deen4parents ? | Oui, en acceptant qu'une clé perdue fasse perdre l'historique. | avant P4 |
| L'espace discret (Alcool, Regard) : dans la copie chiffrée, ou seulement sur le téléphone ? | Au choix du porteur ; le sur-téléphone protège davantage, la copie évite la perte au changement de téléphone. | avant la sortie du module |
| Compte commun aux deux apps, ou deux comptes séparés ? | Deux comptes, deux bases ; un bon qui va seulement de Deen4parents vers Deen4kids. | avant P4 |
| Authentification de Deen4parents : maison ou Supabase ? | Maison (vérifier les jetons d'Apple et de Google), pour garder le serveur remplaçable ; Supabase si le temps manque. | avant P4 |
| Le compte dans la première version, ou en mise à jour ? | Selon l'AIPD et le temps ; les forfaits n'en ont pas besoin en 2027. | 4 janvier (avec D-10) |
| Un même éditeur pour les deux apps sur chaque store : lequel, et quand ? | Oui, à choisir avec le juriste ; sans lui, pas de Pass foyer. | avec D-14, 18 décembre |
| Partage familial d'Apple sur les produits ? | Jamais activé, dans les deux apps (choix définitif chez Apple). | avant de créer les produits |
| Famille+ : contenu, prix, format et date ? | Ma bibliothèque, rendez-vous de la nouvelle lune, quota élevé d'IA ; 24,99, 39,99 ou 59,99 € par foyer ; une année lunaire ; 2.0. Règle « que du neuf ». | avant la 2.0 |
| Le parcours du Ramadan de Deen4kids gratuit chaque année, pas seulement en 2027 ? | Oui, comme dans Deen4parents. | avant le lancement LaunchGood, 4 janvier |
| Les temps de la saison 2 hors du parcours (Rajab, Chawwal) : gratuits ou dans Famille+ ? | Dans Famille+ ; la préparation et le mois restent gratuits. Le dire aux donateurs LaunchGood, dont le surplus doit financer cette initiation. | avant la 2.1 |
| « Je ne peux pas payer » dans Deen4kids ? | Oui, un par foyer et par an, sans question. | avant la 2.0 |
| « Offrir Famille+ » : parent administrateur seul, ou aussi le second parent et le cercle familial ? | Tout adulte du foyer ou du cercle ; activation par le parent administrateur seul. | avant la 2.0 |
| Le forfait all : nom, contenu, prix ? | « Pass foyer », avec sa ligne ; Pass parents du payeur et bon Famille+ ; 34,99, 59,99 ou 84,99 € ; le second adulte n'est pas couvert. | avant la 2.0 |
| Où vendre le Pass foyer ? | Dans Deen4parents seulement ; jamais dans Deen4kids, les fiches, ni LaunchGood. | avant la 2.0 |
| Question écrite à Apple et à Google sur le bon et le lien cadeau ? | Oui, avant d'écrire le code du bon. | été 2027 |
| Téléphone partagé : réglage « Des enfants utilisent parfois ce téléphone » ? | Oui : Mes achats derrière Face ID, notifications sans aperçu, verrouillage de l'app conseillé ; à tester au prototype avec Stop. | avant P4 |
| Noms affichés ? | « Pass » (Pass parents dans nos documents), « Famille+ », « Pass foyer » ; jamais « famille » pour le forfait all, ni « parents » dans le nom affiché du Pass. | avant toute annonce |
| Contrôle parental payant (2.x) ? | Hors de tout forfait ; le définir sans Temps d'écran ou le retirer. | avant la 2.x |
| LaunchGood : paliers et « famille fondatrice » ? | Aucun accès payant contre un don ; palier de 100 € reformulé ; « famille fondatrice » = liste des soutiens. | avant le 4 janvier |
| Catégorie Enfants d'Apple et public cible Google pour Deen4kids ? | À trancher avec le juriste avant la soumission de la 2.0. | avant la 2.0 |
| Écrire dans decisions.md les décisions et règles du 14 décembre ? | Oui : app compagnon, aucun lien de Deen4kids vers Deen4parents, compte obligatoire, règles de prudence. | dès maintenant |
| Contradictions entre dépôts : app web ou native dans D-4 point 6 ; achat unique ou abonnements ; boutique d'impression ? | Corriger D-4 point 6 d'après le canevas ; dire si la boutique est abandonnée. | dès maintenant |

## Notes du jury

Trois propositions, chacune notée sur 10 pour cinq critères.

| Critère | A. Vie privée (« rien de lisible ne quitte le téléphone ») | B. Revenu | C. Rituel de la famille |
|---|---|---|---|
| Règles des stores et des enfants | 7 | 7 | 7 |
| Promesses des deux apps | 9 | 5 | 8 |
| Faisabilité 2027, canevas, comptes obligatoires | 6 | 6 | 7 |
| Clarté pour un parent | 6 | 6 | 8 |
| Revenu pour l'éditeur | 4 | 9 | 6 |
| **Total sur 50** | **32** | **33** | **36** |

**A. Vie privée.**
- Stores et enfants, 7 : côté enfants tout est juste, mais le « Pass offert » par une preuve signée sans registre, et la preuve d'achat d'une app reçue par le serveur de l'autre, sortent des chemins écrits d'Apple.
- Promesses, 9 : c'est elle qui garde le mieux l'esprit de la promesse tombée, sans achat sur le serveur de Deen4parents, sans lien durable, sans mention de Deen4parents dans Deen4kids.
- Faisabilité, 6 : 2027 suit D-9 et Famille+ attend la 2.0, mais elle n'utilise pas pour les forfaits le compte que le porteur vient de rendre obligatoire, et le passage d'iPhone à Android reste incertain.
- Clarté, 6 : le Pass de 60 jours puis d'un an se comprend, mais le « forfait complet » demande un rattachement, et un second parent peut se demander d'où vient Famille+.
- Revenu, 4 : prix bas, aucun renouvellement, remboursements non suivis et fraude acceptée dans les deux apps.

**B. Revenu.**
- Stores et enfants, 7 : c'est la plus proche du chemin écrit d'Apple (compte, serveur, notifications, propagation de l'achat), mais un forfait foyer vendu dans une seule app et la place d'un second adulte restent à faire accepter.
- Promesses, 5 : un registre durable relie des comptes Deen4parents à des foyers Deen4kids, et le payeur voit la « place occupée » de l'adulte invité, deux façons de révéler l'usage d'une app qui parle de porno et d'alcool.
- Faisabilité, 6 : le Pass de 2027 et Famille+ en 2.0 tiennent, mais le suivi serveur des abonnements, des places et des liaisons pèse sur R7 puis sur la 2.0.
- Clarté, 6 : les prix sont nets, mais Pass puis abonnement la même année, places, liaison et déliaison font beaucoup de notions pour un parent.
- Revenu, 9 : renouvellements, offre mensuelle, foyer à 59,99 € par an et recettes étalées sur l'année.

**C. Rituel de la famille.**
- Stores et enfants, 7 : tout passe par l'achat intégré et rien de Deen4kids ne pointe vers Deen4parents, mais le bon et le lien cadeau sortent du chemin écrit d'Apple et demandent un accord écrit.
- Promesses, 8 : Deen4kids ne garde jamais l'origine, les cadeaux de la famille rendent les bons indiscernables et le second adulte n'est pas exposé ; seul le serveur de Deen4parents connaît les achats liés au compte.
- Faisabilité, 7 : elle garde D-9 en 2027 avec un repli sur l'appareil, place Famille+ en 2.0 et s'appuie sur les comptes obligatoires, au prix d'un écart avec les « abonnements Famille+ » du canevas.
- Clarté, 8 : une seule règle pour les trois forfaits, « le Ramadan est offert, le reste de l'année se prend en Pass », d'une Aïd à l'autre.
- Revenu, 6 : pas de renouvellement automatique, mais l'offre revient à chaque Aïd et les cadeaux de la famille ajoutent des ventes.

**Ce que la synthèse prend à chacune.**
- **Base : C.** Trois Pass d'une année lunaire, deux comptes séparés, le bon à sens unique, « Offrir Famille+ » pour rendre les bons indiscernables, le second adulte non couvert.
- **De A** : le compte créé en silence, face à la règle 5.1.1(v) ; le chiffrement de bout en bout du contenu ; « Mes mois » gratuit ; « Je ne peux pas payer » gardé hors du serveur ; la cordée jamais reliée au compte ; le nom « Pass » plutôt que « forfait parents ».
- **De B** : le registre des droits avec `appAccountToken` et les notifications de remboursement ; l'empreinte de l'identifiant Apple propre à chaque serveur ; le verrouillage de l'app par Face ID et la ligne sur le partage familial ; « Famille+ n'ajoute que du neuf » et le quota gratuit annoncé dès la 1.2 ; l'abonnement gardé comme option mesurée.
- **Ajouté par la synthèse** : la liste signée des bons annulés, qui évite tout appel d'un serveur à l'autre ; le réglage « Des enfants utilisent parfois ce téléphone ».

## Sources

**Apple**
- [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) (règles 1.3, 2.2, 2.3.8, 3.1.1, 3.1.2, 3.1.3, 4.10, 5.1.1(v), 5.1.4)
- [Offering a subscription across multiple apps](https://developer.apple.com/documentation/storekit/offering-a-subscription-across-multiple-apps)
- [Auto-renewable subscriptions](https://developer.apple.com/app-store/subscriptions/)
- [App Bundles](https://developer.apple.com/app-store/app-bundles/)
- [Bundles et Suites](https://developer.apple.com/app-store/subscriptions/bundles-and-suites/)
- [Create non-renewing subscriptions](https://developer.apple.com/help/app-store-connect/manage-subscriptions/create-non-renewing-subscriptions)
- [appAccountToken](https://developer.apple.com/documentation/storekit/product/purchaseoption/appaccounttoken(_:)) ; [Transaction.currentEntitlements](https://developer.apple.com/documentation/storekit/transaction/currententitlements) ; [App Store Server Notifications](https://developer.apple.com/documentation/appstoreservernotifications)
- [Supporting Family Sharing in your app](https://developer.apple.com/documentation/storekit/supporting-family-sharing-in-your-app) ; [partage des achats, organisateur](https://support.apple.com/108774)
- [Schedule 2 and 3, article 3.13](https://developer.apple.com/support/downloads/terms/schedules/Schedule-2-and-3-English.pdf) (version 127 du 13 octobre 2026)
- [App privacy details](https://developer.apple.com/app-store/app-privacy-details/)
- [Sign in with Apple, WWDC 2022](https://developer.apple.com/videos/play/wwdc2022/10122/)
- [Small Business Program](https://developer.apple.com/app-store/small-business-program/)
- [Verrouiller une app avec Face ID sous iOS 18, MacRumors](https://www.macrumors.com/how-to/ios-18-how-to-lock-and-hide-iphone-apps/)

**Google**
- [Families Policies](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en)
- [Understanding Google Play's Payments policy](https://support.google.com/googleplay/android-developer/answer/10281818?hl=en)
- [Sell products across apps with cross-sell](https://developer.android.com/google/play/billing/cross-sell)
- [Bibliothèque familiale de Google Play](https://support.google.com/googleplay/answer/7007852?hl=en)
- [Promo code developer terms](https://play.google/promo-code-developer-terms/)
- [BillingFlowParams.Builder (obfuscatedAccountId)](https://developer.android.com/reference/com/android/billingclient/api/BillingFlowParams.Builder) ; [Real-time developer notifications](https://developer.android.com/google/play/billing/rtdn-reference)
- [Data safety, données chiffrées de bout en bout](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en)

**Droit**
- Code de la consommation, articles L215-1-1 et L221-28 (cités dans [cahier 20](../cahier-des-charges.md#L1177))
- [FTC, COPPA FAQ](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions)

**Marché** (relevés du 14 décembre 2026, App Store France sauf mention)
- [Muslim Pro](https://apps.apple.com/fr/app/id388389451), [Pillars](https://apps.apple.com/fr/app/id1559086853), [Quranly](https://apps.apple.com/fr/app/quranly/id1559233786), [Coran Pro](https://apps.apple.com/FR/app/id537070378)
- [SalahMode](https://apps.apple.com/app/id6758681934), [Sunnah Lock](https://apps.apple.com/app/id6806224887) (App Store américain) ; [Ramadan: Prayer & Quran](https://apps.apple.com/app/id987002069)
- [Miraj](https://apps.apple.com/fr/app/id1222528421), [Muslim Story](https://apps.apple.com/fr/app/muslim-story/id6450928102), [Lingokids](https://apps.apple.com/FR/app/id1002043426), [Quran Era](https://apps.apple.com/fr/app/quran-era/id1582134218), [Muslim Kids TV](https://apps.apple.com/fr/app/muslim-kids-tv/id1189900377)
- [Apple One, France](https://www.apple.com/fr/apple-one/) ; [Spotify Premium, France](https://www.spotify.com/fr/premium/)
- [Muslim Pro et Durioo+, communiqué du 26 février 2025](https://www.gobi.vc/news/bitsmedia-and-durioo-forge-strategic-alliance-to-transform-the-digital-muslim-experience-for-ramadan-2025)
- [Slopes Diaries #29](https://blog.curtisherbert.com/slopes-diaries-29-a-disappearing-trick/)
- [RevenueCat, State of Subscription Apps 2026](https://www.revenuecat.com/state-of-subscription-apps-2026/)
- [Insee, niveau de vie des immigrés, 2024](https://www.insee.fr/fr/statistiques/7941405)

**Ce dépôt (Deen4parents)**
- [decisions.md](../decisions.md) : D-2, D-3, D-4, D-9, D-10, D-12, D-13, D-14, D-19
- [cahier-des-charges.md](../cahier-des-charges.md) : sections 7.8, 16, 19, 20, 22
- [architecture.md](../architecture.md) : sections 1, 6, 10.2, 13
- [risques.md](../risques.md) : R7, R8, R9, R10
- [lancement.md](../lancement.md) : portes P4, P6, P9 ; réponses préparées
- [AGENTS.md](../AGENTS.md) : 4.2, 4.4, 4.6
- [recherche/croissance-viralite.md](croissance-viralite.md)

**Deen4kids**
- Canevas partagé par le porteur le 14 décembre 2026 (« voici l'approche deen4kids »), planches ArchiTech, FeuilleRoute, OrdreConstruction, RolesDonnees, PlanEcrans, MvpAid, LgCampagneFR, LgFiche. Copie de travail hors dépôt.
- Ancien dépôt `carnet-de-ramadan`, en lecture seule : `decisions.md` (D-01, D-03, D-27, D-30, D-32, D-48, D-49), `cahier-des-charges.md` (11.2, RO-14), `deen4kids-extrait.md` (CDC §3.3, note de cadrage).
