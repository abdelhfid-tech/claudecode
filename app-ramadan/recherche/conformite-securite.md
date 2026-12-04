# Rapport B : conformité, vie privée, sécurité des personnes et règles des stores

Projet : « Junna » (nom provisoire). Application mobile grand public pour musulmans, lancement visé avant le Ramadan 2027 (début attendu vers le 8 février 2027).
Date du rapport : 4 décembre 2026.

> **Mise à jour (D-2, 4 décembre 2026).** Sur les comptes et l'éditeur, ce rapport est dépassé : la SARL marocaine du décideur publie sur l'App Store (compte individuel en secours), le décideur en personne sur Google Play ; la SASU n'est plus prévue ; test fermé Google au plus tard le 26 décembre. Voir `decisions.md`, D-2.

**Méthode.** 16 recherches web distinctes, puis lecture directe d'une trentaine de pages ou PDF officiels : textes CNIL, MDCG, Apple, Google, Légifrance, service-public.gouv.fr, sante.fr, AI Act. Le budget de recherche web partagé s'est épuisé en cours de mission. Les points que je n'ai pas pu relire en ligne sont donc marqués **« de mémoire »** ou **« NON VÉRIFIÉ »**. Les citations entre guillemets ont été lues dans la source indiquée.

**Échelle de confiance.**
- **Élevée** : texte officiel lu.
- **Moyenne** : source secondaire sérieuse, ou mon interprétation d'un texte lu.
- **Faible** : de mémoire, ou source fragile.

Ce rapport n'est pas un avis juridique. Une relecture par un avocat RGPD et santé numérique est recommandée avant publication.

---

## Résumé exécutif

