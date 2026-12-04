# Radar d'arbitrage de tendances : plan V1

Version 2, validée sur le principe le 28 novembre 2026.

## État d'avancement (4 décembre 2026)

**En chiffres**
- 31 commandes (`python3 -m radar --help`), 12 skills et 3 agents dans le plugin, 660 tests hors ligne. La CI les lance sur Python 3.11 et 3.13, avec les trois flux n8n.
- 7 sources actives : classements et disponibilité App Store (28 vitrines), tendances du jour de Google (US, FR, MA, AE, SA), autocomplétion Google et YouTube (US, AE, FR, MA), et le lundi l'autocomplétion ville par ville, produits et assortiment du magasin. En plus, la fiche d'un produit à la demande (5 requêtes au plus).
- 4 sources coupées : Google Play (robots.txt), le jeu Wikimedia par pays (sport et célébrités, Maroc presque invisible), et deux sources prêtes mais coupées par défaut, à mettre en service sur le serveur : la veille des pages de verrous et la presse métier.
- Durées : la collecte du jour prend environ 20 minutes (23 le lundi), les relevés du lundi environ 15 minutes.
- Relevés réels de l'espace de travail, du 28 novembre au 3 décembre : 2 à 3 jours bons sur 6 attendus pour les sources quotidiennes, car ils ont été lancés à la main. Le pilote de 14 jours par le cron du serveur n'a pas encore de résultat.

