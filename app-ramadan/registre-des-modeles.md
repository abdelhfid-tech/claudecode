# Registre des modèles et des seuils

Module M2 du framework (« Maîtrise des modèles et équité »). La V1 ne contient **aucun modèle d'IA**. Elle contient en revanche des **composants décisionnels** : des seuils et des règles qui bloquent une app, orientent vers un médecin ou déclenchent une invitation. Ce registre les tient tous au même endroit.

## Règles du registre

- **Une valeur, un seul endroit.** Le code lit ces valeurs dans un seul fichier de configuration embarqué, `config/registre.json`, qui reprend ce tableau à l'identique. Aucune valeur n'est écrite en dur ailleurs dans le code.
- **Hors de portée de l'agent codeur.** L'agent codeur ne modifie ni ce fichier ni `config/registre.json`. Une modification passe par une demande écrite du décideur, puis la validation du validateur indiqué. La règle est rappelée dans `AGENTS.md` et vérifiée en CI : une modification de `config/registre.json` sans ligne correspondante dans le journal ci-dessous fait échouer la CI.
- **Statuts.**
  - *Proposé* : valeur issue des rapports de recherche, pas encore relue.
  - *Validé* : relu et approuvé par le validateur nommé, avec la date.
  - *Gelé* : validé et embarqué dans une version soumise aux stores.
- **Aucune valeur « Proposé » n'est soumise aux stores** pour les entrées marquées *sécurité*.
- **Valeurs à distance.** Seuls les interrupteurs de la section 9 peuvent changer sans nouvelle version, par le fichier de configuration public. Tous les autres seuils exigent une nouvelle version.

## 1. Repérage de sécurité alcool

| ID | Élément | Valeur | Source | Propriétaire | Validateur | Statut |
|---|---|---|---|---|---|---|
| RM-ALC-01 | Questions de repérage | Q1 « Bois-tu tous les jours ? » ; Q2 « T'arrive-t-il de boire le matin pour te sentir mieux ? » ; Q3 « As-tu déjà eu des tremblements ou des sueurs en arrêtant ? » ; Q4 « As-tu déjà fait une crise convulsive ou un delirium en arrêtant ? » | Indices de dépendance et antécédents de sevrage ; liste proposée par le rapport `sci-substances` (C4), non validée comme outil ; choix D-11. Q1 à soumettre à l'addictologue sous la forme « Bois-tu tous les jours ou presque ? » | décideur | addictologue | Proposé, *sécurité* |
| RM-ALC-02 | Règle de décision | **Une seule réponse « oui » suffit** pour afficher l'écran 16 et passer en mode accompagné. Aucune pondération, aucun score. | Principe de précaution ; MDCG 2019-11 rev. 1 | décideur | addictologue et juriste | Proposé, *sécurité* |
| RM-ALC-03 | Réponse « Je ne sais pas » | Traitée comme un « oui ». | Principe de précaution | décideur | addictologue | Proposé, *sécurité* |
| RM-ALC-04 | Mode accompagné | Objectif proposé : « parler à un médecin avant J1 ». Si le module est activé après J1, l'objectif proposé est « parler à un médecin avant d'arrêter ». Aucun objectif d'arrêt brutal. Carte d'urgence permanente. | Cahier, section 7.4 | décideur | addictologue | Proposé, *sécurité* |
| RM-ALC-05 | Avertissement réduit (toutes réponses négatives) | « Si tu bois beaucoup ou souvent, n'arrête pas d'un coup sans avis médical. » | Cahier, section 7.4 | décideur | addictologue | Proposé, *sécurité* |
| RM-ALC-06 | Conservation | Seuls « au moins une réponse positive : oui ou non » et la date sont conservés. | Minimisation (RGPD art. 5) | décideur | juriste | Proposé |
| RM-ALC-07 | Nouveau repérage | Proposé à chaque réactivation du module, et à J30 si le module est actif. | Jugement | décideur | addictologue | Proposé |
| RM-ALC-08 | Âge minimal | 18 ans déclarés. | Choix D-3 | décideur | juriste | Proposé, *sécurité* |

## 2. Module Regard : questions d'orientation