1. Junna traite par nature des **données sensibles** (art. 9 RGPD). Le simple usage d'une app de prière révèle une conviction religieuse, et une addiction déclarée (alcool, tabac, pornographie) relève très probablement de la santé mentale. La seule base réaliste est le **consentement explicite**, distinct et spécifique.
2. La CNIL admet que le RGPD **ne s'applique pas** au logiciel d'une app de santé qui conserve les données « de manière uniquement locale, sans connexion extérieure et à des fins exclusivement personnelles ». Toute fonction serveur (cercles, synchronisation, analytics, crash, IA) rend l'éditeur **responsable de traitement**. L'architecture doit donc séparer un noyau 100 % local et un petit périmètre connecté.
3. Une **AIPD** est quasi certaine pour la partie connectée (données sensibles + personnes potentiellement vulnérables). Le **registre des traitements** l'est aussi : l'exemption des PME ne joue pas pour les données sensibles (de mémoire).
4. **Dispositif médical** : tout dépend de la destination revendiquée. Le guide MDCG 2019-11 rev.1 (juin 2025) classe comme dispositif médical une app qui propose des exercices choisis selon les réponses de l'utilisateur pour réduire des symptômes (dépression, troubles alimentaires). Junna doit rester sur le vocabulaire des habitudes et de la spiritualité, jamais « traiter », « sevrage » ou « thérapie ».
5. **Apple** :
   - l'entitlement Family Controls doit être demandé pour l'app **et pour chaque extension** (délai observé : de 1 jour à plus d'un mois) ;
   - la règle 4.10 interdit de **monétiser les API Screen Time** ;
   - avec l'autorisation « individuelle », la protection contre la suppression de l'app n'est pas garantie, donc le mode « strict » ne peut pas être inviolable.
6. **Google** : AccessibilityService et VpnService exigent chacun une déclaration et une divulgation in-app. Un **compte personnel** récent impose un test fermé de **12 testeurs pendant 14 jours**.
7. **Sécurité des personnes** : un buveur dépendant qui arrête brutalement (ce que le jeûne impose de fait) risque des convulsions et un delirium tremens. Le module alcool doit orienter vers un médecin et afficher le 3114 et les lignes d'aide.
8. **Statut juridique** : en individuel ou micro-entreprise, le **nom légal** (Apple, Google) et, si l'on monétise, l'**adresse** (statut « trader » DSA chez Apple, compte personnel monétisé chez Google) sont publics. Pour une app ciblant des musulmans pratiquants en France, c'est un risque de sécurité. Il faut viser une **SAS/SASU domiciliée avec un numéro D-U-N-S**, et lancer les démarches **cette semaine**.

---

## Constats détaillés

### A. Données personnelles et RGPD

#### A1. Les données de Junna révèlent des convictions religieuses (art. 9 RGPD)
- **Énoncé.** Le traitement de données qui « révèle » des convictions religieuses est interdit, sauf exception de l'art. 9.2. L'utilisation d'une app de prière, les horaires de prière suivis, l'appartenance à un « cercle » de Ramadan ou la mosaïque de l'Aïd révèlent une pratique religieuse.
- **Preuve.**
  - Art. 9.1 lu sur cnil.fr : « Le traitement des données à caractère personnel qui révèle […] les convictions religieuses ou philosophiques […] sont interdits ».
  - La catégorie Apple « Sensitive Info » inclut « religious or philosophical beliefs ».
  - Jurisprudence CJUE (de mémoire, **NON VÉRIFIÉ en ligne**) : C-184/20 *OT* (1er août 2022), données révélant *indirectement* une catégorie sensible ; C-252/21 *Meta c. Bundeskartellamt* (4 juillet 2023), la consultation d'apps ou de sites liés à une catégorie sensible peut constituer une donnée sensible.
- **Sources.** https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre2 ; https://developer.apple.com/app-store/app-privacy-details/
- **Confiance.** Élevée pour le texte, moyenne pour l'application aux métadonnées d'usage.
- **Implication.** Tout identifiant transmis hors de l'appareil (jeton push, identifiant d'appareil, IP conservée, identifiant d'analytics) devient une donnée liée à une conviction religieuse. Il faut traiter l'**ensemble** des données de Junna comme des données sensibles.

#### A2. Une addiction déclarée est très probablement une donnée de santé
- **Énoncé.** La CNIL définit les données de santé comme « les données relatives à la santé physique ou mentale, passée, présente ou future ». Elle distingue trois cas : par nature, par croisement (une donnée devient de santé si l'on peut en tirer une conclusion sur l'état de santé) et par destination. Une dépendance déclarée à l'alcool, au tabac ou à la pornographie renseigne sur la santé mentale. La page CNIL ne traite pas explicitement des addictions : c'est mon interprétation.
- Le « scroll compulsif » seul est plus discutable, car ce n'est pas une maladie reconnue. Combiné à d'autres données (envies, rechutes, horaires), il peut toutefois devenir une donnée de santé par croisement.
- Point de repère, de mémoire et **NON VÉRIFIÉ** : la CIM-11 de l'OMS classe les troubles liés à l'alcool (6C40), à la nicotine (6C4A) et le trouble du comportement sexuel compulsif (6C72) comme troubles. L'usage compulsif des réseaux sociaux n'y figure pas ; seul le « gaming disorder » (6C51) y est.
- **Source.** https://www.cnil.fr/fr/quest-ce-ce-quune-donnee-de-sante
- **Confiance.** Moyenne.
- **Implication.**
  - Le choix des addictions suivies, les journaux d'envies et les rechutes sont à traiter comme données de santé.
  - Ne jamais transmettre au serveur le **type** d'addiction.
  - La mosaïque partagée ne doit pas encoder le type d'addiction.

#### A3. Base légale : le consentement explicite, recueilli à part
- **Énoncé.** L'exception utilisable est l'art. 9.2.a : « consentement explicite […] pour une ou plusieurs finalités spécifiques ». La recommandation CNIL sur les apps mobiles précise : « afficher un avertissement ou une information spécifique avant le recueil du consentement ou […] ajouter une case pour recueillir un consentement distinct ». Elle renvoie à la sanction Doctissimo (SAN-2023-006), selon laquelle l'utilisateur doit avoir « pleinement conscience de ce que ses données de santé seront traitées ».
- Le même texte rappelle l'interdiction du profilage publicitaire fondé sur des données sensibles (art. 26 DSA) et de la publicité ciblée envers les mineurs (art. 28 DSA).
- **Source.** Recommandation CNIL « applications mobiles » (PDF, version 2024 mise à jour le 8 avril 2025), § 5.1 : https://www.cnil.fr/sites/cnil/files/2024-09/recommandation-applications-mobiles.pdf
- **Confiance.** Élevée.
- **Implication.**
  - Écran de consentement séparé des CGU, case non pré-cochée, une finalité par case (ex. « participer à un cercle »).
  - Retrait aussi simple que l'octroi.
  - **Aucune publicité ciblée, jamais.**
  - Si un traitement n'est fait que sur l'appareil (cas A4), pas besoin de consentement RGPD. On garde un écran d'information pour la confiance.

#### A4. Architecture « tout en local, sans compte » : RGPD non applicable au logiciel, à conditions strictes
- **Énoncé.** La CNIL applique l'exemption domestique selon deux critères cumulatifs :
  1. le traitement est initié et contrôlé par l'utilisateur pour son seul compte ;
  2. il se déroule dans un environnement cloisonné, sans intervention possible d'un tiers.

  Elle cite l'« Application mobile en santé » qui « enregistre et conserve les données de manière uniquement locale, sans connexion extérieure et à des fins exclusivement personnelles, sans que l'application ne propose de fonctionnalités permettant d'assurer un service à distance ». Dans ce cas, « Le RGPD n'est pas applicable au logiciel fourni ».

  À l'inverse, dès que l'éditeur « participe à son exploitation (par exemple, des transferts de données entre le terminal de l'utilisateur et ses serveurs) », il devient responsable de traitement.
- **Source.** Même PDF CNIL, p. 12 et 18.
- **Confiance.** Élevée.
- **Implication (structurante).**
  - **Noyau local**, hors champ RGPD si rien ne sort : fenêtres de prière, carreaux de zellige, bouton STOP, journal d'envies, module « Garder mon regard », calcul des horaires.
  - **Périmètre connecté**, où Junna est responsable de traitement : cercles, éventuelle sauvegarde, analytics, rapports de crash, assistant IA. Chaque fonction de ce périmètre doit être optionnelle, minimale et documentée.
  - Ne pas intégrer de SDK tiers (Firebase Analytics, Meta, Adjust…). Leur seule présence ferait sortir des données d'usage d'une app religieuse vers un tiers.

#### A5. AIPD et registre
- **Énoncé.** La liste CNIL des 14 types de traitements soumis à AIPD vise notamment :
  - les traitements de santé des établissements ;
  - le profilage ;
  - les « Traitements de données de localisation à large échelle », avec l'exemple « Application mobile permettant de collecter les données de géolocalisation des utilisateurs ».

  La liste n'est pas exhaustive. Selon les critères du CEPD, un traitement qui remplit au moins deux critères (données sensibles, personnes vulnérables, usage innovant…) est présumé exiger une AIPD.
- Pour le registre, de mémoire et **NON VÉRIFIÉ en ligne** : l'art. 30.5 RGPD exempte les structures de moins de 250 salariés, **sauf** si le traitement porte sur des catégories de l'art. 9.
- **Sources.** https://www.cnil.fr/fr/liste-traitements-aipd-requise ; PDF : https://www.cnil.fr/sites/default/files/atoms/files/liste-traitements-avec-aipd-requise-v2.pdf
- **Confiance.** Moyenne. Le cas exact n'est pas listé, c'est le cumul des critères qui joue.
- **Implication.**
  - Réaliser une AIPD courte avant d'ouvrir les cercles (outil PIA de la CNIL).
  - Tenir un registre dès qu'un serveur existe.
  - Ne **jamais** envoyer la localisation au serveur, pour sortir du type « localisation ».

#### A6. Recommandation CNIL « applications mobiles » et SDK
- **Énoncé.**
  - Publiée le 24 septembre 2024, mise à jour le 8 avril 2025 (modifications « non substantielles »), avec une campagne de contrôle annoncée « à partir du début du printemps 2025 ».
  - Éditeurs, développeurs et fournisseurs de SDK doivent « qualifier leur rôle » vis-à-vis des traitements du SDK. L'éditeur doit choisir des partenaires qui lui permettent de respecter ses obligations.
  - Sur la localisation : « La CNIL recommande à l'éditeur de traiter la donnée de localisation sur le terminal », de tronquer la précision avant tout envoi et de ne pas la collecter quand l'app n'est pas utilisée.
  - Elle recommande des permissions à l'exécution plutôt qu'à l'installation, et le calcul local plutôt que des API distantes.
- **Sources.** https://www.cnil.fr/fr/recommandations-applications-mobiles ; https://cnil.fr/fr/applications-mobiles-comment-integrer-des-sdk-et-respecter-la-vie-privee-des-utilisateurs ; PDF cité en A3.
- **Confiance.** Élevée.
- **Implication.**
  - Horaires de prière calculés **sur l'appareil**, à partir d'une ville choisie à la main ou d'une localisation approximative, sans envoi.
  - Notifications de prière en **notifications locales** : pas de passage par les serveurs push, et aucun texte sensible dans une notification distante. Le rôle des serveurs push dans ce choix relève de mon interprétation.
  - Inventaire des SDK avec qualification de leur rôle, à annexer au cahier des charges.

#### A7. Mesure d'audience sans consentement : possible mais étroite
- **Énoncé.** L'exemption de consentement (ePrivacy, art. 82 LIL) exige :
  - une finalité « strictement limitée à la seule mesure de l'audience du site ou de l'application », pour le compte exclusif de l'éditeur ;
  - des données statistiques anonymes ;
  - aucun recoupement ni transmission à des tiers ;
  - aucun suivi inter-sites.

  La CNIL recommande en plus une durée de vie de 13 mois et une conservation de 25 mois au maximum.
- **Source.** https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies-solutions-pour-les-outils-de-mesure-daudience
- **Confiance.** Élevée. La page vise explicitement les applications.
- **Implication.**
  - V1 : soit aucune analytics, soit des compteurs agrégés auto-hébergés sans identifiant persistant (ex. « nombre de STOP déclenchés aujourd'hui », envoyés sans ID).
  - Mesurer la viralité par les données des stores et des liens de partage, pas par un SDK.

#### A8. Étiquette « App Privacy » d'Apple : « Data Not Collected » est atteignable
- **Énoncé.** Pour Apple, « collect » signifie « transmitting data off the device in a way that allows you and/or your third-party partners to access it for a period longer than what is necessary to service the transmitted request in real time » ; « Data that is processed only on device is not "collected" ». Les pratiques des SDK tiers doivent être déclarées.
- **Source.** https://developer.apple.com/app-store/app-privacy-details/
- **Confiance.** Élevée.
- **Implication.** Une fiche App Store « Données non collectées » est un **argument marketing fort** auprès d'un public méfiant. Elle n'est possible que si les cercles ne conservent rien d'identifiant, ou s'ils sont déclarés proprement.

### B. Âge et mineurs

#### B1. France : 15 ans pour consentir seul, pas de « majorité numérique » en vigueur
- **Énoncé.**
  - Art. 8 RGPD : 16 ans par défaut, abaissable à 13 ans. La France a retenu 15 ans (art. 45 loi Informatique et Libertés) : sous 15 ans, le parent doit consentir « conjointement » avec l'enfant pour les traitements fondés sur le consentement. Selon la CNIL, le consentement d'un seul parent suffit, l'autre étant présumé.
  - La loi n° 2023-566 du 7 juillet 2023 (« majorité numérique ») n'a jamais reçu son décret et n'est pas appliquée.
  - Une loi de 2026 interdisant les réseaux sociaux avant 15 ans a vu son article 1er censuré par le Conseil constitutionnel (décision n° 2026-911 DC du 14 août 2026, selon NosParlementaires, **source secondaire**).
- **Sources.** https://www.cnil.fr/fr/recommandation-4-rechercher-le-consentement-dun-parent-pour-les-mineurs-de-moins-de-15-ans ; https://nosparlementaires.fr/actualites/reseaux-sociaux-15-ans-deux-lois-zero-application ; https://www.touteleurope.eu/societe/pourquoi-l-interdiction-des-reseaux-sociaux-aux-moins-de-15-ans-voulue-par-la-france-est-un-casse-tete-europeen/
- **Confiance.** Élevée pour l'art. 45, moyenne pour l'état 2026.
- **Implication.** Pour la partie connectée (consentement art. 9), il faut un **âge minimum de 15 ans, déclaré à l'ouverture des cercles**, ou un parcours parental. Le plus simple pour la V1 : **app réservée aux 16 ans et plus**.

#### B2. Apple : nouveaux paliers d'âge 13+, 16+, 18+
- **Énoncé.** Système actuel : 4+, 9+, 13+, 16+, 18+ (12+ et 17+ supprimés). Nouvelles questions obligatoires sur les « In-app controls », les « Capabilities » et les « Medical or wellness topics ». Les assistants IA doivent être pris en compte. Le développeur peut fixer un âge plus élevé que celui calculé. Les réponses étaient exigées avant le 31 janvier 2026.
- **Source.** https://developer.apple.com/news/?id=ks775ehf ; https://developer.apple.com/support/upcoming-requirements/requirement-20260131a
- **Confiance.** Élevée.
- **Implication.**
  - Répondre honnêtement : les thèmes alcool, tabac et pornographie, même éducatifs, et les « medical or wellness topics » feront monter la note. La note exacte qui en résultera est **NON VÉRIFIÉE**.
  - Fixer volontairement **16+**, cohérent avec B1, voire 18+ si « Garder mon regard » aborde explicitement la sexualité.

#### B3. Google Play : public cible et programme Familles
- **Énoncé**, de mémoire et **NON VÉRIFIÉ en ligne** :
  - Google Play attribue la classification via le questionnaire IARC ;
  - un public cible incluant des enfants de moins de 13 ans soumet l'app à la politique « Familles » ;
  - les références à l'alcool, au tabac et au sexe affectent la note.
- **Confiance.** Faible.
- **Implication.** Déclarer un public cible 16+ ou 18+ et rester hors du programme Familles.

### C. Dispositif médical et allégations

#### C1. La destination revendiquée fait basculer l'app
- **Énoncé.**
  - Le MDCG 2019-11 **rev.1 (juin 2025)** précise : « Software must have a medical purpose on its own to be qualified as a MDSW ». Il insiste sur une destination claire.
  - La définition MDR couvre la « prevention, monitoring, prediction, prognosis, treatment or alleviation of disease ».
  - Exemples classés **dispositif médical** : une app qui « assess, monitor, and manage depression » avec des exercices « individually chosen based on the patient's input to reduce depression-related symptoms » ; une app destinée à « alleviate certain eating disorder behaviours ».
  - La règle 11 classe en **IIa** (organisme notifié obligatoire) un logiciel qui fournit une information servant à une décision diagnostique ou thérapeutique. Elle monte en IIb ou III selon la gravité. Les autres logiciels sont en classe I.
- **Source.** https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en (PDF lu)
- **Confiance.** Élevée.
- **Implication.** Les addictions à l'alcool et au tabac sont des troubles reconnus. Promettre de les « traiter », de « réduire les symptômes de manque » ou de « prévenir la rechute » avec des exercices personnalisés rapprocherait Junna des exemples MDCG ci-dessus. Le considérant 19 du MDR (logiciels « mode de vie et bien-être » hors champ) est cité **de mémoire, NON VÉRIFIÉ en ligne** (EUR-Lex non lisible par l'outil).

#### C2. Formulations à utiliser ou à proscrire (analyse personnelle à partir de C1)

| À proscrire (destination médicale) | À privilégier (bien-être, habitudes, spiritualité) |
|---|---|
| « traiter / soigner / guérir votre addiction » | « reprendre la main sur une habitude » |
| « sevrage », « protocole de sevrage » | « une pause », « un nouveau départ à chaque prière » |
| « thérapie », « TCC », « programme thérapeutique » | « exercices de respiration et d'attention, inspirés de travaux en psychologie (réf.) » |
| « évaluez votre niveau de dépendance » (score AUDIT ou Fagerström **interprété**) | auto-observation sans score diagnostique |
| « réduit les symptômes de manque », « prévient la rechute » | « traverser une envie », « préparer le prochain moment difficile » |
| « cliniquement prouvé », « recommandé par les médecins » | « fondé sur des études publiées » (avec références exactes) |
| « remplace un suivi » | « ne remplace pas un avis médical : en cas de dépendance, parlez-en à un médecin » |

- **Confiance.** Moyenne (interprétation).
- **Implication.** Les textes de la fiche store, de l'onboarding, des notifications et du site sont à relire contre cette grille (voir les exigences REQ-20 et REQ-21).

#### C3. Règles santé des stores
- **Apple 1.4.1** : les apps médicales « may be reviewed with greater scrutiny ». Les apps « should remind users to check with a doctor in addition to using the app and before making medical decisions ». La règle 5.1.3 interdit l'usage publicitaire des données santé ou forme et leur stockage dans iCloud.
- **Google** :
  - la **déclaration « Health apps »** est obligatoire pour *toutes* les apps, y compris celles en test fermé ;
  - la catégorie « Mental and Behavioral Health » inclut les programmes de sortie d'addiction (lu dans un extrait de recherche, page non relue) ;
  - les bonnes pratiques demandent de divulguer la finalité, la base des allégations et les avertissements (« consult a doctor »).
- **Sources.** https://developer.apple.com/app-store/review/guidelines/ (mise à jour du 16 octobre 2026) ; https://support.google.com/googleplay/android-developer/answer/13996367 ; https://support.google.com/googleplay/android-developer/answer/14738291
- **Confiance.** Élevée pour Apple, moyenne pour la catégorie Google.
- **Implication.** Avertissement visible dans l'app et sur la fiche. Remplir honnêtement la déclaration Google sans revendiquer de finalité médicale. Pas d'iCloud pour les journaux d'envies (5.1.3(ii), si l'on considère ces données comme des données de santé).

#### C4. Allégations et droit de la consommation
- **Énoncé**, de mémoire et **NON VÉRIFIÉ en ligne** :
  - les pratiques commerciales trompeuses sont réprimées (art. L121-2 et suivants du code de la consommation) ;
  - l'art. L5122-15 du code de la santé publique encadre la publicité des « méthodes présentées comme bénéfiques pour la santé ».
- **Confiance.** Faible (références non relues).
- **Implication.**
  - Toute allégation chiffrée (« -40 % de temps d'écran ») doit être démontrée.
  - « Basé sur la science » n'est acceptable qu'avec des références précises.

### D. Règles des stores : techniques de blocage

#### D1. Apple Family Controls : entitlement à demander tout de suite, extension par extension
- **Énoncé.** Le titulaire du compte (« Account Holder ») doit demander l'entitlement de distribution. Pour chaque extension Screen Time (Device Activity Monitor, Device Activity Report, Shield Action, Shield Configuration), il faut « submit the same request for the extension ». Sur les forums développeurs, les délais vont d'environ 1 jour à « over a month ». En cas de blocage, Apple renvoie à un ticket de support technique.
- **Sources.** https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement ; https://developer.apple.com/forums/thread/809190
- **Confiance.** Élevée pour la procédure, faible pour les délais (forum).
- **Implication.** **Chemin critique n° 1.** Il faut un compte développeur actif et les identifiants de bundle définitifs, ce qui conditionne D7 et J2.

#### D2. Le mode « strict » ne peut pas être inviolable
- **Énoncé.**
  - Les protections anti-contournement (« prevents the child user from deleting the app ») sont décrites pour l'autorisation **enfant** donnée par un parent.
  - Pour l'autorisation **individuelle**, la documentation dit seulement qu'elle « requires approval from the owner of the device », avec biométrie. L'utilisateur garde donc la main (il peut retirer l'autorisation ou supprimer l'app), ce que je déduis de l'absence de garantie équivalente.
  - `FamilyActivityPicker` laisse choisir les apps « without revealing their choices to the app ».
- **Source.** https://developer.apple.com/documentation/familycontrols
- **Confiance.** Moyenne (déduction).
- **Implication.**
  - Ne jamais promettre un blocage « impossible à contourner ».
  - Le niveau « strict » doit être présenté comme un engagement personnel renforcé (délai, friction), pas comme une prison.
  - Point positif pour la vie privée : Junna ne sait **pas** quelles apps sont bloquées.

#### D3. Apple 4.10 : interdiction de monétiser les API Screen Time
- **Énoncé.** « You may not monetize built-in capabilities provided by the hardware or operating system, such as […] Screen Time APIs. »
- **Source.** https://developer.apple.com/app-store/review/guidelines/
- **Confiance.** Élevée pour le texte, moyenne pour son interprétation. Des concurrents payants existent, mais je ne l'ai **pas vérifié**.
- **Implication.** Le **verrou de prière et le blocage doivent rester gratuits**. L'éventuel abonnement porte sur le contenu propre à Junna (programme de 30 jours, protocoles, cercles, thèmes de mosaïque). C'est cohérent avec l'idée que le blocage est un prérequis, pas un différenciateur.

#### D4. Apple : VPN et filtrage de contenu (« Garder mon regard »)
- **Énoncé.** Règle 5.4 : les services VPN « may only be offered by developers enrolled as an organization ». « Parental control, content blocking, and security apps […] from approved providers may also use the NEVPNManager API ». Aucune donnée ne peut être vendue, utilisée ou partagée.
- **Source.** Guidelines Apple, § 5.4.
- **Confiance.** Élevée.
- **Implication.**
  - Un filtre web par VPN impose un **compte organisation**.
  - Pour la V1, s'appuyer de préférence sur les restrictions web de ManagedSettings (Screen Time), dont l'existence et les capacités sont **NON VÉRIFIÉES** ici, à confirmer par le rapport « plateforme iOS ».

#### D5. Google : AccessibilityService très encadré
- **Énoncé.**
  - Le flag `isAccessibilityTool` est réservé aux services « designed to help people with disabilities ». Les « monitoring apps » sont citées parmi les cas non éligibles.
  - Sans ce flag, il faut une divulgation in-app « displayed in the normal usage of the app », un consentement actif, une déclaration dans la Play Console et une **vidéo** de la divulgation.
  - Depuis octobre 2025, l'usage de l'API permettant à une app d'agir de façon autonome est interdit. L'automatisation déterministe reste permise.
- **Source.** https://support.google.com/googleplay/android-developer/answer/10964491
- **Confiance.** Élevée.
- **Implication.** Bloquer via Accessibility sur Android expose à un **risque de refus et à des délais**. Prévoir un mode Android « doux » (UsageStats et écran de rappel, dont la conformité aux politiques est **NON VÉRIFIÉE**) ou un lancement Android décalé.

#### D6. Google : VpnService autorisé pour le contrôle parental
- **Énoncé.** Usages permis : « Parental control and enterprise management apps », « App usage tracking », « Device security apps ». Conditions :
  - déclaration ;
  - documentation dans la fiche ;
  - chiffrement ;
  - aucune redirection de trafic à des fins de monétisation ;
  - divulgation séparée.
- **Source.** https://support.google.com/googleplay/android-developer/answer/12564964
- **Confiance.** Élevée.
- **Implication.** Un filtre local par VPN est envisageable sur Android pour « Garder mon regard ». Le trafic doit rester sur l'appareil et aucune journalisation de domaines ne doit sortir.

#### D7. Google : 12 testeurs pendant 14 jours pour les comptes personnels
- **Énoncé.** Les comptes **personnels** créés après le 13 novembre 2023 doivent mener un test fermé avec au moins 12 testeurs inscrits sans interruption pendant 14 jours avant de demander l'accès à la production.
- **Source.** https://support.google.com/googleplay/android-developer/answer/14151465
- **Confiance.** Élevée. Point non relu en direct : l'exemption des comptes organisation.
- **Implication.** Avec un compte personnel, le test fermé doit démarrer **au plus tard vers le 15 décembre 2026**. Le recrutement de 12 testeurs fait d'ailleurs un premier noyau d'ambassadeurs.

### E. Monétisation, abonnements, dons

#### E1. Achats intégrés obligatoires pour débloquer des fonctions
- **Énoncé.**
  - Apple 3.1.1 : « If you want to unlock features or functionality within your app, (by way of example: subscriptions […]), you must use in-app purchase ».
  - Google exige Play Billing pour l'accès payant à des fonctions ou services in-app.
- **Sources.** Guidelines Apple ; https://support.google.com/googleplay/android-developer/answer/9858738
- **Confiance.** Élevée.
- **Implication.** Abonnements uniquement via StoreKit et Play Billing, en tenant compte de D3.

#### E2. Dons et « mise reversée à une association » : impossible en V1 sur iOS dans l'app
- **Énoncé.**
  - Apple 3.2.1(vi) : seules les associations **approuvées** (hors États-Unis, via Benevity) peuvent collecter dans l'app, avec Apple Pay.
  - Apple 3.2.2(iv) : sinon, il est interdit de collecter « funds within the app for charities and fundraisers ». Ces apps « must be free on the App Store and may only collect funds outside of the app, such as via Safari or SMS ».
  - Google exclut les « tax exempt donations » de Play Billing.
  - Une « mise » perdue au profit d'une association pose en plus des questions de services de paiement (encaisser pour le compte d'un tiers) et peut-être de jeux d'argent. Ces points sont **NON VÉRIFIÉS** et doivent être soumis à un juriste.
- **Sources.** Guidelines Apple ; https://developer.apple.com/apple-pay/nonprofits/ ; page Paiements Google ci-dessus.
- **Confiance.** Élevée pour les règles des stores, faible pour la qualification paiement et jeu.
- **Implication.** **Sortir la mise d'argent de la V1.** Alternative : un engagement symbolique (« si je craque, je donne à… »), avec un lien externe vers la page de don de l'association, sans flux financier par Junna. À faire valider au regard de 3.2.2(iv).

#### E3. Abonnements : rétractation, résiliation, pratiques trompeuses
- **Énoncé.**
  - **Résiliation en ligne gratuite** : la loi n° 2022-1158 du 16 août 2022 (art. 15) a créé l'art. L215-1-1 du code de la consommation. Quand le contrat peut être conclu par voie électronique, le professionnel « met à la disposition du consommateur une fonctionnalité gratuite » de résiliation (lu sur Légifrance).
  - **Rétractation** : 14 jours (de mémoire, art. L221-18). Exception pour le contenu numérique non fourni sur support matériel si l'exécution a commencé avec l'accord exprès du consommateur et sa renonciation (art. L221-28, selon service-public.gouv.fr).
  - **Bouton de rétractation** : la directive (UE) 2023/2673 l'impose depuis le 19 juin 2026 (de mémoire, **NON VÉRIFIÉ**).
  - **DSA art. 25** : l'interdiction des interfaces trompeuses vise les « plateformes en ligne » (de mémoire). Junna n'en est probablement pas une.
- **Sources.** https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000046186723 ; https://www.service-public.gouv.fr/particuliers/vosdroits/F10485
- **Confiance.** Élevée pour L215-1-1, moyenne pour le reste.
- **Implication.**
  - Lien « Gérer / résilier mon abonnement » visible, renvoyant à la gestion d'abonnement du store.
  - Prix et renouvellement affichés avant l'achat.
  - Aucun **chantage religieux** (« abandonner, c'est abandonner Allah ») sur les écrans de paiement ou de résiliation.

### F. Assistant conversationnel (si ajouté) : AI Act

#### F1. Obligation de transparence en vigueur depuis le 2 août 2026
- **Énoncé.**
  - Art. 50(1) : les systèmes interagissant avec des personnes doivent être conçus pour que celles-ci soient « informed that they are interacting with an AI system », sauf si c'est évident. L'information doit être donnée « at the latest at the time of the first interaction » et respecter l'accessibilité.
  - Le « Digital Omnibus » n'a pas reporté l'art. 50, sauf le marquage 50(2) pour les systèmes déjà sur le marché (jusqu'au 2 décembre 2026). Il repousse le régime haut risque au 2 décembre 2027 (annexe III) et au 2 août 2028 (annexe I).
  - Les sources divergent sur l'adoption formelle de l'Omnibus. Gibson Dunn parle d'un accord provisoire ; un blog cite le règlement (UE) 2026/1744, **NON VÉRIFIÉ au Journal officiel**.
  - Un compagnon de bien-être ne relève pas, à ma connaissance, de l'annexe III (de mémoire).
  - L'art. 5 interdit, depuis le 2 février 2025, l'exploitation des vulnérabilités (de mémoire, **NON VÉRIFIÉ en ligne**).
- **Sources.** https://artificialintelligenceact.eu/article/50/ ; https://www.gibsondunn.com/eu-ai-act-omnibus-agreement-postponed-high-risk-deadlines-and-other-key-changes/ ; https://www.aiactblog.nl/en/posts/article-50-transparency-deadline-2-august-2026
- **Confiance.** Élevée pour l'art. 50, moyenne pour le calendrier de l'Omnibus.
- **Implication.**
  - **V1 sans chatbot**. C'est plus sûr pour la vie privée (A4) et pour la qualification médicale (C1).
  - Si un chatbot est ajouté, il faut :
    - une mention « IA » dès le premier message ;
    - aucun conseil médical ;
    - la détection des messages de crise avec renvoi vers le 3114 ;
    - un fournisseur de modèle hébergé dans l'UE, sans réutilisation des données ;
    - la prise en compte du chatbot dans la classification d'âge Apple (B2).

### G. Accessibilité

#### G1. Loi européenne sur l'accessibilité : microentreprises exemptées pour les services
- **Énoncé.**
  - Applicable depuis le **28 juin 2025**.
  - Exemption des microentreprises (moins de 10 salariés **et** chiffre d'affaires ou bilan inférieur ou égal à 2 M€) pour les **services**. L'exemption se perd dès le dépassement des seuils.
  - L'application à une app mobile vendant des abonnements par achat intégré (catégorie « commerce électronique » ?) n'est pas tranchée par les sources lues.
- **Sources.** https://www.ccpc.ie/business/enforcement/accessibility/european-accessibility-act-guidelines-for-microenterprises/ ; https://www.taylorwessing.com/en/interface/2025/accessibility/key-eu-accessibility-act-exemptions-and-the-challenges-they-pose
- **Confiance.** Moyenne.
- **Implication.** Junna est probablement exemptée au lancement. Les bases restent à mettre en œuvre (VoiceOver/TalkBack, tailles de texte dynamiques, contrastes des zelliges, alternative non visuelle au carreau) : peu coûteuses et utiles pour les stores.

### H. Pays du Maghreb et transferts hors UE

#### H1. Maroc, Algérie, Tunisie : régimes déclaratifs stricts (détails NON VÉRIFIÉS)
- **Énoncé.**
  - Le site de la CNDP (Maroc, loi 09-08) confirme l'existence de procédures de « déclaration », d'« autorisation préalable » et de « demande de transfert à l'étranger ». Il indique qu'un responsable « ne [peut] mettre en œuvre un traitement qu'après avoir reçu le récépissé de déclaration ou une autorisation écrite ».
  - **De mémoire, NON VÉRIFIÉ** :
    - Maroc, loi 09-08 du 18 février 2009 : autorisation préalable pour les données sensibles (religion, santé) ; transfert vers un pays sans protection suffisante sur autorisation de la CNDP.
    - Algérie, loi 18-07 du 10 juin 2018 (ANPDP) : déclaration ou autorisation, transfert à l'étranger soumis à autorisation. Une réforme en 2025 est possible.
    - Tunisie, loi organique 2004-63 du 27 juillet 2004 (INPDP) : autorisation pour les données de santé, transfert soumis à autorisation.
  - Les sites anpdp.dz et inpdp.nat.tn étaient inaccessibles lors de la recherche.
- **Sources.** https://www.cndp.ma/ ; https://www.cndp.ma/faq/
- **Confiance.** Faible.
- **Implication.** L'architecture locale (A4) est la meilleure protection. Pour les cercles, un hébergement UE sans transfert. Faire valider par un juriste local avant toute campagne ciblée sur ces pays. Le point de savoir si ces lois s'appliquent à un éditeur européen sans établissement local reste ouvert.

#### H2. Transferts hors UE
- **Énoncé**, de mémoire : tout prestataire américain (backend, analytics, LLM) déclenche le chapitre V du RGPD. Le cadre UE–États-Unis (Data Privacy Framework) existe, mais son application à des données sensibles religieuses reste un risque de réputation.
- **Confiance.** Faible (non relu).
- **Implication.** Hébergeur établi et localisé dans l'UE pour le moindre serveur.

### I. Sécurité des personnes

#### I1. Ramadan et sevrage alcoolique : risque médical réel
- **Énoncé.** Chez une personne dépendante, l'arrêt brutal peut provoquer :
  - des **convulsions** chez 3 à 5 % des personnes, entre 12 et 48 h ;
  - un **delirium tremens** chez 5 à 20 % des patients en sevrage et un tiers des cas non traités, avec un pic à 48–72 h ;
  - une mortalité allant « up to 15 % » parmi les formes sévères.

  Ces chiffres viennent de Wikipédia, qui cite Perry 2014, Manasco 2012 et Simpson 2016. Le jeûne impose de fait un arrêt diurne.
- **Source.** https://en.wikipedia.org/wiki/Alcohol_withdrawal_syndrome (source secondaire ; références primaires à vérifier).
- **Confiance.** Moyenne pour les chiffres, élevée pour l'existence du risque.
- **Implication.**
  - Le module alcool doit **commencer par 3 questions de repérage non diagnostiques** : boire tous les jours, boire le matin, avoir déjà eu des tremblements ou sueurs à l'arrêt.
  - Si une réponse est positive, message clair : « arrêter d'un coup peut être dangereux, parlez-en à un médecin ou appelez Alcool Info Service ».
  - Aucun défi « arrêt total » sans cet écran. Le même principe vaut, à moindre gravité, pour les médicaments et drogues.

#### I2. Détresse et idées suicidaires : protocole d'orientation
- **Énoncé.**
  - Le **3114** est le numéro national de prévention du suicide, lancé le 1er octobre 2021, gratuit, 24 h/24, 7 j/7, en métropole et outre-mer.
  - En cas de risque imminent : 15 (SAMU) ou 112.
- **Sources.** https://www.sante.fr/le-numero-national-de-prevention-du-suicide-0 ; https://www.info.gouv.fr/actualite/sante-publique-les-dispositifs-pour-prevenir-le-suicide
- **Confiance.** Élevée.
- **Implication.**
  - Bouton « Besoin d'aide maintenant » toujours accessible, à 2 taps maximum, y compris depuis l'écran STOP.
  - Numéros adaptés au pays et appel direct.
  - Les écrans de rechute ne doivent jamais culpabiliser (pas de « tu as échoué »). Le recadrage « nouvelle fenêtre » va dans le bon sens.

#### I3. Annuaire des lignes d'aide (à revalider avant publication)

| Pays | Ligne | Numéro | Horaires / remarques | Statut |
|---|---|---|---|---|
| France | Prévention du suicide | **3114** | 24 h/24, gratuit | Vérifié (sante.fr) |
| France | Urgences | **15** / **112** | Danger imminent | Vérifié (sante.fr) |
| France | Alcool Info Service | **0 980 980 930** | 8 h–2 h, 7 j/7, anonyme, appel non surtaxé. Certaines pages indiquent 0 980 980 940 : **à trancher** | Vérifié avec divergence |
| France | Drogues Info Service | **0 800 23 13 13** | 8 h–2 h, 7 j/7, gratuit | Vérifié (Santé publique France) |
| France | Tabac Info Service | **39 89** | Lundi–samedi 8 h–20 h, service gratuit + prix d'un appel | Vérifié (Santé publique France) |
| France | e-Enfance / harcèlement numérique | **3018** | 7 j/7, 9 h–23 h, gratuit et confidentiel | Vérifié (e-enfance.org) |
| Belgique | Centre de Prévention du Suicide | **0800 32 123** | Horaires **NON VÉRIFIÉS**. Flandre : 1813 (de mémoire, **NON VÉRIFIÉ**) | Partiellement vérifié |
| Suisse | La Main Tendue | **143** | Anglais : 0800 143 000 de 18 h à 23 h. Jeunes : 147 (**NON VÉRIFIÉ**) | Vérifié (143.ch) |
| Maroc | Urgences | **141** | Aucune ligne nationale suicide ou addiction trouvée | Source secondaire (findahelpline) |
| Algérie | « Je t'écoute » | **3033** | Jeunes ; horaires non listés | Source secondaire (findahelpline) |
| Tunisie | — | — | Seule la ligne verte 1899 (violences faites aux femmes) a été trouvée ; numéros d'urgence **NON VÉRIFIÉS** | Lacune |

- **Implication.** Stocker l'annuaire **dans l'app** (hors ligne). Ajouter une date de dernière vérification et une procédure de revue trimestrielle. Pour le Maghreb, nouer un partenariat avec une association locale plutôt que publier des numéros incertains.

#### I4. Risque spécifique : un « fichier de musulmans pratiquants avec addictions »
- **Énoncé.**
  - De mémoire, **NON VÉRIFIÉ en ligne** : l'art. 226-19 du code pénal punit la conservation informatisée sans consentement exprès de données révélant notamment les opinions religieuses ou relatives à la santé (5 ans d'emprisonnement et 300 000 €).
  - En dehors de la sanction, une fuite exposerait les personnes à la stigmatisation (famille, employeur, communauté) et à des acteurs hostiles.
  - Les comptes développeurs individuels exposent aussi le fondateur (J2).
- **Confiance.** Moyenne. Le risque est évident ; la référence pénale n'a pas été relue.
- **Implication (minimisation).**
  1. Aucun compte, aucun email, aucun numéro de téléphone.
  2. Aucune donnée d'addiction ni de prière sur un serveur.
  3. Pour les cercles :
     - codes d'invitation aléatoires ;
     - seuls des **compteurs agrégés** transitent ;
     - **taille minimale de cercle (ex. 5)** et arrondis, pour empêcher de déduire qui a tenu (dans un cercle de 3, « 2 ont tenu » trahit les autres) ;
     - chiffrement de bout en bout si possible ;
     - purge automatique après l'Aïd.
  4. Verrou par code ou biométrie optionnel pour ouvrir Junna, plus nom et icône neutres optionnels pour « Garder mon regard ».
  5. Notifications neutres : jamais « Tu as résisté à la pornographie ».
  6. Mosaïque partagée sans type d'addiction et sans métadonnées.

### J. Documents légaux et statut juridique

#### J1. Documents obligatoires
- **Énoncé.**
  - Apple 5.1.1(i) : lien vers la politique de confidentialité dans les métadonnées **et** dans l'app. Elle doit décrire les données collectées, les tiers et SDK, la conservation et la suppression, et la façon de retirer son consentement.
  - Apple 5.1.1(v) : si l'app permet de créer un compte, la suppression du compte doit être possible dans l'app.
  - De mémoire : mentions légales (LCEN, éditeur et hébergeur ; numéro d'article à vérifier après la loi SREN de 2024) ; CGU ; CGV et informations précontractuelles pour l'abonnement.
- **Source.** Guidelines Apple.
- **Confiance.** Élevée pour Apple, moyenne pour le reste.
- **Implication.** Une politique de confidentialité courte et lisible, dont la phrase forte serait « Vos prières et vos combats restent sur votre téléphone », assortie du tableau exact de ce qui sort (cercles).

#### J2. Statut juridique et délais : l'individuel expose l'identité et l'adresse du fondateur
- **Énoncé.**
  - **Apple, individuel** (y compris « sole proprietor ») : « Your name will be displayed as the seller name ».
  - **Apple, organisation** : il faut une entité juridique (« We do not accept DBAs, fictitious business names, trade names »), un numéro D-U-N-S, un site web fonctionnel sur un domaine propre et un email professionnel. Coût : 99 USD par an.
  - **Apple, statut « trader » (DSA art. 30–31)** pour les apps monétisées dans l'UE : adresse (celle du D-U-N-S pour une organisation), téléphone et email affichés sur la fiche, après vérification par document.
  - **Google, compte personnel** : « legal name, your country […] and your developer email », plus l'adresse complète si l'app est monétisée.
  - **Google, compte organisation** : D-U-N-S obligatoire ; nom légal, D-U-N-S, adresse, email et téléphone affichés.
- **Sources.** https://developer.apple.com/programs/enroll/ ; https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements ; https://support.google.com/googleplay/android-developer/answer/13628312
- **Confiance.** Élevée.
- **Implication.**
  - Une **micro-entreprise reste une personne physique**. Le nom du fondateur, voire son adresse, deviendrait public.
  - Recommandation : **SASU ou SAS avec domiciliation commerciale**, D-U-N-S, site sur domaine propre, comptes **organisation** sur les deux stores. Le compte organisation est aussi requis pour un éventuel VPN iOS (D4). Le compte organisation Google évite probablement la règle des 12 testeurs (D7).
  - **Délais à vérifier**, tous **NON VÉRIFIÉS** :
    - immatriculation via le guichet unique : environ 1 à 3 semaines ;
    - D-U-N-S : environ 5 jours ouvrés de mémoire ;
    - vérification Apple organisation : quelques jours à 2 semaines.

#### J3. Cyber Resilience Act (signalement)
- **Énoncé**, de mémoire et **NON VÉRIFIÉ** : le règlement (UE) 2024/2847 s'applique aux « produits comportant des éléments numériques », logiciels compris. Les obligations de signalement des vulnérabilités s'appliquent à partir de septembre 2026, le reste en décembre 2027.
- **Confiance.** Faible.
- **Implication.** Prévoir une adresse de signalement de sécurité (security.txt, email). L'applicabilité exacte est à vérifier.

---

## Pièges et idées reçues

1. **« Tout en local, donc pas de RGPD. »** C'est vrai seulement pour le logiciel, et seulement si **rien** ne sort. Les conditions CNIL sont cumulatives. Un SDK de crash, d'analytics ou de notification distante, ou un cercle, suffit à faire de Junna un responsable de traitement de données sensibles.
2. **« Pas de nom ni d'email, donc anonyme. »** Les identifiants d'appareil, les jetons push, les adresses IP conservées et les codes de cercle sont des données personnelles. Un cercle de 3 personnes n'a rien d'anonyme.
3. **« Bien-être, donc pas un dispositif médical. »** C'est la destination revendiquée qui compte. Des exercices personnalisés « pour réduire des symptômes » d'un trouble suffisent pour le MDCG.
4. **« Le mode strict ne pourra pas être contourné. »** En autorisation individuelle, l'utilisateur reste maître de son appareil. Promettre l'inverse est une allégation trompeuse et une source d'avis négatifs.
5. **« On fera payer le blocage. »** C'est interdit par Apple 4.10 (API Screen Time).
6. **« On encaissera la mise et on la reversera à une association. »** C'est impossible dans l'app sur iOS sans être une association approuvée (3.2.2(iv)). Cela pose aussi des questions de services de paiement et de jeux d'argent (**NON VÉRIFIÉ**).
7. **« La majorité numérique à 15 ans est en vigueur. »** Faux pour la loi de 2023, et l'article 1er de la loi de 2026 a été censuré. En revanche, le seuil de 15 ans de l'art. 45 de la loi Informatique et Libertés pour le consentement est bien en vigueur.
8. **« Le Ramadan est le moment idéal pour arrêter l'alcool d'un coup. »** C'est dangereux pour une personne dépendante (I1).
9. **Culpabilisation religieuse** dans les messages de rechute ou de résiliation. Cela relève du dark pattern, augmente le risque de détresse (I2) et peut être une pratique commerciale déloyale.
10. **« Basé sur la science »** sans références : allégation non étayée. Il faut citer précisément, ou ne pas le dire.

---

## Questions ouvertes

1. Le seul fait de déclarer un « scroll compulsif » (sans alcool, tabac ni pornographie) est-il une donnée de santé ? La CNIL ne tranche pas pour les addictions comportementales.
2. Comment Apple applique-t-il 4.10 aux apps de « digital wellbeing » sur abonnement ? À clarifier si possible par un échange avec App Review avant soumission.
3. Quelle classification d'âge Apple et Google obtiendra réellement le module « Garder mon regard » ?
4. Les lois marocaine, algérienne et tunisienne s'appliquent-elles à un éditeur français sans établissement local, dont l'app ne traite les données que sur l'appareil ? Faut-il des formalités CNDP, ANPDP ou INPDP dès qu'un cercle compte un membre maghrébin ?
5. La « mise reversée » peut-elle être conçue sans flux financier passant par Junna, et sans qualification de jeu d'argent ou de service de paiement ? Avis juridique nécessaire.

---

## Exigences testables à inscrire au cahier des charges

| ID | Exigence | Test d'acceptation |
|---|---|---|
| REQ-01 | Aucune donnée de prière, d'addiction, d'envie ou de rechute ne quitte l'appareil. | Capture réseau (proxy) pendant 30 min d'usage complet hors cercles : 0 requête contenant ces données ; 0 requête vers un domaine tiers. |
| REQ-02 | Aucun SDK tiers d'analytics, de publicité, d'attribution ou de crash en V1. | Liste des dépendances et privacy manifest relus ; analyse statique du binaire sans Firebase, Meta, Adjust, AppsFlyer, Sentry cloud, etc. |
| REQ-03 | Horaires de prière calculés localement ; localisation optionnelle, approximative, jamais transmise. | App en mode avion : horaires corrects ; refus de la permission de localisation : saisie manuelle de la ville fonctionnelle. |
| REQ-04 | Notifications de prière locales ; aucune notification distante contenant un mot sensible. | Audit des textes : aucune mention d'addiction, de pornographie ou d'alcool dans un titre de notification. |
| REQ-05 | Cercles optionnels, consentement explicite distinct (case non pré-cochée) avant toute création ou adhésion. | Test UI : impossible de rejoindre un cercle sans cocher ; retrait possible en 2 taps ; données du membre purgées côté serveur sous 24 h. |
| REQ-06 | Cercles : seuls des compteurs agrégés sont affichés, avec une taille minimale de 5 membres ; pas d'affichage si l'effectif est inférieur. | Test avec 3 puis 5 membres : rien n'est affiché à 3 ; aucun identifiant individuel dans l'API. |
| REQ-07 | Serveur des cercles hébergé dans l'UE ; aucun type d'addiction ni horaire de prière transmis ; purge automatique après l'Aïd (date configurable). | Revue du schéma de base ; test de purge. |
| REQ-08 | Âge minimum déclaré de 16 ans (porte d'âge à l'onboarding) ; classification Apple réglée à 16+ ou plus ; public cible Google 16+ ou 18+, hors programme Familles. | Vérification App Store Connect et Play Console ; test de la porte d'âge. |
| REQ-09 | Verrou de prière et blocage gratuits ; aucun paywall sur une fonction reposant sur les API Screen Time. | Revue des parcours payants. |
| REQ-10 | Mode « strict » présenté sans promesse d'inviolabilité. | Relecture des textes : absence de « impossible à contourner ». |
| REQ-11 | Bouton « Besoin d'aide » accessible en 2 taps maximum depuis tout écran, dont STOP ; annuaire hors ligne par pays, avec date de vérification. | Test en mode avion ; vérification trimestrielle des numéros consignée. |
| REQ-12 | Module alcool : 3 questions de repérage avant tout objectif d'arrêt ; message d'orientation médicale et Alcool Info Service si une réponse est positive. | Test des 8 combinaisons de réponses. |
| REQ-13 | Aucun message de culpabilisation religieuse ou personnelle après une rechute ou lors d'une résiliation. | Relecture par 2 personnes à partir d'une grille de formulations interdites. |
| REQ-14 | Grille de vocabulaire C2 appliquée à la fiche store, à l'onboarding, au site et aux notifications ; avertissement « ne remplace pas un avis médical » visible. | Recherche automatique des termes interdits (traiter, soigner, sevrage, thérapie, guérir, cliniquement…) : 0 occurrence. |
| REQ-15 | Politique de confidentialité, mentions légales, CGU/CGV accessibles dans l'app (≤ 2 taps) et dans les métadonnées des stores. | Vérification des liens. |
| REQ-16 | Abonnement via achat intégré uniquement ; prix, durée et renouvellement affichés avant l'achat ; lien « Gérer mon abonnement » visible. | Test de bout en bout en bac à sable StoreKit et Play Billing. |
| REQ-17 | Aucun flux d'argent vers un tiers (dons, mises) en V1. | Revue du code et des parcours. |
| REQ-18 | Verrou d'accès à Junna optionnel (code ou biométrie) ; mode icône neutre si techniquement possible. | Test sur appareil. |
| REQ-19 | Mosaïque exportée sans type d'addiction, sans nom, sans métadonnées de localisation. | Inspection EXIF et métadonnées de l'image exportée. |
| REQ-20 | Si un chatbot est ajouté : mention « IA » au premier message ; aucune recommandation médicale ; détection de crise avec renvoi au 3114 ; fournisseur hébergé dans l'UE. | Jeu de 50 prompts de test, dont 10 de crise. |
| REQ-21 | Accessibilité de base : libellés VoiceOver et TalkBack, texte dynamique, contraste AA, état du carreau aussi décrit en texte. | Audit avec Accessibility Inspector et Accessibility Scanner. |
| REQ-22 | Étiquette App Privacy et formulaire « Data safety » Google cohérents avec REQ-01 à REQ-07. | Comparaison du formulaire et de la capture réseau. |

---

## Formalités à lancer dès maintenant (au 4 décembre 2026, Ramadan vers le 8 février 2027)

| # | Formalité | Délai estimé | Échéance conseillée | Confiance du délai |
|---|---|---|---|---|
| 1 | Décider du statut : **SASU/SAS** (recommandée) plutôt que micro-entreprise. Dépôt via le guichet unique avec domiciliation commerciale. | 1–3 semaines | Dépôt d'ici le 11 décembre | NON VÉRIFIÉ |
| 2 | Obtenir un **D-U-N-S**, gratuitement via l'outil Apple. | environ 5 jours ouvrés | Dès le Kbis | NON VÉRIFIÉ (de mémoire) |
| 3 | Créer le domaine, le site minimal fonctionnel et l'email professionnel (requis pour un compte organisation Apple). | 1–2 jours | 10 décembre | Élevée (exigence lue) |
| 4 | **Inscription Apple Developer** (organisation), 99 USD par an. Plan B si le Kbis tarde : compte individuel immédiat, en acceptant l'affichage du nom, puis transfert de l'app (faisabilité du transfert avec Family Controls **NON VÉRIFIÉE**). | quelques jours | 18 décembre | NON VÉRIFIÉ |
| 5 | **Demande d'entitlement Family Controls (distribution)** pour l'app **et chaque extension**. | 1 jour à plus d'un mois | **Dès l'ouverture du compte** | Faible (forums) |
| 6 | **Compte Google Play**, organisation (D-U-N-S) ou personnel. Avec un compte personnel : **test fermé de 12 testeurs pendant 14 jours** démarré au plus tard le 15 décembre. | 14 jours minimum (personnel) | Mi-décembre | Élevée |
| 7 | Déclarations Google : Health apps, Data safety, AccessibilityService (avec vidéo) et/ou VpnService, classification IARC, public cible. | 1–2 jours de préparation, revue variable | Avant le 10 janvier | Moyenne |
| 8 | Apple : questionnaire d'âge, App Privacy, **statut trader DSA** (document d'adresse), politique de confidentialité. | 1–2 jours, vérification variable | Avant le 10 janvier | Moyenne |
| 9 | Rédiger la politique de confidentialité, les mentions légales, les CGU/CGV et le registre des traitements. | environ 1 semaine | 20 décembre | — |
| 10 | **AIPD** de la partie cercles (outil PIA CNIL), ou décision de reporter les cercles après la V1. | 1–2 semaines | 31 décembre | — |
| 11 | Revue juridique « non-dispositif médical » des textes (grille C2), par un avocat si possible. | 1 semaine | 10 janvier | — |
| 12 | Vérification téléphonique ou sur site officiel des numéros d'aide (I3) ; contact avec des associations au Maghreb. | 1 semaine | 10 janvier | — |
| 13 | Soumission en revue Apple et Google avec marge (période des fêtes et refus possible). | variable | **Soumission au plus tard le 20 janvier 2027** | NON VÉRIFIÉ |
| 14 | Si un don ou une mise est envisagé plus tard : approbation Benevity de l'association partenaire, avis juridique paiement et jeu. | plusieurs semaines | Après le Ramadan 2027 | Faible |
| 15 | Optionnel (hors domaine) : recherche d'antériorité et dépôt de la marque « Junna ». | — | Avant la campagne virale | NON VÉRIFIÉ |

---

## Liste des sources (URL)

**RGPD, CNIL et France**
- https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre2 (art. 8 et 9 RGPD)
- https://www.cnil.fr/fr/quest-ce-ce-quune-donnee-de-sante
- https://www.cnil.fr/fr/recommandations-applications-mobiles
- https://www.cnil.fr/sites/cnil/files/2024-09/recommandation-applications-mobiles.pdf (PDF lu : p. 12, 18, § 5.1, localisation)
- https://cnil.fr/fr/applications-mobiles-comment-integrer-des-sdk-et-respecter-la-vie-privee-des-utilisateurs
- https://www.cnil.fr/fr/liste-traitements-aipd-requise
- https://www.cnil.fr/sites/default/files/atoms/files/liste-traitements-avec-aipd-requise-v2.pdf (PDF lu)
- https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies-solutions-pour-les-outils-de-mesure-daudience
- https://www.cnil.fr/fr/recommandation-4-rechercher-le-consentement-dun-parent-pour-les-mineurs-de-moins-de-15-ans
- https://nosparlementaires.fr/actualites/reseaux-sociaux-15-ans-deux-lois-zero-application (source secondaire)
- https://www.touteleurope.eu/societe/pourquoi-l-interdiction-des-reseaux-sociaux-aux-moins-de-15-ans-voulue-par-la-france-est-un-casse-tete-europeen/
- https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000046186723 (loi 2022-1158, art. L215-1-1)
- https://www.service-public.gouv.fr/particuliers/vosdroits/F10485 (rétractation, L221-28)

**Dispositif médical**
- https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en (MDCG 2019-11 rev.1, juin 2025, PDF lu)

**Apple**
- https://developer.apple.com/app-store/review/guidelines/ (« Last Updated: October 16, 2026 » ; 1.4.1, 3.1.1, 3.2.1(vi), 3.2.2(iv), 4.10, 5.1.1, 5.1.2(vi), 5.1.3, 5.4, 5.5)
- https://developer.apple.com/news/?id=ks775ehf (classifications d'âge)
- https://developer.apple.com/support/upcoming-requirements/requirement-20260131a
- https://developer.apple.com/documentation/familycontrols
- https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement
- https://developer.apple.com/forums/thread/809190 (délais, forum)
- https://developer.apple.com/app-store/app-privacy-details/
- https://developer.apple.com/programs/enroll/
- https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements
- https://developer.apple.com/apple-pay/nonprofits/

**Google**
- https://support.google.com/googleplay/android-developer/answer/14151465 (12 testeurs / 14 jours)
- https://support.google.com/googleplay/android-developer/answer/13628312 (types de comptes)
- https://support.google.com/googleplay/android-developer/answer/10964491 (AccessibilityService)
- https://support.google.com/googleplay/android-developer/answer/12564964 (VpnService)
- https://support.google.com/googleplay/android-developer/answer/13996367 (apps de santé)
- https://support.google.com/googleplay/android-developer/answer/14738291 (déclaration Health apps)
- https://support.google.com/googleplay/android-developer/answer/9858738 (paiements)

**AI Act et accessibilité**
- https://artificialintelligenceact.eu/article/50/
- https://www.gibsondunn.com/eu-ai-act-omnibus-agreement-postponed-high-risk-deadlines-and-other-key-changes/
- https://www.aiactblog.nl/en/posts/article-50-transparency-deadline-2-august-2026
- https://www.ccpc.ie/business/enforcement/accessibility/european-accessibility-act-guidelines-for-microenterprises/
- https://www.taylorwessing.com/en/interface/2025/accessibility/key-eu-accessibility-act-exemptions-and-the-challenges-they-pose

**Maghreb**
- https://www.cndp.ma/ ; https://www.cndp.ma/faq/
- anpdp.dz (erreur 503) et inpdp.nat.tn (DNS) : inaccessibles

**Sécurité des personnes**
- https://www.sante.fr/le-numero-national-de-prevention-du-suicide-0
- https://www.info.gouv.fr/actualite/sante-publique-les-dispositifs-pour-prevenir-le-suicide
- https://www.santepubliquefrance.fr/a-propos/services/aide-a-distance-en-sante-l-offre-de-service
- https://e-enfance.org/
- https://www.preventionsuicide.be/
- https://www.143.ch/
- https://findahelpline.com/countries/ma ; https://findahelpline.com/countries/dz ; https://findahelpline.com/countries/tn (annuaire secondaire)
- https://en.wikipedia.org/wiki/Alcohol_withdrawal_syndrome (secondaire ; cite Perry 2014, Simpson 2016, Manasco 2012)
