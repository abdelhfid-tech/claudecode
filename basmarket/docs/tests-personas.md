# Tests par personas

Les tests automatiques prouvent les règles. Les tests par personas prouvent que de vraies personnes, dans de vraies conditions, arrivent au bout de leur parcours. On les rejoue à la fin de chaque tranche (V1, V1.1, V1.2, V2), puis on recommence jusqu'à ce qu'un tour ne trouve plus rien d'important.

## Les conditions réelles, simulées

| Condition | Comment on la simule (Playwright, Chromium installé) |
|---|---|
| Petit Android | Viewport 360 × 740, `isMobile`, `hasTouch`, échelle 2 ; ou `devices['Galaxy S9+']` |
| Réseau lent (3G dans la médina) | CDP `Network.emulateNetworkConditions` : 400 kbit/s, latence 400 ms |
| Téléphone lent | CDP `Emulation.setCPUThrottlingRate` à 4 |
| Hors connexion | `context.setOffline(true)` en plein parcours |
| Une main | Actions principales dans le bas de l'écran ; cibles d'au moins 44 px, mesurées sur chaque bouton et chaque lien |
| Lecture difficile | Nombre de mots par écran ; une icône toujours accompagnée d'un mot ; aucun jargon |
| Arabe de droite à gauche | Langue `ar` : rien ne déborde, l'ordre des éléments est miroir, les nombres restent lisibles |
| Ordinateur de l'équipe | 1280 × 800 pour la console |
| Accessibilité | axe-core sur chaque écran ; Lighthouse mobile sur les pages clés |

