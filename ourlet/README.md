# Ourlet, MVP web

Web app de mode pudique et élégante : la personne choisit un style, un niveau de couverture,
un budget et une occasion ; Ourlet compose des tenues aux couleurs accordées à partir de
produits en promotion, et renvoie vers les enseignes par des liens affiliés.

## Ce qui marche aujourd'hui

- Profil de style (sobre, pudique, élégant, décontracté, coloré), sans aucune référence religieuse.
- Deux niveaux de couverture, appliqués à la tenue entière (un gilet long à manches longues couvre un haut à manches courtes, un legging demande un haut qui couvre les cuisses…).
- Composition de tenues sous budget, notées sur l'accord de couleurs (règle 60/30/10, camaïeu, complémentaires, neutres), le style et les promos.
- Fiche tenue : pourquoi les couleurs vont ensemble, jauge du budget, bouton « Changer » pour remplacer une pièce.
- Recherche filtrée par catégorie et promo, favoris, couleurs à éviter.
- Mensurations facultatives (hauteur, poitrine, taille, hanches, pointure) : taille conseillée pièce par pièce d'après le tableau des tailles françaises (`js/mensurations.js`), alertes de longueur selon la hauteur, et silhouette aux proportions de la personne habillée de la tenue (`js/mannequin.js`). Aucune photo.
- Livraison (`js/livraison.js`) : délai souhaité (peu importe, 2 jours, 4 jours, une semaine), modes acceptés (domicile, point relais, retrait en magasin, express), frais de port comptés ou non dans le budget. Chaque tenue affiche ses frais (un envoi par enseigne, seuil de gratuité compris) et une date d'arrivée estimée en jours ouvrés. Sources réelles : lu depuis le champ `delivery` de Google Shopping et le titre des bons plans Dealabs ; « à vérifier » quand la source ne dit rien.
- Neuf ou occasion : choix dans le profil, pièces de seconde main dans la démo (Enseigne F), détection « occasion, seconde main, vintage, reconditionné » sur les sources réelles. La styliste comprend aussi « d'occasion » et « pour samedi ».
- Décor « Mille et une nuits » : motif zellige en étoiles à huit branches, frise bleu nuit et or, arches au-dessus des tenues. Pas de symbole religieux.
- Boutiques préférées (`js/boutiques.js`) : l'utilisatrice coche ses enseignes ou ajoute un site ; leurs pièces passent devant dans les tenues et la recherche. Pas de raccourcis vers les sites et aucun identifiant stocké : on sort seulement depuis un produit, dans un nouvel onglet où elle est déjà connectée.
- Tunnel de sortie (`api/sortie.js`) : chaque clic vers un site passe par `/api/sortie`, qui ajoute le lien affilié s'il existe (`js/affiliation.js`), compte le clic dans les journaux Vercel (site, origine, produit ; rien sur la personne) et redirige. Refuse les liens sans produit et les accueils de site. Page d'avertissement pour les sites inconnus.
- Tableau de bord des clics (`tableau.html`, `api/clics.js`, `serveur/compteur.js`) : clics par jour, par boutique, part via lien affilié, produits les plus cliqués. Base Supabase (projet « ourlet », Paris) : table `clics` fermée par RLS, écriture par la fonction `ourlet_compter_clic` (clé publique), lecture par `ourlet_statistiques_clics` (clé secrète seulement). Page protégée par `TABLEAU_CLE`.
- Données gardées sur l'appareil uniquement (localStorage), bouton « Effacer mes données ».

## Styliste virtuelle

Onglet « Styliste » : une demande en langage naturel (« une tenue sobre pour un mariage, 120 € max, sans noir »)
devient des réglages (profil, couverture, budget, occasion, couleurs, recherche), puis l'app recompose les tenues.
Trois moteurs, essayés dans l'ordre (`js/styliste.js`) :

1. le serveur, `api/styliste.js`, qui appelle Claude (`claude-opus-5-5`, effort bas, sortie JSON contrainte par schéma) ; il faut `ANTHROPIC_API_KEY` ;
2. Claude directement depuis la page quand elle est ouverte dans Claude ;
3. un interprète local à mots-clés, sans réseau.

Garde-fous : la styliste ne parle que de mode, ne demande ni ne reprend religion, santé ou origine, et
la conversation n'est jamais enregistrée (ni sur l'appareil, ni côté serveur).

## Sources de produits

| Source | État | Ce qu'il faut |
| --- | --- | --- |
| Catalogue de démo | actif | rien (produits et enseignes fictifs) |
| Google Shopping | prêt, en attente de clé | une clé [SerpApi](https://serpapi.com) dans `SERPAPI_KEY` (Google n'a pas d'API publique de recherche produits) |
| Dealabs | prêt, à vérifier au déploiement | rien ; flux RSS réglable dans `DEALABS_RSS` |
| Amazon | prévu | clés de l'API produits d'Amazon Partenaires (ouverte après les premières ventes) |
| AliExpress | prévu | clés AliExpress Portals |

Les produits réels passent par `js/extraction.js`, qui devine catégorie, longueur, manches, coupe,
couleur et transparence depuis le titre. Quand un attribut est deviné, la fiche produit invite à vérifier.

Tous les liens sortants passent par `js/affiliation.js` : il suffit d'y renseigner l'identifiant
Awin et les programmes rejoints (ou le tag Amazon) pour que les liens deviennent affiliés.

## Lancer en local

```bash
cd ourlet
cp .env.example .env   # puis remplir les clés disponibles
npm start              # http://localhost:3000
npm test
```

Sans serveur (page ouverte telle quelle), l'app utilise le catalogue de démo.

## Déployer

Le dossier `ourlet/` se déploie tel quel sur Vercel : `api/produits.js` devient la fonction
`/api/produits`, le reste est servi en statique. Les clés vont dans les variables d'environnement du projet Vercel.

## Organisation

```
index.html, css/, js/      l'app (modules ES, sans étape de build)
js/regles.js               profils, niveaux de couverture
js/couleurs.js             accords de couleurs
js/tenues.js               composition et remplacement de pièces
js/extraction.js           produit brut → produit normalisé
js/affiliation.js          liens sortants et affiliation
api/produits.js            point d'entrée serveur
serveur/agregateur.js      appel des sources en parallèle, cache
serveur/sources/           un fichier par source
tests/                     tests du moteur (node --test)
```
