# Cahier des charges

Étape 1 du framework « De l'idée à la production » (v1.1). Ce fichier est la **source de vérité** du produit. L'agent codeur ne doit rien avoir à inventer : si une question n'a pas de réponse ici, il s'arrête et la pose.

- **Version** : 0.1, 4 décembre 2026. Brouillon à relire par le décideur.
- **Nom** : « Deen4grands » (« Deen4parents » en anglais), l'app des grands (parents ou adultes), en complément de Deen4kids, l'app des enfants du même porteur. Tranché le 14 décembre 2026 ; les noms de travail « Junna » et « Mahla » sont abandonnés. Voir `decisions.md`, D-4.
- **Ordre de priorité entre les fichiers** : ce cahier des charges, puis `registre-des-modeles.md` pour les seuils, puis les planches de `design/`, puis `charte.md`. Si une planche contredit ce fichier, ce fichier gagne et la planche est corrigée.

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
| Mineurs | L'app est **réservée aux 16 ans et plus**, avec une porte d'âge déclarative à l'accueil et une classification 16+ sur l'App Store. Sur Google Play, la classification vient du questionnaire IARC et ne se choisit pas : le public cible est réglé sur 16 ans et plus. En France, le consentement d'un mineur de moins de 15 ans exige celui d'un parent (art. 45 de la loi Informatique et Libertés). Le seuil de 16 ans évite ce cas sans exclure les lycéens. Les modules Alcool et Regard sont réservés aux 18 ans et plus. **Aucun mode parental** ne permet d'imposer le verrou à un enfant. **[D-3]** |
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
| Mes mois | `MonthArchive` | Les mois clos, rangés sur l'appareil. En anglais : « My months ». |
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
- Le décompte des jours de jeûne à rattraper est une option de la Pause, désactivée par défaut, stockée seulement sur l'appareil.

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
- Le mois clos est rangé dans « Mes mois », sur l'appareil (sections 12.2 et 16.2). Il s'y montre fermé, sans gouttière.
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
  - Sur iOS, Apple ne documente que l'exemption de cette app. Pour Messages et Plans, l'accueil demande de les choisir comme apps toujours ouvertes (accueil 4/6, section 12.2), sauf si le prototype montre qu'iOS ne les bloque jamais. Téléphone et Réglages : à vérifier au prototype.
