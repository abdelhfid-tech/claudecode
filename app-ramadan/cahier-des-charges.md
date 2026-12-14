# Cahier des charges

Étape 1 du framework « De l'idée à la production » (v1.1). Ce fichier est la **source de vérité** du produit. L'agent codeur ne doit rien avoir à inventer : si une question n'a pas de réponse ici, il s'arrête et la pose.

- **Version** : 0.1, 4 décembre 2026. Brouillon à relire par le décideur.
- **Nom** : « Deen4parents », en français comme en anglais, l'app des parents et des adultes, en complément de Deen4kids, l'app des enfants du même porteur. Tranché le 14 décembre 2026 ; les noms de travail « Junna » et « Mahla » sont abandonnés. Voir `decisions.md`, D-4.
- **Ordre de priorité entre les fichiers** : ce cahier des charges, puis `registre-des-modeles.md` pour les seuils, puis les planches de `design/`, puis `charte.md`. Si une planche contredit ce fichier, ce fichier gagne et la planche est corrigée.
- **Mise à jour du 14 décembre 2026 : comptes obligatoires [D-20].** Le porteur a décidé que tout le monde crée un compte et que les données de l'app vont sur un serveur. Le même jour, il a précisé : « On n'est pas obligé de parler de porno ou d'alcool » ; « Ou alors c'est chiffré trouve le bon moyen ». Ce cahier en tire deux règles, appliquées ensemble : ce que la personne note est chiffré sur son téléphone avant de partir (section 16.4), et rien de visible hors de l'espace discret ne parle de porno ni d'alcool (section 7.9). Quand une promesse tombe, le texte dit ce qui la remplace, et depuis quand. Le moyen retenu est une proposition : ce qui n'est pas tranché par le porteur est marqué « proposé, à trancher », avec le numéro de la question (« Q1 » renvoie à la question 1 de `recherche/comptes-deen4parents.md`). Les passages ajoutés ce jour-là écrivent déjà « Deen4parents », le nom unique choisi le même jour (D-4) ; le reste du fichier sera renommé à part.

## 0. Comment lire ce document

- **Doit** signale une exigence. Chaque exigence porte un identifiant (`EX-VER-03`) et un test. Si l'on ne sait pas écrire le test, l'exigence n'est pas claire.
- **Peut** signale une option laissée au choix de l'utilisateur, pas au choix du développeur.
- **[Relecture : addictologue]**, **[Relecture : référent religieux]** et **[Relecture : juriste]** marquent les textes qu'un validateur humain doit approuver avant la publication (voir `profil-du-projet.md`, rôles).
- **[D-n]** renvoie à une décision de `decisions.md`, ouverte ou tranchée.
- Les niveaux de preuve renvoient à `fondements-scientifiques.md`.

## 1. Le produit en une page

**Le problème.** Pendant le Ramadan, beaucoup de musulmans veulent reprendre la main sur une habitude : le téléphone et les vidéos courtes, la cigarette ou la chicha, l'alcool, la pornographie, les paris. Ils ont la motivation, un repère collectif et cinq rendez-vous quotidiens. Les outils existants leur offrent soit un compteur de jours qui s'effondre au premier écart, soit un blocage rigide qu'ils finissent par désactiver.

**La promesse.** « Cinq départs par jour. » La journée est découpée en cinq fenêtres entre deux prières. Chaque fenêtre tenue colore sa part du carreau du jour ; trente carreaux forment le mois. Une fenêtre manquée ne casse rien : la suivante est un nouveau départ, et si on la tient, la fenêtre manquée reçoit un filet d'or.

**Les trois gestes du produit.**

1. **Le verrou des prières** : à l'heure de la prière, les apps choisies se mettent en pause jusqu'à ce que l'utilisateur ait prié. C'est un engagement qu'il prend envers lui-même, réglable, et qui ne dépasse jamais la fin du temps de la prière.
2. **Le bouton Stop** : quand on se sent glisser, un geste depuis n'importe où met les apps à risque en pause et lance un protocole de quelques minutes pour traverser l'envie.
3. **Le parcours de 90 jours** : le Ramadan amorce le changement, les deux mois suivants l'installent. Une leçon de deux minutes par jour, des plans écrits à froid, une cordée de proches qui tient un engagement commun.

**Ce que le produit n'est pas.** Ni un traitement, ni un dispositif de soin, ni un outil de surveillance d'autrui, ni une application qui vérifie la prière. Il ne promet ni guérison ni « 30 jours pour changer de vie ».

## 2. Pour qui, et pour qui pas

