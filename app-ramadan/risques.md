# Risques et faisabilité

Étape 0.5 du framework. Ce fichier liste les risques qui peuvent tuer le projet ou blesser quelqu'un, avec pour chacun une parade et un responsable. Il fixe aussi ce que le prototype jetable de la semaine 1 doit démontrer.

- **Date** : 4 décembre 2026.
- **Mise à jour du 14 décembre 2026 (D-20).** Le porteur a décidé des comptes obligatoires pour tous, et l'envoi des données de l'app sur un serveur (« Tout, compte obligatoire »). Il a précisé le même jour : « On n'est pas obligé de parler de porno ou d'alcool » ; « Ou alors c'est chiffré trouve le bon moyen ». R2, R5, R7, R8 et R9 sont revus. R11 à R17 sont ajoutés, ainsi que six lignes à la section 3. Le moyen proposé (coffre chiffré de bout en bout, rien de visible) est dans `recherche/comptes-deen4parents.md` et `architecture.md`, section 15. Ce qui n'est pas tranché par le porteur reste marqué « proposé » ou « à trancher ».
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
| R9 | Perte de confiance : fuite, soupçon de collecte, comparaison avec des affaires passées | moyenne depuis D-20 (faible par conception jusqu'au 14 décembre 2026) | critique | oui, en réputation | décideur, agent codeur |
| R10 | Controverse religieuse ou politique | moyenne | fort | non | décideur, référent religieux |
| R11 | Fuite du fichier des comptes, ou erreur dans le chiffrement du coffre | moyenne | critique | oui, en réputation | décideur, agent codeur |
| R12 | L'AIPD de toute l'app, l'avis du juriste ou la déclaration à l'ANSSI ne sont pas prêts à temps | élevée | critique | **oui** pour le lancement avec compte | décideur, juriste |
| R13 | L'app relève de l'hébergement de données de santé (HDS) | faible | critique | **oui** si Supabase doit être remplacé avant le lancement | décideur, juriste |
| R14 | Effacement incomplet du compte, ou coffre perdu pour toujours | moyenne | fort | non | agent codeur, décideur |
| R15 | Coût récurrent du serveur et sortie plus lourde | moyenne | modéré | non | décideur |
| R16 | Le compte et ses démarches font glisser le calendrier | élevée | fort | non, si l'ordre de coupe est respecté | décideur, agent codeur |
| R17 | Le cloisonnement avec Deen4kids cède : un foyer voit les habitudes d'un adulte | faible si deux comptes séparés ; moyenne sinon | critique | oui, en réputation, et dommage pour une personne | décideur, agent codeur |

**Lecture.** Quatre risques peuvent empêcher un lancement avant le Ramadan : R1, R2, R5 et R8. Aucun n'est technique, ce que le framework annonçait. Les quatre se jouent **cette semaine et la suivante**, par des démarches que seul le décideur peut faire.

**Mise à jour du 14 décembre 2026 (D-20).** Deux risques de plus peuvent empêcher un lancement avec compte : R12 (AIPD, juriste, ANSSI) et R13 (HDS, peu probable). R16 peut faire glisser l'espace discret et la cordée. Comme les quatre premiers, R12 et R13 se jouent par des démarches que seul le décideur peut lancer, **avant le 18 décembre**.

## 2. Les risques majeurs

### R1. L'autorisation Family Controls arrive trop tard

- **Constat.** Apple exige une autorisation de distribution pour l'app **et pour chaque extension** (Monitor, ShieldConfiguration, ShieldAction, Report). Aucun délai n'est publié. Les forums rapportent de 1 jour à plus d'un mois, et des extensions restées bloquées alors que l'app était approuvée. Sans elle, il n'y a ni TestFlight ni App Store : seulement des builds installés depuis Xcode. ([Apple](https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement), [forum 827181](https://developer.apple.com/forums/thread/827181), [forum 774455](https://developer.apple.com/forums/thread/774455))
- **Parade.**
  1. Créer, dès l'ouverture du compte Apple (D-2 : compte de la SARL dès son D-U-N-S, ou compte individuel de secours ouvert le week-end du 12-13 décembre), au plus tard le 18 décembre, tous les identifiants définitifs (app, Monitor, ShieldConfiguration, ShieldAction, Report, widget) et l'App Group. Un identifiant changé plus tard relance la procédure. Depuis D-8 (natif), Deen4parents choisit elle-même les suffixes : `<base>.Monitor`, `<base>.ShieldConfiguration`, `<base>.ShieldAction`, `<base>.Report`, `<base>.Widgets` (`architecture.md`, section 3.2). Depuis D-20 (14 décembre 2026) : aucun identifiant, aucun groupe d'apps ni groupe de trousseau ne nomme une habitude (cahier, EX-DIS-04). Un identifiant ne se change plus après la demande : la règle vaut dès maintenant.
  2. Déposer une demande par identifiant, avec une description détaillée qui présente Deen4parents d'abord comme un outil pour gérer son propre usage du téléphone (objet principal exigé par le contrat d'Apple, clause 3.3.3(P)) : usage individuel et volontaire, verrou à l'heure des prières, budget du jour, captures des planches de `design/`.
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
- **Mise à jour du 14 décembre 2026 (D-20).** Le compte obligatoire ajoute trois motifs de refus possibles.
  - **Règle 5.1.1(v)** : « If your app doesn't include significant account-based features, let people use it without a login » ([Apple](https://developer.apple.com/app-store/review/guidelines/)). Or le verrou, Stop et l'aide marchent sans compte. Parade : la note pour l'examinateur dit ce que le compte apporte (sauvegarde chiffrée, changement de téléphone, Pass sur plusieurs appareils, puis le Pass commun avec Deen4kids) ; la suppression du compte se fait dans l'app ([Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/)) ; repli « compte sans adresse » (proposé, D-20, question 2).
  - **Règle 5.1.1(ix)** : une app aux données sensibles publiée depuis le compte individuel du porteur (D-2, D-14). Probable, à vérifier : poser la question à Apple maintenant.
  - **Accès de démonstration** : Apple demande des informations de connexion pour la revue. Un code envoyé par courriel n'arrive pas à l'examinateur. Proposé (D-20, question 18) : un code fixe pour une seule adresse de revue, actif seulement pendant les revues, et le serveur en marche.
  - La note pour l'examinateur décrit aussi **en clair** les modules discrets, le seuil de 18 ans et l'espace discret : Apple interdit les fonctions cachées (règle 2.3.1 ; cahier, EX-DIS-08). La fiche publique, elle, ne nomme ni le porno ni l'alcool.
  - **Conformité à l'export** : `ITSAppUsesNonExemptEncryption` à fixer. Le chiffrement du système seul (CryptoKit) ne demande aucun document ; un algorithme hors du système (libsodium de la cordée, SQLCipher selon sa source, à vérifier) demande la déclaration française ([Apple](https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption)). Voir R12.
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
- **Mise à jour du 14 décembre 2026 (D-20).** Le statut de l'éditeur pèse davantage. Le fournisseur de l'app en France doit déclarer son chiffrement à l'ANSSI : aujourd'hui le porteur en personne, éditeur sur les deux stores (R12). Une app aux données sensibles publiée depuis un compte individuel peut être refusée par Apple au titre de la règle 5.1.1(ix) (R2, à vérifier). Le transfert vers le compte de la SARL (D-14) devra aussi garder la connexion au serveur et la vérification des achats (clés d'API, identifiants) : à vérifier auprès d'Apple.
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
- **Mise à jour du 14 décembre 2026 (D-20).** Le compte, le coffre chiffré, la clé de secours, la suppression dans l'app et sur le web, les tests des règles d'accès (pgTAP) et les courriels ajoutent environ 2 à 3 semaines d'agent, sur environ 5 (à vérifier). Le calendrier des démarches est dans R16.
- **Parade : un ordre de coupe fixé à l'avance.** On coupe depuis le bas de la liste, sans discussion :

| Rang | Bloc | Sort si le temps manque |
|---|---|---|
| 1 | Fenêtres, trente carreaux, horaires, Pause, écart, aide immédiate ; depuis D-20, le compte minimal : adresse et code, coffre (bloc 0), clé de secours, suppression du compte (proposé, D-20, question 10) | jamais coupé ; si le compte n'est pas prêt le 8 janvier, le socle part sans compte et le compte arrive avant P5 (D-20, question 10 ; exception temporaire à D-20, acceptée d'avance par le porteur le 14 décembre) |
| 2 | Stop et son protocole, contrôle Stop | jamais coupé |
| 3 | Verrou des prières (Ferme seulement, puis Doux et Strict) | Strict et Doux passent en mise à jour pendant le Ramadan |
| 4 | Habitudes Défilement et Tabac ; leçons J1 à J10 | les leçons J11 à J30 sont livrées par paquets de contenu signés pendant le Ramadan (architecture, section 8) |
| 5 | Friction à l'ouverture, invitation tunnel | mise à jour à J10 |
| 6 | Espace discret, Alcool et Regard (bloc 2 du coffre depuis D-20) | sortie à la mi-Ramadan, **seulement** avec la relecture de l'addictologue |
| 7 | Cordée chiffrée et widget | mise à jour si elle n'est pas prête le 20 janvier (P5). Jusqu'au 14 décembre 2026 : « mise à jour si l'AIPD n'est pas prête (D-10) ». Ce repli ne vaut plus depuis D-20 : l'AIPD conditionne toute l'app (R12 ; D-10 à revoir, D-20, question 11) |
| 8 | Carte de l'Aïd | doit être livrée avant J25 |
| 9 | Pass, programme Chawwal | doit être livré avant J28 |
| 10 | — (motifs au choix, supprimé le 4 décembre : Grenade seul, D-16) | — |
| 11 | Budget du jour et ligne de base (cahier 7.8) | mise à jour pendant le Ramadan ; la friction et l'invitation tunnel restent |
| 12 | « Mon temps d'écran » (extension Report sur iOS, écran sur Android) | mise à jour soumise vers le 25 janvier, sans garantie d'être en ligne avant J1 ; en attendant, le guide vers Réglages, Temps d'écran |

