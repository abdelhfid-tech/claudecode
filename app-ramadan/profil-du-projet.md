# Profil du projet

Étape 0 du framework « De l'idée à la production » (v1.1). Ce fichier fixe le niveau d'exigence du projet et la liste des modules activés. Il se relit à chaque changement de périmètre.

- **Projet** : application mobile pour se libérer d'habitudes qui prennent trop de place (défilement, pornographie, tabac et chicha, alcool, jeux d'argent) pendant le Ramadan et les deux mois qui suivent, avec un verrou à l'heure des prières et un bouton Stop.
- **Nom** : « Deen4parents », en français comme en anglais, tranché le 14 décembre 2026 (d'abord « Deen4grands » en français, puis nom unique le même jour) : l'app des parents et des adultes, en complément de Deen4kids, l'app familiale des enfants du même porteur. Les noms de travail « Junna » puis « Mahla » sont abandonnés (une app concurrente annonce « Junna » ; deux apps « Mahlan » occupent le même mot arabe). Voir `decisions.md`, D-4.
- **Date du profil** : 4 décembre 2026.
- **Changement de périmètre du 14 décembre 2026 (D-20).** Le porteur a décidé des comptes obligatoires pour tous, et l'envoi des données de l'app sur un serveur. Il a précisé le même jour : « On n'est pas obligé de parler de porno ou d'alcool » ; « Ou alors c'est chiffré trouve le bon moyen ». Ce profil est relu en conséquence : D2, D5, M1, M4, M5, M6, les rôles et la section 7. Le moyen proposé (coffre chiffré de bout en bout, rien de visible) est dans `architecture.md`, section 15.
- **Échéance qui commande tout** : le début du Ramadan 1448, attendu vers le 8 février 2027 selon l'observation du croissant. L'Aïd al-Fitr est attendu vers le 9 ou le 10 mars 2027.

## 1. L'idée en deux phrases

Le Ramadan fait déjà ce que la science du changement d'habitude recommande : il rompt la routine, fixe des repères cinq fois par jour et rassemble les gens autour d'un effort commun. L'application s'appuie sur cette structure : on progresse **fenêtre par fenêtre, entre deux prières**, au lieu de compter des séries de jours qui s'effondrent au premier écart. Un bouton **Stop** permet de sortir d'un « tunnel » en quelques minutes.

## 2. Les cinq dimensions d'activation

| Dimension | Niveau | Justification |
|---|---|---|
| D1 Distribution | **2** | App Store et Play Store, grand public. |
| D2 Utilisateurs et données | **3** | Trois catégories particulières du RGPD (article 9) : la pratique religieuse, puisque l'app sait quand l'utilisateur prie ou ne prie pas ; la santé, puisqu'elle connaît ses habitudes de tabac, d'alcool ou de pornographie et le résultat d'un repérage de sécurité ; la vie sexuelle, avec le module Regard. Jusqu'au 14 décembre 2026, ces données restaient sur l'appareil, mais elles étaient créées par le produit : le niveau était déjà 3. Depuis D-20, elles partent aussi sur le serveur de l'éditeur, chiffrées de bout en bout sur le téléphone (proposé) ; l'adresse e-mail, l'état du Pass et des dates y sont lisibles. Être inscrit révèle sans doute à lui seul une pratique religieuse (art. 9, probable). Le niveau reste au moins 3 ; à relever si la grille du framework prévoit un niveau au-dessus pour des données sensibles hébergées par l'éditeur (à vérifier). |
| D3 Nature des décisions | **2** | Le produit **bloque** des applications, avec le consentement préalable de l'utilisateur. À partir d'un repérage de sécurité de quatre questions, sans score, il **oriente** vers un médecin. Il ne prend aucune décision régulée au sens du niveau 3. En cas de doute, le framework impose le niveau le plus élevé : 2. |
| D4 Criticité et latence | **1** | Quelques secondes de retard à l'adhan ne changent rien. Une exigence de sécurité demeure : en cas de panne, le blocage doit **s'ouvrir**, jamais rester fermé (voir `risques.md`). Elle est portée par le cahier des charges, pas par un module. |
| D5 Intégration | **2** | Services tiers : API Temps d'écran d'Apple, statistiques d'usage et affichage superposé d'Android (sans service d'accessibilité en V1), notifications, achats intégrés, serveur de la cordée. Aucun système existant critique. Depuis D-20 s'ajoutent : le serveur des comptes et du coffre (Supabase, Paris), un fournisseur de courriel, la vérification des achats par le serveur, le trousseau iCloud et Block Store pour la clé. Le niveau monte peut-être (à vérifier avec la grille). Aucun lien avec les systèmes de Deen4kids en V1 (proposé, D-20, question 1). |

## 3. Les deux déclarations

| Élément | Réponse | Effet |
|---|---|---|
| Langues | Français au lancement. L'interface affiche des **termes et des courtes phrases en arabe** (écriture de droite à gauche). L'anglais est prévu en seconde vague, et l'arabe complet à décider. | **M8 activé** avec une intensité relevée, à cause de l'alphabet arabe et du sens de lecture. |
| Interface exposée à des tiers | Non. | M9 non activé. |

## 4. Le bloc de contexte

| Élément | Réponse | À confirmer |
|---|---|---|
| Commanditaire | Porteur de projet indépendant ou jeune entreprise. | Tranché le 4 décembre 2026 (D-2) : la SARL marocaine du décideur publie sur l'App Store (compte individuel en secours), le décideur en personne sur Google Play. Points juridiques et fiscaux ouverts : `decisions.md`, D-2. |
| Équipe et niveau technique | Le décideur, travaillant avec des agents d'IA. | Y a-t-il un développeur iOS confirmé ? Stack tranchée le 11 décembre 2026 : natif, SwiftUI pour iOS et Kotlin avec Jetpack Compose pour Android (D-8, `architecture.md`). |
| Budgets | Temps : **neuf semaines** avant le Ramadan, dont cinq au plus pour construire si l'on veut une soumission à l'App Store début janvier. Budget financier non communiqué. | Budget pour les comptes, trois iPhone et quatre Android de test, les relectures expertes (addictologue, référent religieux, juriste) et un éventuel petit budget de lancement. Estimation dans `risques.md`, section 5. |
| Existant et contraintes imposées | Aucun code existant. Un Mac est indispensable pour iOS. Données des utilisateurs hébergées dans l'Union européenne : Supabase, région Paris. Jusqu'au 14 décembre 2026, la contrainte ajoutait « et de préférence sur leur appareil ». Depuis D-20, un compte est obligatoire et les données partent sur le serveur, chiffrées sur le téléphone avant de partir (proposé). Certaines restent sur le téléphone : Temps d'écran, état du verrou du jour, position exacte (proposé, D-20, question 5). | Supabase Inc. est une société américaine : encadrement du transfert à vérifier avec le juriste (`risques.md`, R11). Lieu des données du fournisseur de courriel à vérifier. |

## 5. Modules activés et intensité

Application stricte de la table 5.3 du framework.

| Module | Activé | Règle | Ce qu'il veut dire ici |
|---|---|---|---|
| M1 Conformité par juridiction | **Oui, complet** | D2 = 3 et D3 ≥ 2 | Matrice France, Belgique, Suisse et Maghreb pour les données religieuses et de santé. Consentement explicite. Analyse d'impact (AIPD). Frontière avec le dispositif médical. Politiques des stores. Classification d'âge. Depuis D-20 : AIPD de toute l'app avant le premier compte en production, et plus seulement de la cordée ; consentement explicite séparé des CGU, dont le caractère « libre » est à vérifier (art. 7.4) ; déclaration du chiffrement à l'ANSSI ; HDS probablement hors champ, à confirmer ; suppression du compte dans l'app et sur le web ; règles 5.1.1(v) et (ix) d'Apple (`risques.md`, R12 et R13). |
| M2 Maîtrise des modèles et équité | **Oui** | D3 ≥ 2 | Aucun modèle d'IA dans la V1, mais des **composants décisionnels** : seuils du dépistage alcool, questions de sécurité, seuil de l'invitation « tunnel », règles du verrou, règles d'orientation vers un professionnel. Ils sont tenus dans un registre, validés par un professionnel de santé et hors de portée de l'agent codeur. |
| M3 Gouvernance runtime | Non | D3 ≠ 3 | |
| M4 Intégration, latence et résilience | Non | D4 = 1 et D5 = 2 | La robustesse du moteur de planification des fenêtres reste le **risque technique n°1** (voir `risques.md`). Elle est traitée par des exigences testables du cahier des charges. Depuis D-20, une panne du serveur ou du courriel bloque l'accueil des nouveaux venus, jamais le verrou ni Stop (cahier, EX-CPT-03). Si D5 monte, M4 passe sans doute à Oui (à vérifier avec la grille). |
| M5 Surveillance continue | **Oui** | D3 ≥ 2 | L'app n'envoie aucun indicateur d'usage (D-12). La surveillance passe par les consoles des stores et la cohorte de bêta, regardées chaque semaine pendant le Ramadan, par les signalements volontaires, les avis et le support, lus chaque jour, et par des interrupteurs à distance. Chaque indicateur a un destinataire et un seuil (cahier, section 18). Depuis D-20, le serveur voit des chiffres : comptes créés, sessions, date d'écriture du coffre à la semaine près. Proposé (D-12, à trancher) : aucun indicateur n'en est tiré, seulement des totaux techniques pour dimensionner le serveur, jamais par personne. S'y ajoute la surveillance de l'envoi des courriels et du serveur, de J1 à J3. |
| M6 Sécurité applicative | **Oui** | D2 ≥ 2 | Données sensibles chiffrées sur l'appareil. Aucun traceur tiers. Pas de donnée personnelle dans les journaux. Secrets hors du code. Revue de code humaine sur tout ce qui touche au stockage et au blocage. Depuis D-20 (proposé) : coffre chiffré de bout en bout avec les bibliothèques du système, clé que l'éditeur n'a pas ; tables du serveur non exposées, accès par des fonctions seules, règles testées par pgTAP en CI ; jeton de session jamais dans la table partagée ; revue humaine aussi sur le compte, le coffre, la suppression, les règles d'accès et les courriels ; relecture extérieure du chiffrement (D-20, question 25). |
| M7 Accessibilité | **Oui, bonnes pratiques** | D1 = 2 | Contrastes AA, tailles dynamiques, VoiceOver et TalkBack, zones tactiles de 44 points, alternatives aux animations. |
| M8 Internationalisation | **Oui, intensité relevée** | Plus d'une langue | Textes externalisés dès le premier jour. Arabe correctement rendu (graphie, sens). Formats de date et d'heure localisés. Calendrier hégirien. |
| M9 Écosystème et API | Non | Pas d'API exposée | |

Ce profil est plus exigeant que celui de l'exemple A du framework (2, 2, 1, 1, 2). Ce sont la nature des données, religieuses et de santé, et le blocage qui le font basculer. Le framework met en garde contre ce cas : « c'est une app grand public » ne réduit pas les exigences.

## 6. Rôles

| Rôle | Tenu par |
|---|---|
| Décideur | Le porteur du projet. Il tranche les questions de `decisions.md` et valide chaque critère de sortie. |
| Testeur | Le décideur, puis une dizaine de proches pendant une semaine, puis une bêta de 100 à 1 000 personnes sur TestFlight et sur le test fermé de Google Play (au moins 12 testeurs pendant 14 jours pour un compte personnel). |
| Validateurs | Trois relectures humaines indépendantes, **obligatoires avant publication** : un **addictologue** ou un médecin, pour le module alcool, les seuils, l'écran de sécurité et les textes sur l'envie ; un **référent religieux**, pour toute citation, toute règle de prière et le module « Regard » ; un **juriste ou DPO**, pour le RGPD article 9, l'AIPD, les CGU et la frontière avec le dispositif médical. Depuis D-20, le juriste couvre toute l'app : base légale de chaque donnée, consentement (art. 7.4), déclaration à l'ANSSI, HDS, DPO éventuel (art. 37.1.c, à vérifier). |
| Relecteur du chiffrement | Proposé le 14 décembre 2026 (D-20, question 25), à trancher : un relecteur extérieur, sur devis. Relecture légère du schéma de clés avant P5, complète avant la 2.0 de Deen4kids. |
| Exploitant | Le décideur, avec un rythme hebdomadaire pendant le Ramadan (voir `lancement.md`). |
| Assistant de réflexion | Agent d'IA (cette session) : cahier des charges, architecture, textes. |
| Outil de design | Agent d'IA : planches d'écrans et charte (`design/`, `charte.md`). |
| Agent codeur | Agent d'IA, qui lit `AGENTS.md`. Il ne touche ni aux seuils du registre, ni aux comptes, ni aux soumissions. Depuis D-20, « comptes » veut dire aussi les comptes des utilisateurs : l'agent ne voit que la préproduction, avec des données fictives, jamais la production, ses sauvegardes ni ses journaux. |
| Navigateur piloté | Facultatif. Jamais pour un compte, un paiement ou une soumission. |

## 7. Les trois risques déjà visibles

Ils sont détaillés dans `risques.md`.

1. **L'autorisation Family Controls d'Apple**, une demande par cible, avec des délais observés d'un jour à plus d'un mois. Sans elle, ni TestFlight ni App Store. À demander dès l'ouverture du compte Apple (D-2 : compte de la SARL dès son D-U-N-S, ou compte individuel de secours le 11 décembre), au plus tard le 18 décembre (risque R5 : statut de l'éditeur, D-U-N-S, test fermé de Google Play).
2. **Le délai de revue de l'App Store** en janvier 2027 : d'une à sept semaines signalées fin 2026. Première soumission entre le 4 et le 8 janvier, le 20 janvier au plus tard.
3. **La confiance** : un fichier de musulmans pratiquants avec leurs habitudes intimes serait un actif toxique.
   - **Jusqu'au 14 décembre 2026**, la réponse était d'architecture : tout reste sur l'appareil, sans compte obligatoire ni traceur.
   - **Depuis D-20, ce fichier existe** : chaque personne a un compte, et les données de l'app vont sur un serveur de l'éditeur, dans l'Union européenne. Cette réponse ne tient plus.
   - **La nouvelle réponse**, toujours d'architecture (proposée, `architecture.md`, section 15) : ce que la personne note est chiffré sur son téléphone avant de partir, avec une clé que l'éditeur n'a pas. Le serveur ne lit que l'adresse e-mail, l'état du Pass et des dates. Même l'éditeur ne peut pas savoir quelles habitudes une personne suit. Temps d'écran, état du verrou du jour et position exacte ne partent jamais. Aucun traceur, aucune publicité, aucune revente. Rien de visible ne nomme les habitudes de l'espace discret : ni le nom, ni les fiches, ni les courriels, ni les achats.
   - **Ce qui reste exposé** : la liste des adresses, qui révèle l'usage d'une app religieuse. Sa fuite obligerait à prévenir chaque personne (`risques.md`, R11). Et si une personne perd son téléphone et sa clé de secours, personne ne peut rouvrir ses données (R14).

S'y ajoute un risque humain : les trois relectures obligatoires (R8). Les risques majeurs sont dans `risques.md` : dix jusqu'au 14 décembre 2026, dix-sept depuis D-20 (R11 à R17).

## 8. Critère de sortie de l'étape 0

- [x] Profil écrit, modules nommés avec leur intensité.
- [x] Rôles attribués, y compris les trois validateurs humains.
- [ ] Profil **relu par le décideur**.
- [ ] Profil relu après D-20 : niveaux D2 et D5, et activation de M4, vérifiés avec la grille du framework.
- [ ] Dépôt du produit créé sur un compte du décideur. Ce dossier vit pour l'instant dans le dépôt d'apprentissage `claudecode`.
- [ ] Comptes développeur Apple et Google ouverts ou vérifiés (voir `lancement.md`, semaine 1).
