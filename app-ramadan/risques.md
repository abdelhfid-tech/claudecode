# Risques et faisabilité

Étape 0.5 du framework. Ce fichier liste les risques qui peuvent tuer le projet ou blesser quelqu'un, avec pour chacun une parade et un responsable. Il fixe aussi ce que le prototype jetable de la semaine 1 doit démontrer.

- **Date** : 4 décembre 2026.
- **Échéance** : 1er Ramadan 1448, attendu le lundi 8 février 2027. Il reste 9 semaines et 3 jours.
- **Échelles.** Probabilité : faible, moyenne, élevée. Impact : modéré (gêne, retard court), fort (fonction perdue, retard de lancement), critique (pas de lancement avant le Ramadan, ou dommage pour une personne).
- **Sources.** Les constats viennent des rapports de recherche de la session (plateforme iOS, plateforme Android et stack, conformité et sécurité, croissance). Les points marqués « non vérifié » le restent tant qu'un humain ne les a pas confirmés.

## 1. Synthèse

| # | Risque | Probabilité | Impact | Tue le projet ? | Responsable |
|---|---|---|---|---|---|
| R1 | L'autorisation Family Controls d'Apple arrive trop tard | moyenne à élevée | critique | **oui** pour le verrou iOS | décideur |
| R2 | La revue de l'App Store prend plusieurs semaines en janvier | élevée | critique | **oui** pour le lancement iOS | décideur |
| R3 | Stop ne peut pas poser le bouclier sans ouvrir l'app | moyenne | modéré | non | agent codeur |
| R4 | Le moteur de planification laisse un bouclier coincé, ou n'en pose pas | moyenne | fort | non, mais peut ruiner la réputation | agent codeur, décideur |
| R5 | Le statut de l'éditeur et les comptes des stores retardent tout | élevée | critique | **oui** si rien n'est lancé cette semaine | décideur |
| R6 | Android : services tués par les fabricants, refus de Google Play | moyenne à élevée | fort | non | agent codeur, décideur |
| R7 | Le périmètre ne tient pas en cinq semaines de construction | élevée | fort | non, si l'ordre de coupe est respecté | décideur |
| R8 | Les trois validateurs ne sont pas disponibles à temps | moyenne à élevée | critique | **oui**, la publication est conditionnée à leur relecture | décideur |
| R9 | Perte de confiance : fuite, soupçon de collecte, comparaison avec des affaires passées | faible par conception | critique | oui, en réputation | décideur, agent codeur |
| R10 | Controverse religieuse ou politique | moyenne | fort | non | décideur, référent religieux |

**Lecture.** Quatre risques peuvent empêcher un lancement avant le Ramadan : R1, R2, R5 et R8. Aucun n'est technique, ce que le framework annonçait. Les quatre se jouent **cette semaine et la suivante**, par des démarches que seul le décideur peut faire.

## 2. Les risques majeurs

### R1. L'autorisation Family Controls arrive trop tard

