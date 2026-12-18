# Rihla

Application mobile (une page HTML publiée comme artefact sur claude.ai) qui met en relation :
- des personnes qui ont besoin d’un objet neuf acheté de l’autre côté ;
- des voyageurs qui font le trajet et le rapportent, déclaré à la douane, contre une récompense.

**Le cœur, c’est France ↔ Maroc, de ville à ville.** Les autres pays d’Europe, les États-Unis, huit pays d’Afrique et les trajets à l’intérieur du Maroc (d’une ville à une autre, sans douane) restent dans l’application, marqués « bêta » (badge et avertissement). Chaque trajet part du Maroc ou y arrive.

## Ce que fait l’application

- **Demandes et voyages.** Le demandeur publie un objet, sa ville et une récompense. Le total (objet, récompense, frais, taxes) s’affiche avant de publier. Le voyageur annonce son trajet et ses kilos libres, Rihla lui propose les demandes qui rapportent le plus pour cette place. Le demandeur choisit parmi les propositions.
- **Douane et TVA calculées avant de publier.**
  - Maroc : franchise, droit d’importation par position tarifaire, taxe parafiscale, TVA.
  - Union européenne : franchise de 430 €, forfait, TVA par pays.
  - États-Unis : en bêta.
  - Afrique, en bêta : Algérie, Tunisie, Mauritanie, Sénégal, Côte d’Ivoire, Mali, Guinée, Cameroun.
    - Droit de douane, prélèvements et TVA du pays d’arrivée, tels que relevés sur Access2Markets le 17/12/2026. Un prélèvement dont l’application est incertaine ne compte que dans le haut de la fourchette. Les frais fixes sont cités, pas calculés.
    - Aucune préférence d’origine n’est appliquée entre le Maroc et ces pays.
    - Franchise appliquée seulement quand elle est confirmée par la douane du pays (Algérie, 150 000 DA). Ailleurs, elle est citée « à vérifier », sans effet sur le calcul.
    - Monnaies : parité fixe pour le franc CFA ; cours croisés de Bank Al-Maghrib pour le dinar algérien et l’ouguiya ; cours relevés dans la presse ou sur le marché pour le dinar tunisien et le franc guinéen, marqués « cours approché ».
    - Villes de chaque pays et leurs autres noms courants (Babi pour Abidjan, par exemple).
  - Chaque taux cite sa source. Les montants sont des estimations : seule la douane fixe le montant dû.
- **Questions avant le choix.** Chaque voyageur qui a proposé peut écrire à la personne qui demande, et inversement, dans un fil chiffré. Les autres voyageurs ne lisent pas ce fil. Avant le choix, les numéros et contacts sont refusés. Après le choix, seul le fil du voyageur choisi continue.
- **Alertes par ville.** Chacun suit jusqu’à dix villes. Les nouvelles demandes et les nouveaux voyages qui y passent s’affichent en haut de « Moi », avec une pastille. La liste est privée (`data/users/<id>/abos`) : ni les membres ni l’administration ne la lisent. Une page claude.ai ne peut pas envoyer de notification sur le téléphone : l’alerte se voit à l’ouverture de Rihla.
- **Forum.** Un onglet « Forum » réunit dans un seul fil toutes les demandes ouvertes et tous les voyages à venir, les plus récents en premier. Chaque annonce y paraît dès sa publication. Filtres par type, sens du trajet et ville ; « Suivre » une ville depuis le forum (la nouveauté s’affiche alors en haut de « Moi », marquée « Nouveau ») ; 30 annonces à la fois.
- **Partage.** « Partager le forum », « Partager cette demande » et « Partager » sur un voyage préparent un message et un lien direct : `#demande-<identifiant>` ouvre la demande, `#voyage-<identifiant>` ouvre le forum sur ce voyage. Envoi par WhatsApp, Facebook, X ou Telegram, ou copie pour Instagram et TikTok. Le lien vient du réglage « lien de partage » de l’administration, jamais du code. Seules les personnes qui ont accès à l’artefact sur claude.ai peuvent l’ouvrir.
- **Dossier de l’échange, étape par étape.** L’application demande et date chaque précaution :
  1. appel vidéo depuis le magasin, avant de payer ;
  2. ouverture de l’emballage devant le vendeur (un produit scellé se vérifie sans l’ouvrir) ;
  3. validation de l’objet par la personne qui demande, pendant l’appel ; l’achat reste bloqué avant ;
  4. facture : magasin, numéro, montant, garantie, numéro de série. Elle part chiffrée à la personne qui demande, avec une copie lisible seulement par l’administration (`preuves`) ;
  5. précautions de valise : en cabine, emballage d’origine, ticket sur le dessus ;
  6. assurance pour un objet de plus de 500 € ;
  7. déclaration à l’arrivée (sauf trajet intérieur), puis remise. Le bouton de remise reste bloqué tant que la valise, et l’assurance s’il le faut, ne sont pas notées.
