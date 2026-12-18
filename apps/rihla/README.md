# Rihla

Application mobile (une page HTML publiée comme artefact sur claude.ai) qui met en relation :
- des personnes qui ont besoin d’un objet neuf acheté de l’autre côté ;
- des voyageurs qui font le trajet et le rapportent, déclaré à la douane, contre une récompense.

**Le cœur, c’est France ↔ Maroc, de ville à ville.** Les autres pays d’Europe et les États-Unis restent dans l’application, marqués « bêta » (badge et avertissement).

## Ce que fait l’application

- **Demandes et voyages.** Le demandeur publie un objet, sa ville et une récompense. Le total (objet, récompense, frais, taxes) s’affiche avant de publier. Le voyageur annonce son trajet et ses kilos libres, Rihla lui propose les demandes qui rapportent le plus pour cette place. Le demandeur choisit parmi les propositions.
- **Douane et TVA calculées avant de publier.**
  - Maroc : franchise, droit d’importation par position tarifaire, taxe parafiscale, TVA.
  - Union européenne : franchise de 430 €, forfait, TVA par pays.
  - États-Unis : en bêta.
  - Chaque taux cite sa source. Les montants sont des estimations : seule la douane fixe le montant dû.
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
```

`rep.py` fait des remplacements exacts dans les morceaux. `a2m_*.py` relèvent les droits de douane publics sur Access2Markets (Commission européenne).

## Publier

Déclarer les capacités suivantes :
- `user` avec `scopes: ["profile"]` ;
- `ui` avec `claims: "all"` ;
- `db` avec ces règles :

| Chemins | Lecture | Écriture |
|---|---|---|
| `demandes`, `voyages`, `offres`, `avis` | tous | administration, et chacun dans son document (`{self}`) |
| `cles`, `live`, `msg` | tous (contenu chiffré) | chacun dans son document seulement, administration comprise |
| `contacts` | administration, et chacun le sien | chacun dans son document seulement |
| `config`, `suivi`, `idees` | tous | administration |

Ne jamais remplir la base avec des données inventées. Les idées de Rihla (écarts de prix) s’ajoutent depuis l’application, avec leurs sources.
