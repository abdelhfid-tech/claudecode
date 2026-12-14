# Décisions à prendre

Les questions que seul le décideur peut trancher. L'agent propose, le décideur décide. Une décision prise est datée ici, puis reportée dans le fichier concerné (et dans le registre si elle touche un seuil).

- **Date** : 4 décembre 2026.
- **Lecture** : les décisions sont classées par échéance. Celles de la première ligne commandent le calendrier : sans elles, le lancement avant le Ramadan devient improbable.

## 1. Vue d'ensemble

| ID | Question | Recommandation | Qui tranche | Échéance | Statut |
|---|---|---|---|---|---|
| D-2 | Comptes des stores et statut de l'éditeur | Apple : compte organisation de la SARL marocaine ; compte individuel du décideur, déjà actif (constaté le 12 décembre) ; D-U-N-S encore à demander ; Google : compte personnel du décideur | décideur | **11 décembre** | **tranchée le 4 décembre** |
| D-4 | Nom de l'app | « Cinq départs » (jury) ; identifiants techniques neutres ; recherche de marque avant toute campagne | décideur | **identifiants : dès l'ouverture du compte Apple ; nom public : 18 décembre** | **tranchée le 14 décembre : « Deen4parents » partout, en français et en anglais (d'abord « Deen4grands », puis nom unique le même jour)** |
| D-1 | Plateformes pour le Ramadan 2027 | iOS et Android | décideur | 11 décembre | **tranchée le 11 décembre** |
| D-8 | Stack | natif : SwiftUI (iOS) et Kotlin avec Jetpack Compose (Android) | décideur | 11 décembre | **tranchée le 11 décembre** |
| D-5 | Durées de la pause Stop | 10 minutes par défaut, ou 5, 20, 30 ; passer à 15, 20, 30 si le prototype montre une gêne | décideur | 11 décembre | **tranchée le 11 décembre, sous condition du prototype** |
| D-13 | Versions minimales | iOS 18, Android 10 (API 29) | décideur | 11 décembre | **tranchée le 11 décembre** |
| D-3 | Âge minimum et mode parental | 16 ans et plus ; Alcool et Regard à 18 ans ; aucun mode parental | décideur, juriste | 18 décembre | **tranchée le 14 décembre** ; le juriste vérifie |
| D-6 | Méthode de calcul présélectionnée | aucune : la question est obligatoire | décideur, référent religieux | 18 décembre | ouverte |
| D-11 | Repérage de sécurité alcool | quatre questions sans score | décideur, addictologue, juriste | 18 décembre | ouverte |
| D-12 | Indicateurs d'usage | aucun indicateur envoyé par l'app | décideur | 18 décembre | ouverte |
| D-14 | Transfert de l'app vers le compte de la société | ne se pose que si le compte Apple individuel de secours sert (D-2) : demander alors à Apple | décideur | 18 décembre | ouverte |
| D-17 | Budget du jour : valeurs et rang dans l'ordre de coupe | suggestion à − 20 % de la ligne de base ; journée de Maghrib à Maghrib si le prototype la valide ; rangs 11 et 12 de l'ordre de coupe | décideur | 18 décembre | **tranchée le 4 décembre** |
| D-10 | Cordée au lancement ou en mise à jour | au lancement si l'AIPD est prête avant la première soumission iOS, sinon en mise à jour | décideur, juriste | 4 janvier | ouverte |
| D-16 | Motif du carreau | Grenade seul, sans choix pour l'utilisateur ; icône et logo en Grenade | décideur | 8 janvier | **tranchée le 4 décembre** |
| D-9 | Formule payante | Pass de 60 jours, « paie ce que tu peux » | décideur | 25 janvier | ouverte |
| D-7 | Partenariat Mawaqit | prendre contact, sans en dépendre | décideur | sans échéance bloquante | ouverte |
| D-15 | Étude volontaire après le Ramadan | oui, avec une équipe universitaire | décideur | 25 janvier pour la prise de contact | ouverte |
| D-18 | Flou de la nudité | reporté après l'Aïd ; le filtre de contenu adulte reste en V1 | décideur | — | **tranchée le 4 décembre** |
| D-19 | Un mois de carreaux par mois lunaire | chaque mois hégirien a ses 29 ou 30 carreaux, qui s'emboîtent le soir où commence le mois suivant | décideur | — | **tranchée le 14 décembre** |
| D-20 | Comptes de Deen4parents : authentification, données, chiffrement | compte créé en silence ; serveur qui ne lit que les droits ; coffre chiffré de bout en bout ; clé de secours ; aucun mot explicite dans l'interface | décideur, spécialiste de sécurité, juriste | avant P4, 8 janvier | ouverte |

## 2. Le détail

### D-1. Plateformes

- **Question.** Sort-on sur iOS et sur Android pour le Ramadan 2027, ou sur une seule plateforme ?
- **Options.**
  - iOS et Android.
  - iOS seul : moins de travail, mais un public francophone et maghrébin où Android pèse lourd est laissé de côté.
  - Android seul : aucune dépendance à l'autorisation d'Apple, mais la presse et les créateurs sont surtout sur iPhone.
- **Recommandation : les deux.** Android a aussi des verrous de prière (Prayr y dépasse 50 000 téléchargements). Il porte le verrou complet si l'autorisation d'Apple tarde (plan B de R1).
- **Décision du 11 décembre 2026.** iOS et Android.
- **Conséquence.** Deux moteurs de blocage à tester ; le test fermé de Google Play doit démarrer au plus tard le 26 décembre.
- **Fichiers.** `architecture.md` section 1, `cahier-des-charges.md` section 6.8.

### D-2. Comptes des stores et statut de l'éditeur

- **Décision du 4 décembre 2026.**
  - **Apple** : compte « organisation » au nom de la SARL marocaine du décideur, qui existe mais n'a pas encore de numéro D-U-N-S. Le D-U-N-S est demandé tout de suite, par l'[outil d'Apple](https://developer.apple.com/enroll/duns-lookup/). **Secours** : si le D-U-N-S n'est pas arrivé le 11 décembre, le décideur ouvre un compte Apple individuel pour créer les identifiants et demander l'autorisation Family Controls (R1) ; le transfert vers la SARL relève alors de D-14.
  - **Google** : compte personnel du décideur, qui réside en France. Une société marocaine peut publier sur Google Play mais pas y vendre : le Maroc n'admet pas l'inscription comme marchand ([tableau de Google](https://support.google.com/googleplay/android-developer/answer/9306917?hl=en)). Le test fermé de 12 testeurs pendant 14 jours démarre au plus tard le 26 décembre.
  - **Adresse publique** (statut « trader » du DSA) : celle de la SARL sur l'App Store ; l'adresse personnelle du décideur sur Google Play, choix du décideur.
  - La SASU n'est plus nécessaire pour le lancement.
- **Mise à jour du 8 décembre 2026.** Le D-U-N-S n'avait pas encore été demandé ; il l'est le 8 décembre. D&B met jusqu'à 5 jours ouvrés, puis Apple le reçoit en 2 jours ouvrés au plus ([Apple](https://developer.apple.com/help/account/membership/D-U-N-S/)) : vers le 15 à 17 décembre, sans compter la vérification d'Apple, dont le délai n'est pas publié. Le compte de la SARL ne sera donc pas prêt le 18 décembre. Le décideur ouvre le compte Apple individuel de secours **le 9 décembre**, sans attendre le 11.
- **Point du 11 décembre 2026.** Ni le compte individuel ni la demande de D-U-N-S ne sont faits : c'est le signal d'alerte de R5. Le décideur les fait le week-end du 12-13 décembre. Chaque jour de retard raccourcit le délai de l'autorisation Family Controls (R1). Les identifiants et les demandes Family Controls partent de ce compte ; la question du transfert vers la SARL reste D-14. Pour le compte de la SARL, Apple demande aussi un site public sur un domaine de la société et un e-mail professionnel sur ce domaine ([Apple](https://developer.apple.com/programs/enroll/)).
- **Point du 12 décembre 2026.** Le décideur a déjà un compte Apple Developer individuel, à son nom personnel, et il est actif. Ce compte sert pour les identifiants et les demandes Family Controls, sans attendre. Sur l'App Store, le vendeur affiché est le nom du décideur. Restent : la demande de D-U-N-S de la SARL et la question du transfert (D-14).
- **Conséquences et points à vérifier.** **[Relecture : juriste et expert-comptable]**
  - Le numéro D-U-N-S pourrait passer au Maroc par un représentant de D&B, avec des frais : une source non officielle l'affirme ([source](https://intercom.help/bsport-helpcenter/en/articles/9471946-how-to-obtain-a-duns-number)). Délai à surveiller.
  - Le versement des ventes d'Apple sur une banque marocaine n'est pas vérifié : le voir dans App Store Connect, informations bancaires, avant D-9.
  - Google exige un compte organisation pour certaines apps de santé (cahier, section 20). Si le support de Google répond que la déclaration de Deen4grands l'impose, le repli est un compte organisation de la SARL sur Google Play, sans vente du Pass sur Android.
  - Deux éditeurs : la SARL sur iOS, le décideur en personne sur Android. La politique de confidentialité et les mentions légales doivent nommer le bon responsable sur chaque plateforme, et dire qui est responsable du serveur de la cordée.
  - Loi marocaine 09-08 : un traitement de données sensibles (santé, religion) par une société marocaine demande une autorisation préalable de la CNDP, et l'hébergement à Paris est un transfert vers l'étranger ([résumé CMS](https://cms.law/fr/mar/legal-updates/flash-info-maroc-etat-des-lieux-de-la-protection-des-donnees-a-caractere-personnel-au-maroc-loi-n-09-08)). Le RGPD s'applique aussi aux utilisateurs en France, et une société sans établissement dans l'Union doit sans doute désigner un représentant dans l'Union (RGPD, art. 27).
  - Une société marocaine dirigée depuis la France peut être imposable en France : à vérifier avec un expert-comptable.

**Analyse avant la décision.**

- **Question.** Sous quel compte publier, et quand créer la société ?
- **Constat.** Un compte Apple « organisation » exige une société, un numéro D-U-N-S et un domaine : début janvier au plus tôt, trop tard pour demander l'autorisation Family Controls (R1). Un compte individuel s'ouvre en quelques jours, mais il affiche le nom du fondateur sur les stores. Un développeur qui agit dans un but commercial est « trader » au sens du DSA, même avant la vente du Pass. Apple affiche alors aussi une adresse ou une boîte postale, un téléphone et un e-mail ([page d'Apple sur le DSA](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements)). Un compte Google personnel récent doit passer un test fermé de 12 testeurs pendant 14 jours. Sur Google Play, la déclaration santé peut imposer un compte organisation (cahier, section 20). Non vérifié.
- **Recommandation : deux voies en parallèle** (`risques.md`, R5).
  - **Voie rapide, cette semaine** : un compte Apple existant ou individuel pour créer les identifiants et demander l'autorisation ; un compte Google et un test fermé lancé au plus tard le 26 décembre, avec 20 à 25 testeurs.
  - **Voie société, en même temps** : SASU, domiciliation, D-U-N-S, domaine, comptes organisation. L'app est transférée après le Ramadan, si D-14 le permet.
- **Conséquence si rien n'est décidé au 11 décembre.** Le verrou iOS ne sera probablement pas prêt pour le 8 février.
- **Fichiers.** `risques.md` R5, `cahier-des-charges.md` section 20, `lancement.md` semaine 1.

### D-3. Âge minimum et mode parental

- **Question.** À partir de quel âge l'app est-elle ouverte, et peut-on imposer le verrou à un enfant ?
- **Recommandation.**
  - **16 ans et plus**, avec une porte d'âge déclarative et une classification 16+ sur l'App Store. Sur Google Play, la classification vient du questionnaire IARC et ne se choisit pas : le public cible est réglé sur 16 ans et plus. En France, un mineur de moins de 15 ans a besoin du consentement d'un parent ; 16 ans évite ce cas sans exclure les lycéens.
  - Modules **Alcool** et **Garder mon regard** réservés aux 18 ans et plus.
  - **Aucun mode parental** : le verrou est toujours choisi par la personne qui l'utilise. C'est aussi la meilleure réponse à l'accusation d'« outil de pression communautaire » (R10).
- **À vérifier.** Si le questionnaire de classification d'Apple donne une note plus élevée, elle prime. Le [barème d'Apple](https://developer.apple.com/help/app-store-connect/reference/age-ratings-values-and-definitions) classe 18+ les références fréquentes à l'alcool, au tabac ou aux drogues. [Smoke Free](https://apps.apple.com/us/app/smoke-free-quit-smoking-now/id577767592), une app d'arrêt du tabac, est classée 18+. Remplir le questionnaire en décembre, avant la soumission et avant d'annoncer 16 ans et plus.
- **14 décembre 2026.** Le décideur garde la recommandation : 16 ans et plus, Alcool et « Garder mon regard » à 18 ans, aucun mode parental. Il écarte « 18+ partout », proposé pour tracer une frontière nette avec Deen4kids, afin de servir les lycéens de 16 et 17 ans. Le juriste vérifie la porte d'âge et le blocage des deux modules. Si le questionnaire d'Apple donne 18+, la note d'Apple prime et la fiche le dira ; la règle de l'app ne change pas.
- **Fichiers.** `cahier-des-charges.md` section 2, `registre-des-modeles.md` RM-REG-04 et RM-ALC-08.

### D-4. Nom de l'app

- **4 décembre 2026.** Le décideur reporte le choix du nom. L'échéance du 18 décembre (P2) reste la date limite : le nom doit être tranché avant toute vidéo, tout compte ou toute nomination qui le montre. Les identifiants techniques restent neutres ; aucun contenu ni compte ne montre le nom avant la décision.
- **Constat.**
  - « **Junna** » est abandonné. GMBR Ltd (Londres) annonce sur getjunna.com une app iPhone « Junna » de verrou de prière, avec le même hadith (« le jeûne est une protection »). En France, junna.fr est déjà utilisé par un logiciel pour PME.
  - « **Mahla** » (مَهْلاً, « doucement, attends ») est le nom de travail : c'est exactement le sens du bouton Stop.
  - **Mais il a des quasi-homonymes.** Une app de bien-être « **Mahlan: One Minute a Day** » (مهلًا, le même mot arabe) est sortie sur l'App Store le 11 novembre 2026, en catégorie Santé et forme, avec des exercices de respiration. Ses notes sont encore à zéro. Sur l'App Store français, « Mahla » renvoie aussi deux apps dont les éditeurs portent ce prénom. Sur Google Play, une app « [Mahlan: Short Screen Breaks](https://play.google.com/store/apps/details?id=com.markapp.reset&hl=en&gl=FR) » (Markapp Media Ltd) propose des pauses d'écran guidées de 1 à 10 minutes, avec de la respiration. Son nom vient du même mot arabe. Elle a été mise à jour le 27 novembre 2026 et a très peu de téléchargements. C'est le créneau du bouton Stop.
  - mahla.com, mahla.app et mahla.fr sont pris ; mahlan.fr était libre le 4 décembre.
  - **Non fait** : la recherche de marque (INPI, EUIPO, OMPI). L'agent de recherche n'a pas pu l'effectuer, ni interroger systématiquement les moteurs des stores pour les autres noms candidats.
- **Options.**
  - Garder « Mahla », avec un nom de fiche composé (« Mahla : cinq départs par jour ») qui le distingue de « Mahlan ».
  - Choisir un autre nom dans la liste du rapport (Wiqaya, Lahza, Niyya…) : tous les mots arabes courts sont déjà pris en .com, la plupart en .app.
  - Un nom français descriptif, plus facile à protéger comme marque complexe.
- **Recommandation.**
  1. **Ne pas attendre le nom** : les identifiants techniques, créés dès l'ouverture du compte Apple (D-2 : compte de la SARL dès son D-U-N-S, ou compte individuel de secours le 11 décembre), au plus tard le 18 décembre, (identifiant de l'app, des extensions, App Group) sont neutres et ne contiennent pas le nom, pour que la demande d'autorisation d'Apple parte tout de suite. Un identifiant changé plus tard relance la procédure.
  2. **Avant le 18 décembre** : recherche de marque en classes 9 et 42 (et 41, 44 selon le contenu), par un conseil en propriété industrielle ou sur les bases publiques ; vérification sur les deux stores.
  3. Nom public tranché le 18 décembre, avant toute vidéo ou tout compte qui montre le nom de l'app, et avant toute nomination auprès d'Apple. Le compte du fondateur peut ouvrir avant, sans le nom.
- **Fichiers.** `cahier-des-charges.md` en-tête, `profil-du-projet.md`, `charte.md`, `risques.md` section 3.
- **14 décembre 2026.** Le décideur veut une app complémentaire de Deen4kids, son app pour les enfants, pour les parents et les adultes. Il choisit **« Deen4grands »**.
  - **Recommandation du jury** (trois jurés, 20 candidats, 10 éliminés) : « Cinq départs », seul nom libre partout où l'on a vérifié et sans lien public avec la marque des enfants. Autres options : « Mahla » sous quatre conditions, « Deen4grands ».
  - **Ce qui a été vérifié pour « Deen4grands ».** deen4grands.app, .com et .fr sont libres ; aucune app de ce nom sur l'App Store ni sur Google Play.
  - **Risques acceptés.**
    - La racine « Deen4 » n'appartient pas au décideur : un tiers tient deen4kids.com depuis le 6 novembre 2022, et des comptes « Deen 4 Kids » existent. Si un tiers dépose DEEN4KIDS, les deux apps changent de nom ensemble.
    - Le nom relie publiquement la marque des enfants à une app 16+ qui parle d'alcool et de pornographie (ces deux modules sont réservés aux 18 ans et plus). Google Play peut juger la fiche « attirante pour les enfants » (règles Familles) : la fiche reste sobre, sans personnage ni couleur de l'app des enfants.
    - « grands » ne se traduit pas en anglais (« grands » y veut dire des milliers de dollars). **Nom anglais tranché le même jour : « Deen4parents »** (fiches des stores en anglais, écrans et vidéo en anglais). deen4parents.app, .com et .fr sont libres ; aucune app de ce nom sur l'App Store (France, États-Unis, Royaume-Uni). Risque relevé par le jury (notes 3, 1,5 et 4) : le mot « parents » fait attendre un contrôle parental, que l'app n'a pas (autorisation Family Controls individuelle, aucun mode parental). Parade : la fiche anglaise dit dès sa première ligne que l'app sert à ses propres habitudes, « for parents and other adults, for your own habits », et jamais à surveiller quelqu'un ; la demande d'autorisation Family Controls le dit aussi.
    - Le nom ne doit jamais dire « par Deen4kids » dans les champs du store (règle Apple 2.3.8).
  - **Pas de nom arabe affiché** tant qu'un arabophone et le référent ne l'ont pas validé.
  - **À faire avant toute annonce.**
    1. Acheter deen4grands.app, .fr et .com, deen4parents.app et .com, et deen4kids.app et .fr : **deen4kids.app n'est pas enregistré**, alors que la page de Deen4kids donne une adresse en @deen4kids.app.
    2. Recherche de marque à l'INPI, à l'EUIPO et à l'OMPIC, en classes 9 et 42, sur DEEN4GRANDS, DEEN4PARENTS et DEEN4KIDS ; dépôt avant l'annonce.
    3. Vérifier le nom exact en créant les fiches dans App Store Connect et la Play Console.
  - **Repris dans** : `README.md`, `profil-du-projet.md`, `cahier-des-charges.md`, `charte.md`, `lancement.md`, `risques.md`, `AGENTS.md`, `design/` (planches, canevas, vidéo). `recherche/concurrence-nom.md` reste tel quel, comme archive.
  - **Ajustements**, soumis un par un au décideur le 14 décembre :
    1. Nom anglais : « Deen4parents » (voir plus haut). Aucun nom arabe affiché au lancement.
    2. Signature gardée : « Cinq départs par jour », « Five fresh starts a day ». Le référent relit le lien avec les cinq prières : ce n'est pas un compteur de prières.
    3. Âge : 16 ans et plus, Alcool et Regard à 18 ans (D-3, tranchée le même jour).
    4. Vocabulaire : les mots de Deen4kids sortent de Deen4grands. Le Cercle devient la **Cordée** (anglais « Group ») ; la Mosaïque devient **Mon mois** pour l'onglet et **Ton mois** pour l'écran (anglais « My month », « Your month »), et « les trente carreaux » dans la communication ; plus de « pièce » (on nomme la fenêtre) ni de « zellige » ; le mode Gardien devient le **mode Confiance**, avec un « proche de confiance ». Repris dans tous les documents, les planches, les deux canevas, la vidéo anglaise et sa voix (nouvelle prise ElevenLabs). Les noms de fichiers et de code (`09-mosaique`, `11-cercle`, `Mosaic`, `Circle`, `Guardian`) restent. La liste des mots réservés à Deen4kids est dans `AGENTS.md` 4.4 et `charte.md` 8.
    5. Icône : rien ne change. L'icône reste le carreau Grenade (étoile cobalt à huit branches au centre), l'icône neutre reste un octogone (D-16). La parenté visuelle avec Deen4kids (étoile miel sur octogone cobalt) est assumée, même si un enfant peut confondre les deux apps sur le même téléphone. Les options « sans étoile ni octogone » et « centre couleur Encre » sont écartées.
    6. Même téléphone : **Deen4kids est toujours ouverte**, comme Téléphone et Messages. Ni le verrou des prières (option « tout sauf l'essentiel » comprise), ni Stop, ni le budget, ni la friction ne la mettent en pause : le cercle du soir de Deen4kids a lieu pendant le verrou de Maghrib ou d'Isha. Sur Android, l'exemption est automatique si Deen4kids est installée ; sur iPhone, les jetons d'app sont opaques, donc l'accueil propose de l'ajouter (un bouton, puis Deen4kids choisie dans la liste d'Apple). Écran 15 mis à jour ; règle détaillée dans le cahier (5.7, EX-VER-15 et 16) et l'architecture (4.2, 4.4). **Limite à tester au prototype** : jusqu'à l'Aïd, Deen4kids n'est qu'une app web (son D-32). Sur Android, Chrome l'installe sous un autre identifiant ; sur iPhone, rien ne dit qu'elle reste ouverte quand Safari est en pause. Restent à confirmer : Deen4kids hors du plafond de 10 apps (choix de l'agent) ; l'étape de l'accueil qui la propose (4/6, Temps d'écran) ; si l'ajout d'une app toujours ouverte attend le Fajr suivant, comme tout assouplissement.
    7. Nom unique : **« Deen4parents » partout**, en français comme en anglais (choix du décideur, le 14 décembre, contre « garder les deux noms » et « chercher un autre nom »). Raison : en anglais, « grands » veut dire grands-parents, ou des milliers de dollars ([Lingoland](https://lingolandedu.com/en/english-english-dictionary/grands)) ; « parents » s'écrit pareil dans les deux langues. Une seule marque, un seul domaine, une seule fiche par store, et la paire Deen4kids et Deen4parents se lit d'un coup. Risques gardés : « parents » fait attendre un contrôle parental, que l'app n'a pas (la première ligne des fiches dit que l'app sert à ses propres habitudes) ; un jeune de 16 à 25 ans sans enfant peut ne pas s'y reconnaître. À faire : renommer « Deen4grands » dans tous les fichiers, les planches, les deux canevas et la vidéo, après la décision sur les comptes (D-20) ; acheter deen4parents.app, .com et .fr en priorité ; recherche de marque sur DEEN4PARENTS et DEEN4KIDS.

### D-5. Durées de la pause Stop

- **Constat.** Sur iOS, une surveillance d'activité dure au moins 15 minutes. Une pause Stop de 10 minutes se lève à l'heure prévue si l'app est ouverte ou si l'utilisateur touche « Rouvrir » sur le bouclier ; sinon, elle peut durer jusqu'à 15 minutes (`architecture.md`, section 5.3). Une quatrième voie sera testée au jour 3 du prototype : une garde de 15 minutes avec un `warningTime` qui lève la pause à 10 minutes. Si elle marche, l'imprécision disparaît.
- **Options.**
  - **5, 10, 20 ou 30 minutes**, 10 par défaut, avec l'imprécision ci-dessus.
  - **15, 20 ou 30 minutes**, 15 par défaut, sans imprécision.
- **Recommandation.** Garder 10 minutes par défaut si le prototype (jour 3) montre que la levée par « Rouvrir » est fluide. Sinon, passer à 15, 20 et 30.
- **Conséquence.** Le registre (RM-STP-01) est mis à jour par le décideur.
- **Décision du 11 décembre 2026.** 5, 10, 20 ou 30 minutes, 10 par défaut. Si le prototype (jour 3) montre une gêne, 15, 20 ou 30, avec 15 par défaut.

### D-6. Méthode de calcul présélectionnée

- **Question.** Si l'utilisateur passe la question « Quelle mosquée ou quelle méthode suis-tu ? », quelle méthode applique-t-on ?
- **Constat.** En France, l'heure de Fajr varie d'environ 35 à 40 minutes selon la méthode (06 h 43 avec 12°, 06 h 07 avec 18°, à Paris le 19 février 2027). L'heure de l'imsak en dépend. Présélectionner une méthode, c'est en présenter une comme la bonne (R10).
- **Recommandation : aucune présélection.** La question est obligatoire ; la réponse « Je ne sais pas » ouvre un court texte d'aide neutre, puis demande de choisir.
- **Qui tranche.** Le décideur, avec le référent religieux.
- **Fichiers.** `cahier-des-charges.md` section 5.8, `registre-des-modeles.md` RM-VER-10.

### D-7. Partenariat Mawaqit

- **Constat.** Mawaqit diffuse les horaires de nombreuses mosquées. Son interface de programmation est privée, et un partenariat n'est pas vérifié.
- **Recommandation.** Écrire à l'équipe de Mawaqit pour proposer un échange (horaires des mosquées, affiche « cinq départs par jour » sur les écrans des mosquées), sans en faire une condition du lancement. L'option « Ma mosquée » (saisie manuelle ou décalages) couvre le besoin en attendant.

### D-8. Stack

- **Recommandation de l'agent (4 décembre).** React Native avec Expo, extensions Swift et service Kotlin natifs ; repli SwiftUI si le prototype du jour 1 échouait.
- **Décision du 11 décembre 2026 : natif dès maintenant.** SwiftUI pour l'app iOS et ses extensions, Kotlin avec Jetpack Compose pour l'app Android et son service.
- **Conséquences.**
  - Deux interfaces à écrire au lieu d'une : le risque R7 (périmètre) monte. L'ordre de coupe de R7 s'applique aux deux apps.
  - Deux cœurs (Swift et Kotlin), tenus identiques par des cas de test communs (`architecture.md`, sections 1 et 4.5).
  - Plus de dépendance à `react-native-device-activity`, dont la dernière version date du 19 février 2026. Les suffixes des identifiants sont choisis par Deen4grands (`architecture.md`, section 3.2).
  - Le prototype du jour 1 se fait en SwiftUI ; il valide le moteur, plus la stack.
- **Fichiers.** `architecture.md` section 1, `risques.md` section 4.

### D-9. Formule payante

- **Recommandation : un Pass de 60 jours**, de J31 à J90 (du 10 mars au 8 mai 2027 si le Ramadan commence le 8 février), en achat intégré non renouvelable.
  - Trois prix au choix, « paie ce que tu peux » : 4,99 €, 9,99 €, 14,99 €.
  - « Offrir un Pass » par code d'offre ; « Je ne peux pas payer » donne l'accès sans question.
  - Prix régionaux pour le Maghreb et l'Afrique de l'Ouest.
- **Ce qui reste gratuit** : tout le Ramadan, et tout ce qui utilise les API Temps d'écran (règle 4.10 d'Apple).
- **Hypothèse non vérifiée.** Aucune donnée publique ne mesure la disposition à payer de ce public pour un achat unique (`recherche/croissance-viralite.md`, H1). L'abonnement annuel est à tester après le Ramadan.
- **Échéance.** Le 25 janvier, pour que les produits d'achat soient créés et relus avec une mise à jour livrée avant J28 (`risques.md`, R7, rang 9).
- **Fichiers.** `cahier-des-charges.md` section 19.

### D-10. Cordée au lancement ou en mise à jour

- **Constat.** La cordée est la seule fonction qui envoie des données (chiffrées) à un serveur. Elle exige une analyse d'impact (AIPD) et un registre des traitements. Si le juriste juge que le noyau local relève aussi du RGPD, l'AIPD couvre toute l'app (cahier, section 16.1).
- **Recommandation.** Si l'AIPD et la relecture du juriste sont prêtes avant la première soumission iOS (P4, entre le 4 et le 8 janvier), la cordée sort avec la première version, à condition aussi, si la SARL est responsable de la cordée, d'avoir l'autorisation de la CNDP (D-2). Sinon, elle sort dans une mise à jour, sans retarder le reste.
- **Fichiers.** `cahier-des-charges.md` section 20, `risques.md` R7 rang 7.

### D-11. Repérage de sécurité alcool

- **Recommandation.** Quatre questions de sécurité, sans score ni diagnostic ; une seule réponse positive affiche l'écran 16 et met le module en mode accompagné. Pas de questionnaire AUDIT noté, qui rapprocherait l'app d'un dispositif médical (guide MDCG 2019-11).
- **Qui tranche.** Le décideur, après validation par l'addictologue et le juriste. **Sans l'addictologue, le module Alcool ne sort pas.**
- **Fichiers.** `cahier-des-charges.md` section 7.4, `registre-des-modeles.md` RM-ALC, écran `design/16-securite-alcool.png`.

### D-12. Indicateurs d'usage

- **Recommandation : aucun indicateur envoyé par l'app**, même anonyme. C'est le prix de l'étiquette « Données non collectées », qui est un argument de lancement face à des concurrents qui promettent la confidentialité et déclarent du pistage.
- **Ce qu'on perd.** La mesure fine de l'usage. On mesure à la place par les consoles des stores, la bêta, les signalements volontaires et les avis (`cahier-des-charges.md`, section 18), et par les liens de campagne des consoles (`lancement.md`, section 5).

### D-13. Versions minimales

- **Recommandation de l'agent : iOS 18 ; Android 8.0 (API 26)**, API cible 36 (targetSdkVersion), [exigée par Google Play](https://support.google.com/googleplay/android-developer/answer/11926878) depuis le 31 août 2026.
- **Raison.** iOS 18 apporte les contrôles du Centre de contrôle, qui portent Stop. Le public visé garde des téléphones Android anciens.
- **Décision du 11 décembre 2026 : iOS 18 ; Android 10 (API 29).** Moins de cas à tester sur Android ; les téléphones sous Android 8 et 9 sont exclus. La fiche Google Play et la FAQ le disent.

### D-14. Transfert de l'app vers le compte de la société

- **Question.** Si le compte Apple individuel de secours sert (D-2, pas de D-U-N-S le 11 décembre), peut-on transférer l'app vers le compte de la SARL après le Ramadan, sans perdre l'autorisation Family Controls ?
- **Non vérifié.** Ni la documentation lue ni les forums ne le disent clairement.
- **Recommandation.** Poser la question au support d'Apple dès l'ouverture du compte. Si la réponse est non ou incertaine, choisir entre :
  - publier sous le compte individuel et y rester au moins jusqu'à J90 ;
  - ouvrir le compte organisation de la SARL dès son D-U-N-S et y redemander l'autorisation, au risque de R1.
- **Échéance.** 18 décembre.

### D-15. Étude volontaire après le Ramadan

- **Question.** Évaluer l'app sans trahir la promesse de confidentialité ?
- **Recommandation.** Une étude **à part**, après le Ramadan : protocole préenregistré, consentement explicite et séparé, questionnaires anonymes et export volontaire des compteurs agrégés, de préférence avec une équipe universitaire. Aucune app de ce type n'a d'évaluation publiée pendant le Ramadan.
- **Échéance.** Premier contact avec une équipe avant le 25 janvier, pour que le protocole puisse être déposé avant l'Aïd.
- **Fichiers.** `fondements-scientifiques.md` section 4.

### D-16. Motif du carreau

- **Décision du 4 décembre 2026.** Grenade, sur l'avis du jury des motifs. Puis, le même jour : **Grenade seul**. L'utilisateur ne choisit plus de motif ; l'écran 17 et la planche 18 sont retirés. Le carreau, la mosaïque, la carte de l'Aïd, l'icône et le logo sont tous en Grenade. Fès, Séville et Bursa passent en réserve (`design/source/motifs/reserve/`).
- **Analyse avant la décision** (quand le choix du motif était prévu) :
- **Question.** Quel motif voit l'utilisateur avant d'en choisir un ?
- **Options.** Grenade, l'étoile à huit pointes ; Fès, le motif du logo et de l'icône ; Séville ou Bursa.
- **Recommandation.** Grenade, avis du jury des motifs du 4 décembre 2026 :
  - l'étoile à huit pointes est un signe de l'art islamique que le public reconnaît comme le sien, quelle que soit son origine ; Fès, présenté comme « carreau marocain », donnerait à tous un carreau marqué par un seul pays, sujet sensible pour les nombreux utilisateurs d'origine algérienne ;
  - ses parts sont les mieux équilibrées (quatre coins de 14,5 % et un centre de 42 %) : les fenêtres du jour se voient autant que la nuit, et les états ont la place de se lire ;
  - elle reste nette dans le widget à 24 points et donne une belle carte de l'Aïd.
  Le jury gardait le logo et l'icône en Fès ; avec Grenade seul, ils passent en Grenade.
- **Conséquence.** Moins de travail : ni écran de choix, ni stockage du choix, ni exigences EX-MOT-01, 04 et 05. `design/motifs.json` ne contient plus que Grenade. Toutes les planches sont redessinées en Grenade. Le rang 10 de l'ordre de coupe (motifs au choix) disparaît.
- **Fichiers.** `cahier-des-charges.md` sections 4.10, 12 et 16.2, `charte.md` sections 2, 2.1, 7 et 9, `risques.md` R7, `design/`.
- **Échéance.** 8 janvier, avec la version soumise.

### D-17. Budget du jour : valeurs et rang dans l'ordre de coupe

- **Décision du 4 décembre 2026.**
  - Suggestion à − 20 % de la ligne de base (RM-BUD-02).
  - Journée du budget **de Maghrib à Maghrib**, comme le jour du calendrier hégirien : le budget repart au Maghrib, l'heure de l'iftar pendant le Ramadan. Si le prototype (jour 2) ne valide pas sur iOS le réarmement quotidien à Maghrib, de minuit à minuit sur les deux plateformes, pour garder une seule règle (RM-BUD-08).
  - Rangs 11 et 12 de l'ordre de coupe.
  - La question technique (génération de l'extension Report) reste à l'agent : recommandation ci-dessous.
**Analyse avant la décision.**

- **Contexte.** Le 4 décembre 2026, le décideur a demandé que le temps d'écran entre dans le suivi de l'app, avec des objectifs de réduction. Le principe était tranché ; restaient les valeurs et la place dans le calendrier.
- **Question.** Quelles valeurs de départ pour le budget du jour, et que coupe-t-on en premier si le temps manque ?
- **Options.**
  - Suggestion à − 20 % de la ligne de base (proposée), ou − 10 % pour un départ plus doux, ou aucune suggestion.
  - Journée de Fajr à Fajr, comme la Pause (proposée si le prototype la valide ; non retenue : Maghrib à Maghrib décidé), ou de minuit à minuit, plus simple et plus fiable sur iOS.
  - Rangs 11 et 12 de l'ordre de coupe (proposés : ce sont les derniers ajouts et le Report coûte 6 à 8 jours de travail), ou plus haut, au détriment des motifs ou de la carte de l'Aïd.
- **Recommandation.** Les valeurs proposées du registre (RM-BUD-01 à 10), et les rangs 11 et 12. Le meilleur essai connu sur des limites d'apps quotidiennes (Allcott et al., 2022) mesure environ 16 % de temps en moins sur les apps visées, dont une partie se reporte sur d'autres apps. Mais ses limites fermaient l'app et se levaient mal sur le moment ; le budget de Deen4grands se prolonge après 2 minutes d'attente. L'effet attendu est donc plus faible, et incertain.
- **Question technique liée.** Réglée par D-8 (natif) : l'extension Report est une cible Xcode ordinaire (`architecture.md`, section 3.2).
- **Conséquence.** Le budget et la vue détaillée peuvent arriver en mise à jour pendant le Ramadan. Une extension de plus (Report) demande son identifiant et son autorisation Family Controls, dès l'ouverture du compte Apple (D-2 : compte de la SARL dès son D-U-N-S, ou compte individuel de secours le 11 décembre), au plus tard le 18 décembre.
- **Fichiers.** `cahier-des-charges.md` section 7.8, `architecture.md` sections 3.2 et 4.2, `registre-des-modeles.md` (RM-BUD, RM-KS-05), `risques.md` R1 et R7, `recherche/temps-ecran-objectifs.md`.
- **Échéance.** 18 décembre.

### D-18. Flou de la nudité

- **Question.** L'app floute-t-elle les images de nudité dans les autres apps et le navigateur ?
- **Décision du 4 décembre 2026.** Reporté (« une autre fois »). Le filtre de contenu adulte du module Regard reste en V1.
- **Pourquoi.** Sur iOS, aucune app ne peut flouter le contenu d'une autre app. Une extension Safari est possible, en V2 au plus tôt. Sur Android, il faudrait le service d'accessibilité, que Google examine longuement, pour un bénéfice que rien ne démontre et deux effets indésirables possibles : la curiosité et les scrupules.
- **Complément du 6 décembre 2026 : les extensions de navigateur.** Aucune extension existante ne respecte les règles de Deen4grands : elles floutent aussi selon le genre, ou affichent un compteur, ou envoient des données. Chrome n'accepte aucune extension sur téléphone. Une extension Deen4grands coûterait 17 à 26 jours pour Chrome et Edge sur ordinateur, sans lien avec l'app. La décision ne change pas (`recherche/flou-nudite.md`, section 9).
- **Fichiers.** `recherche/flou-nudite.md`, `cahier-des-charges.md` section 22.

### D-19. Un mois de carreaux par mois lunaire

- **Question.** Quand les carreaux du mois s'emboîtent-ils, et le mois de l'app est-il seulement le Ramadan ?
- **Décision du 14 décembre 2026.** « Ce n'est pas juste le Ramadan, c'est chaque mois lunaire. » Chaque mois hégirien a sa grille de 29 ou 30 carreaux. Pendant le mois, un joint sépare les jours pour que chacun se lise seul. Le soir où commence le mois suivant, au Maghrib, les joints de l'écran « Ton mois » se ferment en une seule animation : les équerres des coins voisins forment un réseau continu de cadres. Le mois clos est rangé dans « Mes mois », sur le téléphone, et une nouvelle grille commence. Le Ramadan est l'un de ces mois ; il garde sa carte de l'Aïd et son parcours.
- **Le jour va de Maghrib à Maghrib** (tranché le 14 décembre 2026, contre Fajr à Fajr). Le carreau d'un jour s'ouvre au Maghrib de la veille : les fenêtres de Maghrib et de la nuit ouvrent le carreau, celles de Fajr, Dhuhr et Asr le ferment. C'est aussi la journée du budget (D-17). Les planches 01, 04 et 09 ont été corrigées le 14 décembre, en français et en anglais.
- **Choix par défaut de l'agent, à confirmer.**
  - Début de chaque mois : la source de dates choisie par l'utilisateur ; la question du soir du 29 reste réservée au Ramadan et à l'Aïd ; un réglage décale un mois d'un jour.
  - Mois de 29 jours : la trentième case reçoit un carreau en contour seul, sans couleur ni date, pour que le mois clos reste un rectangle.
  - Seule la carte de l'Aïd se partage en V1.
- **Questions ouvertes qui en découlent.**
  - Après le parcours de 90 jours, les carreaux continuent mois après mois : ce qui reste gratuit relève de D-9.
  - La Pause vaut de Fajr à Fajr (cahier, section 4.8) : elle couvre la fin d'un carreau et le début du suivant. Son rendu et le compte des « jours de dispense » restent à fixer, avec l'avis du référent religieux.
  - Les retouches d'un mois clos (écart déclaré après coup, reprise, décalage réglé après coup) : mettre à jour le mois clos ou le figer à sa fermeture.
  - Le repli quand aucune date n'est connue pour le mois suivant, et le rendu des jours qui précèdent l'installation.
  - La carte de l'Aïd une fois le Ramadan clos : d'où elle s'ouvre, et si la trentième case d'un Ramadan de 29 jours y figure.
  - La durée de conservation des mois clos face au registre (RM-FEN-04 : 120 jours, puis agrégés par mois).
- **Fichiers.** `cahier-des-charges.md` sections 4, 5.9, 12, 16.2 et 19 ; `charte.md` ; `architecture.md`.

### D-20. Comptes de Deen4parents

- **Question.** Comment authentifier, quoi stocker sur le serveur, et comment chiffrer, maintenant que le compte est obligatoire et que les données vont sur un serveur (« Tout, compte obligatoire », 14 décembre) ?
- **Contraintes posées par le décideur le 14 décembre 2026.**
  1. Ne jamais nommer explicitement la pornographie ni l'alcool dans l'interface.
  2. Toute donnée sensible stockée hors du téléphone est chiffrée de bout en bout.
- **Recommandation** (détail dans `recherche/comptes.md`).
  - **Authentification** : compte créé en silence au premier lancement (identifiant aléatoire, clé d'appareil dans la Secure Enclave ou le Keystore) ; chaque session par un défi signé ; pas de mot de passe, pas de courriel. « Protéger mon compte » : Sign in with Apple, Google ou une clé de secours de 24 mots. Authentification maison, pas celle de Supabase, pour garder le serveur remplaçable.
  - **Données** : le serveur lit seulement l'identifiant, des empreintes, les droits (Pass) et des dates arrondies. Tout le reste va dans un coffre de paquets opaques, de taille arrondie, sans type en clair. La cordée reste à part. Rien de Temps d'écran ne part (contrat d'Apple).
  - **Chiffrement** : une clé maîtresse née sur le téléphone, jamais envoyée en clair ; une clé pour le contenu et une pour l'espace discret, dérivées par HKDF ; XChaCha20-Poly1305. La clé revient par le trousseau iCloud, le Block Store de Google ou la clé de secours. Sans aucun des trois, les Pass reviennent, l'historique non.
  - **Discrétion** : le module Alcool prend un nom neutre (proposition : « Garder l'esprit clair ») ; EX-HAB-04 se durcit (le mot n'apparaît nulle part dans l'interface) ; aucun nom de module sur le serveur, dans les reçus ni dans les notifications. La fiche des stores et le questionnaire d'âge restent exacts.
- **Nom pour le marché anglophone** (vérifié le même jour, complète D-4, ajustement 7) : Deen4parents tient. Aucun homonyme trouvé ; « Deen » est encombré sur l'App Store, la différence se fait sur « 4parents » ; le risque « parental control » est paré par la première ligne des fiches. Recherche de marque (USPTO, UKIPO, EUIPO, OMPIC) et achat des domaines avant l'annonce.
- **Ce qui tombe si elle est tranchée ainsi.** « Pas de compte obligatoire » et l'étiquette « Données non collectées » (cahier 16.1) ; EX-DON-01 et EX-DON-06 deviennent « rien ne quitte l'appareil en clair » ; `AGENTS.md` 4.2 suit.
- **Coût.** 30 à 45 h pour les deux plateformes (estimation de l'agent), plus la relecture de sécurité. Le compte en V1 ou en mise à jour se tranche avec D-10, le 4 janvier.
- **Après la décision.** Renommer « Deen4grands » en « Deen4parents » dans tous les fichiers (D-4, ajustement 7).
- **Fichiers.** `recherche/comptes.md` ; à reporter dans `cahier-des-charges.md` 7 et 16, `architecture.md`, `AGENTS.md` 4.2 et 4.4, `risques.md` R9.

## 3. Journal des décisions

| Date | ID | Décision | Par | Report dans |
|---|---|---|---|---|
| 2026-12-04 | — | Motifs au choix : l'utilisateur choisit le dessin de ses carreaux ; le motif change la forme, jamais le sens. Le défaut reste à trancher (D-16). | décideur | cahier 4.10, `charte.md` 2.1, planches 17 et 18 |
| 2026-12-04 | D-17 | Le temps d'écran entre dans le suivi, avec des objectifs de réduction, en V1. Les valeurs restent à trancher. | décideur | cahier 7.8, architecture, registre (RM-BUD), risques R1 et R7 |
| 2026-12-04 | D-18 | Flou de la nudité reporté ; filtre de contenu adulte maintenu. | décideur | cahier 22, `recherche/flou-nudite.md` |
| 2026-12-04 | D-2 | Apple : compte organisation de la SARL marocaine ; compte individuel en secours le 11 décembre sans D-U-N-S. Google : compte personnel du décideur, en France. Adresse publique sur Google : adresse personnelle. | décideur | risques R5 et section 5, cahier 20, D-14, `lancement.md` S0 à S4 |
| 2026-12-08 | D-2 | D-U-N-S demandé le 8 décembre, attendu vers le 15 à 17 ; compte Apple individuel de secours ouvert dès le 9 décembre. | décideur | risques R5, `lancement.md` S1 |
| 2026-12-11 | D-2 | Compte Apple individuel et demande de D-U-N-S reportés au week-end du 12-13 décembre (signal d'alerte de R5). | décideur | risques R5, `lancement.md` S1 |
| 2026-12-11 | D-1 | iOS et Android. | décideur | `architecture.md` 1 |
| 2026-12-11 | D-13 | iOS 18 ; Android 10 (API 29), au lieu d'Android 8 recommandé. | décideur | `architecture.md` 1 et 9, `AGENTS.md` 3 |
| 2026-12-12 | D-2 | Compte Apple individuel du décideur déjà actif : il sert pour les identifiants et Family Controls. | décideur | risques R5, `lancement.md` S1 |
| 2026-12-11 | D-8 | Natif : SwiftUI et Kotlin avec Jetpack Compose, au lieu de React Native avec Expo recommandé. | décideur | `architecture.md`, `AGENTS.md` 3, risques R7 et section 4, `profil-du-projet.md` |
| 2026-12-11 | D-5 | 10 minutes par défaut (5, 20, 30) ; 15, 20, 30 si le prototype montre une gêne. | décideur | registre RM-STP-01 |
| 2026-12-14 | D-4 | Nom public : « Deen4grands », l'app des grands, en complément de Deen4kids, au lieu de « Cinq départs » recommandé par le jury. En anglais : « Deen4parents ». Aucun nom arabe affiché. Domaines et recherche de marque avant toute annonce. | décideur | `README.md`, `profil-du-projet.md`, `cahier-des-charges.md`, `charte.md`, `lancement.md`, `risques.md`, `AGENTS.md`, `design/` |
| 2026-12-14 | D-3 | 16 ans et plus ; Alcool et « Garder mon regard » à 18 ans ; aucun mode parental. « 18+ partout » écarté pour servir les lycéens. Le juriste vérifie. | décideur | cahier section 2, registre RM-REG-04 et RM-ALC-08 |
| 2026-12-14 | D-4 | Vocabulaire propre à Deen4grands : Cordée (au lieu de Cercle), Mon mois et Ton mois (au lieu de Mosaïque), ni « pièce » ni « zellige », mode Confiance et proche de confiance (au lieu de Gardien). | décideur | tous les documents, `design/`, vidéo anglaise et sa voix |
| 2026-12-14 | D-19 | Un mois de carreaux par mois lunaire : 29 ou 30 carreaux, qui s'emboîtent le soir où commence le mois suivant ; le Ramadan est l'un de ces mois. | décideur | cahier 4, 5.9, 12, 16.2, 19 ; `charte.md` ; `architecture.md` |
| 2026-12-14 | D-19 | Le jour, donc le carreau, va de Maghrib à Maghrib, et non de Fajr à Fajr. | décideur | cahier 4.1, 4.11, 12.1 ; `charte.md` 2.2 et 9 ; `architecture.md` 9.1 ; planches 01, 04 et 09 |
| 2026-12-14 | D-4 | Icône inchangée : carreau Grenade, icône neutre en octogone ; la parenté visuelle avec Deen4kids est assumée. | décideur | aucun fichier à changer (D-16 tient) |
| 2026-12-14 | D-4 | Deen4kids toujours ouverte : jamais mise en pause par le verrou, Stop, le budget ou la friction ; automatique sur Android, proposée à l'accueil sur iPhone. | décideur | cahier 5.7 ; `architecture.md` ; planche 15 |
| 2026-12-14 | D-4 | Nom unique : « Deen4parents » partout, en français et en anglais, au lieu de « Deen4grands » en français ; en anglais, « grands » veut dire grands-parents ou des milliers de dollars. | décideur | D-4, ajustement 7 ; renommage de tous les fichiers à faire après D-20 |
| 2026-12-04 | D-16 | Motif par défaut : Grenade, puis Grenade seul, sans choix pour l'utilisateur ; icône et logo en Grenade ; Fès, Séville et Bursa en réserve. | décideur | cahier 4.10, 12 et 16.2, `charte.md` 2, 2.1, 7 et 9, risques R7, `AGENTS.md` 4.5, `design/` (planches redessinées, 17 et 18 retirées, `motifs.json`) |
| 2026-12-04 | D-17 | Budget suggéré à − 20 % ; journée de Maghrib à Maghrib, repli à minuit si le prototype échoue ; rangs 11 et 12 de l'ordre de coupe. | décideur | cahier 7.8, registre (RM-BUD-02, RM-BUD-08), architecture 4.2, risques section 4, note de statut de `recherche/temps-ecran-objectifs.md` |
| 2026-12-14 | D-20 | Contrainte : aucun mot explicite (pornographie, alcool) dans l'interface. | décideur | `recherche/comptes.md` 5 ; à reporter dans le cahier (EX-HAB-04) après D-20 |
| 2026-12-14 | D-20 | Contrainte : toute donnée sensible stockée hors du téléphone est chiffrée de bout en bout. | décideur | `recherche/comptes.md` 3 et 4 |