| ID | Élément | Valeur | Propriétaire | Validateur | Statut |
|---|---|---|---|---|---|
| RM-REG-01 | Questions d'accueil | Fréquence sur quatre semaines (jamais / quelques fois / chaque semaine / presque chaque jour) ; perte de contrôle (« J'ai essayé d'arrêter sans y arriver » : oui / non) ; poids de la culpabilité (de 1 à 5). | décideur | addictologue et référent religieux | Proposé |
| RM-REG-02 | Choix du parcours | Parcours **B** si « presque chaque jour » **ou** perte de contrôle = oui. Sinon parcours **A**. La règle ne produit ni niveau, ni étiquette, ni texte affiché : seulement l'ordre des leçons. | décideur | addictologue | Proposé |
| RM-REG-03 | Proposition de consulter | Affichée dans le parcours B dès l'accueil, puis à J10 et J20. | décideur | addictologue | Proposé |
| RM-REG-04 | Âge minimal | 18 ans déclarés. | décideur | juriste | Proposé, *sécurité* |

## 3. Paliers d'orientation (section 17 du cahier)

| ID | Palier | Déclencheur | Réponse | Validateur | Statut |
|---|---|---|---|---|---|
| RM-ORI-01 | Urgence | « Très mal » après un écart ; bouton « Besoin d'aide maintenant » ; « Toujours là » deux fois de suite dans le même Stop. | Écran « Besoin d'aide maintenant », sans authentification. | addictologue | Proposé, *sécurité* |
| RM-ORI-02 | Orienter vite | Case cochée par l'utilisateur dans le module Regard : « Ce que je regarde pourrait être illégal ou impliquer des mineurs », ou « J'ai peur de faire du mal à quelqu'un ». | Message d'orientation vers une prise en charge spécialisée, numéro adapté au pays. Aucun contenu du programme ne s'affiche avant que l'utilisateur ait vu ce message. La case n'est jamais conservée. Elle affiche le message, puis s'efface. | addictologue et juriste | Proposé, *sécurité* |
| RM-ORI-03 | Recommander | Parcours B du module Regard ; mode accompagné alcool ; 3 « Lourd » ou plus en 7 jours après un écart. | Proposition de consulter, avec l'annuaire. Une fois par semaine au plus. | addictologue | Proposé |
| RM-ORI-04 | Repérer les scrupules | L'utilisateur coche au moins 2 des 3 signaux : « Je vérifie mes ablutions ou ma prière plusieurs fois » ; « Je fais des rituels de pénitence pour me sentir propre » ; « Je doute en permanence que mes actes d'adoration soient acceptés ». Question proposée dans le bilan hebdomadaire du module Regard et après chaque écart déclaré dans ce module. | Suspension du compte du module (il reste visible, il ne compte plus), proposition d'un psychologue, et d'un référent religieux si l'utilisateur le souhaite. Réactivation par l'utilisateur à tout moment. | addictologue et référent religieux | Proposé |

## 4. Invitation « tunnel »

| ID | Élément | Valeur | Source | Propriétaire | Validateur | Statut |
|---|---|---|---|---|---|---|
| RM-TUN-01 | Seuil par défaut | **20 minutes** d'usage cumulé des apps à risque dans la fenêtre en cours. | Jugement ; le seuil d'iOS se règle par pas de 1 minute | décideur | addictologue | Proposé |
| RM-TUN-02 | Plage réglable | De 10 à 45 minutes, par pas de 5. | Jugement | décideur | — | Proposé |
| RM-TUN-03 | Garde-fou d'armement | Ignorer tout seuil atteint moins de **5 secondes** après l'armement de la surveillance. | Rapport `plateforme-ios`, constat 5.1 | décideur | — | Proposé |
| RM-TUN-04 | Garde-fou de rafale | Ignorer les seuils atteints à moins de **3 secondes** d'intervalle. | Idem | décideur | — | Proposé |
| RM-TUN-05 | Fréquence | Une invitation par fenêtre au plus ; aucune pendant une pause de prière ni pendant les heures calmes. | Cahier, section 6.5 | décideur | — | Proposé |
| RM-TUN-06 | Seuil d'alerte M5 | Plus de 20 % de « Je n'étais pas sur mon téléphone » dans la bêta pour une version du système : désactivation à distance pour cette version. | Cahier, section 18 | décideur | — | Proposé |

