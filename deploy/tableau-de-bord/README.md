# Tableau de bord « Radar Décalage »

Le tableau de bord se reconstruit depuis le dépôt, en deux temps :

1. `radar export` calcule les jeux de données à partir de l'espace de travail ;
2. Claude republie ces jeux et la page dans l'artifact du tableau de bord, sur claude.ai.

La page ne recalcule rien. Elle lit les jeux et les affiche.

## Ce que contient ce dossier

| Fichier | Rôle |
|---|---|
| `index.html` | La page, version générique : aucune donnée, aucun nom, aucune adresse. |
| `banc.js` | Banc d'essai local, facultatif (Playwright). Il ouvre la page hors ligne avec un export. |
| `README.md` | Ce mode d'emploi. |

`index.html` n'est pas un site autonome. C'est une page du type **Dashboard** de claude.ai :
elle appelle `dash.data`, `dash.calc` et `dash.draw`, que claude.ai fournit. Elle ne se
déploie donc pas telle quelle sur Vercel ou sur un autre hébergeur.

## 1. Exporter les jeux

Sur la machine qui a les données (le serveur, ou une session avec un espace de travail) :

```bash
cd plugins/radar-decalage
RADAR_WORKSPACE=/chemin/espace python3 -m radar export /chemin/export
```

Options :

- `--jour AAAA-MM-JJ` : exporte le relevé tel qu'il était ce jour-là. Par défaut, aujourd'hui.
- `--prive DOSSIER` : recopie tels quels les jeux privés de ce dossier (voir plus bas).
- `--precedent FICHIER` : instantané à comparer, à la place du dernier de `<espace>/instantanes`.

L'export écrit un fichier `{rows, meta}` par jeu, `instantane.json` et `manifest.json`.
Le manifest donne, pour chaque jeu, son titre, sa description, la date du relevé et le
nombre de lignes, plus les messages à lire (source sans relevé, jeu privé ignoré…).

Garanties :

- tout est calculé avant la première écriture : une erreur n'écrit rien ;
- chaque fichier est écrit de façon atomique ;
- un jeu du manifest précédent qui n'est plus produit est retiré, et seulement lui ;
- un espace vide donne des jeux vides et un message, jamais une erreur ;
- aucune date n'est écrite à la main : elles viennent des données ou de `--jour`.

## 2. Publier

Demandez à Claude Code de republier l'artifact du tableau de bord :

- chaque `<jeu>.json` du dossier d'export va dans la collection « datasets » de l'artifact,
  avec le titre et la description du manifest ;
- `index.html` remplace la page de l'artifact ;
- les jeux privés déjà publiés restent en place.

L'adresse de l'artifact se note dans votre mémoire privée (la mémoire de l'agent de la
Console, ou vos notes). **Elle ne va jamais dans le dépôt**, qu'il soit public ou privé. Il en va de même
pour les adresses des autres documents privés.

## 3. Les jeux privés

Certains jeux sont propres à votre commerce : marques à contacter, idées rédigées, liens vers
vos documents. Ils ne sont jamais dans le dépôt. Ils vivent dans l'artifact publié.

Avant un export avec `--prive`, relisez-les depuis l'artifact vers un dossier privé, hors du
dépôt (par exemple `<espace>/prive/`), puis :

```bash
python3 -m radar export /chemin/export --prive /chemin/espace/prive
```

Le code ne connaît pas leur contenu : tout fichier `*.json` qui contient `rows` est recopié
octet pour octet. Un fichier qui porte le nom d'un jeu public est ignoré, avec un message.

La page sait afficher trois jeux privés, s'ils existent. Sinon, leur bloc reste caché.

| Jeu privé | Colonnes lues par la page |
|---|---|
| `marques` | `priorite`, `marque`, `ville`, `categorie`, `format`, `preuve`, `site`, `instagram`, `telephone` |
| `idees` | `id`, `ordre`, `phase`, `statut`, `titre`, `accroche`, `pour_qui`, `offre`, `premier_test`, `feu_vert`, `signaux`, `archetype`, `cellule`, `scenario`, `attention`, `sans_modele` (facultatif) |
| `liens` | `titre`, `url` (https seulement), `note` |