- L'utilisateur peut ajouter jusqu'à 10 apps à la liste : banque, transports, santé, messagerie professionnelle.
- **Deen4kids** est toujours ouverte elle aussi (choix du décideur, 14 décembre 2026, **[D-4]**). C'est l'app des enfants du même porteur ; elle s'utilise sur le téléphone d'un parent. Son rituel, « le cercle du soir » de Deen4kids, a lieu le soir, souvent après l'iftar : donc pendant la pause de Maghrib ou d'Isha. Rien ne la met en pause : ni le verrou, même avec « tout sauf l'essentiel », ni Stop, ni la friction, ni le budget du jour.
  - Sur Android, l'exemption est automatique si Deen4kids est installée. L'app la reconnaît à son identifiant de paquet, à reporter quand il sera fixé : il suivra le domaine de Deen4kids (`architecture.md`, section 4.4).
  - Sur iOS, Apple ne donne à l'app que des jetons opaques, choisis par l'utilisateur dans le sélecteur du système ([Apple, FamilyActivityPicker](https://developer.apple.com/documentation/familycontrols/familyactivitypicker)) : l'app ne peut pas désigner Deen4kids d'elle-même. L'étape de l'accueil qui demande Messages et Plans propose donc : « Deen4kids est sur ce téléphone ? Ajoute-la : elle restera toujours ouverte. » Le bouton « Ajouter Deen4kids » ouvre le sélecteur ; l'utilisateur y coche Deen4kids. Le même bouton reste dans Réglages, avec les apps toujours ouvertes, pour qui l'installe plus tard. Une fois Deen4kids ajoutée, l'app retire son jeton de tout ce qu'elle met en pause : verrou, Stop, friction, budget du jour (`architecture.md`, section 4.2).
  - Deen4kids a sa propre place : elle ne compte pas dans le plafond de 10 apps. Choix de l'agent, à confirmer par le décideur.
- Le bouclier rappelle : « Les appels et l'urgence restent disponibles. »

### 5.8 Horaires de prière

**Calcul.** Le calcul se fait localement, sur l'appareil, avec la bibliothèque adhan (MIT). Rien n'est envoyé à un serveur.

**Lieu.**
- Choix d'une ville dans une liste, ou localisation demandée une seule fois, « pendant l'utilisation ».
- Les coordonnées sont arrondies à deux décimales (environ un kilomètre) et stockées seulement sur l'appareil.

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

Option des réglages. L'utilisateur crée un code Temps d'écran dans les Réglages d'iOS et le confie à un proche. Selon une source tierce ([Tech Lockdown, avril 2026](https://www.techlockdown.com/articles/ios26-update-screen-time-protected-app-permissions)), depuis iOS 26.4, ce code protège la révocation de l'accès de l'app, si les restrictions « Contenu et confidentialité » sont activées. Apple ne le documente pas : à vérifier au prototype avant de rédiger la démarche. L'app explique la démarche pas à pas. **Elle ne connaît jamais le code et ne contacte jamais le proche de confiance.**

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
| EX-VER-08 | La méthode et l'école d'Asr sont affichées à côté de toute liste des horaires de prière, dans la même vue. | Revue de l'écran 15 et de l'accueil 2/6. |
| EX-VER-09 | Le contenu suit le jour n du Ramadan de l'utilisateur. | Décaler le début d'un jour : la leçon 1 s'affiche le jour confirmé par l'utilisateur. |
| EX-VER-10 | Une journée en Pause ne pose aucun bouclier de prière. | Activer la Pause à 10 h : aucun bouclier à Dhuhr ni aux prières suivantes de la journée. |
| EX-VER-11 | Le comptage du téléphone posé s'interrompt sans repartir à zéro quand on reprend le téléphone. | Poser 4 min, reprendre, reposer 2 min : les apps se rouvrent. |
| EX-VER-12 | Le début de chaque mois suit l'autorité de référence ; le décalage réglé par l'utilisateur prime sur le fichier. | Fichier de test qui fixe le 1er d'un mois hors Ramadan, après un mois de 29 jours : la grille commence au Maghrib qui ouvre ce jour ; avec un décalage d'un jour plus tard, au Maghrib suivant. |
| EX-VER-13 | La question du soir du 29 n'est posée que pour le Ramadan et l'Aïd. | Simuler le soir du 29 Sha'ban, du 29 Ramadan et du 29 Rajab : la question apparaît les deux premiers soirs seulement. |
| EX-VER-14 | Aucun décalage ne donne à un mois moins de 29 jours ni plus de 30. | Mois de 30 jours selon le fichier : le décalage d'un jour plus tard du mois suivant n'est pas proposé. |
| EX-VER-15 | Deen4kids n'est jamais mise en pause : ni par le verrou, option « tout sauf l'essentiel » comprise, ni par Stop, ni par la friction, ni par le budget du jour. Sur Android, sans aucun réglage ; sur iOS, dès qu'elle est ajoutée (section 5.7). | Android, avec une app de test qui porte l'identifiant de paquet de Deen4kids (à reporter quand il sera fixé) : pendant une pause de Maghrib en « tout sauf l'essentiel », pendant un Stop, friction active, puis budget utilisé, elle s'ouvre sans écran superposé. iPhone : ajouter une app par « Ajouter Deen4kids », la mettre aussi dans la sélection des apps à risque, seule puis par sa catégorie ; même parcours : aucun bouclier. |
| EX-VER-16 | Sur iOS, l'étape de l'accueil qui demande Messages et Plans propose d'ajouter Deen4kids. Deen4kids ne compte pas dans le plafond de 10 apps ajoutées par l'utilisateur. | Installation neuve sur iPhone, accueil 4/6 : la phrase « Deen4kids est sur ce téléphone ? Ajoute-la : elle restera toujours ouverte. » et le bouton « Ajouter Deen4kids » apparaissent ; le bouton ouvre le sélecteur du système. Ajouter 10 apps à la liste, puis Deen4kids : aucun message de plafond. |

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

L'accueil (étape 6 de l'intégration) propose : « Choisis ton geste Stop ». Il explique comment ajouter le contrôle au Centre de contrôle et, sur les iPhone équipés, comment l'affecter au bouton Action.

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

L'utilisateur choisit **une ou deux habitudes** (écran 14) et peut en ajouter plus tard, jusqu'à quatre. Les choix sont stockés sur l'appareil. Personne ne les voit, pas même la cordée.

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

**Données.** Seuls le fait qu'une réponse ait été positive et la date sont conservés. Les réponses question par question ne le sont pas.

**Discrétion.**
- Le module vit dans l'espace discret, derrière Face ID.
- Son nom n'apparaît ni sur l'accueil, ni dans une notification, ni dans un widget.
- Il n'a aucune fonction sociale : pas de cordée, pas de carte, pas de compteur public.

**Calendrier.** La communication sur l'alcool commence 3 à 4 semaines avant le Ramadan, pour laisser le temps de consulter (voir `lancement.md`).

**Aide.**
- Alcool Info Service : 0 980 980 930, 7 jours sur 7, de 8 h à 23 h, anonyme et non surtaxé. Horaires à confirmer par un appel avant la soumission : le site indique 8 h à 23 h dans son texte, 8 h à 2 h dans le texte de son logo.
- Urgence : numéros de l'annuaire selon la région (15 ou 112 en France, 112 en Belgique, 144 en Suisse).

**[Relecture : addictologue]** sur tous les textes et tous les seuils de ce module.

### 7.5 Garder mon regard

**Accès.**
- Réservé aux 18 ans et plus.
- Activé volontairement, dans l'espace discret, derrière Face ID.
- Le nom par défaut est « Regard » ; l'utilisateur peut le renommer.
- Il n'apparaît dans aucun widget, aucune notification nominative, aucune capture promotionnelle, aucune mécanique de partage.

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
| EX-HAB-09 | Le module Alcool est fermé à qui a déclaré moins de 18 ans. | Choisir « 16-17 ans » : l'option Alcool n'apparaît pas à l'écran 14. |
| EX-HAB-04 | Ni le mot « alcool » ni le nom du module Regard n'apparaissent hors de l'espace discret, du choix des habitudes (écran 14) et du repérage alcool (écran 16 compris). | Revue des notifications, widgets, écran 01, carte de l'Aïd, cordée. |
| EX-HAB-05 | L'espace discret exige Face ID, Touch ID ou le code de l'appareil à chaque ouverture, et se reverrouille après 60 secondes en arrière-plan. | Ouvrir l'espace, passer 61 s dans une autre app, revenir : authentification demandée. |
| EX-HAB-06 | Le module Regard est fermé à qui a déclaré moins de 18 ans. | Déclarer 17 ans : l'option n'apparaît pas à l'écran 14. |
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
| Budget utilisé | Les apps à risque affichent le bouclier de friction (écran 07) dans une variante : « Ton budget du jour est utilisé. Ce n'est pas un écart : il repart au Maghrib. » (« il repart demain » si la journée va de minuit à minuit). Deux choix : « Je m'arrête là » et « Prolonger ». « Prolonger » ouvre Deen4grands sur une attente de 2 minutes, avec Stop à portée de main, puis ouvre une séance de 15 minutes. On peut prolonger autant de fois qu'on veut. |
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
  - pied d'écran : « Données de Temps d'écran, visibles seulement ici. Deen4grands ne les lit pas et ne les envoie nulle part. » Sur Android : « Deen4grands les garde sur ton téléphone et ne les envoie nulle part. »
  - Sur iOS, la vue est rendue par l'extension Report : l'app ne voit jamais les chiffres. Le rapport couvre un mois environ ; il ne montre peut-être que les jours qui suivent l'autorisation (non vérifié, à tester au prototype). Si l'extension n'est pas autorisée à temps, un guide vers Réglages, Temps d'écran la remplace (`risques.md`, R1). Si les données du système sont incohérentes (jour vide, total impossible), la vue le dit au lieu d'afficher le chiffre.
  - Les apps et sites choisis dans le module Regard n'y figurent jamais hors de l'espace discret.
- **Nulle part ailleurs** : ni écran « Ton mois », ni widget, ni écran verrouillé, ni cordée, ni carte de partage, ni texte de notification chiffré. Le contrat d'Apple interdit de partager les données d'usage obtenues par Temps d'écran (DPLA, 3.3.3(P)) ; l'information « budget utilisé » en fait partie.

**Limites du téléphone.** Un écran d'aide, « Ajouter une limite du téléphone », donne les étapes pour les limites d'apps d'iOS et le Bien-être numérique d'Android. Aucun lien direct vers ces réglages n'est public : le guide est un pas-à-pas en texte et en captures. Il dit honnêtement que, sur iOS, une limite d'app peut être ignorée d'un geste ; un code Temps d'écran gardé par un proche (mode Confiance, section 5.10) peut l'empêcher, ce qu'Apple ne documente pas clairement (à vérifier au prototype).

**Gratuit.** Le budget et ses vues sont gratuits (section 19).

| ID | Exigence | Test |
|---|---|---|
| EX-BUD-01 | Le budget ne change l'état d'aucune fenêtre ni les trente carreaux. | Utiliser tout le budget pendant une fenêtre : fenêtre toujours en cours, aucun écart, carreaux inchangés. |
| EX-BUD-02 | « Prolonger » reste toujours disponible ; la séance s'ouvre après l'attente de 2 minutes. | Toucher « Prolonger » : rien à 1 min 50 ; séance ouverte à 2 min, de 15 min. |
| EX-BUD-03 | Aucun chiffre de temps d'écran n'apparaît sur l'accueil (hors la ligne fixe du budget choisi), l'écran « Ton mois », le widget, l'écran verrouillé, la cordée, les cartes de partage ni dans une notification. | Revue des écrans et des chaînes. |
| EX-BUD-04 | Aucune donnée de temps d'écran, ni l'information « budget utilisé », ne quitte l'appareil. | Capture du trafic sur 7 jours avec le budget actif. |
| EX-BUD-05 | « Ce chiffre me semble faux » lève le bouclier du budget pour la journée en moins de 2 secondes. | Chronométrer sur un iPhone et un Android. |
| EX-BUD-06 | Sur iOS, l'app ne lit aucune minute d'usage en V1 ; la vue détaillée vient de l'extension Report. | Revue du code : aucun appel à `activityData`. |
| EX-BUD-07 | Les apps et sites du module Regard n'apparaissent pas dans « Mon temps d'écran » hors de l'espace discret. | Choisir un site dans Regard : absent de la vue ouverte depuis l'accueil. |
| EX-BUD-08 | Le bouclier du budget se lève au début de la journée suivante, même si l'app n'a pas été ouverte. | Utiliser le budget, ne plus ouvrir l'app, verrou des prières désactivé pour le test : bouclier du budget levé à Maghrib (ou minuit). |
| EX-BUD-09 | Aucun texte ne parle de budget raté, dépassé ou d'échec. | Grille de vocabulaire en CI. |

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
| Scène future | Texte libre ou note vocale de 60 secondes au plus, stockée sur l'appareil. Rejouée sur demande dans Stop, étape 2. |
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
  - Elle ne s'active qu'à partir de 5 membres : « Actif : il fallait 5 membres, vous êtes 6. » Dans un groupe plus petit, un total suffirait à deviner qui n'a pas tenu.
  - Chaque membre choisit un pseudonyme, et seules les initiales s'affichent.
  - Le pseudonyme et les réponses circulent **chiffrés de bout en bout**. La clé de la cordée voyage dans le lien d'invitation, dans la partie que le navigateur n'envoie pas au serveur. Le serveur ne stocke que des messages chiffrés, rattachés à un jeton aléatoire propre à la cordée, jamais à un appareil ou à une personne. Ce sont les téléphones des membres qui comptent les réponses (voir `architecture.md`).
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
- **Quitter la cordée** efface l'appartenance sur le téléphone tout de suite, et sur le serveur sous 24 heures.
- **Fin de la cordée.** Elle s'efface 30 jours après la fin de Chawwal, ou plus tôt si le dernier membre la quitte.

### 10.2 Le binôme

Une personne de confiance, hors de l'app. L'app ne lui envoie rien d'elle-même.

- Les boutons « Écrire à Sara » (écran 12) et « Écrire à mon binôme » (Stop) ouvrent la feuille de partage du système avec un texte prérempli.
- L'utilisateur choisit l'app de messagerie et peut modifier le texte avant l'envoi.

### 10.3 Exigences

| ID | Exigence | Test |
|---|---|---|
| EX-CER-01 | Une cordée de moins de 5 membres n'affiche aucun résultat. | Cordée de 4 : l'écran indique « il faut 5 membres ». |
| EX-CER-02 | Le serveur ne reçoit que des messages chiffrés, accompagnés d'un jeton aléatoire propre à la cordée (sans lien avec l'appareil ni avec la personne), et ne détient jamais la clé de la cordée. | Capture du trafic réseau pendant une semaine de test ; revue du schéma de la base ; tentative de lecture des messages depuis le serveur : impossible. |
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
| 10 | Carte de l'Aïd | Voir section 11. | 11 |
| 11 | Cordée | Initiales, engagement, état d'activation, résultat de la nuit, sept derniers jours, « La cordée voit combien ont tenu, jamais qui », boutons « Encourager » et « Inviter ». | 10 |
| 12 | Leçon du jour | Question de rappel, idée, mot arabe, phrase à transmettre, « Écrire à Sara ». | 9.2 |
| 13 | Accueil 1/6 | « Cinq nouveaux départs par jour. » Carreau légendé. | 4 |
| 14 | Accueil 3/6 | Choix des habitudes. | 7.1 |
| 15 | Réglages du verrou | Niveaux, description, règle d'assouplissement, prières, horaires avec méthode, apps toujours ouvertes. | 5 |
| 16 | Sécurité alcool | Voir section 7.4. | 7.4 |

