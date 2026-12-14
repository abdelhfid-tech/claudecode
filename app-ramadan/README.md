# Deen4parents

Une app pour reprendre la main sur son téléphone et ses habitudes pendant le Ramadan 1448 (février et mars 2027) : verrou à l'heure des prières, bouton Stop quand on se sent pris dans un tunnel, et cinq départs par jour au lieu d'une série qui casse au premier écart.

Ce dossier contient les livrables des étapes 0 à 3 du framework « De l'idée à la production » (v1.1), plus le plan de lancement. **Le code (étape 4) n'est pas commencé** : il attend les décisions du décideur.

## Par où commencer

1. **`decisions.md`** : huit questions encore ouvertes, dont quatre d'ici le 18 décembre (D-6, D-11, D-12, D-14) ; D-1 à D-5, D-8, D-13 et D-16 à D-19 sont tranchées. D-20 (comptes) et D-21 (œuvre commune de l'Aïd) sont tranchées dans leur principe le 14 décembre ; leur mise en œuvre est proposée, à trancher. D-21 retient un cadre à imprimer seulement.
2. **`risques.md`** : ce qui peut empêcher un lancement avant le Ramadan, et les démarches de la semaine.
3. **`lancement.md`** : le plan semaine par semaine jusqu'à l'Aïd, avec ses portes.
4. **`design/`** : les écrans.

## Les fichiers

| Fichier | Étape du framework | Contenu |
|---|---|---|
| `profil-du-projet.md` | 0 | Profil D1 à D5, modules M1 à M9 activés, rôles, échéance. |
| `risques.md` | 0.5 | Dix risques majeurs, ordre de coupe du périmètre, prototype de cinq jours, budget. |
| `cahier-des-charges.md` | 1 | La source de vérité du produit : mécanique des fenêtres, verrou, Stop, habitudes, cordée, données, sécurité, conformité. Chaque exigence a un identifiant et un test. |
| `registre-des-modeles.md` | 1 (M2) | Tous les seuils et règles de décision, avec leur source, leur validateur et leur statut. Hors de portée de l'agent codeur. |
| `fondements-scientifiques.md` | 1 | Pour chaque fonction, les études qui la fondent et leur niveau de preuve ; formulations permises et interdites. |
| `architecture.md` | 2 | Stack, moteur de blocage iOS et Android, cordée chiffrée, stockage, achats, coûts ; depuis D-20, le compte et son coffre chiffré de bout en bout (section 15). |
| `AGENTS.md` | 2 | Consignes permanentes pour l'agent qui écrira le code. |
| `charte.md` | 3 | Le carreau de faïence, couleurs, typographie, composants, mouvement, vocabulaire. |
| `design/` | 3 | 17 planches validées, au double de la résolution, toutes dans le motif Grenade : charte, accueil, Stop, après un écart, bouclier, « Ton mois », carte de l'Aïd, cordée, leçon, réglages, sécurité alcool. Une planche 19, le cadre de l'Aïd à imprimer, est proposée par D-21, à valider. `motifs.json` porte la géométrie du motif pour le code. Leur source est dans `design/source/`, et un canevas en ligne les rassemble : [Deen4parents, écrans](https://claude.ai/artifact/5JMQneaxX7PS6PGvdXm4pb) (privé, à partager depuis sa page). |
| `lancement.md` | 8 et 9, préparées | Positionnement, portes, calendrier, mesure sans kit, créateurs, presse. |
| `decisions.md` | — | Questions ouvertes, recommandations, échéances, journal. |
| `recherche/` | — | Les quatorze rapports de recherche d'où viennent les constats, avec leurs sources. |

## Les rapports de recherche

| Rapport | Sujet |
|---|---|
| `recherche/sci-numerique.md` | Interventions évaluées contre l'usage problématique du smartphone, des réseaux et des vidéos courtes. |
| `recherche/sci-substances.md` | Tabac, alcool et autres substances : interventions numériques fondées sur des preuves, spécificités du Ramadan. |
| `recherche/sci-porno.md` | Usage problématique de la pornographie : état de la science, conception responsable. |
| `recherche/sci-habitudes-pedagogie.md` | Science du changement d'habitude et sciences de l'apprentissage. |
| `recherche/islam-psycho.md` | Ancrage islamique, psychologie islamique, sensibilités du public. |
| `recherche/plateforme-ios.md` | Faisabilité iOS : blocage d'apps, bouton Stop, détection du tunnel. |
| `recherche/plateforme-android-stack.md` | Faisabilité Android et choix de la stack. |
| `recherche/conformite-securite.md` | Conformité, vie privée, sécurité des personnes, règles des stores. |
| `recherche/croissance-viralite.md` | Saisonnalité, cas viraux, canaux, stores, calendrier. |
| `recherche/concurrence-nom.md` | Concurrents et disponibilité des noms. |
| `recherche/flou-nudite.md` | Flouter la nudité sur iOS et Android (archive, D-18). |
| `recherche/temps-ecran-objectifs.md` | Temps d'écran dans le suivi et objectifs de réduction (D-17). |
| `recherche/forfaits-parents-enfants-all.md` | Forfaits parents, enfants et « all » avec Deen4kids (proposition, 14 décembre 2026). |
| `recherche/comptes-deen4parents.md` | Comptes obligatoires, chiffrement de bout en bout et discrétion (D-20). |

Les rapports ont été écrits quand le nom de travail était encore « Junna », puis « Mahla », abandonnés depuis : le nom public est « Deen4parents » (`decisions.md`, D-4). Ils sont conservés tels quels.

## Ordre de priorité entre les fichiers

En cas de contradiction : `cahier-des-charges.md`, puis `registre-des-modeles.md`, puis `design/`, puis `charte.md`, puis `architecture.md`. Le fichier le moins prioritaire est corrigé.