## 4. L'historique d'une semaine à l'autre

Le plan du lundi (`radar semaine`) et chaque export gardent un instantané de la semaine dans
`<espace>/instantanes/instantane-AAAA-MM-JJ.json` (le lundi de la semaine). Il en reste 26.
Un export d'un jour passé (`--jour`) ne remplace pas un instantané pris un jour plus récent.
Le jeu `changements` compare avec l'instantané d'une semaine précédente : produit qui arrive
à Fès, app qui apparaît, tendance qui s'installe dans une ville, recherche nouvelle au Maroc.

- **Sur le serveur**, le cron lance `radar-run semaine` chaque lundi : il écrit l'instantané de
  la semaine, sans attendre un export. Les instantanés s'accumulent ainsi d'un lundi à l'autre.
- **Avec l'agent de la Console**, l'espace repart de zéro. L'agent remet l'instantané de sa
  mémoire dans `<espace>/instantanes` avant le plan, puis garde le nouveau, jamais vide ni moins
  complet (`deploy/console/historique.py`).
- **Dans une autre session éphémère**, `instantane.json` est un jeu comme les autres : publiez-le
  avec eux, puis relisez-le avant l'export suivant et passez-le avec `--precedent`.

## 5. Les jeux publics

| Jeu | Contenu | Calculé par |
|---|---|---|
| `semaine` | Ce qu'il faut faire cette semaine : commander, rayon, en ligne, professionnels, initiatives | `export.semaine` |
| `changements` | Ce qui a bougé depuis la semaine précédente | `instantane.comparer` |
| `a_saisir` | Tendances et produits installés à Casablanca, pas encore à Fès | `villes.lags`, `produits.table` |
| `saisons`, `pousser`, `familles`, `concepts`, `pros` | Le magasin : dates de commande, produits à pousser, familles, produits notés, professionnels | `assortiment` |
| `produits` | Radar produits, avec « à saisir » et « nouveau » (à valider) | `produits.table` |
| `villes`, `decalages` | Statut ville par ville, et décalages pour chaque paire de villes | `villes.table`, `villes.lags` |
| `classement`, `libelles` | Modèles d'activité par scénario et façon de vendre ; noms lisibles | `initiatives`, `scores`, `config/archetypes.toml` |
| `incitations` | Aides et freins datés et sourcés | `config/rules/incitations.toml` |
| `demande` | Ce que les gens cherchent au Maroc | `radar demande` (`config/demande.toml`) |
| `apps`, `candidats` | Apps absentes en France ou au Maroc ; sujets de posts du jour | `analysis.gaps`, `reactive.build` |
| `sante` | État des sources sur 14 jours, avec le verdict du pilote | `health.report` |
| `etat` | Date du relevé, jours relevés et lignes de chaque jeu | `radar export` |

## 6. Vérifier

- Contrat entre l'export et la page (lancé par la CI) :
  `cd plugins/radar-decalage && python3 -m pytest -q tests/test_export.py`.
  Il vérifie les colonnes lues par la page, l'espace vide, l'absence de champ de contact dans
  un jeu public, et que la page ne contient ni adresse d'artifact, ni téléphone, ni date figée.
- Banc local, facultatif : `node deploy/tableau-de-bord/banc.js /chemin/export`.
  Il échoue si la page a une erreur, si un tableau déborde à 400 px de large, ou si le bloc
  « Cette semaine » dépasse un écran et demi. Il demande Playwright, que la CI n'installe pas.

## Lecture sur téléphone

Sous 520 px de large, les sections après « Cette semaine » et « Depuis la semaine dernière »
sont fermées : on les ouvre d'un toucher. Chaque ligne de tableau devient une fiche de deux
ou trois champs ; le reste s'ouvre en touchant la fiche.