### 12.2 Écrans décrits, non dessinés

L'agent codeur les construit avec les composants des planches existantes. Aucun nouveau composant n'est créé sans accord.

| Écran | Contenu |
|---|---|
| Accueil 2/6 : lieu et méthode | Ville ou localisation ; « Quelle mosquée ou quelle méthode suis-tu ? » ; école d'Asr ; autorité de référence. Texte d'aide sur l'écart des méthodes. |
| Accueil 4/6 : Temps d'écran | Explication en trois phrases, puis demande d'autorisation du système. Sélecteur d'apps et de sites à risque, avec un rappel de choisir aussi les sites. Sur iOS, ensuite, les apps toujours ouvertes (section 5.7) : choix de Messages et Plans, puis « Deen4kids est sur ce téléphone ? Ajoute-la : elle restera toujours ouverte. » avec le bouton « Ajouter Deen4kids ». Mention : « Tu pourras tout désactiver à tout moment. » |
| Accueil 5/6 : verrou | Version simplifiée de l'écran 15 ; possibilité de passer. |
| Accueil 6/6 : ton geste Stop | Ajouter le contrôle au Centre de contrôle (animation), bouton Action si disponible, autorisation des notifications. |
| Âge | Une question à l'accueil : « Quel âge as-tu ? » Tranches : moins de 16 ans, 16-17 ans, 18 ans et plus. « Moins de 16 ans » affiche : « Deen4grands est réservé aux 16 ans et plus. Parles-en à un adulte de confiance si une habitude te pèse. » L'app s'arrête là et ne stocke rien. Effets des autres tranches : sections 2 et 7.5. |
| Verrou de l'app | Option des réglages : ouvrir Deen4grands demande Face ID, Touch ID ou le code. Option d'icône neutre parmi les icônes de remplacement d'iOS et d'Android. |
| Pause | Un interrupteur, une phrase, l'option « garder mes habitudes en cours », l'option « compter les jeûnes à rattraper ». |
| Espace discret | Authentification, liste des modules discrets, compte propre à chaque module, carte d'urgence, réglage « compter dans mon mois ». |
| Accueil du module Regard | Trois questions (section 7.5), choix du nom du module, filtre web. |
| Dépistage alcool | Une question par écran, barre de progression, « Pourquoi cette question ? » |
| Aide immédiate | Voir section 17. |
| Plans | Liste des plans si-alors, création, modification. |
| Bilan hebdomadaire | Voir section 9.4. |
| Mes mois | Ouvert depuis l'écran « Ton mois ». Les mois clos, du plus récent au plus ancien : nom du mois et année (« Ramadan 1448 »), grille fermée, sans gouttière, et compteurs du mois (tenues, reprises, jours de dispense). Avant le premier mois clos : « Quand ton mois est complet, il se range ici. » Aucune carte pour un autre mois que le Ramadan (section 11). Sections 4.11 et 16.2. |
| Budget du jour | Proposé après la ligne de base, puis dans Réglages. La ligne de base, la suggestion et son calcul en une phrase, le choix par pas de 5 minutes. Rappel : « Ce n'est pas un écart si tu l'utilises en entier. » Désactiver en un geste. Section 7.8. |
| Mon temps d'écran | Voir section 7.8. Ouvert depuis la carte Défilement et le bilan du vendredi. |
| Ajouter une limite du téléphone | Pas-à-pas en texte et en captures, pour iOS et pour Android. Section 7.8. |
| Réglages | Verrou, apps à risque, apps toujours ouvertes, seuil tunnel, budget du jour, heures calmes, notifications, alarmes, mode voyage, option ja'farite, vendredi, autorité de référence et décalage d'un jour du début d'un mois (section 5.9), mode Confiance, langue, données. |
| « Mes apps restent bloquées » | Accessible depuis Réglages et depuis la FAQ. Lève tous les boucliers et arrête toutes les surveillances. Confirmation en un geste. |
| Mes données | Exporter (fichier chiffré par une phrase choisie), Tout effacer (confirmation), tableau exact de ce qui quitte le téléphone (cordée seulement). Aucun indicateur d'usage n'est envoyé (section 18). |
| Ce que nous ne faisons pas | Page publique, aussi dans l'app : pas de compte obligatoire, pas de publicité, pas de traceur, pas de vente de données, pas de localisation envoyée, pas de vérification de la prière. Rappel factuel des affaires de revente de données de localisation par des apps musulmanes (2020 et 2021), sans nommer d'app ni d'éditeur. **[Relecture : juriste]** |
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
- **Aucun classement, badge ni compteur d'actes d'adoration.** L'app ne garde aucun historique des prières déclarées : l'état du verrou du jour s'efface à Fajr le lendemain.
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
| EX-REL-03 | L'app ne stocke aucun historique de prière au-delà du jour en cours. | Inspection du stockage après une semaine d'usage : aucune donnée de prière antérieure à hier. |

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

