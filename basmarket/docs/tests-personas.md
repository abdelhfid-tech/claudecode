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

| Persona | Qui | Appareil, langue, devise | Parcours |
|---|---|---|---|
| Sarah | Décoratrice d'intérieur à New York | Ordinateur et téléphone, anglais, USD | Compte pro, tapis sur mesure de 8 × 10 ft, devis, acompte, jalons en photo, prix droits payés, suivi, certificat d'authenticité |
| Hessa | Acheteuse à Dubaï, prépare le Ramadan | Téléphone, arabe, AED | Lanternes et caftan, prix en dirhams émiratis, délai garanti avant une date, écran de droite à gauche |
| Lukas | Acheteur à Berlin, l'application n'est pas en allemand | Téléphone, anglais, EUR | Tapis Beni Ouarain : dimensions en cm, prix TVA et droits compris, délai, règles de retour |
| Youssef | Diaspora à Lyon, cette fois livré chez lui | Téléphone, français, EUR | Cadeau de mariage livré à Lyon, suivi international, réception confirmée |
| Karim au hub | Coursier et préparateur au hub de Fès | Téléphone et ordinateur, arabe | Recevoir les pièces collectées, contrôler, peser, emballer, imprimer les documents (doublure), remettre au transporteur (doublure) |
| Le porteur | Administrateur | Ordinateur, français | Ouvrir un pays, régler les taux de change et la marge, vérifier le coût rendu, ouvrir une catégorie à l'export |
| Le fraudeur | Cherche la faille | Tous | Cartes volées (3-D Secure en échec), contestation après réception, livraison vers un pays fermé, arrondis de conversion, double vente d'une pièce unique sur deux canaux |

## La boucle

1. **Rejouer.** Chaque parcours a un script Playwright dans `outils/personas/`. Ces scripts utilisent le Playwright installé sur la machine : ils n'ajoutent aucune dépendance au dépôt. Chaque script tourne sur l'aperçu de production en mode démo, avec captures d'écran, mesures et axe.
2. **Trier.**
   - Bloquant : le parcours ne va pas au bout, ou une règle R1 à R12 est violée.
   - Important : le parcours va au bout avec peine (confusion, lenteur, texte illisible, cible trop petite).
   - Mineur : finition.
3. **Corriger.** Le gardien de la brique concernée corrige, avec un test qui échouait avant.
4. **Rejouer.** On recommence jusqu'à deux tours de suite sans rien d'important.
5. **Rendre compte.** Le rapport va dans `docs/rapports/personas-<tranche>.md` : parcours, mesures, captures clés, problèmes et leur sort.