- **Constat.** Apple exige une autorisation de distribution pour l'app **et pour chaque extension** (Monitor, ShieldConfiguration, ShieldAction, Report). Aucun délai n'est publié. Les forums rapportent de 1 jour à plus d'un mois, et des extensions restées bloquées alors que l'app était approuvée. Sans elle, il n'y a ni TestFlight ni App Store : seulement des builds installés depuis Xcode. ([Apple](https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement), [forum 827181](https://developer.apple.com/forums/thread/827181), [forum 774455](https://developer.apple.com/forums/thread/774455))
- **Parade.**
  1. Créer, dès l'ouverture du compte Apple (D-2 : compte de la SARL dès son D-U-N-S, ou compte individuel de secours ouvert le week-end du 12-13 décembre), au plus tard le 18 décembre, tous les identifiants définitifs (app, Monitor, ShieldConfiguration, ShieldAction, Report, widget) et l'App Group. Un identifiant changé plus tard relance la procédure. Depuis D-8 (natif), Deen4grands choisit elle-même les suffixes : `<base>.Monitor`, `<base>.ShieldConfiguration`, `<base>.ShieldAction`, `<base>.Report`, `<base>.Widgets` (`architecture.md`, section 3.2).
  2. Déposer une demande par identifiant, avec une description détaillée qui présente Deen4grands d'abord comme un outil pour gérer son propre usage du téléphone (objet principal exigé par le contrat d'Apple, clause 3.3.3(P)) : usage individuel et volontaire, verrou à l'heure des prières, budget du jour, captures des planches de `design/`.
  3. Sans réponse au bout de 10 jours : ticket au support technique d'Apple avec l'identifiant de l'équipe.
  4. **Plan B « iOS doux »** : si l'autorisation n'est pas là le 8 janvier, l'app iOS sort sans bouclier. Elle garde les fenêtres, les trente carreaux, Stop (qui ouvre l'app sur le protocole), les rappels de prière, le programme et la cordée. Le verrou complet arrive par une mise à jour pendant le Ramadan. Android porte le verrou complet dès le départ.
  5. **Report seul en retard** : si l'extension Report n'est pas autorisée vers le 28 décembre, elle est retirée de la version du 8 janvier. « Mon temps d'écran » est remplacé par le guide vers Réglages, Temps d'écran, et la vue arrive par une mise à jour soumise vers le 25 janvier, qui peut ne pas être en ligne avant J1. La ligne de base se lit donc dans Réglages, Temps d'écran (cahier, section 7.8). Le budget du jour, qui passe par Monitor et ShieldAction, n'en dépend pas.
- **Signal d'alerte.** Pas de réponse au 18 décembre.
- **Responsable.** Décideur (titulaire du compte Apple).

### R2. La revue de l'App Store prend plusieurs semaines

- **Constat.** Apple annonce 90 % des soumissions examinées en moins de 48 heures. En octobre et novembre 2026, les forums signalent pourtant des attentes de 1 à 7 semaines. Les fêtes de fin d'année ralentissent habituellement la revue. ([Apple](https://developer.apple.com/distribute/app-review/), [forum 852670](https://developer.apple.com/forums/thread/852670?page=6))
- **Parade.**
  1. **Première soumission complète entre le 4 et le 8 janvier**, avec une version « socle » si la version complète n'est pas prête (voir R7).
  2. Note pour l'examinateur préparée dès décembre : vidéo du parcours, autorisation individuelle, apps toujours ouvertes, gratuité de tout ce qui utilise Temps d'écran (règle 4.10), vocabulaire non médical.
  3. Demande de **revue accélérée** en citant le Ramadan comme événement daté.
  4. Prévoir **un cycle de refus**. La date limite absolue de soumission est le **20 janvier** ; au-delà, le lancement iOS avant le Ramadan devient improbable.
  5. **Rejets automatiques (règle 2.5.1)** : des apps dûment autorisées à utiliser Temps d'écran ont été rejetées pour « API non publiques » ([forum 838802](https://developer.apple.com/forums/thread/838802), [forum 858509](https://developer.apple.com/forums/thread/858509)). Avant l'envoi : vérifier les droits de chaque extension (`codesign -d --entitlements`), et avec `otool -L` qu'aucun widget ni framework dynamique ne lie FamilyControls, ManagedSettings ou DeviceActivity sans l'autorisation (piste de la communauté, non vérifiée). En cas de rejet, répondre dans le centre de résolution avec ces preuves, puis demander une assistance technique (TSI) si besoin.
  6. Après la première approbation, **sortie publique immédiate** : l'app gagne ses premières notes pendant Sha'ban. La précommande ne sert que s'il faut retenir la sortie, par exemple pour attendre Android ; elle donne alors un lien App Store pour la campagne et installe l'app le jour de la sortie.
- **Signal d'alerte.** Aucune décision 10 jours après la soumission.
- **Responsable.** Décideur.

### R3. Stop ne peut pas poser le bouclier sans ouvrir l'app

