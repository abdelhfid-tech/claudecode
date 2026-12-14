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
| D-20 | Comptes : que garde le serveur ? | « Le forfait seulement » (agent) | décideur ; juriste pour la mise en œuvre | principe : 14 décembre ; mise en œuvre : 18 décembre | **tranchée le 14 décembre : « Tout, compte obligatoire »**, avec la précision du même jour (données chiffrées de bout en bout, rien de visible sur le porno ni l'alcool) ; mise en œuvre à trancher |
| D-6 | Méthode de calcul présélectionnée | aucune : la question est obligatoire | décideur, référent religieux | 18 décembre | ouverte |
| D-11 | Repérage de sécurité alcool | quatre questions sans score | décideur, addictologue, juriste | 18 décembre | ouverte |
| D-12 | Indicateurs d'usage | aucun indicateur envoyé par l'app ; depuis D-20, aucun indicateur calculé à partir des comptes (proposé) | décideur | 18 décembre | ouverte |
| D-14 | Transfert de l'app vers le compte de la société | ne se pose que si le compte Apple individuel de secours sert (D-2) : demander alors à Apple | décideur | 18 décembre | ouverte |
| D-17 | Budget du jour : valeurs et rang dans l'ordre de coupe | suggestion à − 20 % de la ligne de base ; journée de Maghrib à Maghrib si le prototype la valide ; rangs 11 et 12 de l'ordre de coupe | décideur | 18 décembre | **tranchée le 4 décembre** |
| D-10 | Cordée au lancement ou en mise à jour | au lancement si l'AIPD est prête avant la première soumission iOS, sinon en mise à jour ; depuis D-20, AIPD de toute l'app avant P4 (proposé) | décideur, juriste | 4 janvier | ouverte |
| D-16 | Motif du carreau | Grenade seul, sans choix pour l'utilisateur ; icône et logo en Grenade | décideur | 8 janvier | **tranchée le 4 décembre** |
| D-21 | Œuvre commune parent et enfants à la fin du Ramadan | « Cadre 2027, puis intégré » (agent) | décideur | principe : 14 décembre ; textes et mesures : 15 janvier | **tranchée le 14 décembre : « Cadre à imprimer seulement »** ; mise en œuvre proposée, à trancher |
| D-9 | Formule payante | Pass de 60 jours, « paie ce que tu peux » | décideur | 25 janvier | ouverte |
| D-7 | Partenariat Mawaqit | prendre contact, sans en dépendre | décideur | sans échéance bloquante | ouverte |
| D-15 | Étude volontaire après le Ramadan | oui, avec une équipe universitaire | décideur | 25 janvier pour la prise de contact | ouverte |
| D-18 | Flou de la nudité | reporté après l'Aïd ; le filtre de contenu adulte reste en V1 | décideur | — | **tranchée le 4 décembre** |
| D-19 | Un mois de carreaux par mois lunaire | chaque mois hégirien a ses 29 ou 30 carreaux, qui s'emboîtent le soir où commence le mois suivant | décideur | — | **tranchée le 14 décembre** |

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
  - Google exige un compte organisation pour certaines apps de santé (cahier, section 20). Si le support de Google répond que la déclaration de Deen4parents l'impose, le repli est un compte organisation de la SARL sur Google Play, sans vente du Pass sur Android.
  - Deux éditeurs : la SARL sur iOS, le décideur en personne sur Android. La politique de confidentialité et les mentions légales doivent nommer le bon responsable sur chaque plateforme, et dire qui est responsable du serveur de la cordée.
  - Loi marocaine 09-08 : un traitement de données sensibles (santé, religion) par une société marocaine demande une autorisation préalable de la CNDP, et l'hébergement à Paris est un transfert vers l'étranger ([résumé CMS](https://cms.law/fr/mar/legal-updates/flash-info-maroc-etat-des-lieux-de-la-protection-des-donnees-a-caractere-personnel-au-maroc-loi-n-09-08)). Le RGPD s'applique aussi aux utilisateurs en France, et une société sans établissement dans l'Union doit sans doute désigner un représentant dans l'Union (RGPD, art. 27).
  - Une société marocaine dirigée depuis la France peut être imposable en France : à vérifier avec un expert-comptable.
  - **Mise à jour du 14 décembre 2026 (D-20).** Le serveur ne porte plus seulement la cordée : il garde le compte de chaque personne et son coffre chiffré. Le responsable nommé dans la politique couvre donc tout le serveur. Si la SARL est responsable, l'autorisation de la CNDP couvrirait toute l'app, pas seulement la cordée (à vérifier avec le juriste). La déclaration de chiffrement à l'ANSSI se dépose au nom du fournisseur : aujourd'hui le porteur en personne, éditeur sur les deux stores (D-20, question 9).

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
- **Avec D-20 (14 décembre 2026).** La porte d'âge passe avant toute demande d'adresse e-mail : avant 16 ans, aucune adresse n'est demandée, rien n'est envoyé ni gardé. Proposé : seule la tranche d'âge est gardée, dans le coffre chiffré ; le serveur ne connaît pas l'âge. Le compte ne donne aucun accès à un parent ni à un foyer Deen4kids : la règle « aucun mode parental » tient.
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
    - **Mise à jour du 14 décembre 2026 (D-20).** Le porteur a précisé : « On n'est pas obligé de parler de porno ou d'alcool ». Les textes publics ne nomment donc plus ces deux sujets (fiches, captures, courriels, achats, page publique ; détail dans D-20). Les modules restent dans l'app, derrière l'espace discret. Le lien public entre les deux marques demeure ; sur la fiche, seule reste la mention générique de la classification (« alcool, tabac ou drogues »), que le module Tabac impose à lui seul.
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
    4. Vocabulaire : les mots de Deen4kids sortent de Deen4parents. Le Cercle devient la **Cordée** (anglais « Group ») ; la Mosaïque devient **Mon mois** pour l'onglet et **Ton mois** pour l'écran (anglais « My month », « Your month »), et « les trente carreaux » dans la communication ; plus de « pièce » (on nomme la fenêtre) ni de « zellige » ; le mode Gardien devient le **mode Confiance**, avec un « proche de confiance ». Repris dans tous les documents, les planches, les deux canevas, la vidéo anglaise et sa voix (nouvelle prise ElevenLabs). Les noms de fichiers et de code (`09-mosaique`, `11-cercle`, `Mosaic`, `Circle`, `Guardian`) restent. La liste des mots réservés à Deen4kids est dans `AGENTS.md` 4.4 et `charte.md` 8.
    5. Icône : rien ne change. L'icône reste le carreau Grenade (étoile cobalt à huit branches au centre), l'icône neutre reste un octogone (D-16). La parenté visuelle avec Deen4kids (étoile miel sur octogone cobalt) est assumée, même si un enfant peut confondre les deux apps sur le même téléphone. Les options « sans étoile ni octogone » et « centre couleur Encre » sont écartées.
    6. Même téléphone : **Deen4kids est toujours ouverte**, comme Téléphone et Messages. Ni le verrou des prières (option « tout sauf l'essentiel » comprise), ni Stop, ni le budget, ni la friction ne la mettent en pause : le cercle du soir de Deen4kids a lieu pendant le verrou de Maghrib ou d'Isha. Sur Android, l'exemption est automatique si Deen4kids est installée ; sur iPhone, les jetons d'app sont opaques, donc l'accueil propose de l'ajouter (un bouton, puis Deen4kids choisie dans la liste d'Apple). Écran 15 mis à jour ; règle détaillée dans le cahier (5.7, EX-VER-15 et 16) et l'architecture (4.2, 4.4). **Limite à tester au prototype** : jusqu'à l'Aïd, Deen4kids n'est qu'une app web (son D-32). Sur Android, Chrome l'installe sous un autre identifiant ; sur iPhone, rien ne dit qu'elle reste ouverte quand Safari est en pause. Restent à confirmer : Deen4kids hors du plafond de 10 apps (choix de l'agent) ; l'étape de l'accueil qui la propose (4/6, Temps d'écran ; 5/7 depuis D-20, proposé) ; si l'ajout d'une app toujours ouverte attend le Fajr suivant, comme tout assouplissement.
    7. Nom unique : **« Deen4parents » partout**, en français comme en anglais (choix du décideur, le 14 décembre, contre « garder les deux noms » et « chercher un autre nom »). Raison : en anglais, « grands » veut dire grands-parents, ou des milliers de dollars ([Lingoland](https://lingolandedu.com/en/english-english-dictionary/grands)) ; « parents » s'écrit pareil dans les deux langues. Une seule marque, un seul domaine, une seule fiche par store, et la paire Deen4kids et Deen4parents se lit d'un coup. Risques gardés : « parents » fait attendre un contrôle parental, que l'app n'a pas (la première ligne des fiches dit que l'app sert à ses propres habitudes) ; un jeune de 16 à 25 ans sans enfant peut ne pas s'y reconnaître. À faire : renommer « Deen4grands » dans tous les fichiers, les planches, les deux canevas et la vidéo, après la décision sur les comptes (D-20) ; acheter deen4parents.app, .com et .fr en priorité ; recherche de marque sur DEEN4PARENTS et DEEN4KIDS. D-20 est écrite le 14 décembre : le renommage peut partir. Un avantage pour la discrétion voulue par D-20 : le nom ne nomme aucune habitude.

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
  - Plus de dépendance à `react-native-device-activity`, dont la dernière version date du 19 février 2026. Les suffixes des identifiants sont choisis par Deen4parents (`architecture.md`, section 3.2).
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
- **Mise à jour du 14 décembre 2026 (D-20).** Le compte obligatoire vient du forfait « all », qui doit couvrir Deen4parents et Deen4kids. Proposé, à trancher (`recherche/forfaits-parents-enfants-all.md`, `recherche/comptes-deen4parents.md`) :
  - en 2027, le Pass de 60 jours seul, rattaché au compte, donc retrouvé sur un autre téléphone ;
  - le forfait « all » avec la 2.0 de Deen4kids, vers le 15 octobre 2027, par un bon signé qui passe par le téléphone (`architecture.md`, section 15.10) ;
  - tout achat reconnu dans une app doit aussi y être en vente (règle 3.1.3(b), [Apple](https://developer.apple.com/app-store/review/guidelines/)) ;
  - libellés d'achat neutres : « Pass 60 jours » (« 60-day Pass »), identifiant `pass_60j` ;
  - « Je ne peux pas payer » rattaché au compte ou non : à trancher.
- **Fichiers.** `cahier-des-charges.md` section 19.

### D-10. Cordée au lancement ou en mise à jour

- **Constat.** La cordée est la seule fonction qui envoie des données (chiffrées) à un serveur. Elle exige une analyse d'impact (AIPD) et un registre des traitements. Si le juriste juge que le noyau local relève aussi du RGPD, l'AIPD couvre toute l'app (cahier, section 16.1).
- **Recommandation.** Si l'AIPD et la relecture du juriste sont prêtes avant la première soumission iOS (P4, entre le 4 et le 8 janvier), la cordée sort avec la première version, à condition aussi, si la SARL est responsable de la cordée, d'avoir l'autorisation de la CNDP (D-2). Sinon, elle sort dans une mise à jour, sans retarder le reste.
- **Mise à jour du 14 décembre 2026 (D-20).** La cordée n'est plus la seule fonction qui envoie des données : le coffre chiffré de chaque compte part aussi au serveur. L'AIPD doit donc couvrir toute l'app, avant le premier compte en production. Le repli « la cordée sort dans une mise à jour » ne protège plus le lancement : c'est toute l'app qui attend l'AIPD. Proposé, à trancher (D-20, question 11) : D-10 devient « AIPD de toute l'app prête avant P4 », et l'AIPD commence cette semaine.
- **Fichiers.** `cahier-des-charges.md` section 20, `risques.md` R7 rang 7.

### D-11. Repérage de sécurité alcool

- **Recommandation.** Quatre questions de sécurité, sans score ni diagnostic ; une seule réponse positive affiche l'écran 16 et met le module en mode accompagné. Pas de questionnaire AUDIT noté, qui rapprocherait l'app d'un dispositif médical (guide MDCG 2019-11).
- **Qui tranche.** Le décideur, après validation par l'addictologue et le juriste. **Sans l'addictologue, le module Alcool ne sort pas.**
- **Avec D-20 (14 décembre 2026), proposé.** Le résultat du repérage reste sur le téléphone : sur un nouveau téléphone, refaire les questions protège. L'écran 16 reste, car il protège (avis médical avant un arrêt brutal). Il s'ouvre de deux façons, sans que le mot « alcool » paraisse ailleurs : dans l'espace discret, quand on active le module ; depuis « Besoin d'aide maintenant », par une ligne neutre (« Arrêter d'un coup peut être risqué : lire avant »), sans compte, sans Face ID, sans réseau (EX-SEC-01).
- **Fichiers.** `cahier-des-charges.md` section 7.4, `registre-des-modeles.md` RM-ALC, écran `design/16-securite-alcool.png`.

### D-12. Indicateurs d'usage

- **Recommandation : aucun indicateur envoyé par l'app**, même anonyme. C'est le prix de l'étiquette « Données non collectées », qui est un argument de lancement face à des concurrents qui promettent la confidentialité et déclarent du pistage.
- **Ce qu'on perd.** La mesure fine de l'usage. On mesure à la place par les consoles des stores, la bêta, les signalements volontaires et les avis (`cahier-des-charges.md`, section 18), et par les liens de campagne des consoles (`lancement.md`, section 5).
- **Mise à jour du 14 décembre 2026 (D-20).** L'étiquette « Données non collectées » n'est plus atteignable : l'adresse, l'identifiant du compte et les achats sont collectés. La raison principale de D-12 tombe, mais D-12 reste ouverte. Le serveur voit déjà des chiffres : comptes créés, sessions, date d'écriture du coffre à la semaine près. Proposé (D-20, question 12) : aucun indicateur calculé à partir des comptes ; seulement des totaux techniques (nombre de comptes, volume) pour dimensionner le serveur, jamais par personne ; le dire en public.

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
- **Avec D-20 (14 décembre 2026).** Deux questions de plus pour Apple, toutes deux à vérifier :
  - le transfert garde-t-il ce que le compte ajoute : les clés de l'App Store Server API, l'`appAccountToken` des achats, le domaine associé du site, et surtout la clé de compte gardée dans le trousseau iCloud ? Le groupe d'accès du trousseau commence par le préfixe d'équipe : si ce préfixe change, la clé synchronisée peut devenir illisible, et chacun devrait alors passer par sa clé de secours (`architecture.md`, section 15.5) ;
  - la règle 5.1.1(ix) vise les apps aux données sensibles publiées par une personne morale ; Deen4parents est sur le compte individuel du porteur. Cela rend la question du transfert plus pressante (probable, d'après `recherche/comptes-deen4parents.md`).
- **Échéance.** 18 décembre.

### D-15. Étude volontaire après le Ramadan

- **Question.** Évaluer l'app sans trahir la promesse de confidentialité ?
- **Recommandation.** Une étude **à part**, après le Ramadan : protocole préenregistré, consentement explicite et séparé, questionnaires anonymes et export volontaire des compteurs agrégés, de préférence avec une équipe universitaire. Aucune app de ce type n'a d'évaluation publiée pendant le Ramadan.
- **Échéance.** Premier contact avec une équipe avant le 25 janvier, pour que le protocole puisse être déposé avant l'Aïd.
- **Avec D-20 (14 décembre 2026).** L'étude n'utilise pas les données des comptes. Le serveur ne peut pas lire le coffre ; l'export volontaire reste le seul chemin, avec un consentement séparé.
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
- **Recommandation.** Les valeurs proposées du registre (RM-BUD-01 à 10), et les rangs 11 et 12. Le meilleur essai connu sur des limites d'apps quotidiennes (Allcott et al., 2022) mesure environ 16 % de temps en moins sur les apps visées, dont une partie se reporte sur d'autres apps. Mais ses limites fermaient l'app et se levaient mal sur le moment ; le budget de Deen4parents se prolonge après 2 minutes d'attente. L'effet attendu est donc plus faible, et incertain.
- **Question technique liée.** Réglée par D-8 (natif) : l'extension Report est une cible Xcode ordinaire (`architecture.md`, section 3.2).
- **Conséquence.** Le budget et la vue détaillée peuvent arriver en mise à jour pendant le Ramadan. Une extension de plus (Report) demande son identifiant et son autorisation Family Controls, dès l'ouverture du compte Apple (D-2 : compte de la SARL dès son D-U-N-S, ou compte individuel de secours le 11 décembre), au plus tard le 18 décembre.
- **Fichiers.** `cahier-des-charges.md` section 7.8, `architecture.md` sections 3.2 et 4.2, `registre-des-modeles.md` (RM-BUD, RM-KS-05), `risques.md` R1 et R7, `recherche/temps-ecran-objectifs.md`.
- **Échéance.** 18 décembre.
- **Avec D-20 (14 décembre 2026).** Le budget utilisé, les fausses alertes et les minutes d'usage restent sur le téléphone : le contrat d'Apple l'impose sur iPhone (DPLA 3.3.3(P)) ; même règle sur Android (proposé). EX-BUD-04 tient. Seules les limites choisies partent, chiffrées, dans le coffre (`architecture.md`, section 15.4).

### D-18. Flou de la nudité

- **Question.** L'app floute-t-elle les images de nudité dans les autres apps et le navigateur ?
- **Décision du 4 décembre 2026.** Reporté (« une autre fois »). Le filtre de contenu adulte du module Regard reste en V1.
- **Pourquoi.** Sur iOS, aucune app ne peut flouter le contenu d'une autre app. Une extension Safari est possible, en V2 au plus tôt. Sur Android, il faudrait le service d'accessibilité, que Google examine longuement, pour un bénéfice que rien ne démontre et deux effets indésirables possibles : la curiosité et les scrupules.
- **Complément du 6 décembre 2026 : les extensions de navigateur.** Aucune extension existante ne respecte les règles de Deen4parents : elles floutent aussi selon le genre, ou affichent un compteur, ou envoient des données. Chrome n'accepte aucune extension sur téléphone. Une extension Deen4parents coûterait 17 à 26 jours pour Chrome et Edge sur ordinateur, sans lien avec l'app. La décision ne change pas (`recherche/flou-nudite.md`, section 9).
- **Avec D-20 (14 décembre 2026).** Avec un compte, une extension d'ordinateur pourrait parler à l'app : la prémisse « sans lien avec l'app » change. La décision ne change pas. Le signal du flou, s'il vient après l'Aïd, reste sur le téléphone (DPLA 3.3.3(N)).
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
- **Avec D-20 (14 décembre 2026), proposé.** Les mois clos restent sur le téléphone, et une copie chiffrée part dans le coffre du compte (bloc 1). L'éditeur ne peut pas la lire. La durée de conservation vaut aussi pour cette copie : la purge se fait sur le téléphone, qui réécrit le coffre ; les sauvegardes du serveur gardent l'ancien bloc, illisible, 7 jours de plus (`architecture.md`, sections 9.1 et 15).
- **Fichiers.** `cahier-des-charges.md` sections 4, 5.9, 12, 16.2 et 19 ; `charte.md` ; `architecture.md`.

### D-20. Comptes obligatoires, données chiffrées de bout en bout sur le serveur

- **Contexte.** Jusqu'au 14 décembre 2026, la promesse de l'app était : pas de compte, rien ne quitte le téléphone, aucun kit tiers. Seule la cordée envoyait des messages, chiffrés de bout en bout (D-10 ; `architecture.md`, section 1 ; cahier, section 16.1). Le 14 décembre, le porteur veut un forfait « all » qui couvre Deen4parents et Deen4kids (`recherche/forfaits-parents-enfants-all.md`). Un achat fait dans une app ne peut être reconnu dans l'autre que par un compte (règles 3.1.1 et 3.1.3(b), [Apple](https://developer.apple.com/app-store/review/guidelines/)).
- **Question posée au porteur.** « Qu'est-ce que ce compte garde sur le serveur ? »
- **Options.**
  - « Le forfait seulement » : la recommandation de l'agent.
  - « Forfait + sauvegarde chiffrée ».
  - « Tout, compte obligatoire », dont le texte était : « Tout le monde crée un compte et les données vont sur le serveur. Plus simple à coder, mais fin de la promesse rien ne quitte le téléphone ».
- **Décision du 14 décembre 2026 : « Tout, compte obligatoire ».** Tout le monde crée un compte, et les données de l'app vont sur le serveur. « Le forfait seulement » et « Forfait + sauvegarde chiffrée » sont écartées.
- **Précision du porteur, le même jour, mot pour mot.**

  > « On n'est pas obligé de parler de porno ou d'alcool »
  >
  > « Ou alors c'est chiffré trouve le bon moyen »

- **Lecture retenue par l'agent principal** (le porteur peut la corriger). Deux règles, appliquées ensemble, sans revenir sur le compte obligatoire ni sur l'envoi des données :
  1. **Chiffrement de bout en bout** de toutes les données de la personne : habitudes choisies, fenêtres, écarts, modules, mois, réglages du verrou, espace discret, journal. Le serveur ne garde en clair que l'adresse e-mail, l'état du Pass et des dates. Même l'éditeur ne peut pas savoir quelles habitudes une personne suit.
  2. **Rien de visible ne parle de porno ni d'alcool** : nom, fiches des stores, captures, sous-titre, mots-clés, courriels du compte, notifications, libellés d'achat, métadonnées en clair sur le serveur, page publique.

  Le porteur laisse le choix du moyen (« trouve le bon moyen ») : le moyen décrit plus bas est une proposition.
- **Une remarque honnête.** Avec le chiffrement de bout en bout, « Tout » se rapproche de l'option écartée « Forfait + sauvegarde chiffrée ». Deux différences restent : le compte est obligatoire pour tous, et toutes les données partent, sauf les exceptions listées plus bas.
- **Le moyen proposé, à trancher.** Détail dans `recherche/comptes-deen4parents.md` ; construction dans `architecture.md`, section 15.
  - **Compte** : adresse e-mail et code à 6 chiffres, sans mot de passe. Il se crée juste après la question d'âge.
  - **Serveur** : Supabase, région Paris, dans une organisation propre à Deen4parents, sans lien avec Deen4kids.
  - **Clé** : 256 bits, créée sur le téléphone. Elle suit sans mot de passe en plus, par le trousseau iCloud (iPhone) ou Block Store (Android), tous deux chiffrés de bout en bout ([Apple](https://support.apple.com/en-us/102651), [Android](https://developer.android.com/identity/block-store)). En plus : une clé de secours de 128 bits, montrée une fois, et un transfert par QR code depuis l'ancien téléphone. Une passkey avec l'extension PRF viendrait en V2 : documentée sur iOS 18, pas pour les apps Android natives.
  - **Coffre** : 3 blocs de taille fixe, chiffrés en AES-256-GCM (CryptoKit sur iOS, Tink sur Android). Le code reçu par courriel ouvre le compte, jamais le coffre.
  - **Si tout est perdu** (téléphone, trousseau ou sauvegarde Google, clé de secours) : le coffre est perdu pour toujours ; pas même l'éditeur ne peut le rouvrir. Le compte, le Pass, le verrou et Stop restent. L'app le dit avant la création du compte.
  - **Restent sur le téléphone** : données de Temps d'écran et budget utilisé (contrat d'Apple, DPLA 3.3.3(P)), jetons d'apps, état du verrou du jour (aucun historique de prière), coordonnées, minutes d'usage Android, signal du flou (après l'Aïd), case « Orienter vite », résultat du repérage alcool, notes vocales en V1.
- **Rien de visible : ce que ça donne** (proposé, sauf le principe).
  - **Nom** : « Deen4parents » ne nomme aucune habitude (D-4).
  - **Fiches** : sous-titre « Ramadan, prière et écrans » ; mots-clés sans terme sensible ; aucune capture de l'espace discret ni de l'écran 16 ; en fin de description, une phrase neutre : « Un espace discret, protégé par Face ID et réservé aux 18 ans et plus, pour les habitudes que tu gardes pour toi. » Coût : l'app ne sortira pas sur une recherche « bloqueur porno ».
  - **Achats** : « Pass 60 jours », identifiant `pass_60j`.
  - **Courriels** : expéditeur « Deen4parents », objet « Code de connexion », texte impersonnel, sans « tu » ni « vous », car il peut s'afficher dans une boîte partagée.
  - **Notifications** : locales et neutres ; rien pour l'espace discret par défaut.
  - **Serveur** : aucun nom de table, de fonction, de produit ou de lien qui nomme une habitude ; un test en CI cherche ces mots et fait échouer le build.
  - **Dans l'app** : à l'écran 14, une seule ligne « Une habitude discrète » (18 ans et plus, derrière Face ID). Dans l'espace discret, chaque module est décrit en clair ; noms par défaut « Mon cap » (Regard) et « Mon choix » (Alcool), que l'on peut changer.
  - **L'écran 16, « Sécurité alcool », reste**, car il protège : avis médical avant un arrêt brutal. Il s'ouvre dans l'espace discret quand on active le module, ou depuis « Besoin d'aide maintenant » par une ligne neutre, sans compte, sans Face ID, sans réseau (D-11).
  - **Classification, remplie honnêtement** ([Apple](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions), [PEGI](https://pegi.info/what-do-the-labels-mean)). Apple : alcool, tabac ou drogues « occasionnel » ; thèmes adultes ou suggestifs « occasionnel » ; contenu sexuel ou nudité « aucun » ; information médicale « occasionnel ». Note calculée probablement 13+, relevée à 16+ pour suivre les CGU ; un module 18+ derrière une porte d'âge impose-t-il 18+ à toute l'app ? À vérifier. Google : questionnaire IARC ; en France, résultat possible PEGI 16 avec le descripteur « Drogues », à vérifier en remplissant le questionnaire. La fiche affichera donc une mention générique « alcool, tabac ou drogues » : le module Tabac, visible, suffit à l'imposer. On ne l'évite pas sans mentir.
  - **Notes de revue** : elles décrivent en clair les modules Alcool et Regard, le seuil de 18 ans et l'espace discret. Apple (règle 2.3.1) et Google (« Deceptive Behavior », [Google](https://support.google.com/googleplay/android-developer/answer/9888077)) interdisent les fonctions cachées.
  - **Limites** : le code de l'app contient les textes de l'espace discret ; le reçu d'un organisateur de famille Apple ou Google porte « Deen4parents, Pass 60 jours » ; Google demande des fonctions « clear and documented in your store listing ». Si la phrase neutre ne suffit pas, il faudra nommer ces habitudes une fois, en mots sobres : décision du porteur.
- **Ce qui ne change pas.**
  - Le verrou, Stop, « Besoin d'aide maintenant » et « Mes apps restent bloquées » marchent sans compte, sans session et sans réseau. En cas de doute, le blocage s'ouvre.
  - Pas de publicité, pas de vente de données, aucun kit tiers : ni Firebase ni Sentry, que Deen4kids utilise.
  - Notifications locales seulement.
  - La cordée garde son canal à part : ses requêtes ne portent ni jeton de session ni identifiant de compte (EX-CER-02).
  - Aucun compte ne donne accès aux données d'un autre ; aucun mode parental (D-3).
- **Ce que la décision coûte.**
  - **La promesse « rien ne quitte le téléphone » tombe.** Elle est dans le pitch, la vidéo, la page publique, la politique de confidentialité et l'écran 14. Nouvelle promesse proposée, vraie si le chiffrement est construit comme prévu : « Ce que tu notes est chiffré sur ton téléphone avant de partir. Nous ne pouvons pas le lire. »
  - **L'étiquette « Données non collectées » tombe** (EX-MES-01) : l'adresse, l'identifiant et les achats sont collectés. Google n'oblige pas à déclarer des données chiffrées de bout en bout ([Google](https://support.google.com/googleplay/android-developer/answer/10787469)). Chez Apple, « collect » vise des données gardées « in a readable form » ([Apple](https://developer.apple.com/app-store/app-privacy-details/)) ; Apple ne dit rien du chiffrement : lui poser la question.
  - **Le RGPD s'applique en plein.** Être inscrit révèle une pratique religieuse (art. 9). Il faut une AIPD de toute l'app avant le premier compte en production, le registre (art. 30), un consentement explicite séparé des CGU (art. 9.2.a) et une procédure en cas de violation (art. 33 et 34) ([RGPD](https://eur-lex.europa.eu/eli/reg/2016/679/oj)). Le chiffrement ne lève aucune de ces obligations : chez l'éditeur, des données chiffrées ou pseudonymisées restent des données personnelles ([CEPD, lignes directrices 01/2025](https://www.edpb.europa.eu/system/files/2025-01/edpb_guidelines_202501_pseudonymisation_en.pdf)). Il dispense en principe d'informer chaque personne si le coffre fuit (art. 34.3.a), pas si la liste des adresses fuit.
  - **Le consentement peut ne pas être libre** (art. 7.4) : refuser l'envoi veut dire ne pas avoir l'app. Avis écrit du juriste avant le premier compte réel. L'aide immédiate reste ouverte sans compte.
  - **HDS** : le chiffrement ne fait ni entrer ni sortir du champ. Seul compte le champ : données recueillies lors d'activités de prévention, de soins ou de suivi, pour le compte d'un patient ou d'un professionnel ([ANS](https://esante.gouv.fr/faq/quel-est-le-champ-dapplication-de-la-legislation-relative-lhebergement-de-donnees-de-sante-caractere-personnel)). Des habitudes notées pour soi sont probablement hors champ ; le mot « prévention » peut prêter à débat. À confirmer par le juriste ou l'ANS. Si l'HDS s'appliquait, Supabase ne conviendrait plus (aucune certification HDS trouvée, à vérifier).
  - **Déclaration à l'ANSSI** (loi pour la confiance dans l'économie numérique, art. 30 ; décret 2007-663 ; [démarche](https://demarche.numerique.gouv.fr/commencer/declaration-relative-a-un-moyen-de-cryptologie)) : fournir en France un moyen de cryptologie qui assure la confidentialité demande une déclaration préalable, un mois avant (probable ; portée exacte à vérifier avec le juriste). Elle était déjà due pour la cordée et SQLCipher, et rien n'est déposé.
  - **App Store Connect, conformité à l'export** ([Apple](https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption)) : le chiffrement du système seul (CryptoKit) ne demande aucun document. Un algorithme standard hors du système (libsodium de la cordée et de l'export ; SQLCipher selon sa source de cryptographie, à vérifier) demande de joindre la déclaration française. Fixer `ITSAppUsesNonExemptEncryption` en conséquence.
  - **Google Play** : aucun formulaire d'export ([Google](https://support.google.com/googleplay/android-developer/answer/113770)) ; la loi française vaut quand même. Data safety : adresse, identifiant et achats déclarés ; suppression du compte dans l'app et par une page web ([Google](https://support.google.com/googleplay/android-developer/answer/13327111)).
  - **Risque de refus par Apple, règle 5.1.1(v)** : « If your app doesn't include significant account-based features, let people use it without a login ». Le verrou et Stop marchent sans compte. Parade : notes de revue sur ce que le compte apporte, compte de revue ; repli « compte sans adresse » (à trancher). La suppression du compte dans l'app est exigée ([Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/)).
  - **Risque de refus par Apple, règle 5.1.1(ix)** : app aux données sensibles, publiée depuis le compte individuel du porteur (D-2, D-14). Probable, à vérifier.
  - **D-10** : le repli « la cordée sort plus tard » ne protège plus le lancement.
  - **Calendrier** : environ 2 à 3 semaines d'agent en plus, sur environ 5 (à vérifier). Faisable pour le Ramadan 2027 en version minimale (un seul téléphone actif, sans forfait « all » ni passkey), si les questions 1 à 12 sont tranchées avant le 18 décembre.
  - **Coût** : environ 35 à 45 USD par mois jusqu'à 10 000 utilisateurs (calcul ; `architecture.md`, section 13).
  - **Perte** : le coffre est perdu si la personne perd tout ; personne ne peut l'aider.
- **À trancher** (recommandation entre parenthèses). Les 29 questions sont dans `recherche/comptes-deen4parents.md`, section « À trancher par le porteur ». Avant le 18 décembre (questions 1 à 12 toutes tranchées le 14 décembre ; la question 4 découle de la question 1) :
  1. Un seul compte pour les deux apps, ou deux comptes séparés ? **Tranchée le 14 décembre : deux comptes séparés** (choix du décideur, comme recommandé, contre « un seul compte »). Chaque app a son compte, sa base et son organisation Supabase ; le forfait « all » passe en 2.0 par un bon signé, à usage unique, qui va de Deen4parents vers Deen4kids par le téléphone (`recherche/comptes-deen4parents.md`, « Deux comptes séparés »).
  2. Adresse e-mail et code, ou compte sans adresse créé en silence ? **Tranchée le 14 décembre : adresse e-mail et code à 6 chiffres** (choix du décideur, comme recommandé, contre « compte sans adresse »). Le compte sans adresse reste le repli si Apple refuse au titre de 5.1.1(v).
  3. Fournisseur de courriel ? **Tranchée le 14 décembre : Scaleway Transactional Email** (choix du décideur, comme recommandé, contre Resend, le service de Deen4kids), sous réserve de vérifier par écrit le lieu des données avant de signer. Resend garde métadonnées et journaux aux États-Unis ([Resend](https://resend.com/docs/dashboard/domains/regions)).
  4. Organisation Supabase propre à Deen4parents ? (oui, avec la cordée dedans) **Découle de la question 1** (deux comptes séparés, 14 décembre) ; noté par l'agent, sauf avis contraire du décideur.
  5. Liste de ce qui reste sur le téléphone ? **Tranchée le 14 décembre : la liste ci-dessus** (« Restent sur le téléphone »), choix du décideur, comme recommandé, contre « tout dans le coffre ».
  6. Nom de la ville dans le coffre chiffré ? **Tranchée le 14 décembre : oui**, le nom de la ville part dans le coffre chiffré ; les coordonnées jamais (choix du décideur, comme recommandé, contre « rien sur le lieu »).
  7. Clé de secours obligatoire ? **Tranchée le 14 décembre : selon le cas.** Obligatoire si aucune copie chiffrée du système (trousseau iCloud, Block Store) n'est active ; sinon « Plus tard », avec un rappel (choix du décideur, comme recommandé, contre « toujours obligatoire » et « toujours facultative »).
  8. CryptoKit seul sur iOS, ou libsodium aussi ? **Tranchée le 14 décembre : CryptoKit seul sur iOS** pour le coffre et le transfert (choix du décideur, comme recommandé, contre « ajouter libsodium »). Reste à vérifier : si la cordée et l'export peuvent passer au système, et ce que SQLCipher demande pour la conformité à l'export.
  9. Qui dépose la déclaration ANSSI, et quand ? **Tranchée le 14 décembre : le porteur la dépose lui-même, d'ici le 16 décembre**, en ligne, avec une demande d'attestation anticipée (choix du décideur, comme recommandé, contre « la SARL, plus tard »). Elle couvre la cordée, SQLCipher et le coffre. À refaire au nom de la SARL après le transfert (D-4, ajustement 10).
  10. Place du compte dans l'ordre de coupe R7, et repli s'il n'est pas prêt à P4 ? **Tranchée le 14 décembre : compte minimal dans le socle, jamais coupé ; repli accepté par le porteur.** Si le compte, l'AIPD ou l'avis du juriste n'est pas prêt le 8 janvier (P4), le socle part sans compte, et le compte arrive dans une mise à jour avant le 20 janvier (P5). Exception temporaire à D-20, acceptée d'avance par le décideur (choix du décideur, comme recommandé, contre « attendre le compte »).
  11. D-10 : AIPD de toute l'app avant P4 ? **Tranchée le 14 décembre : oui, AIPD de toute l'app avant P4**, avec le juriste et l'outil PIA de la CNIL, commencée cette semaine (choix du décideur, comme recommandé, contre « seulement la cordée »). Sans elle le 8 janvier : aucun compte réel, et le repli de la question 10 s'applique.
  12. D-12 : calculer des indicateurs à partir des comptes ? **Tranchée le 14 décembre : non.** Seulement des totaux techniques, sans personne derrière (nombre de comptes, de Pass, erreurs du serveur) ; aucun suivi de qui revient ni quand (choix du décideur, comme recommandé, contre « des indicateurs d'usage »).

  Puis, parmi les autres : noms « Mon cap » et « Mon choix », et EX-HAB-04 réécrite (oui, avant les captures de P4) ; phrase neutre en fin de fiche et mots-clés sans terme sensible (oui, P3) ; mentions génériques de classification (oui, P3) ; App Privacy pour le coffre (demander à Apple ; sans réponse avant P4, ne pas déclarer le coffre, avec l'avis du juriste) ; un seul téléphone actif en V1 (oui). Et la lecture de la précision ci-dessus : les deux règles ensemble (à confirmer par le porteur).
- **Pas tranché, et pas pris ici : retirer les modules discrets de l'app.** Ce serait une décision produit. Recommandation : non ; le chiffrement et la discrétion suffisent. L'option ne redevient utile que si Apple refuse au titre de 5.1.1(ix) ou de la classification.
- **Fichiers.** Reporté le 14 décembre dans ce fichier (D-2, D-3, D-4, D-9, D-10, D-11, D-12, D-14, D-15, D-17, D-18, D-19) et dans `architecture.md` (sections 1, 2, 3, 4.1, 4.3, 6, 7, 9, 9.1, 10, 11 à 14, et nouvelle section 15). Reporté aussi le même jour (la décision telle quelle, le moyen en « proposé ») : `AGENTS.md` (sections 2, 3, 4.1, 4.2, 5), `cahier-des-charges.md` (dont les nouvelles sections 7.9 et 16.4, EX-DIS et EX-CPT), `registre-des-modeles.md` (entrées RM-CPT, RM-KS-06), `risques.md` (R2, R5, R7 à R9 revus ; R11 à R17 ajoutés), `lancement.md`, `charte.md`, `profil-du-projet.md` et `design/video/README.md`. Restent à faire, à part : une note D-20 en tête de `recherche/conformite-securite.md` et `recherche/flou-nudite.md` ; les textes des planches 06, 13 et 14 et leurs sources (`design/source/`), les nouveaux écrans du compte, le canevas ; `README.md` (liste des fichiers). Fait le 14 décembre : la phrase « Nothing leaves your phone » retirée de la vidéo anglaise (sans nouvelle prise de voix), et le renommage en « Deen4parents » (documents, planches, canevas ; le fichier d'étude s'appelle maintenant `recherche/comptes-deen4parents.md`).

### D-21. Œuvre commune de l'Aïd : un cadre à imprimer

- **Question du porteur, le 14 décembre 2026, mot pour mot.** « Mais est-ce qu'à la fin du mois ils peuvent imprimer une œuvre commune ? »
- **Contexte.** Deen4parents fait une carte de l'Aïd pour la personne (cahier, section 11 ; écran 10). Deen4kids fait une carte de l'Aïd par enfant (« a grandi en patience »), que le parent montre à l'écran ou imprime (canevas de Deen4kids, écran M5). Les deux apps ont deux comptes séparés et aucun lien technique (D-20, question 1 ; `AGENTS.md` 4.2). Aucun document ne décrivait d'impression.
- **Question posée au porteur.** « Œuvre commune parent et enfants à la fin du Ramadan : que fait-on ? »
- **Options.**
  - « Cadre 2027, puis intégré » : la recommandation de l'agent.
  - « Cadre à imprimer seulement ».
  - « Pas d'œuvre commune ».
- **Décision du 14 décembre 2026 : « Cadre à imprimer seulement ».** Une page à imprimer, où l'on assemble à la main la carte de l'Aïd de l'adulte et celles des enfants. « Cadre 2027, puis intégré » et « Pas d'œuvre commune » sont écartées.
- **Ce qui est tranché.**
  - Aucune version intégrée : ni pour l'Aïd 2027, ni prévue ensuite.
  - Aucun échange de données entre Deen4parents et Deen4kids.
  - Rien ne change dans Deen4kids.
  - Les cartes s'assemblent à la main, sur papier.
- **Lecture retenue par l'agent principal** (le porteur peut la corriger). « Seulement » veut dire : un fichier fixe, sans code d'impression ni de PDF dans l'app. Un jury a comparé deux propositions : une feuille fabriquée par l'app (59 sur 80) et un cadre fixe, sans code (60 sur 80). Le cadre fixe sert de base : il suit la décision à la lettre, coûte 0,5 jour dans l'app Deen4parents, sur iOS et Android, et ne dépend pas de l'ordre de coupe. Il reprend de l'autre proposition les textes neutres de l'app, la règle de discrétion et les tests.
- **Le moyen proposé, à trancher** (détail : cahier, section 11.1 ; `charte.md`, section 9.1 ; planche 19).
  - Un PDF fixe de trois pages, le même pour tout le monde, en paysage, en A4 et en Lettre US, en français et en anglais. Page 1 : le titre et deux places. Page 2 : deux places de plus. Page 3 : « Comment faire ».
  - Une place mesure 110 × 160 mm. Elle reçoit un tirage photo 10 × 15 cm de n'importe quelle carte, image entière. Une carte A6 y tient aussi.
  - Plus de deux cartes : une page 2 par paire. Les pages se coupent aux repères et forment une frise.
  - Le fichier est sur `deen4parents.app/cadre` (`/frame` en anglais). Dans l'app, un bouton texte de l'écran 10, « Cadre de l'Aïd à imprimer », ouvre cette adresse dans le navigateur.
  - Aucune place ne dit « parent » ni « enfant ». Aucun prénom n'entre dans l'app : on l'écrit à la main sous la carte.
- **Ce qui ne change pas.**
  - La carte de l'Aïd et ses règles (EX-PAR-01 à 03, EX-FEN-08, EX-MOT-03).
  - L'inventaire des données (cahier, section 16.2) : le cadre n'ajoute aucune donnée.
  - L'ordre de coupe : le cadre n'a pas de rang ; le bouton suit la carte (rang 8).
  - Deen4kids : son code, ses écrans, ses textes et ses données.
- **Ce que la décision coûte.**
  - Environ 4 jours d'agent, dont 0,5 dans l'app Deen4parents, sur iOS et Android. Rien dans Deen4kids.
  - Pour la famille, chaque carte passe par un tirage photo 10 × 15 cm. Sans code, l'app ne règle pas la taille d'impression : une carte imprimée en pleine page n'entre dans aucune place.
  - La carte de l'adulte montre ses fenêtres non tenues en contour, sous les yeux des enfants. Elle est faite pour être partagée (EX-PAR-01), et c'est la personne qui choisit de l'imprimer.
- **À trancher** (recommandation entre parenthèses). Avant le 15 janvier. **Tous tranchés le 14 décembre** : la frise et la planche 19 par deux réponses du décideur (points 2 et 10), et tous les autres points par une réponse unique, « Oui, toutes » : le décideur suit chaque recommandation entre parenthèses. Le point 13 se fait par un message préparé par l'agent (`messages/questions-deen4kids-cadre.md`), que le décideur envoie lui-même.
  1. Le nom pour l'utilisateur : « Cadre de l'Aïd », EN « Eid frame » (oui ; le « réseau de cadres » du motif reste un mot de la charte, absent de l'interface).
  2. La forme : une frise de feuilles à deux places de 110 × 160 mm, ou une feuille unique à six petites places ? **Tranchée le 14 décembre : la frise** (choix du décideur, comme recommandé, contre « une feuille, six places »).
  3. La consigne principale : un tirage photo 10 × 15 cm, image entière (oui ; repli « Échelle » sur ordinateur, ou capture d'écran).
  4. Le titre imprimé : « Notre Ramadan · 1448 · Aïd al-Fitr » (oui). « Aïd moubarak » seulement après avis du référent religieux et entrée au corpus (`AGENTS.md` 4.3 ; cahier, section 14).
  5. Nommer Deen4kids sur la page et à la page 3 du PDF, par son nom seul, sans lien (oui).
  6. Les adresses `deen4parents.app/cadre` et `/frame` (oui).
  7. La mention sur les prénoms : « Garde-le à la maison, hors des réseaux sociaux. Pour les cartes des enfants, évite les services de tirage en ligne. » (la garder).
  8. L'année imprimée, 1448 (oui ; un fichier par an, refait depuis la source).
  9. Les couleurs du dessin : Encre, Encre douce et Trait (oui ; pas d'Or, réservé au filet de reprise).
  10. La planche 19, avec les libellés « Carte de l'Aïd » et « Partager ma carte » ? **Tranchée le 14 décembre : validée** par le décideur ; ajoutée aux deux canevas.
  11. La place du bouton si la carte s'ouvre ailleurs que sur l'écran 10 (le bouton suit la carte ; question ouverte de D-19).
  12. La page reste en ligne si le rang 8 est coupé (oui, sans la mention de Deen4parents dans le chapeau).
  13. Les six questions à l'équipe de Deen4kids (cahier, section 11.1), des informations seulement (les envoyer cette semaine ; réponse avant le 15 janvier).
  14. La mise en ligne de la page et des PDF (au plus tard le 27 février, J20 ; aucune mise en avant avant la vague des cartes, S14).
- **Fichiers.** Reporté le 14 décembre : `cahier-des-charges.md` (sections 7.9, 11.1, 12.1 et 19) ; `charte.md` (sections 8 et 9) ; `architecture.md` (`site/`, CI, tableau des flux, section 15.10) ; `risques.md` (R7, R17) ; `lancement.md` (S10, S12, S14, section 6) ; `AGENTS.md` 4.2 ; `README.md`. Fait aussi le 14 décembre, à valider : la planche 19 (`design/source/screens5.js`, `package.json`, `README.md`), construite en français et en anglais ; le PNG français est dans `design/`, hors du tableau des planches validées (`charte.md`, section 9). Restent à faire : `design/source/cadre.js` (les 4 PDF), les pages `cadre` et `frame` du site, et la planche 19 au canevas, en français et en anglais, après validation.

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
| 2026-12-14 | D-20 | Comptes obligatoires pour tous ; les données de l'app vont sur le serveur (« Tout, compte obligatoire »), au lieu de « Le forfait seulement » recommandé par l'agent ; « Forfait + sauvegarde chiffrée » écarté. Raison : le forfait « all » de Deen4parents et Deen4kids ne se reconnaît d'une app à l'autre que par un compte. Fin de la promesse « rien ne quitte le téléphone » et de l'étiquette « Données non collectées ». | décideur | D-20 ; D-2, D-3, D-9, D-10, D-12, D-14, D-15, D-17, D-18, D-19 ; `architecture.md` 1, 2, 3, 4.1, 4.3, 6, 7, 9, 9.1, 10, 11 à 14 et 15 ; `AGENTS.md`, cahier, registre, `risques.md`, `lancement.md`, `charte.md`, `profil-du-projet.md`, `design/video/README.md` ; reste la liste « Fichiers » de D-20 |
| 2026-12-14 | D-20 | Précision : « On n'est pas obligé de parler de porno ou d'alcool » ; « Ou alors c'est chiffré trouve le bon moyen ». Lecture retenue, à confirmer : chiffrement de bout en bout de toutes les données de la personne, et rien de visible sur ces deux sujets, ensemble. Le moyen (clé, coffre, noms neutres) reste à trancher. | décideur ; lecture de l'agent principal | D-20 ; D-4, D-11 ; `architecture.md` 15 ; cahier 7.9 et 16.4 ; `lancement.md` |
| 2026-12-14 | D-20 | Question 1 : deux comptes séparés, un pour Deen4parents et un pour Deen4kids, au lieu d'un seul compte commun. Le forfait « all » passe en 2.0 par un bon signé à sens unique. | décideur | D-20, question 1 ; `recherche/comptes-deen4parents.md` ; `recherche/forfaits-parents-enfants-all.md` |
| 2026-12-14 | D-20 | Question 2 : compte par adresse e-mail et code à 6 chiffres, au lieu d'un compte sans adresse créé en silence ; ce dernier reste le repli si Apple refuse (5.1.1(v)). | décideur | D-20, question 2 ; `recherche/comptes-deen4parents.md` |
| 2026-12-14 | D-20 | Question 3 : Scaleway Transactional Email pour les courriels du compte, au lieu de Resend (service de Deen4kids, données d'envoi en partie aux États-Unis) ; lieu des données à vérifier par écrit avant de signer. | décideur | D-20, question 3 ; `recherche/comptes-deen4parents.md` |
| 2026-12-14 | D-20 | Question 4 : organisation Supabase propre à Deen4parents, notée par l'agent comme conséquence de la question 1. Question 5 : la liste « Restent sur le téléphone » (Temps d'écran, jetons d'apps, verrou du jour, coordonnées, minutes Android, signal du flou, « Orienter vite », repérage alcool, notes vocales) ne part jamais, même chiffrée. | décideur (5) ; agent (4, conséquence) | D-20, questions 4 et 5 |
| 2026-12-14 | D-20 | Question 6 : le nom de la ville part dans le coffre chiffré, pour retrouver les horaires sur un nouveau téléphone ; les coordonnées restent sur le téléphone. | décideur | D-20, question 6 ; `recherche/comptes-deen4parents.md` |
| 2026-12-14 | D-20 | Question 7 : clé de secours obligatoire seulement sans copie chiffrée du système active ; sinon « Plus tard » avec un rappel. | décideur | D-20, question 7 ; `recherche/comptes-deen4parents.md` |
| 2026-12-14 | D-20 | Question 8 : CryptoKit seul sur iOS pour le coffre et le transfert, sans libsodium ; cordée, export et SQLCipher à vérifier. | décideur | D-20, question 8 ; `recherche/comptes-deen4parents.md` |
| 2026-12-14 | D-20 | Question 9 : le porteur dépose la déclaration de chiffrement à l'ANSSI d'ici le 16 décembre, avec une demande d'attestation anticipée. | décideur | D-20, question 9 ; `recherche/comptes-deen4parents.md` |
| 2026-12-14 | D-20 | Question 10 : compte minimal dans le socle ; s'il n'est pas prêt le 8 janvier, le socle part sans compte et le compte suit avant le 20 janvier (exception temporaire à D-20, acceptée d'avance). | décideur | D-20, question 10 ; `recherche/comptes-deen4parents.md` |
| 2026-12-14 | D-20 | Question 11 : AIPD de toute l'app avant P4 (8 janvier), et plus seulement de la cordée ; sans elle, repli de la question 10. | décideur | D-20, question 11 ; `recherche/comptes-deen4parents.md` |
| 2026-12-14 | D-20 | Question 12 : aucun indicateur d'usage calculé à partir des comptes ; seulement des totaux techniques. | décideur | D-20, question 12 ; `recherche/comptes-deen4parents.md` |
| 2026-12-14 | D-21 | Œuvre commune de l'Aïd : « Cadre à imprimer seulement ». Une page à imprimer où l'on assemble à la main la carte de l'Aïd de l'adulte et celles des enfants ; aucune version intégrée, aucun échange de données avec Deen4kids, rien de changé dans Deen4kids ; au lieu de « Cadre 2027, puis intégré » recommandé par l'agent ; « Pas d'œuvre commune » écarté. | décideur | D-21 ; cahier 7.9, 11.1, 12.1 et 19 ; `charte.md` 8 et 9 ; architecture (site, CI, flux, 15.10) ; risques R7 et R17 ; `lancement.md` S10, S12, S14 et section 6 ; `AGENTS.md` 4.2 ; planche 19, proposée (`design/source/screens5.js`) |
| 2026-12-14 | D-21 | Questions 2 et 10 : forme en frise (deux places de 110 × 160 mm par feuille, tirages photo 10 × 15) ; planche 19 validée, avec les libellés « Carte de l'Aïd » et « Partager ma carte ». | décideur | D-21 ; `charte.md` 9 ; canevas FR et EN |
| 2026-12-14 | D-21 | Points 1, 3 à 9 et 11 à 14 : toutes les recommandations suivies (nom « Cadre de l'Aïd », tirage 10 × 15 image entière, titre « Notre Ramadan · 1448 · Aïd al-Fitr », Deen4kids nommé sans lien, adresses `/cadre` et `/frame`, mention sur les prénoms, 1448, couleurs sans Or, bouton qui suit la carte, page gardée si le rang 8 est coupé, six questions à Deen4kids cette semaine, mise en ligne au plus tard le 27 février). | décideur | D-21 ; cahier 11.1 ; `messages/questions-deen4kids-cadre.md` |
| 2026-12-04 | D-16 | Motif par défaut : Grenade, puis Grenade seul, sans choix pour l'utilisateur ; icône et logo en Grenade ; Fès, Séville et Bursa en réserve. | décideur | cahier 4.10, 12 et 16.2, `charte.md` 2, 2.1, 7 et 9, risques R7, `AGENTS.md` 4.5, `design/` (planches redessinées, 17 et 18 retirées, `motifs.json`) |
| 2026-12-04 | D-17 | Budget suggéré à − 20 % ; journée de Maghrib à Maghrib, repli à minuit si le prototype échoue ; rangs 11 et 12 de l'ordre de coupe. | décideur | cahier 7.8, registre (RM-BUD-02, RM-BUD-08), architecture 4.2, risques section 4, note de statut de `recherche/temps-ecran-objectifs.md` |