- **Cadre de l'Aïd (proposé, D-21).** Pas de rang propre. Le bouton de l'écran 10 suit le rang 8, avec la carte. La page et ses PDF sont hors de l'app : aucune coupe ne les touche. Si le rang 8 est coupé, la page reste en ligne, sans la mention de Deen4parents (cahier, section 11.1).
- **Dans le compte, si le temps manque (proposé, D-20).** Le transfert par QR code passe en 1.1. Sur un Android où Block Store n'offre pas le chiffrement de bout en bout, seule la clé de secours sert. Plusieurs téléphones actifs, la passkey et le Pass commun avec Deen4kids viennent après l'Aïd. On ne coupe jamais la clé de secours, la suppression du compte ni le test des mots surveillés (cahier, EX-DIS-04).
- **Responsable.** Décideur.

### R8. Les trois validateurs ne sont pas disponibles à temps

- **Constat.** Le cahier conditionne la publication à trois relectures : un addictologue ou un médecin, un référent religieux et un juriste ou DPO. Aucun n'est encore nommé. Décembre et ses fêtes réduisent les disponibilités.
- **Parade.**
  - Contacter les trois **cette semaine**, avec un périmètre écrit et borné : la liste des passages marqués **[Relecture]** du cahier et les entrées « sécurité » du registre.
  - Pour l'addictologue : un CSAPA, ou un médecin du réseau d'Addict'Aide. Pour le référent : deux personnes d'écoles différentes plutôt qu'une, ce qui protège aussi de R10. Pour le juriste : un avocat en droit du numérique, pour une revue forfaitaire.
  - **Si un validateur manque**, la partie qui dépend de lui ne sort pas : le module Alcool et Regard sans l'addictologue ; les citations sans le référent ; la cordée sans le juriste. Le socle (rangs 1 à 5 de R7) contient lui aussi des passages **[Relecture]** : étape 1 du Stop pendant le jeûne, textes du verrou, fin d'Isha, mode voyage, annuaire d'aide, contenus religieux des leçons J1 à J10. Leur relecture passe en premier.
