# Interventions scientifiquement évaluées contre l'usage problématique du smartphone, des réseaux sociaux et des vidéos courtes (2019-2026)

Rapport de recherche pour le cahier des charges — rédigé le 4 décembre 2026.

> **Mise à jour.** Certains passages sont dépassés ou à nuancer. La liste et les corrections sont dans `recherche/temps-ecran-objectifs.md`, section 8.3. En cas d'écart, ce rapport-là et le cahier des charges priment.

**Convention de traçabilité.** Chaque preuve porte une étiquette :
- **[LU]** : j'ai lu le texte de la source primaire pendant cette session (page de l'article ou PDF extrait).
- **[RÉSUMÉ]** : je n'ai eu accès qu'au résumé de l'article ou à un extrait renvoyé par la recherche ; les chiffres sont ceux du résumé.
- **[SECONDAIRE]** : presse, communiqué ou site tiers ; à revérifier avant toute citation publique.
- **NON VÉRIFIÉ** : je n'ai pas pu confirmer le point.

Rien dans ce rapport n'est cité de mémoire sans être signalé.

---

## 1. Résumé exécutif

1. Ce qui marche le mieux n'est pas le rappel mais la **friction placée avant l'ouverture, avec un bouton explicite « je n'y vais pas »** : environ un tiers des tentatives d'ouverture sont abandonnées, et les tentatives elles-mêmes baissent de 37 % en six semaines (one sec, PNAS 2023 — sans groupe contrôle sur le terrain, et l'un des auteurs est l'éditeur de l'app).
2. Les **limites décidées à l'avance et coûteuses à lever** réduisent l'usage d'environ 16 % sur 12 semaines dans le meilleur essai randomisé (Allcott, Gentzkow & Song, ~2 000 adultes) ; 89 % des gens en posent quand on les guide.
3. Les **simples rappels de temps d'écran ne marchent pas** : −1,5 minute par jour dans le test interne de TikTok ; effet nul dans l'essai de Loid et al. ; 93 à 95 % des participants dépassent leur plafond dans la réplication ratée de Bradley et al. (2026).
4. **Le goulot d'étranglement est l'observance, pas l'efficacité théorique** : 25,5 % seulement respectent un blocage total de l'internet mobile (Castelo 2025) ; 64 % des verrouillages temporisés sont contournés (InteractOut 2024) ; 73 % des utilisateurs finissent par choisir « aucune intervention » (HabitLab 2021).
5. Les bénéfices sur la santé mentale sont **petits et discutés** (méta-analyses 2025 : g ≈ 0,17 à 0,23 ; aucune différence pour l'abstinence totale). Ne rien promettre de médical.
6. Les effets **s'effacent en 3 à 8 semaines** quand l'outil est retiré ; la friction « ne dure pas au-delà de son application ».
7. L'état de **« tunnel » est réel (dissociation normative) et n'est perçu qu'après coup** : un bouton STOP uniquement volontaire ne suffit pas ; il faut aussi un déclencheur automatique.
8. Un pop-up répété s'use vite ; les frictions **graduelles et variées** tiennent plus longtemps ; l'IA adaptative n'apporte que 7 à 10 % de gain.
9. Les vidéos courtes ont des spécificités documentées (perte de l'intention, ennui accru par le zapping, regret concentré sur les contenus recommandés), mais le lien causal avec la cognition reste corrélationnel.
10. Le levier le moins exploité par les concurrents et le mieux aligné avec le Ramadan est le **collectif** (groupe, famille) et l'abandon des « séries de jours ».

---

## 2. Constats détaillés

### C1 — La friction à l'ouverture fonctionne, et son ingrédient actif est l'option de renoncer

**Énoncé.** Un court délai avant l'ouverture d'une app ciblée, accompagné d'un bouton pour ne pas l'ouvrir, réduit nettement les ouvertures. Le message de réflexion, seul, ne fait rien.

**Preuve.** [LU] Grüning, Riedel & Lorenz-Spreen (2023), *PNAS*. Étude de terrain : 719 utilisateurs iOS recrutés, 280 suivis 6 semaines. 36 % des tentatives d'ouverture sont abandonnées après l'interposition ; les tentatives hebdomadaires baissent de 37 % entre la semaine 1 et la semaine 6 ; au total 57 % d'ouvertures effectives en moins. Le taux d'abandon passe de 43 % (semaine 1) à 32-34 % (semaines 3 à 6), puis se stabilise. Expérience en ligne préenregistrée (N = 500, 5 conditions aléatoires, visionnage de vidéos virales) : l'option de renoncer a l'effet le plus fort ; le délai seul aide ; le message seul n'a aucun effet significatif ; la combinaison complète ne fait pas mieux que l'option seule.

**Limites.** Pas de groupe contrôle randomisé sur le terrain (les auteurs le reconnaissent) ; participants auto-sélectionnés ; les abandons d'étude jugeaient leur usage moins problématique ; iOS uniquement ; **conflit d'intérêts** : F. Riedel est le créateur de one sec. Le chiffre de « 57 % » porte sur les ouvertures, pas sur le temps d'écran.

**Sources.** https://pmc.ncbi.nlm.nih.gov/articles/PMC9974409 — https://www.pnas.org/doi/10.1073/pnas.2213114120

**Confiance.** Moyenne (mécanisme confirmé en expérience randomisée en ligne ; ampleur de terrain non contrôlée).

**Implication de conception.** L'écran d'interposition doit toujours proposer deux boutons de poids égal : « Je n'y vais pas » et « Continuer » (ce dernier actif après le délai). Ne pas compter sur une phrase inspirante pour produire l'effet : c'est le choix explicite qui agit. Un essai contrôlé indépendant de ce mécanisme reste à venir (un essai USC est enregistré, NCT07829211, sans résultats publiés à ce jour).

---

### C2 — L'effet de la friction ne survit pas à son retrait, et les utilisateurs font des pauses

**Énoncé.** La friction réduit les tentatives de façon exponentielle pendant environ trois semaines, puis l'effet plafonne. Dès que l'utilisateur la désactive, l'usage remonte.

**Preuve.** [LU] Haliburton, Grüning, Riedel, Schmidt & Terzimehić (2024), CHI. Données réelles de 1 039 utilisateurs de one sec sur 13,4 semaines en moyenne. 33,0 % des tentatives sont abandonnées. La baisse des tentatives s'aplatit après environ 20 jours. 26,9 % des utilisateurs font au moins une pause de l'intervention (parmi eux, 3,46 pauses en moyenne ; durée la plus fréquente : environ deux jours ; début le plus souvent le vendredi, retour le dimanche). L'usage grimpe juste avant la pause et reste haut au retour, puis rechute en quelques heures. Conclusion des auteurs : l'impact de la friction « ne dure pas au-delà de son application ». 90 % des utilisateurs gardent l'intervention par défaut (exercice de respiration) et sa durée par défaut (6 secondes) ; plus de 80 % des tentatives visent des réseaux sociaux.

**Limites.** Données observationnelles d'utilisateurs existants, sans groupe contrôle ; même conflit d'intérêts que C1.

**Source.** https://www.medien.ifi.lmu.de/pubdb/publications/pub/haliburton2024chi/haliburton2024chi.pdf (DOI : https://doi.org/10.1145/3613904.3642370)

**Confiance.** Moyenne à élevée pour les schémas d'usage ; faible pour la causalité.

**Implication de conception.** (a) Les réglages par défaut décident de tout : 9 utilisateurs sur 10 ne les changent pas. (b) Prévoir la pause comme un comportement normal : une « pause programmée » avec date de retour automatique vaut mieux qu'une désactivation définitive. (c) Les trois premières semaines concentrent le changement : le programme de 30 jours couvre cette fenêtre, mais il faut un dispositif d'entretien après l'Aïd.

---

### C3 — Les limites fixées à l'avance réduisent l'usage, et les gens en veulent quand on les guide

**Énoncé.** Une limite quotidienne par app, décidée à froid et difficile à lever sur le moment, réduit durablement l'usage. Réduire aujourd'hui rend la réduction de demain plus facile (formation d'habitude).

**Preuve.** [LU] Allcott, Gentzkow & Song (2022), *American Economic Review* (lu dans la version NBER révisée de mars 2022). Essai randomisé, environ 2 000 adultes américains sous Android, app Phone Dashboard, apps ciblées : Facebook, Instagram, Twitter, Snapchat, navigateurs, YouTube.
- **Limites** : −22 minutes par jour (−16 %) sur 12 semaines, avec un déclin léger dans le temps. 89 % des participants posent une limite contraignante à un moment ; 78 % la gardent encore plus de trois semaines après la dernière enquête. Les modifications ne prennent effet que **le lendemain**. Environ 4 % se désinscrivent définitivement des limites.
- **Prime financière** (2,50 $ par heure économisée pendant 3 semaines) : −56 minutes par jour (−39 %) ; puis encore −19 minutes dans les trois semaines suivantes et −12 minutes (environ −8 %) dans les trois suivantes.
- Les participants sous-estiment leur usage futur d'environ 4 %.
- Estimation du modèle : les problèmes de maîtrise de soi expliquent 31 % de l'usage (48 minutes par jour).
- Bien-être : amélioration de la concentration et de la distraction ; effets non significatifs sur bonheur, satisfaction de vie, anxiété, dépression.

[LU] Allcott, Gentzkow & Song (juin 2026), note Hamilton Project/Brookings : mêmes chiffres ; hétérogénéité forte (pour 22 % des gens l'excès est inférieur à 10 minutes par jour, pour 13 % il dépasse 100 minutes) ; les auteurs soulignent que la simple mise à disposition de l'outil, sans parcours guidé, aurait produit des effets plus faibles ; les outils intégrés d'Apple et de Google permettent de lever la limite immédiatement.

**Limites.** Échantillon volontaire, pandémie de 2020, adultes uniquement (âge moyen 34 ans), vidéos courtes peu présentes à l'époque.

**Sources.** https://www.nber.org/system/files/working_papers/w28936/w28936.pdf — https://www.aeaweb.org/articles?id=10.1257/aer.20210867 — https://www.brookings.edu/wp-content/uploads/2026/06/20260602_THP_Song_SocialMedia_Paper.pdf

**Confiance.** Élevée (essai randomisé de grande taille, mesures objectives).

**Implication de conception.** (a) L'onboarding doit faire poser les limites pas à pas, à partir du « temps idéal » déclaré par l'utilisateur ; ne pas les enterrer dans des réglages. (b) Tout assouplissement d'une règle ne s'applique que le lendemain (ou à la prochaine fenêtre de prière) ; tout durcissement s'applique tout de suite. (c) Garder une sortie définitive assumée plutôt que de pousser à la désinstallation. (d) L'argument « 30 jours pour installer une habitude » est défendable, mais modeste : l'effet résiduel mesuré six semaines après une forte réduction est d'environ 8 %.

---

### C4 — Trop dur, on contourne ou on abandonne ; trop souple, rien ne se passe : le compromis est le délai ou l'effort avant de passer outre

**Énoncé.** Les blocages stricts sont plus efficaces mais génèrent frustration, contournement et abandon. Les utilisateurs affaiblissent d'eux-mêmes leur régime avec le temps. Un coût d'effort ou un délai avant de lever le blocage est le meilleur compromis documenté.

**Preuves.**
- [LU] Lu et al. (2024), InteractOut, CHI. Essai de terrain intra-sujets, N = 42, 5 semaines. Un verrouillage temporisé classique n'est « accepté » (non contourné) que dans 36,3 % des cas, soit environ **64 % de contournement** ; une friction gestuelle discrète (retard ou décalage du tap et du swipe) est acceptée dans 61,6 % des cas et réduit le temps d'usage et la fréquence d'ouverture de 15,6 % et 16,5 % de plus que le verrouillage. Charge de travail perçue plus élevée (NASA-TLX 56 contre 34), mais meilleure acceptation car l'utilisateur peut finir ce qu'il faisait. Efficace surtout sur les apps à interaction dense (défilement), peu sur les vidéos longues.
- [LU] Kovacs, Wu & Bernstein (2021), HabitLab, CHI. Plus de 8 000 utilisateurs. Les gens commencent par des interventions difficiles puis glissent vers les faciles ; à leur 200ᵉ visite, **73 % choisissent « aucune intervention »** ; le choix le plus fréquent (44 %) est « redemande-moi à la prochaine visite ». Durée médiane de session Facebook : 199 s sans intervention, 185 s (facile), 161 s (moyenne), 135 s (difficile). Demander le niveau de difficulté à chaque visite n'améliore pas la rétention ; le demander une fois sur quatre la protège le mieux (rapport de risque 0,78).
- [RÉSUMÉ] Kovacs et al. (2018), HabitLab, CSCW : faire tourner les interventions réduit le temps de 34 % mais double presque l'attrition, sauf si l'on explique la rotation à l'utilisateur (attrition divisée par deux).
- [RÉSUMÉ] Kim et al. (2019), LocknType, CHI (chiffres tirés du résumé et des diapositives des auteurs) : une simple pause décourage 13,1 % des lancements ; saisir 10 chiffres, 27,4 % ; saisir 30 chiffres, 47,5 %.
- [RÉSUMÉ] Kim, Jung, Ko & Lee (2019), GoalKeeper, IMWUT : le verrouillage fort (appareil bloqué jusqu'à minuit) est plus efficace que l'avertissement mais crée frustration et pression ; préférence des participants : verrouillage faible > pas de verrouillage > verrouillage fort.
- [LU] Note Hamilton Project 2026 : dans l'essai d'Allcott et al., les participants étaient répartis au hasard entre report immédiat, délai de 2, 5 ou 20 minutes, ou aucun report possible ; l'analyse de cet arbitrage (avec Maxted et Meyer) est annoncée mais **non publiée**.
- [LU] Monge Roffarello & De Russis (2023), *ACM TOCHI*, revue systématique et méta-analyse : effet groupé des outils d'autocontrôle numérique sur le temps passé g = 0,47 (IC 95 % 0,27-0,68), mais sur 7 études seulement ; durée médiane des études : 21 jours ; cinq études seulement dépassent deux mois ; groupes contrôle et suivis rares.

**Sources.** https://arxiv.org/html/2401.16668v2 — https://arxiv.org/abs/2101.11743 — https://hci.stanford.edu/publications/2018/habitlab/habitlab-cscw2018.pdf — https://ic.kaist.ac.kr/files/papers/kim2019lockntype.pdf (lien renvoyé par la recherche, erreur 404 lors de ma lecture) — https://doi.org/10.1145/3314403 — https://iris.polito.it/bitstream/11583/2972709/1/dwbreview.pdf

**Confiance.** Élevée sur la direction (résultats convergents de plusieurs équipes) ; moyenne sur les chiffres (petits échantillons, durées courtes).

**Implication de conception pour le blocage pendant la prière.** Le blocage « jusqu'à ce que la prière soit faite » est exactement le type de verrou que les gens contournent ou désinstallent s'il est mal calibré. Recommandations tirées des preuves :
1. Niveau de rigueur choisi **à l'avance**, modifiable seulement pour le lendemain.
2. Sortie de secours possible mais **coûteuse en effort** (recopier une phrase, attendre 60 à 120 secondes), jamais un bouton « ignorer » en un geste.
3. Ne pas redemander le niveau de difficulté à chaque blocage.
4. Laisser passer téléphone, messages urgents, cartes : la frustration naît de la diversité des besoins réels.
5. Mesurer en continu le taux de contournement et le taux de désinstallation ; ce sont les deux indicateurs de santé du produit.

---

### C5 — Bloquer tout l'internet mobile produit de gros effets, mais un quart seulement des volontaires y arrive

**Énoncé.** Deux semaines sans internet mobile (appels, SMS et ordinateur conservés) améliorent l'attention soutenue, la santé mentale et le bien-être, avec un rebond partiel ensuite.

**Preuve.** [LU] Castelo, Kushlev, Ward, Esterman & Reiner (2025), *PNAS Nexus*. Essai randomisé préenregistré en plan croisé, 467 utilisateurs d'iPhone, app Freedom. Temps d'écran : 314 → 161 minutes par jour pendant le blocage, puis 265 deux semaines après. Tailles d'effet en intention de traiter (d de Cohen apparié) : santé mentale 0,56 ; bien-être 0,45 ; attention soutenue (tâche objective) 0,23. 90,7 % des participants s'améliorent sur au moins un critère. Le bien-être et la santé mentale restent au-dessus du niveau initial deux semaines après, le bien-être ayant toutefois baissé. Médiateurs : plus de temps hors ligne, lien social, sommeil, sentiment de maîtrise.

**Limites.** **Seuls 25,5 % (119 sur 467) respectent le critère d'observance préenregistré** (10 jours sur 14) ; attrition de 30 à 36 % ; 83 % étaient très motivés ; effets d'attente possibles (les participants connaissaient l'hypothèse) ; un seul critère objectif ; la comparaison avec les antidépresseurs est présentée par les auteurs eux-mêmes comme illustrative. Aucune réplication indépendante trouvée, ni de comparaison « réseaux sociaux seuls contre tout l'internet ».

**Source.** https://academic.oup.com/pnasnexus/article/4/2/pgaf017/8016017

**Confiance.** Moyenne.

**Implication de conception.** Un « mode retraite » très restrictif a du sens pour des fenêtres courtes et choisies (dix dernières nuits, entre Isha et Fajr), pas comme régime par défaut : trois personnes sur quatre lâchent un blocage total. Les utilisateurs à forte peur de manquer quelque chose en bénéficient le plus : un critère de personnalisation à l'onboarding.

---

### C6 — Réduire le temps d'écran améliore peu la santé mentale, et la plupart des gens ne tiennent pas un plafond

**Énoncé.** Les essais 2024-2026 montrent des bénéfices petits, hétérogènes et parfois nuls. Les consignes de réduction sans outil contraignant échouent massivement.

**Preuves.**
- [LU] Pieh et al. (2025), *BMC Medicine*. Essai randomisé non aveugle, 111 étudiants, plafond de 2 heures par jour pendant 3 semaines. Effets petits à moyens (η² partiel) : dépression 0,109 ; stress 0,085 ; sommeil 0,048 ; bien-être 0,053. Seuls 24 participants sur 58 tiennent le plafond les trois semaines. **Le temps d'écran revient vers le niveau initial dès la semaine 7.**
- [SECONDAIRE, à lire dans l'article] Bradley et al. (2026), *Clinical Psychological Science*, « réplication ratée en quatre études ». Quatre expériences préenregistrées (N = 190, 213, 241, 229), plafonds de 30 ou 60 minutes sur les réseaux sociaux : 18 modèles sur 19 sans différence de bien-être ; 93 à 95 % des participants dépassent leur plafond ; dans l'étude 4, avec rappels quotidiens, 52,6 % ne respectent le plafond aucun jour et 1,7 % le respectent tous les jours. Les auteurs suggèrent des objectifs proportionnels (−10 à −20 %).
- [RÉSUMÉ] Burnell et al. (2025), *SSM – Mental Health*, méta-analyse d'essais randomisés de restriction : g = 0,17 (IC 95 % 0,08-0,27) sur le bien-être subjectif ; effet qualifié de petit.
- [LU] Liu et al. (2025), *Behavioral Sciences*, 20 essais randomisés, 10 106 participants : d = 0,233 (IC 95 % 0,154-0,313) ; hétérogénéité I² ≈ 69 % ; la durée ne modère pas l'effet global ; abstinence totale et usage limité ne diffèrent pas significativement.
- [RÉSUMÉ] Lemahieu et al. (2025), *Scientific Reports*, 10 études, N = 4 674 : **aucun effet significatif de l'abstinence** (1 à 28 jours) sur les affects positifs, négatifs ou la satisfaction de vie.
- [RÉSUMÉ] Allcott et al. (2025, NBER 33697) : désactiver Facebook ou Instagram six semaines améliore un indice d'état émotionnel de 0,060 et 0,041 écart-type.
- [RÉSUMÉ] Calvert et al. (2025), *JAMA Network Open* : une semaine de pause chez 295 jeunes adultes volontaires ; dépression −24,8 %, anxiété −16,1 %, insomnie −14,5 %. **Étude de cohorte sans groupe contrôle** ; le temps d'écran total n'a pas baissé.
- [RÉSUMÉ] Brailovskaia et al. (2022), *J. Exp. Psychol.: Applied*, N = 619 : réduire d'une heure par jour pendant une semaine donne des effets plus stables à 4 mois que l'abstinence complète.
- La seule méta-analyse concluant à un effet nul global (Ferguson 2024) est contestée sur ses calculs par Rausch et Haidt ; controverse non tranchée, je n'ai pas lu l'article original (NON VÉRIFIÉ).

**Sources.** https://pmc.ncbi.nlm.nih.gov/articles/PMC11846175/ — https://journals.sagepub.com/doi/10.1177/21677026261466634 (résumé de presse : https://www.psypost.org/does-limiting-instagram-and-tiktok-actually-improve-mental-health-new-research-tells-another-story/) — https://www.sciencedirect.com/science/article/pii/S2666560325000714 — https://pmc.ncbi.nlm.nih.gov/articles/PMC11939267/ — https://pubmed.ncbi.nlm.nih.gov/40038410/ — https://nber.org/system/files/working_papers/w33697/w33697.pdf — https://pubmed.ncbi.nlm.nih.gov/41284297/ — https://pubmed.ncbi.nlm.nih.gov/35389685/

**Confiance.** Élevée sur « l'effet est petit et l'observance faible » ; moyenne sur les valeurs exactes.

**Implication de conception.** (a) Aucune promesse de santé mentale dans le marketing ; promettre de la maîtrise, de la présence, du temps récupéré. (b) Viser la **réduction graduée** (−10 à −20 % par palier), pas l'abstinence. (c) La valeur de l'app est de transformer une intention en comportement tenu : c'est là que se joue la différence, puisque la consigne seule échoue chez 9 personnes sur 10.

---

### C7 — Les niveaux de gris : un gain modeste, immédiat, qui ne touche pas au réflexe de vérification

**Preuve.** [RÉSUMÉ] Dekker & Baumgartner (2024), *Mobile Media & Communication*, N = 84, une semaine de référence puis une semaine en gris : −20 minutes par jour, nombre de déverrouillages inchangé, meilleure impression de contrôle, pas d'effet sur le sommeil ni la productivité. [RÉSUMÉ] Zimmermann & Sobolev (2023), *Cyberpsychology, Behavior, and Social Networking*, essai de terrain préenregistré, N = 112 : baisse immédiate avec le gris, baisse plus lente avec les limites auto-fixées, pas d'effet immédiat sur le bien-être ni les résultats scolaires. [SECONDAIRE] Holte & Ferraro (2020) : environ −38 minutes par jour (chiffre de presse, article non lu). [RÉSUMÉ] Olson et al. (2022), essai randomisé d'un lot de dix « coups de pouce » incluant le gris, N = 70 : baisse de l'usage problématique maintenue au moins six semaines.

**Sources.** https://journals.sagepub.com/doi/10.1177/20501579231212062 — https://pubmed.ncbi.nlm.nih.gov/36577008/ — https://doi.org/10.1080/03623319.2020.1737461 — https://pmc.ncbi.nlm.nih.gov/articles/PMC9112639/

**Confiance.** Moyenne (études courtes, petits échantillons, étudiants).

**Implication de conception.** Proposer le gris comme option d'accompagnement (par exemple le soir), sans en faire un argument central. La faisabilité technique sur iOS (automatisation par Raccourcis plutôt que par l'app) relève du volet technique et reste à vérifier.

---

### C8 — L'état de « tunnel » existe, il est banal, et on ne s'en rend compte qu'après

**Énoncé.** Pendant le défilement, une part importante des utilisateurs entre dans un état d'absorption avec perte de conscience de soi et du temps. Les modifications internes du flux (points d'arrêt naturels) sont mieux acceptées que les interruptions externes.

**Preuve.** [SECONDAIRE, communiqué de l'université des auteurs ; article original non lu] Baughan et al. (2022), CHI, client Twitter expérimental « Chirp », 43 participants, un mois. 42 % déclarent au moins une fois utiliser l'app « sans faire attention » (question posée après 3 minutes de session, puis toutes les 15 minutes). Interventions testées une semaine chacune : internes (message « vous êtes à jour », listes personnalisées) et externes (dialogue toutes les 20 minutes, statistiques d'usage). Les internes sont bien reçues ; les externes sont jugées utiles pour repérer le défilement machinal mais agaçantes quand l'usage est intentionnel, et « faites pour les autres ». Citation de l'autrice : les gens ne réalisent qu'après coup qu'ils ont dissocié. Les auteurs recommandent de présenter cet état comme normal et lié au design, pas comme une faute personnelle ; ces pauses peuvent aussi être reposantes.

**Suites.**
- [LU] Ruiz, Molina León & Heuer (2024), MuC, N = 30 : obliger à réagir à chaque publication avant la suivante améliore fortement la mémorisation (d' 2,89 contre 1,20) mais 53 % sont frustrés et 20 % seulement en voudraient ailleurs.
- [RÉSUMÉ] Guo et al. (2025), CHI, 17 participants, 34 000 captures d'écran : l'usage non intentionnel est le plus regretté ; les contenus recommandés par algorithme et les commentaires sont les activités les plus regrettées.
- [RÉSUMÉ] Cho et al. (2021), CSCW, 29 participants : le regret dépend de la fonctionnalité, pas de l'app ; les suggestions placées à côté des fonctions utiles font dévier de l'intention initiale.
- [LU] Jiang, Yan & Yang (2025), *Behavioral Sciences*, N = 56 : la distorsion du temps devant les vidéos courtes **n'est pas confirmée** (surestimation pour 5 minutes, estimation correcte pour 16 minutes).

**Sources.** https://www.washington.edu/news/2022/05/23/people-enter-a-dissociative-state-when-using-social-media/ (DOI : https://doi.org/10.1145/3491102.3501899) — https://arxiv.org/html/2407.18803v3 — https://arxiv.org/abs/2410.11354 — https://www.doi.org/10.1145/3479600 — https://pmc.ncbi.nlm.nih.gov/articles/PMC12292152/

**Confiance.** Moyenne (petits échantillons, mesures déclaratives, peu de réplications).

**Implication de conception.** (a) Le bouton STOP ne peut pas reposer uniquement sur la lucidité de l'utilisateur, puisque le tunnel se définit par son absence : il faut un déclencheur automatique en parallèle. (b) Vocabulaire non culpabilisant : « tu étais dans un tunnel, c'est conçu pour ça ». (c) Faire déclarer l'intention avant d'ouvrir (« j'y vais pour… ») et la rappeler à la sortie : c'est l'usage sans intention qui est regretté. (d) Ne pas affirmer que « TikTok fait perdre la notion du temps » comme un fait établi.

---

### C9 — Vidéos courtes : des mécanismes spécifiques, mais une causalité encore fragile

**Preuves.**
- [RÉSUMÉ] Nguyen et al. (2025), *Psychological Bulletin*, méta-analyse de 71 études, 98 299 participants : usage de vidéos courtes associé à une moins bonne cognition (r = −0,34 ; attention −0,38 ; contrôle inhibiteur −0,41) et à une moins bonne santé mentale (r = −0,21). **Études très majoritairement transversales** : aucune conclusion causale possible ; résultats semblables chez jeunes et adultes.
- [RÉSUMÉ] Chiossi et al. (2023), CHI, N = 60, plan inter-sujets : une pause passée sur TikTok dégrade la capacité à se souvenir d'une intention (mémoire prospective) ; Twitter, YouTube et le repos, non. Tailles d'effet non lues.
- [RÉSUMÉ] Tam & Inzlicht (2024), *J. Exp. Psychol.: General*, 7 expériences, N = 1 223 : zapper d'une vidéo à l'autre **augmente** l'ennui et réduit la satisfaction ; résultats moins nets hors population étudiante.
- [SECONDAIRE] Documents internes de TikTok cités dans la plainte du Kentucky (NPR/OPB, octobre 2024) : 260 vidéos suffiraient à former une habitude (moins de 35 minutes) ; l'invite de limite de temps fait passer l'usage des adolescents de 108,5 à 107 minutes par jour ; un cadre juge les vidéos « fais une pause » « pas vraiment efficaces ». TikTok conteste des citations sorties de leur contexte. Ce sont des allégations d'une plainte, pas une étude publiée.
- [RÉSUMÉ] Luo, Yao & Zhang (2026, prépublication arXiv) : sur une grande plateforme de vidéos courtes, une campagne de « rappels de sommeil » diffusée dans le flux a **augmenté** l'engagement nocturne de 14,75 % et l'usage total de 2,18 %, l'algorithme ayant appris que ce contenu plaisait ; effet persistant plusieurs semaines.
- [RÉSUMÉ] Schaffner et al. (prépublication arXiv de décembre 2024) : désactiver la lecture automatique de Netflix, N = 76 : −21 minutes par jour et sessions plus courtes de 17 minutes. [RÉSUMÉ] Purohit et al. (2023), CHI, N = 138 : vider le fil d'actualité de Facebook réduit le temps de 64 % (régime strict) ou 39 % (régime auto-régulé), avec une hausse de la peur de manquer.

**Sources.** https://ifp.nyu.edu/2025/journal-article-abstracts/bul0000498/ (DOI 10.1037/bul0000498) — https://arxiv.org/abs/2302.03714 — https://www.apa.org/news/press/releases/2024/08/online-videos-boredom — https://opb.org/article/2024/10/11/tiktok-knows-its-app-is-harming-kids-new-internal-documents-show — https://arxiv.org/abs/2606.08265 — https://arxiv.org/html/2412.16040v1 — https://doi.org/10.1145/3544548.3581187

**Confiance.** Moyenne pour les mécanismes expérimentaux ; faible pour toute affirmation du type « les Reels abîment le cerveau ».

**Implication de conception.** (a) Message pédagogique solide et contre-intuitif : « zapper pour fuir l'ennui augmente l'ennui ». (b) Les vidéos courtes effacent l'intention de départ : l'écran d'interposition doit la faire formuler, et le STOP doit la restituer. (c) Cibler la fonctionnalité (Reels, Shorts, fil recommandé) plutôt que l'app entière quand c'est techniquement possible ; faisabilité iOS à vérifier par le volet technique. (d) Ne jamais mettre de contenu « attention au temps » à l'intérieur d'un flux : l'intervention doit venir du système, pas du contenu.

---

### C10 — Interrompre en cours de session : le pop-up s'use vite, et l'utilisateur continue en moyenne 3 min 30 après

**Preuves.**
- [LU] Meinhardt et al. (2025), « Scrolling in the Deep », CHI. Étude de terrain, 72 utilisateurs Android ayant des regrets, 7 jours, 927 observations. Un pop-up « il est temps de fermer » apparaît après 15 minutes de défilement continu. Réactance moyenne 3,55 sur 5 ; les utilisateurs **continuent en moyenne 3 min 31 s** après le pop-up (écart-type 8 min 21 s, maximum 67 minutes). Le contexte (lieu, activité, humeur) n'explique presque rien (R² marginal 0,02 à 0,07) ; la somnolence réduit la réactance sans accélérer l'arrêt ; 41 % des déclenchements ont lieu entre 18 h et 23 h.
- [RÉSUMÉ] Meinhardt et al. (2026), « Can't Stop », IMWUT. Essai de terrain randomisé intra-sujets, N = 104, 7 jours, quatre plateformes de vidéos courtes : le pop-up classique est efficace au début puis **perd vite son effet** ; une friction visuelle graduelle garde le plus longtemps de bonnes évaluations ; chez les personnes très impulsives, le pop-up explicite reste le plus efficace ; le contexte pèse peu. Le résumé ne donne pas de tailles d'effet.
- [RÉSUMÉ] Rixen et al. (2023), MobileHCI, 46 participants, une semaine : la plupart des raisons de quitter une session viennent du contexte extérieur, pas de l'app.
- [SECONDAIRE, communiqué de Cornell] Okeke et al. (2018), 50 participants : une vibration répétée au-delà d'un seuil réduit le temps sur Facebook de plus de 20 %, sans réduire le nombre d'ouvertures ; retour au niveau initial dès l'arrêt des vibrations.

**Sources.** https://ar5iv.labs.arxiv.org/html/2501.11814 — https://arxiv.org/abs/2607.15818 — https://doi.org/10.1145/3604275 — https://par.nsf.gov/servlets/purl/10348463

**Confiance.** Moyenne.

**Implication de conception.** (a) Un message qu'on ferme d'un geste ne suffit pas : l'interruption doit réellement suspendre l'app (écran de blocage), puis proposer le choix. (b) Escalade graduelle plutôt que pop-up identique répété. (c) Mesurer l'impulsivité à l'onboarding (questionnaire court) et adapter le style : interruption franche pour les profils impulsifs, friction douce pour les autres. (d) L'heure de prière est précisément un déclencheur extérieur du type qui fait réellement quitter une session. (e) Créneau à risque : la soirée ; pendant le Ramadan, l'après-iftar et la nuit sont à instrumenter en priorité (hypothèse : aucune étude évaluée par les pairs sur le temps d'écran pendant le Ramadan n'a été trouvée).

---

### C11 — L'IA adaptative « juste à temps » apporte un gain réel mais modeste

**Preuves.** [RÉSUMÉ] Orzikulova et al. (2024), Time2Stop, CHI, N = 71, 8 semaines : un modèle adaptatif améliore la précision du moment d'intervention de plus de 32,8 % et la réceptivité de plus de 8 % par rapport aux méthodes de base ; ajouter une explication (« pourquoi maintenant ») ajoute 11,4 % de réceptivité ; la fréquence de visite des apps baisse de **7,0 à 8,9 %**. [RÉSUMÉ] Wu et al. (2024), MindShift, CHI, N = 25 : messages générés par modèle de langage selon l'état mental (ennui, stress, inertie) ; acceptation +4,7 à +22,5 % ; durée d'usage **−7,4 à −9,8 %** (les chiffres diffèrent entre les deux versions de la prépublication). [RÉSUMÉ] Choi et al. (2026), Intent Assistant, CHI : l'utilisateur déclare son intention, un assistant le relance quand il dévie ; résultats qualitatifs positifs, pas de taille d'effet dans le résumé.

**Sources.** https://arxiv.org/abs/2403.05584 — https://arxiv.org/abs/2309.16639 — https://arxiv.org/abs/2510.14513

**Confiance.** Moyenne à faible (petits échantillons, pas de réplication, mesures à court terme).

**Implication de conception.** Ne pas bâtir la V1 sur l'IA : le gain attendu est inférieur à 10 %, pour un coût et un risque de confidentialité élevés. Trois idées peu coûteuses à reprendre : expliquer pourquoi l'interruption arrive maintenant ; adapter le texte à trois états (ennui, stress, inertie) que l'utilisateur choisit en un geste ; partir de l'intention déclarée.

---

### C12 — Les rappels et le simple suivi du temps d'écran ne changent pas le comportement

**Preuves.** [SECONDAIRE] Test interne de TikTok : −1,5 minute par jour (voir C9). [RÉSUMÉ] Loid, Täht & Rozgonjuk (2020), *Computers in Human Behavior*, expérience de deux mois : les notifications d'usage excessif n'ont aucun effet sur le temps d'écran mesuré, la fréquence de vérification ni l'usage problématique déclaré. [SECONDAIRE] Bradley et al. (2026) : les rappels quotidiens n'améliorent pas l'observance (C6). [RÉSUMÉ] Wellspent (2026), *JMIR mHealth*, essai randomisé, N = 70, 3 semaines : des rappels plein écran avec choix « quitter ou continuer » réduisent de 29 minutes par jour l'app la plus problématique, mais **les critères principaux (usage problématique des réseaux, sentiment d'efficacité) sont nuls**. [SECONDAIRE] Étude interne de Meta « Project MYST » (témoignages au procès de Los Angeles, février 2026) : les contrôles parentaux et limites de temps sont peu associés à l'usage compulsif des adolescents ; Meta conteste cette lecture. [RÉSUMÉ] Luo et al. (2026) : rappels de sommeil contre-productifs (C9).

**Sources.** https://opb.org/article/2024/10/11/tiktok-knows-its-app-is-harming-kids-new-internal-documents-show — https://eld.bl.uk/catalog/100094507754_0x000001 — https://mhealth.jmir.org/2026/1/e56824 — https://techcrunch.com/2026/02/17/metas-own-research-found-parental-supervision-doesnt-really-help-curb-teens-compulsive-social-media-use/

**Confiance.** Élevée sur la direction.

**Implication de conception.** Les notifications « tu as passé 2 h sur Instagram » ne sont pas une fonctionnalité d'intervention ; au mieux un tableau de bord. Le budget de conception doit aller à l'interposition et à l'engagement préalable.

---

### C13 — Les approches purement cognitives (plans « si… alors », pleine conscience en app) n'ont pas réduit l'usage dans les essais

**Preuves.** [RÉSUMÉ] Brockmeier et al. (2025), *Computers in Human Behavior*, essai randomisé, 787 étudiants : la planification d'action et d'adaptation n'a **aucun effet significatif** sur le temps total de smartphone. [RÉSUMÉ] « Mind over Matter » (2020, *Int. J. Environ. Res. Public Health* ; premier auteur Throuvala, cité de mémoire), essai randomisé en ligne : pleine conscience et auto-suivi améliorent la conscience de soi déclarée mais pas les comportements habituels ni le temps sur les réseaux. [RÉSUMÉ] Revues 2025-2026 sur l'« addiction au smartphone » (psychothérapies, exercice physique) : effets groupés très élevés (différences moyennes standardisées de −0,8 à −3) mais hétérogénéité extrême (I² jusqu'à 97 %), contrôles passifs et petits échantillons ; à lire comme une direction, pas comme une mesure. Aucun essai publié du « surf sur l'envie » appliqué au défilement n'a été trouvé. [RÉSUMÉ] Une expérience de terrain randomisée de 2026 (*Journal of Environmental Psychology*) rapporte que dix minutes dans un parc réduisent l'envie de consulter les réseaux ; détails non lus.

**Sources.** https://repository.tudelft.nl/record/uuid:bb93f7c9-94c1-47cf-9822-1db593e7ac72 — https://www.mdpi.com/1660-4601/17/13/4842 — https://pmc.ncbi.nlm.nih.gov/articles/PMC12978896/ — https://sciencedirect.com/science/article/pii/S0272494426003750

**Confiance.** Moyenne.

**Implication de conception.** Le contenu du protocole STOP (respiration, intention, alternative) est un accompagnement plausible, pas l'ingrédient actif démontré. L'ingrédient démontré est structurel : délai, choix explicite, coût de contournement. Une alternative physique courte (se lever, sortir, faire ses ablutions) est cohérente avec la piste « changement de contexte », sans preuve directe.

---

### C14 — Substitution : couper une app déplace une partie du temps ailleurs

**Preuves.** [RÉSUMÉ] Collis & Eggers (2022), *PLOS ONE*, essai randomisé chez des étudiants (Facebook, Instagram, Snapchat limités à 10 minutes par jour) : report vers les messageries, **temps numérique total inchangé**, aucun effet sur le bien-être ni les notes. [RÉSUMÉ] Calvert et al. (2025) : temps sur les réseaux en forte baisse, temps d'écran total stable. [RÉSUMÉ] Kim et al. (LocknType) : après un lancement découragé, 24,1 % passent à une autre app de la liste noire.

**Sources.** https://pmc.ncbi.nlm.nih.gov/articles/PMC9401146 — https://pubmed.ncbi.nlm.nih.gov/41284297/

**Confiance.** Moyenne.

**Implication de conception.** Bloquer par catégories et non app par app ; suivre le temps total et le temps sur les apps « de repli » ; présenter le report vers la messagerie avec des proches comme un résultat acceptable plutôt que comme un échec.

---

### C15 — Durabilité : la plupart des effets s'estompent en 3 à 8 semaines après l'arrêt

**Synthèse des preuves déjà citées.** Castelo : 161 → 265 minutes deux semaines après la fin du blocage. Pieh : retour vers le niveau initial dès la semaine 7. Allcott : il reste 12 minutes par jour (8 %) six semaines après une réduction de 56 minutes. Haliburton : l'effet ne dure pas au-delà de l'application de la friction. Okeke : retour au niveau initial dès l'arrêt. [RÉSUMÉ] Essai pilote chez des adolescents britanniques (2026, *Child and Adolescent Mental Health*, N = 82, 21 jours d'abstinence) : améliorations « provisoires » non maintenues à deux mois. Contre-exemples partiels : [RÉSUMÉ] Wadsley & Ihssen (2023), *PLOS ONE*, N = 51 : pas d'explosion d'envie après une semaine d'abstinence, usage resté sous le niveau initial ; Brailovskaia : effets à 4 mois pour la réduction modérée. La revue de Monge Roffarello & De Russis note que la durée médiane des études est de 21 jours.

**Sources.** Voir C2, C3, C5, C6, C10 ; https://acamh.onlinelibrary.wiley.com/doi/10.1111/camh.70118 ; https://pmc.ncbi.nlm.nih.gov/articles/PMC10631628

**Confiance.** Élevée sur le constat de rebond ; faible sur ce qui le prévient (presque aucune étude au-delà de trois mois).

**Implication de conception.** Le risque produit numéro un est le lendemain de l'Aïd. Prévoir dès la V1 un passage « après Ramadan » : conserver par défaut les frictions et les limites, alléger seulement les blocages les plus stricts, proposer un entretien léger (lundi et jeudi, jours blancs). Mesurer la rétention et l'usage à J+30 et J+60 après l'Aïd.

---

### C16 — Le collectif est un levier sous-exploité et cohérent avec le Ramadan

**Preuves.** [RÉSUMÉ] Bursztyn, Handel, Jiménez-Durán & Roth (2025), *American Economic Review* : chez des étudiants, il faudrait payer 59 $ pour qu'un utilisateur quitte seul TikTok quatre semaines, mais ces mêmes utilisateurs **paieraient 28 $ pour que tout leur entourage le quitte en même temps** ; 64 % des utilisateurs actifs de TikTok et 48 % de ceux d'Instagram tireraient un bien-être négatif de l'existence de la plateforme (les montants varient selon les versions de l'article). [RÉSUMÉ] Ko et al. (2015), NUGU, CSCW, N = 62, 3 semaines : limiter son usage en groupe avec partage des progrès réduit davantage l'usage que la version individuelle. [RÉSUMÉ] Schmidt-Persson et al. (2024), *JAMA Network Open*, essai SCREENS, 89 familles danoises : deux semaines de réduction **en famille** améliorent les difficultés psychologiques des enfants (d = 0,53). [LU] Note Hamilton Project 2026 : le mouvement « Wait Until 8th » n'active l'engagement que lorsqu'au moins dix familles d'une même classe ont signé. Un essai « PeerScreen » sur la réduction par groupes de pairs est enregistré (NCT07531290), sans résultats.

**Sources.** https://www.aeaweb.org/articles?id=10.1257/aer.20231468 — https://ic.kaist.ac.kr/files/papers/ko2015nugu.pdf — https://pmc.ncbi.nlm.nih.gov/articles/PMC11245724/ — https://www.brookings.edu/wp-content/uploads/2026/06/20260602_THP_Song_SocialMedia_Paper.pdf

**Confiance.** Moyenne (mécanisme solide en économie ; essais d'intervention en groupe peu nombreux et anciens).

**Implication de conception.** Faire du « cercle » (famille, amis, groupe de mosquée) une fonction centrale : engagement qui ne s'active qu'à partir de N membres, fenêtres de blocage synchronisées, progression commune. C'est à la fois un mécanisme fondé sur la preuve (il supprime le coût social d'être le seul absent) et un moteur d'invitation naturel. Partager des fenêtres tenues, pas des temps d'écran individuels.

---

### C17 — Adolescents et adultes : mêmes effets chez les jeunes adultes, données très minces sous 18 ans

**Preuves.** [LU] Allcott et al. : effets principaux semblables chez les moins de 30 ans ; aucune donnée sous 18 ans ; les auteurs jugent les dispositifs d'engagement individuels « moins pertinents » pour des adolescents dont les préférences de long terme ne sont pas formées. [SECONDAIRE] Project MYST et test TikTok : contrôles parentaux et invites de limite quasi sans effet (C12). [RÉSUMÉ] SCREENS : l'approche familiale fonctionne à court terme (C16). [RÉSUMÉ] Goodyear et al. (2025), *Lancet Regional Health – Europe*, 1 227 élèves, 30 écoles anglaises, étude transversale : les politiques scolaires restrictives ne sont pas associées à un meilleur bien-être ni à moins d'usage global. [RÉSUMÉ] Thai et al. (2023), essai randomisé, 220 jeunes de 17 à 25 ans en détresse émotionnelle, une heure par jour pendant 3 semaines : meilleure estime de l'apparence (dz = 0,33) ; l'usage réel est passé à 78 minutes, pas 60. [RÉSUMÉ] Nguyen et al. : associations semblables chez jeunes et adultes.

**Sources.** Voir C3, C12, C16 ; https://pmc.ncbi.nlm.nih.gov/articles/PMC11850730/ ; https://www.apa.org/news/press/releases/2023/02/social-media-body-image

**Confiance.** Faible à moyenne (peu d'essais chez les mineurs).

**Implication de conception.** Cible prioritaire fondée sur la preuve : 17-35 ans. Pour les mineurs, privilégier un mode famille où parents et adolescents s'engagent ensemble, plutôt qu'un contrôle parental descendant, dont l'efficacité n'est pas démontrée.

---

### C18 — Les séries de jours brisées font décrocher : l'unité « fenêtre entre deux prières » est cohérente avec la preuve, mais non testée

**Preuves.** [RÉSUMÉ] Silverman & Barasch (2023), *Journal of Consumer Research*, 7 études : mettre en avant une série brisée réduit l'engagement ultérieur par rapport à une série intacte, indépendamment du comportement réel ; l'effet est plus fort quand la personne s'attribue la rupture et s'atténue quand la série peut être « réparée ». [LU] Haliburton et al. : un quart des utilisateurs font des pauses et reviennent, sans dommage à long terme. [LU] Kovacs et al. : l'optimisme sur le « je reprendrai demain » ne se réalise pas spontanément.

**Sources.** https://doi.org/10.1093/jcr/ucac029 ; voir C2, C4.

**Confiance.** Moyenne pour l'effet des séries brisées ; **aucune preuve directe** pour l'unité « fenêtre de prière ».

**Implication de conception.** Ne jamais afficher un compteur remis à zéro. Compter les fenêtres tenues en cumulé (qui ne redescend pas), offrir un nouveau départ à chaque prière, et permettre de « réparer » une fenêtre manquée. Cette unité est une hypothèse de produit plausible à valider par test A/B, pas un résultat scientifique.

---

### C19 — Conception du bouton STOP : ce que la preuve autorise et ce qu'elle n'autorise pas

**État de la preuve.** Je n'ai trouvé **aucun essai** évaluant un bouton d'arrêt déclenché volontairement par l'utilisateur pendant une session de défilement. Les recommandations ci-dessous sont des extrapolations à partir des constats C1, C4, C8, C10, C11 et C13.

| Paramètre | Ce que disent les données | Recommandation |
|---|---|---|
| Déclenchement | Le tunnel n'est perçu qu'après coup (C8) ; après un simple pop-up, on continue 3 min 30 (C10) | Double entrée : geste volontaire accessible hors de l'app (écran verrouillé, raccourci) **et** déclenchement automatique après un seuil de défilement continu (15 à 20 minutes dans les études) |
| Durée | 6 à 10 secondes suffisent pour qu'un tiers renonce à l'ouverture (C1, C2) ; l'effort croissant décourage davantage : 13 % → 27 % → 47 % (C4) | Protocole court (de l'ordre de 10 à 60 secondes) ; allonger ou ajouter de l'effort à chaque récidive dans la même fenêtre |
| Contenu | Le message générique ne marche pas ; le choix explicite marche (C1) ; expliquer « pourquoi maintenant » augmente la réceptivité (C11) ; trois états déclencheurs : ennui, stress, inertie (C11) | 1. nommer l'état (« tunnel ») sans jugement ; 2. rappeler l'intention déclarée à l'ouverture ; 3. un choix à deux boutons ; 4. une alternative concrète qui change de contexte |
| Sortie | Le verrou dur est contourné dans 64 % des cas (C4) ; pouvoir finir sa tâche améliore l'acceptation | Autoriser « continuer » après le délai, avec un coût qui monte ; jamais de fermeture en un geste |
| Répétition | Le pop-up identique s'use vite ; la rotation aide mais double l'attrition si elle n'est pas expliquée (C4, C10) | Varier la forme, annoncer la variation, escalade graduelle |
| Personnalisation | Les personnes impulsives répondent mieux à l'interruption franche (C10) | Deux styles, choisis d'après un court questionnaire d'impulsivité |
| Ton | Présenter le tunnel comme normal et lié au design (C8) ; série brisée = décrochage (C18) | Aucun reproche, aucun compteur d'échec |

**Confiance.** Faible à moyenne (extrapolation).

---

## 3. Pièges et idées reçues

1. **« Détox de dopamine ».** Aucune étude contrôlée de cette méthode n'existe ; les spécialistes interrogés (J. Salamone, UConn ; P. Grinspoon, Harvard) qualifient l'idée de contresens : on ne « vide » ni ne « recharge » la dopamine en s'abstenant. Son promoteur, C. Sepah, reconnaît que le nom est une simplification et qu'il s'agit en réalité de réduire un comportement, ce qui relève de la thérapie comportementale classique. À bannir du vocabulaire de l'app. [SECONDAIRE] https://www.health.harvard.edu/blog/dopamine-fasting-misunderstanding-science-spawns-a-maladaptive-fad-2020022618917 — https://today.uconn.edu/?p=157670 — https://www.the-scientist.com/debunking-the-dopamine-detox-trend-72036
2. **« Il suffit de prendre conscience de son temps d'écran. »** Faux d'après quatre sources convergentes (C12).
3. **« Quitter les réseaux rend plus heureux. »** L'abstinence totale ne montre aucun effet significatif en méta-analyse ; la restriction a un effet petit (C6).
4. **« Les vidéos courtes détruisent l'attention. »** Association solide, causalité non établie ; données transversales (C9).
5. **« On perd toute notion du temps sur TikTok. »** Non confirmé par le seul test expérimental trouvé (C8).
6. **« La seule présence du téléphone draine le cerveau. »** L'effet de Ward et al. (2017) ne s'est pas reproduit dans une réplication directe préenregistrée ; une méta-analyse de 33 études donne d = −0,02 ; une autre ne trouve qu'un petit effet sur la mémoire de travail. [RÉSUMÉ] https://pubmed.ncbi.nlm.nih.gov/36007374/ — https://pmc.ncbi.nlm.nih.gov/articles/PMC10525686/
7. **« Plus c'est strict, mieux c'est. »** Le strict est contourné ou désinstallé (C4, C5).
8. **« Une étude prouve que la friction réduit l'usage de 57 %. »** Le chiffre porte sur les ouvertures d'apps, sans groupe contrôle, dans une étude cosignée par l'éditeur de l'app (C1).
9. **« Bloquer le téléphone vaut un antidépresseur. »** Comparaison que les auteurs eux-mêmes disent illustrative ; 25 % d'observance (C5).
10. **« L'IA rend l'intervention bien plus efficace. »** Gain mesuré de 7 à 10 % (C11).
11. **« Les contrôles parentaux protègent les adolescents. »** Aucune preuve solide d'efficacité (C12, C17).
12. **Séries et honte.** Afficher la rupture d'une série fait décrocher (C18).
13. **Tailles d'effet géantes des revues sur l'« addiction au smartphone »** (jusqu'à −3) : artefacts probables de petits essais à contrôle passif (C13).

---

## 4. Questions ouvertes

1. **Aucune étude publiée n'a évalué une app de blocage pendant la prière, ni un cadrage religieux de l'autorégulation numérique.** L'effet du sens religieux sur l'observance (le vrai goulot) est inconnu : c'est potentiellement l'avantage décisif du produit, mais il reste à mesurer.
2. **Quel coût de contournement est optimal** (0, 2, 5 ou 20 minutes ; effort de saisie) ? L'analyse d'Allcott, Maxted et Meyer est annoncée, non publiée. À tester en interne par A/B dès le lancement.
3. **Un bouton STOP volontaire est-il réellement utilisé** quand l'utilisateur est dans le tunnel, et à quelle fréquence par rapport au déclenchement automatique ? Aucune donnée.
4. **Que reste-t-il 30, 60 et 90 jours après le Ramadan**, et quelle « dose d'entretien » évite le rebond ? Presque aucune étude ne dépasse trois mois.
5. **Le temps d'écran change-t-il pendant le Ramadan, et à quelles heures ?** Seuls des sondages commerciaux existent (ils suggèrent une hausse, méthodes inconnues).
6. **Le blocage au niveau de la fonctionnalité** (Reels ou Shorts seuls) est-il réalisable sur iOS et Android, et aussi efficace que les données sur ordinateur le suggèrent ?
7. **Le mode collectif améliore-t-il l'observance** dans une app de 2027 ? La meilleure preuve d'intervention en groupe date de 2015 (N = 62).
8. **Substitution** : vers quoi le temps libéré se reporte-t-il, et cela modifie-t-il le bénéfice perçu ?
9. **Pornographie, tabac, alcool** : hors de mon périmètre ; les mécanismes de friction décrits ici n'ont été testés que sur les réseaux sociaux et la vidéo.

---

## 5. Liste des sources

### Lues pendant la session [LU]
- Grüning, Riedel & Lorenz-Spreen (2023), *PNAS* — https://pmc.ncbi.nlm.nih.gov/articles/PMC9974409
- Haliburton et al. (2024), CHI — https://www.medien.ifi.lmu.de/pubdb/publications/pub/haliburton2024chi/haliburton2024chi.pdf
- Allcott, Gentzkow & Song (2022), version NBER w28936 — https://www.nber.org/system/files/working_papers/w28936/w28936.pdf
- Allcott, Gentzkow & Song (2026), Hamilton Project — https://www.brookings.edu/wp-content/uploads/2026/06/20260602_THP_Song_SocialMedia_Paper.pdf
- Castelo et al. (2025), *PNAS Nexus* — https://academic.oup.com/pnasnexus/article/4/2/pgaf017/8016017
- Pieh et al. (2025), *BMC Medicine* — https://pmc.ncbi.nlm.nih.gov/articles/PMC11846175/
- Lu et al. (2024), InteractOut — https://arxiv.org/html/2401.16668v2
- Kovacs, Wu & Bernstein (2021), HabitLab — https://arxiv.org/abs/2101.11743
- Monge Roffarello & De Russis (2023), *ACM TOCHI* — https://iris.polito.it/bitstream/11583/2972709/1/dwbreview.pdf
- Meinhardt et al. (2025), Scrolling in the Deep — https://ar5iv.labs.arxiv.org/html/2501.11814
- Liu et al. (2025), *Behavioral Sciences* — https://pmc.ncbi.nlm.nih.gov/articles/PMC11939267/
- Ruiz, Molina León & Heuer (2024), MuC — https://arxiv.org/html/2407.18803v3
- Jiang, Yan & Yang (2025), *Behavioral Sciences* — https://pmc.ncbi.nlm.nih.gov/articles/PMC12292152/

### Résumés ou extraits [RÉSUMÉ]
- Meinhardt et al. (2026), Can't Stop — https://arxiv.org/abs/2607.15818
- Luo, Yao & Zhang (2026) — https://arxiv.org/abs/2606.08265
- Orzikulova et al. (2024), Time2Stop — https://arxiv.org/abs/2403.05584
- Wu et al. (2024), MindShift — https://arxiv.org/abs/2309.16639
- Choi et al. (2026), Intent Assistant — https://arxiv.org/abs/2510.14513
- Kim et al. (2019), LocknType — https://ic.kaist.ac.kr/files/papers/kim2019lockntype.pdf
- Kim et al. (2019), GoalKeeper — https://doi.org/10.1145/3314403
- Kovacs et al. (2018), HabitLab CSCW — https://hci.stanford.edu/publications/2018/habitlab/habitlab-cscw2018.pdf
- Wellspent (2026), *JMIR mHealth* — https://mhealth.jmir.org/2026/1/e56824
- Burnell et al. (2025) — https://www.sciencedirect.com/science/article/pii/S2666560325000714
- Lemahieu et al. (2025) — https://pubmed.ncbi.nlm.nih.gov/40038410/
- Allcott et al. (2025), NBER 33697 — https://nber.org/system/files/working_papers/w33697/w33697.pdf
- Calvert et al. (2025), *JAMA Network Open* — https://pubmed.ncbi.nlm.nih.gov/41284297/
- Brailovskaia et al. (2022) — https://pubmed.ncbi.nlm.nih.gov/35389685/
- Dekker & Baumgartner (2024) — https://journals.sagepub.com/doi/10.1177/20501579231212062
- Zimmermann & Sobolev (2023) — https://pubmed.ncbi.nlm.nih.gov/36577008/
- Olson et al. (2022) — https://pmc.ncbi.nlm.nih.gov/articles/PMC9112639/
- Guo et al. (2025) — https://arxiv.org/abs/2410.11354
- Cho et al. (2021) — https://www.doi.org/10.1145/3479600
- Nguyen et al. (2025), *Psychological Bulletin* — https://ifp.nyu.edu/2025/journal-article-abstracts/bul0000498/
- Chiossi et al. (2023) — https://arxiv.org/abs/2302.03714
- Tam & Inzlicht (2024) — https://www.apa.org/news/press/releases/2024/08/online-videos-boredom
- Schaffner et al. (2024), Netflix — https://arxiv.org/html/2412.16040v1
- Purohit et al. (2023) — https://doi.org/10.1145/3544548.3581187
- Rixen et al. (2023) — https://doi.org/10.1145/3604275
- Okeke et al. (2018) — https://par.nsf.gov/servlets/purl/10348463
- Loid, Täht & Rozgonjuk (2020) — https://eld.bl.uk/catalog/100094507754_0x000001
- Brockmeier et al. (2025) — https://repository.tudelft.nl/record/uuid:bb93f7c9-94c1-47cf-9822-1db593e7ac72
- « Mind over Matter » (2020) — https://www.mdpi.com/1660-4601/17/13/4842
- Revue parapluie 2026 — https://pmc.ncbi.nlm.nih.gov/articles/PMC12978896/
- Exposition à la nature (2026) — https://sciencedirect.com/science/article/pii/S0272494426003750
- Collis & Eggers (2022) — https://pmc.ncbi.nlm.nih.gov/articles/PMC9401146
- Wadsley & Ihssen (2023) — https://pmc.ncbi.nlm.nih.gov/articles/PMC10631628
- Bursztyn et al. (2025), *AER* — https://www.aeaweb.org/articles?id=10.1257/aer.20231468
- Ko et al. (2015), NUGU — https://ic.kaist.ac.kr/files/papers/ko2015nugu.pdf
- Schmidt-Persson et al. (2024), SCREENS — https://pmc.ncbi.nlm.nih.gov/articles/PMC11245724/
- Essai pilote adolescents (2026), *CAMH* — https://acamh.onlinelibrary.wiley.com/doi/10.1111/camh.70118
- Goodyear et al. (2025) — https://pmc.ncbi.nlm.nih.gov/articles/PMC11850730/
- Silverman & Barasch (2023) — https://doi.org/10.1093/jcr/ucac029
- Réplication « brain drain » — https://pubmed.ncbi.nlm.nih.gov/36007374/ ; méta-analyse — https://pmc.ncbi.nlm.nih.gov/articles/PMC10525686/
- Essais enregistrés sans résultats — https://clinicaltrials.gov/study/NCT07829211 ; https://clinicaltrials.gov/study/NCT07531290

### Secondaires [SECONDAIRE]
- Baughan et al. (2022), communiqué UW — https://www.washington.edu/news/2022/05/23/people-enter-a-dissociative-state-when-using-social-media/ (article : https://doi.org/10.1145/3491102.3501899)
- Bradley et al. (2026), article : https://journals.sagepub.com/doi/10.1177/21677026261466634 ; compte rendu : https://www.psypost.org/does-limiting-instagram-and-tiktok-actually-improve-mental-health-new-research-tells-another-story/
- Documents internes TikTok — https://opb.org/article/2024/10/11/tiktok-knows-its-app-is-harming-kids-new-internal-documents-show ; https://www.npr.org/2024/10/11/g-s1-27676/tiktok-redacted-documents-in-teen-safety-lawsuit-revealed
- Project MYST (Meta) — https://techcrunch.com/2026/02/17/metas-own-research-found-parental-supervision-doesnt-really-help-curb-teens-compulsive-social-media-use/
- Holte & Ferraro (2020) — https://doi.org/10.1080/03623319.2020.1737461
- Thai et al. (2023) — https://www.apa.org/news/press/releases/2023/02/social-media-body-image
- Dopamine — https://www.health.harvard.edu/blog/dopamine-fasting-misunderstanding-science-spawns-a-maladaptive-fad-2020022618917 ; https://today.uconn.edu/?p=157670 ; https://www.the-scientist.com/debunking-the-dopamine-detox-trend-72036
- Controverse Ferguson (2024) — https://www.afterbabel.com/p/fundamental-flaws-part-2 (critique partisane ; article original non lu)

### Limites de cette recherche
- Plusieurs articles n'ont été consultés que par leur résumé ; les chiffres marqués [RÉSUMÉ] ou [SECONDAIRE] doivent être relus dans le texte intégral avant tout usage marketing.
- Les pages lues l'ont été par un outil de lecture automatique qui résume le contenu ; une erreur de transcription ponctuelle reste possible sur les chiffres secondaires.
- Je n'ai pas couvert la pornographie, le tabac ni l'alcool, ni la faisabilité technique sur iOS et Android.