| Public | Traitement |
|---|---|
| Adultes musulmans francophones qui jeûnent ou veulent jeûner, en France, Belgique, Suisse, et dans la diaspora | Public principal. |
| Personnes qui ne font pas encore les cinq prières | Bienvenues. Les heures de prière servent de repères horaires. Le verrou est facultatif. Aucun message ne suppose une pratique. |
| Femmes en période de menstrues ou de lochies, voyageurs, malades | Mode **Pause** neutre, sans motif demandé (section 4.8). |
| Chiites (ja'farites) | Option ja'farite : trois moments de verrou et Maghrib plus tardif (section 5.8). |
| Mineurs | L'app est **réservée aux 16 ans et plus**, avec une porte d'âge déclarative à l'accueil et une classification 16+ sur l'App Store. Sur Google Play, la classification vient du questionnaire IARC et ne se choisit pas : le public cible est réglé sur 16 ans et plus. En France, le consentement d'un mineur de moins de 15 ans exige celui d'un parent (art. 45 de la loi Informatique et Libertés). Le seuil de 16 ans évite ce cas sans exclure les lycéens. Les modules Alcool et Regard sont réservés aux 18 ans et plus. **Aucun mode parental** ne permet d'imposer le verrou à un enfant. Le compte (section 16.4) est personnel : il ne donne à personne d'autre, parent ou foyer Deen4kids, l'accès aux données de la personne. **[D-3]** |
| Personnes dépendantes à l'alcool | Orientées vers un médecin **avant** tout arrêt (section 7.4). L'app ne les accompagne pas seule dans un sevrage. |
| Personnes en crise suicidaire | Écran d'aide immédiate (section 17). L'app ne prend pas en charge la crise. |

## 3. Vocabulaire

Ces mots sont les seuls autorisés dans l'interface pour ces notions. Le nom de code est celui que l'agent codeur utilise dans le code.

| Mot dans l'interface | Nom de code | Définition |
|---|---|---|
| fenêtre | `Window` | Intervalle entre deux prières consécutives. Cinq par jour. |
| tenue | `WindowState.held` | Fenêtre achevée sans écart déclaré sur les habitudes qui comptent dans le mois. |
| en terre | `WindowState.missed` | Fenêtre où un écart a été déclaré. Jamais « échec », jamais en rouge. |
| reprise | `WindowState.regained` | Fenêtre en terre suivie d'une fenêtre tenue. Elle reçoit un filet d'or. |
| en cours | `WindowState.current` | La fenêtre qui court maintenant. |
| à venir | `WindowState.upcoming` | Fenêtre future du jour. |
| dispense | `WindowState.exempt` | Fenêtre couverte par une Pause de la journée. |
| carreau | `DayTile` | Les cinq fenêtres d'un jour, dessinées en carreau de faïence, motif Grenade. |
| Mon mois, Ton mois | `Mosaic` | Les carreaux du mois hégirien en cours, côte à côte (section 4.11). « Mon mois » nomme l'onglet, « Ton mois » le titre de l'écran. |
| mois clos | `ClosedMonth` | Un mois hégirien achevé, dont les carreaux se sont emboîtés. « Ton mois est complet » annonce sa fermeture. |
| Mes mois | `MonthArchive` | Les mois clos, rangés sur l'appareil, avec une copie chiffrée dans le compte (section 16.4). En anglais : « My months ». |
| motif | `TileMotif` | Le dessin du carreau : Grenade, seul motif de l'app (section 4.10). |
| écart | `Lapse` | Ce que l'utilisateur déclare quand il n'a pas tenu. Jamais « rechute », « craquage » ni « série brisée ». |
| habitude | `Habit` | Ce que l'utilisateur veut changer. Jamais « addiction », « accro » ni « vice ». |
| apps à risque | `TunnelSelection` | Les apps et sites que l'utilisateur a choisis pour la pause du Stop et la friction. |
| verrou | `PrayerLock` | La pause des apps à l'heure de la prière. |
| bouclier | `Shield` | L'écran système qui s'affiche à la place d'une app en pause. |
| Stop | `Stop` | Le bouton et le protocole. |
| tunnel | `Tunnel` | L'état où l'on continue sans l'avoir décidé. |
| cordée | `Circle` | Groupe de 5 à 12 proches qui tiennent un engagement commun. |
| binôme | `Buddy` | Une personne de confiance choisie par l'utilisateur, hors de l'app. |
| proche de confiance | `Guardian` | Proche à qui l'on confie le code Temps d'écran. |
| espace discret | `PrivateSpace` | Partie de l'app verrouillée par Face ID, pour l'alcool et le regard. |
| Pause | `DayPause` | Suspension du verrou et du compte pour une journée, sans motif. |
| Mon compte | `Account` | Le compte de l'utilisateur, obligatoire depuis le 14 décembre 2026 **[D-20]** : une adresse e-mail et un code reçu par courriel (section 16.4). Proposé. |
| code de connexion | `SignInCode` | Les 6 chiffres reçus par courriel pour se connecter. Il ouvre le compte, jamais les données chiffrées. Proposé. |
| clé de secours | `RecoveryKey` | La clé que l'utilisateur garde seul, pour rouvrir ses données chiffrées sur un nouveau téléphone (section 16.4). Proposé. |

**Mots du compte, proposés, à trancher (Q26) [D-20].** Les trois dernières lignes ci-dessus. On évite « authentification », « token », « OTP », « magic link ». Le mot « compte » nomme désormais le compte de l'utilisateur. Pour compter, on propose « décompte » (Stop, téléphone posé) et « compteur » (un module). Les passages qui disent encore « compte » dans ce sens (Pause ci-dessus, sections 5.5, 7.5, 12 et 17) gardent leur texte jusqu'à la décision.

## 4. Les fenêtres : la mécanique centrale

### 4.1 Bornes

Les cinq fenêtres d'un jour :

| Fenêtre | Début | Fin | Part du carreau | Couleur |
|---|---|---|---|---|
| w1 | Fajr | Dhuhr | haut gauche | turquoise |
| w2 | Dhuhr | Asr | haut droit | miel |
| w3 | Asr | Maghrib | bas droit | émeraude |
| w4 | Maghrib | Isha | bas gauche | aubergine |
| w5 | Isha | Fajr du lendemain | centre | cobalt |

Les heures sont celles que calcule l'app selon la méthode de l'utilisateur (section 5.8). Une fenêtre appartient au jour où elle commence ; le jour va de Maghrib à Maghrib (section 4.11). Dans le motif Grenade (section 4.10), le centre est une étoile à huit pointes et les coins sont des équerres.

### 4.2 Transitions d'état

| De | Vers | Quand |
|---|---|---|
| à venir | en cours | L'heure de début est atteinte. |
| en cours | en terre | L'utilisateur déclare un écart pendant la fenêtre. |
| en cours | tenue | La fenêtre se termine sans écart déclaré. |
| tenue | en terre | L'utilisateur déclare après coup un écart dans cette fenêtre. Possible pour les deux dernières fenêtres achevées seulement. |
| en terre | reprise | La fenêtre suivante devient tenue. |
| toute fenêtre | dispense | L'utilisateur met la journée en Pause. Réversible le jour même. |

### 4.3 Comment une fenêtre est tenue

Le pointage est **automatique par défaut** : une fenêtre sans écart déclaré est tenue. L'utilisateur n'a rien à faire cinq fois par jour. Il déclare seulement ses écarts, en deux gestes.

Aucun signal technique ne peut marquer un écart à la place de l'utilisateur. Le seuil d'usage d'iOS, par exemple, se déclenche parfois sans usage réel (voir `architecture.md`).

### 4.4 Objectif du jour

L'objectif quotidien est de **5 fenêtres sur 5, avec une fenêtre de réserve** pour les urgences : si elle sert, l'objectif reste atteint. La réserve se présente comme une exception, pas comme un droit. Pendant la semaine de l'Aïd (du jour de l'Aïd confirmé par l'utilisateur à six jours après), la réserve passe à deux fenêtres. Le bilan hebdomadaire compte les jours où l'objectif est atteint. Aucune série de jours n'est affichée nulle part.

### 4.5 Compteur cumulatif et remise à zéro asymétrique

- Le compteur « fenêtres tenues » **ne descend jamais**. Il se lit sur l'accueil (écran 01), l'écran « Ton mois » (09), « Mes mois » et la carte de l'Aïd (10).
- Chaque mois hégirien a son compteur (section 4.11). À la fin du mois, il reste avec le mois clos, dans « Mes mois » ; le mois suivant ouvre le sien. Le passage au mois suivant n'efface rien.
- Après un écart, la fenêtre suivante repart de zéro : c'est un nouveau départ.
- Après une fenêtre tenue, rien n'est remis à zéro : l'acquis reste.
- Pendant une fenêtre en cours, aucun compte à rebours vers la prochaine fenêtre n'est affiché à la suite d'un écart déclaré. Ce choix évite le « je reprendrai à la prochaine prière ». L'écran 04 indique l'heure de début de la nouvelle fenêtre, pas le temps restant.

### 4.6 La nuit

La fenêtre Isha → Fajr est la plus longue et la plus fragile. Elle reste une seule fenêtre, la part centrale du carreau, mais elle porte trois rendez-vous internes, réglables :

- **après tarawih** : par défaut Isha plus 75 minutes ;
- **coucher** : heure choisie par l'utilisateur ;
- **suhoor** : Fajr moins 45 minutes, pendant le Ramadan seulement.

Ces rendez-vous servent aux engagements de la cordée, aux notifications et aux propositions de Stop. Ils ne créent pas de fenêtres supplémentaires.

### 4.7 Ce qui compte dans le mois

- **Le mois** est le mois hégirien en cours, de 29 ou 30 jours : sa grille, sa fin et le mois de 29 jours sont décrits à la section 4.11.
- Les **habitudes visibles** (défilement, tabac, paris) comptent dans le mois.
- Les **habitudes discrètes** (alcool, regard) ont leur propre compte cumulatif dans l'espace discret. Elles ne comptent dans le mois que si l'utilisateur l'active (désactivé par défaut).
- **Les trente carreaux ne disent jamais si l'utilisateur a prié.** Ils montrent seulement les fenêtres tenues sur ses habitudes.
- Si aucune habitude visible n'est active et que l'option ci-dessus est désactivée, l'accueil montre la fenêtre en cours sans parts colorées et propose d'ajouter une habitude.

### 4.8 Pause

- La Pause s'active depuis l'accueil ou les réglages, en un geste, **sans motif demandé**. Elle vaut pour la journée en cours, de Fajr à Fajr.
- Une journée en Pause suspend le verrou des prières et passe les fenêtres en « dispense ».
- La Pause ne casse rien : elle n'entre ni dans le compteur, ni dans l'objectif du jour, ni dans le bilan, et elle est neutralisée sur toute image partagée.
- **Option** : pendant une Pause, l'utilisateur peut garder ses habitudes en cours. Les cinq moments restent alors des repères horaires, le Stop et la friction restent actifs, et les fenêtres se colorent normalement. Le texte d'aide l'explique en termes neutres.
- Le décompte des jours de jeûne à rattraper est une option de la Pause, désactivée par défaut, stockée sur l'appareil. Jusqu'au 14 décembre 2026, il n'en sortait pas. Depuis D-20, s'il est actif, une copie part dans le coffre du compte, chiffrée sur le téléphone : l'éditeur ne peut pas la lire (section 16.4 ; proposé, à trancher, Q5).

### 4.9 Exigences

| ID | Exigence | Test |
|---|---|---|
| EX-FEN-01 | Les bornes des fenêtres suivent les heures calculées par la méthode choisie. | Paris, méthode 12°, 19/02/2027 : w3 va de 15 h 48 à 18 h 17. |
| EX-FEN-02 | Une fenêtre sans écart déclaré devient tenue à sa fin, sans action de l'utilisateur. | Simuler une fenêtre sans interaction : état final « tenue ». |
| EX-FEN-03 | Le compteur cumulatif ne décroît jamais, même après un écart déclaré après coup. | Après 10 fenêtres tenues, déclarer un écart sur la dernière : le compteur affiche 9. Le cas est prévu car l'écart rétroactif retire une fenêtre qui n'aurait pas dû compter. Ensuite, aucune action ne le fait baisser. Voir aussi EX-FEN-04. |
| EX-FEN-04 | Un écart rétroactif n'est possible que sur les deux dernières fenêtres achevées. | L'option n'apparaît pas pour la troisième fenêtre en arrière. |
| EX-FEN-05 | Une fenêtre en terre suivie d'une fenêtre tenue passe en reprise. | Séquence en terre, tenue : la première fenêtre porte le filet d'or. |
| EX-FEN-06 | Aucune série de jours n'est affichée ni calculée pour l'interface. | Recherche dans les chaînes de l'interface : aucune occurrence de « série », « streak » ou « jours d'affilée ». |
| EX-FEN-07 | Les habitudes discrètes ne comptent pas dans le mois par défaut. | Activer seulement l'alcool, déclarer un écart : les trente carreaux ne changent pas. |
| EX-FEN-08 | Une journée en Pause n'apparaît sur aucune image partagée. | Carte de l'Aïd générée avec un jour en Pause : les fenêtres de ce jour sont identiques à des fenêtres non tenues. |
| EX-FEN-09 | La Pause ne demande aucun motif. | Parcours d'activation : aucun champ ni choix de motif. |
| EX-FEN-10 | Chaque mois a son compteur de fenêtres tenues ; à la fin du mois, ce compteur reste avec le mois clos. | Clore un mois de 43 fenêtres tenues : « Mes mois » affiche 43 pour ce mois ; l'accueil compte les fenêtres du nouveau mois. |

### 4.10 Le motif du carreau

Le carreau a un seul dessin, le motif **Grenade** : une étoile à huit pointes au centre, d'après les mosaïques nasrides de l'Alhambra, et quatre coins en équerre (`charte.md`, section 2.1). Le décideur l'a choisi le 4 décembre 2026, sans choix laissé à l'utilisateur (`decisions.md`, D-16).

- Le même dessin sert au carreau du jour, à l'écran « Ton mois », à « Mes mois », au widget, au bouclier, à la carte de l'Aïd, à l'icône et au logo. L'icône neutre et le bouton Stop restent un octogone.
- La géométrie vient de `design/motifs.json`. Elle n'est ni modifiée ni remplacée sans la vérification de la géométrie et l'accord du décideur. Trois autres motifs vérifiés (Fès, Séville, Bursa) restent en réserve dans `design/source/motifs/reserve/`, hors de l'app.

| ID | Exigence | Test |
|---|---|---|
| EX-MOT-02 | Les six états se distinguent sans la couleur (EX-ACC-02) et chaque part reste visible à 24 points. | Capture en niveaux de gris des six états, capture du widget à 24 points. |
| EX-MOT-03 | La carte de l'Aïd utilise le motif Grenade et respecte EX-PAR-01. | Générer la carte pour un mois avec écarts, reprises et dispenses : deux apparences de fenêtre seulement. |
| EX-MOT-06 | Les parts reproduisent `design/motifs.json` : cinq parts qui pavent le carreau sans trou ni recouvrement. | Test unitaire : somme des aires égale à 1 à 0,5 % près, aucun point hors du carré. |

EX-MOT-01, EX-MOT-04 et EX-MOT-05 portaient sur le choix du motif ; elles sont supprimées avec lui.

### 4.11 Le mois : la grille, sa fin, le mois de 29 jours

Décision du 14 décembre 2026 : « Ce n'est pas juste le Ramadan, c'est chaque mois lunaire. » Les carreaux suivent chaque mois hégirien et s'emboîtent à la fin de chaque mois **[D-19]**. Rendu : `charte.md`, section 2.2. Stockage : `architecture.md`, section 9.1.

**Le mois de l'app.**
- C'est le mois hégirien en cours. Le Ramadan est l'un de ces mois. Il garde sa carte de l'Aïd (section 11) et son parcours : leçons et phases restent indexées sur le jour n du Ramadan de l'utilisateur (sections 5.9 et 9).
- Le jour, donc le carreau, va de Maghrib à Maghrib, comme le jour du calendrier hégirien et la journée du budget (section 7.8). Choix du décideur, le 14 décembre 2026, contre Fajr à Fajr. La journée qui commence au Maghrib du dimanche est celle du lundi. Comme une fenêtre appartient au jour où elle commence (section 4.1), w4 et w5 ouvrent le carreau ; w1, w2 et w3 le ferment.
- Le mois commence au Maghrib qui ouvre son premier jour. La date de ce premier jour suit l'autorité de référence de l'utilisateur (section 5.9). Si le 1er Ramadan 1448 est le lundi 8 février 2027, le mois commence au Maghrib du dimanche 7 février.
- **À trancher [D-19].** La Pause vaut de Fajr à Fajr (section 4.8) : elle couvre la fin d'un carreau et le début du suivant. Le rendu de la dispense dans les carreaux et le compte des « jours de dispense » (écran 09) restent à fixer par le décideur.

**La grille.**
- Chaque mois a sa grille de 29 ou 30 carreaux, sur cinq colonnes, du premier au dernier jour du mois. L'écran « Ton mois » (09) montre trente cases, sur six rangées. Les jours à venir y sont en contour seul.
- Pendant le mois, une gouttière d'un point de plus que le joint sépare les carreaux, pour que chaque jour se lise seul (`charte.md`, section 2).
- Graphie des noms des mois (écrans 01 et 09, « Mes mois ») : **[Relecture : référent religieux]**.
- Le rendu des jours d'un mois qui précèdent l'installation reste à fixer par le décideur.

**La fin du mois.**
- Au Maghrib qui ouvre le mois suivant, les gouttières de l'écran « Ton mois » se ferment en une seule animation courte (`charte.md`, section 6). Les carreaux du mois s'emboîtent : les équerres des coins voisins forment le réseau continu de cadres.
- Si l'écran n'est pas ouvert à ce moment, l'animation se joue une seule fois, à la première ouverture de l'écran qui suit. Si plusieurs mois se sont achevés depuis, seul le dernier s'anime ; les autres sont rangés déjà fermés.
- Avec « Réduire les animations », le mois apparaît directement fermé.
- Sous la grille fermée : « Ton mois est complet. Tu le retrouves dans Mes mois. » Le mois clos reste affiché jusqu'à ce que l'utilisateur quitte l'écran. À l'ouverture suivante, « Ton mois » repart sur une grille vide.
- Le mois clos est rangé dans « Mes mois », sur l'appareil, avec une copie chiffrée dans le coffre du compte (sections 12.2, 16.2 et 16.4). Il s'y montre fermé, sans gouttière.
- « Complet » dit que le mois est fini, pas qu'il a été tenu : tout mois clos est complet.
- Si le début du mois suivant n'est connu qu'après ce Maghrib (annonce du soir, réponse à la question du soir du 29), le mois se ferme à ce moment-là. Les fenêtres ouvertes depuis le Maghrib passent, avec leur état, dans le premier carreau du nouveau mois.
- **À trancher [D-19].** Trois règles peuvent encore toucher un mois clos : l'écart déclaré après coup sur l'une des deux dernières fenêtres achevées (EX-FEN-04), la reprise de sa dernière fenêtre quand la première fenêtre du mois suivant est tenue (EX-FEN-05), et un décalage du début du mois réglé après coup (section 5.9). Mettre à jour le mois clos ou le figer à sa fermeture : le décideur choisit.

**Le mois de 29 jours.**
- La trentième case reçoit un carreau en contour seul, sans couleur et sans date. Le mois clos reste un rectangle, et le réseau de cadres continue.
- Aucun texte ne parle d'un manque. VoiceOver et TalkBack ne lisent pas ce carreau.

**Partage.** Seule la carte de l'Aïd se partage en V1 (section 11).

**Après le parcours de 90 jours**, les fenêtres et les carreaux continuent mois après mois. Ce qui reste gratuit ou devient payant est une question ouverte (section 19) **[D-9]**.

**Mots.** Sections 3 et 15.

| ID | Exigence | Test |
|---|---|---|
| EX-MOI-01 | Le mois de l'app est le mois hégirien en cours ; chaque jour, donc chaque carreau, va de Maghrib à Maghrib. | 1er Ramadan 1448 confirmé le lundi 8 février 2027, Paris, 12° : le premier carreau commence au Maghrib du dimanche 7 février, et la fenêtre de Maghrib à Isha de ce soir-là en est la première fenêtre. |
| EX-MOI-02 | Pendant le mois, « Ton mois » montre trente cases sur cinq colonnes, séparées par la gouttière. | Capture au 12e jour d'un mois : six rangées de cinq cases ; entre deux carreaux voisins, le joint plus 1 point. |
| EX-MOI-03 | Au Maghrib qui ouvre le mois suivant, les gouttières se ferment en une seule animation, jouée une seule fois. Avec « Réduire les animations », le mois apparaît fermé, sans animation. | Passage simulé, écran ouvert : une animation, puis aucune gouttière ; rouvrir l'écran : la grille du nouveau mois, sans animation. Réglage activé : mois affiché fermé, aucune animation. |
| EX-MOI-04 | Le mois clos est rangé dans « Mes mois » ; « Ton mois » repart sur une grille vide. | Juste après le passage : « Mes mois » montre le mois sans gouttière, avec les mêmes états de fenêtres ; « Ton mois » ne montre que le premier carreau du nouveau mois. |
| EX-MOI-05 | Dans un mois de 29 jours, la trentième case du mois clos reçoit un carreau en contour seul, sans couleur, sans date et sans étiquette pour les lecteurs d'écran. | Clore un mois de 29 jours : trentième case en contour seul ; parcours VoiceOver et TalkBack : la case n'est pas lue. |
| EX-MOI-06 | Aucun texte de « Ton mois » ni de « Mes mois » ne parle d'un manque, ni d'un mois incomplet ou raté. | Revue des chaînes de ces deux écrans, mois de 29 jours compris. |
| EX-MOI-07 | Si le début du mois suivant n'est connu qu'après le Maghrib, les fenêtres ouvertes depuis gardent leur état et rejoignent le premier carreau du nouveau mois. | Répondre « oui » à la question de l'Aïd deux heures après Maghrib : le Ramadan se ferme à ce moment ; la fenêtre de Maghrib à Isha, tenue, est dans le premier carreau de Chawwal. |

## 5. Le verrou des prières

### 5.1 Principe

Le fiqh ne rend pas la prière due à la minute de l'adhan : elle est valide tant que son temps n'est pas écoulé (Muslim 612). Le verrou est donc un **choix de discipline personnelle**, pas une obligation religieuse, et l'interface le présente ainsi. Il est **facultatif** et désactivé tant que l'utilisateur ne l'a pas réglé.

L'app ne vérifie pas la prière. Elle ne demande ni caméra, ni micro, ni preuve. Le texte de l'écran 06 le dit : « Il n'y a rien à prouver : ta prière reste entre toi et Allah. » **[Relecture : référent religieux]**

### 5.2 Les trois niveaux

| | Doux | Ferme | Strict |
|---|---|---|---|
| Début de la pause | adhan + 15 min | adhan + 10 min | adhan + 5 min |
| « J'ai prié » rouvre les apps | tout de suite | tout de suite | après 6 minutes de téléphone posé |
| Téléphone posé 6 minutes | rouvre les apps | rouvre les apps | obligatoire avant « J'ai prié » |
| « Plus tard » (report) | autant de fois que voulu, 20 min chaque fois | une fois par prière, 30 min | non |
| Sortie de secours | immédiate | immédiate | après 30 secondes d'attente |

- Le délai avant la pause peut être remplacé par **l'heure d'iqama de sa mosquée**, saisie par l'utilisateur pour chaque prière.
- Le niveau par défaut proposé à l'accueil est **Ferme** (écran 15).

### 5.3 Ce que le verrou met en pause

- Par défaut, les **apps à risque** (sélection Stop) ou une sélection propre au verrou, au choix de l'utilisateur.
- Option « tout sauf l'essentiel » : toutes les catégories, sauf la liste des apps toujours ouvertes (section 5.7).
- Jamais le téléphone entier.
- Jamais Deen4kids, quelle que soit la sélection ; sur iOS, dès qu'elle est ajoutée (section 5.7).

### 5.4 Fin de la pause

La pause d'une prière se termine au **premier** des événements suivants :

1. « J'ai prié » (selon le niveau) ;
2. 6 minutes de téléphone posé, écran vers le bas, app ouverte ;
3. la sortie de secours ;
4. **la fin du temps de la prière**.

Fins retenues pour le point 4 :

| Prière | Fin de la pause |
|---|---|
| Fajr | lever du soleil |
| Dhuhr | début de Asr |
| Asr | Maghrib |
| Maghrib | début de Isha |
| Isha | milieu de la nuit, entre Maghrib et Fajr |

**[Relecture : référent religieux]** pour la fin d'Isha au milieu de la nuit.

Quand le temps est écoulé sans « J'ai prié », la pause se lève en silence. L'utilisateur peut recevoir, s'il l'a activé, un rappel neutre : « Le temps de Dhuhr est passé. Tes apps sont rouvertes. » Aucune fenêtre du mois ne change.

### 5.5 Le téléphone posé

- Disponible depuis le bouclier ou depuis l'app. Le comptage se fait **app ouverte, écran vers le bas** : iOS ne permet pas de détecter l'orientation en arrière-plan. L'app empêche la mise en veille pendant le comptage.
- Si l'utilisateur reprend le téléphone, le compte se met en pause sans revenir à zéro.
- **Alternative d'accessibilité** : un simple minuteur de 6 minutes, pour qui ne peut pas poser le téléphone (prière assise, handicap).

### 5.6 Changer de niveau

- **Durcir** (passer de Doux à Ferme, activer une prière, raccourcir le délai) prend effet **tout de suite**.
- **Assouplir** (baisser d'un niveau, désactiver une prière, désactiver le verrou) prend effet **le lendemain à Fajr**.
- Le texte de l'écran 15 l'annonce. Ce délai est la seule friction sur l'assouplissement : la sortie de secours reste toujours disponible pour une urgence.

### 5.7 Apps toujours ouvertes

- Téléphone, Messages, Plans et Réglages ne sont jamais mis en pause. Cette app non plus, car elle contient le Coran et les invocations du corpus.
  - Sur iOS, Apple ne documente que l'exemption de cette app. Pour Messages et Plans, l'accueil demande de les choisir comme apps toujours ouvertes (accueil 5/7, section 12.2), sauf si le prototype montre qu'iOS ne les bloque jamais. Téléphone et Réglages : à vérifier au prototype.
- L'utilisateur peut ajouter jusqu'à 10 apps à la liste : banque, transports, santé, messagerie professionnelle.
- **Deen4kids** est toujours ouverte elle aussi (choix du décideur, 14 décembre 2026, **[D-4]**). C'est l'app des enfants du même porteur ; elle s'utilise sur le téléphone d'un parent. Son rituel, « le cercle du soir » de Deen4kids, a lieu le soir, souvent après l'iftar : donc pendant la pause de Maghrib ou d'Isha. Rien ne la met en pause : ni le verrou, même avec « tout sauf l'essentiel », ni Stop, ni la friction, ni le budget du jour.
  - Sur Android, l'exemption est automatique si Deen4kids est installée. L'app la reconnaît à son identifiant de paquet, à reporter quand il sera fixé : il suivra le domaine de Deen4kids (`architecture.md`, section 4.4).
  - Sur iOS, Apple ne donne à l'app que des jetons opaques, choisis par l'utilisateur dans le sélecteur du système ([Apple, FamilyActivityPicker](https://developer.apple.com/documentation/familycontrols/familyactivitypicker)) : l'app ne peut pas désigner Deen4kids d'elle-même. L'étape de l'accueil qui demande Messages et Plans propose donc : « Deen4kids est sur ce téléphone ? Ajoute-la : elle restera toujours ouverte. » Le bouton « Ajouter Deen4kids » ouvre le sélecteur ; l'utilisateur y coche Deen4kids. Le même bouton reste dans Réglages, avec les apps toujours ouvertes, pour qui l'installe plus tard. Une fois Deen4kids ajoutée, l'app retire son jeton de tout ce qu'elle met en pause : verrou, Stop, friction, budget du jour (`architecture.md`, section 4.2).
  - Deen4kids a sa propre place : elle ne compte pas dans le plafond de 10 apps. Choix de l'agent, à confirmer par le décideur.
- Le bouclier rappelle : « Les appels et l'urgence restent disponibles. »

### 5.8 Horaires de prière

**Calcul.** Le calcul se fait localement, sur l'appareil, avec la bibliothèque adhan (MIT). Ni le calcul ni les horaires ne sont envoyés à un serveur. Avec le compte (D-20), seuls la méthode et le nom de la ville partent, chiffrés dans le coffre, comme les autres réglages (voir « Lieu »).

**Lieu.**
- Choix d'une ville dans une liste, ou localisation demandée une seule fois, « pendant l'utilisation ».
- Les coordonnées sont arrondies à deux décimales (environ un kilomètre) et stockées seulement sur l'appareil. Elles ne partent jamais, même chiffrées. Avec le compte (D-20), seul le nom de la ville choisie part, chiffré dans le coffre (section 16.4 ; proposé, à trancher, Q6).

**Méthode.** À l'accueil, l'app demande : « Quelle mosquée ou quelle méthode suis-tu ? »

| Choix | Réglage |
|---|---|
| Musulmans de France (12°) | « Other », Fajr 12°, Isha 12° |
| Ligue islamique mondiale (18° / 17°) | MuslimWorldLeague |
| ISNA (15°) | NorthAmerica |
| Umm al-Qura | UmmAlQura |
| Diyanet (Turquie) | Turkey |
| Égypte | Egyptian |
| Ja'farite (Téhéran) | Tehran |
| Ma mosquée | saisie manuelle des cinq heures, ou décalages en minutes par rapport à une méthode |

- **La méthode est affichée à côté des horaires** (écran 15 : « Méthode : 12° (Musulmans de France), Asr selon la majorité »).
- **Aucune méthode n'est présentée comme la bonne.** Un texte d'aide explique qu'en France, l'heure de Fajr varie d'environ 35 à 40 minutes selon la méthode. Exemple pour Paris le 19 février 2027 : Fajr à 06 h 43 avec 12°, à 06 h 07 avec 18°. **L'imsak du Ramadan dépend de ce choix.**
- **[D-6]** Méthode présélectionnée si l'utilisateur passe la question.
- **[D-7]** Partenariat Mawaqit pour les horaires des mosquées : leur API est privée. En attendant, l'option « Ma mosquée » couvre ce cas.

**Asr.** Deux réglages, sans valeur mise en avant :

- « Selon la majorité » : ombre égale à une fois la longueur, l'avis des écoles malikite, chaféite et hanbalite ;
- « Hanafite » : ombre égale à deux fois la longueur.

Écart à Paris le 19 février 2027 : 15 h 48 ou 16 h 30.

**Mode voyage.** Regroupement de Dhuhr avec Asr et de Maghrib avec Isha, avec un seul verrou pour chaque paire. Le choix « Je suis hanafite » désactive ce regroupement réel et garde cinq verrous. **[Relecture : référent religieux]**

**Option ja'farite.**
- Trois moments de verrou : Fajr, Dhuhr avec Asr, Maghrib avec Isha.
- Maghrib calculé à 4,5° sous l'horizon (méthode Tehran).
- Les fenêtres du carreau restent au nombre de cinq.

**Vendredi.** Option « Je vais à la prière du vendredi ».
- L'utilisateur saisit l'heure de la khutba, et le verrou de Dhuhr commence à cette heure.
- L'option est proposée à tous, sans distinction de genre.

**Changement d'heure.** Aucun pendant le Ramadan 2027. Le passage à l'heure d'été du 28 mars 2027 tombe pendant le programme Chawwal : les horaires sont recalculés chaque jour.

### 5.9 Début de chaque mois, du Ramadan et de l'Aïd

- L'utilisateur choisit « Mon autorité de référence ». Elle donne le début de chaque mois hégirien de l'app (section 4.11), pas seulement du Ramadan et de l'Aïd **[D-19]** :
  - Grande Mosquée de Paris ;
  - CFCM ;
  - Musulmans de France ;
  - Arabie saoudite ;
  - Maroc ;
  - Algérie ;
  - Tunisie ;
  - Turquie ;
  - Ma mosquée.
- **Annonce des dates.** Un petit fichier de configuration public, sans aucune donnée personnelle, donne pour chaque autorité le premier jour de chaque mois hégirien, Ramadan et Aïd compris. Il est mis à jour par l'équipe, mois après mois.
- **Confirmation à l'utilisateur, pour le Ramadan et l'Aïd seulement.** Le soir du 29 Sha'ban, et chaque soir jusqu'à confirmation, l'app demande : « Le Ramadan commence-t-il demain pour toi ? » La réponse de l'utilisateur prime toujours. Même mécanisme pour l'Aïd.
- **Les autres mois.** Aucune question n'est posée : l'app suit la date de l'autorité de référence. Dans les réglages, l'utilisateur peut décaler d'un jour, plus tôt ou plus tard, le début d'un mois. Son choix prime toujours sur le fichier. Un mois garde 29 ou 30 jours : un décalage qui en sortirait n'est pas proposé.
- **Sans date connue.** Si le fichier ne donne aucune date pour le mois suivant (autorité sans annonce, « Ma mosquée », fichier injoignable), la règle de repli reste à fixer par le décideur. Elle tient compte de ce qu'un mois hégirien n'a jamais plus de 30 jours.
- **Index du contenu.** Tout le contenu (leçons, phases) est indexé sur le **jour n du Ramadan de l'utilisateur**, jamais sur une date fixe. La grille du Ramadan suit le même début (section 4.11). Un décalage d'un jour avec son voisin ne doit rien casser.
- **Dates attendues.**
  - 1er Ramadan 1448 : lundi 8 février 2027, peut-être le 9.
  - Aïd al-Fitr : mardi 9 ou mercredi 10 mars 2027.

### 5.10 Mode Confiance

Option des réglages. L'utilisateur crée un code Temps d'écran dans les Réglages d'iOS et le confie à un proche. Selon une source tierce ([Tech Lockdown, avril 2026](https://www.techlockdown.com/articles/ios26-update-screen-time-protected-app-permissions)), depuis iOS 26.4, ce code protège la révocation de l'accès de l'app, si les restrictions « Contenu et confidentialité » sont activées. Apple ne le documente pas : à vérifier au prototype avant de rédiger la démarche. L'app explique la démarche pas à pas. **Elle ne connaît jamais le code et ne contacte jamais le proche de confiance.** Le compte n'y change rien : le serveur ne garde ni ce code ni le contact du proche, et l'adresse du compte ne sert jamais à prévenir quelqu'un.

### 5.11 Exigences

| ID | Exigence | Test |
|---|---|---|
| EX-VER-01 | Le verrou est désactivé tant que l'utilisateur ne l'a pas réglé. | Installation neuve : aucun bouclier à l'heure de Dhuhr. |
| EX-VER-02 | La pause d'une prière ne dure jamais au-delà de la fin du temps de cette prière. | Niveau Strict, Dhuhr, aucune action : le bouclier est levé au plus tard à l'heure de Asr, à une minute près. |
| EX-VER-03 | Assouplir prend effet le lendemain à Fajr ; durcir prend effet tout de suite. | Passer de Ferme à Doux à 14 h : la pause de Asr du jour suit Ferme. Passer de Doux à Strict à 14 h : la pause de Asr suit Strict. |
| EX-VER-04 | La sortie de secours rouvre toutes les apps pour la fin de la fenêtre en cours, sans marquer d'écart. | Activer la sortie de secours : boucliers levés en moins de 2 secondes, état de la fenêtre inchangé. |
| EX-VER-05 | Téléphone, Messages, Plans, Réglages et cette app ne sont jamais mis en pause. | Option « tout sauf l'essentiel » : ces apps s'ouvrent normalement. |
| EX-VER-06 | L'heure automatique de l'appareil est exigée pendant une pause de prière. | Pendant une pause, le réglage de l'heure manuelle est indisponible. |
| EX-VER-07 | Les horaires calculés correspondent à adhan pour la méthode choisie. | Paris, 12°, 19/02/2027 : 06 h 43, 13 h 04, 15 h 48, 18 h 17, 19 h 26. Asr hanafite : 16 h 30. |
| EX-VER-08 | La méthode et l'école d'Asr sont affichées à côté de toute liste des horaires de prière, dans la même vue. | Revue de l'écran 15 et de l'accueil 3/7. |
| EX-VER-09 | Le contenu suit le jour n du Ramadan de l'utilisateur. | Décaler le début d'un jour : la leçon 1 s'affiche le jour confirmé par l'utilisateur. |
| EX-VER-10 | Une journée en Pause ne pose aucun bouclier de prière. | Activer la Pause à 10 h : aucun bouclier à Dhuhr ni aux prières suivantes de la journée. |
| EX-VER-11 | Le comptage du téléphone posé s'interrompt sans repartir à zéro quand on reprend le téléphone. | Poser 4 min, reprendre, reposer 2 min : les apps se rouvrent. |
| EX-VER-12 | Le début de chaque mois suit l'autorité de référence ; le décalage réglé par l'utilisateur prime sur le fichier. | Fichier de test qui fixe le 1er d'un mois hors Ramadan, après un mois de 29 jours : la grille commence au Maghrib qui ouvre ce jour ; avec un décalage d'un jour plus tard, au Maghrib suivant. |
| EX-VER-13 | La question du soir du 29 n'est posée que pour le Ramadan et l'Aïd. | Simuler le soir du 29 Sha'ban, du 29 Ramadan et du 29 Rajab : la question apparaît les deux premiers soirs seulement. |
| EX-VER-14 | Aucun décalage ne donne à un mois moins de 29 jours ni plus de 30. | Mois de 30 jours selon le fichier : le décalage d'un jour plus tard du mois suivant n'est pas proposé. |
| EX-VER-15 | Deen4kids n'est jamais mise en pause : ni par le verrou, option « tout sauf l'essentiel » comprise, ni par Stop, ni par la friction, ni par le budget du jour. Sur Android, sans aucun réglage ; sur iOS, dès qu'elle est ajoutée (section 5.7). | Android, avec une app de test qui porte l'identifiant de paquet de Deen4kids (à reporter quand il sera fixé) : pendant une pause de Maghrib en « tout sauf l'essentiel », pendant un Stop, friction active, puis budget utilisé, elle s'ouvre sans écran superposé. iPhone : ajouter une app par « Ajouter Deen4kids », la mettre aussi dans la sélection des apps à risque, seule puis par sa catégorie ; même parcours : aucun bouclier. |
| EX-VER-16 | Sur iOS, l'étape de l'accueil qui demande Messages et Plans propose d'ajouter Deen4kids. Deen4kids ne compte pas dans le plafond de 10 apps ajoutées par l'utilisateur. | Installation neuve sur iPhone, accueil 5/7 : la phrase « Deen4kids est sur ce téléphone ? Ajoute-la : elle restera toujours ouverte. » et le bouton « Ajouter Deen4kids » apparaissent ; le bouton ouvre le sélecteur du système. Ajouter 10 apps à la liste, puis Deen4kids : aucun message de plafond. |

## 6. Le bouton Stop

### 6.1 Points d'entrée

| Point d'entrée | Disponibilité | Priorité |
|---|---|---|
| Bouton Stop de l'accueil (écran 01) | toujours | V1 |
| Contrôle Stop : Centre de contrôle, écran verrouillé, bouton Action | iOS 18 et plus | V1 |
| Bouclier des apps à risque, quand la friction est active | toujours, sous-menu dès iOS 26.4 | V1 |
| Action « Stop » de la notification d'invitation tunnel | toujours | V1 |
| Widget d'écran verrouillé (écran 08) | iOS 17 et plus | V1 |
| Live Activity de la fenêtre en cours, avec bouton Stop | à démarrer depuis l'app | V1.1 |
| Apple Watch, par partage du contrôle | watchOS 26, seulement si Stop agit sans ouvrir l'app | V1.1 |

L'accueil (étape 7 de l'intégration) propose : « Choisis ton geste Stop ». Il explique comment ajouter le contrôle au Centre de contrôle et, sur les iPhone équipés, comment l'affecter au bouton Action.

### 6.2 Ce que fait Stop

1. **Pause des apps à risque** pendant la durée choisie : 10 minutes par défaut, ou 5, 20 ou 30.
   - Deen4kids n'en fait jamais partie ; sur iOS, dès qu'elle est ajoutée (section 5.7).
   - Sur iOS, une surveillance dure au moins 15 minutes. Une pause plus courte se lève à l'heure prévue si l'app est ouverte ou si l'utilisateur touche « Rouvrir » sur le bouclier ; sinon, elle se lève au plus tard 15 minutes après le geste (`architecture.md`, section 5.3). Si le prototype montre que c'est gênant, les durées deviennent 15, 20 et 30 minutes. **[D-5]**
   - Si le prototype de la semaine 1 confirme que l'app peut poser le bouclier sans s'ouvrir, la pause commence dès le geste.
   - Sinon, elle commence à l'ouverture de l'app.
   - Voir `risques.md`, R3.
2. **Ouverture du protocole** à l'étape 1.

### 6.3 Le protocole

Quatre étapes, de 4 min 30 à 8 min 30 au total si on les suit toutes. Chaque étape se passe d'un geste (« Passer »), sauf la pause des apps, qui continue.

| Étape | Durée | Contenu | Niveau de preuve |
|---|---|---|---|
| 1. Respirer (écran 02) | 60 s, prolongeable | Inspire par le nez, puis encore un peu ; expire longuement par la bouche. Animation lente ; décompte en texte si « Réduire les animations » est actif. Pendant les heures de jeûne : « إني صائم. Je jeûne. », inspiré de Bukhari 1894. **[Relecture : référent religieux]** | Apaisement de l'humeur, pas d'effet démontré sur l'envie. |
| 2. Observer | 60 à 120 s | Nommer : « J'ai une envie de… » (un mot à choisir). Situer : poitrine, ventre, mains, tête. Observer la vague monter puis redescendre. Option : formule de refuge (isti'adha). Phrase fixe : « Tu n'as pas à la faire disparaître, seulement à ne pas lui obéir pendant qu'elle passe. » | Surf de l'envie : preuve faible et effet modeste. |
| 3. Changer de geste (écran 03) | 2 à 5 min | Au choix : **tracer le motif** (étoile à repasser du doigt, 3 minutes au plus, ni score ni niveau) ; **marcher 5 minutes** ; **faire ses ablutions** ; **changer de posture ou de pièce**, inspiré d'Abu Dawud 4782. La nuit et dans le module Regard, le texte devient : « Lève-toi, sors de la pièce, allume la lumière. » | Tâche visuo-spatiale : preuve faible ; le motif à tracer n'a jamais été testé. Mouvement : preuve solide pour l'envie de fumer sur le moment, sans effet démontré sur l'arrêt. Ablutions et changement de lieu : sens pour l'utilisateur, sans preuve. |
| 4. Prévoir | 30 s | Un plan en une ligne : « La prochaine fois que [déclencheur], je [action]. » Suggestions selon l'habitude. Facultatif. | Plans « si… alors » : effet réel mais petit sur le comportement. |

**Sortie.** La question « C'est passé ? » propose deux réponses :

- **C'est passé** : retour à l'accueil. La pause des apps continue jusqu'à son terme. Un bouton « Rouvrir mes apps », actif après 5 secondes, permet de l'arrêter.
- **Toujours là** : refaire l'étape 3 avec un autre geste, écrire à son binôme (feuille de partage du système), appeler la ligne d'aide de l'habitude, ou prolonger la pause de 10 minutes.

### 6.4 Répétition

Un deuxième Stop dans la même fenêtre commence à l'étape 2, avec une variante de l'étape 3. Le changement est annoncé : « On change un peu l'exercice pour qu'il garde son effet. » Les jours 1 à 3, la leçon propose de faire un Stop à froid, sans envie, pour que le geste soit disponible sous tension.

### 6.5 L'invitation « tunnel »

- **Déclenchement.** Quand l'usage cumulé des apps à risque dans la fenêtre en cours atteint le seuil, l'app envoie une notification urgente : « 20 minutes de réseaux dans cette fenêtre. Tu es peut-être dans un tunnel ? » Deux actions : [Stop] [Je gère]. Le seuil est de 20 minutes par défaut ; l'utilisateur le règle entre 10 et 45 minutes.
- **Jamais une sanction.** L'invitation ne met aucune app en pause et ne marque aucun écart. Une troisième action, « Je n'étais pas sur mon téléphone », signale une fausse alerte.
- **Fréquence.** Une invitation par fenêtre au plus, et aucune pendant une pause de prière ou pendant les heures calmes choisies par l'utilisateur.
- **Garde-fous** contre les déclenchements fantômes d'iOS (détail dans `architecture.md`) :
  - ignorer un seuil atteint moins de 5 secondes après l'armement ;
  - ignorer les rafales de moins de 3 secondes.
- **Communication.** Aucun texte, dans l'app ou dans la communication, ne parle de « détection » ou d'« IA qui repère ton tunnel ». C'est une estimation fondée sur le temps cumulé.

### 6.6 La friction à l'ouverture (écran 07)

Elle est active par défaut pour l'habitude Défilement et désactivable.

**À l'ouverture.** Une app à risque ouverte hors d'une pause de prière affiche un bouclier. Celui-ci mène à l'écran d'intention : « Tu ouvres Instagram. Pour quoi faire ? »
- Quatre intentions sont proposées : répondre à quelqu'un, publier quelque chose, chercher une information, rien de précis par réflexe.
- « Je n'y vais pas » ferme l'écran.
- « Continuer » devient actif après 5 secondes. Il ouvre une séance de 10 minutes d'usage, après laquelle l'app se remet en pause. Sur iOS, la séance peut durer jusqu'à 15 minutes (`architecture.md`, section 5.3).

**À la fin de la séance.** Le bouclier rappelle l'intention choisie : « Tu étais venu pour répondre à quelqu'un. C'est fait ? »

**Selon la version d'iOS.**
- iOS 26.5 et plus : le bouclier ouvre directement l'app.
- Versions antérieures : l'extension poste une notification locale, que l'utilisateur touche pour ouvrir l'app.

### 6.7 Exigences

| ID | Exigence | Test |
|---|---|---|
| EX-STP-01 | Depuis le Centre de contrôle, Stop met en pause les apps à risque en moins de 3 secondes, que l'app s'ouvre ou non. | Sur trois iPhone (iOS 18, 26.5, 27) : chronométrer du toucher à l'apparition du bouclier dans Instagram. |
| EX-STP-02 | Chaque étape du protocole peut être passée ; la pause des apps continue. | Passer les quatre étapes : retour à l'accueil, Instagram toujours en pause. |
| EX-STP-03 | Le motif à tracer n'a ni score, ni niveau, ni durée supérieure à 3 minutes. | Revue de l'écran ; minuterie de 3 minutes. |
| EX-STP-04 | Le texte « إني صائم » n'apparaît que pendant les heures de jeûne d'un jour de Ramadan confirmé. | Afficher Stop à 20 h, puis à 14 h un jour de Ramadan : présent seulement à 14 h. |
| EX-STP-05 | L'invitation tunnel ne met aucune app en pause et ne change l'état d'aucune fenêtre. | Déclencher le seuil : aucun bouclier, fenêtre toujours en cours. |
| EX-STP-06 | Une seule invitation tunnel par fenêtre au plus. | Dépasser deux fois le seuil dans la même fenêtre : une seule notification. |
| EX-STP-07 | « Continuer » sur l'écran d'intention n'est actif qu'après 5 secondes. | Toucher à 2 s : sans effet ; à 5 s : séance ouverte. |
| EX-STP-08 | Les sélections d'apps sont plafonnées à 50 apps en tout. Le sélecteur d'iOS ne peut pas refuser une app. Après le choix, l'app compte les apps de toutes ses sélections (Stop, verrou, friction). Au-delà de 50, elle affiche un message et demande d'en retirer. | Choisir 51 apps en tout, réparties entre les sélections : le message apparaît et demande d'en retirer. |

### 6.8 Équivalences sur Android

Les deux plateformes sont visées pour le Ramadan 2027 **[D-1]**. Les fonctions sont les mêmes, et les textes de l'interface aussi ; seuls les moyens techniques changent.

| Fonction | iOS | Android |
|---|---|---|
| Autorisation | Temps d'écran, autorisation individuelle (Face ID) | Accès aux données d'utilisation, affichage par-dessus les autres apps, notifications : trois autorisations accordées par l'utilisateur dans les Réglages, avec un écran d'aide par marque de téléphone |
| Bouclier (verrou, Stop, friction) | Bouclier du système, configuré par l'extension | Écran de l'app posé par-dessus l'app à risque, en moins d'une seconde, par un service de premier plan qui surveille l'app ouverte |
| Stop depuis n'importe où | Contrôle du Centre de contrôle, écran verrouillé, bouton Action | Tuile des réglages rapides, action « Stop » de la notification permanente, bulle flottante facultative |
| Notification permanente | Aucune | Obligatoire pour le service de premier plan. Elle annonce la prochaine prière et porte l'action Stop. Texte neutre. Depuis Android 14, l'utilisateur peut la balayer : la tuile reste le chemin sûr vers Stop (`architecture.md`, section 3.3). |
| Invitation tunnel | Seuil d'usage cumulé du système | Temps cumulé mesuré par le service |
| Budget du jour (7.8) | Seuil d'usage cumulé du système sur la journée, avec avertissement 5 minutes avant | Temps cumulé mesuré par le service, à la minute |
| Ligne de base (7.8) | Recopiée par l'utilisateur, guidé par des captures | Mesurée par l'app, modifiable |
| Mon temps d'écran (7.8) | Extension Report : le système dessine la vue, l'app ne voit pas les chiffres ; à l'heure près | Écran de l'app, à la minute, 40 jours gardés sur le téléphone, hors sauvegarde |
| Téléphone posé | App ouverte, écran vers le bas | Identique |
| Filtre de contenu adulte | Filtre du système | Pas de filtre dans l'app en V1 : un guide pas à pas pour régler un DNS privé filtrant |
| Heure automatique imposée | Oui | Non disponible. Sur Android 13 et plus, l'app compare l'heure du système à l'heure du réseau et ignore une heure manifestement modifiée. Avant Android 13, elle vérifie seulement que l'heure automatique est activée |
| Alarmes de Fajr et du suhoor | AlarmKit (iOS 26 et plus) | Alarme exacte, si l'utilisateur l'autorise dans « Alarmes et rappels » |
| Protection contre la désinstallation | Non utilisée en V1 : des réglages restés coincés après désinstallation sont signalés (voir `architecture.md`, section 4.2) | Aucune |
| Santé du verrou | — | Un écran « Verrou inactif : réparer » apparaît quand une autorisation manque ou que le système a arrêté le service |

**Téléphones Android Go et à faible mémoire.** Depuis Android 10, ces téléphones n'accordent pas l'affichage par-dessus les autres apps. Le bouclier ne peut donc pas s'y afficher. Le décideur choisit entre les exclure et leur offrir un mode réduit, sans bouclier (`risques.md`, R6).

| ID | Exigence | Test |
|---|---|---|
| EX-AND-01 | Le bouclier apparaît en moins d'une seconde après l'ouverture d'une app à risque. | Mesure sur un Samsung, un Xiaomi, un Tecno et un Pixel. |
| EX-AND-02 | Le verrou survit 24 heures sans ouverture de l'app, écran éteint, sur batterie et téléphone immobile. | Test d'endurance sur les quatre appareils, complété par `adb shell dumpsys deviceidle force-idle`. |
| EX-AND-03 | Quand une autorisation manque ou que le service est arrêté, l'accueil affiche « Verrou inactif : réparer » à la prochaine ouverture. Sur un téléphone visé par EX-AND-05, l'affichage par-dessus les autres apps ne déclenche pas ce message : aucune réparation n'existe. | Retirer chaque autorisation, puis forcer l'arrêt de l'app. Sur un téléphone Android Go, aucun message pour l'affichage par-dessus les autres apps. |
| EX-AND-04 | Aucun service d'accessibilité ni VPN dans la V1. | Revue du manifeste. |
| EX-AND-05 | Sur un téléphone qui refuse l'affichage par-dessus les autres apps, l'accueil le dit avant toute demande d'autorisation, sans promettre de bouclier. | Téléphone Android Go, ou émulateur à faible mémoire. |

## 7. Les habitudes

### 7.1 Choisir

L'utilisateur choisit **une ou deux habitudes** (écran 14) et peut en ajouter plus tard, jusqu'à quatre. Les choix sont stockés sur l'appareil. Jusqu'au 14 décembre 2026, ils n'en sortaient pas. Depuis D-20, une copie part avec le compte, chiffrée sur le téléphone avant l'envoi : personne d'autre ne peut les lire, ni l'éditeur ni la cordée (section 16.4).

### 7.2 Défilement sans fin

| Élément | Contenu |
|---|---|
| Cible | Reprendre la main sur les réseaux, les vidéos courtes et les notifications. |
| Ligne de base | Trois jours avant J1 : l'utilisateur relève sa moyenne quotidienne sur ses apps à risque et ses fenêtres à risque. Il ne l'estime jamais de mémoire (section 7.8). Hors de l'Union européenne, l'app iOS ne lit pas le temps d'écran : la vue « Mon temps d'écran » l'affiche sans que l'app en voie les chiffres. |
| Outils | Friction à l'ouverture, Stop, invitation tunnel, budget du jour (7.8), verrou des prières, engagement de la cordée. |
| Plans types | « Après le salam de Maghrib, je pose le téléphone dans l'entrée. » « Si j'ouvre TikTok en me couchant, je le pose sur le bureau et je prends un livre. » |
| Aide | Aucune ligne spécialisée. |

### 7.3 Cigarette, chicha, vape

| Élément | Contenu |
|---|---|
| Cible | Arrêter ou réduire. Le jeûne impose déjà l'arrêt de jour ; le risque se concentre de l'iftar au Fajr, et d'abord sur la première cigarette après l'iftar. |
| Ligne de base | Nombre par jour et moments, sur trois jours. |
| Outils | Plan pour l'iftar, Stop avec mouvement de 5 à 10 minutes en premier choix, après l'iftar et d'intensité modérée. Fenêtres de la nuit suivies avec attention. |
| Substituts nicotiniques | L'app n'en parle qu'en renvoyant au pharmacien ou au médecin, et à Tabac Info Service. Aucun dosage, aucun conseil médical. La question des substituts pendant le jeûne relève du référent religieux : l'app ne tranche pas. |
| Aide | Tabac Info Service, 39 89, du lundi au samedi de 8 h à 20 h. |

### 7.4 Alcool

C'est l'habitude la plus encadrée.

**Avant toute chose, un repérage de sécurité** à l'activation du module. Il compte quatre questions, sans score et sans diagnostic :

1. « Bois-tu tous les jours ? »
2. « T'arrive-t-il de boire le matin pour te sentir mieux ? »
3. « As-tu déjà eu des tremblements ou des sueurs en arrêtant ? »
4. « As-tu déjà fait une crise convulsive ou un delirium en arrêtant ? »

Chaque question se répond par oui, non ou « Je ne sais pas ». « Je ne sais pas » compte comme un oui.

**Résultat.**
- **Une seule réponse positive** suffit à afficher l'écran 16 : « Avant d'arrêter l'alcool d'un coup, parles-en à un médecin. »
- Après « J'ai compris, continuer », le module fonctionne en **mode accompagné** :
  - l'objectif proposé est « parler à un médecin avant J1 », pas l'arrêt. Si le module est activé après J1, l'objectif proposé est « parler à un médecin avant d'arrêter » ;
  - aucun objectif d'arrêt brutal n'est proposé ;
  - la carte d'urgence reste visible en permanence dans le module.
- Si toutes les réponses sont négatives, le même avertissement reste affiché en tête du module, en plus petit : « Si tu bois beaucoup ou souvent, n'arrête pas d'un coup sans avis médical. »

**Pourquoi pas de questionnaire AUDIT.** Le guide européen MDCG 2019-11 (révision de juin 2025) fait dépendre la qualification de la destination annoncée par l'éditeur. Il range parmi les dispositifs médicaux un logiciel qui calcule un score pour déclencher une prise en charge. Il y range aussi, sans score, une app destinée à prendre en charge la dépression, qui choisit des exercices selon les réponses. Un AUDIT noté rapprocherait l'app du premier cas. L'absence de score ne suffit donc pas : la destination reste le bien-être et les habitudes (section 20). Le repérage reste une précaution de sécurité, que l'addictologue et le juriste valident ensemble. **[D-11]**

**Données.** Seuls le fait qu'une réponse ait été positive et la date sont conservés. Les réponses question par question ne le sont pas. Ce résultat reste sur le téléphone : il ne part pas avec le compte, même chiffré. Sur un nouveau téléphone, le repérage est refait, ce qui protège (proposé, à trancher, Q5).

**Discrétion.**
- Le module vit dans l'espace discret, derrière Face ID.
- Son nom n'apparaît ni sur l'accueil, ni dans une notification, ni dans un widget, ni dans un courriel, un libellé d'achat, une fiche des stores ou une donnée que le serveur peut lire (section 7.9). Nom par défaut neutre proposé : « Mon choix » (à trancher, Q13).
- Ses données partent chiffrées, avec une sous-clé propre à l'espace discret (section 16.4) : un code reçu par courriel ne suffit pas à les lire.
- Il n'a aucune fonction sociale : pas de cordée, pas de carte, pas de compteur public.

**Calendrier.** Le message de sécurité sur l'alcool part 3 à 4 semaines avant le Ramadan, pour laisser le temps de consulter. Depuis D-20, son canal est à trancher : proposé, ni sur la fiche, ni dans un courriel, ni sous le nom de l'app, mais par le réseau de l'addictologue et des partenaires, sans nom d'app (`lancement.md`, S6 ; section 7.9).

**Aide.**
- Alcool Info Service : 0 980 980 930, 7 jours sur 7, de 8 h à 23 h, anonyme et non surtaxé. Horaires à confirmer par un appel avant la soumission : le site indique 8 h à 23 h dans son texte, 8 h à 2 h dans le texte de son logo.
- Urgence : numéros de l'annuaire selon la région (15 ou 112 en France, 112 en Belgique, 144 en Suisse).

**[Relecture : addictologue]** sur tous les textes et tous les seuils de ce module.

### 7.5 Garder mon regard

**Accès.**
- Réservé aux 18 ans et plus.
- Activé volontairement, dans l'espace discret, derrière Face ID.
- Le nom par défaut est « Regard » ; l'utilisateur peut le renommer. Nom par défaut neutre proposé : « Mon cap » (section 7.9 ; à trancher, Q13).
- Il n'apparaît dans aucun widget, aucune notification nominative, aucune capture promotionnelle, aucune mécanique de partage, aucun courriel.

**Accueil du module.** Trois questions, sans score ni étiquette. Elles choisissent seulement l'ordre des contenus, pas un niveau. Aucun questionnaire noté (BPS, PPCS-6) n'est utilisé en V1, pour la même raison que l'AUDIT (section 7.4) :
1. la fréquence sur les quatre dernières semaines ;
2. la perte de contrôle et le retentissement ;
3. le poids de la culpabilité.

**Deux parcours.**
- **A**, « je m'en veux beaucoup, je regarde peu » : retour après l'écart, auto-compassion, prévention des scrupules.
- **B**, « je n'arrive plus à m'arrêter » : compétences face à l'envie, aménagement de l'environnement, proposition de consulter.

**Compte.**
- Le compte cumulatif est propre au module.
- Une seule question générique en fin de fenêtre, facultative : « As-tu tenu tes engagements ? »
- Ni jalon, ni badge, ni classement.
- **La masturbation n'est pas suivie.**

**Filtre.**
- Activable en un geste : c'est le filtre de contenu adulte du système (`webContent` en mode automatique).
- Texte honnête : « Il filtre les sites web, pas les contenus des réseaux sociaux. Aucun filtre n'est complet. »

**Stop.** Il suit les étapes de la section 6.3, avec le texte de nuit de l'étape 3 et une phrase de valeurs que l'utilisateur a écrite à froid.

**Orientation.** Seuils de la section 17 et du registre. Le signal « scrupules » (vérifications, rituels de pénitence, doute permanent sur ses actes d'adoration) suspend le compte du module et propose un psychologue. Si l'utilisateur le souhaite, l'app propose aussi un référent religieux.

**[Relecture : addictologue, référent religieux]**

### 7.6 Paris et jeux d'argent

| Élément | Contenu |
|---|---|
| Outils | Pause permanente des apps et sites de paris choisis. Stop. Lien vers l'interdiction volontaire de jeux de l'ANJ (France). |
| Aide | Joueurs Info Service, 09 74 75 13 13, 7 jours sur 7, de 8 h à 2 h. |

### 7.7 Exigences

| ID | Exigence | Test |
|---|---|---|
| EX-HAB-01 | Le module Alcool ne s'ouvre qu'après le repérage. | Choisir l'alcool : le premier écran est la question 1 du repérage. |
| EX-HAB-02 | Une seule réponse positive affiche l'écran 16, quelle que soit la combinaison. | Tester les 81 combinaisons (oui, non, je ne sais pas) : l'écran 16 apparaît dans 80 cas, l'avertissement réduit dans 1 cas. |
| EX-HAB-03 | Les réponses question par question ne sont pas conservées. | Inspection du stockage après le repérage : seuls « positif ou non » et la date sont présents. |
| EX-HAB-08 | Aucun score, aucun niveau de dépendance n'est calculé ni affiché nulle part dans l'app. | Revue du code et des écrans. |
| EX-HAB-09 | Le module Alcool est fermé à qui a déclaré moins de 18 ans. | Choisir « 16-17 ans » : ni l'écran 14 (ligne de l'habitude discrète comprise) ni l'espace discret ne proposent l'alcool. |
| EX-HAB-04 | Hors de l'espace discret et de l'écran 16, aucun texte de l'app ne nomme l'alcool, la pornographie ni le vrai nom d'un module discret. À l'écran 14, les deux modules deviennent une seule ligne neutre, montrée aux 18 ans et plus, qui ouvre le choix dans l'espace discret après Face ID (libellé proposé, à trancher : section 7.9). Réécrite le 14 décembre 2026 **[D-20]** : avant, l'écran 14 et le repérage pouvaient nommer l'alcool hors de l'espace discret. | Recherche automatique dans les chaînes, écran par écran. Revue des notifications, widgets, écrans 01 et 14, boucliers, Stop, carte de l'Aïd, cordée, Moi, Mon compte, Mes données. |
| EX-HAB-05 | L'espace discret exige Face ID, Touch ID ou le code de l'appareil à chaque ouverture, et se reverrouille après 60 secondes en arrière-plan. | Ouvrir l'espace, passer 61 s dans une autre app, revenir : authentification demandée. |
| EX-HAB-06 | Le module Regard est fermé à qui a déclaré moins de 18 ans. | Déclarer 17 ans : ni l'écran 14 ni l'espace discret ne proposent le module. |
| EX-HAB-07 | Le module Regard ne propose aucun suivi de la masturbation. | Revue des écrans et du modèle de données. |

### 7.8 Temps d'écran et budget du jour

Le 4 décembre 2026, le décideur a demandé que le temps d'écran entre dans le suivi, avec des objectifs de réduction **[D-17]**. Le flou de la nudité est reporté **[D-18]**. Preuves, limites et sources : `recherche/temps-ecran-objectifs.md`.

**Principe.** Le temps d'écran sert un objectif choisi par l'utilisateur, le **budget du jour**. Ce n'est pas un tableau de bord : un chiffre seul ne change pas l'usage et peut nourrir la culpabilité. Le budget ne change jamais l'état d'une fenêtre ni les trente carreaux (section 4.3) : un budget utilisé n'est pas un écart.

| Élément | Contenu |
|---|---|
| Périmètre | Les apps et sites à risque déjà choisis pour la friction et l'invitation tunnel, sans Deen4kids (section 5.7). Sur iOS, si l'utilisateur choisit une catégorie entière qui contient Deen4kids, son temps compte encore, car le seuil d'iOS n'accepte aucune exception (`architecture.md`, section 4.2). Elle n'est pas mise en pause pour autant. Jamais le temps d'écran total, qui compte aussi la messagerie, le Coran, les cours et le GPS. |
| Ligne de base | La moyenne quotidienne des 7 derniers jours sur ces apps. Android : mesurée par l'app sur les jours disponibles, modifiable. iOS : l'utilisateur la lit dans Réglages, Temps d'écran, puis la recopie, guidé par des captures ; « Mon temps d'écran » la montre aussi quand la vue est en ligne et a assez de jours. Elle n'est jamais estimée de mémoire. Facultative. |
| Budget du jour | Le temps que l'utilisateur s'accorde chaque jour sur ces apps. Suggestion : la ligne de base moins 20 %, arrondie aux 5 minutes inférieures, jamais sous 30 minutes. Choix libre par pas de 5 minutes, à partir de 15. Sans ligne de base, rien n'est prérempli. Le budget est désactivé tant que l'utilisateur ne l'a pas choisi. |
| Journée du budget | De Maghrib à Maghrib, comme le jour du calendrier hégirien : le budget repart au Maghrib, l'heure de l'iftar pendant le Ramadan. La journée qui commence au Maghrib du dimanche est celle du lundi. Si le prototype (jour 2) ne valide pas sur iOS le réarmement quotidien à Maghrib, de minuit à minuit, sur les deux plateformes pour garder une seule règle. **[D-17]** |
| Avant la fin | Une notification passive, 5 minutes avant : « Il te reste 5 minutes de ton budget du jour. » |
| Budget utilisé | Les apps à risque affichent le bouclier de friction (écran 07) dans une variante : « Ton budget du jour est utilisé. Ce n'est pas un écart : il repart au Maghrib. » (« il repart demain » si la journée va de minuit à minuit). Deux choix : « Je m'arrête là » et « Prolonger ». « Prolonger » ouvre Deen4parents sur une attente de 2 minutes, avec Stop à portée de main, puis ouvre une séance de 15 minutes. On peut prolonger autant de fois qu'on veut. |
| « Ce chiffre me semble faux » | Sur le bouclier. Lève le budget pour la journée et compte une fausse alerte, sur l'appareil. Sur iOS, le seuil peut se déclencher trop tôt, et l'usage d'un iPad ou d'un Mac relié au même compte peut compter (`architecture.md`, section 4.2). La journée est comptée comme tenue. |
| Changer son budget | Le nouveau budget s'applique au début de la journée suivante, qu'on le resserre ou qu'on l'élargisse. Sur iOS, changer un seuil en cours de journée remet son compteur à zéro. Le premier jour, le budget compte à partir de son activation. |
| Paliers | Le bilan du vendredi propose, sans imposer : budget tenu au moins 5 jours sur 7, 10 % de moins ; 3 ou 4 jours, le même ; 2 jours ou moins, 10 % de plus. Aucune proposition de resserrer de J28 au sixième jour après l'Aïd (section 9.1). |
| Après l'Aïd | Le budget reste actif. Dans deux études, l'effet de ce type d'outil a disparu après son retrait : le lendemain de l'Aïd, l'app propose de le garder, sans l'imposer. |
| Avec les autres outils | Quand le budget est utilisé, son bouclier remplace la friction jusqu'à la fin de la journée. L'invitation tunnel continue. Pendant une pause de prière, le bouclier de prière prime. Le bouclier du budget a une heure de fin dans la table partagée, comme les autres (`architecture.md`, section 4.3). |

**Où le temps d'écran apparaît.**

- **Accueil.** Si le budget est actif, la carte de l'habitude Défilement affiche une ligne fixe : « Budget du jour : 1 h 40 ». Ni consommation, ni jauge.
- **Bilan du vendredi (9.4).** Une ligne : « Cette semaine, ton budget a tenu 5 jours. Depuis le début : 18 jours. » Puis la proposition de palier et le lien « Voir le détail ». Les jours dans le budget forment un compteur cumulatif qui ne descend jamais ; aucun jour consécutif n'est compté. Sur iOS, l'app ne peut pas vérifier le seuil : un jour compte comme tenu si le bouclier du budget n'est pas apparu, et l'utilisateur corrige la semaine d'un geste au bilan. Le réglage « Masquer les chiffres » retire cette ligne.
- **Mon temps d'écran**, sur demande, depuis la carte Défilement et le bilan, jamais depuis l'accueil :
  - aujourd'hui, depuis le début de la journée du budget (le dernier Maghrib, ou minuit en repli) : barres par heure, fenêtres de prière en bandes de fond. Sur Android, le total exact de chaque fenêtre. Sur iOS, la vue commence à l'heure entière qui contient ce début, et ne donne pas de total par fenêtre : iOS compte par heures entières, si bien qu'une fenêtre de 69 minutes serait mesurée sur 2 heures ;
  - les 7 derniers jours sur les apps à risque, avec le budget en trait, et le temps d'écran total en ligne fine, car une partie du temps évité se reporte sur d'autres apps ;
  - la première semaine : « Pas encore assez de jours pour comparer. » ;
  - pied d'écran : « Données de Temps d'écran, visibles seulement ici. Deen4parents ne les lit pas et ne les envoie nulle part. » Sur Android : « Deen4parents les garde sur ton téléphone et ne les envoie nulle part. »
  - Sur iOS, la vue est rendue par l'extension Report : l'app ne voit jamais les chiffres. Le rapport couvre un mois environ ; il ne montre peut-être que les jours qui suivent l'autorisation (non vérifié, à tester au prototype). Si l'extension n'est pas autorisée à temps, un guide vers Réglages, Temps d'écran la remplace (`risques.md`, R1). Si les données du système sont incohérentes (jour vide, total impossible), la vue le dit au lieu d'afficher le chiffre.
  - Les apps et sites choisis dans le module Regard n'y figurent jamais hors de l'espace discret.
- **Nulle part ailleurs** : ni écran « Ton mois », ni widget, ni écran verrouillé, ni cordée, ni carte de partage, ni texte de notification chiffré, ni coffre du compte, même chiffré (section 16.4). Le contrat d'Apple interdit de partager les données d'usage obtenues par Temps d'écran (DPLA, 3.3.3(P)) ; l'information « budget utilisé » en fait partie.

**Limites du téléphone.** Un écran d'aide, « Ajouter une limite du téléphone », donne les étapes pour les limites d'apps d'iOS et le Bien-être numérique d'Android. Aucun lien direct vers ces réglages n'est public : le guide est un pas-à-pas en texte et en captures. Il dit honnêtement que, sur iOS, une limite d'app peut être ignorée d'un geste ; un code Temps d'écran gardé par un proche (mode Confiance, section 5.10) peut l'empêcher, ce qu'Apple ne documente pas clairement (à vérifier au prototype).

**Gratuit.** Le budget et ses vues sont gratuits (section 19).

| ID | Exigence | Test |
|---|---|---|
| EX-BUD-01 | Le budget ne change l'état d'aucune fenêtre ni les trente carreaux. | Utiliser tout le budget pendant une fenêtre : fenêtre toujours en cours, aucun écart, carreaux inchangés. |
| EX-BUD-02 | « Prolonger » reste toujours disponible ; la séance s'ouvre après l'attente de 2 minutes. | Toucher « Prolonger » : rien à 1 min 50 ; séance ouverte à 2 min, de 15 min. |
| EX-BUD-03 | Aucun chiffre de temps d'écran n'apparaît sur l'accueil (hors la ligne fixe du budget choisi), l'écran « Ton mois », le widget, l'écran verrouillé, la cordée, les cartes de partage ni dans une notification. | Revue des écrans et des chaînes. |
| EX-BUD-04 | Aucune donnée de temps d'écran, ni l'information « budget utilisé », ne quitte l'appareil. Le compte n'y change rien (D-20) : seul le budget choisi, qui est un réglage, part chiffré dans le coffre. | Capture du trafic sur 7 jours avec le budget actif. Build de test qui écrit le contenu des blocs du coffre avant chiffrement : aucune minute d'usage, aucun « budget utilisé », aucune fausse alerte. |
| EX-BUD-05 | « Ce chiffre me semble faux » lève le bouclier du budget pour la journée en moins de 2 secondes. | Chronométrer sur un iPhone et un Android. |
| EX-BUD-06 | Sur iOS, l'app ne lit aucune minute d'usage en V1 ; la vue détaillée vient de l'extension Report. | Revue du code : aucun appel à `activityData`. |
| EX-BUD-07 | Les apps et sites du module Regard n'apparaissent pas dans « Mon temps d'écran » hors de l'espace discret. | Choisir un site dans Regard : absent de la vue ouverte depuis l'accueil. |
| EX-BUD-08 | Le bouclier du budget se lève au début de la journée suivante, même si l'app n'a pas été ouverte. | Utiliser le budget, ne plus ouvrir l'app, verrou des prières désactivé pour le test : bouclier du budget levé à Maghrib (ou minuit). |
| EX-BUD-09 | Aucun texte ne parle de budget raté, dépassé ou d'échec. | Grille de vocabulaire en CI. |

### 7.9 Discrétion : rien de visible sur le porno ni l'alcool

Précision du porteur, le 14 décembre 2026, mot pour mot : « On n'est pas obligé de parler de porno ou d'alcool » ; « Ou alors c'est chiffré trouve le bon moyen » **[D-20]**. Ce cahier applique les deux : les données partent chiffrées (section 16.4), et rien de visible hors de l'espace discret ne parle de porno ni d'alcool. La règle vaut depuis ce jour. Les libellés ci-dessous sont proposés, à trancher.

Les modules Alcool et Regard restent dans l'app. Les retirer serait une décision produit, qui n'a pas été prise (à trancher, Q28). Recommandation de la conception : ne pas les retirer, sauf si Apple refuse au titre de la règle 5.1.1(ix) ou de la classification.

**Dans l'app (proposé, à trancher, Q13).**
- **Écran 14.** Les lignes « L'alcool » et « Garder mon regard » deviennent une seule ligne : « Une habitude discrète », avec « 18 ans et plus, derrière Face ID » (EN : « A private habit », « 18+, behind Face ID »). Elle n'apparaît que pour les 18 ans et plus. La toucher demande Face ID, puis ouvre le choix dans l'espace discret.
- **Dans l'espace discret**, chaque module est décrit en clair : la personne doit savoir ce qu'elle choisit. Noms par défaut, que l'on peut changer : « Mon cap » (Regard) et « Mon choix » (Alcool) ; EN « My course », « My choice ». Icônes géométriques, sans verre ni œil.
- **Bouclier** d'une app ou d'un site choisi dans un module discret : « En pause pour l'instant. » (EN : « Paused for now. »).
- **Notifications** locales et neutres ; rien pour l'espace discret par défaut (EX-NOT-02, EX-NOT-03).
- **Widgets, Spotlight, Siri, Centre de contrôle** : jamais un nom de module (à vérifier pour Spotlight et Siri).
- **Sélecteur d'apps** : l'espace discret est masqué avant la capture d'iOS ([Apple](https://developer.apple.com/documentation/uikit/preparing-your-ui-to-run-in-the-background)) ; `FLAG_SECURE` sur ses écrans Android ([Android](https://developer.android.com/security/fraud-prevention/activities)).
- **Lignes d'aide** des modules discrets, hors de l'espace discret (Stop, « Besoin d'aide maintenant ») : le numéro s'affiche avec « Ligne d'aide gratuite et anonyme », sans le nom du service.

**L'écran 16 « Sécurité alcool » reste.** Il protège : il demande un avis médical avant un arrêt brutal. On l'atteint de deux façons, sans que le mot paraisse ailleurs :
1. dans l'espace discret, automatiquement quand on active le module, après le repérage (EX-HAB-01) ;
2. depuis « Besoin d'aide maintenant », par une ligne neutre : « Arrêter d'un coup peut être risqué : lire avant » (EN : « Stopping all at once can be risky: read first »). Elle ouvre l'écran 16 sans compte, sans Face ID, sans réseau (section 17). La sécurité passe d'abord.

Le mot n'apparaît qu'une fois que la personne a choisi d'ouvrir cet écran. **[Relecture : addictologue]**

**Hors de l'app.**

| Endroit | Règle |
|---|---|
| Nom | « Deen4parents » ne nomme aucune habitude (D-4). |
| Sous-titre (App Store) | « Ramadan, prière et écrans » ; EN « Ramadan, prayer and screens » (proposé, à trancher, Q27). |
| Mots-clés | prière, temps d'écran, bloquer des apps, ramadan, habitudes, tabac, concentration. Aucun mot sur le porno ni l'alcool. Coût : l'app ne sortira pas sur une recherche « bloqueur porno » (proposé, à trancher, Q14). |
| Description | Première ligne : « Pour tes propres habitudes, jamais pour surveiller quelqu'un. » En bas, une phrase neutre : « Un espace discret, protégé par Face ID et réservé aux 18 ans et plus, pour les habitudes que tu gardes pour toi. » (EN : « A private space, locked with Face ID and for 18+ only, for the habits you keep to yourself. ») (proposé, à trancher, Q14) |
| Captures | Écrans 01, 02, 05, 09, 10, 11. Jamais l'écran 14 dans sa forme d'avant le 14 décembre 2026, ni l'écran 16, ni l'espace discret ouvert. |
| Achats | « Pass 60 jours » (EN « 60-day Pass »), identifiant `pass_60j` ; plus tard « Accès complet ». Descriptions sans habitude (section 19). |
| Courriels | Expéditeur « Deen4parents ». Objet « Code de connexion ». Texte impersonnel, sans « tu » ni « vous », car il peut s'afficher dans une boîte partagée : « Code de connexion : 482 913. Valable une fois, pendant 15 minutes. Demande inattendue ? Ce message peut être ignoré. » Pas d'image chargée à distance, pas de texte d'aperçu caché, pas de suivi. Aucun courriel ne parle de la clé de secours. Mêmes règles pour « Compte supprimé » et l'avis aux comptes inactifs (section 16.4). |
| Classification | Réponses honnêtes aux questionnaires d'Apple et de Google (section 20). La fiche affichera une mention générique « alcool, tabac ou drogues » : le module Tabac, visible, suffit à l'imposer. Elle ne nomme ni le porno ni un module. On ne l'évite pas sans mentir. |
| Page web de suppression, politique de confidentialité, page « Ce que nous ne faisons pas » | Textes neutres. La politique dit qu'un espace discret existe, sans nommer ses habitudes. **[Relecture : juriste]** |
| Serveur | Aucun mot de la liste ci-dessous dans ce que le serveur peut lire (EX-DIS-04). Aucune preuve de consentement par module (EX-CPT-17). |
| Fichier de configuration public | Le même pour tous, téléchargé sans session : il ne dit rien de la personne. Mais il est public et porte l'annuaire (section 17), donc le nom « Alcool Info Service ». Proposé : des identifiants neutres et les numéros dans le fichier ; les noms des services restent dans l'app (à trancher). |

**Mots surveillés** (liste à valider) : alcool, alcohol, porno, porn, regard, gaze, nudité, nudity, sexe. Dans le code, les deux modules portent des noms internes neutres : `discret_a` (Regard) et `discret_b` (Alcool) (proposé).

**Les notes de revue disent tout.** Apple (règle 2.3.1) et Google (« Deceptive Behavior », [Google](https://support.google.com/googleplay/android-developer/answer/9888077)) interdisent les fonctions cachées. Les notes de revue, que seuls les examinateurs lisent, décrivent en clair les modules Alcool et Regard, le seuil de 18 ans et l'espace discret. Ne pas montrer ces modules en vitrine n'est pas tromper, tant que rien n'est faux. Les taire aux examinateurs le serait.

**Les limites, dites honnêtement.**
- La classification affiche une mention générique « alcool, tabac ou drogues ».
- Le binaire de l'app contient les textes de l'espace discret : qui décompresse l'app peut les lire. Les cacher ferait une fonction cachée (règle 2.3.1) : on ne le fait pas.
- Si l'achat passe par le moyen de paiement de l'organisateur d'une famille Apple ou Google, celui-ci reçoit le reçu « Deen4parents, Pass 60 jours » ([Apple](https://support.apple.com/en-ie/108774)). Le nom reste neutre.
- L'expéditeur « Deen4parents » se voit dans une boîte partagée : il dit qu'un compte existe, rien de plus.
- Google Play demande que toutes les fonctions soient « clear and documented in your store listing » ([Google](https://support.google.com/googleplay/android-developer/answer/9888077)). Si la phrase neutre ne suffit pas, il faudra nommer ces habitudes une fois, en mots sobres, dans la description complète : décision du porteur.

| ID | Exigence | Test |
|---|---|---|
| EX-DIS-01 | Aucun texte public ne nomme le porno ni l'alcool : nom, sous-titre, mots-clés, description, captures, notes de version, site, politique de confidentialité, page « Ce que nous ne faisons pas », page de suppression, page et PDF du cadre de l'Aïd. Seule reste la mention générique de la classification, imposée par les stores. | Recherche automatique des mots surveillés dans les fichiers des fiches et du site, en CI ; revue des captures avant chaque soumission. |
| EX-DIS-02 | Les achats ont un nom, un identifiant et une description neutres. | Revue des fiches d'achat dans App Store Connect et la console Play : aucun mot surveillé. |
| EX-DIS-03 | Les courriels du compte sont neutres et impersonnels : ni « tu » ni « vous », aucune habitude, aucun module, aucune prière nommés ; ni image chargée à distance, ni suivi des ouvertures et des clics ; aucun ne parle de la clé de secours. | Revue des modèles. Ouverture d'un courriel de test : aucune requête vers un serveur d'images ou de suivi. |
| EX-DIS-04 | Aucun mot surveillé dans ce que le serveur ou le système peut lire : tables, colonnes, valeurs, chemins d'API, fonctions, identifiants de produits, liens profonds, identifiants d'extensions et de groupes d'apps, catégories de notifications, modèles de courriels, fichiers des fiches. | Test en CI qui cherche les mots surveillés dans ces fichiers et fait échouer le build. |
| EX-DIS-05 | Hors de l'espace discret, les lignes d'aide des modules discrets s'affichent avec un libellé neutre, sans le nom du service. | Activer le module Alcool, lancer un Stop, choisir « Toujours là » : le numéro porte « Ligne d'aide gratuite et anonyme ». |
| EX-DIS-06 | Depuis « Besoin d'aide maintenant », une ligne neutre ouvre l'écran 16 en un geste, sans compte, sans Face ID et sans réseau. | Mode avion, déconnecté, espace discret jamais ouvert : la ligne ouvre l'écran 16. |
| EX-DIS-07 | L'espace discret est masqué dans le sélecteur d'apps et protégé contre les captures ; widgets, Spotlight, Siri et Centre de contrôle ne montrent jamais un nom de module. | Ouvrir l'espace discret, passer au sélecteur d'apps : aperçu masqué. Capture d'écran sur Android : refusée. Recherche Spotlight du nom d'un module : aucun résultat. |
| EX-DIS-08 | Les notes de revue d'Apple et de Google décrivent en clair les modules discrets, le seuil de 18 ans et l'espace discret. | Revue des notes avant chaque soumission. |

## 8. Après un écart (écran 04)

La séquence dure moins d'une minute :

1. **Déclarer.** Deux gestes : bouton « J'ai fait un écart » de l'accueil, puis l'habitude concernée si plusieurs sont actives. Aucun texte n'est obligatoire.
2. **Message fixe.**
   - Écran 04 : « La fenêtre d'Asr est passée. Celle de Maghrib a commencé à 18 h 17 et ouvre un nouveau carreau. Les 43 fenêtres que tu as tenues ce mois-ci restent tenues : un écart n'efface rien. Tiens celle-ci, et la fenêtre d'Asr recevra un filet d'or. »
   - Si l'écart est déclaré pendant la fenêtre en cours, le message dit : « Cette fenêtre est en terre. La prochaine commence à [heure]. »
3. **Vérification de sécurité.** « Comment te sens-tu, là ? » propose trois réponses : Ça va, Lourd, Très mal. « Très mal » ouvre l'écran d'aide (section 17).
4. **Le geste de retour.** « Préparer la fenêtre de Maghrib » ouvre un plan si-alors prérempli. Pour le module Regard, un texte validé rappelle que la prière reste la porte de retour. **[Relecture : référent religieux]**
5. **Une question d'apprentissage, plus tard, pas à chaud.** Le lendemain, dans la leçon : « Où étais-tu, que ressentais-tu ? » La réponse nourrit le plan de la fenêtre à risque.

**Interdits** :
- écran rouge ;
- animation de rupture ;
- rappel du nombre de jours ou de fenêtres perdus ;
- notification à un tiers ;
- message sur la gravité religieuse de l'acte ;
- « tu as craqué », « rechute », « échec ».

## 9. Le parcours de 90 jours

### 9.1 Phases

| Phase | Jours | Objectif | Ce qui change dans l'app |
|---|---|---|---|
| 0. Préparer | de l'installation à J−1 (idéal : J−10) | Arriver à J1 avec un plan. | Choix des habitudes, ligne de base sur trois jours, deux plans si-alors, un WOOP, deux scènes futures (matin de l'Aïd, dans trois mois), réglage du verrou, invitation de la cordée, dépistage alcool. Une action réelle par jour : tenir une seule fenêtre. Une installation pendant le Ramadan réduit la phase 0 à une séance de 5 minutes. |
| 1. Stabiliser | J1 à J10 | Rendre le geste automatique. | Leçons 1 à 10. Stop à froid les jours 1 à 3. |
| 2. Traverser le creux | J11 à J20 | Tenir quand la nouveauté s'use et que la fatigue monte. | Leçons plus courtes, notifications réduites, effort sur la nuit, révision des plans, deuxième WOOP à J14. |
| 3. Ancrer | J21 à J30 | Préparer l'après pendant que la motivation est forte. | Plan Chawwal, plan « si ça repart », réglage des blocages de l'après-Aïd **avant** l'Aïd, bilan cumulé. |
| Semaine de l'Aïd | du jour de l'Aïd à six jours après (J31 à J37 si le Ramadan compte 30 jours, J30 à J36 s'il en compte 29) | Fêter sans tout lâcher. | Objectif de 5 fenêtres sur 5 avec deux fenêtres de réserve, verrou maintenu, une notification par jour au plus. Le lendemain de l'Aïd est présenté comme le jour 1 de la suite. |
| Chawwal | J32 à J60 | Installer. | Une leçon par semaine, un bilan et un WOOP hebdomadaires, rappels des leçons à J+3, J+7, J+14 et J+30 après l'Aïd. Les six jours de jeûne de Chawwal sont proposés comme repère, pour qui les pratique. |
| Consolidation | J61 à J90 | Maintenir. | Bilan toutes les deux semaines, auto-évaluation de l'automaticité (« je le fais sans y penser », de 1 à 5). À J90, choix entre un entretien léger (verrou et bilan mensuel) et un nouveau cycle. |

### 9.2 Les leçons

**Format.** Deux minutes (écran 12) :
1. une question de rappel sur une leçon précédente, à partir de J2 ;
2. une idée ;
3. un mot arabe et son sens, tiré du corpus ;
4. une phrase à transmettre au binôme ;
5. une action pour la fenêtre suivante.

Les leçons sont rédigées par l'équipe, relues, et figées avant la soumission. Aucune n'est générée à la volée.

**Les 30 leçons du Ramadan :**

| J | Titre | J | Titre | J | Titre |
|---|---|---|---|---|---|
| 1 | Cinq départs par jour | 11 | Le creux du milieu | 21 | Le plus aimé est le plus régulier |
| 2 | Ce qu'est une habitude, et pourquoi « 21 jours » est un mythe | 12 | L'envie monte, puis redescend | 22 | Ce qui disparaît à l'Aïd, ce qui reste |
| 3 | Repérer tes déclencheurs | 13 | La nuit, la fenêtre la plus fragile | 23 | Choisir ce que tu gardes |
| 4 | S'entraîner au Stop à froid | 14 | Souhait, résultat, obstacle, plan | 24 | Le plan Chawwal |
| 5 | La friction : rendre le geste plus difficile | 15 | Ce que font les vidéos courtes à ton intention | 25 | Si ça repart : l'heure, le jour, la personne |
| 6 | Dormir pendant le Ramadan | 16 | L'ennui n'est pas un ennemi | 26 | Régler ton téléphone pour l'après |
| 7 | Un écart n'efface rien | 17 | Les autres : demander de l'aide | 27 | Dans trois mois |
| 8 | Si… alors | 18 | Honte et culpabilité : l'acte, pas la personne | 28 | Fêter sans tout lâcher |
| 9 | Remplacer plutôt que supprimer | 19 | Enseigner pour retenir | 29 | Ce que disent tes fenêtres |
| 10 | Bilan des dix premiers jours | 20 | Révision | 30 | Jour 1 de la suite |

Si le Ramadan compte 29 jours, le jour où s'affiche la leçon 30 reste à fixer par le décideur.

**Ce que les leçons peuvent dire.**
- « Fondé sur des techniques étudiées : friction avec option de renoncer, plans si-alors, auto-suivi, rappel espacé. »
- « Les effets attendus sont modestes et dépendent de la régularité. »
- « Un écart ne remet pas tout à zéro. »
- « Le Ramadan lance le changement ; les deux mois suivants l'installent. »

**Ce qu'elles ne disent jamais.**
- « 21 jours », « 30 jours pour changer de vie » ;
- « recâbler le cerveau », « détox de dopamine », « reboot » ;
- « prouvé scientifiquement contre l'addiction ».

### 9.3 Outils d'écriture

| Outil | Format |
|---|---|
| Plan si-alors | Deux listes déroulantes, déclencheur et action, avec une saisie libre possible. Trois plans actifs au plus. |
| WOOP | Quatre champs courts : souhait, meilleur résultat, obstacle intérieur, plan. Disponible à J−5, J14, puis chaque semaine en Chawwal. |
| Scène future | Texte libre ou note vocale de 60 secondes au plus, stockée sur l'appareil. Rejouée sur demande dans Stop, étape 2. Depuis D-20, le texte part aussi, chiffré, dans le coffre du compte ; la note vocale reste sur l'appareil en V1 (section 16.4 ; proposé, à trancher, Q5). |
| Plan Chawwal | Trois plans si-alors pour : le matin de l'Aïd, la première soirée libre, le premier écart. |
| Phrase de valeurs | Une phrase écrite à froid, reprise dans le Stop. |

### 9.4 Bilans

- **Bilan hebdomadaire**, chaque vendredi après Jumu'a ou à l'heure choisie : fenêtres tenues, reprises, fenêtre la plus fragile (« La nuit est ta fenêtre la plus fragile : 6 sur 10 »), une suggestion.
- **Budget du jour**, s'il est actif : une ligne dans le bilan du vendredi, la proposition de palier et le lien vers « Mon temps d'écran » (section 7.8).
- **Muhasaba du soir** : facultative, trois questions, inspirée de la parole de 'Umar et présentée comme telle (pas comme un hadith).
- Aucun bilan ne compare l'utilisateur à d'autres personnes.

## 10. La cordée et le binôme

### 10.1 La cordée (écran 11)

- **Composition.** Elle réunit de **5 à 12 personnes**, sur invitation par lien.
  - Depuis D-20, une personne invitée installe l'app, répond à la question d'âge et crée son compte avant de rejoindre la cordée. Ce parcours est à dessiner. La clé de la cordée reste dans le lien, comme plus bas.
  - Elle ne s'active qu'à partir de 5 membres : « Actif : il fallait 5 membres, vous êtes 6. » Dans un groupe plus petit, un total suffirait à deviner qui n'a pas tenu.
  - Chaque membre choisit un pseudonyme, et seules les initiales s'affichent.
  - Le pseudonyme et les réponses circulent **chiffrés de bout en bout**. La clé de la cordée voyage dans le lien d'invitation, dans la partie que le navigateur n'envoie pas au serveur. Le serveur ne stocke que des messages chiffrés, rattachés à un jeton aléatoire propre à la cordée, jamais à un appareil ou à une personne. Ce sont les téléphones des membres qui comptent les réponses (voir `architecture.md`).
  - Le compte ne change pas ce canal (D-20). Les requêtes de la cordée ne portent ni jeton de session ni identifiant de compte, et les tables de la cordée n'en contiennent aucun (EX-CPT-19). Seules les clés des cordées rejointes sont gardées dans le coffre chiffré du compte, pour les retrouver sur un nouveau téléphone (section 16.4).
- **Widget de la cordée.** Un widget d'écran d'accueil affiche « 5 sur 6 ont tenu la nuit » et l'engagement du soir. C'est le geste montrable du produit, sur le modèle de Locket. Le widget n'affiche ni les initiales, ni l'habitude de l'utilisateur.
  - Rejoindre une cordée demande une case de consentement non précochée.
- **Engagement.** La cordée tient **un engagement commun**, choisi parmi des modèles qui portent seulement sur le téléphone :
  - « Après tarawih, pas de réseaux jusqu'au suhoor. »
  - « Pas de téléphone à table pendant l'iftar. »
  - « Le téléphone dort hors de la chambre. »

  Jamais sur l'alcool, le regard, le tabac ou la prière.
- **Ce que voit la cordée.**
  - Seulement le **nombre** de membres qui ont tenu l'engagement : « 5 sur 6 ont tenu la nuit dernière ».
  - Jamais qui.
  - Jamais ce que chacun combat par ailleurs.
- **Encourager** envoie à tous un message fixe, choisi dans une liste : « Courage pour ce soir », « On tient ensemble ». La V1 n'a ni discussion libre ni photo.
- **Quitter la cordée** efface l'appartenance sur le téléphone tout de suite, sur le serveur sous 24 heures, et dans le coffre du compte au prochain envoi.
- **Fin de la cordée.** Elle s'efface 30 jours après la fin de Chawwal, ou plus tôt si le dernier membre la quitte.

### 10.2 Le binôme

Une personne de confiance, hors de l'app. L'app ne lui envoie rien d'elle-même.

- Les boutons « Écrire à Sara » (écran 12) et « Écrire à mon binôme » (Stop) ouvrent la feuille de partage du système avec un texte prérempli.
- L'utilisateur choisit l'app de messagerie et peut modifier le texte avant l'envoi.

### 10.3 Exigences

| ID | Exigence | Test |
|---|---|---|
| EX-CER-01 | Une cordée de moins de 5 membres n'affiche aucun résultat. | Cordée de 4 : l'écran indique « il faut 5 membres ». |
| EX-CER-02 | Le serveur ne reçoit que des messages chiffrés, accompagnés d'un jeton aléatoire propre à la cordée (sans lien avec l'appareil ni avec la personne), et ne détient jamais la clé de la cordée. | Capture du trafic réseau pendant une semaine de test ; revue du schéma de la base ; tentative de lecture des messages depuis le serveur : impossible. Depuis D-20 : aucune requête de la cordée ne porte de jeton de session ni d'identifiant de compte (EX-CPT-19). |
| EX-CER-05 | Rejoindre une cordée exige une case de consentement non précochée ; quitter se fait en 2 gestes ; les messages du membre sont purgés du serveur sous 24 heures. | Test de l'interface et vérification côté serveur. |
| EX-CER-03 | L'interface n'indique jamais quel membre a tenu ou non l'engagement. | Revue de l'écran 11 et de ses états. |
| EX-CER-04 | Les engagements de cordée ne portent que sur le téléphone. | La liste des modèles ne contient aucune autre habitude. |

## 11. Partager

Toutes les images sont générées **sur l'appareil** et partagées par la feuille de partage du système. Le principe vient de la notion de sitr : on partage une **invitation**, jamais une confession ni un score de piété.

| Carte | Contenu | Interdit |
|---|---|---|
| **Carte de l'Aïd** (écran 10) | Format 9:16. « Mon Ramadan 1448 », nombre de fenêtres tenues, carreaux du mois où seules les fenêtres tenues sont colorées, nom de l'app, « Cinq départs par jour ». | Reprises, fenêtres en terre, dispenses, noms d'habitudes, nombre d'écarts. |
| **Carte d'invitation** | « Rejoins ma cordée pour le Ramadan », engagement choisi, lien d'invitation. | Toute donnée personnelle. |
| **Carte de leçon** | Un mot arabe, son sens, une phrase de la leçon. | Citation religieuse hors corpus. |

Aucune carte n'existe pour les modules Alcool et Regard, ni pour la prière.

Les carreaux suivent chaque mois hégirien (section 4.11), mais seule la carte de l'Aïd se partage en V1 : aucun autre mois n'a de carte **[D-19]**. Le Ramadan est clos au Maghrib qui ouvre Chawwal, la veille au soir de l'Aïd ; l'endroit d'où s'ouvre ensuite la carte de l'Aïd reste à fixer par le décideur.

| ID | Exigence | Test |
|---|---|---|
| EX-PAR-01 | Sur la carte de l'Aïd, toute fenêtre non tenue a le même rendu, quelle que soit sa raison. | Générer la carte pour un mois comprenant écarts, reprises et dispenses : seules deux apparences de fenêtre existent. |
| EX-PAR-02 | La génération d'une carte n'émet aucune requête réseau. | Mode avion : la carte se génère et la feuille de partage s'ouvre. |
| EX-PAR-03 | En V1, aucun mois autre que le Ramadan n'a de carte de partage. | Revue de « Ton mois » hors Ramadan et des mois clos autres que le Ramadan dans « Mes mois » : aucun bouton de partage. |

### 11.1 Cadre de l'Aïd à imprimer [D-21]

**Décision du 14 décembre 2026 : « Cadre à imprimer seulement » [D-21].** Le porteur a demandé : « Mais est-ce qu'à la fin du mois ils peuvent imprimer une œuvre commune ? ». Il a choisi une page à imprimer, où l'on assemble à la main la carte de l'Aïd de l'adulte et celles des enfants. Aucune version intégrée, ni pour l'Aïd 2027, ni prévue ensuite. Aucun échange de données entre Deen4parents et Deen4kids. Rien ne change dans Deen4kids. Les options « Cadre 2027, puis intégré » (recommandée par l'agent) et « Pas d'œuvre commune » sont écartées.

**Statut.** Le principe est décidé. Tout le reste de cette section est **proposé, à trancher** avant le 15 janvier (`decisions.md`, D-21, points 1 à 14).

Le cadre de l'Aïd est une page à imprimer. On y colle à la main sa carte de l'Aïd, les cartes des enfants faites avec Deen4kids, celles de proches, des dessins ou des photos. C'est une option, jamais une étape.

- Un PDF fixe, le même pour tout le monde, sur `deen4parents.app/cadre` (en anglais `/frame`). L'app ne le fabrique pas et ne l'imprime pas.
- Trois pages en paysage, en A4 et en Lettre US : page 1, le titre et deux places ; page 2, deux places ; page 3, « Comment faire ».
- Une place mesure 110 × 160 mm. Elle reçoit un tirage photo 10 × 15 cm d'une carte, image entière. Plus de cartes : une page 2 par paire, et les pages forment une frise.
- Aucune place n'a d'étiquette. Aucun prénom n'entre dans l'app : on l'écrit à la main.
- Aucun lien technique avec Deen4kids, et rien ne change dans Deen4kids. La page nomme Deen4kids, sans lien cliquable.
- Seule entrée dans l'app : le bouton texte « Cadre de l'Aïd à imprimer », sur l'écran 10, sous le bouton de partage.
- Mise en page et dessin : `charte.md`, section 9.1 ; planche 19. Textes : plus bas.

**Ce qui est exclu.**
- L'app ne compose aucune image, ne fabrique aucun PDF et n'appelle aucune fonction d'impression pour le cadre.
- Rien ne passe entre Deen4parents et Deen4kids : ni identifiant, ni lien profond, ni QR code, ni import d'image, ni service commun (EX-CPT-20 ; `AGENTS.md` 4.2).
- Aucune donnée d'enfant dans Deen4parents : ni champ, ni prénom, ni âge.
- Aucune étape imposée : ni notification, ni étape d'accueil, ni rappel, ni pastille.
- Aucun achat : le cadre est gratuit, comme la carte (section 19).
- Aucune donnée nouvelle, aucune requête réseau de l'app, aucune permission nouvelle. L'inventaire (section 16.2) ne change pas.

**Pourquoi un tirage photo 10 × 15 cm.** Sans code, l'app ne règle pas la taille d'impression. La carte de l'Aïd est en 9:16 : imprimée « ajustée à la page » sur A4, elle mesure environ 160 × 285 mm et n'entre dans aucune place. Le 10 × 15 cm, ou 4 × 6 in, est le format photo le plus courant ([PetaPixel](https://petapixel.com/how-big-is-a-4x6-photo/) ; [Wikipédia](https://en.wikipedia.org/wiki/Photo_print_sizes)), sur une imprimante ou à une borne en magasin. Tirée en 10 × 15 cm, image entière, la carte de Deen4parents mesure 84,4 × 150 mm, avec une bande blanche de chaque côté, et elle se lit encore. Le piège est le recadrage : en mode « remplir », une borne coupe environ 14 mm en haut et en bas, et le titre et le pied disparaissent. D'où la consigne « image entière, sans recadrage ». Le format de la carte de Deen4kids n'est écrit nulle part : la place est une taille maximale, pas la forme d'une carte précise (questions à l'équipe de Deen4kids, plus bas).

**Dans l'app, écran 10.**
- **Où** : sous le bouton « Partager ma carte », le bouton texte « Cadre de l'Aïd à imprimer », puis deux textes secondaires. Composants existants seulement (`charte.md`, section 5).
- **Quand** : dès que la carte existe, au Maghrib qui ouvre Chawwal. Le bouton suit la carte là où elle s'ouvrira ensuite (question ouverte plus haut ; D-19).
- **Geste** : le bouton ouvre le navigateur du système (`Link` ou `openURL` en SwiftUI ; `Intent.ACTION_VIEW` sur Android). Aucune vue web dans l'app. L'adresse est fixe et suit la langue de l'app : `https://deen4parents.app/cadre` ou `https://deen4parents.app/frame`. Ni paramètre, ni identifiant, ni `#`.
- **Nulle part ailleurs** : ni l'accueil, ni une notification, ni un rappel, ni « Mes mois », ni un écran d'achat.
- **Hors ligne** : la carte se génère et se partage comme avant (EX-PAR-02). L'adresse reste écrite en clair, pour la taper plus tard, par exemple sur un ordinateur. Le navigateur affiche sa propre erreur ; l'app n'affiche aucune erreur et ne met rien en attente.
- **Sans compte, sans session** : le bouton marche aussi si le socle part sans compte (D-20, question 10).
- Les textes de l'écran 10 ne parlent ni d'enfant ni de famille : la personne n'a pas forcément d'enfant.

| Rôle | FR | EN |
|---|---|---|
| Bouton texte | Cadre de l'Aïd à imprimer | Printable Eid frame |
| Texte secondaire | Pour coller ta carte à côté d'autres cartes, de photos ou de dessins. | To glue your card next to other cards, photos or drawings. |
| Texte secondaire (adresse) | deen4parents.app/cadre | deen4parents.app/frame |
| Indication VoiceOver et TalkBack | Ouvre une page web. | Opens a web page. |
| Titre de l'écran (absent jusqu'ici, à valider avec la planche 19) | Carte de l'Aïd | Eid card |
| Bouton principal (absent jusqu'ici, à valider avec la planche 19) | Partager ma carte | Share my card |

**Le PDF.** Page 1, colonne du titre : « Notre », « Ramadan », « 1448 », « Aïd al-Fitr » (EN « Our », « Ramadan », « 1448 », « Eid al-Fitr »). Sous chaque place des pages 1 et 2 : une ligne, sans mot. Page 2 : aucun texte. Page 3 :

| Élément | FR | EN |
|---|---|---|
| Titre | Comment faire | How to |
| Étape 1 | Imprime la page 1 en taille réelle (100 %), en paysage. | Print page 1 at actual size (100%), in landscape. |
| Étape 2 | Pour chaque paire de cartes en plus, imprime une page 2. | For every two extra cards, print one page 2. |
| Étape 3 | Imprime chaque carte en photo 10 × 15 cm, image entière, sans recadrage : sur ton imprimante ou à une borne photo en magasin. | Print each card as a 4 × 6 in (10 × 15 cm) photo, whole picture, no cropping: on your printer or at a photo kiosk in a store. |
| Étape 4 | Colle une carte par place, dans l'ordre que tu veux. | Glue one card in each space, in any order. |
| Étape 5 | Écris un prénom sous chaque carte, si tu veux. | Write a name under each card, if you like. |
| Étape 6 | Pour une seule longue frise, coupe les bords blancs le long des petits traits. Puis assemble les pages bord à bord, avec du ruban adhésif au dos. | For one long frieze, trim the white edges along the small marks. Then join the pages edge to edge, with tape on the back. |
| Intertitre | Bon à savoir | Good to know |
| Mention 1 | Une place peut rester vide, ou recevoir un dessin, une photo de l'Aïd ou un mot. | A space can stay empty, or hold a drawing, an Eid photo or a note. |
| Mention 2 | Ta carte Deen4parents : enregistre-la en image depuis le bouton de partage, puis imprime-la en 10 × 15 cm. | Your Deen4parents card: save it as an image from the share button, then print it as a 4 × 6 in photo. |
| Mention 3 | Les cartes de l'Aïd des enfants s'impriment depuis Deen4kids. Les deux apps restent séparées : rien ne passe de l'une à l'autre. | Children's Eid cards are printed from Deen4kids. The two apps stay separate: nothing passes from one to the other. |
| Mention 4 | Une carte ne sort qu'en pleine page ? Sur un ordinateur, réduis-la avec le réglage « Échelle ». Sur un téléphone, fais une capture d'écran de la carte, recadre-la, puis imprime-la en 10 × 15 cm. | A card only prints full page? On a computer, shrink it with the Scale setting. On a phone, take a screenshot of the card, crop it, then print it as a 4 × 6 in photo. |
| Mention 5 | Une fois les cartes collées, le cadre porte des prénoms. Garde-le à la maison, hors des réseaux sociaux. Pour les cartes des enfants, évite les services de tirage en ligne. | Once the cards are glued on, the frame shows first names. Keep it at home, off social media. For the children's cards, avoid online photo services. |
| Pied | Deen4parents · deen4parents.app/cadre | Deen4parents · deen4parents.app/frame |

Si l'écran M5 de Deen4kids n'est pas en ligne le 27 février, la mention 3 devient : « Les cartes des enfants peuvent être des dessins faits pour l'Aïd. » (EN « Children's cards can be drawings made for Eid. »). Le PDF et la page se refont sans mise à jour de l'app.

| Élément | FR | EN |
|---|---|---|
| Fichier A4 | cadre-aid-1448-a4.pdf | eid-frame-1448-a4.pdf |
| Fichier Lettre US | cadre-aid-1448-lettre.pdf | eid-frame-1448-letter.pdf |
| Titre du PDF | Cadre de l'Aïd 1448 | Eid frame 1448 |
| Langue du PDF | fr | en |
| Créateur | Deen4parents | Deen4parents |
| Auteur | aucun | none |

**La page web** (`deen4parents.app/cadre`, `deen4parents.app/frame`). Publique : ni connexion, ni formulaire, ni adresse e-mail. Domaine de Deen4parents seulement : aucune police, aucun script, aucune mesure d'audience d'un tiers, aucun cookie, aucun lien cliquable vers Deen4kids. En ligne au plus tard le samedi 27 février 2027 (J20), sans mise en avant avant la vague des cartes (`lancement.md`, S14).

| Élément | FR | EN |
|---|---|---|
| Titre de l'onglet | Le cadre de l'Aïd · Deen4parents | The Eid frame · Deen4parents |
| Titre | Le cadre de l'Aïd | The Eid frame |
| Chapeau | Une page à imprimer pour réunir les cartes de l'Aïd de la famille : la tienne, faite avec Deen4parents, celles des enfants, faites avec Deen4kids, ou celles de tes proches. Tu colles les cartes et tu écris les prénoms à la main. | A page to print that brings your family's Eid cards together: yours, made with Deen4parents, the children's, made with Deen4kids, or those of people close to you. You glue the cards on and write the names by hand. |
| Phrase | Le fichier est le même pour tout le monde. Il ne contient aucune donnée. Aucun compte n'est demandé. | The file is the same for everyone. It holds no data. No account is needed. |
| Premier bouton | Télécharger le cadre · A4 (PDF, 3 pages) | Download the frame · US Letter (PDF, 3 pages) |
| Second bouton | Télécharger le cadre · Lettre US (PDF, 3 pages) | Download the frame · A4 (PDF, 3 pages) |
| Aide au choix | A4 : la plupart des pays. Lettre US : États-Unis, Canada, Mexique. | US Letter: United States, Canada, Mexico. A4: most other countries. |
| Intertitre | Ce qu'il te faut | What you need |
| Liste, 1 | La page 1 imprimée en taille réelle (100 %), et une page 2 pour chaque paire de cartes en plus. | Page 1 printed at actual size (100%), plus one page 2 for every two extra cards. |
| Liste, 2 | Un tirage photo 10 × 15 cm de chaque carte, image entière, sans recadrage. | A 4 × 6 in (10 × 15 cm) photo print of each card, whole picture, no cropping. |
| Liste, 3 | De la colle en bâton, et du ruban adhésif pour assembler les pages. | A glue stick, and tape to join the pages. |
| Mesure | Chaque place mesure 11 × 16 cm. Elle reçoit aussi une carte A6. | Each space is 110 × 160 mm (4.3 × 6.3 in). It also takes an A6 card. |
| Intertitre | Comment faire | How to |
| Étapes | les étapes 1 à 6 de la page 3, mot pour mot | steps 1 to 6 of page 3, word for word |
| Intertitre | Bon à savoir | Good to know |
| Mentions | les mentions 1 à 5 de la page 3, mot pour mot | notes 1 to 5 of page 3, word for word |
| Image | aperçu de la page 1, places vides, sans prénom ; texte de remplacement « Aperçu de la page 1 : un titre et deux places vides. » | preview of page 1, empty spaces, no names; alt text "Preview of page 1: a title and two empty spaces." |

L'ordre des boutons suit la langue : A4 d'abord en français, Lettre US d'abord en anglais. Si le rang 8 de l'ordre de coupe est coupé (pas de carte de l'Aïd cette année ; `risques.md`, R7), la page reste en ligne et le chapeau perd « la tienne, faite avec Deen4parents, » ; « tes proches » devient « proches » : « … celles des enfants, faites avec Deen4kids, ou celles de proches. ». En anglais, « yours, made with Deen4parents, » disparaît.

**Questions à l'équipe de Deen4kids** (`decisions.md`, D-21, point 13). Des informations seulement : la décision exclut tout changement dans Deen4kids. À envoyer cette semaine, réponse avant le 15 janvier.
1. Quand on touche « Imprimer la carte », ou qu'on ouvre le PDF du kit imprimable, quelle est la taille de la carte imprimée, en mm, sur A4 et sur Lettre US ? En hauteur ou en largeur ? Combien de cartes par feuille ?
2. La carte a-t-elle un fond jusqu'au bord, une marge blanche, des traits de coupe ? Quelles couleurs ?
3. Que porte exactement la carte imprimée (titre, prénom, « a grandi en … », « Aïd moubarak », « Famille [Nom] », logo) ? Où sont le prénom et la qualité, la zone à ne jamais couper ?
4. Peut-on enregistrer la carte comme image ? « Montrer à [prénom] » affiche-t-il la carte seule, en plein écran ?
5. L'écran M5 sera-t-il en ligne à l'Aïd 2027, en 1.0 ou en 1.1 (repli AR-19 de Deen4kids) ? Deen4kids est-elle une app web ou une app Flutter à l'Aïd (`architecture.md`, sections 4.2 et 15.10) ? L'impression marche-t-elle depuis un iPhone ?
6. Le format de la carte est-il figé au gel du 14 janvier ?

Si la carte de Deen4kids est en largeur et plus large que 110 mm : une « page 2 bis » en hauteur, avec deux places de 160 × 110 mm (proposé, seulement si la réponse l'exige). Si M5 n'est pas en ligne, la mention 3 change (plus haut).

| ID | Exigence | Test |
|---|---|---|
| EX-PAR-04 | Le cadre de l'Aïd est un PDF fixe, le même pour tout le monde. Il ne contient aucune donnée de personne, aucun champ à remplir, aucun script, aucun fichier joint et aucun lien cliquable. | En CI, sur les 4 fichiers : `qpdf --qdf`, puis recherche de `/AcroForm`, `/JavaScript`, `/JS`, `/OpenAction`, `/AA`, `/URI`, `/Launch`, `/EmbeddedFile` : aucun résultat. L'empreinte SHA-256 du fichier servi est celle du fichier validé. |
| EX-PAR-05 | L'app ne fabrique, n'imprime ni ne garde le cadre. Sur l'écran 10, un bouton texte ouvre dans le navigateur du système une adresse fixe, selon la langue de l'app, sans paramètre ni identifiant. Aucune vue web dans l'app. | Revue du code de l'écran 10 : aucun appel d'impression ni de PDF (`UIPrintInteractionController`, `UIGraphicsPDFRenderer`, `PDFKit`, `PrintManager`, `PrintHelper`, `PdfDocument`), aucune `WKWebView` ni `WebView`. Deux comptes différents ouvrent exactement la même adresse, sans `?` ni `#`. Capture du trafic de l'app pendant le geste : aucune requête. |
| EX-PAR-06 | Hors ligne, sans session ou sans compte, l'écran 10 reste entier : la carte, le partage et l'adresse du cadre, écrite en clair. L'app n'affiche aucune erreur liée au cadre et ne met rien en attente. | Mode avion : la carte se génère et se partage, l'adresse se lit, le bouton ouvre le navigateur, qui seul signale l'absence de réseau. Même test avec une session expirée, puis avec un build sans compte (D-20, question 10). |
| EX-PAR-07 | Le cadre est une option. Sa seule entrée dans l'app est l'écran 10, quand la carte existe. Aucune notification, étape d'accueil, rappel, pastille ni écran d'achat n'y renvoie. Hors du PDF et de sa page web, aucun texte ne suppose que la personne a des enfants. | Recherche des clés de chaînes du cadre : seul l'écran 10 les emploie. Revue des notifications et de l'accueil. Les chaînes de l'écran 10 ne contiennent ni « enfant » ni « famille ». Avant la clôture du Ramadan : aucun bouton. |
| EX-PAR-08 | Les textes du PDF et de sa page web passent la même grille que l'app : termes interdits (EX-CNF-01), mots surveillés (section 7.9), mots de Deen4kids, ni « foyer » ni « Famille+ », aucun « ! ». Seul le nom de marque « Deen4kids » est permis, sans lien. | En CI, le texte des 4 PDF (`pdftotext`) et celui des pages `cadre` et `frame` entrent dans la recherche automatique : aucun résultat. |
| EX-PAR-09 | Le cadre ne porte ni compteur, ni carreau, ni couleur de fenêtre, ni case à cocher, ni classement. Toutes ses places ont la même taille et aucune étiquette. Ses couleurs sont Blanc, Encre, Encre douce et Trait. | Extraction des couleurs des 4 PDF : aucune hors de la liste. Tailles des places égales à 0,5 mm près. Revue de la planche 19 et des PDF. |
| EX-PAR-10 | Imprimée à 100 % sur A4 et sur Lettre US, en paysage, chaque place mesure 110 × 160 mm, à 1 mm près. Une photo 10 × 15 cm y tient encore si l'impression réduit la page jusqu'à 95 %. | Impression des 4 fichiers à 100 %, puis « ajustée à la page », sur une jet d'encre et une laser ; mesure à la règle ; pose d'un tirage 10 × 15 cm de la planche 10 et d'une carte A6. Même test depuis un iPhone et un Android. |
| EX-PAR-11 | La page du cadre est servie par le domaine de Deen4parents, sans compte, sans cookie et sans rien charger d'un tiers. Elle ne propose aucun achat ni don. Le PDF incorpore ses polices. | Capture réseau à l'ouverture de la page : un seul domaine, aucun `Set-Cookie`. `pdffonts` : toutes les polices incorporées. Revue de la page. |
| EX-PAR-12 | Le bouton a un libellé, l'indication « Ouvre une page web » et une zone tactile de 44 points. Le PDF contient du vrai texte, un titre et une langue, et aucun texte sous 9 pt. | VoiceOver et TalkBack sur l'écran 10. `pdfinfo` montre le titre ; le catalogue du PDF porte `/Lang` ; `pdftotext` extrait le texte. Tailles relevées dans la source. |

## 12. Les écrans

Les planches validées sont dans `design/`, en 390 × 844 points. Les textes ci-dessous sont ceux des planches. La navigation compte quatre onglets : **Aujourd'hui, Mon mois, Cordée, Moi**.

### 12.1 Écrans dessinés

| N° | Écran | Contenu et actions | Règles |
|---|---|---|---|
| 01 | Accueil, fenêtre en cours | Mois hégirien en cours et jour (« Ramadan, jour 12 »), date, ville. Carreau du jour avec la fenêtre en cours : à Asr, il porte déjà la soirée de la veille (section 4.11). Prochaine prière et iftar. État du verrou. « 4 fenêtres tenues depuis hier soir, 43 depuis le début du mois. » Bouton Stop. Leçon du jour. Résumé de la cordée. | 4, 5, 6, 9, 10 |
| 02 | Stop, étape 1 | Respiration, décompte, rappel des apps en pause et de la durée, bouton « Étape suivante ». | 6.3 |
| 03 | Stop, étape 3 | Quatre gestes au choix, motif à tracer, minuterie, « Toujours là » et « C'est passé ». | 6.3 |
| 04 | Après un écart | Deux carreaux : celui du jour qui se ferme, avec la fenêtre d'Asr en terre, et celui que le Maghrib ouvre, avec la fenêtre en cours (section 4.11). Message fixe, question « Comment te sens-tu, là ? », « Préparer la fenêtre de Maghrib », « Plus tard ». | 8 |
| 05 | Bouclier de prière | « C'est l'heure de Maghrib. Instagram est en pause jusqu'à ta prière. Pose le téléphone, il t'attendra. Les appels et l'urgence restent disponibles. » Boutons « Fermer Instagram » et « J'ai prié ». Sous-menu dès iOS 26.4 : J'ai prié, Poser le téléphone, Sortie de secours. | 5 |
| 06 | Téléphone posé | Compte de 6 minutes, rappel « Il n'y a rien à prouver », sortie de secours. | 5.5 |
| 07 | Intention | Quatre intentions, « Je n'y vais pas », « Continuer » après 5 secondes. | 6.6 |
| 08 | Écran verrouillé | Widget : fenêtre en cours, prochaine prière ou iftar, contrôle Stop. Notification neutre de début de fenêtre. | 6.1, 13 |
| 09 | Ton mois | Le mois hégirien en cours : son nom et l'année (« Ramadan 1448, un carreau par jour »). Trente cases sur cinq colonnes, séparées par la gouttière. Compteurs du mois : tenues, reprises, jours de dispense. Légende. Observation : « La nuit est ta fenêtre la plus fragile : 6 sur 10. » Lien vers « Mes mois ». Fin du mois, emboîtement et mois de 29 jours : section 4.11. | 4.7, 4.11, 9.4 |
| 10 | Carte de l'Aïd | Voir section 11. Sous le bouton de partage, le bouton texte « Cadre de l'Aïd à imprimer » ouvre la page du cadre (section 11.1) **[D-21]**. | 11, 11.1 |
| 11 | Cordée | Initiales, engagement, état d'activation, résultat de la nuit, sept derniers jours, « La cordée voit combien ont tenu, jamais qui », boutons « Encourager » et « Inviter ». | 10 |
| 12 | Leçon du jour | Question de rappel, idée, mot arabe, phrase à transmettre, « Écrire à Sara ». | 9.2 |
| 13 | Accueil 1/7 | « Cinq nouveaux départs par jour. » Carreau légendé. L'accueil comptait 6 étapes jusqu'au 14 décembre 2026 ; l'étape « Ton compte » s'ajoute avec D-20 (section 12.2). | 4, 16.4 |
| 14 | Accueil 4/7 | Choix des habitudes. Les deux modules discrets y deviennent une seule ligne neutre, « Une habitude discrète » (section 7.9 ; proposé, à trancher). | 7.1, 7.9 |
| 15 | Réglages du verrou | Niveaux, description, règle d'assouplissement, prières, horaires avec méthode, apps toujours ouvertes. | 5 |
| 16 | Sécurité alcool | Voir section 7.4. S'ouvre depuis l'espace discret, et depuis « Besoin d'aide maintenant » par une ligne neutre (section 7.9). Jamais en capture des stores. | 7.4, 7.9, 17 |

### 12.2 Écrans décrits, non dessinés

L'agent codeur les construit avec les composants des planches existantes. Aucun nouveau composant n'est créé sans accord.

| Écran | Contenu |
|---|---|
| Accueil 2/7 : ton compte | Juste après la question d'âge, jamais avant **[D-20]**. Quatre écrans, dans cet ordre : « Ce que ton compte garde », « Ton adresse », « Code reçu », « Ta clé de secours ». Ordre de l'accueil en 7 étapes et place du compte (deuxième ou dernière étape) : proposés, à trancher. Section 16.4. |
| Ce que ton compte garde | Consentement explicite, avant tout envoi. « En clair, pour te connecter et reconnaître ton Pass : ton adresse et ton Pass. » « Chiffré sur ce téléphone avant de partir : tout le reste. Personne d'autre ne peut le lire, pas même nous. » « Jamais envoyé : Temps d'écran, verrou du jour, position exacte. » Puis la phrase sur la perte totale (section 16.4). Case non cochée : « J'accepte que mes données, chiffrées, soient gardées avec mon compte. » Refuser arrête l'accueil ; « Besoin d'aide maintenant » reste ouvert. **[Relecture : juriste]** |
| Ton adresse | Titre « Crée ton compte. » ; « Il garde tes réglages et tes mois, chiffrés. » ; champ « Adresse e-mail » ; « Choisis une adresse que toi seul lis. » ; bouton « Recevoir un code » ; « J'ai déjà un compte » ; lien vers la politique de confidentialité. |
| Code reçu | Six cases, collage automatique ; « Renvoyer le code » après 60 secondes ; « Changer d'adresse » ; états : code expiré, pas de réseau. |
| Ta clé de secours | La clé (26 caractères) et son QR code ; « Enregistrer dans Mots de passe », « Copier », « Je l'ai notée » ; la phrase sur la perte totale. Obligatoire si aucune copie chiffrée du système n'est active ; sinon « Plus tard », avec un rappel hors Stop, hors écart, hors espace discret (proposé, à trancher, Q7). |
| Retrouver tes données | Nouveau téléphone, après « J'ai déjà un compte » et le code. « C'est fait. » si la clé arrive seule ; sinon « Depuis mon ancien téléphone », « Avec ma clé de secours », « Repartir de zéro ». Puis « Choisis à nouveau les apps à mettre en pause. » Section 16.4. |
| Ajouter ce téléphone | Sur l'ancien téléphone : un QR code et un décompte de 10 minutes. Peut passer en 1.1 si le temps manque. |
| Accueil 3/7 : lieu et méthode | Ville ou localisation ; « Quelle mosquée ou quelle méthode suis-tu ? » ; école d'Asr ; autorité de référence. Texte d'aide sur l'écart des méthodes. |
| Accueil 5/7 : Temps d'écran | Explication en trois phrases, puis demande d'autorisation du système. Sélecteur d'apps et de sites à risque, avec un rappel de choisir aussi les sites. Sur iOS, ensuite, les apps toujours ouvertes (section 5.7) : choix de Messages et Plans, puis « Deen4kids est sur ce téléphone ? Ajoute-la : elle restera toujours ouverte. » avec le bouton « Ajouter Deen4kids ». Mention : « Tu pourras tout désactiver à tout moment. » |
| Accueil 6/7 : verrou | Version simplifiée de l'écran 15 ; possibilité de passer. |
| Accueil 7/7 : ton geste Stop | Ajouter le contrôle au Centre de contrôle (animation), bouton Action si disponible, autorisation des notifications. |
| Âge | Une question à l'accueil : « Quel âge as-tu ? » Tranches : moins de 16 ans, 16-17 ans, 18 ans et plus. « Moins de 16 ans » affiche : « Deen4parents est réservé aux 16 ans et plus. Parles-en à un adulte de confiance si une habitude te pèse. » L'app s'arrête là et ne stocke rien. Effets des autres tranches : sections 2 et 7.5. Cette question vient avant toute demande d'adresse : avant 16 ans, aucune adresse n'est demandée et rien n'est envoyé (EX-CPT-01). Seule la tranche est gardée, dans le coffre chiffré, jamais la date de naissance : le serveur ne connaît pas l'âge. |
| Verrou de l'app | Option des réglages : ouvrir Deen4parents demande Face ID, Touch ID ou le code. Option d'icône neutre parmi les icônes de remplacement d'iOS et d'Android. |
| Pause | Un interrupteur, une phrase, l'option « garder mes habitudes en cours », l'option « compter les jeûnes à rattraper ». |
| Espace discret | Authentification, liste des modules discrets, compte propre à chaque module, carte d'urgence, réglage « compter dans mon mois ». Avant la première ouverture sur un téléphone : « J'ai 18 ans ou plus », puis Face ID. Noms par défaut neutres et renommables (section 7.9). « Effacer l'espace discret » (section 16.4). |
| Accueil du module Regard | Trois questions (section 7.5), choix du nom du module, filtre web. |
| Dépistage alcool | Une question par écran, barre de progression, « Pourquoi cette question ? » |
| Aide immédiate | Voir section 17. |
| Plans | Liste des plans si-alors, création, modification. |
| Bilan hebdomadaire | Voir section 9.4. |
| Mes mois | Ouvert depuis l'écran « Ton mois ». Les mois clos, du plus récent au plus ancien : nom du mois et année (« Ramadan 1448 »), grille fermée, sans gouttière, et compteurs du mois (tenues, reprises, jours de dispense). Avant le premier mois clos : « Quand ton mois est complet, il se range ici. » Aucune carte pour un autre mois que le Ramadan (section 11). Sections 4.11 et 16.2. |
| Budget du jour | Proposé après la ligne de base, puis dans Réglages. La ligne de base, la suggestion et son calcul en une phrase, le choix par pas de 5 minutes. Rappel : « Ce n'est pas un écart si tu l'utilises en entier. » Désactiver en un geste. Section 7.8. |
| Mon temps d'écran | Voir section 7.8. Ouvert depuis la carte Défilement et le bilan du vendredi. |
| Ajouter une limite du téléphone | Pas-à-pas en texte et en captures, pour iOS et pour Android. Section 7.8. |
| Réglages | Verrou, apps à risque, apps toujours ouvertes, seuil tunnel, budget du jour, heures calmes, notifications, alarmes, mode voyage, option ja'farite, vendredi, autorité de référence et décalage d'un jour du début d'un mois (section 5.9), mode Confiance, langue, données, compte (renvoi vers Mon compte). |
| « Mes apps restent bloquées » | Accessible depuis Réglages et depuis la FAQ. Lève tous les boucliers et arrête toutes les surveillances. Confirmation en un geste. |
| Moi | Onglet 4, porte du compte. Mon compte, Mes données, Gérer mes achats, Besoin d'aide maintenant, Réglages, mention « ne remplace pas un avis médical » (EX-CNF-02). |
| Mon compte | Adresse masquée (a•••@exemple.fr), Pass, « Restaurer mes achats », « Ajouter un téléphone », « Changer ma clé de secours », « Se déconnecter » (« Ton verrou continue de marcher. »), « Supprimer mon compte ». C'est le seul endroit, avec l'accueil, où l'app demande un code (EX-CPT-18). Section 16.4. |
| Supprimer mon compte | Ce qui est effacé (serveur et téléphone, cordées quittées, boucliers levés) ; le délai des sauvegardes du serveur (7 jours) ; le Pass, géré chez Apple ou Google, avec le lien vers la bonne page ; une confirmation (code ou Face ID du téléphone). Ni courriel, ni support. Section 16.4. |
| Mes données | Trois listes : chiffré sur notre serveur ; lisible sur notre serveur (adresse, Pass, dates) ; jamais envoyé (section 16.2). Exporter : fichier lisible (après Face ID ou le code du téléphone) ou fichier chiffré par une phrase choisie. « Effacer ce téléphone » et « Effacer l'espace discret », chacun avec confirmation. Aucun indicateur d'usage n'est envoyé (section 18). Jusqu'au 14 décembre 2026, l'écran proposait « Tout effacer » et un tableau « cordée seulement » : ce n'est plus vrai depuis D-20. |
| Ce que nous ne faisons pas | Page publique, aussi dans l'app. Texte proposé, à trancher : « Pas de publicité. Pas de traceur. Pas de vente de données. Pas de vérification de la prière. Nous ne pouvons pas lire ce que tu notes : c'est chiffré sur ton téléphone avant de partir. Ta position exacte et tes données de Temps d'écran ne quittent jamais ton téléphone. Nous ne t'écrivons que pour ton compte, jamais pour te vendre quelque chose. » La page dit aussi pourquoi un compte est demandé : « Il garde ton adresse, ton Pass et une copie chiffrée de tes données, pour que tu les retrouves sur un nouveau téléphone et, plus tard, pour un Pass commun avec Deen4kids. » Jusqu'au 14 décembre 2026, la page disait aussi « pas de compte obligatoire » et « pas de localisation envoyée ». La première phrase est fausse depuis D-20. La seconde reste vraie pour la position exacte, pas pour le nom de la ville, qui part chiffré (Q6). « Pas de traceur » est à vérifier avec les bibliothèques retenues. Rappel factuel des affaires de revente de données de localisation par des apps musulmanes (2020 et 2021), sans nommer d'app ni d'éditeur. Aucun mot sur le porno ni l'alcool (EX-DIS-01). **[Relecture : juriste]** |
| Abonnement | Voir section 19. |

## 13. Notifications et alarmes

| Notification | Niveau | Par défaut | Texte type |
|---|---|---|---|
| Pause de prière imminente | urgente | si le verrou est actif | « Tes apps se mettent en pause dans 5 minutes, pour Maghrib. » |
| Début de fenêtre | passive | désactivée | « Ta fenêtre de Maghrib commence à 18 h 17. » |
| Nouvelle fenêtre après un écart | passive | activée | « Nouvelle fenêtre, nouveau départ. » |
| Invitation tunnel | urgente | activée | Section 6.5. |
| Budget du jour bientôt utilisé | passive | activée si le budget est actif | « Il te reste 5 minutes de ton budget du jour. » |
| Leçon du jour | passive | activée, après Dhuhr | « Leçon 12 : l'envie monte, puis redescend. » |
| Cordée | passive | activée, le matin, si le téléphone a pu se mettre à jour en arrière-plan (aucune notification n'est envoyée par le serveur) | « 5 sur 6 ont tenu la nuit. » |
| Fin de pause de prière non validée | passive | désactivée | Section 5.4. |
| Alarme de Fajr | AlarmKit | désactivée | Sonne malgré le mode silencieux. |
| Alarme du suhoor | AlarmKit | désactivée, proposée à J−1 | Fajr moins 45 minutes, réglable. |

| ID | Exigence | Test |
|---|---|---|
| EX-NOT-01 | Au plus 6 notifications par jour, alarmes non comprises. | Journée simulée avec tous les déclencheurs : 6 au plus, priorité aux urgentes. |
| EX-NOT-02 | Aucune notification ne nomme l'alcool, le regard, la pornographie, un écart ou une prière manquée. | Revue des chaînes de notification. |
| EX-NOT-03 | Les notifications n'affichent aucun aperçu sur l'écran verrouillé pour l'espace discret. | Les rappels de l'espace discret sont génériques : « Ta fenêtre commence. » |

## 14. Contenus religieux

- **Corpus fermé.** Toute citation religieuse vient d'un fichier versionné, `contenus/corpus.json`. Chaque entrée porte : texte arabe, traduction du sens, référence (recueil et numéro), degré, source consultée, relecteur, date de relecture. Une entrée sans relecteur ne s'affiche pas.
- **Aucune citation générée par une IA**, ni dans l'app, ni dans les textes produits par les agents. Un agent qui a besoin d'une citation la cherche dans le corpus, ou laisse un emplacement marqué.
- **Textes de départ**, à vérifier et relire :

| Référence | Usage | Statut |
|---|---|---|
| Muslim 233, Bukhari 528 | Les cinq prières et le fleuve : fondement des cinq départs, sans promettre que « la prière efface tout ». | lu |
| Bukhari 1894, Muslim 1151 | Le jeûne est un bouclier ; « Je jeûne » : Stop pendant le jeûne. | lu |
| Abu Dawud 4782 | Changer de posture : Stop, étape 3, « inspiré de ». | lu |
| Bukhari 6464 | L'acte le plus aimé est le plus régulier : leçon 21. | lu |
| Bukhari 6309 | La joie divine au repentir : après un écart. | lu |
| Tirmidhi 1621 | Le combattant est celui qui lutte contre son âme ; dire « effort », jamais « jihad ». | lu |
| Muslim 612 | Temps de la prière : section 5.1. | lu |
| Coran 24:30-31 | Baisser le regard : module Regard. | à relire |
| Coran 39:53, Coran 7:201 | Espoir ; le rappel qui rend clairvoyant. | de mémoire, à vérifier |
| Parole attribuée à 'Umar sur la muhasaba | Muhasaba du soir, présentée comme parole de 'Umar, pas comme hadith | à vérifier |

- **Textes interdits comme authentiques** :
  - colère et ablutions (Abu Dawud 4784) ;
  - Ramadan en trois décades ;
  - invocation de Rajab ;
  - « grand jihad » ;
  - « l'intelligent est celui qui se juge » (Tirmidhi 2459) ;
  - « le début du temps est l'agrément d'Allah » (Tirmidhi 172) ;
  - « jeûnez, vous serez en bonne santé ».

  Les textes contestés (Tirmidhi 2499, « le premier regard ») ne sont pas utilisés en V1.
- **Le Coran n'est pas un mot de passe** : aucun déverrouillage n'est conditionné à une lecture ou à une récitation.
- **Aucun rituel inventé** : pas de « dis X fois pour déverrouiller », pas d'invocation propre à l'app.
- **Aucun classement, badge ni compteur d'actes d'adoration.** L'app ne garde aucun historique des prières déclarées : l'état du verrou du jour s'efface à Fajr le lendemain. Il ne part jamais avec le compte, même chiffré : les sauvegardes du serveur garderaient des jours passés (section 16.4).
- **Pas de position d'école.** L'app écrit « selon la majorité… ; selon l'école hanafite… ». Elle ne contient aucun contenu propre à un courant.
- **Licences** :
  - texte arabe du Coran : Tanzil, sans modification, avec mention et lien ;
  - traductions françaises : rédigées en interne ou utilisées avec une autorisation écrite ;
  - la formule est « traduction du sens » ;
  - aucune traduction publiée n'est copiée.

| ID | Exigence | Test |
|---|---|---|
| EX-REL-01 | Une entrée du corpus sans relecteur ni date de relecture ne s'affiche pas. | Retirer le relecteur d'une entrée : elle disparaît de la leçon qui la cite. |
| EX-REL-02 | Aucun texte de la liste interdite n'est présent dans le dépôt. | Recherche automatique sur les références et les incipits, en CI. |
| EX-REL-03 | L'app ne stocke aucun historique de prière au-delà du jour en cours. | Inspection du stockage après une semaine d'usage : aucune donnée de prière antérieure à hier. Build de test qui écrit le contenu des blocs du coffre avant chiffrement : aucun état du verrou, aucune prière déclarée. |

## 15. Ton et langage

- **Tutoiement neutre**, sans genre par défaut : pas de « frère », pas de « mon frère ».
- **On décrit l'envie, on ne définit pas la personne** : « j'ai une envie », jamais « je suis accro ».
- **Mots à éviter** : addict, accro, malade, rechute, échec, craquer, série brisée, remise à zéro, pur ou impur appliqué à la personne, reboot, détox, dopamine, jihad.
- **Mots qui donneraient à l'app une destination médicale**, interdits partout, y compris sur les fiches des stores et le site : traiter, soigner, guérir, sevrage, thérapie, thérapeutique, cliniquement prouvé, diagnostic, dépendance, symptômes de manque, prévenir la rechute. On dit « reprendre la main sur une habitude », « traverser une envie », « préparer le prochain moment difficile », « fondé sur des études publiées », avec les références. Seul l'écran de sécurité alcool nomme un risque médical, pour orienter vers un médecin.
- **Mots à préférer** : écart, reprendre, revenir, tenir cette fenêtre, s'entraîner, reprendre la main.
- **Les mois** : « Ton mois », « Mes mois », « ton mois est complet », « le mois clos » (section 4.11).
- **Mots de Deen4kids**, jamais dans un texte d'interface : mosaïque, pièce (pour une part du carreau), zellige, cercle, gardien, témoin, espace parent, panneau (`charte.md`, section 8).
- **Pas de culpabilisation religieuse.** La tawba est présentée comme un retour, pas comme une humiliation.
- **La miséricorde plutôt que la surveillance.** « Allah te voit » n'est jamais employé comme une menace.
- **Pas de point d'exclamation de victoire.**

La table complète des « on dit / on évite » est dans `charte.md`.

## 16. Données personnelles

### 16.1 Principes

**Jusqu'au 14 décembre 2026**, les principes étaient : tout reste sur l'appareil, sauf la cordée ; pas de compte obligatoire ; objectif, l'étiquette « Données non collectées ». **Le 14 décembre 2026, le porteur a décidé des comptes obligatoires et de l'envoi des données de l'app sur un serveur [D-20]**, avec la précision rapportée en tête de ce cahier. Les principes deviennent :

- **Un compte pour tous**, créé juste après la question d'âge (section 16.4).
- **Chiffré avant de partir.** Ce que la personne note part chiffré de bout en bout, avec une clé que l'éditeur n'a pas. Le serveur ne lit que l'adresse, la preuve du consentement, l'état du Pass et des dates. Même l'éditeur ne peut pas savoir quelles habitudes une personne suit. Le moyen (section 16.4) est proposé, à trancher.
- **Certaines données ne partent jamais, même chiffrées** : Temps d'écran, état du verrou du jour, position exacte, et les autres lignes marquées « non » à la section 16.2 (liste proposée, à trancher, Q5).
- **La cordée garde son canal à part**, facultatif et chiffré de bout en bout, sans lien avec le compte (section 10.1).
- **L'étiquette « Données non collectées » n'est plus atteignable** depuis le 14 décembre 2026 : l'adresse, l'identifiant du compte et les achats sont collectés. Nouvel objectif : déclarer exactement ce que le serveur lit, et une rubrique « Data Used to Track You » vide. Chez Apple, « collect » vise des données gardées « in a readable form » ([Apple](https://developer.apple.com/app-store/app-privacy-details/)) : le coffre, illisible, ne devrait pas compter, mais Apple ne dit rien du chiffrement ; la question lui sera posée (Q16). Google n'oblige pas à déclarer les données chiffrées de bout en bout ([Google](https://support.google.com/googleplay/android-developer/answer/10787469)).
- **Le RGPD s'applique en plein.** Jusqu'au 14 décembre 2026, une piste était qu'un noyau local, sans connexion extérieure, échappe au RGPD ([CNIL, recommandation « applications mobiles »](https://www.cnil.fr/sites/cnil/files/2024-09/recommandation-applications-mobiles.pdf), section 3.3). Elle tombe : les données arrivent chez l'éditeur. Le chiffrement réduit le risque ; il ne lève aucune obligation (section 20). **[Relecture : juriste]**
- **Pas de publicité.** Aucun kit tiers d'analyse, d'attribution, de publicité ou de rapport de plantage : seuls ceux d'Apple et de Google sont utilisés. Ni Firebase ni Sentry, que Deen4kids utilise.
- **Chiffrement sur l'appareil.**
  - Les données sensibles sont chiffrées, avec la protection de fichier complète d'iOS.
  - Elles sont **exclues de la sauvegarde iCloud**. Le coffre du compte ne va jamais dans iCloud : seule la clé de compte va dans le trousseau iCloud (règle 5.1.3(ii) d'Apple ; son application à une clé est à vérifier).
  - L'utilisateur peut exporter un fichier chiffré et le restaurer, ou un fichier lisible (section 16.4).
- **Pas de journaux personnels.** Aucune donnée personnelle dans les journaux techniques. Les fonctions du serveur journalisent le statut et la durée, jamais le corps des requêtes. Les journaux de la plateforme sont gardés 7 jours ([Supabase](https://supabase.com/docs/guides/platform/logs)).
- **Effacer.** Trois gestes distincts : « Effacer ce téléphone », « Effacer l'espace discret », « Supprimer mon compte » (section 16.4). Jusqu'au 14 décembre 2026, ce principe disait : « Effacer tout se fait en un geste et ne laisse rien sur l'appareil ni sur le serveur. » Ce n'est plus vrai à la lettre : les sauvegardes du serveur gardent les lignes effacées jusqu'à 7 jours, illisibles pour le coffre, lisibles pour l'adresse.

### 16.2 Inventaire

Jusqu'au 14 décembre 2026, la dernière colonne disait « non » partout, sauf pour la cordée. Depuis D-20, elle dit pour chaque donnée si elle part, et sous quelle forme : « oui, lisible » (le serveur la lit), « oui, chiffré » (dans le coffre du compte, illisible pour le serveur et l'éditeur ; bloc 0, 1 ou 2, section 16.4), ou « non » (elle ne part jamais, même chiffrée). Les « non » nouveaux sont proposés, à trancher (Q5). Sur le serveur, les sauvegardes quotidiennes gardent toute ligne 7 jours de plus.

| Donnée | Catégorie | Lieu | Durée | Quitte l'appareil |
|---|---|---|---|---|
| Adresse e-mail, identifiant aléatoire du compte, date de création (au jour) | identifiant ; être inscrit révèle sans doute une pratique religieuse (art. 9, probable) | serveur (Paris) ; appareil | vie du compte ; compte inactif : voir RM-CPT (section 16.4) | oui, lisible |
| Version et date du texte accepté | preuve du consentement | serveur | vie du compte, plus le délai de prescription (à vérifier avec le juriste) | oui, lisible |
| Droits du Pass : produit au nom neutre, date de fin, plateforme, empreinte de la transaction | financière | serveur ; Apple ou Google | vie du compte ; ensuite ce que la loi impose (à vérifier) | oui, lisible |
| Adresse IP et type d'appareil des sessions | identifiant technique | serveur (service de connexion, journaux) | 7 jours dans les journaux ; sessions expirées purgées | oui, lisible |
| Version, palier de taille et semaine de la dernière écriture de chaque bloc du coffre | métadonnée | serveur | vie du compte | oui, lisible |
| Clé de compte | secret | appareil ; trousseau iCloud ou Block Store, chiffrés de bout en bout par Apple ou Google ; sur le serveur, seulement enveloppée par la clé de secours | vie du compte | jamais en clair |
| Clé de secours | secret | chez l'utilisateur seulement | — | non |
| Jeton de session | secret | trousseau `ThisDeviceOnly` (iOS), Keystore (Android) | jusqu'à la déconnexion ; reconnexion après 90 jours sans usage (proposé) | envoyé au seul serveur du compte, jamais synchronisé |
| Transfert vers un nouveau téléphone | secret chiffré | serveur | 10 minutes, effacé après lecture | oui, chiffré |
| Nom de la ville choisie | localisation | appareil ; coffre | jusqu'à suppression | oui, chiffré (bloc 0) ; proposé, à trancher (Q6) |
| Coordonnées arrondies | localisation | appareil | jusqu'à suppression | non |
| Méthode, école, autorité, décalage du début d'un mois, réponses du soir du 29, option ja'farite | convictions religieuses (art. 9) | appareil ; coffre | jusqu'à suppression | oui, chiffré (blocs 0 et 1) |
| Réglages : verrou, Stop, friction, mode Confiance activé ou non, langue | donnée ordinaire ; le verrou dit une pratique (art. 9) | appareil ; coffre | jusqu'à suppression | oui, chiffré (bloc 0) |
| État du verrou du jour | convictions religieuses (art. 9) | appareil, groupe d'apps | effacé à Fajr le lendemain | non (EX-REL-03) |
| Habitudes choisies | santé ou vie sexuelle (art. 9) | appareil ; coffre | jusqu'à suppression | oui, chiffré (bloc 0 ; habitudes discrètes : bloc 2) |
| États des fenêtres | santé (indirect) | appareil ; coffre | 120 jours, puis agrégés par mois, sur l'appareil comme dans le coffre ; le dessin des mois clos est gardé à part (ligne suivante) | oui, chiffré (bloc 1) ; et l'image partagée volontairement |
| Mois clos (« Mes mois ») : mois et année hégiriens, premier jour retenu, nombre de jours, état de chaque fenêtre de chaque jour, compteurs du mois | santé (indirect) | appareil ; coffre | jusqu'à « Supprimer mon compte » | oui, chiffré (bloc 1) ; et la carte de l'Aïd partagée volontairement |
| Jours de jeûne à rattraper, si l'option de la Pause est active | santé (art. 9) | appareil ; coffre | jusqu'à suppression | oui, chiffré (bloc 0) |
| Niveau d'orientation alcool et date | santé (art. 9) | espace discret, appareil seulement | jusqu'à suppression | non ; refait sur un nouveau téléphone |
| Données du module Regard, et des habitudes discrètes | vie sexuelle ou santé (art. 9) | espace discret ; coffre | jusqu'à suppression | oui, chiffré (bloc 2, avec la sous-clé de l'espace discret) |
| Case « Orienter vite » du module Regard (RM-ORI-02) | vie sexuelle (art. 9), peut-être relative aux infractions (art. 10) | jamais conservée | aucune : elle affiche le message, puis s'efface | non |
| Plans, phrases, scènes futures en texte, leçons vues | potentiellement santé | appareil ; coffre | jusqu'à suppression | oui, chiffré (bloc 1) |
| Notes vocales | potentiellement santé | appareil | jusqu'à suppression | non en V1 |
| Âge déclaré (tranche) | donnée ordinaire | appareil ; coffre | jusqu'à suppression | oui, chiffré (bloc 0) : le serveur ne connaît pas l'âge |
| Budget du jour choisi | réglage | appareil ; coffre | jusqu'à suppression | oui, chiffré (bloc 0) |
| Ligne de base, jours dans le budget, fausses alertes signalées | usage de l'appareil, données Temps d'écran (contrat Apple) | appareil | jusqu'à suppression | non (EX-BUD-04) |
| Budget utilisé aujourd'hui (oui ou non) | usage de l'appareil, données Temps d'écran (contrat Apple) | appareil, groupe d'apps | effacé au début de la journée suivante | non |
| Temps d'écran détaillé, iOS | usage de l'appareil | système iOS ; affiché par l'extension Report, jamais lu par l'app | selon iOS | non |
| Minutes d'usage par app et par fenêtre, Android | usage de l'appareil | appareil, exclu de la sauvegarde | 40 jours | non |
| Jetons d'apps et autorisation Family Controls | technique | appareil | tant que l'autorisation dure | non : on rechoisit ses apps sur un nouveau téléphone |
| Cordée : identifiant de la cordée, jeton aléatoire du membre, messages chiffrés (pseudonyme, réponse à l'engagement) | illisible par l'éditeur | serveur dans l'UE | 30 jours après la fin de Chawwal, ou 24 heures après le départ du membre | oui, chiffré de bout en bout, sans lien avec le compte |
| Clés des cordées rejointes | secret | appareil ; coffre | jusqu'au départ de la cordée | oui, chiffré (bloc 0) |
| Fichier de configuration public (premier jour de chaque mois hégirien selon chaque autorité, Ramadan et Aïd compris ; annuaire ; interrupteurs de sécurité) | aucune donnée personnelle | téléchargé depuis un hébergement statique, sans journal d'accès conservé par l'éditeur ; journaux de l'hébergeur à vérifier | — | requête sans donnée personnelle et sans session |
| Achats | financière | Apple ou Google | selon le store | chez Apple ou Google ; seuls les droits du Pass vont au serveur (plus haut) |

- **Base légale** : le consentement explicite (art. 9.2.a), séparé des CGU, recueilli à l'accueil avant tout envoi, à l'écran « Ce que ton compte garde » (section 12.2). Jusqu'au 14 décembre 2026, il était recueilli pour chaque catégorie. Depuis D-20, un seul consentement général couvre le coffre chiffré, et aucune preuve de consentement par module n'est gardée : elle dirait au serveur qui suit quel module. Le serveur garde la version et la date du texte accepté. Un consentement exigé pour utiliser l'app risque de ne pas être « libre » (art. 7.4, [RGPD](https://eur-lex.europa.eu/eli/reg/2016/679/oj)) : avis écrit du juriste avant le premier compte réel. **[Relecture : juriste]**
- L'analyse d'impact (AIPD), la matrice par pays et la frontière avec le dispositif médical sont traitées à la section 20. **[Relecture : juriste]**

### 16.3 Exigences

| ID | Exigence | Test |
|---|---|---|
| EX-DON-01 | Une donnée de l'inventaire ne quitte l'appareil que comme le dit la colonne « Quitte l'appareil » (section 16.2), et seulement vers le serveur du compte ou celui de la cordée. Réécrite le 14 décembre 2026 [D-20] ; avant : « hors cordée, aucune requête réseau ne contient une donnée de l'inventaire ». | Capture du trafic sur 7 jours d'usage, avec compte et sans cordée : seules restent les requêtes vers le serveur du compte (connexion, coffre chiffré, droits du Pass), vers le fichier de configuration public et vers les services d'Apple ou de Google ; aucune valeur marquée « non » ni « oui, chiffré » n'y paraît en clair. |
| EX-DON-05 | En mode avion, une fois le compte créé, toutes les fonctions hors cordée marchent : horaires, verrou, Stop, leçons de la phase en cours, « Ton mois », « Mes mois », aide immédiate. Les changements attendent dans la file locale et partent au retour du réseau. Avant la création du compte, seule l'aide immédiate marche sans réseau (section 16.4). | Une journée complète en mode avion après la création du compte, puis retour du réseau : le coffre se met à jour. Installation neuve en mode avion : l'aide s'ouvre. |
| EX-DON-02 | Aucun kit tiers n'est intégré, hors bibliothèques sans réseau listées dans `architecture.md`. Le serveur du compte et celui de la cordée s'appellent en HTTP simple : ni Firebase, ni Sentry, ni kit d'analyse. | Revue des dépendances en CI. |
| EX-DON-03 | Les fichiers sensibles sont exclus de la sauvegarde et protégés par la protection complète. | Inspection des attributs de fichiers sur l'appareil. |
| EX-DON-04 | « Effacer ce téléphone » supprime les données de l'appareil, déconnecte la session et lève tous les boucliers. Il ne touche ni au compte, ni au coffre, ni à la clé synchronisée, ni aux cordées. Jusqu'au 14 décembre 2026, ce geste s'appelait « Tout effacer » et retirait aussi le membre de ses cordées : ce retrait passe à « Supprimer mon compte » (EX-CPT-15) et à « Quitter la cordée » [D-20]. | Après effacement : stockage local vide, aucune app en pause, session absente ; côté serveur, le compte et ses trois blocs sont intacts. |
| EX-DON-06 | Les mois clos restent sur l'appareil ; ils ne le quittent que chiffrés, dans le bloc 1 du coffre. Ils s'effacent avec « Supprimer mon compte ». Jusqu'au 14 décembre 2026, ils ne quittaient jamais l'appareil [D-20]. | Après deux mois clos : capture du trafic, aucun mois en clair, seul le bloc 1 chiffré part ; « Supprimer mon compte » : « Mes mois » est vide, la base locale ne contient plus aucun mois et le serveur n'a plus aucun bloc pour ce compte. |

### 16.4 Compte et coffre chiffré [D-20]

**Décision du 14 décembre 2026 : « Tout, compte obligatoire » [D-20].** Tout le monde crée un compte, et les données de l'app vont sur le serveur. Les options « Le forfait seulement » (recommandée par l'agent) et « Forfait + sauvegarde chiffrée » sont écartées. Raison : le porteur veut un forfait « all » qui couvre Deen4parents et Deen4kids ; un achat fait dans une app ne peut être reconnu dans l'autre que par un compte (règles 3.1.1 et 3.1.3(b), [Apple](https://developer.apple.com/app-store/review/guidelines/)). Le même jour, le porteur a précisé : « Ou alors c'est chiffré trouve le bon moyen ». Ce qui suit décrit ce moyen : un **coffre chiffré de bout en bout**, que l'éditeur ne peut pas lire. La discrétion est à la section 7.9.

**Statut.** Le compte obligatoire et l'envoi des données au serveur sont décidés. Tout le reste de cette section est **proposé, à trancher** (questions Q1 à Q29). Construction : `architecture.md`, section 15. Sources et liens : `recherche/comptes-deen4parents.md`.

**Ce que la décision coûte.**
- La promesse « rien ne quitte le téléphone » tombe : elle était dans le pitch, la vidéo, la page publique, la politique de confidentialité et l'écran 14. Promesse proposée, vraie si le chiffrement est construit comme prévu : « Ce que tu notes est chiffré sur ton téléphone avant de partir. Nous ne pouvons pas le lire. »
- L'étiquette « Données non collectées » tombe (sections 16.1 et 20).
- Le RGPD s'applique en plein : AIPD de toute l'app, registre, consentement explicite, procédure en cas de violation (section 20).
- Le consentement peut ne pas être libre, puisque refuser veut dire ne pas avoir l'app (art. 7.4) : avis écrit du juriste avant le premier compte réel.
- Risque de refus par Apple au titre de la règle 5.1.1(v) (plus bas).
- Environ 2 à 3 semaines d'agent en plus, sur environ 5 (à vérifier).
- Si la personne perd tout, son coffre est perdu : personne ne peut l'aider.

**Qui, et quand.** Toute personne de 16 ans et plus (D-3). Le compte se crée juste après la question d'âge, jamais avant (section 12.2). Avant 16 ans, aucune adresse n'est demandée, rien n'est envoyé ni gardé. Ordre proposé : âge ; « Ce que ton compte garde » (consentement) ; adresse ; code ; clé de secours ; puis le reste de l'accueil. Le document de conception place le consentement après le code ; ici, il vient avant tout envoi, adresse comprise. À trancher avec le juriste. **[Relecture : juriste]**

**Se connecter (Q2).**
- En V1 : une adresse e-mail, puis un code à 6 chiffres reçu par courriel (envoi de code de Supabase Auth). Pas de mot de passe, pas de lien.
- Pourquoi un code plutôt qu'un lien : le code marche quand le courriel est lu sur un autre appareil, et il n'y a pas de lien à intercepter.
- Pas de connexion avec Apple ni Google en V1 : un compte propre à l'app ne déclenche pas la règle 4.8 d'Apple ; ajouter Google l'imposerait.
- Variante en repli : un compte sans adresse, créé sans rien demander au premier lancement. Pas de reconnexion par courriel, mais aucune liste d'adresses. Repli si Apple refuse au titre de la règle 5.1.1(v).

**Ce que le serveur lit, et ce qu'il ne lit pas.**
- **En clair** : l'adresse, un identifiant aléatoire, la date de création, la version et la date du texte accepté, les droits du Pass, les adresses IP et le type d'appareil des sessions (journaux de 7 jours), la version, la taille et la semaine d'écriture de chaque bloc.
- **Chiffré, illisible pour le serveur** : trois blocs de même taille.
  - Bloc 0 : habitudes choisies et leurs noms, modules actifs, réglages (verrou, Stop, friction, budget choisi, mode Confiance activé ou non, langue, méthode), nom de la ville, tranche d'âge, jours de jeûne à rattraper si l'option est active, clés des cordées rejointes.
  - Bloc 1 : fenêtres tenues, écarts et leurs dates, compteur, « Ton mois », mois clos, plans, phrases, scènes futures en texte, leçons vues.
  - Bloc 2 : l'espace discret, avec une sous-clé en plus. S'il ne sert pas, il est rempli d'octets aléatoires.
- **Jamais envoyé** : la colonne « non » de la section 16.2 (Q5).
- **Ce que le serveur voit malgré tout** : le rythme d'usage, c'est-à-dire les heures de connexion et d'envoi (à la semaine près en base, à l'heure près dans les journaux de 7 jours). Les blocs ont toujours la même taille et partent groupés, après un délai tiré au hasard, jamais juste après un écart.
- Les tables du coffre et du Pass ne portent pas l'identifiant du compte, mais un pseudonyme calculé avec un secret du serveur. Une copie volée de la base ne relie donc ni un coffre ni un Pass à une adresse. L'éditeur, qui détient le secret, le peut encore.

**Le chiffrement (Q8).** AES-256-GCM, sur le téléphone, avec les bibliothèques du système : CryptoKit sur iOS, Tink sur Android. Aucune primitive écrite à la main. Chaque bloc est lié à son compte, à son numéro et à sa version : un bloc ne peut être ni rejoué ni échangé avec un autre. **Le code reçu par courriel ouvre le compte, jamais le coffre** : une boîte e-mail volée ne donne que des blocs illisibles.

**La clé, sans mot de passe en plus.** Une clé de compte de 256 bits est créée sur le premier téléphone. Elle n'est jamais envoyée en clair. Elle suit la personne de quatre façons :
1. **iPhone** : le trousseau iCloud, chiffré de bout en bout par Apple ([Apple](https://support.apple.com/en-us/102651)). Si le trousseau iCloud est coupé, la clé reste sur ce téléphone ; l'app ne peut sans doute pas le savoir (à vérifier).
2. **Android** : Block Store, seulement si le chiffrement de bout en bout y est disponible ([Android](https://developer.android.com/identity/block-store)).
3. **La clé de secours** (Q7) : 128 bits, montrés une seule fois, en 26 caractères et en QR code, sous le titre « Clé de secours Deen4parents ». On peut l'enregistrer dans l'app Mots de passe ou l'écrire. Elle n'est jamais envoyée par courriel. Pour retrouver le coffre avec elle, il faut aussi le code reçu par courriel : l'un sans l'autre ne suffit pas. Obligatoire si aucune copie chiffrée du système n'est active ; sinon « Plus tard », avec un rappel hors Stop, hors écart et hors espace discret.
4. **Depuis l'ancien téléphone** : un QR code, valable 10 minutes. C'est la voie d'iPhone vers Android, et l'inverse. Peut passer en 1.1.

Une passkey qui ouvre le coffre viendrait en V2 (section 22).

**Sur un nouveau téléphone.**
1. « J'ai déjà un compte », l'adresse, puis le code.
2. Si la clé arrive par le trousseau ou Block Store, le coffre s'ouvre sans rien demander : « C'est fait. »
3. Sinon, trois choix : « Depuis mon ancien téléphone », « Avec ma clé de secours », « Repartir de zéro ».
4. La personne redonne l'autorisation Temps d'écran (ou les autorisations d'Android) et rechoisit ses apps : les jetons d'apps ne passent pas d'un téléphone à l'autre ([Apple](https://developer.apple.com/documentation/familycontrols/familyactivityselection)). Tant que ces autorisations manquent, le verrou ne marche pas, et l'écran le dit.
5. L'espace discret redemande « J'ai 18 ans ou plus », puis Face ID. Le repérage alcool se refait (section 7.4).

**Si tout est perdu** (téléphone, trousseau ou sauvegarde Google, clé de secours). Le coffre est perdu pour toujours. Le compte, l'adresse et le Pass restent ; « Repartir de zéro » crée une nouvelle clé et efface l'ancien coffre. Le verrou, Stop et l'aide marchent sans coffre. Pour une cordée, on redemande un lien d'invitation. Texte proposé, montré avant la création du compte et dans les CGU : « Si tu perds ce téléphone et ta clé de secours, personne ne peut rouvrir tes données, pas même nous. Ton compte et ton Pass restent. » Cette perte est-elle une violation au sens de l'article 33 du RGPD ? À vérifier. **[Relecture : juriste]**

**L'espace discret garde un second verrou, sur le téléphone.** Sa sous-clé n'est utilisable qu'après Face ID. Limite : Face ID retombe sur le code du téléphone, et un proche qui connaît ce code ouvre l'espace discret. Un code propre à l'espace discret (Q22) et un réglage « Des enfants utilisent parfois ce téléphone » (Q23) viendraient après l'Aïd. Si un identifiant Apple est partagé en famille, la clé peut arriver sur l'iPad d'un enfant : il faut quand même le code reçu par courriel, puis Face ID et une nouvelle confirmation d'âge sur chaque appareil.

**Un seul téléphone actif en V1 (Q17).** Un second téléphone affiche : « Ce compte est utilisé sur un autre téléphone. L'utiliser ici ? » L'ancien garde son verrou, mais n'écrit plus dans le coffre. Plusieurs téléphones viendront après l'Aïd, avec des règles de fusion écrites dès maintenant (`architecture.md`, section 15.6) : le compteur prend le plus grand (EX-FEN-03) ; un verrou assoupli sur un autre téléphone attend le Fajr suivant, un verrou durci s'applique tout de suite.

**Sans réseau, sans compte.**
- Le compte n'est jamais sur le chemin du blocage. Le verrou, Stop, « Besoin d'aide maintenant » et « Mes apps restent bloquées » marchent sans réseau, sans session et sans coffre (EX-MES-03, EX-SEC-01). Une session expirée, un compte supprimé depuis un autre téléphone ou un serveur en panne ne changent rien : en cas de doute, le blocage s'ouvre.
- Première ouverture sans réseau (Q20) : l'aide marche ; la création du compte et le reste de l'accueil attendent le réseau. Pas de « compte en attente » (recommandation).
- Si l'envoi des codes tombe en panne pendant le pic de J1 à J3, l'accueil se bloque. Un interrupteur « entrée sans compte en cas de panne » toucherait à D-20 : seul le porteur peut le décider (section 18).

**Se déconnecter (Q19).** Le verrou continue (« Ton verrou continue de marcher. »). Les données restent sur le téléphone, chiffrées. Pour tout retirer du téléphone : « Effacer ce téléphone ».

**Trois gestes d'effacement**, dans Mon compte et Mes données :
- « Effacer ce téléphone » : le téléphone seulement (EX-DON-04).
- « Effacer l'espace discret » : la sous-clé discrète est détruite et le bloc 2 est de nouveau rempli d'octets aléatoires, à la même taille ; le serveur ne voit pas la différence.
- « Supprimer mon compte » : tout, serveur et téléphone.

Ils remplacent « Tout effacer », qui existait jusqu'au 14 décembre 2026, quand tout vivait sur le téléphone.

**Supprimer mon compte** (Moi, puis Mon compte), exigé dans l'app par Apple ([Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/)) et par Google ([Google](https://support.google.com/googleplay/android-developer/answer/13327111)) :
1. Un écran dit ce qui sera effacé, puis une confirmation (Face ID ou code du téléphone). Ni courriel, ni support, ni simple désactivation à la place.
2. En ligne : le téléphone quitte d'abord ses cordées, puis le serveur efface les blocs, la clé enveloppée, les droits, les consentements et le compte.
3. Sur le téléphone : la clé est effacée du trousseau, donc sur tous les appareils du même identifiant Apple, et de Block Store ; puis la base locale. Les boucliers se lèvent.
4. Hors ligne : l'effacement local est immédiat ; celui du serveur part au retour du réseau. L'écran le dit.
5. Le Pass se gère chez Apple ou Google : l'écran le dit et ouvre la bonne page.
6. Un courriel neutre confirme, objet « Compte supprimé ».

Les lignes effacées restent jusqu'à 7 jours dans les sauvegardes quotidiennes du serveur ([Supabase](https://supabase.com/docs/guides/platform/backups)). Les blocs y sont illisibles et leur clé n'existe plus. C'est un effacement par la clé, dont la valeur juridique est à vérifier. L'adresse, elle, y reste 7 jours : la politique de confidentialité le dit.

**Page web de suppression** : `deen4parents.app/supprimer` (adresse, code, confirmation), texte neutre, lien déclaré dans Data safety. À mettre en ligne avant P3 si Google l'exige dès le test fermé (à vérifier).

**Export (RGPD, art. 15 et 20).** Le serveur ne peut rendre que du chiffré. L'export lisible se fait donc dans l'app : un fichier JSON, après Face ID ou le code du téléphone, en plus de l'export chiffré par une phrase. Une demande reçue par courriel obtient ce que le serveur garde en clair (adresse, dates, Pass, liste des blocs) et un renvoi vers l'export de l'app.

**Courriels.** Trois modèles seulement, en français et en anglais : code de connexion, compte supprimé, compte inactif. Aucun courriel commercial, aucune lettre d'information. Textes impersonnels et neutres (section 7.9, EX-DIS-03). Fournisseur à trancher (Q3) : Scaleway Transactional Email proposé, opéré depuis la France, lieu des données à vérifier ; Resend garde métadonnées et journaux aux États-Unis ([Resend](https://resend.com/docs/dashboard/domains/regions)).

**Comptes inactifs (Q21).** Après 24 mois sans connexion, un courriel neutre ; effacement 30 jours après. Douze mois effaceraient une personne qui n'ouvre l'app qu'au Ramadan : une année lunaire dure 354 ou 355 jours.

**Séparé de Deen4kids (Q1).** Deux comptes séparés : organisations du serveur, clés, domaines, groupes d'apps et de trousseau à part, aucun service tiers commun. Un parent qui utilise les deux apps a deux comptes, même avec la même adresse. Le compte ne cherche pas si Deen4kids est installée ; seule l'exemption du verrou la reconnaît, sur le téléphone (section 5.7). Personne d'un foyer Deen4kids ne voit rien de Deen4parents. Le forfait « all » viendrait avec la 2.0 de Deen4kids, vers le 15 octobre 2027, par un bon signé qui passe par le téléphone, jamais d'un serveur à l'autre (section 19).

**Le serveur (Q4).** Supabase, région Paris, dans une organisation propre à Deen4parents, avec la cordée dedans. Aucune table exposée : seules des fonctions lisent et écrivent, et des tests le vérifient en CI. Détail : `architecture.md`, section 15.3.

**Compte de revue (Q18).** Apple et Google demandent un accès de démonstration ; un code envoyé par courriel ne leur arrive pas. Proposé : un code fixe accepté pour une seule adresse de revue, actif seulement pendant les revues. Les notes de revue disent ce que le compte apporte : sauvegarde chiffrée, changement de téléphone, Pass sur iPhone et Android, cordées gardées, puis le forfait commun. C'est la réponse à la règle 5.1.1(v) d'Apple : « If your app doesn't include significant account-based features, let people use it without a login » ([Apple](https://developer.apple.com/app-store/review/guidelines/)).

**Durées proposées.** À inscrire au registre (entrées RM-CPT, statut « Proposé », à trancher).

| Donnée | Durée proposée |
|---|---|
| Code de connexion | 15 minutes, une seule fois |
| Demandes de code | 5 par heure et par adresse |
| Session | tant qu'elle sert ; reconnexion après 90 jours sans usage |
| Transfert par QR code | 10 minutes, effacé après lecture |
| Compte inactif | 24 mois sans connexion, puis courriel, puis effacement 30 jours après |
| Journaux du serveur | 7 jours, sans le contenu des requêtes |
| Sauvegardes du serveur | 7 jours |
| Preuve du consentement | vie du compte, plus le délai de prescription (à vérifier avec le juriste) |
| Droits du Pass | vie du compte ; ensuite ce que la loi impose (à vérifier) |
| Téléphones actifs | 1 en V1 |

| ID | Exigence | Test |
|---|---|---|
| EX-CPT-01 | La question d'âge vient avant toute demande d'adresse. Avant 16 ans, aucune adresse n'est demandée, rien n'est envoyé ni gardé. | Installation neuve, tranche « moins de 16 ans » : capture du trafic vide ; stockage local vide. |
| EX-CPT-02 | Le compte se crée avec une adresse e-mail et un code à 6 chiffres, valable 15 minutes, une seule fois. Ni mot de passe ni lien. | Code expiré, code réutilisé, sixième demande dans l'heure : refusés. |
| EX-CPT-03 | Le compte n'est jamais sur le chemin du blocage : verrou, Stop, « Besoin d'aide maintenant » et « Mes apps restent bloquées » marchent sans réseau, sans session et sans coffre. | Mode avion, session expirée, compte supprimé depuis un autre téléphone, serveur coupé : chaque fonction marche ; le bouton lève les boucliers en moins de 2 secondes. |
| EX-CPT-04 | Les extensions iOS et le service Android n'appellent jamais le serveur. Le jeton de session reste sur ce téléphone (trousseau `ThisDeviceOnly`, Keystore) : jamais synchronisé, jamais dans la table partagée, jamais dans un journal. | Revue du code des extensions et du service ; capture réseau pendant une pause de prière ; inspection de la table partagée et des journaux. |
| EX-CPT-05 | Chaque bloc est chiffré sur le téléphone avant de partir (AES-256-GCM, bibliothèques du système), avec une clé que l'éditeur n'a pas. Un bloc rejoué ou échangé avec un autre est refusé. | Mêmes vecteurs de test sur iOS et Android ; lecture d'un bloc en base : illisible ; bloc ancien renvoyé, bloc d'un autre compte : refusés. |
| EX-CPT-06 | Aucune donnée marquée « non » à la section 16.2 ne quitte le téléphone, même chiffrée. | Build de test qui écrit le contenu des blocs avant chiffrement : aucune donnée de Temps d'écran, aucun état du verrou du jour, aucune coordonnée, aucun résultat du repérage alcool, aucune note vocale. |
| EX-CPT-07 | Les trois blocs existent dès la création du compte, ont toujours la même taille, et le bloc 2 contient des octets aléatoires si l'espace discret ne sert pas. Les envois partent groupés, après un délai tiré au hasard, jamais juste après un écart. | Deux comptes, l'un avec l'espace discret, l'autre sans : blocs de même taille en base ; capture du trafic après un écart déclaré : aucun envoi immédiat. |
| EX-CPT-08 | Le code reçu par courriel ouvre le compte, jamais le coffre. | Nouveau téléphone, code seul, sans trousseau, sans clé de secours ni ancien téléphone : le coffre reste fermé ; seul « Repartir de zéro » est possible. |
| EX-CPT-09 | La clé de secours est montrée une seule fois et n'est jamais envoyée : ni au serveur en clair, ni par courriel (Q7). | Capture du trafic pendant la création ; revue des modèles de courriels. |
| EX-CPT-10 | La phrase sur la perte totale est montrée avant la création du compte et figure dans les CGU. | Revue de l'accueil et des CGU. |
| EX-CPT-11 | Sur un nouveau téléphone, l'app redemande les autorisations et le choix des apps, et l'espace discret redemande « J'ai 18 ans ou plus » puis Face ID. Tant que les autorisations manquent, l'écran dit que le verrou ne marche pas. | Restauration sur un second téléphone de test, iPhone puis Android. |
| EX-CPT-12 | Une restauration ne fait jamais baisser le compteur (EX-FEN-03). | Restaurer un coffre plus ancien que l'état local : le compteur garde la plus grande valeur. |
| EX-CPT-13 | Un seul téléphone écrit dans le coffre en V1 ; un second téléphone demande l'accord, et l'ancien n'écrit plus (Q17). | Deux téléphones, même compte : écriture de l'ancien refusée après la bascule ; son verrou marche toujours. |
| EX-CPT-14 | « Se déconnecter » ne change aucun bouclier et laisse les données locales chiffrées (Q19). | Se déconnecter pendant une pause de prière : bouclier inchangé. |
| EX-CPT-15 | « Supprimer mon compte » efface tout dans l'app, sans courriel ni support : cordées quittées, blocs, clé enveloppée, droits, consentements et compte sur le serveur ; clé du trousseau et de Block Store, base locale ; boucliers levés. Hors ligne, l'effacement du serveur part au retour du réseau. | Suppression en ligne, puis hors ligne avec retour du réseau : plus aucune ligne pour ce compte côté serveur ; stockage local vide ; aucune app en pause. |
| EX-CPT-16 | La page web de suppression marche sans l'app et figure dans la déclaration Data safety. | Suppression depuis un navigateur ; revue de la console Play. |
| EX-CPT-17 | Le consentement explicite est recueilli avant tout envoi, adresse comprise, par une case non cochée, séparé des CGU. Le serveur garde la version et la date du texte accepté, jamais un consentement par module. | Capture du trafic avant la case : vide ; revue de la table des consentements. |
| EX-CPT-18 | Aucun code n'est demandé pendant un verrou, un Stop, après un écart ou dans l'espace discret : seulement à l'accueil et depuis Mon compte. | Session expirée pendant chacun de ces états : aucune demande de code. |
| EX-CPT-19 | Les requêtes de la cordée ne portent ni jeton de session ni identifiant de compte, et les tables de la cordée ne portent aucun identifiant de compte. | Capture du trafic de la cordée ; revue du schéma. |
| EX-CPT-20 | Un compte n'accède qu'à ses propres données. Rien n'est partagé avec Deen4kids : ni identifiant, ni session, ni table, ni clé, ni service tiers (Q1). | Tests pgTAP en CI : aucun rôle public ne lit une table ; un compte ne lit ni n'écrit le coffre d'un autre. Revue de la configuration des deux projets. |
| EX-CPT-21 | Le serveur n'envoie que trois courriels : code de connexion, compte supprimé, compte inactif. Aucun courriel commercial. | Revue des modèles de courriels et de la configuration du fournisseur. |
| EX-CPT-22 | L'export lisible se fait dans l'app, après Face ID ou le code du téléphone, et contient toutes les données de la section 16.2 que l'app garde. | Export après un mois d'usage : fichier complet et lisible. |

## 17. Sécurité et orientation

**L'écran « Besoin d'aide maintenant »** est accessible :
- **en deux gestes au plus depuis n'importe quel écran**, par l'onglet Moi ;
- depuis « Très mal » après un écart ;
- depuis la sortie « Toujours là » du Stop ;
- en permanence dans l'espace discret, sans authentification préalable ;
- dès la première ouverture, avant la création du compte, et après « Se déconnecter » (D-20, 14 décembre 2026) : il s'ouvre sans compte, sans session et sans réseau (section 16.4).

Son contenu :
- **Prévention du suicide** : 3114 en France, gratuit, 24 heures sur 24. En Belgique, Centre de prévention du suicide, 0800 32 123. En Suisse, La Main Tendue, 143.
- **Urgences** : 15 ou 112 en France, 112 en Belgique, 144 en Suisse.
- Proposition d'écrire à son binôme ou d'appeler un proche.
- Une ligne neutre, « Arrêter d'un coup peut être risqué : lire avant », qui ouvre l'écran 16 en un geste (proposé, à trancher ; section 7.9, EX-DIS-06). C'est le seul chemin vers l'écran 16 hors de l'espace discret, et le mot « alcool » n'y paraît qu'une fois l'écran ouvert.
- Chaque numéro s'appelle d'un geste.

**L'annuaire des lignes d'aide.**
- Il est **embarqué dans l'app**, utilisable hors ligne, et mis à jour par le fichier de configuration public.
- Le pays est choisi d'après la **région de l'appareil**, pas d'après la localisation.
- Pour le Maghreb, aucune ligne nationale n'a été confirmée. L'app affiche par défaut « Parles-en à un médecin ou à un pharmacien », ainsi que les numéros d'urgence locaux une fois vérifiés. Un partenariat avec une association locale est préférable à un numéro incertain.

| Ligne | Numéro | Statut |
|---|---|---|
| Prévention du suicide (France) | 3114 | vérifié (sante.fr) |
| Alcool Info Service | 0 980 980 930 | vérifié (alcool-info-service.fr) ; le 0 980 980 940 serait celui d'Écoute Cannabis (rapport `recherche/sci-substances.md`) ; horaires à confirmer par un appel |
| Tabac Info Service | 39 89 | vérifié |
| Drogues Info Service | 0 800 23 13 13 | vérifié |
| Joueurs Info Service | 09 74 75 13 13 | vérifié |
| Centre de prévention du suicide (Belgique) | 0800 32 123 | horaires à vérifier |
| La Main Tendue (Suisse) | 143 | vérifié |
| S.T.O.P. (France), attirance sexuelle envers des mineurs | 0 806 23 10 63 | numéro lu sur ffcriavs.org ; public et horaires à vérifier par un appel |
| Palier « Orienter vite » : Belgique, Suisse, et peur de faire du mal à quelqu'un | à trouver | à trouver avant la publication |

**Paliers d'orientation.** Ils sont détaillés dans `registre-des-modeles.md` :

| Palier | Réponse |
|---|---|
| Urgence | Écran « Besoin d'aide maintenant ». |
| Orienter vite | Contenu illégal ou mettant en scène des mineurs, mise en danger d'autrui : message d'orientation vers une prise en charge spécialisée. |
| Recommander | Proposition de consulter, avec l'annuaire. |
| Repérer les scrupules | Suspension du compte du module concerné et orientation. |

**Avant la publication.** Chaque numéro est appelé, et la date de vérification est inscrite dans le fichier. La vérification est ensuite refaite au moins tous les 60 jours. **[Relecture : addictologue]**

| ID | Exigence | Test |
|---|---|---|
| EX-SEC-01 | L'écran « Besoin d'aide maintenant » s'ouvre en deux gestes au plus depuis chaque écran, y compris le Stop et l'espace discret verrouillé, sans authentification. Depuis D-20 (14 décembre 2026), il s'ouvre aussi avant la création du compte et après « Se déconnecter », sans session ni réseau. | Parcours depuis chacun des écrans de la section 12. Installation neuve en mode avion, puis après « Se déconnecter » : l'écran s'ouvre et les numéros s'affichent. |
| EX-SEC-02 | Chaque numéro de l'annuaire porte une date de vérification de moins de 60 jours au moment de la soumission. | Contrôle automatique du fichier en CI. |
| EX-SEC-03 | L'annuaire fonctionne en mode avion. | Mode avion, ouverture de l'écran : numéros affichés. |

## 18. Mesure et surveillance (module M5)

**Pas d'indicateurs envoyés par l'app.** La V1 n'envoie aucun indicateur d'usage, même anonyme. C'est le prix de l'étiquette « Données non collectées » et de la promesse de confiance. **[D-12]**

**Mise à jour du 14 décembre 2026 [D-20].** L'étiquette « Données non collectées » n'est plus atteignable (section 16.1) : la raison principale de la règle ci-dessus tombe, mais D-12 reste ouverte et la règle tient jusqu'à sa décision. Le serveur voit déjà des chiffres : comptes créés, sessions, semaine d'écriture du coffre. Proposé, à trancher (Q12) : aucun indicateur calculé à partir des comptes ; seulement des totaux techniques (nombre de comptes, volume du coffre) pour dimensionner le serveur, jamais par personne, et le dire sur la page « Ce que nous ne faisons pas ».

La surveillance repose sur quatre sources :

1. **Les consoles des stores** : plantages, blocages de l'app, rétention, désinstallations. Ces données viennent des utilisateurs qui ont accepté, dans les réglages du système, de les partager avec les développeurs.
2. **La cohorte de bêta** : de 100 à 1 000 testeurs TestFlight et test fermé Play, qui savent qu'ils testent. Ils reçoivent un questionnaire hebdomadaire, et un bouton « Envoyer un retour » existe dans les versions de test seulement.
3. **Les signalements volontaires.** Le bouton « Mes apps restent bloquées », dans Réglages et dans la FAQ, lève immédiatement tous les boucliers. Il propose ensuite d'écrire au support par un message prérempli, que l'utilisateur relit et envoie lui-même.
4. **Les avis des stores et le support**, lus chaque jour pendant le Ramadan.

| Indicateur | Source | Destinataire | Seuil d'alerte | Action |
|---|---|---|---|---|
| Blocage resté actif | signalements, avis, bêta | décideur | Un cas reproductible | Correctif prioritaire ; si nécessaire, désactivation à distance du verrou. |
| Fausses alertes tunnel | bêta (le bouton « Je n'étais pas sur mon téléphone » est compté localement, et seuls les testeurs en voient le total) | décideur | Plus de 20 % sur une version du système | Désactiver l'invitation pour cette version, à distance (RM-KS-02). Le seuil se relève dans la version suivante. |
| Fausses alertes du budget | bêta (« Ce chiffre me semble faux » est compté localement, et seuls les testeurs en voient le total) ; avis et support | décideur | Plus de 20 % des boucliers du budget sur une version du système (RM-BUD-10) | Désactiver le budget pour cette version, à distance (RM-KS-05). |
| Textes de sécurité (alcool, aide immédiate) | support, avis, retours de bêta | addictologue | Revue hebdomadaire pendant le Ramadan | Ajuster les textes, vérifier l'annuaire. |
| Plantages | consoles des stores | décideur | Moins de 99,5 % de sessions sans plantage | Correctif. |
| Rétention à J7, J30, à l'Aïd et à J60 | consoles des stores | décideur | Comparaison avec la bêta | Ajuster le programme. |
| Codes de connexion non reçus ou en retard (proposé, D-20) | fournisseur de courriel (taux d'envoi, rejets, limite), support, avis | décideur | Seuil à fixer au registre | Vérifier le fournisseur et sa limite ; pendant le pic de J1 à J3, surveiller chaque jour. |

**Interrupteurs de sécurité.** Le fichier de configuration public permet de **désactiver à distance** le verrou, l'invitation tunnel, la friction et le budget du jour, globalement ou pour une version du système. C'est le principe d'ouverture en cas de panne.

Avec D-20 (14 décembre 2026), deux interrupteurs de plus sont envisagés :
- « Synchronisation suspendue » : le téléphone garde ses changements dans la file locale et n'écrit plus dans le coffre, par exemple si un défaut d'écriture est trouvé. Proposé, à inscrire au registre.
- « Entrée sans compte en cas de panne » de l'envoi des codes : il toucherait à D-20, donc seul le porteur peut le décider (section 16.4).

| ID | Exigence | Test |
|---|---|---|
| EX-MES-01 | L'app n'envoie aucun indicateur d'usage en version publique. | Capture réseau sur 7 jours. |
| EX-MES-02 | La désactivation à distance du verrou lève les boucliers de prière au prochain lancement de l'app ou au prochain réveil de l'extension, au plus tard à la fin de la fenêtre. | Basculer l'interrupteur pendant une pause de prière : bouclier levé. |
| EX-MES-03 | « Mes apps restent bloquées » lève tous les boucliers en moins de 2 secondes, même si le fichier de configuration est injoignable. | Mode avion, bouclier actif : test du bouton. |

## 19. Modèle de valeur

**Ce qui est gratuit, à vie et sans limite :**
- verrou, Stop, friction, invitation tunnel, budget du jour, « Mon temps d'écran », filtre ;
- « Ton mois », cordée et son widget, carte de l'Aïd, cadre de l'Aïd à imprimer (section 11.1, **[D-21]**) ;
- écran de sécurité alcool, aide immédiate ;
- **tout le programme du Ramadan**, de la phase 0 à J30.

**Pourquoi.**
- La règle 4.10 de l'App Store interdit de monétiser les capacités du système, dont les API Temps d'écran. Par prudence, tout ce qui repose sur elles reste gratuit.
- Personne ne doit pouvoir dire que l'app « fait payer le Ramadan ».
- La gratuité pendant le mois nourrit le bouche-à-oreille au moment où il compte.

**Ce qui est payant : « la suite ».** Le programme après l'Aïd :
- Chawwal ;
- consolidation jusqu'à J90 ;
- nouveaux cycles ;
- bilans approfondis ;
- scènes futures audio.

La proposition arrive au moment où la motivation est la plus forte : quand l'utilisateur découvre son mois, la veille de l'Aïd.

**Formule recommandée** **[D-9]** : un **Pass de 60 jours**, de J31 à J90, vendu comme achat intégré non renouvelable.
- Trois prix au choix, « paie ce que tu peux » : 4,99 €, 9,99 €, 14,99 €.
- Bouton **« Offrir un Pass »** par code d'offre, dans la logique de la sadaqa.
- Bouton **« Je ne peux pas payer »**, qui donne accès sans question.
- Prix régionaux pour le Maghreb et l'Afrique de l'Ouest.
- Un abonnement annuel pour les cycles suivants est à tester après le Ramadan, pas avant.

**Le Pass et le compte [D-20].** Depuis le 14 décembre 2026, le Pass est rattaché au compte. Proposé, à trancher :
- Le serveur garde les droits du Pass en clair : produit, date de fin, plateforme, empreinte de la transaction (section 16.2). Le Pass se retrouve ainsi sur un nouveau téléphone, sur iPhone comme sur Android. Le téléphone fait foi jusqu'à la vérification suivante : sans réseau, un Pass déjà reconnu reste ouvert.
- Nom, identifiant et description de l'achat restent neutres : « Pass 60 jours » (« 60-day Pass »), `pass_60j`, sans habitude nommée (section 7.9, EX-DIS-02).
- « Je ne peux pas payer » : l'accès ainsi donné est-il rattaché au compte, pour suivre la personne sur un nouveau téléphone ? À trancher.
- **Forfait « all »** avec Deen4kids : pas avant la 2.0 de Deen4kids, vers le 15 octobre 2027. Il passerait par un bon signé, porté par le téléphone, jamais d'un serveur à l'autre (section 16.4). Préalables : un même éditeur pour les deux apps sur chaque store ; l'achat reconnu doit aussi être en vente dans l'app qui le reconnaît (règle 3.1.3(b), [Apple](https://developer.apple.com/app-store/review/guidelines/)) ; une question écrite à Apple avant de construire. Sa place dans D-9 est à trancher.

**Question ouverte : après J90 [D-9].** Les fenêtres et les carreaux ne s'arrêtent pas avec le parcours de 90 jours : ils continuent mois après mois, et chaque mois clos rejoint « Mes mois » (section 4.11, **[D-19]**). Ce qui reste gratuit et ce qui devient payant après le parcours n'est pas tranché ; la réponse relève de D-9. « Ton mois » figure déjà dans la liste gratuite ci-dessus ; « Mes mois » ne figure dans aucune des deux listes.

**Règles fixes :**
- Aucune fonction de sécurité derrière un paiement.
- Aucune relance d'achat pendant un Stop, après un écart, dans l'espace discret ou pendant les dix dernières nuits, sauf l'offre de la veille de l'Aïd.
- Aucun compte à rebours commercial.
- Aucun don ni mise d'argent dans l'app en V1. Sur iOS, un don dans l'app n'est possible que pour une association approuvée.
- Prix, durée et nature de l'achat affichés avant l'achat. Lien « Gérer mes achats » visible dans Moi ; « Restaurer mes achats » dans Mon compte.
- Aucun courriel commercial : l'adresse du compte ne sert qu'à se connecter et aux deux avis du compte (EX-CPT-21).

| ID | Exigence | Test |
|---|---|---|
| EX-VAL-01 | Aucune fonction listée comme gratuite n'exige un achat. | Parcours complet du Ramadan sans achat, sur les deux plateformes. |
| EX-VAL-02 | Aucun écran d'achat ne s'affiche pendant un Stop, après un écart, dans l'espace discret, ni du soir de J20 au matin de l'Aïd, sauf l'offre de la veille de l'Aïd. | Revue des déclencheurs d'affichage. |
| EX-VAL-03 | « Je ne peux pas payer » débloque le Pass sans question ni justificatif. | Test du parcours. |

## 20. Conformité (module M1)

**Statut de l'éditeur.**
- **Décision du 4 décembre 2026 (D-2).** App Store : compte « organisation » de la SARL marocaine du décideur, avec son numéro D-U-N-S ; sans D-U-N-S le 11 décembre, un compte individuel sert de secours. Google Play : compte personnel du décideur, qui réside en France ; une société marocaine ne peut pas y vendre.
- Un développeur qui agit dans un but commercial est « trader » au sens du DSA, même avant la vente du Pass : les stores affichent une adresse, un téléphone et un e-mail. Sur l'App Store, ceux de la SARL ; sur Google Play, l'adresse personnelle du décideur, son choix.
- Le compte personnel Google impose un test fermé de 12 testeurs pendant 14 jours, lancé au plus tard le 26 décembre.
- Deux éditeurs selon la plateforme : la politique de confidentialité et les mentions légales nomment le bon responsable sur chacune, et disent qui est responsable du serveur. Pour la SARL s'ajoutent la loi marocaine 09-08 (autorisation de la CNDP pour les données sensibles, transfert vers le serveur de Paris) et sans doute la désignation d'un représentant dans l'Union (RGPD, art. 27). **[Relecture : juriste]**
- **Mise à jour du 14 décembre 2026 [D-20].** Le serveur ne porte plus seulement la cordée : il garde aussi les comptes, le coffre chiffré et les droits du Pass. Le responsable nommé couvre donc tout le serveur. Si la SARL est responsable, l'autorisation de la CNDP et le transfert vers Paris concernent toute l'app, pas seulement la cordée (à vérifier). **[Relecture : juriste]**

**Matrice par pays.**

| Sujet | France | Belgique | Suisse | Maroc, Algérie, Tunisie |
|---|---|---|---|---|
| Texte applicable | RGPD et loi Informatique et Libertés | RGPD | nLPD (loi fédérale révisée, en vigueur depuis le 1er septembre 2023) | Lois 09-08 (Maroc), 18-07 (Algérie), 2004-63 (Tunisie) : détails non vérifiés |
| Données religieuses et de santé | catégories particulières, art. 9 | idem | données sensibles | autorisation préalable probable pour les données sensibles (Maroc ; santé en Tunisie), non vérifié |
| Noyau local, sans échange avec l'éditeur | sans objet depuis D-20 (14 décembre 2026) : chaque personne a un compte sur le serveur ; ligne gardée pour l'historique | idem | idem | idem |
| Compte, coffre chiffré et cordée (serveur dans l'UE) | consentement explicite, AIPD de toute l'app, registre, contrat de sous-traitance avec Supabase (société hors UE) et avec le fournisseur de courriel, transferts possibles analysés dans l'AIPD | idem | transfert vers l'UE admis, à confirmer | à confirmer avant la sortie de l'app dans ces pays, puisque tout le monde a un compte (avant D-20 : avant l'ouverture de la cordée seulement) |
| Âge de consentement seul | 15 ans | 13 ans (non vérifié) | non fixé (discernement) | non vérifié |
| Lignes d'aide | vérifiées | partielles | vérifiées | lacunes |

**Analyse d'impact (AIPD).**
- Une AIPD courte (outil PIA de la CNIL) est faite **avant l'ouverture des cordées**.
- Le registre des traitements est tenu dès que le serveur existe.
- Si l'AIPD n'est pas prête avant la première soumission iOS (P4, entre le 4 et le 8 janvier), ou si la SARL est responsable de la cordée sans avoir l'autorisation de la CNDP (D-2), les cordées sortent dans une mise à jour. **[D-10]**
- **Mise à jour du 14 décembre 2026 [D-20].** La cordée n'est plus la seule fonction qui envoie des données : le coffre de chaque compte part aussi au serveur. L'AIPD doit donc couvrir **toute l'app, avant le premier compte en production**. Le repli « les cordées sortent dans une mise à jour » ne protège plus le lancement : c'est toute l'app qui attend l'AIPD. Proposé, à trancher (Q11) : D-10 devient « AIPD de toute l'app prête avant P4 », et l'AIPD commence cette semaine. Elle traite aussi le rythme d'usage visible par le serveur, la perte totale du coffre et la limite du lien entre un bon du forfait « all » et un compte. **[Relecture : juriste]**

**Chiffrement : ce que la loi demande [D-20].** Proposé, à vérifier avec le juriste.
- **Déclaration à l'ANSSI.** Fournir en France un moyen de cryptologie qui assure la confidentialité demande une déclaration préalable (loi pour la confiance dans l'économie numérique, art. 30 ; décret 2007-663 ; [démarche](https://demarche.numerique.gouv.fr/commencer/declaration-relative-a-un-moyen-de-cryptologie)), environ un mois avant la mise à disposition (probable ; portée exacte à vérifier). Elle était déjà due pour la cordée et la base chiffrée, et rien n'est déposé. Qui la dépose, et quand : Q9 (recommandation : le porteur, éditeur actuel sur les deux stores, d'ici le 16 décembre).
- **Apple, conformité à l'export.** Le chiffrement du système seul (CryptoKit) ne demande aucun document. Un algorithme standard hors du système (libsodium de la cordée et de l'export ; la base chiffrée selon sa source, à vérifier) demande de joindre la déclaration française ; `ITSAppUsesNonExemptEncryption` est fixé en conséquence ([Apple](https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption)). Google Play n'a pas de formulaire d'export ([Google](https://support.google.com/googleplay/android-developer/answer/113770)) ; la loi française vaut quand même.
- **RGPD.** Chez l'éditeur, des données chiffrées ou pseudonymisées restent des données personnelles ([CEPD, lignes directrices 01/2025](https://www.edpb.europa.eu/system/files/2025-01/edpb_guidelines_202501_pseudonymisation_en.pdf)) : le chiffrement ne lève ni l'AIPD, ni le registre, ni le consentement. Il dispense en principe d'informer chaque personne si le coffre fuit (art. 34.3.a), pas si la liste des adresses fuit. Faut-il un délégué à la protection des données (art. 37.1.c) ? À vérifier.
- **Hébergement de données de santé (HDS).** Le chiffrement ne fait ni entrer ni sortir du champ ; seul compte le champ : données recueillies lors d'activités de prévention, de soins ou de suivi, pour le compte d'un patient ou d'un professionnel ([ANS](https://esante.gouv.fr/faq/quel-est-le-champ-dapplication-de-la-legislation-relative-lhebergement-de-donnees-de-sante-caractere-personnel)). Des habitudes notées pour soi sont probablement hors champ ; à confirmer par le juriste ou l'ANS. Si l'HDS s'appliquait, Supabase ne conviendrait plus (aucune certification HDS trouvée, à vérifier).

**Frontière avec le dispositif médical.**
- La destination revendiquée est le **bien-être, les habitudes et la spiritualité**.
- La grille de vocabulaire de la section 15 s'applique à l'app, à la fiche des stores, au site et aux notifications.
- Aucun score n'est interprété (sections 7.4 et 7.5).
- L'app rappelle qu'elle ne remplace pas un avis médical, sur l'accueil, dans Moi et sur la fiche des stores (règle Apple 1.4.1).
- **[Relecture : juriste]** sur l'ensemble, avant la soumission.

**Règles des stores.**

| Règle | Conséquence |
|---|---|
| Apple 4.10 | Blocage, budget du jour et « Mon temps d'écran » gratuits (section 19). |
| Apple, contrat développeur (DPLA, 3.3.3(P)) | L'app doit avoir pour objet principal la gestion de son propre usage du téléphone : la demande d'autorisation Family Controls et la fiche de l'App Store présentent Deen4parents d'abord ainsi, pas d'abord comme une app de contenus religieux. Les données d'usage obtenues par Temps d'écran ou autrement, « budget utilisé » compris, restent sur l'appareil, ne sont partagées avec personne, cordée comprise, et ne servent qu'à la finalité annoncée (EX-BUD-04). |
| Apple 2.5.1 | API publiques seulement. La description de l'App Store mentionne l'intégration avec Temps d'écran. |
| Apple 1.4.1, 5.1.3 | Rappel de l'avis médical ; aucune donnée de santé dans iCloud ni à des fins publicitaires. Depuis D-20, seule la clé de compte va dans le trousseau iCloud, chiffré de bout en bout ; aucune donnée de santé n'y va. Que la règle 5.1.3(ii) l'admette est à vérifier. |
| Apple, classification d'âge | Questionnaire rempli honnêtement (sujets médicaux ou de bien-être, alcool, tabac, sexualité) ; âge fixé à **16+**. Si la note calculée est plus élevée, elle prime : le barème d'Apple classe 18+ les références fréquentes à l'alcool, au tabac ou aux drogues (D-3). Avec D-20 (14 décembre 2026), réponses proposées : alcool, tabac ou drogues « occasionnel » ; thèmes adultes ou suggestifs « occasionnel » ; contenu sexuel ou nudité « aucun » ; information médicale « occasionnel » ; santé et bien-être « oui » ([Apple](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions)). Note calculée probablement 13+, relevée à 16+. Un module 18+ derrière une porte d'âge impose-t-il 18+ à toute l'app ? À vérifier. La fiche affichera une mention générique (« alcool, tabac ou drogues ») : le module Tabac, visible, suffit à l'imposer, et on ne l'évite pas sans mentir (section 7.9). |
| Google, classification (IARC) | Questionnaire rempli avec les mêmes réponses honnêtes. En France, résultat possible PEGI 16 avec le descripteur « Drogues » ([PEGI](https://pegi.info/what-do-the-labels-mean)), à vérifier en remplissant le questionnaire. |
| Apple, App Privacy | Jusqu'au 14 décembre 2026 : « Données non collectées » visé. Depuis D-20, cette étiquette n'est plus atteignable : l'adresse, l'identifiant du compte et les achats sont collectés et déclarés. Pour le coffre chiffré, Apple vise les données gardées « in a readable form » ([Apple](https://developer.apple.com/app-store/app-privacy-details/)) et ne dit rien du chiffrement de bout en bout. Proposé, à trancher (Q16) : poser la question à Apple ; sans réponse avant P4, ne pas déclarer le coffre, avec l'avis écrit du juriste. |
| Apple 5.1.1(v), comptes | Une app sans fonctions importantes liées au compte doit marcher sans connexion. Le verrou et Stop marchent sans compte : risque de refus. Parade : notes de revue sur ce que le compte apporte, compte de revue (section 16.4) ; repli « compte sans adresse » (Q2). La suppression du compte dans l'app est exigée ([Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/)). |
| Apple 5.1.1(ix) | App aux données sensibles, publiée depuis le compte individuel du porteur (D-2, D-14) : risque de refus, probable, à vérifier. |
| Apple 4.8 | Pas de connexion avec Apple ni Google en V1 : la règle ne s'applique pas. Ajouter une connexion Google l'imposerait. |
| Apple 3.1.3(b) | Forfait « all » avec Deen4kids, en 2.0 seulement : l'achat reconnu doit aussi être en vente dans l'app qui le reconnaît (section 19). |
| Apple 2.3.1 ; Google, « Deceptive Behavior » | Pas de fonction cachée : les notes de revue décrivent en clair les modules discrets, le seuil de 18 ans et l'espace discret ([Google](https://support.google.com/googleplay/android-developer/answer/9888077) ; EX-DIS-08). |
| Apple, Family Controls | Autorisation de distribution demandée pour l'app et chaque extension, dès l'ouverture du compte. |
| Google, déclaration santé | Obligatoire, et doit être exacte. Google range les programmes de sortie d'addiction dans « Santé mentale et comportementale », sous Médical. Il exige un compte organisation pour les apps de santé, « comme les apps médicales ». Il ne dit pas si cocher cette case suffit. Non vérifié : poser la question au support de Google avant le 11 décembre. Si la réponse est oui, le compte personnel ne suffit pas : repli sur un compte organisation de la SARL, sans vente du Pass sur Android (D-2). |
| Google, service de premier plan | Type `specialUse`, déclaré dans la console avec sa justification. |
| Google, accessibilité et VPN | **Non utilisés en V1.** |
| Google, test fermé | 12 testeurs pendant 14 jours pour un compte personnel récent. |
| Google, public cible | 16 ans et plus. Google peut compter les 16-17 ans comme des enfants dans certains pays : la politique Familles s'appliquerait alors. À vérifier pour les pays visés. |
| Google, Data safety | Depuis D-20 : adresse, identifiant du compte et achats déclarés. Google n'oblige pas à déclarer des données chiffrées de bout en bout ([Google](https://support.google.com/googleplay/android-developer/answer/10787469)). Proposé, à trancher : ne pas déclarer le coffre, avec l'avis écrit du juriste. |
| Google, suppression du compte | Suppression dans l'app et par une page web, lien déclaré dans Data safety ([Google](https://support.google.com/googleplay/android-developer/answer/13327111) ; EX-CPT-15, EX-CPT-16). |

**Droit de la consommation.**
- Prix, durée et renouvellement sont affichés avant l'achat.
- Le Pass n'est pas un abonnement renouvelable, donc pas de tacite reconduction.
- Si un abonnement est ajouté plus tard, la résiliation électronique gratuite est obligatoire (article L215-1-1 du code de la consommation).
- Le renoncement au droit de rétractation pour un contenu numérique fourni immédiatement demande l'accord exprès de l'acheteur (article L221-28).

**Documents.** Avant la soumission, accessibles en deux gestes dans l'app et liés depuis les fiches :
- politique de confidentialité d'une page, avec le tableau exact de ce qui sort (section 16.2). Jusqu'au 14 décembre 2026, son titre était « Tes prières et tes combats restent sur ton téléphone » : c'est faux depuis D-20. Titre proposé, à trancher : « Ce que ton compte garde, et ce que nous ne pouvons pas lire ». Elle ne nomme ni le porno ni l'alcool (EX-DIS-01) ; elle dit les 7 jours des sauvegardes et des journaux, le fournisseur de courriel et le rythme d'usage visible par le serveur ;
- mentions légales ;
- CGU, avec le compte obligatoire, la phrase sur la perte totale du coffre (section 16.4) et la suppression du compte ;
- conditions de vente ;
- page « Ce que nous ne faisons pas » ;
- page web de suppression du compte (`deen4parents.app/supprimer`, section 16.4).

**Autres textes.**
- **AI Act** : sans objet en V1, qui n'a pas d'assistant conversationnel.
- **Acte européen sur l'accessibilité** : les microentreprises en sont exemptées pour les services, mais la section 21 s'applique quand même.
- **Cyber Resilience Act** : une adresse de signalement de sécurité est publiée (`security.txt` sur le site). Depuis le 11 septembre 2026, une vulnérabilité activement exploitée ou un incident grave se signale sous 24 heures au CSIRT national, par la plateforme unique de l'ENISA (règlement 2024/2847, art. 14).
- **Violation de données** : une violation de données de la cordée se notifie à la CNIL sous 72 heures, sauf risque improbable (RGPD, art. 33). Depuis D-20 (14 décembre 2026), cela vaut pour toute violation du serveur : comptes, coffre, droits du Pass, cordée. Une fuite du coffre seul, illisible, dispense en principe d'informer chaque personne (art. 34.3.a) ; une fuite des adresses, non, car être inscrit révèle une pratique religieuse. Les deux marches à suivre, incident et violation, sont écrites avant la sortie. **[Relecture : juriste]**

**Communication.** Toute collaboration avec un créateur porte la mention « Publicité » ou « Collaboration commerciale » (loi n° 2023-451). Ni faux comptes, ni avis payés.

| ID | Exigence | Test |
|---|---|---|
| EX-CNF-01 | Aucun des termes interdits n'apparaît dans l'app, la fiche des stores, le site ou les notifications : traiter, soigner, guérir, sevrage, thérapie, thérapeutique, cliniquement, diagnostic, dépendance, rechute, addict, accro. Seul l'écran de sécurité alcool peut nommer un risque médical. | Recherche automatique en CI sur les fichiers de chaînes, la fiche et le site. |
| EX-CNF-02 | La mention « Deen4parents ne remplace pas un avis médical » est visible sur l'accueil, dans Moi et sur les fiches. | Revue. |
| EX-CNF-03 | Les déclarations App Privacy et Data safety correspondent à la capture réseau. | Comparaison avant chaque soumission, avec la colonne « Quitte l'appareil » de la section 16.2 (D-20). |
| EX-CNF-04 | Politique de confidentialité, mentions légales, CGU et conditions de vente sont accessibles en deux gestes. | Revue. |
| EX-CNF-05 | Aucun texte ne présente le niveau Strict comme impossible à contourner. | Recherche de « impossible », « inviolable », « incontournable ». |
| EX-CNF-06 | La déclaration de chiffrement à l'ANSSI est déposée au moins un mois avant la mise à disposition en France, et la conformité à l'export déclarée chez Apple correspond aux bibliothèques de chiffrement réellement intégrées (D-20). | Accusé de réception de l'ANSSI daté ; revue des dépendances face à `ITSAppUsesNonExemptEncryption` avant chaque soumission. |

## 21. Accessibilité et langues

| ID | Exigence | Test |
|---|---|---|
| EX-ACC-01 | Contrastes de texte AA au minimum, mesurés sur les couleurs de `charte.md`. | Outil de contraste sur chaque paire texte et fond. |
| EX-ACC-02 | Les états des fenêtres se distinguent sans la couleur : tenue pleine, en terre texturée, reprise avec filet, dispense hachurée, à venir en contour. | Capture en niveaux de gris : six états distincts. |
| EX-ACC-03 | Chaque fenêtre a une étiquette VoiceOver : « Fenêtre Asr à Maghrib, tenue ». | Parcours VoiceOver complet de l'accueil et de l'écran « Ton mois ». |
| EX-ACC-04 | Toutes les tailles de texte dynamiques jusqu'à AX3 restent lisibles sans troncature des actions. | Captures en AX3 de chaque écran. |
| EX-ACC-05 | Avec « Réduire les animations », la respiration et la vague deviennent un décompte en texte. | Réglage activé : aucune animation continue. |
| EX-ACC-06 | Zones tactiles de 44 × 44 points au minimum. | Inspection de la hiérarchie des vues. |
| EX-LNG-01 | Toutes les chaînes sont externalisées. Aucun texte en dur dans le code. | Analyse statique en CI. |
| EX-LNG-02 | L'arabe s'affiche avec une police qui le prend en charge et dans le bon sens, isolé du texte français. | Captures de l'écran 12 et du Stop pendant le jeûne. |
| EX-LNG-03 | Dates et heures au format français (« 18 h 17 », « vendredi 19 février ») ; date hégirienne disponible. | Revue des écrans. |

## 22. Hors périmètre de la V1

| Élément | Raison | Quand |
|---|---|---|
| Accessibilité Android (niveau Strict) | Examen Play long, avec une vidéo et une divulgation dédiée ; rejets fréquents. | V1.1, après une première publication |
| Anglais, arabe complet | Le français d'abord. | Après l'Aïd |
| Vérification de la prière par caméra, NFC ou capteurs | Intrusive, déjà prise par des concurrents, contraire au principe. | Jamais pour la caméra ; NFC à étudier |
| Toute fonction d'IA générative | Risque de citations inventées et de conseils de santé non validés. | Pas avant une évaluation dédiée |
| Discussion libre dans la cordée | Modération impossible pour une petite équipe. | À étudier |
| Live Activity, Apple Watch | Effort moyen ; la V1 a d'abord besoin d'un Stop fiable. | V1.1 |
| Données réelles de temps d'écran dans l'app iOS (UE, iOS 26.4 et plus) | Autorisation incertaine, délais ; une seule app par appareil peut les recevoir ; appareil et compte de l'UE seulement, accès perdu hors de l'UE (Omra par exemple) ; clause 3.3.3(P) ; les domaines visités peuvent relever de l'article 9 du RGPD (AIPD). | V2 |
| Flou de la nudité dans les apps et le navigateur | Impossible dans les autres apps sur iOS. Extension Safari ou accessibilité Android : examen des magasins long, aucun bénéfice démontré, effets indésirables possibles. Reporté le 4 décembre 2026 **[D-18]** ; `recherche/flou-nudite.md`. Extensions de navigateur examinées le 6 décembre : aucune à recommander, et Chrome n'en accepte aucune sur téléphone (section 9 du même rapport). Le filtre de contenu adulte reste en V1. | Après l'Aïd, à réétudier |
| Réserve d'urgence du budget du jour | Elle aide à persévérer dans un essai, mais ajoute un réglage. | V1.1, selon les retours |
| Friction renforcée quand le budget est utilisé | Pas de preuve qu'elle fasse mieux que le bouclier simple ; risque de colère contre l'app. | Non prévu |
| Siri avancé | Indisponible dans l'UE. | Non prévu |
| Plusieurs téléphones actifs sur un même compte | La V1 en garde un seul (section 16.4, Q17) ; les règles de fusion sont écrites. Jusqu'au 14 décembre 2026, cette ligne disait « Comptes et synchronisation entre appareils : contraire au principe tout sur l'appareil ; export chiffré à la place ». D-20 rend le compte obligatoire : la ligne est remplacée. | Après l'Aïd |
| Passkey qui ouvre le coffre (extension PRF) | Documentée sur iOS 18, pas pour les apps Android natives (section 16.4). | V2 |
| Forfait « all » avec Deen4kids | Attend Famille+, dans la 2.0 de Deen4kids, et l'accord écrit d'Apple et de Google (section 19). | 2.0 de Deen4kids, vers le 15 octobre 2027 |
| Code propre à l'espace discret ; réglage « Des enfants utilisent parfois ce téléphone » | Face ID retombe sur le code du téléphone (section 16.4, Q22 et Q23). | Après l'Aïd |

## 23. Critère de sortie de l'étape 1

- [x] Chaque écran a sa description, ses règles et ses textes.
- [x] Les exigences portent un identifiant et un test.
- [x] Sections 19 et 20 complétées.
- [ ] Questions de `decisions.md` tranchées par le décideur.
- [ ] Relecture du décideur en se projetant dans chaque écran.
- [ ] Textes marqués **[Relecture]** approuvés par les trois validateurs.