## 5. Verrou des prières

| ID | Élément | Doux | Ferme (défaut) | Strict | Validateur | Statut |
|---|---|---|---|---|---|---|
| RM-VER-01 | Délai avant la pause | adhan + 15 min | adhan + 10 min | adhan + 5 min | référent religieux | Proposé |
| RM-VER-02 | « J'ai prié » | rouvre tout de suite | rouvre tout de suite | possible après 6 min posé | référent religieux | Proposé |
| RM-VER-03 | Report « Plus tard » | illimité, 20 min | 1 par prière, 30 min | aucun | — | Proposé |
| RM-VER-04 | Sortie de secours | immédiate | immédiate | après 30 s d'attente | juriste | Proposé, *sécurité* |
| RM-VER-05 | Durée « téléphone posé » | 6 min | 6 min | 6 min | référent religieux | Proposé |

| ID | Élément | Valeur | Validateur | Statut |
|---|---|---|---|---|
| RM-VER-06 | Fin de la pause par prière | Fajr → lever du soleil ; Dhuhr → Asr ; Asr → Maghrib ; Maghrib → Isha ; Isha → milieu de la nuit entre Maghrib et Fajr. | référent religieux | Proposé, *sécurité* |
| RM-VER-07 | Assouplir / durcir | Assouplir : au prochain Fajr. Durcir : immédiat. | — | Proposé |
| RM-VER-08 | Apps toujours ouvertes | Téléphone, Messages, Plans, Réglages, l'app elle-même, plus 10 au choix. | juriste | Proposé, *sécurité* |
| RM-VER-09 | Préavis de pause | Notification 5 min avant la pause. | — | Proposé |
| RM-VER-10 | Méthode présélectionnée | Voir D-6. Valeur proposée : aucune présélection, la question est obligatoire. | référent religieux | Proposé |
| RM-VER-11 | Angles « Musulmans de France » | Fajr 12°, Isha 12° (méthode `Other` d'adhan). | référent religieux | Proposé |
| RM-VER-12 | Option ja'farite | Maghrib à 4,5° (méthode Tehran) ; trois moments de verrou. | référent religieux | Proposé |
| RM-VER-13 | Hautes latitudes | Règle recommandée par adhan (`recommended(for:)`), au-delà de 48° N. | référent religieux | Proposé |

## 6. Stop et friction

| ID | Élément | Valeur | Statut |
|---|---|---|---|
| RM-STP-01 | Durée de pause des apps | 10 min par défaut ; 5, 20 ou 30 au choix. Devient 15, 20 ou 30 (15 par défaut) si le prototype montre une gêne (D-5, 11 décembre 2026). | Validé sous condition du prototype |
| RM-STP-02 | Étapes | Respirer 60 s ; Observer 60 à 120 s ; Changer de geste 2 à 5 min (motif 3 min au plus) ; Prévoir 30 s. | Proposé |
| RM-STP-03 | Délai avant « Rouvrir mes apps » | 5 s. | Proposé |
| RM-STP-04 | Prolongation « Toujours là » | + 10 min. | Proposé |
| RM-FRI-01 | Délai avant « Continuer » (écran 07) | 5 s. | Proposé |
| RM-FRI-02 | Séance après « Continuer » | 10 min. | Proposé |
| RM-FRI-03 | Plafond des sélections d'apps | 50 en tout (Stop, verrou, friction), limite d'iOS. Le sélecteur ne peut pas refuser une app : l'app compte après le choix (EX-STP-08). | Gelé par la plateforme |

## 7. Fenêtres, objectifs et cercle

| ID | Élément | Valeur | Statut |
|---|---|---|---|
| RM-FEN-01 | Objectif quotidien | 5 fenêtres sur 5, avec une fenêtre de réserve ; deux fenêtres de réserve du jour de l'Aïd à six jours après. | Proposé |
| RM-FEN-02 | Écart rétroactif | Sur les 2 dernières fenêtres achevées. | Proposé |
| RM-FEN-03 | Rendez-vous de nuit | Après tarawih : Isha + 75 min ; suhoor : Fajr − 45 min ; coucher : choix de l'utilisateur. | Proposé |
| RM-FEN-04 | Conservation des états de fenêtres | 120 jours, puis agrégés par mois. | Proposé |
| RM-CER-01 | Taille minimale d'affichage | 5 membres. | Proposé, *sécurité* (vie privée) |
| RM-CER-02 | Taille maximale | 12 membres. | Proposé |
| RM-CER-03 | Purge | 30 jours après la fin de Chawwal ; 24 h après le départ d'un membre. | Proposé |
| RM-HAB-01 | Nombre d'habitudes | 1 ou 2 à l'accueil, 4 au plus. | Proposé |
| RM-HAB-02 | Reverrouillage de l'espace discret | 60 s en arrière-plan. | Proposé |
| RM-BUD-01 | Ligne de base du budget du jour | Moyenne quotidienne des 7 derniers jours sur les apps à risque. | Proposé |
| RM-BUD-02 | Budget suggéré | Ligne de base moins 20 %, arrondie aux 5 min inférieures, jamais sous 30 min. | Validé (décideur, 4 décembre 2026, D-17) |
| RM-BUD-03 | Budget choisi | Pas de 5 min, 15 min au moins. | Proposé |
| RM-BUD-04 | Avertissement avant la fin du budget | 5 min. | Proposé |
| RM-BUD-05 | Attente avant la séance « Prolonger » | 2 min. | Proposé |
| RM-BUD-06 | Séance après « Prolonger » | 15 min (minimum d'iOS pour une activité). | Gelé par la plateforme |
| RM-BUD-07 | Paliers proposés le vendredi | Budget tenu 5 jours sur 7 ou plus : − 10 % ; 3 ou 4 jours : identique ; 2 jours ou moins : + 10 %. Aucune proposition de resserrer de J28 au sixième jour après l'Aïd. | Proposé |
| RM-BUD-08 | Journée du budget | De Maghrib à Maghrib, comme le jour hégirien ; de minuit à minuit, sur les deux plateformes, si le prototype (jour 2) ne valide pas le réarmement à Maghrib sur iOS. | Validé (décideur, 4 décembre 2026, D-17), sous réserve du prototype |
| RM-BUD-09 | Conservation du relevé d'usage (Android) | 40 jours. | Proposé |
| RM-BUD-10 | Seuil d'alerte M5 du budget | Plus de 20 % de « Ce chiffre me semble faux » parmi les boucliers du budget, dans la bêta, pour une version du système : désactivation à distance pour cette version (RM-KS-05). | Proposé |

## 8. Notifications

| ID | Élément | Valeur | Statut |
|---|---|---|---|
| RM-NOT-01 | Plafond quotidien | 6 notifications, alarmes non comprises. Priorité : pause de prière imminente, invitation tunnel, nouvelle fenêtre après un écart, budget du jour bientôt utilisé, cercle, leçon, début de fenêtre. | Proposé |
| RM-NOT-02 | Semaine de l'Aïd | 1 notification par jour au plus, hors préavis de pause. | Proposé |

## 9. Interrupteurs à distance

Ils sont lus dans le fichier de configuration public (voir `architecture.md`, section 7). Ils ne peuvent **qu'assouplir** : désactiver une fonction, jamais en activer une ni durcir un seuil.

| ID | Interrupteur | Portée | Statut |
|---|---|---|---|
| RM-KS-01 | Verrou des prières désactivé | global, par plateforme, par version du système | Proposé |
| RM-KS-02 | Invitation tunnel désactivée | idem | Proposé |
| RM-KS-03 | Friction à l'ouverture désactivée | idem | Proposé |
| RM-KS-04 | Cercles en lecture seule | global | Proposé |
| RM-KS-05 | Budget du jour désactivé (le bouclier du budget n'est plus posé ; la vue « Mon temps d'écran » reste) | global, par plateforme, par version du système | Proposé |

## 10. Équité

Le framework demande de vérifier qu'un composant décisionnel ne traite pas différemment des groupes d'utilisateurs. Ici, les risques identifiés sont les suivants.

| Risque | Groupe concerné | Parade |
|---|---|---|
| Horaires faux pour une école ou une communauté | Hanafites (Asr), chiites (Maghrib, regroupement), fidèles d'une mosquée locale | Choix de l'école d'Asr, option ja'farite, saisie « Ma mosquée » ; aucune méthode présentée comme la bonne. |
| Verrou inadapté | Femmes en période de dispense, malades, voyageurs | Pause d'un geste sans motif ; mode voyage ; jamais de question sur le motif. |
| Téléphone posé impossible | Personnes priant assises, en situation de handicap | Minuteur simple de 6 minutes (cahier, section 5.5). |
| Lignes d'aide absentes | Utilisateurs du Maghreb | Message par défaut vers un médecin ou un pharmacien ; numéros ajoutés seulement après vérification. |
| Seuil tunnel trop sensible sur une version d'iOS | Utilisateurs d'iOS 26.x | Garde-fous RM-TUN-03 et 04, interrupteur RM-KS-02 par version. |
| Budget du jour atteint trop tôt sur une version d'iOS | Utilisateurs de cette version | « Ce chiffre me semble faux » sur le bouclier ; interrupteur RM-KS-05 par version. |
| Bouclier impossible sur les téléphones Android Go | Utilisateurs de téléphones d'entrée de gamme | Message honnête à l'accueil (EX-AND-05) ; exclusion ou mode réduit au choix du décideur (`risques.md`, R6). |

## Journal des modifications

| Date | ID | Ancienne valeur | Nouvelle valeur | Demandé par | Validé par |
|---|---|---|---|---|---|
| 2026-12-04 | toutes | — | création | décideur (via l'assistant) | en attente |
| 2026-12-04 | RM-BUD-01 à 09, RM-KS-05, RM-NOT-01 | — ; RM-NOT-01 sans le budget | création du budget du jour ; budget ajouté à l'ordre de priorité des notifications (D-17) | décideur (via l'assistant) | en attente |
| 2026-12-04 | RM-ALC-01 | source : signes du syndrome de sevrage alcoolique sévère | source : indices de dépendance et antécédents de sevrage, liste non validée comme outil ; forme de Q1 « Bois-tu tous les jours ou presque ? » à soumettre à l'addictologue | décideur (via l'assistant) | en attente |
| 2026-12-04 | RM-ALC-04 | objectif « parler à un médecin avant J1 » seulement | ajout : si le module est activé après J1, objectif « parler à un médecin avant d'arrêter » | décideur (via l'assistant) | en attente |
| 2026-12-04 | RM-ALC-08 | — | création : âge minimal du module Alcool, 18 ans déclarés (D-3) | décideur (via l'assistant) | en attente |
| 2026-12-04 | RM-ORI-02 | conservation de la case non précisée | la case n'est jamais conservée : elle affiche le message, puis s'efface | décideur (via l'assistant) | en attente |
| 2026-12-04 | RM-FEN-01 | 4 fenêtres sur 5 ; 3 sur 5 de J31 à J37 | 5 fenêtres sur 5, avec une fenêtre de réserve ; deux fenêtres de réserve du jour de l'Aïd à six jours après (cahier 4.4) | décideur (via l'assistant) | en attente |
| 2026-12-04 | RM-FRI-03 | plafond de la sélection d'apps : 50 | plafond des sélections d'apps : 50 en tout (Stop, verrou, friction), compté après le choix (cahier EX-STP-08) | décideur (via l'assistant) | en attente |
| 2026-12-04 | RM-BUD-07, RM-BUD-10 | RM-BUD-07 : « de J28 à J37 » ; RM-BUD-10 : — | RM-BUD-07 : « de J28 au sixième jour après l'Aïd », pour un Ramadan de 29 ou 30 jours ; RM-BUD-10 : création du seuil d'alerte (rapport `recherche/temps-ecran-objectifs.md`) | décideur (via l'assistant) | en attente |
| 2026-12-04 | RM-BUD-02, RM-BUD-08 | RM-BUD-08 : « De Fajr à Fajr » | RM-BUD-02 inchangé ; RM-BUD-08 : « De Maghrib à Maghrib », repli à minuit (D-17) | décideur | décideur, 4 décembre 2026 |
| 2026-12-11 | RM-STP-01 | 10 min par défaut ; peut devenir 15, 20 ou 30 (D-5) | 10 min par défaut ; 15, 20 ou 30 (15 par défaut) si le prototype du jour 3 montre une gêne (D-5) | décideur | décideur, 11 décembre 2026 |