Contrôles automatiques à chaque écran :
- aucune clé de traduction brute affichée (par exemple `comptes.titre`) ;
- aucun débordement horizontal à 360 px ;
- aucune erreur dans la console du navigateur ;
- montants au bon format (dirham, et devise de l'acheteur en V2) ;
- cibles tactiles d'au moins 44 px ;
- aucune violation axe sérieuse ou critique.

## Les personas

### V1 et suivantes, au Maroc

| Persona | Qui | Appareil, langue | Parcours |
|---|---|---|---|
| Maâlem Driss | Dinandier à Seffarine, 58 ans, lit peu, parle darija | Android d'entrée de gamme, arabe | Devenir vendeur, suivre sa demande, voir ses pièces publiées, remettre ses colis au coursier, voir ses reversements (commission et net) |
| Fatima | Tisserande d'une coopérative près de Fès | Petit Android, réseau lent, une main, arabe | Parcourir la Médina, retrouver ses commandes hors connexion, comprendre un écran vide ou une erreur |
| Emma | Touriste anglaise, logée dans un riad | Téléphone, anglais | Trouver un atelier, commander, se faire livrer au riad (nom, derb, repère), payer à la livraison, confirmer la réception |
| Youssef | Diaspora à Lyon, commande pour sa mère à Fès | Téléphone, français | Commander depuis l'étranger, livrer à une adresse au Maroc, suivre la commande ; paiement par carte en V1.2 |
| Iman | Modératrice de l'équipe | Ordinateur, français | Vérifier les vendeurs, relire les premières pièces, traiter les signalements, lire le journal |
| Karim | Coursier | Android en mouvement, darija et arabe | Collectes du jour dans l'ordre des ateliers, code de remise, « livrée et payée » ou « refusée » avec motif |
| Le porteur | Administrateur | Ordinateur et téléphone, français | Tableau de bord, taux par catégorie, réglages, interrupteurs (y compris pour quelques profils), reversements versés |
| Le fraudeur | Cherche la faille | Tous | Lire les données d'un autre ; publier en étant « en attente » ou « suspendu » ; publier du neuf en particulier ; changer un prix après commande ; rejouer un code de remise ; entrer dans la console ; injecter du HTML dans un nom d'atelier ; quantités négatives ; acheter deux fois une pièce unique en même temps ; reverser avant la réception ; voir le compteur de colis refusés |

### V2 · L'export

Un parcours de la V2 se rejoue dès que ses briques sont construites, même si leurs interrupteurs sont éteints en production : il tourne sur l'aperçu, avec les interrupteurs allumés pour le test et toutes les doublures (paiement, transport, change, messages). Sarah, Hessa, Lukas, Emma et Claire tournent sur les doublures tant que leur pays n'est pas ouvert (décisions M1-7 et M1-8). L'Allemagne et le Royaume-Uni sont proposés en vague 3 : le parcours de Lukas et celui d'Emma se jouent aussi une fois pays fermé, et doivent alors finir sur « Être prévenu ».

| Persona | Qui | Appareil, langue, devise | Parcours | Briques |
|---|---|---|---|---|
| Sarah | Décoratrice d'intérieur à New York | Ordinateur et téléphone, anglais, USD | Compte pro, tapis sur mesure de 8 × 10 ft, devis accepté par l'atelier, acompte, jalons en photo, prix droits payés, suivi, passeport de pièce | BM-19, BM-35, BM-18, BM-26, BM-22 |
| Hessa | Acheteuse à Dubaï, prépare le Ramadan | Téléphone, arabe, AED | Lanternes et caftan, prix en dirhams émiratis, « commandez avant le … » pour une date donnée, écran de droite à gauche | BM-16, BM-17, BM-26 |
| Lukas | Acheteur à Berlin ; l'application n'existe pas en allemand | Téléphone, anglais, EUR, marché en-de | Tapis Beni Ouarain : dimensions en cm, prix TVA et droits compris, délai ; la composition, les consignes et le droit de rétractation lui sont montrés en allemand (textes obligatoires) ; tant qu'ils manquent, le pays ne s'ouvre pas (`langue_obligatoire_manquante`) | BM-16, BM-25, BM-26, BM-28 |
| Youssef | Diaspora à Lyon, cette fois livré chez lui | Téléphone, français, EUR | Cadeau de mariage livré à Lyon avec un message et un bordereau sans prix, paiement par carte, suivi international, réception confirmée | BM-16, BM-27, BM-32, BM-17 |
| Emma, de retour à Londres | La touriste de la V1, après un stage de poterie à Fès | Téléphone, anglais, GBP | Fin du stage : « Suivre cet atelier » ; trois mois plus tard, depuis Londres, « Commander depuis chez soi » à cet atelier ; la commande porte la provenance « stage » | BM-23, BM-13, BM-22, BM-16 |
| Claire | Architecte d'intérieur à Paris | Ordinateur, français, EUR | Zellige au m² : calcule 12,4 m² de crédence (15 boîtes), commande un échantillon, puis un lot de cuisson ; compte pro, demande de prix en DAP (droits à sa charge), guide de pose | BM-36, BM-19, BM-26 |
| Maâlem Driss, en V2 | Le dinandier de la V1, qui reçoit une demande de l'étranger | Android d'entrée de gamme, darija à la voix | Proposition de sur-mesure lue en vocal : net et délai en grands chiffres, trois boutons « Oui », « Non », « Appelez-moi » ; photo du jalon « matières » et avance versée ; « Payé vers le … » à l'écran et en vocal ; il voit que son net est le même qu'au Maroc | BM-18, BM-29, BM-07 |
| Fatima, en V2 | Tisserande, membre d'une coopérative | Petit Android, arabe ; la présidente a l'ordinateur | Sa pièce nomme « Fait par Fatima » si elle l'a accepté ; la présidente ouvre « Par membre » et voit, ce mois-ci, les pièces vendues et le net de Fatima ; Fatima fait retirer son accord « photo » par la présidente (« Ce que je montre ») et sa photo disparaît aussitôt | BM-22, BM-29 |
| Iman, en V2 | Modératrice | Ordinateur, français | Page « À traiter » : fiches export à compléter et codes SH à choisir, histoires et traductions à relire (R1), photos de jalons à valider, messages WhatsApp à envoyer à la main, dossiers de change qui approchent de leur échéance | BM-30, BM-25, BM-22, BM-24, BM-18, BM-29, BM-31 |
| Karim au hub | Coursier et préparateur au hub de Fès | Téléphone et ordinateur, arabe | Recevoir les pièces collectées, contrôler, peser, emballer (plié, vide, démonté), imprimer les documents (doublure), remettre au transporteur (doublure) | BM-32, BM-33 |
| Le porteur | Administrateur | Ordinateur, français | Pilote assisté : une vente export faite à la main, du devis au rapatriement ; ouvrir un pays ; saisir le taux du jour ; vérifier le coût rendu ; ouvrir une catégorie à l'export ; créer un interrupteur d'export par la fonction réservée | BM-31, BM-30, BM-16, BM-26, BM-25 |
| Le fraudeur | Cherche la faille | Tous | Cartes volées (3-D Secure en échec), contestation après réception, livraison vers un pays fermé, arrondis de conversion dans les deux sens, double vente d'une pièce unique sur deux canaux, devis accepté sans l'accord de l'atelier, basculer un interrupteur `export_` sans être administrateur, lire le relevé d'une autre coopérative | BM-16, BM-34, BM-18, BM-30, BM-38, BM-22 |

Mesures propres à la V2 :
- un montant converti dans la devise de l'acheteur, puis reconverti en dirhams au même taux (celui de la commande), s'écarte au plus d'une unité mineure, comme le prévoit BM-16 ;
- un écran de l'artisan n'affiche jamais une devise étrangère seule : le net est toujours en dirhams ;
- chaque texte d'un artisan traduit pour l'étranger porte la date de sa relecture (R1).

## La boucle

1. **Rejouer.** Chaque parcours a un script Playwright dans `outils/personas/`. Ces scripts utilisent le Playwright installé sur la machine : ils n'ajoutent aucune dépendance au dépôt. Chaque script tourne sur l'aperçu de production en mode démo, avec captures d'écran, mesures et axe.
2. **Trier.**
   - Bloquant : le parcours ne va pas au bout, ou une règle R1 à R12 est violée.
   - Important : le parcours va au bout avec peine (confusion, lenteur, texte illisible, cible trop petite).
   - Mineur : finition.
3. **Corriger.** Le gardien de la brique concernée corrige, avec un test qui échouait avant.
4. **Rejouer.** On recommence jusqu'à deux tours de suite sans rien d'important.
5. **Rendre compte.** Le rapport va dans `docs/rapports/personas-<tranche>.md` : parcours, mesures, captures clés, problèmes et leur sort.