- **Mise à jour du 14 décembre 2026 (D-20).** Le juriste porte maintenant toute l'app, pas seulement la cordée. Sans lui, aucun compte réel ne s'ouvre en production, donc pas de lancement tel que D-20 le prévoit. Son périmètre grandit : AIPD de toute l'app, base légale de chaque donnée, consentement « libre » (art. 7.4), CGU avec compte, politique de confidentialité, déclaration à l'ANSSI, champ de l'HDS, DPO éventuel, autorisation de la CNDP pour la SARL, lecture du contrat d'Apple (DPLA 3.3.3(P)) et règle 5.1.1(ix) (R12, R13). Repli s'il n'est pas prêt : le socle part sans compte (D-20, question 10), exception temporaire à D-20, acceptée d'avance par le porteur le 14 décembre. L'addictologue relit aussi les lignes neutres qui mènent à l'écran 16 (cahier, EX-DIS-06). Une relecture extérieure du chiffrement s'ajoute, hors des trois validateurs (proposé, D-20, question 25 : légère avant P5, complète avant la 2.0 de Deen4kids).
- **Responsable.** Décideur.

### R9. Perte de confiance

- **Constat.**
  - En 2020, Muslim Pro a vu des données de localisation revendues à des courtiers liés à l'armée américaine. En 2026, l'app Quittr a exposé les habitudes intimes de centaines de milliers d'utilisateurs.
  - Un fichier de musulmans pratiquants avec leurs habitudes intimes serait un actif toxique.
  - ([Vice](https://www.vice.com/en/article/muslim-pro-location-data-military-xmode), [404 Media](https://404media.co/viral-quittr-porn-addiction-app-exposed-the-masturbation-habits-of-hundreds-of-thousands-of-users))
  - **Depuis D-20 (14 décembre 2026), ce fichier existe.** Chaque personne a un compte obligatoire, et les données de l'app partent sur un serveur de l'éditeur. Le chiffrement de bout en bout proposé rend le contenu illisible pour l'éditeur ; il ne cache pas la liste des adresses, qui révèle l'usage d'une app religieuse (R11). La promesse « rien ne quitte le téléphone », dans le pitch, la vidéo et la page publique, tombe : la changer sans le dire nourrirait le soupçon.
  - La probabilité passe de « faible par conception » à « moyenne ».
- **Parade jusqu'au 14 décembre 2026**, dans l'architecture : tout restait sur l'appareil, sans compte obligatoire, sans kit tiers ni indicateur d'usage ; la cordée était chiffrée de bout en bout ; l'objectif était l'étiquette « Données non collectées », vérifiée par une capture réseau avant chaque soumission ; une page publique « Ce que nous ne faisons pas » ; un audit de sécurité externe de la cordée avant son ouverture, si le budget le permettait. Les deux premières lignes et l'étiquette ne tiennent plus.
- **Parade depuis D-20** (proposée, à trancher dans le détail ; `architecture.md`, section 15) :
  - ce que la personne note est chiffré sur son téléphone avant de partir, avec une clé que l'éditeur n'a pas. Le serveur ne lit que l'adresse, l'état du Pass et des dates. Même l'éditeur ne peut pas savoir quelles habitudes une personne suit ;
  - certaines données ne partent jamais, même chiffrées : Temps d'écran, état du verrou du jour, position exacte, résultat du repérage alcool, notes vocales en V1 (proposé, D-20, question 5 ; cahier, EX-CPT-06) ;
  - la cordée garde son canal à part, sans jeton de session ni identifiant de compte (cahier, EX-CPT-19). Le serveur y voit toujours des jetons aléatoires, l'adresse IP des requêtes et le nombre de messages, jamais leur contenu ;
  - aucun kit tiers, ni Firebase ni Sentry ; aucun indicateur calculé à partir des comptes, seulement des totaux techniques pour dimensionner le serveur (proposé, D-12) ;
  - rien de visible ne parle de porno ni d'alcool : nom, fiches, captures, courriels, achats, tables du serveur (cahier, EX-DIS-01 à EX-DIS-08) ;
  - l'étiquette déclare exactement ce que le serveur lit (adresse, identifiant, achats), avec une rubrique « Data Used to Track You » vide, comparée à une capture réseau avant chaque soumission (cahier, EX-CNF-03) ;
  - la page « Ce que nous ne faisons pas » est réécrite, et dit franchement ce qui a changé le 14 décembre et pourquoi (`lancement.md`, section 7) ;
  - une relecture extérieure du chiffrement : légère avant P5, complète avant la 2.0 de Deen4kids (proposé, D-20, question 25). Elle remplace l'audit « si le budget le permet ».
- **Signal d'alerte.** Une question publique sur la lecture des données à laquelle le porte-parole ne sait pas répondre en une phrase vraie.
- **Responsable.** Agent codeur pour le code ; décideur pour la relecture extérieure et les textes publics ; juriste pour la politique de confidentialité.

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

### R11. Fuite du fichier des comptes, ou erreur dans le chiffrement du coffre

Risque ajouté le 14 décembre 2026 (D-20).

- **Constat.**
  - Le serveur garde, en clair, l'adresse e-mail de chaque personne, la date de création du compte et l'état du Pass. Être inscrit à une app de prière révèle sans doute une pratique religieuse (RGPD, art. 9 ; [CJUE, C-184/20](https://curia.europa.eu/jcms/upload/docs/application/pdf/2022-08/cp220133fr.pdf) ; probable, à vérifier avec le juriste).
  - Si les adresses fuient : notification à la CNIL sous 72 heures et information de chaque personne (art. 33 et 34). Si seuls les coffres fuient, illisibles, l'information des personnes n'est en principe pas due (art. 34.3.a ; [RGPD](https://eur-lex.europa.eu/eli/reg/2016/679/oj)). Le chiffrement ne couvre donc pas la liste des adresses.
  - Une erreur dans le code de chiffrement suffit à tout exposer : données associées oubliées, clé écrite dans un journal, format différent entre iOS et Android.
  - Métadonnées : adresse IP et type d'appareil des sessions et des journaux, gardés 7 jours ([Supabase](https://supabase.com/docs/guides/platform/logs)). Taille et heure des envois, si les paliers de taille et l'envoi groupé sont oubliés.
  - Supabase Inc. est une société américaine. Son support peut accéder aux données si on lui demande de l'aide ([Supabase](https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq)). Le cadre de transfert vers les États-Unis (Data Privacy Framework) a été validé le 3 septembre 2025, mais un pourvoi est pendant ([IAPP](https://iapp.org/news/a/european-general-court-dismisses-latombe-challenge-upholds-eu-us-data-privacy-framework)).
- **Parade** (proposée ; `architecture.md`, section 15) :
  - garder en clair le minimum : adresse, dates, Pass. Tout le reste part chiffré (AES-256-GCM, bibliothèques du système), avec une clé que l'éditeur n'a pas ;
  - les tables du coffre et des droits portent un pseudonyme (HMAC), pas l'identifiant du compte. Une copie volée de la base ne relie pas un coffre à une adresse ; l'éditeur, qui détient le secret, le peut encore ;
  - aucune table exposée : seules des fonctions lisent et écrivent. Des tests pgTAP le vérifient en CI (cahier, EX-CPT-20) ;
  - une organisation Supabase propre à Deen4parents (proposé, D-20, question 4) ; deux personnes au plus sur la console, avec double authentification ; jamais de ticket au support avec des données réelles ; clauses types gardées en plus du Data Privacy Framework ;
  - toujours 3 blocs de même taille par compte, et des envois groupés après un délai tiré au hasard (cahier, EX-CPT-07) ;
  - mêmes vecteurs de test sur iOS et Android ; aucune clé dans un journal ; relecture extérieure du schéma de clés (R9) ;
  - procédure de violation écrite avant le premier compte réel (art. 33 et 34) ;
  - repli possible si la liste des adresses paraît trop exposée : un compte sans adresse, créé sans rien demander (proposé, D-20, question 2).
- **Signal d'alerte.** Une adresse, une clé ou le contenu d'un bloc trouvé dans un journal, une capture réseau ou une table, même en préproduction.
- **Responsable.** Agent codeur pour le code et les tests ; décideur pour la console, la relecture extérieure et la procédure de violation ; juriste pour la procédure.

### R12. L'AIPD de toute l'app, l'avis du juriste ou la déclaration à l'ANSSI ne sont pas prêts à temps

Risque ajouté le 14 décembre 2026 (D-20).

- **Constat.**
  - Avec des données sur le serveur de l'éditeur, le RGPD s'applique en plein. Une AIPD de **toute l'app** est obligatoire avant le premier compte en production : données sensibles, et mineurs de 16 et 17 ans ([CNIL, AIPD](https://www.cnil.fr/fr/ce-quil-faut-savoir-sur-lanalyse-dimpact-relative-la-protection-des-donnees-aipd)). Jusqu'au 14 décembre 2026, elle ne portait que sur la cordée, qui pouvait sortir plus tard (D-10). Ce repli ne protège plus le lancement.
  - Le consentement peut ne pas être « libre » : refuser l'envoi veut dire ne pas avoir l'app (art. 7.4). Il faut un avis écrit du juriste avant le premier compte réel.
  - Registre des traitements obligatoire (art. 30.5). Un DPO sera peut-être nécessaire quand l'app grandira (art. 37.1.c ; seuil de « grande échelle » à vérifier). Autorisation de la CNDP si la SARL marocaine est responsable (D-2, à vérifier).
  - **ANSSI.** Fournir en France un moyen de cryptologie demande une déclaration, un mois avant (loi pour la confiance dans l'économie numérique, art. 30 ; décret 2007-663 ; [démarche](https://demarche.numerique.gouv.fr/commencer/declaration-relative-a-un-moyen-de-cryptologie) ; probable, portée exacte à vérifier). Elle était déjà due pour la cordée et la base chiffrée (SQLCipher), et rien n'est déposé. Déposée cette semaine, le délai finit vers le 15 au 18 janvier : après la soumission de P4, et peut-être après l'approbation d'Apple. Sanctions pénales prévues (montant à vérifier).
- **Parade** (proposée) :
  - commencer l'AIPD de toute l'app cette semaine, avec l'outil PIA de la CNIL ; D-10 devient « AIPD de toute l'app prête avant P4 » (D-20, question 11) ;
  - saisir le juriste avant le 18 décembre, avec une liste bornée : AIPD, base légale, art. 7.4, CGU, politique, DPO, CNDP, ANSSI, HDS (R13), DPLA 3.3.3(P), règle 5.1.1(ix) ;
  - consentement explicite, séparé des CGU, par une case non cochée, avant tout envoi (cahier, EX-CPT-17). L'aide immédiate reste ouverte sans compte ;
  - déclaration ANSSI déposée par le porteur d'ici le 16 décembre, avec une demande d'attestation anticipée (D-20, question 9) ;
  - la sortie publique en France attend la fin du délai ou l'attestation (à vérifier : une version de test compte-t-elle ?) ;
  - si l'AIPD ou l'avis manque le 8 janvier : aucun compte réel en production ; le socle part sans compte, puis le compte avant P5 (D-20, question 10 ; exception temporaire à D-20, acceptée d'avance par le porteur le 14 décembre).
- **Signal d'alerte.** Pas de juriste engagé au 18 décembre ; pas d'accusé de réception de l'ANSSI au 18 décembre.
- **Responsable.** Décideur ; juriste.

### R13. L'app relève de l'hébergement de données de santé (HDS)

Risque ajouté le 14 décembre 2026 (D-20).

- **Constat.**
  - Le chiffrement ne fait ni entrer ni sortir du champ de l'HDS. Seul compte le champ : des données de santé recueillies lors d'activités de prévention, de soins ou de suivi, pour le compte d'un patient ou d'un professionnel ([ANS](https://esante.gouv.fr/faq/quel-est-le-champ-dapplication-de-la-legislation-relative-lhebergement-de-donnees-de-sante-caractere-personnel) ; Code de la santé publique, art. L.1111-8).
  - Deen4parents fait noter des habitudes pour soi, sans professionnel ni parcours de soins : probablement hors champ. Le mot « prévention » peut prêter à débat pour l'alcool et le tabac.
  - Si l'HDS s'appliquait, Supabase ne conviendrait plus : aucune certification HDS trouvée sur ses pages (à vérifier sur la [liste de l'ANS](https://esante.gouv.fr/offres-services/hds/liste-des-hebergeurs-certifies)). Changer d'hébergeur avant le Ramadan serait très difficile.
- **Parade.** Poser la question au juriste, et à l'ANS si besoin, avant le 18 décembre. Garder un vocabulaire non médical, sans suivi par un professionnel (cahier, sections 15 et 20). Choisir un hébergeur certifié seulement si la réponse l'exige.
- **Signal d'alerte.** Un avis écrit qui place l'app dans le champ.
- **Responsable.** Décideur ; juriste.

### R14. Effacement incomplet du compte, ou coffre perdu pour toujours

Risque ajouté le 14 décembre 2026 (D-20).

- **Constat.**
  - Apple exige la suppression du compte dans l'app ; une simple désactivation ne suffit pas ([Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/)). Google exige en plus une page web, déclarée dans Data safety ([Google Play](https://support.google.com/googleplay/android-developer/answer/13327111)).
  - Les lignes effacées restent jusqu'à 7 jours dans les sauvegardes quotidiennes du serveur ([Supabase](https://supabase.com/docs/guides/platform/backups)). Les coffres y sont illisibles et leur clé n'existe plus : c'est un effacement par la clé, dont la valeur juridique est à vérifier. L'adresse, elle, y reste lisible 7 jours.
  - Hors ligne, l'effacement du serveur attend le retour du réseau.
  - À l'inverse : si une personne perd son téléphone, son trousseau ou sa sauvegarde Google, et sa clé de secours, le coffre est perdu pour toujours. Personne ne peut le rouvrir, pas même l'éditeur. Le support ne peut rien faire ; des avis en colère sont probables si ce n'est pas dit avant.
- **Parade** (proposée ; cahier, section 16.4) :
  - trois gestes distincts : « Effacer ce téléphone », « Effacer l'espace discret », « Supprimer mon compte » ;
  - suppression testée de bout en bout, en ligne et hors ligne (cahier, EX-CPT-15), et page web testée sans l'app (EX-CPT-16) ;
  - la politique de confidentialité dit le délai de 7 jours des sauvegardes ;
  - la phrase sur la perte totale est montrée avant la création du compte et dans les CGU (EX-CPT-10) : « Si tu perds ce téléphone et ta clé de secours, personne ne peut rouvrir tes données, pas même nous. Ton compte et ton Pass restent. » ;
  - clé de secours obligatoire si aucune copie chiffrée du système n'est active (D-20, question 7) ; transfert par QR code depuis l'ancien téléphone ;
  - le verrou, Stop et l'aide marchent sans coffre (EX-CPT-03).
- **Signal d'alerte.** Une ligne d'un compte supprimé trouvée en base après le délai ; une demande au support pour un coffre perdu pendant la bêta.
- **Responsable.** Agent codeur ; décideur pour les textes ; juriste pour la valeur de l'effacement par la clé.

### R15. Coût récurrent du serveur et sortie plus lourde

Risque ajouté le 14 décembre 2026 (D-20).

- **Constat.**
  - Jusqu'au 14 décembre 2026, le serveur ne portait que la cordée : 25 USD par mois. Avec un compte pour tous : environ 35 à 45 USD par mois jusqu'à 10 000 utilisateurs, et 60 à 110 USD vers 100 000 (calcul de `recherche/comptes-deen4parents.md`, sur les prix publics vus le 14 décembre 2026 ; [Supabase](https://supabase.com/pricing)). Le coût continue après le Ramadan, que le Pass se vende ou non.
  - Coûts uniques : relecture extérieure du chiffrement (quelques milliers d'euros, à vérifier sur devis), juriste (AIPD, CGU, politique, ANSSI, sur devis).
  - Pièges évités, mais possibles : restauration à la minute (100 USD par mois) ; offre Team de Supabase (599 USD par mois), si des rôles par projet devenaient nécessaires.
  - Quitter Supabase ou le fournisseur de courriel demande maintenant de migrer les comptes et les coffres, plus seulement des cordées (`architecture.md`, sections 6.6 et 15.3).
- **Parade** (proposée) : offre Pro dans une organisation à part, sans restauration à la minute (D-20, question 24) ; Postgres standard et fonctions simples, pour pouvoir déménager ; courriel à bas prix (Scaleway Transactional Email proposé, prix à vérifier) ; comptes inactifs effacés après 24 mois (registre, RM-CPT-06). Budget mis à jour en section 5.
- **Signal d'alerte.** Facture mensuelle au-dessus de 60 USD avant 10 000 comptes.
- **Responsable.** Décideur.

### R16. Le compte et ses démarches font glisser le calendrier

Risque ajouté le 14 décembre 2026 (D-20).

- **Constat.**
  - Environ 2 à 3 semaines d'agent en plus, sur environ 5 de construction (à vérifier) : schéma, fonctions, tests pgTAP, écrans du compte, clé dans le trousseau iCloud et Block Store, clé de secours, nouveau téléphone, suppression dans l'app et sur le web, test des mots surveillés.
  - Dans le même temps : AIPD, juriste, ANSSI (R12), question écrite à Apple sur l'étiquette du coffre chiffré, compte de revue, fournisseur de courriel, domaines deen4parents.app, .com et .fr, page de suppression peut-être exigée dès le test fermé de Google (P3, à vérifier).
  - Le délai d'un mois de l'ANSSI finit vers le 15 au 18 janvier si le dépôt part cette semaine.
  - Panne du serveur ou du courriel, ou courriel classé indésirable, pendant le pic de J1 à J3 : l'accueil des nouveaux venus se bloque. L'envoi intégré de Supabase plafonne à 2 courriels par heure ([Supabase](https://supabase.com/docs/guides/auth/rate-limits)).
- **Parade** (proposée ; `architecture.md`, section 15.11) :
  - le porteur tranche les questions 1 à 12 de D-20 avant le 18 décembre (P2) ;
  - 16 au 26 décembre : schéma, fonctions, tests pgTAP, écrans du compte, clé, bloc 0. Le test fermé Android (P3) peut partir sans compte ;
  - 28 décembre au 8 janvier : clé de secours, nouveau téléphone, suppression, blocs 1 et 2, test des mots ;
  - P4 : socle avec le compte minimal ; s'il n'est pas prêt, socle sans compte puis compte avant P5 (R7), exception temporaire à D-20, acceptée d'avance par le porteur le 14 décembre (D-20, question 10) ;
  - V1 à un seul téléphone actif ; transfert par QR code en 1.1 si le temps manque ;
  - un fournisseur de courriel à soi, une limite d'envoi vérifiée, et une surveillance de l'envoi de J1 à J3. Un interrupteur « entrée sans compte en cas de panne » toucherait à D-20 : à trancher par le porteur (registre, section 9).
- **Signal d'alerte.** Questions 1 à 12 de D-20 non tranchées le 18 décembre ; compte minimal non testé sur appareil le 2 janvier.
- **Responsable.** Décideur pour les choix et les démarches ; agent codeur pour la construction.

### R17. Le cloisonnement avec Deen4kids cède

Risque ajouté le 14 décembre 2026 (D-20).

- **Constat.**
  - Le compte obligatoire vient du forfait « all », commun à Deen4parents et Deen4kids. Deen4kids a des foyers, des rôles de parent, Firebase Messaging et Sentry (canevas Deen4kids, lu le 14 décembre 2026).
  - Un seul compte pour les deux apps mettrait les comptes des adultes dans la production de Deen4kids. Une suppression dans Deen4kids effacerait le compte Deen4parents. Les deux éditeurs deviendraient sans doute responsables conjoints (RGPD, art. 26, à vérifier).
  - Le pire cas : un membre d'un foyer (parent, conjoint, enfant) voit qu'un adulte suit une habitude discrète, ou voit ses écarts. C'est un dommage pour une personne.
  - Le nom « Deen4parents » fait attendre un contrôle parental, que l'app n'a pas (D-3, D-4).
  - Le Pass commun de la 2.0 relie un payeur à un foyer tant que Deen4parents garde le lien entre le bon et le compte. Apple peut refuser un achat vendu dans une seule app et reconnu dans l'autre (règle 3.1.3(b), [Apple](https://developer.apple.com/app-store/review/guidelines/)).
- **Parade** (proposée, D-20, question 1 ; `architecture.md`, section 15.10) :
  - deux comptes séparés, dans deux organisations Supabase : aucun identifiant, aucune session, aucune table, aucune clé, aucun service tiers en commun (cahier, EX-CPT-20, testé par pgTAP) ;
  - Deen4parents ne cherche pas si Deen4kids est installée ; rien de Deen4parents n'est dans la base de Deen4kids ;
  - en 2.0, un bon signé passe par le téléphone, jamais d'un serveur à l'autre ; le lien entre le bon et le compte est effacé après le délai de remboursement (durée à vérifier) ; question écrite à Apple avant de construire ;
  - la première ligne des fiches dit « pour tes propres habitudes, jamais pour surveiller quelqu'un » ; la réponse préparée « Et les enfants ? » le redit (`lancement.md`, section 7) ;
  - le cadre de l'Aïd (D-21) nomme Deen4kids sur sa page et dans son PDF, sans lien cliquable, sans identifiant ni service commun : rien ne passe d'une app à l'autre, et il n'ajoute aucune donnée (cahier, section 11.1, EX-PAR-04 et EX-PAR-05). La carte collée sur le cadre ne colore que les fenêtres tenues (EX-PAR-01), et c'est la personne qui choisit de l'imprimer.
- **Signal d'alerte.** Une demande de faire un seul compte pour les deux apps avant la 2.0 ; un test pgTAP qui échoue sur l'accès d'un compte à un autre.
- **Responsable.** Décideur (question 1) ; agent codeur pour les tests.

## 3. Risques graves, maîtrisés par conception

Ils ne menacent pas le calendrier, mais une erreur aurait un coût humain ou juridique élevé. Chacun a une parade déjà écrite dans le cahier.

| Risque | Parade | Où |
|---|---|---|
| Arrêt brutal de l'alcool chez une personne dépendante (convulsions, delirium) | Repérage de quatre questions, une seule réponse positive suffit, écran 16, mode accompagné, communication 3 à 4 semaines avant le Ramadan. Depuis D-20 : l'écran 16 reste, et s'ouvre aussi depuis « Besoin d'aide maintenant » par une ligne neutre, sans compte, sans Face ID, sans réseau (EX-DIS-06) ; le résultat du repérage reste sur le téléphone, et les questions sont reposées sur un nouveau téléphone ; le canal du message public est à trancher (`lancement.md`, S6) | cahier 7.4 et 7.9, registre RM-ALC |
| Basculer dans le dispositif médical | Grille de vocabulaire contrôlée en CI, aucun score interprété, relecture du juriste | cahier 15 et 20 |
| Personne en détresse sans recours | Écran « Besoin d'aide maintenant » en deux gestes depuis partout, annuaire vérifié au moins tous les 60 jours | cahier 17 |
| Seuils fantômes d'iOS 26 | L'invitation tunnel ne sanctionne jamais ; garde-fous ; le budget utilisé n'est jamais un écart et « Ce chiffre me semble faux » le lève ; interrupteurs par version | cahier 6.5 et 7.8, registre RM-TUN, RM-KS-05 |
| Partage de données d'usage, interdit par le contrat d'Apple (DPLA, 3.3.3(P)) | Le budget et « Mon temps d'écran » restent sur l'appareil ; rien n'est envoyé, même à la cordée. Depuis D-20 : ni dans le coffre du compte, même chiffré ; même règle pour les minutes d'usage sur Android (proposé, D-20, question 5) | cahier 7.8 et 16.2, EX-BUD-04, EX-CPT-06 |
| Rejet pour la règle 4.10 (blocage payant) | Tout ce qui utilise Temps d'écran est gratuit ; le Pass porte sur le programme après l'Aïd | cahier 19 |
| Classification d'âge plus élevée que 16+ | Questionnaire rempli honnêtement avant la première soumission, le 4 janvier 2027 ; la note calculée prime. Depuis D-20 : la fiche affichera une mention générique « alcool, tabac ou drogues », que le module Tabac impose à lui seul ; on ne l'évite pas sans mentir. Un module 18+ derrière une porte d'âge impose-t-il 18+ à toute l'app ? À vérifier | cahier 7.9 et 20 |
| Nom déjà pris ou contesté. « Junna » est abandonné : GMBR Ltd l'annonce sur getjunna.com pour une app de verrou de prière, avec le même hadith. | Nom public « Deen4parents » (D-4, 14 décembre 2026). « Mahla » est abandonné : une app de bien-être « Mahlan: One Minute a Day » (مهلًا, même mot arabe) est sortie sur l'App Store le 11 novembre 2026, et « Mahlan: Short Screen Breaks » (pauses d'écran guidées) est sur Google Play. Risque propre au nouveau nom : la racine « Deen4 » n'appartient pas au porteur (deen4kids.com est enregistré par un tiers depuis le 6 novembre 2022, et des comptes @Deen4kids existent). Le nom « Deen4parents » fait attendre un contrôle parental que l'app n'a pas : les fiches et la demande Family Controls disent dès la première ligne « pour tes propres habitudes ». Recherche de marque (INPI, EUIPO, OMPIC) sur DEEN4PARENTS et DEEN4KIDS, et achat des domaines, avant toute campagne (D-4) | `decisions.md` |
| Un géant du marché (Muslim Pro, Mawaqit) ajoute un verrou pour le Ramadan 2027 | Ne pas vendre le verrou, devenu banal (plus de 20 apps) : vendre Stop, les fenêtres, la cordée anonyme, le français, Android et des données chiffrées que l'éditeur ne peut pas lire (proposé, D-20). Jusqu'au 14 décembre 2026 : « la confidentialité vérifiable », appuyée sur l'étiquette « Données non collectées », qui n'est plus atteignable | `lancement.md` |
| Numéros d'aide erronés | Chaque numéro appelé avant la soumission ; date de vérification en CI | cahier 17, EX-SEC-02 |
| Scrupules religieux aggravés par le suivi | Signal « scrupules » qui suspend le compte du module | registre RM-ORI-04 |
| Boîte e-mail partagée ou volée (ajouté le 14 décembre 2026, D-20) | Le code reçu par courriel ouvre le compte, jamais le coffre ; il faut aussi la clé de secours ou l'ancien téléphone (EX-CPT-08). Courriels impersonnels, sans habitude nommée (EX-DIS-03). Conseil à la création : « Choisis une adresse que toi seul lis. » (proposé) | cahier 7.9 et 16.4 |
| Proche qui connaît le code du téléphone, ou identifiant Apple partagé en famille (ajouté le 14 décembre 2026, D-20) | Face ID retombe sur le code du téléphone : limite dite honnêtement. Session propre à chaque téléphone ; « J'ai 18 ans ou plus » et Face ID redemandés sur chaque appareil (EX-CPT-11). Après l'Aïd, à trancher : code propre à l'espace discret, réglage « Des enfants utilisent parfois ce téléphone » (D-20, questions 22 et 23) | cahier 16.4, `architecture.md` 15.5 |
| Google juge la fiche incomplète (« Deceptive Behavior ») parce qu'elle ne nomme pas les habitudes discrètes (ajouté le 14 décembre 2026, D-20) | Phrase neutre en fin de description ; notes de revue qui décrivent tout en clair (EX-DIS-08). Si Google l'exige, nommer ces habitudes une fois, en mots sobres, dans la description complète : décision du porteur ([Google](https://support.google.com/googleplay/android-developer/answer/9888077)) | cahier 7.9 |
| Abandon à l'accueil : une étape de compte (adresse, code, consentement, clé de secours) avant toute protection (ajouté le 14 décembre 2026, D-20) | L'aide immédiate marche avant le compte. Un seul champ, un code plutôt qu'un lien. Effet non mesuré ([fondements](fondements-scientifiques.md)) : le demander dans le questionnaire de la bêta, sans indicateur dans l'app (D-12) | cahier 12, 16.4 |
| Documents contradictoires : un agent suit l'ancienne règle « rien ne quitte l'appareil » (ajouté le 14 décembre 2026, D-20) | `AGENTS.md`, l'architecture et le cahier mis à jour avant tout code du compte (proposé, D-20, question 29) | `decisions.md`, D-20 |
| Block Store change : Google oriente la reconnexion vers Restore Credentials (ajouté le 14 décembre 2026, D-20) | La clé de secours et le transfert par QR code ne dépendent pas de Block Store ([Android](https://developer.android.com/identity/block-store)) | `architecture.md` 15.5 |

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
| Relectures (addictologue, référent, juriste) | à négocier au forfait | le poste le plus incertain ; depuis D-20, le juriste couvre toute l'app : AIPD, CGU, politique, base légale, ANSSI, HDS (R12, R13) |
| Serveur des comptes, du coffre et de la cordée (Supabase Pro, Paris, organisation propre à Deen4parents, proposé) | 25 USD par mois | jusqu'au 14 décembre 2026 : « serveur de la cordée » seul, même prix ([Supabase](https://supabase.com/pricing)) |
| Préproduction du serveur (D-20) | environ 10 USD par mois | à vérifier |
| Instance plus grande pour le pic de J1 à J3 (D-20) | environ 15 USD par mois de plus, si besoin | à vérifier |
| Courriel du compte (D-20 ; Scaleway Transactional Email proposé) | 0 à 5 € par mois pour 10 000 utilisateurs | prix et lieu des données à vérifier |
| Domaines deen4parents.app, .com et .fr (D-4, D-20) | quelques dizaines d'euros par an | à vérifier |
| Relecture extérieure du chiffrement (D-20, proposé) | quelques milliers d'euros, une fois | sur devis, à vérifier |
| DPO, s'il devient obligatoire (RGPD, art. 37.1.c) | à chiffrer avec le juriste | non vérifié |
| **Total récurrent du serveur depuis D-20** | environ 35 à 45 USD par mois jusqu'à 10 000 utilisateurs ; 60 à 110 USD vers 100 000 | calcul de `recherche/comptes-deen4parents.md` ; R15 |
| Abonnement à un agent de code | selon l'outil | |
| Campagne de lancement | 0 à quelques milliers d'euros | voir `lancement.md` |

## 6. Critère de sortie de l'étape 0.5

- [x] Les risques majeurs sont listés, chacun avec une parade et un responsable.
- [ ] Les démarches de R1, R5 et R8 sont lancées (voir `lancement.md`, semaine 1).
- [ ] Le prototype jetable est fait et ses résultats sont consignés ci-dessus.
- [ ] Le budget est confirmé par le décideur.
- [ ] Les risques ajoutés avec D-20 (R11 à R17) ont une parade acceptée par le décideur, et les questions 1 à 12 de D-20 sont tranchées.
