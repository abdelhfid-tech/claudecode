# Fondements scientifiques

Pour chaque fonction du produit : ce que disent les études, avec quel niveau de preuve, et ce que l'app a le droit d'en dire. Ce fichier sert à trois publics : le décideur, qui arbitre ; les validateurs, qui relisent ; et la communication, qui ne doit rien promettre de plus que ce qui est écrit ici.

- **Date** : 4 décembre 2026.
- **Sources détaillées** : les rapports de recherche du dossier `recherche/`, qui donnent pour chaque constat la preuve, sa source, sa confiance et son implication.
- **Règle** : une affirmation absente de ce fichier n'est pas utilisée dans l'app ni dans la communication.

## 1. Comment lire les niveaux

| Niveau | Sens |
|---|---|
| **Solide** | Plusieurs essais randomisés ou une méta-analyse de bonne qualité. |
| **Moyen** | Un essai randomisé, ou des études concordantes avec des limites connues. |
| **Faible** | Études de laboratoire, petits effectifs, sans groupe témoin, ou un seul site. |
| **Hypothèse** | Aucune preuve directe : un choix de produit cohérent avec la littérature, qu'il faudra tester. |

## 2. Fonction par fonction

| Fonction | Ce que disent les études | Niveau | Conséquence dans le produit |
|---|---|---|---|
| **Programme de 90 jours** et non 30 | Une habitude met en médiane 59 à 66 jours à se former, avec des écarts de 4 à 335 jours. Les effets du Ramadan sur le tabac ou le sommeil retombent en 2 à 3 semaines après le mois. ([Singh et al., 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11641623/) ; rapport `sci-habitudes-pedagogie`, A1 et I) | Moyen | Phases Chawwal et consolidation ; leçon 2 contre le mythe des 21 jours. |
| **Ancrer les repères sur les prières** | Les repères temporels augmentent les débuts d'objectifs, dans des données d'archives. Les ruptures de contexte, comme un déménagement, ouvrent une fenêtre de changement (Verplanken et Roy, 2016). La prière est le seul repère quotidien du Ramadan qui survit à l'Aïd. ([Dai, Milkman et Riis, 2014](https://faculty.wharton.upenn.edu/wp-content/uploads/2014/06/Dai_Fresh_Start_2014_Mgmt_Sci.pdf) ; rapport `sci-habitudes-pedagogie`, A4 et B1) | Moyen pour l'effet « nouveau départ » ; hypothèse pour l'ancrage aux prières | Cinq fenêtres par jour. |
| **Compteur cumulatif qui ne redescend jamais** | Remettre à zéro aide ceux qui échouaient et pénalise ceux qui réussissaient. Après un écart, c'est la baisse du sentiment d'efficacité qui accélère l'écart suivant, pas la culpabilité. ([Dai, 2018, synthèse](https://www.anderson-review.ucla.edu/reset/) ; [Kirchner et al., 2012](https://pmc.ncbi.nlm.nih.gov/articles/PMC3296289)) | Moyen | Remise à zéro asymétrique (cahier, 4.5) ; écran après un écart sans perte affichée. |
| **Pas de série de jours** | Mettre en avant une série brisée réduit l'engagement, surtout si la personne s'attribue la rupture. ([Silverman et Barasch, 2023](https://doi.org/10.1093/jcr/ucac029)) | Moyen | Aucune série nulle part (EX-FEN-06). |
| **Objectif 5 sur 5, avec une réserve** | Un objectif avec une « réserve d'urgence » est mieux tenu qu'un objectif strict ou facile ; reprise le lendemain d'un manque : 55 % contre 37 % (objectif strict) et 44 % (objectif facile de même seuil). ([Sharif et Shu, synthèse](https://anderson-review.ucla.edu/emergency-reserves/)) | Moyen | Objectif de 5 fenêtres sur 5 avec une réserve. |
| **Risque de l'unité « fenêtre »** | Un nouveau départ annoncé peut servir d'excuse pour relâcher maintenant (« je reprendrai à la prochaine prière »). ([Koo et al., 2020](https://ideas.repec.org/a/eee/jobhdp/v161y2020icp142-157.html)) | Moyen | Pas de compte à rebours vers la fenêtre suivante après un écart (cahier, 4.5). |
| **Friction à l'ouverture** avec « Je n'y vais pas » | Environ un tiers des tentatives d'ouverture sont abandonnées. C'est surtout l'option de renoncer qui agit. Le délai seul réduit aussi la consommation, sans rien ajouter à l'option. Le message de réflexion seul n'a pas d'effet. Étude de terrain sans groupe témoin, et un auteur édite l'app. ([Grüning et al., 2023, PNAS](https://pmc.ncbi.nlm.nih.gov/articles/PMC9974409)) | Moyen pour l'expérience contrôlée ; faible pour le chiffre de terrain | Écran 07 : quatre intentions, « Je n'y vais pas », « Continuer » après 5 s. Ne jamais citer « −57 % » comme un effet démontré. |
| **Limites choisies à l'avance** (verrou des prières, niveaux) | Les limites fixées à l'avance et coûteuses à lever réduisent l'usage d'environ 16 % sur 12 semaines, dans un essai randomisé d'environ 2 000 adultes. ([Allcott, Gentzkow et Song](https://www.nber.org/system/files/working_papers/w28936/w28936.pdf)) | Moyen (un grand essai randomisé) | Le verrou se règle à froid ; assouplir prend effet le lendemain. |
| **Pas de blocage dur** | Un verrou classique à minuterie, qu'on peut lever, est contourné dans 64 % des cas dans un petit essai ([Lu et al., 2024](https://arxiv.org/abs/2401.16668), 42 personnes) ; un blocage total de l'internet mobile n'est tenu que par un quart des volontaires. ([Castelo et al., 2025](https://academic.oup.com/pnasnexus/article/4/2/pgaf017/8016017) ; rapport `sci-numerique`, C4 et C5) | Moyen | Sortie de secours toujours disponible ; jamais le téléphone entier. |
| **Stop : déclencheur automatique en plus du bouton** | Le « tunnel » est fréquent et passe souvent inaperçu sur le moment (étude de 43 personnes). On en déduit, sans preuve directe, qu'un bouton volontaire ne suffit pas. ([Baughan et al., 2022](https://doi.org/10.1145/3491102.3501899) ; rapport `sci-numerique`, C8) | Faible à moyen | Invitation tunnel au seuil de temps cumulé, présentée comme une estimation. |
| **Stop, étape 1 : respirer** | La respiration à expiration longue améliore l'humeur, sans effet démontré sur l'envie. Dans l'étude : des séances de 5 minutes chaque jour pendant 28 jours, petit essai exploratoire. Rien n'est mesuré pour 60 secondes. ([Balban et al., 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC9873947)) | Moyen pour l'humeur ; aucune preuve sur l'envie | Présentée comme un apaisement, pas comme un remède. |
| **Stop, étape 2 : observer l'envie** | Le « surf de l'envie » a des effets modestes, avec des preuves de qualité faible. La TCC et l'ACT semblent réduire l'usage problématique de la pornographie, sans différence nette entre elles. Seules 5 des 20 études sont des essais randomisés, et toutes ont un risque de biais élevé ou modéré. L'envie elle-même baisse peu. ([Bowen et Marlatt, 2009](https://pubmed.ncbi.nlm.nih.gov/20025372/) ; [López-Pinar et al., 2025](https://real.mtak.hu/222949/1/2006-article-p630.pdf)) | Faible à moyen | Phrase fixe : « Tu n'as pas à la faire disparaître, seulement à ne pas lui obéir pendant qu'elle passe. » |
| **Stop, étape 3 : changer de geste** | Jouer à Tetris 3 minutes réduit l'envie, en laboratoire et dans un petit essai de terrain (31 étudiants). Le motif à tracer n'a jamais été testé : hypothèse. Une activité physique brève réduit fortement l'envie de fumer sur le moment, sans effet démontré sur l'arrêt. L'eau froide n'a aucune preuve. ([Skorka-Brown et al., 2015](https://pearl.plymouth.ac.uk/psy-research/49) ; [Haasova et al., 2013](https://pubmed.ncbi.nlm.nih.gov/22861822/)) | Faible (tâche) ; solide pour l'envie de fumer sur le moment (mouvement), sans effet démontré sur l'arrêt | Motif à tracer sans score ; marche en premier choix pour le tabac. Ablutions et changement de pièce : du sens pour l'utilisateur, sans preuve. |
| **Stop, étape 4 : plan « si… alors »** | Effet réel mais petit sur le comportement (d ≈ 0,27, moins après correction des biais), et plus faible sur les habitudes fortes. ([Sheeran et al., 2024](https://www.tandfonline.com/doi/full/10.1080/10463283.2024.2334563) ; [Webb, Sheeran et Luszczynska, 2009](https://pubmed.ncbi.nlm.nih.gov/18851764/)) | Moyen | Trois plans actifs au plus. |
| **Répétition variée de Stop** | Un message identique s'use vite ; la variation aide si elle est annoncée. (rapport `sci-numerique`, C10 et C19) | Faible | Variante de l'étape 3 au deuxième Stop, annoncée. |
| **WOOP, scènes futures** | Contraste mental : g ≈ 0,24 après correction du biais de publication. La pensée future réduit l'impulsivité en laboratoire, sans preuve en vie réelle. ([Wang et al., 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8149892)) | Moyen (WOOP) ; faible (scènes futures) | Exercices courts, jamais l'argument principal. |
| **Après un écart : bienveillance, pas honte** | L'auto-compassion après un échec augmente l'effort de reprise (expériences de laboratoire). Dans une petite étude (46 personnes suivies), la honte visible prédit la rechute ; la honte déclarée ne prédit rien. Que la culpabilité tournée vers l'acte soit plus saine reste une hypothèse des auteurs. ([Breines et Chen, 2012](https://static1.squarespace.com/static/50f6f441e4b08191027c661d/t/51663d46e4b060cd9194ed75/1365654854068/Breines+&+Chen+2012+PSPB.pdf) ; rapport `islam-psycho`, C26) | Faible à moyen | Écran 04, leçons 7 et 18, liste des interdits (cahier, 8). |
| **Valoriser le retour** | Dans une méga-étude de 61 293 personnes, le meilleur programme récompensait le retour après un manque. Un seul essai de 4 semaines en salle de sport, avec une petite récompense en argent. Les auteurs jugent l'effet du meilleur programme probablement surestimé. Une récompense symbolique n'a pas été testée. Les experts ne savent pas prédire ce qui marche (r = 0,02). ([Milkman et al., 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8822539/)) | Moyen | Fenêtre « reprise » au filet d'or. |
| **La cordée** | Des utilisateurs qu'il faudrait payer pour quitter TikTok seuls paieraient pour que tout leur entourage le quitte en même temps. La réduction en groupe a fait mieux que la réduction seule dans un petit essai (62 personnes, 3 semaines). ([Bursztyn et al., 2025](https://www.aeaweb.org/articles?id=10.1257/aer.20231468) ; rapport `sci-numerique`, C16) | Moyen pour le mécanisme ; faible pour l'intervention | Engagement commun, activé à 5 membres, total sans nom. |
| **Rappels et statistiques de temps d'écran** | Les rappels simples ne changent pas le comportement. (rapport `sci-numerique`, C12) | Moyen | Aucun rappel de temps d'écran ; les trente carreaux comptent des fenêtres, pas des minutes. |
| **Leçons courtes avec rappel** | Se tester vaut mieux que relire ; espacer vaut mieux que masser ; enseigner fait mieux apprendre. ([Adesope et al., 2017](https://journals.sagepub.com/doi/10.3102/0034654316689306) ; rapport `sci-habitudes-pedagogie`, H) | Solide pour la mémorisation (test, espacement) ; moyen pour l'enseignement. Aucun effet démontré sur le comportement. | Question de rappel, phrase à transmettre au binôme, rappels à J+3, J+7, J+14, J+30. |
| **Tabac pendant le Ramadan** | Le jeûne réduit la consommation, rarement jusqu'à l'arrêt (14,7 % sans cigarette pendant le mois dans une enquête turque). Dans la seule étude qui l'a mesurée, sur de très petits nombres, la consommation remonte après le mois, et deux personnes sur trois qui avaient arrêté ont repris. Les apps d'arrêt ont des preuves faibles ; les SMS automatisés fonctionnent. ([Ünal et al., 2022](https://pubmed.ncbi.nlm.nih.gov/34593700/) ; [Ismail et al., 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC5344073) ; [Cochrane, 2019](https://www.cochranelibrary.com/cdsr/doi/10.1002/14651858.CD006611.pub5/full)) | Moyen | Aide concentrée de l'iftar au Fajr ; plan Chawwal ; renvoi vers Tabac Info Service. |
| **Alcool : sécurité d'abord** | L'arrêt brutal chez une personne dépendante peut provoquer convulsions et delirium tremens, potentiellement mortel. Le début du Ramadan est exactement la situation à risque. Les outils numériques ont un effet modeste : environ 23 g d'alcool de moins par semaine ([Cochrane, 2017](https://pubmed.ncbi.nlm.nih.gov/28944453/)). Dans l'essai Drink Less (2024), le critère principal n'est pas significatif. ([NHS](https://www.nhs.uk/conditions/alcohol-misuse/risks/) ; [Alcool Info Service](https://www.alcool-info-service.fr/agir-sur-sa-consommation/comment-arreter-de-boire/sevrage-ce-quil-faut-savoir-pour-mieux-vous) ; [Drink Less, 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11056393)) | Solide sur le risque | Repérage de quatre questions, écran 16, mode accompagné (D-11). |
| **Pornographie : pas d'étiquette** | Il n'existe pas de diagnostic d'« addiction à la pornographie » ; la CIM-11 parle de trouble du comportement sexuel compulsif et exclut la détresse purement morale. Chez les croyants, le sentiment d'être « accro » peut venir de l'incongruence morale plus que de la perte de contrôle. ([Kraus et al., 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5775124/) ; [Grubbs et al., 2019](https://pubmed.ncbi.nlm.nih.gov/30076491/)) | Moyen | Deux parcours, A et B, sans score ; vocabulaire « garder son regard » ; signal « scrupules ». |
| **Filtres et logiciels de « redevabilité »** | Aucune preuve d'efficacité publiée pour la surveillance par un tiers ; le filtrage seul ne protège pas de façon mesurable. (rapport `sci-porno`, D1 et D2) | Faible | Filtre facultatif, présenté honnêtement ; aucune surveillance par un tiers. |
| **Abandon des apps** | Médiane de 3,3 % d'utilisateurs actifs à 30 jours pour les apps de santé mentale. ([Baumel et al., 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6785720)) | Moyen | Tout ce qui protège fonctionne sans ouvrir l'app ; la cordée et le widget donnent une raison de revenir. |

## 3. Ce que l'app et la communication peuvent dire

**Formules autorisées :**
- « Fondé sur des techniques étudiées : friction avec option de renoncer, plans si-alors, auto-suivi, rappel espacé. »
- « Exercices inspirés de méthodes étudiées en psychologie. »
- « Les effets attendus sont modestes et dépendent de la régularité. »
- « Un écart ne remet pas tout à zéro. »
- « Le Ramadan lance le changement ; les deux mois suivants l'installent. »
- « Une estimation fondée sur le temps passé », pour l'invitation tunnel.

**Formules interdites :**
- « cliniquement prouvé », « méthode prouvée », « traiter l'addiction » (et toute la grille du cahier, section 15) ;
- « 21 jours », « recâbler le cerveau », « détox de dopamine », « reboot » ;
- « l'IA détecte ton tunnel » ;
- tout chiffre d'efficacité qui n'a pas été mesuré sur Deen4parents. Le « −57 % » de one sec, par exemple, ne se cite jamais comme un effet.

## 4. Ce qui reste une hypothèse

| Hypothèse | Pourquoi elle est plausible | Ce qui la réfuterait |
|---|---|---|
| L'unité « fenêtre entre deux prières » protège mieux après un écart qu'un compteur de jours. | Cohérente avec Dai (2018), Kirchner (2012), Silverman (2023). | Plus d'abandons après le premier écart qu'avec un compteur classique. |
| La cordée de 5 personnes améliore la tenue de l'engagement. | Mécanisme de norme et de coût social (Bursztyn, 2025). | Pas de différence de tenue entre membres et non-membres. |
| Le protocole Stop en quatre étapes aide à traverser une envie. | Chaque étape a une preuve partielle ; leur combinaison n'a jamais été testée. | « Toujours là » majoritaire à la sortie. |
| Les fenêtres n'autorisent pas implicitement « une cigarette par fenêtre ». | Les programmes validés visent l'abstinence totale après la date d'arrêt. | Consommation stable ou en hausse chez les utilisateurs du module Tabac. |

**Comment les tester sans trahir la vie privée.** La V1 n'envoie aucun indicateur (D-12). Une évaluation reste possible par une **étude volontaire, à part**, après le Ramadan :
- un protocole préenregistré, avec un consentement explicite et séparé ;
- des questionnaires anonymes et un export volontaire des compteurs agrégés ;
- de préférence avec une équipe universitaire.

Aucune app de ce type n'a d'évaluation publiée pendant le Ramadan : ce serait un différenciateur scientifique et médiatique durable (rapport `sci-substances`, B2). Voir `decisions.md`, D-15.

## 5. Ce que les études ne disent pas encore

- Aucun essai n'a évalué un bouton d'arrêt déclenché pendant une session de défilement.
- Aucune intervention intégrant la foi n'a été évaluée contre l'usage problématique de la pornographie chez des musulmans.
- Les données sur les mineurs sont très minces : l'app est réservée aux 16 ans et plus.
- Les effets des vidéos courtes sur l'attention restent corrélationnels.
- Personne n'a mesuré la fréquence des sevrages d'alcool compliqués au début du Ramadan.