**Fait**
- Collecte (section 5) : robots.txt lu et respecté, débit par site, reprises bornées, disjoncteur après un refus, un seul écrivain, rattrapage d'un relevé du lundi raté (une reprise par semaine au plus, jamais sur un site qui a refusé), santé par source (dernier relevé complet, retards, alertes).
- Le radar complet du lundi (`radar semaine`) : 3 à 5 actions datées, dates de commande des saisons, le magasin, les professionnels à appeler, la vue d'ensemble du digital et l'état du relevé. Il part sur Telegram par n8n en deux messages courts, puis viennent les brouillons de Claude.
- Module magasin, pour un commerce de Fès : familles de produits avec trois notes sur 100 (alignement, rentabilité, faisabilité), produits installés à Casablanca et pas encore à Fès, fiche d'un produit à la demande, commande de saison avec prix conseillés, import des ventes, professionnels à démarcher, idées de produits. Les dates des fêtes sont calculées : elles sont marquées « approchées ».
- Vue d'ensemble du digital : écarts de disponibilité des apps, détection et journal des prévisions (section 7), termes suivis, demande au Maroc, repérages TikTok et Instagram saisis à la main, contenu réactif (section 3).
- Initiatives : chance de décoller en 12 mois, marge par mois si ça marche, gain par heure, moyenne sur 24 mois ; scénarios (`profil_ia` par défaut, `solo` pour le profil brut) ; notes sur 100 (pour les modèles d'activité : la note du classement, puis ses parts rentabilité, faisabilité et atouts) ; 50 fiches d'aides et de freins datées au Maroc et en France ; règles par pays avec leurs échéances.
- Déploiement : votre serveur Hostinger (cron, trois flux n8n), ou l'agent de la Claude Console sans serveur. Tableau de bord : un artifact Dashboard de claude.ai (section 8).
- Plugin : 12 skills, 3 agents, `claude plugin validate --strict` passe. Un skill de dépôt sert les sessions ouvertes depuis le téléphone.

**Pas fait**
- Hooks et runbooks (section 8.1), tâche planifiée Claude Code qui propose par demande de fusion.
- Pilote de 14 jours sur le serveur, puis décision source par source (section 13).
- Google Trends en comparaison, Pinterest Trends, Jumia, fiches Google Play (section 5).
- Ancrage du journal par OpenTimestamps : l'empreinte part aujourd'hui dans le plan envoyé sur Telegram.
- Lecture de la page officielle de PayPal pour le Maroc : 9 modèles d'activité en dépendent.

**Abandonné**
- La collecte sur GitHub : les données n'entrent pas dans le dépôt, la collecte tourne sur votre serveur.
- Les classements Google Play, Google News, Bluesky et Mastodon, les vues Wikipedia par article, Product Hunt, la recherche GitHub (section 5).

**Signaux du relevé du 3 décembre**
- Apps fortes à l'origine, absentes en France et au Maroc : TikTok Pro (n°1 aux USA), Muse from Meta (n°1 au Canada), PineDrama (n°11 aux USA).
- Classées en France, absentes au Maroc : Shop, Vinted, Whatnot, Wero. « whatnot maroc » et « tiktok shop maroc » sont cherchés au Maroc : de la demande sans offre locale.
- Installés à Casablanca, à peine cherchés à Fès : créatine, Hyrox, matcha, pilates reformer, Temu.

**Constat de la grille sous vos contraintes** : avec 10 h par semaine et 1 200 € (section 14), aucun modèle ne paie votre heure pour des clients au Maroc. Pour la France, depuis le Maroc, l'atelier en ligne n8n et l'automatisation à prix fixe la paient dans le cas favorable seulement. Ce sont des hypothèses jusqu'au premier test de demande.

**Vos réponses du 28 novembre** (détail en section 14) : dépôt public, contenu réactif au niveau A, structure juridique à définir, une société existante de l'utilisateur, sans lien avec le projet, serveur Hostinger avec n8n déjà disponible.

**Prochaines étapes** : installer le radar sur votre serveur (ou lancer l'agent Console) et faire le pilote de 14 jours ; importer les trois flux n8n et les tester avec `radar liaison` ; mettre en service la veille des verrous et la presse métier ; remplir vos coûts d'achat et importer vos premières ventes ; fusionner la branche de travail dans `main` ; premier test de demande d'une initiative.

Ce plan s'appuie sur une étude préalable en 13 axes : sources de données, plugins Claude Code, méthode de scoring, marchés France, Maroc, Afrique et Québec, taxonomie, tendances US, concurrence, économie des initiatives. Chaque axe a été contre-vérifié par un agent indépendant. Le plan lui-même a été soumis à une critique adverse. La version 2 en tient compte. Les corrections principales sont en annexe A.

---

## 1. Cadrage retenu

| Question | Votre choix |
|---|---|
| Usage | Studio personnel d'abord, productisable plus tard |
| Marché prioritaire | Maroc et France ; le reste de la francophonie en lecture |
| Forme | Plugin Claude Code et tableau de bord |
| Budget données | 0 € en V1, connecteurs payants branchables ensuite |
| Niches | Les quatre familles : conso et lifestyle, argent et travail, tech et IA, médias et divertissement |
| Moyens par initiative | Solo, moins de 10 h par semaine, 1 200 € de capital au plus (1 000 € jusqu'au 4 décembre) |
| Profondeur | Brief stratégique et kit de lancement ; rien n'est publié sans vous |

---

## 2. Ce que l'étude change à l'idée de départ

**1. Le décalage n'est pas un nombre, c'est un statut et une fenêtre par pays.** L'idée d'un retard fixe entre les USA, la France puis le Maroc ne tient pas. Les délais observés vont de quelques jours (contenus, sorties mondiales) à plusieurs années, ou jamais (produits réglementés). Ils dépendent d'une classe de friction :

| Classe | Nature | Décalage USA vers France observé | Exemples |
|---|---|---|---|
| A | Format de contenu, pratique gratuite, produit simple | 0 à 6 mois | matcha, run clubs, Wordle |
| B | App ou service mondial sans frein réglementaire | 5 à 18 mois | Temu, micro-dramas, Labubu |
| C | Fonction dépendant d'une plateforme ou du droit européen | 5 à 19 mois en France, 33 en Belgique | Threads, TikTok Shop, Apple Pay |
| D | Produit réglementé (santé, finance, alcool, nicotine) | 24 à 60 mois, ou jamais | sodas prébiotiques, hard seltzer |
| E | Pratique demandant une infrastructure physique | 24 à 70 mois | Hyrox, pickleball |
| F | Modèle qui suppose de payer | 48 mois et plus | newsletters payantes |

Ces fourchettes reposent sur une douzaine de cas réellement datés. Ce sont des hypothèses à recalibrer, pas un modèle validé.

**2. La diffusion va dans plusieurs sens.** Le padel, la seconde main (Vinted) et Hyrox sont plus avancés en Europe qu'aux USA. Le chocolat de Dubaï est arrivé en Allemagne et en France avant les USA. Les plateformes testent souvent ailleurs d'abord : TikTok Pro est sorti en Allemagne et au Portugal avant les USA, Muse au Japon et au Mexique avant le Royaume-Uni. Le radar date donc la première disponibilité sur environ 25 pays et suit aussi les flux inverses, qui sont des opportunités d'export.

**3. Au Maroc, les usages passent, les rails officiels non.** Le live shopping s'y fait déjà via TikTok, WhatsApp et le paiement à la livraison, sans TikTok Shop. Stripe, Shopify Payments et TikTok Shop n'y sont pas disponibles. Un particulier ne peut dépenser que 20 000 DH par an en ligne en devises. Chaque pays est donc décrit par une grille de verrous (paiement, change, statut fiscal, plateformes, réglementation). Au Maroc, l'événement exploitable est souvent l'ouverture d'une porte plutôt que la tendance elle-même.

**4. Au Maroc, le radar mesurera souvent « non mesurable ».** Les grandes sources ouvertes y sont presque aveugles : Wikimedia publie environ 80 lignes par jour pour le Maroc contre plus de 10 000 pour la France, Google Trends tombe à zéro sous son seuil de volume, et Pinterest regroupe le Maroc avec la Turquie. Le radar distingue donc « absent » de « non mesurable » et ne conclut jamais à une fenêtre ouverte sur une absence mal mesurée.

**5. Pour un solo à temps partiel, la contrainte est le temps et la distribution, pas la prévision.** 17,3 % des apps atteignent 1 000 $ de revenu mensuel en deux ans ; l'app médiane encaisse environ 72 $ par mois à un an (RevenueCat 2026). Les nouvelles apps ont doublé au premier semestre 2026 pour des téléchargements en hausse de 2 % (Sensor Tower) : fabriquer ne coûte plus rien, se faire connaître coûte tout. Le radar doit donc produire peu de décisions, compatibles avec 10 h par semaine, et chaque kit doit dire où trouver les premiers clients.

**6. La détection de tendances est une commodité.** Des dizaines d'outils détectent des tendances et beaucoup ont déjà un serveur MCP. La comparaison entre pays commence à apparaître (un acteur Apify, un plugin du même nom que notre prototype), sans recommandation exécutable. L'avantage défendable, si vous productisez un jour, est un journal de prédictions horodatées, ancré à l'extérieur du dépôt et résolu par pays.

---

## 3. Le modèle d'exploitation du studio

C'est la partie qui conditionne tout le reste.

**Une décision par semaine.** Le radar ne sort pas cinq opportunités par semaine, mais une décision : lancer un test, continuer, arrêter, ou ne rien faire. Il propose au plus un nouveau candidat ; le reste va en liste de surveillance. « Aucune opportunité cette semaine » est une sortie valide.

**Un entonnoir en deux étapes.**

| Étape | Plafond | Durée | Sortie |
|---|---|---|---|
| Test de demande | 20 h et 150 € | 2 à 3 semaines | Seuil chiffré écrit avant le lancement (par exemple 30 inscrits, 10 conversations qualifiées, 3 précommandes) |
| Construction | Une seule à la fois, après un test réussi | Selon le brief | Premier euro, puis critère d'arrêt |

Les trois à cinq paris par trimestre deviennent trois à cinq tests de demande, pas trois à cinq produits.

**Un budget d'heures appliqué comme porte.** Sur 10 h par semaine : 1 h de revue du radar, 1 h de maintenance de l'outil au plus, le reste pour l'initiative en cours. Une initiative dont l'exploitation dépasse 25 h par mois est écartée avant tout calcul de score. La grille économique de l'étude place l'agence d'automatisation à environ 21 h par semaine : elle ne passe qu'en version réduite (une offre, un livrable).

**Un profil du fondateur dans la configuration.** Il contient :
- résidence fiscale et structure (micro-entreprise, auto-entrepreneur, société) ;
- rails de paiement ouverts ;
- langues, dont la darija ;
- canaux et audiences déjà possédés ;
- trésorerie et coûts fixes mensuels du studio ;
- coût horaire de référence.

Ces données décident de ce qui est faisable : le pays du vendeur compte autant que celui de l'acheteur. Une cellule a donc deux dimensions de pays, celle de l'acheteur et celle du vendeur. C'est indispensable pour les pistes transfrontalières (services vendus en euros depuis le Maroc, diaspora).

**Un kit qui commence par la distribution.** Chaque kit de lancement contient :
- un plan de canal chiffré : où trouver les 100 premiers prospects, comment obtenir 20 conversations, ou un test payant de 50 à 100 € ;
- l'instrumentation : statistiques de la page, liens suivis, seuils ;
- ensuite seulement la landing page, les posts et les visuels.

**Un journal des initiatives**, distinct du journal des prédictions : heures passées, euros dépensés et encaissés, résultat du test, décision.

**Un critère d'arrêt pour le radar lui-même.** Si, à 12 semaines, le radar n'a déclenché aucun test de demande qui ne figurait pas déjà dans la liste a priori de l'étude, il est réduit à la collecte et à la veille des verrous. Rien ne justifie alors d'y passer plus de temps.

**Module de contenu réactif (retenu au niveau A : rien n'est publié sans votre validation).** Les tendances de classe A (mèmes, formats, sorties mondiales) passent de l'anglais au français en quelques jours : entre −8 et +8 jours pour Squid Game ou Wordle. Construire un produit n'a alors aucun sens ; seule une publication rapide en tire parti. Le module fonctionne ainsi :
- Quand une tendance de classe A monte aux USA sans équivalent en français ou en darija, le radar prépare dans la journée un court paquet : post, carrousel ou script de vidéo courte.
- Vous validez sur téléphone, en 15 minutes environ, puis la publication est planifiée.
- Le volume est plafonné à 2 ou 3 contenus par semaine.
- La règle est « l'IA en coulisses, l'humain en façade », avec l'étiquetage exigé par l'AI Act.

Mise en œuvre (`deploy/`, `radar/reactive.py`) :
- **Deux entrées.** Chaque matin, le radar envoie au plus 8 candidats à votre n8n : tendances du jour aux USA absentes en France, apps récentes absentes en France ou au Maroc, et articles de la presse métier quand cette source est en service. Les pages Wikipedia n'y entrent plus : la source est coupée. Les sources gratuites captent des événements plus que des formats : un formulaire n8n vous permet donc d'ajouter une tendance vue sur TikTok ou Instagram.
- **Tri.** Le code écarte le sport, la politique, les drames et les candidats déjà envoyés depuis moins de 14 jours. Claude écarte ensuite l'actualité sans angle utile et choisit au plus un candidat.
- **Brouillon.** Post en français, en darija latine et en darija arabe, ou script de vidéo courte, avec la liste des faits à vérifier et le signalement des visuels IA. La sortie suit un schéma JSON strict.
- **Validation.** Le brouillon arrive sur Telegram avec un lien vers un formulaire « Programmer » ou « Rejeter », valable 48 heures. Un formulaire plutôt qu'un lien direct, pour qu'un aperçu de lien ne puisse rien déclencher.
- **Publication.** Avec Blotato, les textes validés sont programmés au prochain créneau libre sur vos comptes texte. Les vidéos ne sont jamais publiées automatiquement. Sans Blotato, vous recevez le texte à publier vous-même.
- **Coût** : 5 à 10 centimes d'API Claude par brouillon, plus Blotato (29 $ par mois) si vous le prenez.

Ce module n'est pas un archétype « contenu produit en masse ». Celui-ci est le dernier de la grille économique dans tous les pays (chaîne sans visage : 35 sur 100 en France ; SEO programmatique : 40), parce que les plateformes le pénalisent :
- YouTube démonétise les contenus génériques ou répétitifs, et vise les personnages IA sur les sujets sensibles.
- Google sanctionne depuis mars 2024 les contenus produits en masse.
- Un résumé IA fait tomber le taux de clic de 15 % à 8 % (Pew).

**Option de distribution (votre décision, section 14).** À partir de la semaine 4, publier vous-même la synthèse hebdomadaire en français, en 30 minutes, en newsletter ou sur LinkedIn. C'est le seul actif de distribution que le radar crée gratuitement, et c'est le test réel d'une productisation future.

---

## 4. Ce que fait l'outil

```
Chaque jour (code, sans IA)        Chaque semaine (code puis Claude)        À la demande (vous)
───────────────────────────        ─────────────────────────────────        ───────────────────
Instantanés par pays et source ──► Détection et statut par pays        ──►  Brief stratégique
Disponibilité des apps (28 pays)   Prédictions pour toute entité            Kit de lancement
Autocomplétion historisée          qui franchit le seuil (code)             (canal d'abord)
Veille des pages de verrous        Propositions de Claude : entités,        Journal des
Santé de chaque source             mots-clés FR/AR/darija, niche, classe    initiatives
                                   (statut « proposé », validées par vous)
                                   Plan de la semaine, tableau de bord
```

**Le module magasin, pour un commerce de Fès** (ajouté après le 28 novembre).
- Chaque lundi, chaque produit d'une famille (enfants, cuisine, soin…) est cherché avec « fès », « casablanca » et « maroc », en français et en arabe. Le radar en tire un verdict : demandé à Fès, en avance à Casablanca, à vendre d'abord en ligne, à réduire.
- Chaque produit reçoit trois notes sur 100 : alignement (cherché là où vous vendez), rentabilité (marge et panier, des hypothèses par famille tant que vos coûts ne sont pas saisis) et faisabilité (approvisionnement et règles : contrefaçon, cosmétique, alimentaire, jouet, émail).
- Les saisons (Ramadan, Aïd, fête des mères, rentrée…) donnent une date limite de commande. Avec vos coûts d'achat, `radar commande` propose les prix et répartit le budget. Avec vos ventes importées, `radar ventes` dit quoi réassortir, revoir ou sortir.
- Les professionnels de Fès (cliniques, traiteurs, écoles, riads…) sont proposés trois secteurs par semaine, avec un coffret ; vos appels se notent avec `radar pros`.
- Votre assortiment, vos coûts, vos ventes, vos appels et vos idées restent dans votre espace de travail, jamais dans le dépôt. Le dépôt ne contient qu'un assortiment d'exemple.

---

## 5. Sources de données V1 (0 €)

État au 4 décembre 2026. Le pilote de 14 jours sur votre serveur décidera du maintien de chaque source (section 13). `radar sources` donne le même état, avec la raison de chaque coupure.

| Source | Ce qu'elle mesure | Pays | Fréquence | État | Remarques |
|---|---|---|---|---|---|
| App Store : recherche par identifiant (`apple_lookup`) | Disponibilité d'une app par pays, date de première apparition | 28 vitrines : US, CA, GB, IE, AU, NZ, DE, ES, IT, PT, NL, FR, BE, CH, LU, JP, MX, PH, TH, AE, SA, EG, MA, DZ, TN, SN, CI, CN | Quotidienne, identifiants groupés | Active | Mesure principale. Une absence n'est confirmée qu'après deux relevés négatifs. La date de sortie n'est utilisée que si elle est postérieure à l'ouverture de la vitrine (avril 2020 au Maroc) |
| App Store : classements, flux RSS v2 (`apple_charts`) | Rang par pays | mêmes vitrines | Quotidienne | Active | Flux v2 instable : reprises bornées, second passage. Le flux historique et le classement des revenus sont interdits par le robots.txt d'Apple |
| Google Trends, tendances du jour (`gtrends_daily`) | Recherches qui montent | US, FR, MA, AE, SA | Toutes les 2 heures | Active | 10 éléments par flux, dominés par le sport et la politique : poids faible |
| Autocomplétion Google et YouTube (`autocomplete`) | Présence locale d'un terme (« prix maroc », nom d'enseigne), par graphie | US, AE, FR, MA (français, arabe, darija) | Quotidienne, historisée | Active | Seul capteur de présence fin au Maroc. Belgique, Québec, Sénégal et Côte d'Ivoire retirés (aucun lecteur). Amazon exclu : robots.txt |
| Autocomplétion ville par ville, produits, assortiment | « terme + ville », produits cherchés à l'achat, familles du magasin à Fès, Casablanca et au Maroc | Paris, Lyon, Casablanca, Rabat, Marrakech, Fès, Tanger ; Maroc et Émirats | Le lundi | Active | Environ 15 minutes en tout. La fiche d'un produit à la demande utilise le même point d'accès (5 requêtes au plus) |
| Veille des pages de verrous (`veille_verrous`) | Ouverture ou fermeture d'une porte | pays cibles | Le lundi, par empreinte de page | Construite, coupée par défaut | 7 pages officielles suivies. WhatsApp Business, TikTok Shop et le versement Paddle au Maroc restent à relire à la main (`radar verrous`) |
| Presse métier, flux RSS et Atom (`rss_medias`) | Première mention dans la presse | US (un flux aujourd'hui) | Toutes les 2 heures | Construite, coupée par défaut | Flux directs seulement, robots.txt vérifié. Au Maroc, Le360 et Hespress FR sont possibles ; Medias24 et L'Economiste refusent les robots (403) : « non mesurable ». Une mention n'est qu'une date au plus tard |
| Saisie manuelle (`radar saisie`, `radar idee`) | Tendances vues sur TikTok, Instagram ou en boutique | selon le repérage | Quand vous voulez | Active | TikTok et Instagram n'ont aucune source gratuite sans connexion : vos repérages sont la seule trace de ces formats |
| Wikimedia, jeu quotidien par pays (`wikimedia_country`) | Date d'arrivée d'un concept par pays | US, CA, GB, DE, FR, BE, CH… | — | Coupée | Ne remontait que du sport et des célébrités américaines ; le Maroc y est presque invisible (74 à 98 lignes par jour) |
| Google Play : classements (`google_play`) | — | — | — | Coupée | Le robots.txt de play.google.com interdit le point d'accès. Pas de signal Android gratuit, alors qu'Android domine au Maghreb |
| Google Play : fiches d'app | Disponibilité d'une app Android au Maroc | MA | — | Prévue, à essayer depuis le serveur | robots.txt permet les fiches ; reste à vérifier qu'une fiche distingue une app disponible d'une indisponible |
| Google Trends, comparaison | Courbes US, FR et MA sur une échelle commune | US, FR, MA | Hebdomadaire | Prévue, non construite | Refusée (429) dès la première requête depuis un conteneur. Essai gratuit depuis le serveur d'abord (environ 5 comparaisons par semaine, sans reprise) ; abandon sous 90 % de relevés sur 14 jours. Aucun adaptateur payant n'est écrit : DataForSEO ne vous sera soumis qu'ensuite, prix vérifié |
| Pinterest Trends | Mots-clés lifestyle montants | US, FR, Golfe | Hebdomadaire | Prévue, non construite | Le classement sans filtre ne sert à rien pour un commerce de maison, cadeaux et soin. D'abord un essai du filtre par centre d'intérêt (décoration, beauté). Pas de mesure Pinterest pour le Maroc seul |
| Jumia, catégories | Offre en ligne au Maroc | MA | — | Prévue, à essayer depuis le serveur | robots.txt permissif, mais 403 et page anti-robot depuis un conteneur : un seul essai, sans contournement |
| Hacker News | Tech, IA | global | — | Non construite | Un seul projet utile sur 17 en une semaine |
| Google News | Première mention dans la presse d'un pays | — | — | Interdite par robots.txt | Le robots.txt interdit /rss et /search à tout robot. Remplacée par les flux RSS directs des titres |
| Bluesky, Mastodon francophone | Signaux précoces | — | — | Retirée | Essai du 4 décembre : tendances sans lien avec un produit, la France ou le Maroc |
| Wikipedia, vues par article | Intérêt par langue | — | — | Retirée | Vues par langue, pas par pays : fr.wikipedia mélange la France, le Maroc et la Belgique |
| Product Hunt, recherche GitHub | Tech | — | — | Retirées | Product Hunt : usage commercial restreint, pas de votes dans le flux. GitHub : étoiles gonflées |

Angles morts reconnus : TikTok et Instagram (sauf vos repérages), les volumes de ventes (l'autocomplétion dit qu'on cherche, pas combien on achète), Avito et les groupes WhatsApp. Avito ne l'interdit pas dans son robots.txt, mais ses conditions d'utilisation sont à lire avant tout relevé, et seulement des agrégats (nombre d'annonces par catégorie et par ville).

**Exclues en V1** :
- Google News : son robots.txt l'interdit.
- Reddit : bloqué depuis un datacenter, et un usage commercial demande un contrat.
- TikTok et Instagram organiques : aucune source gratuite.
- X : payant.
- Métriques de l'API YouTube : sa politique interdit les métriques dérivées.
- GDELT : trop limité.
- Google Trends sur BigQuery : la présence de la France et du Maroc n'est pas testée.
- Sources mortes : pytrends, OSS Insight, GH Archive, Amazon PA-API.

**À brancher plus tard, sur votre accord** (aucun adaptateur n'est écrit ; une clé irait dans `/etc/radar-decalage.env` sur le serveur, jamais dans le dépôt) :
- DataForSEO Trends, si l'essai gratuit de Google Trends en comparaison échoue.
- X à l'usage, environ 11 $ par mois pour 6 pays.
- ScrapeCreators, EnsembleData ou Apify pour TikTok. Le pays reste une inférence : leur paramètre « région » ne fait que placer le serveur relais.
- Bibliothèques publicitaires TikTok et Meta : gratuites sur candidature, mais limitées à l'Europe.

---

## 6. Modèle d'analyse

### 6.1 Données

- **Entité** : un concept (identifiant Wikidata vérifié, pour éviter les faux rattachements comme Labubu relié à la page de son créateur), ses produits (identifiants d'apps) et ses mots-clés en anglais, français, arabe et darija (graphies arabe et latine).
- **Observation typée** : valeur, unité, type de métrique avec le libellé exact de la source, pays, période, source, niveau de preuve, date. Deux types différents ne sont jamais comparés ni additionnés ; les chiffres annoncés par les plateformes sont marqués « déclaratifs ».
- **Règles par pays** dans des fichiers datés et sourcés : paiement, change, fiscalité, plateformes, réglementation. Elles ne sont ni dans le code ni dans la mémoire du modèle. Elles sont relues sur les pages officielles par la veille des verrous (construite, à mettre en service) ou à la main (`radar rules`, `radar verrous`).
- **Sorties de Claude** (entités, mots-clés, niche, classe de friction et sa justification) enregistrées comme entrées de configuration versionnées, avec un statut « proposé » ou « validé ». Elles ne sont jamais recalculées sans trace. Les mots-clés en darija des candidats retenus sont validés par un humain. Un jeu de 50 cas étiquetés teste la résolution d'entités et le classement.

### 6.2 Une seule chaîne de calcul

La version 1 du plan juxtaposait trois systèmes de score qui se recouvraient, et le classement des initiatives ne dépendait pas des tendances détectées. La version 2 n'a qu'une chaîne :

```
Force du signal (A) ──► Statut et fenêtre par pays (B) ──► Portes (C) ──► Initiative = tendance × cellule × archétype (D)
```

**A. Force du signal, aux USA ou dans le pays d'origine.**

`F = 100 × [0,25 vitesse + 0,15 niveau + 0,15 persistance + 0,30 corroboration + 0,05 accélération + 0,10 rafale]`

- La corroboration (part des familles de sources en hausse) pèse le plus : un signal à source unique trompe, comme Google Flu Trends l'a montré.
- Pénalités : ×0,6 si une seule famille monte, plafond à 40 pour un pic d'un jour.
- Les termes sont notés sur des ancres absolues, pas sur des percentiles relatifs aux autres candidats de la semaine. Sinon, quelqu'un serait toujours en tête, même sans signal.
- Persistance : test de Mann-Kendall à partir de 8 points (6 au strict minimum), avec correction de Hamed et Rao en cas d'autocorrélation. Détection précoce par les rafales de Kleinberg calculées en ligne, au fil des relevés. Le CUSUM n'est pas utilisé au démarrage à froid : sur des articles nouveaux, il alerte après le pic.
- Le bruit est filtré : saisonnalité (Black Friday, Ramadan), apps à récompenses, services nationaux non distribués hors des USA.

**B. Statut et fenêtre par pays.**

- **Statuts** : absent, non mesurable, intérêt, disponible, adopté, bloqué, muté (équivalent local) ou en avance (flux inverse). « Absent » exige deux capteurs de présence négatifs ; sinon le statut est « non mesurable ».
- **Deux dates** : l'intérêt et la disponibilité. L'attention précède souvent l'offre : l'intérêt français pour Threads existait dès juillet 2023, cinq mois avant l'ouverture du service dans l'UE, à condition de regrouper l'article renommé sous ses deux titres.
- **Arrivée** : la règle est écrite d'avance par source, par exemple 3 jours sur 7 au-dessus du seuil Wikimedia, jamais un seul franchissement près du seuil, ou 50 % du pic propre pour Google Trends. Les séries Wikipedia sont agrégées par identifiant de page ou par QID, en suivant les renommages. L'intensité est rapportée à la consommation totale de Wikipedia du pays. Le décalage est affiché comme une fourchette, jamais comme un chiffre unique.
- **Délai attendu** : un mélange de trois cas par classe de friction et groupe de pays : « simultané », « avant les USA », et une loi log-normale calée sur P10 et P90, avec une part « jamais » pour les produits réglementés. Une loi log-normale seule ne sait représenter ni un délai nul ni une arrivée en Europe avant les USA.
- **Mise à jour par pays sentinelle** : le délai attendu est révisé quand un pays relais décolle. Les sentinelles sont choisies par niche : Royaume-Uni pour le commerce social, Allemagne pour la santé et le fitness, Espagne pour le sport et les services vers le Maroc, France pour le Maghreb. Pour les apps arabophones, le Golfe ne sert de sentinelle que par les stores : le jeu Wikimedia ne publie ni l'Arabie saoudite ni la Chine, et applique aux Émirats, à l'Égypte et à la Turquie un seuil de 1 000 vues.
- **Indice d'opportunité** : il est élevé quand l'attention locale est arrivée et que l'offre locale manque encore (apps, articles, vendeurs en langue locale). C'est la fenêtre d'arbitrage.

**C. Portes.** Paiement, plateforme et loi valent 0, 0,3, 0,6 ou 1, et multiplient le reste. Elles sont évaluées deux fois, côté acheteur et côté vendeur. Les portes sont appliquées une seule fois, ici. La transposabilité culturelle part de la langue et du pays relais, notée avec son niveau de preuve. Les scores Hofstede, qui exigent une licence commerciale, ne sont pas utilisés.

**D. Initiative = tendance × cellule × archétype.**

- **Portes dures d'abord** : heures de test et d'exploitation, capital, rail de paiement du profil, exclusions éthiques.
- **La tendance entre explicitement dans le calcul** par deux termes : le facteur de fenêtre, `f = min(1, fenêtre restante / temps de lancement)`, et une hypothèse de demande écrite (« les marchands marocains en paiement à la livraison paieraient 200 DH par mois pour réduire les refus »). Le test de demande servira à la vérifier.
- **Le rendement** combine les taux de base réels de l'archétype (grille de l'axe économie), la valeur par utilisateur du pays de l'acheteur et le coût horaire de votre profil.
- **Le classement** se fait sur le P10, donc de façon prudente.
- **Le score de cellule de l'axe taxonomie** ne sert qu'à ordonner la liste de surveillance. Il n'entre pas dans le calcul : changer une note a priori d'un cran déplace une cellule de 22 rangs au plus.
- **Le lifestyle**, en V1, est une cible que vous choisissez, pas un score : aucune source gratuite ne le mesure.

**Incertitude et abstention.** Chaque entrée porte une confiance tirée de son niveau de preuve. Un tirage Monte-Carlo produit P10, P50 et P90. L'outil répond « données insuffisantes » si la confiance moyenne est inférieure à 0,4 ou si un pays a moins de deux familles de sources. Le taux de couverture du Maroc est affiché chaque semaine.

---

## 7. Journal de prédictions et backtest

**En place au 4 décembre 2026.**
- **Journal alimenté par `radar detecter`.** Chaque lundi, le cron du serveur lance la détection : statut de chaque app forte à l'origine, en France et au Maroc. Une prévision est écrite pour chaque app absente qui franchit le seuil, retenue ou non (18 au premier essai sur les données réelles). Puis `radar ledger --anchor` note l'empreinte de tête, et la même empreinte part dans le plan envoyé sur Telegram : c'est la preuve de date hors du dépôt, en attendant OpenTimestamps. Une seule prévision ouverte par app, pays et événement, quelle que soit la version du modèle. Chaque prévision garde la règle de résolution écrite le jour où elle est faite : changer les réglages ne la change pas. Une app retirée de la vitrine puis revenue est un « retour », pas une arrivée.
- **Probabilités cachées.** Elles sont au journal, pour être notées, mais aucun affichage ne les montre tant que le journal n'a rien tranché. Le plan montre à la place un repère tiré des dates d'Apple : parmi les apps encore absentes 3 mois après leur sortie aux USA, au moins 6 sur 34 arrivent en France dans les 3 mois suivants.
- **Backtest pré-enregistré, sans réseau** (`radar backtest`, version gelée le 4 décembre) : 20 cas connus, dont 10 de test. Trois critères passent. Le quatrième, la couverture des intervalles à 80 %, n'est pas testable : 4 délais notés, il en faut 8. Le backtest n'est donc pas accepté, et le radar reste en mode « veille et statut », sans probabilités affichées. De plus, la table des délais a été calée sur une partie de ces cas : ce n'est pas une validation, et la sortie le dit.
- **La cohorte non choisie devient le journal.** La cohorte prévue (classements de Wikipedia) n'est pas construite, puisque la source Wikimedia est coupée. Le journal de `detecter` joue ce rôle : il note toutes les apps qui franchissent le seuil, donc il mesurera les faux positifs au fil des semaines.

**Journal.**
- **Ce qui est journalisé** : une prédiction pour toute entité qui franchit le seuil de détection, pas seulement pour celles qui sont retenues. Sinon, le journal ne mesurerait jamais les faux positifs.
- **Forme d'une prédiction** : un événement binaire proche (« l'app X est disponible dans la vitrine France avant le 30 juin 2027 », « au moins trois offres locales en français existent avant la date D »). Elle porte une probabilité, un horizon et une règle de résolution écrite d'avance, du type « N relevés sur 7 jours ». Le statut « annulée » s'applique quand les données manquent.
- **Prédictions marocaines** : limitées à ce qui se résout réellement, c'est-à-dire la disponibilité et le rang en store, et la première mention dans une liste de médias curée.
- **Forme du fichier** : ajout seul, un seul écrivain, lignes chaînées par empreinte SHA-256, et empreinte ancrée chaque semaine hors du dépôt (horodatage OpenTimestamps ou commit dans un dépôt public séparé). Une chaîne gardée dans un dépôt qu'on contrôle ne prouve aucune antériorité.
- **Scores** : Brier, Brier relatif au taux de base, score d'intervalle ou CRPS pour les délais (la couverture seule récompense les intervalles trop larges). Les avis de plusieurs agents Claude nourris des mêmes données ne sont jamais « extrémisés » : ils ne sont pas indépendants. Ils restent agrégés tant qu'une classe a moins de 50 prédictions résolues. Aucune crédibilité n'est annoncée à 6 ou 12 mois, sauf pour les classes A et B. Les classes D à F se résolvent en plusieurs années.

**Backtest, pré-enregistré avant de le lancer.**
1. **Définitions figées** : arrivée par source, paramètres et critères d'acceptation écrits et commités avant toute exécution.
2. **Deux jeux de cas** :
   - 20 cas connus (Pokémon Go, Squid Game, Threads, chocolat de Dubaï, Labubu, Apple Pay, TikTok Shop, hard seltzer, pickleball, Hyrox…), séparés en cas d'ajustement et cas de test. Le jeu compte six cas nés hors des USA et quatre échecs.
   - Une **cohorte non choisie**, pour mesurer les faux positifs : des entités tirées des classements quotidiens de en.wikipedia sur des semaines aléatoires de 2023 à 2025, suivies vers fr.wikipedia et vers le jeu par pays.
3. **Références naïves à battre** : taux de base, délai constant, table de classes sans sentinelle.
4. **Critères d'acceptation** : faire mieux que le taux de base à 90 et 365 jours en score de Brier, et faire mieux que la table de classes seule en score d'intervalle sur les délais. Si la mise à jour par sentinelle ne fait pas mieux que la table seule, elle est retirée.
5. **Couverture variable du jeu Wikimedia** : chaque cas est normalisé par la couverture du jour, car celle du Maroc a été divisée par 17 entre 2023 et 2026, et les données US de 2023 ont été republiées avec un autre algorithme. Une absence sous le seuil n'est jamais lue comme « absent ».
6. **En cas d'échec** : le radar est livré en mode « veille et statut », sans probabilités affichées, et le journal accumule des données pour un nouvel essai à 6 mois.

Limite connue : le backtest porte sur des cas connus et sur les dates de sortie d'Apple, alors que la production repose aussi sur l'autocomplétion, qui n'a pas d'historique. Ces capteurs seront validés par le journal, au fil de l'eau.

---

## 8. Architecture technique

### 8.1 Organisation

```
claudecode/
├── plugins/radar-decalage/        source unique, autonome et installable
│   ├── .claude-plugin/plugin.json
│   ├── skills/                    12 skills (section 9), minces : ils appellent le code
│   ├── agents/                    local-scout, initiative-strategist, skeptic-verifier
│   ├── scripts/radar.sh           lance le CLI depuis votre projet
│   ├── radar/                     paquet Python : collecteurs, détection, journal, backtest,
│   │                              magasin, plan de la semaine, initiatives, export, CLI
│   ├── config/                    valeurs par défaut : pays, sources, termes, archétypes,
│   │                              assortiment d'exemple, règles datées par pays
│   └── tests/                     hors ligne : aucun appel réseau en CI
├── .claude-plugin/marketplace.json
├── .claude/skills/radar/          skill de dépôt : renvoie aux skills du plugin (téléphone)
├── deploy/                        serveur (hostinger/), flux n8n (n8n/), agent Console (console/),
│                                  page du tableau de bord (tableau-de-bord/)
├── docs/                          ce plan et l'étude préalable
└── workspace/                     vos données et vos réglages, hors de git (voir le README du plugin) :
    ├── profile.toml               profil du fondateur
    ├── config/                    assortiment.toml, couts.toml, terms.toml… par-dessus ceux du plugin
    ├── data/                      JSONL compressé, partitionné par source et par jour
    ├── ledger/                    journal de prédictions chaîné
    ├── semaine/                   un plan par lundi
    ├── ventes/, reperages.json, idees.jsonl, pros.csv
    └── initiatives/               journal des initiatives, briefs, kits
```

Le nom `radar-decalage` remplace `trend-radar`, qui existe déjà ailleurs. Le code vit dans le plugin pour que celui-ci reste autonome, donc productisable. Le skill de dépôt ne recopie aucun skill : une session ouverte sur le dépôt depuis le téléphone ne charge pas les plugins, il lui indique quel skill du plugin lire. Les hooks et les runbooks prévus au départ ne sont pas écrits.

### 8.2 Données

- **Un seul écrivain par fichier**, données en texte, en ajout seul.
- **Pas de base de données** : le code relit les fichiers à chaque commande.
- **Les données restent sur votre serveur** (`/var/lib/radar-decalage`), écrites par le seul collecteur. Le dépôt, public ou privé, ne reçoit aucune donnée : rien n'est publié sur GitHub.
- **Les propositions de Claude** (termes à suivre, variantes en darija) ne sont interrogées qu'après votre accord : Claude les ajoute alors dans `workspace/config/terms.toml` avec le statut « validé ». Pas de demande de fusion : vos termes ne vont pas dans le dépôt.

### 8.3 Exécution

| Tâche | Exécuteur | Écrit dans |
|---|---|---|
| Collecte quotidienne, horaire et du lundi, rattrapage | cron sur votre serveur Hostinger (code seul, sans IA) | `/var/lib/radar-decalage` |
| Radar du lundi : détection, règles, plan de la semaine, empreinte du journal | même cron, code seul ; le plan part dans votre n8n (Telegram), et il est renvoyé toutes les 2 heures s'il n'est pas parti | serveur, journal, votre téléphone |
| Candidats du contenu réactif | même cron, puis votre n8n (Claude, Telegram, Blotato facultatif) | votre téléphone, vos comptes |
| Sans serveur : le radar du lundi | agent de la Claude Console, chaque lundi à 5 h 41 (heure du Maroc), 5 $ au plus | mémoire de l'agent, rapport à télécharger |
| Tableau de bord | `radar export`, puis Claude Code republie l'artifact Dashboard de claude.ai | votre artifact privé |
| Brief et kit | vous, en session | `workspace/initiatives/` |

Ce qui a été tranché :
- **Le tableau de bord** est un artifact Dashboard de claude.ai, privé. La page générique est `deploy/tableau-de-bord/index.html` : elle lit les jeux de `radar export` et ne se déploie pas seule sur Vercel. Mode d'emploi : `deploy/tableau-de-bord/README.md`. Son adresse ne va jamais dans le dépôt.
- **Le chargement du plugin** : les sessions cloud ne chargent ni les plugins installés côté utilisateur ni les marketplaces déclarées dans le dépôt. Deux parades : activer la marketplace sur votre compte claude.ai, ou le skill de dépôt `.claude/skills/radar`.
- **L'accès aux données** : elles restent sur votre serveur. Le plan calculé arrive sur Telegram ; une session sur le téléphone lit le plan qu'on lui donne (`plan-AAAA-MM-JJ.json` ; sur le serveur, `radar semaine --fichier` donne le chemin du dernier). L'agent Console fait sa propre collecte. Aucune donnée n'entre dans le dépôt.

Reste à éprouver : une tâche planifiée Claude Code qui proposerait des termes chaque semaine (coût en tokens, branche qu'elle peut écrire).

**Budget par exécution.** Les étapes déterministes passent d'abord et sont commitées ; les étapes de Claude sont reprenables. Hors session interactive, atteindre la limite d'usage fait échouer les agents au lieu de les mettre en pause. Le contre-vérificateur ne travaille que sur le brief retenu et lit des adresses connues plutôt que de lancer des recherches. Une requête triviale avec une trentaine de plugins synchronisés consomme déjà environ 53 000 tokens d'entrée : la tâche planifiée tourne avec le strict nécessaire.

### 8.4 Pièges Claude Code traités

- Pas de dossier `bin/` à la racine du plugin : claude.ai refuserait le plugin. Un test le vérifie (`tests/test_plugin_docs.py`), avec les commandes citées par les skills et le README.
- `claude plugin validate --strict` passe. La licence, exigée par l'annuaire public des plugins, reste à choisir par vous.
- Pas de hook pour l'instant. S'il en faut un : `PreToolUse` bloquant en cas d'échec, `Stop` avec compteur pour éviter une boucle.
- Aucune clé dans `userConfig`, qui n'est pas lu dans le cloud. Les clés futures passent par les secrets réseau de l'environnement.
- Sorties du CLI courtes : les sorties longues se filtrent (`radar incitations --pays MA --pour …`), et `--limit` vaut aussi en JSON pour `radar scores`.

---

## 9. Le plugin `radar-decalage`

| Commande | Rôle |
|---|---|
| `/radar-review` | Le plan de la semaine et le radar complet du lundi, puis une seule décision pour le digital |
| `/radar-magasin` | Le magasin famille par famille, la fiche d'un produit, la commande d'une saison, les ventes |
| `/radar-pros` | Les professionnels de Fès à appeler, le journal des appels |
| `/radar-digital` | Les initiatives digitales, les notes sur 100, les aides et freins |
| `/radar-detection` | Les apps absentes, les arrivées, le journal des prévisions, le backtest |
| `/radar-saisie` | Noter un repérage TikTok ou Instagram, une idée de produit |
| `/radar-sante` | La santé des relevés, le rattrapage, la liaison avec n8n |
| `/radar-scan` | Un relevé à la demande |
| `/radar-setup` | Vérifie l'environnement, crée le profil et l'assortiment, teste les sources |
| `/radar-brief <tendance> <pays>` | Brief stratégique, avec hypothèse de demande et seuil du test |
| `/radar-kit <initiative>` | Kit de lancement, canal d'abord |
| `/radar-log` | Note les heures, dépenses et résultats d'une initiative |

Les 31 commandes du CLI, rangées par usage avec un exemple chacune, sont dans le README du plugin.

| Agent | Rôle |
|---|---|
| `local-scout` | Vérifie la présence d'une tendance au Maroc ou en France : stores, autocomplétion, villes, presse autorisée par son robots.txt, équivalents locaux |
| `initiative-strategist` | Construit l'initiative sous les portes du profil |
| `skeptic-verifier` | Contre-vérifie chaque chiffre et chaque date du brief retenu |

Les commandes qui publient ou dépensent ne se déclenchent jamais seules.

---

## 10. Plugins et connecteurs à prévoir

| Rôle | Outil | État sur votre compte | Usage |
|---|---|---|---|
| Déployer les landing pages | Vercel | connecté | V1, kit de lancement. Le tableau de bord n'y va pas : c'est un artifact de claude.ai |
| Visuels | Canva | connecté | V1, kit de lancement |
| Posts multi-réseaux | Postiz | connecté | Brouillons seulement, jamais publiés sans vous. L'offre hébergée est payante : sans compte actif, le kit livre les posts en fichiers |
| Voix off français et darija | ElevenLabs | connecté | Optionnel, consomme des crédits |
| Boutique | Shopify | connecté | À la demande ; pas de Shopify Payments au Maroc (alternative : YouCan) |
| Liste d'attente des tests de demande | Supabase | connecté | V1 ; le projet gratuit se met en pause après 7 jours d'inactivité |
| Archivage des briefs | Google Drive | connecté | Optionnel |
| Modèles pour la darija | Hugging Face | connecté | V2 |
| Alerte hebdomadaire | Slack (connecté, non activé dans ce chat), Gmail (à reconnecter) | partiel | Optionnel |
| Publicités et audiences TikTok | TikTok for Business | connexion incomplète | V2, à finaliser |
| Skills déjà installés et réutilisés | frontend-design, anti-ai-writing, marketing:content-creation, small-business:social-content-engine, small-business:seo-ai-visibility, dataviz | disponibles | V1 |
| Données payantes | DataForSEO, Apify ou ScrapeCreators, X, Exa ou Firecrawl, Similarweb, Ahrefs | non branchés | Quand le budget s'ouvre |
| Publication et automatisation des réseaux, avec IA intégrée | Blotato (API et MCP inclus dans toutes les offres ; 29, 97 ou 197 $ par mois, sans offre gratuite, grille du 24/11/2026) | prévu dans le flux n8n, facultatif | Programme les textes validés. Sans abonnement, vous publiez vous-même ; Postiz, déjà connecté, reste une alternative |
| Automatisation de workflows | n8n (édition communautaire auto-hébergée gratuite ; licence d'usage interne, pas de revente comme service hébergé) ; connecteur n8n de l'annuaire Claude | déjà sur votre serveur Hostinger | Flux du contenu réactif (`deploy/n8n/`), puis les initiatives (automatisations de clients, modèles). La collecte reste en Python : elle n'a pas besoin de n8n |
| Modèles prêts à adapter | Bibliothèque gratuite de Sabrina Ramonov (plus de 1 000 modèles n8n et Make, reliés à Blotato) | gratuite | Points de départ pour les kits, à vérifier un par un : c'est aussi du marketing pour Blotato |

---

## 11. Garde-fous et licences

**Collecte**
- Pas de collecte derrière une connexion, respect des refus (403, robots.txt, captcha) sans contournement, quota par site, cache.
- Medias24 et L'Economiste refusent les robots (403) : ils restent « non mesurables ». Google News est interdit par son robots.txt : il n'est pas utilisé.

**Données personnelles**
- Seulement des agrégats : terme, compteur, date, pays. Aucun profil de personne.

**Exclusions par défaut des initiatives**
- Cibler des mineurs.
- Allégations de santé non étayées.
- Jeux d'argent et marchés de prédiction.
- Nicotine.
- Conseil financier sans cadre.
- Ultra fast-fashion.
- Dropshipping à petit panier depuis la Chine.

**Conformité dans chaque brief**
- Mention des contenus générés par IA (AI Act, article 50).
- Loi influenceurs en France : contrat écrit au-delà de 1 000 € HT.
- RGPD, et CNDP au Maroc.
- Règles WhatsApp Business : assistants IA généralistes interdits depuis le 15 janvier 2026 sauf dans l'UE et l'EEE, au Brésil et en Turquie, donc interdits en Suisse, au Québec, au Maroc et en Afrique. Les agents propres à une entreprise restent permis.

**Éligibilités relues sur les pages officielles, jamais codées en dur**
- Programme Partenaire YouTube : Maroc, Algérie, Tunisie et Sénégal éligibles ; Côte d'Ivoire, Cameroun et RDC non.
- TikTok Shop et publicités ChatGPT.
- Rails de paiement, pays par pays : Paddle exclut la RDC et le Mali ; Polar n'est pas disponible au Maroc ; le versement de Paddle vers une banque marocaine n'est pas vérifié.

**Change marocain**
- Cours du jour de Bank Al-Maghrib.
- Une pile d'outils avec Claude Pro tient dans la dotation de 20 000 DH par an.

**Licences**
- Usage interne en V1. Chaque source porte un champ « publiable » ; Product Hunt, Pinterest et les points d'accès Google ne le sont pas.
- Tout ce qui sera publié un jour, prédictions publiques comprises, ne repose que sur des sources publiables : Wikimedia, recherche App Store, pages officielles.
- **Le dépôt, public (votre décision) ou privé plus tard, ne reçoit aucune donnée brute.** La collecte et les données sont sur votre serveur ; GitHub ne fait que les tests.

**Budget**
- 0 € : aucun adaptateur payant n'est écrit. Chacun vous sera soumis avec son prix vérifié ; sa clé irait dans `/etc/radar-decalage.env` sur le serveur.

---

## 12. Pistes de départ

Ce sont des hypothèses issues de la recherche documentaire, à placer en liste de surveillance. Seul le radar, par la mesure, en fera des candidats à un test de demande.

| Piste | Pourquoi | Réserve |
|---|---|---|
| France : automatisation IA et visibilité dans les réponses des IA (GEO) pour TPE et indépendants | Archétypes adossés à un service, en tête de la grille en France | Version réduite seulement : l'agence complète demande environ 21 h par semaine |
| France : mise en relation pour la reprise de PME | Repreneurs 5 à 10 fois plus nombreux que les cédants sur le marché ouvert (CCI Paris IdF) : le goulot est l'appariement | À chiffrer en archétype |
| Maroc : outils pour marchands en paiement à la livraison (confirmation, risque de refus, créations en darija), en dirhams | 84 % des acheteurs en ligne paient à la livraison, avec 20 à 40 % de refus | Dépend de votre résidence et de votre darija |
| Maroc vers France : services vendus en euros depuis le Maroc | En tête de la grille au Maroc | Classement fragile : à 25 €/h, l'agence export recule au 4e rang ; à recalculer avec votre profil |
| Diaspora en France et en Belgique : services et commerce, y compris TikTok Shop | Seul accès à TikTok Shop pour ce public ; pouvoir d'achat européen | Cellule acheteur France, vendeur selon votre profil |
| Micro-dramas en français et en darija | Matures aux USA, DramaWave n°13 au Maroc | Pas d'archétype chiffré, et la « chaîne sans visage » est dernière de la grille : à chiffrer ou à retirer |
| Automatisation IA avec n8n, en français et en darija : modèles prêts à l'emploi, atelier pour TPE, service à prix fixe (une automatisation livrée, pas une agence) | Tendance US (bibliothèques de modèles, chaînes YouTube, agences d'automatisation) au stade de la découverte en France et au Maroc : l'autocomplétion du 28/11/2026 donne « n8n c'est quoi », « n8n academy », « automatisation ia formation », « pour pme », « freelance » | Le service à prix fixe est la version réduite de l'agence d'automatisation, écartée en entier par la limite de 25 h par mois ; paramètres à chiffrer |
| Affiliation, Amazon KDP, impression à la demande, places de marché de contenus numériques | Archétypes adaptés à un solo à temps partiel, où l'automatisation par Claude pèse lourd | Étude complémentaire en cours, avec contre-vérification ; chaque archétype entrera dans la grille avec ses rails de paiement par pays |

**Productisation, plus tard.** Si le journal de prédictions est crédible après 6 à 12 mois, pour les classes A et B : newsletter francophone gratuite, puis premium (9 à 12 € par mois), offre agence (149 à 399 € par mois), puis études pour les marques. Encaissement par une entité européenne ou Paddle, et en dirhams pour les clients marocains.

---

## 13. Étapes de livraison

La collecte passe en premier, parce qu'une arrivée non capturée ne se date plus. État au 4 décembre 2026 :

1. **Collecteur minimal** : fait. App Store sur 28 vitrines, autocomplétion historisée, tendances du jour, et le lundi les relevés ville par ville, produits et assortiment. Wikimedia par pays a été coupé.
2. **Pilote de 14 jours sur votre serveur** : à faire. Taux de succès par source et par jour, maintien d'une source si elle répond au moins 90 % des jours, quota par hôte. Le cron et le rattrapage sont prêts.
3. Schéma de données, profil, règles datées, statuts, portes, initiatives, journal : fait.
4. Backtest pré-enregistré : fait, sans réseau, sur les cas connus. Pas accepté : la couverture des intervalles n'est pas testable avec 4 délais notés ; la cohorte non choisie devient le journal (section 7).
5. Plugin : skills, agents, `claude plugin validate --strict` et tests de la documentation en CI : fait. Hooks et runbooks : pas faits.
6. Tableau de bord : fait, en artifact Dashboard de claude.ai, reconstruit par `radar export`.
7. Premier cycle réel : le plan de la semaine tourne sur les données réelles ; le premier brief et le premier kit restent à faire.
8. Revue de code indépendante et tests : faits par lots, 660 tests.
9. Planification : le cron du serveur, ou l'agent de la Claude Console chaque lundi. À lancer après votre accord.

---

## 14. Décisions

**Prises le 28 novembre 2026**
1. **Plan** : validé dans son principe.
2. **Profil** : résident en France et au Maroc, darija maîtrisée, aucun canal ni audience existants. Une société existante de l'utilisateur, sans lien avec le projet, n'entre pas dans le profil.
3. **Dépôt** : reste public. Conséquence : aucune donnée collectée n'y entre ; la collecte tourne sur votre serveur Hostinger. S'il passe en privé, la règle ne change pas ; le README à la racine dit quoi régler (serveur, agent Console, marketplace).
4. **Contenu réactif** : niveau A, brouillons validés par vous avant toute publication (section 3).
5. **Structure juridique** : à définir. À vérifier avec un expert-comptable avant le premier encaissement : micro-entreprise en France, auto-entrepreneur au Maroc, ou facturation par une société existante si son objet le permet. Les portes acheteur et vendeur du radar (module C) en dépendent.
6. **Identifiant envoyé aux sites** : générique. Wikimedia demande un moyen de joindre l'opérateur d'un robot ; un identifiant générique est accepté. Un contact peut être ajouté plus tard par le réglage `RADAR_CONTACT`, sur votre seul accord.

**Prise le 4 décembre 2026**
7. **Capital par initiative** : porté de 1 000 € à 1 200 € (votre décision). Il se règle dans votre profil privé (`max_capital_eur = 1200`), pas dans le dépôt. Conséquence : l'IA pour un métier précis (1 200 € de capital) passe la porte du capital. Elle reste écartée par les heures : 40 h d'exploitation par mois pour 25 h permises, et 450 h de construction.

**Orientation issue de vos questions (28 novembre, à confirmer par les premiers clients)**
- Seul, l'agence d'automatisation généraliste reste hors de portée, même si l'IA fait 60 % du travail (36 h de suivi par mois, au-delà de 25 h). Ce qui devient accessible avec l'IA : une offre unique pour un métier précis (chance de 1 sur 5, environ 3 000 € de marge par mois si ça marche).
- Chemin conseillé : automatisations à prix fixe pour trouver le métier qui achète (mois 1 et 2), offre spécialisée avec abonnement (mois 3 à 6, piste privilégiée : riads de Fès puis Marrakech et gîtes en France), puis visibilité dans les IA et publicités ChatGPT pour les mêmes clients.
- Apps mobiles (vidéo « 1,5M de téléchargements ») : écartées pour l'instant (environ 940 h sur 2 ans même avec plus de temps) ; le radar repère désormais les apps de petits éditeurs absentes en France et au Maroc.

**Centrage sur Fès (28 novembre, suite à vos questions)**
- L'entonnoir part des tendances étrangères (USA, Golfe, Chine), passe par ce que l'on cherche au Maroc et ce qui est installé à Casablanca, et aboutit à Fès : ce qui n'y est pas encore.
- Trois façons d'en vivre à Fès, testées en parallèle : vendre en ligne à Fès les produits déjà installés à Casablanca (paiement à la livraison, sourcing chez des grossistes de Casablanca), équiper les commerces de Fès avec l'IA (riads, salles de sport, écoles privées), et un compte « Fès » en darija comme vitrine.
- Le e-commerce et le dropshipping n'ont pas d'archétype calibré dans le modèle : le test de 4 semaines donnera les vrais chiffres (marge après refus de colis). Le dropshipping vers la France est écarté (saturé, dépendant de la publicité).
- Nouveaux outils : radar produits (`radar produits --fes`), aides et freins datés et sourcés (`radar incitations`), origines Golfe et Chine.
- Biais et angles morts reconnus : orientation numérique de l'outil, cadrage américain, calibration hors Maroc, biais du français à Fès, pas de volumes, pas de TikTok ni d'Instagram, pas d'Avito ni de groupes WhatsApp, concurrence locale invisible.

**Restent ouvertes**
1. **Comptes de publication** : lesquels créer en premier (un ou deux au plus, par exemple LinkedIn en français et Threads ou Instagram en darija).
2. **Écriture de la darija** par défaut : latine, arabe, ou les deux.
3. **Abonnement Blotato** (29 $ par mois) : maintenant, ou après les premiers contenus validés à la main.
4. **Synthèse hebdomadaire publiée par vous** à partir de la semaine 4 : oui ou non.
5. **Historique git** : le nom d'une de vos sociétés y figure encore (anciennes versions de ce plan). Le réécrire, ou rendre le dépôt privé ?
6. **Fusion de la branche de travail dans `main`** : elle rend la marketplace installable et simplifie l'installation sur le serveur.
7. **Licence du plugin** : seulement s'il doit entrer dans l'annuaire public des plugins.

---

## Annexe A. Corrections apportées par les contre-vérifications et la critique

**Faits corrigés**
- L'interdiction des réseaux sociaux aux moins de 15 ans en France a été censurée par le Conseil constitutionnel le 14 août 2026 (décision 2026-911 DC).
- L'API YouTube interdit les métriques dérivées : elle ne sert pas au calcul des scores.
- Les scrapers TikTok payants ne filtrent pas par pays : le pays d'un signal TikTok est toujours une inférence.
- La date de sortie App Store est tronquée au Maroc et en Côte d'Ivoire ; la disponibilité par vitrine est la vraie mesure (14 des 18 apps US « absentes » en France y sont indisponibles).
- Wikipedia exige de regrouper les renommages : sans cela, le décalage de Threads passe à tort de 0 à 5 mois.
- Les variations d'« identités sociales » de DataReportal ne sont pas des croissances d'audience : la plateforme de référence change selon le pays et l'année.
- Stripe indique le pays du vendeur, pas celui de l'acheteur.
- Les « soumissions » App Store à +84 % sont un titre de presse ; les chiffres retenus sont ceux de Sensor Tower (nouvelles apps doublées au premier semestre 2026, téléchargements +2 %).
- La TikTok Commercial Content API couvre 32 pays européens, aucun hors d'Europe.
- La date de parution de Pinterest Predicts 2027 n'est pas confirmée ; seul un webinaire le 10 décembre l'est.
- Whee n'est pas un flux inverse marocain : c'est une vague mondiale où les USA sont arrivés en dernier.
- L'exemple Pokémon Go (« intérêt en français 7 jours avant le lancement en France ») ne prouve rien : l'édition française de Wikipedia est partagée avec la Belgique, la Suisse et le Québec, qui avaient lancé le jeu le même jour. Threads le remplace.
- La couverture du Maroc dans le jeu Wikimedia par pays n'est pas stable : 1 300 lignes par jour en 2023, 74 en 2026.
- Les délais ne suivent pas une loi log-normale simple : il faut un mélange qui admet les délais nuls et négatifs.
- Mann-Kendall exige au moins 6 points (8 recommandés), et le CUSUM ne détecte pas à froid.
- Reprise de PME en France : pas de déficit de repreneurs ; le goulot est l'appariement.
- Le classement « export depuis le Maroc en tête » ne résiste pas à une variation du coût horaire.
- Les chiffres annoncés par les plateformes (vendeurs TikTok Shop France, croissance de Whatnot France) sont déclaratifs.
- Le MRR affiché sur TrustMRR n'est pas un encaissement, et la base appartient à un fondateur qu'elle met en avant : elle n'entre pas dans les classements.

**Changements de conception issus de la critique**
- Modèle d'exploitation recalé sur 10 h par semaine.
- Une seule chaîne de score.
- Collecte d'abord, avec un pilote de 14 jours.
- Données en texte avec un seul écrivain et un ancrage externe.
- Statut « non mesurable ».
- Environ 25 vitrines.
- Backtest pré-enregistré avec une cohorte non choisie.
- Journal de toutes les entités détectées.
- Plugin autonome et renommé.
- Budget par exécution.
- Profil du fondateur, avec une dimension acheteur et vendeur.

Les dossiers complets (environ 900 000 caractères) sont conservés pour la phase de code.