- **Pas de refus sans faute du voyageur.** Un objet validé en magasin ne se refuse à la remise que pour quatre motifs : abîmé pendant le transport, différent de l’objet validé, incomplet, remis en retard sans accord. La personne qui demande décrit le défaut ; le voyageur donne sa version ; l’administration voit tout le dossier et tranche : raison au voyageur, remboursement partiel, ou objet rendu et remboursement. En mode « Rihla encaisse tout », le paiement reste bloqué jusqu’à la confirmation de réception, et l’administration peut le débloquer 72 h après une remise restée sans réponse.
- **Modération.** Chaque personne ne compte que pour ses 60 dernières annonces. Une annonce copiée sous le même identifiant par un autre compte est masquée et signalée à l’administration. L’administration peut bloquer une personne et suspendre les nouvelles annonces.
- **Suivi de l’échange en six étapes.**
  - Messages et suivi en direct entre les deux parties : position partagée sur demande, limitée à 8 h, et étapes du voyage.
  - Messages et suivi sont chiffrés de bout en bout (ECDH P-256 et AES-GCM). La base ne contient que du chiffré.
- **Notes.** Chacun note l’autre après un échange confirmé par l’équipe de Rihla. Un avis sans échange payé est ignoré.
- **Signaler un problème**, page « Vos données » (loi 09-08, RGPD), effacement de ses données.

## Deux modes de paiement (réglage de l’administration)

| Mode | Rihla encaisse | Remarque |
|---|---|---|
| **Frais seuls** (par défaut) | ses frais de service | Le demandeur paie au voyageur, à la remise, l’objet, la récompense et les taxes de la quittance. Ni commission sur la récompense, ni marge de change. |
| **Rihla encaisse tout** | tout, puis reverse au voyageur | Encaisser pour le compte d’un tiers est un service de paiement réglementé (ACPR en France, Bank Al-Maghrib au Maroc). À n’utiliser qu’avec un prestataire de paiement agréé. |

Le mode est figé pour chaque transaction le jour où l’équipe confirme le paiement.

## Construire et tester

La page est découpée en morceaux dans `src/`, assemblés dans l’ordre des noms :

```sh
cat src/*.txt > index.html
```

Les tests utilisent Playwright et Chromium. Ils simulent la base de claude.ai, avec les mêmes règles d’accès, et plusieurs personnes : une demandeuse, un voyageur, l’administratrice, une lectrice.

```sh
cd tools
node scenario.js   # parcours complet où Rihla encaisse tout, avec notes, calculateur et règles
node modes.js      # mode « frais seuls », signalement d’un problème, effacement des données
node direct.js     # clés, étapes, messages chiffrés, position, ce que voit un tiers
node securite.js   # données piégées : identifiants réservés, pays inconnus, HTML, liens javascript:
node afrique.js    # trajets Maroc ↔ Afrique : droits, prélèvements, monnaies, franchise, villes, demande
node interieur.js  # trajets à l’intérieur du Maroc : villes différentes, ni douane ni TVA, filtres
node moderation.js # annonce copiée, liste démesurée, blocage, pause des nouvelles annonces
node dossier.js    # dossier d’achat étape par étape, facture, valise, assurance, défaut signalé, décision, délai de 72 h
node messages.js   # questions avant le choix : fil chiffré par voyageur, numéros refusés, fil fermé aux autres
node alertes.js    # villes suivies : liste privée, nouveautés, « vu », effacement
node partage.js    # lien direct vers une demande, annonce disparue, message et liens WhatsApp, Facebook, X, Telegram
node forum.js      # fil unique, ordre, filtres, suivre une ville, nouveauté en tête, lien vers un voyage, pagination, onglets à 360 px
```

`rep.py` fait des remplacements exacts dans les morceaux. `a2m_*.py` relèvent les droits de douane publics sur Access2Markets (Commission européenne).

`src/02c-afrique-donnees.txt` est généré, ne pas le modifier à la main :

```sh
python3 -I tools/a2m_afr.py <dossier>          # relevé Access2Markets, écrit <dossier>/afr.json
python3 -I tools/afr_gen.py <dossier>/afr.json <recherche.json> src/02c-afrique-donnees.txt
```

`recherche.json` contient, par pays, les villes et leurs autres noms. Les règles des pays (vols, espèces, franchises) et leurs sources sont écrites à la main dans `src/02d-afrique.txt`.

## Publier

Déclarer les capacités suivantes :
- `user` avec `scopes: ["profile"]` ;
- `ui` avec `claims: "all"` ;
- `db` avec ces règles :

| Chemins | Lecture | Écriture |
|---|---|---|
| `demandes`, `voyages`, `offres`, `avis` | tous | administration, et chacun dans son document (`{self}`) |
| `cles`, `live`, `msg` | tous (contenu chiffré) | chacun dans son document seulement, administration comprise |
| `contacts`, `preuves` | administration, et chacun le sien | chacun dans son document seulement |
| `config`, `suivi`, `idees` | tous | administration |

Ne jamais remplir la base avec des données inventées. Les idées de Rihla (écarts de prix) s’ajoutent depuis l’application, avec leurs sources.