- **Constat.** Le contrôle Stop du Centre de contrôle peut lancer l'app en arrière-plan grâce à un `LiveActivityIntent`. Il n'est pas vérifié qu'un `ManagedSettingsStore` écrit depuis ce lancement s'applique tout de suite. Le contrôle doit aussi agir sans ouvrir l'app pour apparaître sur l'Apple Watch. ([Apple](https://developer.apple.com/documentation/appintents/liveactivityintent))
- **Parade.** Prototype du jour 3 (section 4). En cas d'échec, Stop ouvre l'app sur le protocole (`OpenIntent`), et la pause des apps commence à l'ouverture. Le cahier des charges prévoit déjà les deux cas (section 6.2). La montre passe en V1.1.
- **Responsable.** Agent codeur, sous le contrôle du décideur.

### R4. Le moteur de planification laisse un bouclier coincé, ou n'en pose pas

- **Constat.**
  - Les horaires changent chaque jour : il faut une activité par prière et par jour, sur un horizon glissant, dans la limite de 20 activités.
  - Arrêter ou relancer une activité déclenche `intervalDidEnd`, ce qui peut lever ou reposer un bouclier au mauvais moment.
  - La fenêtre d'Isha traverse minuit.
  - Un développeur a été accusé de diffuser un logiciel malveillant parce que son bouclier restait actif après la désinstallation.
  - ([forum 802242](https://developer.apple.com/forums/thread/802242), [forum 724804](https://developer.apple.com/forums/thread/724804), rapport iOS constats 5.2 et 6)
- **Parade.** Le principe d'**ouverture en cas de panne** est écrit dans l'architecture (section 4) :
  - toute pause a une heure de fin stockée, et l'extension lève tout bouclier dont l'heure de fin est passée ;
  - le bouton « Mes apps restent bloquées » lève tout en moins de 2 secondes, même hors ligne ;
  - des interrupteurs à distance existent par version du système ;
  - le moteur est un module isolé, couvert par des tests unitaires sur les cas limites (minuit, changement d'heure, redémarrage, app tuée), puis testé 7 jours sur 3 iPhone réels.
- **Signal d'alerte.** Un seul cas reproductible de bouclier resté actif.
- **Responsable.** Agent codeur pour le code ; décideur pour les tests sur appareils.

### R5. Le statut de l'éditeur et les comptes des stores retardent tout

- **Constat.**
  - Un compte Apple « organisation » exige une société, un numéro D-U-N-S et un site sur un domaine propre. En partant de zéro : création de la SASU en 1 à 3 semaines, D-U-N-S en 5 jours ouvrés au plus chez D&B, puis 2 jours ouvrés au plus avant qu'Apple le reçoive, inscription chez Apple en quelques jours à 2 semaines (délais de la SASU et d'Apple non vérifiés). Ce chemin mène **début janvier au plus tôt** pour le compte Apple, donc trop tard pour l'autorisation de R1.
  - Un compte individuel, ou celui d'une micro-entreprise, s'ouvre vite, mais affiche le nom du fondateur sur les stores. Un développeur qui agit dans un but commercial est « trader » au sens du DSA, même avant la vente du Pass. Apple affiche alors aussi une adresse ou une boîte postale, un téléphone et un e-mail.
  - Sur Google Play, un compte personnel récent doit faire tourner un test fermé de 12 testeurs pendant 14 jours avant de demander l'accès à la production.
  - ([Apple, inscription](https://developer.apple.com/programs/enroll/), [Apple, DSA](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements), [Google, test fermé](https://support.google.com/googleplay/android-developer/answer/14151465))
- **Décision du 4 décembre 2026 (D-2).** Apple : compte organisation de la SARL marocaine du décideur, dès que son D-U-N-S arrive ; sans D-U-N-S le 11 décembre, compte Apple individuel en secours. Google : compte personnel du décideur, en France, car une société marocaine ne peut pas vendre sur Google Play. La SASU n'est plus nécessaire pour le lancement. Adresse publique : celle de la SARL sur l'App Store, l'adresse personnelle du décideur sur Google Play (son choix). Points ouverts : D-U-N-S au Maroc peut-être plus lent ou payant ; versements d'Apple vers une banque marocaine ; exigence d'un compte organisation pour les apps de santé sur Google ; deux éditeurs différents selon la plateforme ; autorisation de la CNDP (loi 09-08) et représentant dans l'Union (RGPD, art. 27) ; imposition en France d'une société dirigée depuis la France (`decisions.md`, D-2). **[Relecture : juriste et expert-comptable]**
- **Mise à jour du 8 décembre 2026.** Le D-U-N-S, demandé le 8 décembre, arriverait vers le 15 à 17 décembre, trop tard. Compte Apple individuel de secours prévu le 9 décembre (`decisions.md`, D-2).
- **Point du 11 décembre 2026 : signal d'alerte atteint.** Ni compte Apple ni demande de D-U-N-S. Le décideur les fait le week-end du 12-13 décembre.
- **Point du 12 décembre 2026.** Le décideur a déjà un compte Apple Developer individuel actif, à son nom. Le blocage côté Apple est levé : identifiants et demandes Family Controls partent de ce compte. Le D-U-N-S reste à demander.
- **Parade après la décision.** Test fermé Google lancé au plus tard le 26 décembre, avec 20 à 25 testeurs. Statut « trader » déclaré avant le 4 janvier. Mentions légales côté Google Play avec le domicile et le téléphone du décideur, éditeur personne physique ([LCEN, art. 1-1](https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000801164)). Identifiants et demandes Family Controls dès l'ouverture du compte Apple (D-2 : compte de la SARL dès son D-U-N-S, ou compte individuel de secours le 11 décembre), au plus tard le 18 décembre (R1).
- **Parade d'origine** (avant la décision) : deux voies en parallèle.
  - **Voie rapide**, recommandée pour tenir l'échéance : utiliser tout de suite un compte Apple existant du décideur, ou en ouvrir un individuel, pour créer les identifiants et demander l'autorisation de R1. Sur Google, ouvrir un compte et lancer le test fermé au plus tard le 26 décembre, avec 20 à 25 testeurs pour garder une marge sur les 12 exigés.
  - **Voie société**, lancée en même temps : création de la SASU, domiciliation, D-U-N-S, domaine, compte organisation. L'app est transférée vers ce compte après le Ramadan.
  - **Point non vérifié** : la possibilité de transférer une app qui utilise Family Controls, et ce qu'il advient alors de l'autorisation. À demander au support d'Apple dès l'ouverture du compte (D-14).
  - **Adresse publique** : Apple demande le statut « trader » dès la première soumission, en janvier. Le Pass n'est pas le seul critère : la promotion de l'app et l'activité professionnelle comptent aussi. Un éditeur personne physique doit aussi donner son domicile et son téléphone dans les mentions légales ([LCEN, art. 1-1](https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000801164)). L'adresse publique se règle donc avec le juriste : boîte postale ou domiciliation pour Apple, avec un justificatif, avant le 4 janvier ; société domiciliée pour le site, avant la mise en ligne des mentions légales le 8 janvier. Le transfert de l'app attend la réponse de D-14. **[Relecture : juriste]**
- **Signal d'alerte.** Ni D-U-N-S ni compte individuel de secours au 11 décembre ; aucun compte Apple utilisable au 18 décembre.
- **Responsable.** Décideur.

### R6. Android : services tués et refus de Google Play

- **Constat.**
  - Sur Android, le verrou repose sur un service de premier plan qui surveille l'app ouverte et pose un écran par-dessus. Plusieurs fabricants (Xiaomi, Samsung, Tecno, Huawei) arrêtent agressivement ces services.
  - Google exige un type de service déclaré (`specialUse`), une déclaration « santé », et rejette souvent l'usage du service d'accessibilité.
  - (rapport Android, sections J et P ; [Google, accessibilité](https://support.google.com/googleplay/android-developer/answer/10964491))
  - **Téléphones Android Go.** Sur Android 10 édition Go, l'autorisation d'afficher par-dessus les autres apps (`SYSTEM_ALERT_WINDOW`) ne peut pas être accordée : `canDrawOverlays()` renvoie toujours faux ([Android 10, changements de comportement](https://developer.android.com/about/versions/10/behavior-changes-all)). L'écran superposé du verrou et de Stop ne s'y affiche donc pas. Le relecteur indique que le code actuel d'Android l'interdit sur tous les appareils à faible mémoire ; pour les éditions Go d'Android 11 à 16, c'est **non vérifié**. La part de ces téléphones dans le public visé est inconnue (`recherche/flou-nudite.md`).
- **Parade.**
  - Pas d'accessibilité ni de VPN en V1.
  - Téléphones à faible mémoire : vérifier en semaine 1 si le Tecno de test est une édition Go, et en emprunter une sinon. L'app détecte `ActivityManager.isLowRamDevice()` ; l'accueil le dit honnêtement, et le décideur choisit entre exclure ces appareils et un mode réduit (fenêtres, trente carreaux, Stop par notification, sans verrou).
  - Écran d'aide par marque pour exclure l'app de l'économie de batterie.
  - Écran « Verrou inactif : réparer » quand une autorisation manque ou que le service a été arrêté.
  - Tests d'endurance de 24 heures sur quatre appareils.
  - Formulations sans prétention médicale dans toutes les déclarations, et vidéo de démonstration prête.
- **Responsable.** Agent codeur pour le service ; décideur pour la console Play.

### R7. Le périmètre ne tient pas en cinq semaines de construction

- **Constat.** Le cahier décrit deux plateformes, cinq habitudes, un programme de 90 jours, une cordée chiffrée de bout en bout et deux espaces discrets. Il reste environ cinq semaines de construction avant la soumission.
- **Mise à jour du 11 décembre 2026.** Avec D-8 (natif), il y a deux interfaces et deux cœurs à écrire : la probabilité monte. L'ordre de coupe s'applique aux deux apps, rang par rang.
- **Parade : un ordre de coupe fixé à l'avance.** On coupe depuis le bas de la liste, sans discussion :

| Rang | Bloc | Sort si le temps manque |
|---|---|---|
| 1 | Fenêtres, trente carreaux, horaires, Pause, écart, aide immédiate | jamais coupé |
| 2 | Stop et son protocole, contrôle Stop | jamais coupé |
| 3 | Verrou des prières (Ferme seulement, puis Doux et Strict) | Strict et Doux passent en mise à jour pendant le Ramadan |
| 4 | Habitudes Défilement et Tabac ; leçons J1 à J10 | les leçons J11 à J30 sont livrées par paquets de contenu signés pendant le Ramadan (architecture, section 8) |
| 5 | Friction à l'ouverture, invitation tunnel | mise à jour à J10 |
| 6 | Espace discret, Alcool et Regard | sortie à la mi-Ramadan, **seulement** avec la relecture de l'addictologue |
| 7 | Cordée chiffrée et widget | mise à jour si l'AIPD n'est pas prête (D-10) |
| 8 | Carte de l'Aïd | doit être livrée avant J25 |
| 9 | Pass, programme Chawwal | doit être livré avant J28 |
| 10 | — (motifs au choix, supprimé le 4 décembre : Grenade seul, D-16) | — |
| 11 | Budget du jour et ligne de base (cahier 7.8) | mise à jour pendant le Ramadan ; la friction et l'invitation tunnel restent |
| 12 | « Mon temps d'écran » (extension Report sur iOS, écran sur Android) | mise à jour soumise vers le 25 janvier, sans garantie d'être en ligne avant J1 ; en attendant, le guide vers Réglages, Temps d'écran |

- **Responsable.** Décideur.

### R8. Les trois validateurs ne sont pas disponibles à temps

- **Constat.** Le cahier conditionne la publication à trois relectures : un addictologue ou un médecin, un référent religieux et un juriste ou DPO. Aucun n'est encore nommé. Décembre et ses fêtes réduisent les disponibilités.
- **Parade.**
  - Contacter les trois **cette semaine**, avec un périmètre écrit et borné : la liste des passages marqués **[Relecture]** du cahier et les entrées « sécurité » du registre.
  - Pour l'addictologue : un CSAPA, ou un médecin du réseau d'Addict'Aide. Pour le référent : deux personnes d'écoles différentes plutôt qu'une, ce qui protège aussi de R10. Pour le juriste : un avocat en droit du numérique, pour une revue forfaitaire.
  - **Si un validateur manque**, la partie qui dépend de lui ne sort pas : le module Alcool et Regard sans l'addictologue ; les citations sans le référent ; la cordée sans le juriste. Le socle (rangs 1 à 5 de R7) contient lui aussi des passages **[Relecture]** : étape 1 du Stop pendant le jeûne, textes du verrou, fin d'Isha, mode voyage, annuaire d'aide, contenus religieux des leçons J1 à J10. Leur relecture passe en premier.
- **Responsable.** Décideur.

### R9. Perte de confiance

- **Constat.**
  - En 2020, Muslim Pro a vu des données de localisation revendues à des courtiers liés à l'armée américaine. En 2026, l'app Quittr a exposé les habitudes intimes de centaines de milliers d'utilisateurs.
  - Un fichier de musulmans pratiquants avec leurs habitudes intimes serait un actif toxique.
  - ([Vice](https://www.vice.com/en/article/muslim-pro-location-data-military-xmode), [404 Media](https://404media.co/viral-quittr-porn-addiction-app-exposed-the-masturbation-habits-of-hundreds-of-thousands-of-users))
- **Parade.** Elle est dans l'architecture :
  - tout reste sur l'appareil, sans compte obligatoire, sans kit tiers ni indicateur d'usage ;
  - la cordée est chiffrée de bout en bout. Le serveur voit des jetons aléatoires, l'adresse IP des requêtes et le nombre de messages, jamais leur contenu ;
  - l'objectif est l'étiquette « Données non collectées », vérifiée par une capture réseau avant chaque soumission ;
  - une page publique « Ce que nous ne faisons pas » ;
  - un audit de sécurité externe de la cordée avant son ouverture, si le budget le permet.
- **Responsable.** Agent codeur pour le code ; décideur pour l'audit.

### R10. Controverse religieuse ou politique

- **Constat.**
  - Le choix d'une méthode de calcul, le verrou de la prière ou la place d'une école peuvent déclencher des polémiques.
  - Le Ramadan 2027 tombe en pleine pré-campagne présidentielle, dans un climat tendu après le rapport de mai 2025 sur l'islamisme politique.
  - L'accusation de « monétiser la foi » est fréquente dans la catégorie.
  - (rapport croissance, sections A6, G2 et G3)
- **Parade.**
  - Aucune méthode n'est présentée comme la bonne, et le verrou est présenté comme une discipline personnelle.
  - Pas de contenu propre à un courant ; deux référents d'écoles différentes.
  - Tout le Ramadan est gratuit.
  - Aucun prédicateur en ligne comme ambassadeur, aucune prise de position politique, un ton sobre.
  - Une réponse type préparée pour la presse.
- **Responsable.** Décideur, avec le référent religieux.

## 3. Risques graves, maîtrisés par conception

Ils ne menacent pas le calendrier, mais une erreur aurait un coût humain ou juridique élevé. Chacun a une parade déjà écrite dans le cahier.

| Risque | Parade | Où |
|---|---|---|
| Arrêt brutal de l'alcool chez une personne dépendante (convulsions, delirium) | Repérage de quatre questions, une seule réponse positive suffit, écran 16, mode accompagné, communication 3 à 4 semaines avant le Ramadan | cahier 7.4, registre RM-ALC |
| Basculer dans le dispositif médical | Grille de vocabulaire contrôlée en CI, aucun score interprété, relecture du juriste | cahier 15 et 20 |
| Personne en détresse sans recours | Écran « Besoin d'aide maintenant » en deux gestes depuis partout, annuaire vérifié au moins tous les 60 jours | cahier 17 |
| Seuils fantômes d'iOS 26 | L'invitation tunnel ne sanctionne jamais ; garde-fous ; le budget utilisé n'est jamais un écart et « Ce chiffre me semble faux » le lève ; interrupteurs par version | cahier 6.5 et 7.8, registre RM-TUN, RM-KS-05 |
| Partage de données d'usage, interdit par le contrat d'Apple (DPLA, 3.3.3(P)) | Le budget et « Mon temps d'écran » restent sur l'appareil ; rien n'est envoyé, même à la cordée | cahier 7.8, EX-BUD-04 |
| Rejet pour la règle 4.10 (blocage payant) | Tout ce qui utilise Temps d'écran est gratuit ; le Pass porte sur le programme après l'Aïd | cahier 19 |
| Classification d'âge plus élevée que 16+ | Questionnaire rempli honnêtement avant la première soumission, le 4 janvier 2027 ; la note calculée prime | cahier 20 |
| Nom déjà pris ou contesté. « Junna » est abandonné : GMBR Ltd l'annonce sur getjunna.com pour une app de verrou de prière, avec le même hadith. | Nom public « Deen4grands » (D-4, 14 décembre 2026). « Mahla » est abandonné : une app de bien-être « Mahlan: One Minute a Day » (مهلًا, même mot arabe) est sortie sur l'App Store le 11 novembre 2026, et « Mahlan: Short Screen Breaks » (pauses d'écran guidées) est sur Google Play. Risque propre au nouveau nom : la racine « Deen4 » n'appartient pas au porteur (deen4kids.com est enregistré par un tiers depuis le 6 novembre 2022, et des comptes @Deen4kids existent). Le nom anglais « Deen4parents » fait attendre un contrôle parental que l'app n'a pas : la fiche anglaise et la demande Family Controls disent dès la première ligne « pour tes propres habitudes ». Recherche de marque (INPI, EUIPO, OMPIC) sur DEEN4GRANDS, DEEN4PARENTS et DEEN4KIDS, et achat des domaines, avant toute campagne (D-4) | `decisions.md` |
| Un géant du marché (Muslim Pro, Mawaqit) ajoute un verrou pour le Ramadan 2027 | Ne pas vendre le verrou, devenu banal (plus de 20 apps) : vendre Stop, les fenêtres, la cordée anonyme, le français, Android et la confidentialité vérifiable | `lancement.md` |
| Numéros d'aide erronés | Chaque numéro appelé avant la soumission ; date de vérification en CI | cahier 17, EX-SEC-02 |
| Scrupules religieux aggravés par le suivi | Signal « scrupules » qui suspend le compte du module | registre RM-ORI-04 |

## 4. Le prototype jetable

**Objectif.** Démontrer en cinq jours, sur appareils réels, ce qui reste incertain. Le prototype **n'entre pas dans le dépôt du produit** : il vit dans un dépôt à part, qui sera archivé.

**Matériel.** Un Mac, trois iPhone (iOS 18, 26.5 et 27), quatre téléphones Android (Samsung, Xiaomi, Tecno, Pixel). Les builds iOS de développement n'ont pas besoin de l'autorisation de distribution.

| Jour | Question | Critère de réussite | Décision qui en dépend |
|---|---|---|---|
| 1 | Peut-on autoriser, choisir des apps, poser un bouclier à heure fixe et le lever, depuis une app SwiftUI native (D-8) ? En plus : le filtre de contenu adulte (`.auto`) posé par l'app bloque-t-il un site pour adultes dans Safari, dans Chrome et dans le navigateur intégré d'Instagram ? | Bouclier posé à la minute près et levé par l'app, sur les trois iPhone. Résultat du filtre noté pour les trois navigateurs. | Moteur iOS (section 4 de `architecture.md`) ; plan B « iOS doux » si le bouclier ne tient pas (R1). Texte honnête du filtre (cahier 7.5). |
| 2 | Le moteur de planification tient-il ? 10 activités sur 48 heures, passage de minuit (y compris une fin d'Isha moins de 15 minutes après minuit), app tuée, téléphone redémarré, `intervalDidEnd` parasite. Un seuil de budget quotidien réarmé à Maghrib. | Aucun bouclier coincé en 48 heures ; chaque bouclier de prière posé et levé à l'heure prévue. Seuil du budget déclenché à 5 minutes près, deux jours de suite, sans ouvrir l'app. | Architecture du moteur (section 4 de `architecture.md`) ; journée du budget de Maghrib à Maghrib ou de minuit à minuit (RM-BUD-08). |
| 3 | Stop agit-il sans ouvrir l'app ? Contrôle avec `LiveActivityIntent` qui écrit dans `ManagedSettingsStore`, comparé à `OpenIntent`. Une garde de 15 minutes avec un `warningTime` de 5 minutes lève-t-elle la pause à 10 minutes ? | Bouclier visible dans Instagram en moins de 3 secondes après le toucher. Pause de 10 minutes levée par « Rouvrir » à l'heure prévue, et au plus tard à 15 minutes sans action. | R3 ; Stop sur l'Apple Watch en V1.1 ou jamais ; durée par défaut de la pause (D-5). |
| 4 | Le verrou Android survit-il ? Service de premier plan, `UsageStatsManager`, écran superposé, tuile des réglages rapides. Que se passe-t-il sur un téléphone Go ou à faible mémoire ? | Écran posé en moins d'une seconde ; service vivant après 24 heures écran éteint sur les quatre appareils. Sur un téléphone Go, l'app détecte l'absence d'écran superposé et le dit. | R6 ; liste des marques à aider dans l'accueil ; sort des téléphones Go. |
| 5 | Les signaux secondaires sont-ils fiables ? Seuil de 15 minutes avec les garde-fous, alarme AlarmKit avec un son d'adhan, détection « écran vers le bas » app ouverte. | Moins d'un déclenchement fantôme sur 10 après garde-fous ; alarme sonore en mode silencieux ; détection fiable. | Seuils du registre ; option alarme en V1 ou non. |

### Résultats du prototype

À remplir par le décideur à la fin de la semaine 1.

| Jour | Résultat | Écart avec le critère | Décision prise |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |
| 4 | | | |
| 5 | | | |

## 5. Le budget

Estimations à confirmer : ce ne sont pas des devis.

| Poste | Montant | Remarque |
|---|---|---|
| Apple Developer | 99 USD par an | |
| Google Play | 25 USD une fois | |
| D-U-N-S de la SARL marocaine | gratuit par l'outil d'Apple, ou payant par un représentant de D&B au Maroc selon une source non officielle ; la SASU n'est plus prévue (D-2) | non vérifié |
| Représentant dans l'Union (RGPD, art. 27), expert-comptable | à chiffrer avec le juriste (D-2) | non vérifié |
| Domaine, site et e-mail professionnel (exigés pour le compte organisation Apple) | 20 à 100 € par an | |
| Mac | si le décideur n'en a pas | indispensable pour iOS |
| Téléphones de test d'occasion | environ 1 500 à 2 500 € pour 3 iPhone et 4 Android | une partie peut venir de proches |
| Relectures (addictologue, référent, juriste) | à négocier au forfait | le poste le plus incertain |
| Serveur de la cordée (Supabase Pro, Paris) | 25 USD par mois | ([Supabase](https://supabase.com/pricing)) |
| Abonnement à un agent de code | selon l'outil | |
| Campagne de lancement | 0 à quelques milliers d'euros | voir `lancement.md` |

## 6. Critère de sortie de l'étape 0.5

- [x] Les risques majeurs sont listés, chacun avec une parade et un responsable.
- [ ] Les démarches de R1, R5 et R8 sont lancées (voir `lancement.md`, semaine 1).
- [ ] Le prototype jetable est fait et ses résultats sont consignés ci-dessus.
- [ ] Le budget est confirmé par le décideur.