- **Tout reste sur l'appareil**, sauf la cordée, facultative et chiffrée de bout en bout.
- **Objectif : l'étiquette « Données non collectées »** sur l'App Store, et une déclaration équivalente sur Google Play. Selon Apple, les données traitées seulement sur l'appareil ne sont pas « collectées ». Selon la CNIL, le RGPD ne s'applique pas au logiciel d'une app qui garde les données sur l'appareil, sans connexion extérieure ni service à distance ([recommandation « applications mobiles »](https://www.cnil.fr/sites/cnil/files/2024-09/recommandation-applications-mobiles.pdf), section 3.3). Deen4grands a une cordée : ce cas ne s'applique pas tel quel. Le juriste dit si le noyau local en relève. Sinon, l'AIPD couvre toute l'app. **[Relecture : juriste]**
- **Pas de compte obligatoire.** Pas de publicité. Aucun kit tiers d'analyse, d'attribution, de publicité ou de rapport de plantage : seuls ceux d'Apple et de Google sont utilisés.
- **Chiffrement.**
  - Les données sensibles sont chiffrées, avec la protection de fichier complète d'iOS.
  - Elles sont **exclues de la sauvegarde iCloud**.
  - L'utilisateur peut exporter un fichier chiffré et le restaurer.
- **Pas de journaux personnels.** Aucune donnée personnelle dans les journaux techniques.
- **Effacer tout** se fait en un geste et ne laisse rien sur l'appareil ni sur le serveur.

### 16.2 Inventaire

| Donnée | Catégorie | Lieu | Durée | Quitte l'appareil |
|---|---|---|---|---|
| Ville ou coordonnées arrondies | localisation | appareil | jusqu'à suppression | non |
| Méthode, école, autorité, décalage du début d'un mois, réponses du soir du 29, option ja'farite | convictions religieuses (art. 9) | appareil | jusqu'à suppression | non |
| État du verrou du jour | convictions religieuses (art. 9) | appareil, groupe d'apps | effacé à Fajr le lendemain | non |
| Habitudes choisies | santé ou vie sexuelle (art. 9) | appareil | jusqu'à suppression | non |
| États des fenêtres | santé (indirect) | appareil | 120 jours, puis agrégés par mois ; le dessin des mois clos est gardé à part (ligne suivante) | non, sauf l'image partagée volontairement |
| Mois clos (« Mes mois ») : mois et année hégiriens, premier jour retenu, nombre de jours, état de chaque fenêtre de chaque jour, compteurs du mois | santé (indirect) | appareil | jusqu'à suppression (« Tout effacer ») | non, sauf la carte de l'Aïd partagée volontairement |
| Niveau d'orientation alcool et date | santé (art. 9) | espace discret | jusqu'à suppression | non |
| Données du module Regard | vie sexuelle (art. 9) | espace discret | jusqu'à suppression | non |
| Case « Orienter vite » du module Regard (RM-ORI-02) | vie sexuelle (art. 9), peut-être relative aux infractions (art. 10) | jamais conservée | aucune : elle affiche le message, puis s'efface | non |
| Plans, phrases, scènes futures, notes vocales | potentiellement santé | appareil | jusqu'à suppression | non |
| Âge déclaré (tranche) | donnée ordinaire | appareil | jusqu'à suppression | non |
| Ligne de base, budget du jour, jours dans le budget, fausses alertes signalées | usage de l'appareil | appareil | jusqu'à suppression | non |
| Budget utilisé aujourd'hui (oui ou non) | usage de l'appareil, données Temps d'écran (contrat Apple) | appareil, groupe d'apps | effacé au début de la journée suivante | non |
| Temps d'écran détaillé, iOS | usage de l'appareil | système iOS ; affiché par l'extension Report, jamais lu par l'app | selon iOS | non |
| Minutes d'usage par app et par fenêtre, Android | usage de l'appareil | appareil, exclu de la sauvegarde | 40 jours | non |
| Cordée : identifiant de la cordée, jeton aléatoire du membre, messages chiffrés (pseudonyme, réponse à l'engagement) | illisible par l'éditeur | serveur dans l'UE | 30 jours après la fin de Chawwal, ou 24 heures après le départ du membre | oui, chiffré de bout en bout |
| Fichier de configuration public (premier jour de chaque mois hégirien selon chaque autorité, Ramadan et Aïd compris ; annuaire ; interrupteurs de sécurité) | aucune donnée personnelle | téléchargé depuis un hébergement statique, sans journal d'accès conservé par l'éditeur ; journaux de l'hébergeur à vérifier | — | requête sans donnée personnelle |
| Achats | financière | Apple ou Google | selon le store | chez Apple ou Google seulement |

- **Base légale** : le consentement explicite. Il est recueilli à l'accueil, en clair, pour chaque catégorie.
- L'analyse d'impact (AIPD), la matrice par pays et la frontière avec le dispositif médical sont traitées à la section 20. **[Relecture : juriste]**

### 16.3 Exigences

| ID | Exigence | Test |
|---|---|---|
| EX-DON-01 | Hors cordée, l'app n'émet aucune requête réseau contenant une donnée de l'inventaire. | Capture du trafic sur 7 jours d'usage, sans cordée : seules restent les requêtes vers le fichier de configuration public et vers les services d'Apple ou de Google. |
| EX-DON-05 | En mode avion, toutes les fonctions hors cordée marchent : horaires, verrou, Stop, leçons de la phase en cours, « Ton mois », « Mes mois », aide immédiate. | Une journée complète en mode avion. |
| EX-DON-02 | Aucun kit tiers n'est intégré, hors bibliothèques sans réseau listées dans `architecture.md`. | Revue des dépendances en CI. |
| EX-DON-03 | Les fichiers sensibles sont exclus de la sauvegarde et protégés par la protection complète. | Inspection des attributs de fichiers sur l'appareil. |
| EX-DON-04 | « Tout effacer » supprime les données de l'appareil, retire le membre de ses cordées et lève tous les boucliers. | Après effacement : stockage vide, membre absent côté serveur, aucune app en pause. |
| EX-DON-06 | Les mois clos restent sur l'appareil, ne le quittent jamais et s'effacent avec « Tout effacer ». | Après deux mois clos : capture du trafic, aucun mois envoyé ; « Tout effacer » : « Mes mois » est vide et la base ne contient plus aucun mois. |

## 17. Sécurité et orientation

**L'écran « Besoin d'aide maintenant »** est accessible :
- **en deux gestes au plus depuis n'importe quel écran**, par l'onglet Moi ;
- depuis « Très mal » après un écart ;
- depuis la sortie « Toujours là » du Stop ;
- en permanence dans l'espace discret, sans authentification préalable.

Son contenu :
- **Prévention du suicide** : 3114 en France, gratuit, 24 heures sur 24. En Belgique, Centre de prévention du suicide, 0800 32 123. En Suisse, La Main Tendue, 143.
- **Urgences** : 15 ou 112 en France, 112 en Belgique, 144 en Suisse.
- Proposition d'écrire à son binôme ou d'appeler un proche.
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
| EX-SEC-01 | L'écran « Besoin d'aide maintenant » s'ouvre en deux gestes au plus depuis chaque écran, y compris le Stop et l'espace discret verrouillé, sans authentification. | Parcours depuis chacun des écrans de la section 12. |
| EX-SEC-02 | Chaque numéro de l'annuaire porte une date de vérification de moins de 60 jours au moment de la soumission. | Contrôle automatique du fichier en CI. |
| EX-SEC-03 | L'annuaire fonctionne en mode avion. | Mode avion, ouverture de l'écran : numéros affichés. |

## 18. Mesure et surveillance (module M5)

**Pas d'indicateurs envoyés par l'app.** La V1 n'envoie aucun indicateur d'usage, même anonyme. C'est le prix de l'étiquette « Données non collectées » et de la promesse de confiance. **[D-12]**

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

**Interrupteurs de sécurité.** Le fichier de configuration public permet de **désactiver à distance** le verrou, l'invitation tunnel, la friction et le budget du jour, globalement ou pour une version du système. C'est le principe d'ouverture en cas de panne.

| ID | Exigence | Test |
|---|---|---|
| EX-MES-01 | L'app n'envoie aucun indicateur d'usage en version publique. | Capture réseau sur 7 jours. |
| EX-MES-02 | La désactivation à distance du verrou lève les boucliers de prière au prochain lancement de l'app ou au prochain réveil de l'extension, au plus tard à la fin de la fenêtre. | Basculer l'interrupteur pendant une pause de prière : bouclier levé. |
| EX-MES-03 | « Mes apps restent bloquées » lève tous les boucliers en moins de 2 secondes, même si le fichier de configuration est injoignable. | Mode avion, bouclier actif : test du bouton. |

## 19. Modèle de valeur

**Ce qui est gratuit, à vie et sans limite :**
- verrou, Stop, friction, invitation tunnel, budget du jour, « Mon temps d'écran », filtre ;
- « Ton mois », cordée et son widget, carte de l'Aïd ;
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

**Question ouverte : après J90 [D-9].** Les fenêtres et les carreaux ne s'arrêtent pas avec le parcours de 90 jours : ils continuent mois après mois, et chaque mois clos rejoint « Mes mois » (section 4.11, **[D-19]**). Ce qui reste gratuit et ce qui devient payant après le parcours n'est pas tranché ; la réponse relève de D-9. « Ton mois » figure déjà dans la liste gratuite ci-dessus ; « Mes mois » ne figure dans aucune des deux listes.

**Règles fixes :**
- Aucune fonction de sécurité derrière un paiement.
- Aucune relance d'achat pendant un Stop, après un écart, dans l'espace discret ou pendant les dix dernières nuits, sauf l'offre de la veille de l'Aïd.
- Aucun compte à rebours commercial.
- Aucun don ni mise d'argent dans l'app en V1. Sur iOS, un don dans l'app n'est possible que pour une association approuvée.
- Prix, durée et nature de l'achat affichés avant l'achat. Lien « Gérer mes achats » visible dans Moi.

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
- Deux éditeurs selon la plateforme : la politique de confidentialité et les mentions légales nomment le bon responsable sur chacune, et disent qui est responsable du serveur de la cordée. Pour la SARL s'ajoutent la loi marocaine 09-08 (autorisation de la CNDP pour les données sensibles, transfert vers le serveur de Paris) et sans doute la désignation d'un représentant dans l'Union (RGPD, art. 27). **[Relecture : juriste]**

**Matrice par pays.**

| Sujet | France | Belgique | Suisse | Maroc, Algérie, Tunisie |
|---|---|---|---|---|
| Texte applicable | RGPD et loi Informatique et Libertés | RGPD | nLPD (loi fédérale révisée, en vigueur depuis le 1er septembre 2023) | Lois 09-08 (Maroc), 18-07 (Algérie), 2004-63 (Tunisie) : détails non vérifiés |
| Données religieuses et de santé | catégories particulières, art. 9 | idem | données sensibles | autorisation préalable probable pour les données sensibles (Maroc ; santé en Tunisie), non vérifié |
| Noyau local, sans échange avec l'éditeur | à trancher par le juriste | idem | à confirmer | à confirmer |
| Cordée (serveur dans l'UE) | consentement explicite, AIPD, registre, contrat de sous-traitance avec Supabase (société hors UE), transferts possibles analysés dans l'AIPD | idem | transfert vers l'UE admis, à confirmer | à confirmer avant ouverture de la cordée dans ces pays |
| Âge de consentement seul | 15 ans | 13 ans (non vérifié) | non fixé (discernement) | non vérifié |
| Lignes d'aide | vérifiées | partielles | vérifiées | lacunes |

**Analyse d'impact (AIPD).**
- Une AIPD courte (outil PIA de la CNIL) est faite **avant l'ouverture des cordées**.
- Le registre des traitements est tenu dès que le serveur existe.
- Si l'AIPD n'est pas prête avant la première soumission iOS (P4, entre le 4 et le 8 janvier), ou si la SARL est responsable de la cordée sans avoir l'autorisation de la CNDP (D-2), les cordées sortent dans une mise à jour. **[D-10]**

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
| Apple, contrat développeur (DPLA, 3.3.3(P)) | L'app doit avoir pour objet principal la gestion de son propre usage du téléphone : la demande d'autorisation Family Controls et la fiche de l'App Store présentent Deen4grands d'abord ainsi, pas d'abord comme une app de contenus religieux. Les données d'usage obtenues par Temps d'écran ou autrement, « budget utilisé » compris, restent sur l'appareil, ne sont partagées avec personne, cordée comprise, et ne servent qu'à la finalité annoncée (EX-BUD-04). |
| Apple 2.5.1 | API publiques seulement. La description de l'App Store mentionne l'intégration avec Temps d'écran. |
| Apple 1.4.1, 5.1.3 | Rappel de l'avis médical ; aucune donnée de santé dans iCloud ni à des fins publicitaires. |
| Apple, classification d'âge | Questionnaire rempli honnêtement (sujets médicaux ou de bien-être, alcool, tabac, sexualité) ; âge fixé à **16+**. Si la note calculée est plus élevée, elle prime : le barème d'Apple classe 18+ les références fréquentes à l'alcool, au tabac ou aux drogues (D-3). |
| Apple, App Privacy | « Données non collectées » visé (section 16). |
| Apple, Family Controls | Autorisation de distribution demandée pour l'app et chaque extension, dès l'ouverture du compte. |
| Google, déclaration santé | Obligatoire, et doit être exacte. Google range les programmes de sortie d'addiction dans « Santé mentale et comportementale », sous Médical. Il exige un compte organisation pour les apps de santé, « comme les apps médicales ». Il ne dit pas si cocher cette case suffit. Non vérifié : poser la question au support de Google avant le 11 décembre. Si la réponse est oui, le compte personnel ne suffit pas : repli sur un compte organisation de la SARL, sans vente du Pass sur Android (D-2). |
| Google, service de premier plan | Type `specialUse`, déclaré dans la console avec sa justification. |
| Google, accessibilité et VPN | **Non utilisés en V1.** |
| Google, test fermé | 12 testeurs pendant 14 jours pour un compte personnel récent. |
| Google, public cible | 16 ans et plus. Google peut compter les 16-17 ans comme des enfants dans certains pays : la politique Familles s'appliquerait alors. À vérifier pour les pays visés. |

**Droit de la consommation.**
- Prix, durée et renouvellement sont affichés avant l'achat.
- Le Pass n'est pas un abonnement renouvelable, donc pas de tacite reconduction.
- Si un abonnement est ajouté plus tard, la résiliation électronique gratuite est obligatoire (article L215-1-1 du code de la consommation).
- Le renoncement au droit de rétractation pour un contenu numérique fourni immédiatement demande l'accord exprès de l'acheteur (article L221-28).

**Documents.** Avant la soumission, accessibles en deux gestes dans l'app et liés depuis les fiches :
- politique de confidentialité d'une page (« Tes prières et tes combats restent sur ton téléphone », avec le tableau exact de ce qui sort) ;
- mentions légales ;
- CGU ;
- conditions de vente ;
- page « Ce que nous ne faisons pas ».

**Autres textes.**
- **AI Act** : sans objet en V1, qui n'a pas d'assistant conversationnel.
- **Acte européen sur l'accessibilité** : les microentreprises en sont exemptées pour les services, mais la section 21 s'applique quand même.
- **Cyber Resilience Act** : une adresse de signalement de sécurité est publiée (`security.txt` sur le site). Depuis le 11 septembre 2026, une vulnérabilité activement exploitée ou un incident grave se signale sous 24 heures au CSIRT national, par la plateforme unique de l'ENISA (règlement 2024/2847, art. 14).
- **Violation de données** : une violation de données de la cordée se notifie à la CNIL sous 72 heures, sauf risque improbable (RGPD, art. 33). Les deux marches à suivre, incident et violation, sont écrites avant la sortie. **[Relecture : juriste]**

**Communication.** Toute collaboration avec un créateur porte la mention « Publicité » ou « Collaboration commerciale » (loi n° 2023-451). Ni faux comptes, ni avis payés.

| ID | Exigence | Test |
|---|---|---|
| EX-CNF-01 | Aucun des termes interdits n'apparaît dans l'app, la fiche des stores, le site ou les notifications : traiter, soigner, guérir, sevrage, thérapie, thérapeutique, cliniquement, diagnostic, dépendance, rechute, addict, accro. Seul l'écran de sécurité alcool peut nommer un risque médical. | Recherche automatique en CI sur les fichiers de chaînes, la fiche et le site. |
| EX-CNF-02 | La mention « Deen4grands ne remplace pas un avis médical » est visible sur l'accueil, dans Moi et sur les fiches. | Revue. |
| EX-CNF-03 | Les déclarations App Privacy et Data safety correspondent à la capture réseau. | Comparaison avant chaque soumission. |
| EX-CNF-04 | Politique de confidentialité, mentions légales, CGU et conditions de vente sont accessibles en deux gestes. | Revue. |
| EX-CNF-05 | Aucun texte ne présente le niveau Strict comme impossible à contourner. | Recherche de « impossible », « inviolable », « incontournable ». |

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
| Comptes et synchronisation entre appareils | Contraire au principe « tout sur l'appareil ». | Export chiffré à la place |

## 23. Critère de sortie de l'étape 1

- [x] Chaque écran a sa description, ses règles et ses textes.
- [x] Les exigences portent un identifiant et un test.
- [x] Sections 19 et 20 complétées.
- [ ] Questions de `decisions.md` tranchées par le décideur.
- [ ] Relecture du décideur en se projetant dans chaque écran.
- [ ] Textes marqués **[Relecture]** approuvés par les trois validateurs.
