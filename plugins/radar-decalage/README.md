# radar-decalage

Le radar repère ce qui monte aux USA, dans le Golfe et en Chine. Il mesure si cela arrive en France, au Maroc et à Fès. Chaque lundi, il en tire le plan de la semaine d'un commerce de Fès, et des initiatives digitales réalisables avec Claude Code. Le plan complet du projet est dans [docs/PLAN.md](../../docs/PLAN.md).

Le paquet Python `radar` vit dans ce plugin. Il n'utilise que la bibliothèque standard (Python 3.11 ou plus) et compte 31 commandes.

## Installer

- **Depuis la marketplace du dépôt** (Claude Code 2.1.275 ou plus) : `/plugin install radar-decalage --marketplace abdelhfid-tech/claudecode`. La marketplace n'est sur `main` qu'après la fusion de la branche de travail.
- **Pour un essai local**, depuis la racine du dépôt : `claude --plugin-dir plugins/radar-decalage`.
- **Sans Claude Code** : `cd plugins/radar-decalage && python3 -m radar --help`.

### Depuis le téléphone

Une session ouverte sur le dépôt depuis le téléphone ou claude.ai ne charge pas les plugins installés sur votre ordinateur. Deux voies :

1. Ajouter la marketplace `abdelhfid-tech/claudecode` à votre compte claude.ai et y activer `radar-decalage` (après la fusion dans `main`). Contrôle : dans une nouvelle session, la liste des skills montre `radar-decalage:radar-review`.
2. Sans rien installer : le dépôt contient le skill [`.claude/skills/radar`](../../.claude/skills/radar/SKILL.md). Il renvoie aux skills du plugin et lance les commandes depuis la racine (`sh plugins/radar-decalage/scripts/radar.sh semaine --dry-run`).

Dans une session cloud, l'espace de travail part vide. Les vrais relevés sont sur votre serveur ou dans la mémoire de l'agent Console : donnez à Claude le plan déjà calculé, ou demandez-lui un relevé.

## Le lundi : le radar complet

Sur votre serveur, le cron fait tout, à l'heure du serveur ([deploy/README.md](../../deploy/README.md)) :

| Heure | Commande | Ce qu'elle fait |
|---|---|---|
| 04:23 | `radar-run collect --cadence weekly` | relevés de la semaine : villes, produits, assortiment du magasin (environ 13 minutes) |
| 05:17 | `radar-run collect --cadence daily` | relevé du jour : App Store, recherches par pays (environ 20 minutes, 23 le lundi) |
| 05:57 | `radar-run detecter` | statuts des apps par pays, arrivées, prévisions écrites au journal |
| 05:59 | `radar-run rules` | règles par pays à relire, échéances |
| 06:03 | `radar-run rattrapage` | chaque jour : reprend un relevé de la semaine raté |
| 06:07 | `radar-run semaine --post-if-set` | plan de la semaine, envoyé au flux n8n puis sur Telegram |
| 06:13 | `radar-run ledger --anchor` | empreinte du journal des prévisions, la même que dans le plan envoyé |

Sans serveur, l'agent de la Claude Console fait le même travail chaque lundi : [deploy/console/README.md](../../deploy/console/README.md). Le tableau de bord se republie à part : [deploy/tableau-de-bord/README.md](../../deploy/tableau-de-bord/README.md).

Le plan contient : 3 à 5 actions datées, les dates de commande des saisons, le magasin (à mettre en rayon, à tester, à annoncer en ligne, ventes), les professionnels à appeler, la vue d'ensemble du digital (tendances, apps absentes, termes, prédictions, initiatives) et l'état du relevé.

## Les skills

| Skill | Pour |
|---|---|
| `radar-review` | le plan de la semaine et le radar complet du lundi, puis une seule décision pour le digital |
| `radar-magasin` | le magasin famille par famille, la fiche d'un produit, la commande d'une saison, les ventes |
| `radar-pros` | les professionnels de Fès à appeler, le journal des appels |
| `radar-digital` | les initiatives digitales, les notes sur 100, les aides et freins |
| `radar-detection` | les apps absentes, les arrivées, le journal des prévisions, le backtest |
| `radar-saisie` | noter un repérage TikTok ou Instagram, une idée de produit |
| `radar-sante` | la santé des relevés, le rattrapage, la liaison avec n8n |
| `radar-scan` | un relevé à la demande |
| `radar-brief`, `radar-kit`, `radar-log` | instruire une piste, préparer son test, noter ses heures et ses euros |
| `radar-setup` | la mise en place (lancée seulement à la main) |

Agents : `local-scout` (statut d'une tendance dans un pays), `initiative-strategist` (trois initiatives au plus), `skeptic-verifier` (contre-vérification d'un brief).

## Les commandes, par usage

Depuis `plugins/radar-decalage/` (ou `sh scripts/radar.sh <commande>` depuis votre projet, ou `sudo radar-run <commande>` sur le serveur). Aide d'une commande : `python3 -m radar <commande> -h`.

**Relevés et santé**

```
python3 -m radar collect                          sans option : la collecte quotidienne (--cadence hourly ou weekly, --only, --zones, --dry-run)
python3 -m radar rattrapage --dry-run             relevés de la semaine en retard, à reprendre
python3 -m radar health --days 14                 dernier relevé complet par source, retards, alertes
python3 -m radar sources                          sources actives et coupées, sources prévues, angles morts
python3 -m radar watchlist                        apps et termes interrogés
python3 -m radar termes --statut "installé au Maroc"   termes suivis : en avance ailleurs, installés au Maroc, à réexaminer
python3 -m radar saisie "pyjama satin" --origine tiktok --zone FR   noter un repérage fait à la main (--suivre pour le chercher chaque lundi)
python3 -m radar verrous                          pages officielles des plateformes et des paiements : changements à relire
```

**Le magasin**

```
python3 -m radar semaine --dry-run                plan de la semaine, sans rien écrire ni envoyer (--post, --post-if-set, --url, --json)
python3 -m radar assortiment --famille cuisine    familles du magasin : en avant, à tester, en ligne, à réduire (--ecosysteme : clients, fournisseurs, relais)
python3 -m radar fiche theiere --hors-ligne       un produit : Fès, Casablanca, Maroc et trois notes (sans --hors-ligne : 5 requêtes au plus)
python3 -m radar commande --saison ramadan --budget 15000   commande d'une saison : prix conseillés, budget, pièces à vendre
python3 -m radar ventes --importer ventes.csv     ventes du magasin : réassortir, revoir, garder, sortir
python3 -m radar pros --contacte clinique --nom "Clinique X" --reponse plus-tard   noter un appel (sans option : qui appeler cette semaine)
python3 -m radar idee "bougie sculptee" --note TikTok   une idée de produit, cherchée au relevé du lundi suivant
python3 -m radar precisions plateau --lieu fes    suggestions retenues ou écartées pour un concept
python3 -m radar produits --fes                   produits installés à Casablanca, pas encore à Fès
python3 -m radar villes --decalage casablanca:fes   tendances et métiers locaux, ville par ville
python3 -m radar demande --zone MA                ce que les gens cherchent au Maroc : prix, lieux, apprendre, gagner de l'argent
```

**La vue d'ensemble et le digital**

```
python3 -m radar gaps --independants --limit 20   apps fortes à l'origine, absentes en France ou au Maroc (--established : plus de 3 ans)
python3 -m radar detecter --dry-run               statuts par pays, arrivées ; sans --dry-run, prévisions écrites au journal
python3 -m radar ledger --anchor                  journal des prévisions : chaîne, ancres, scores (--anchor : noter l'empreinte)
python3 -m radar backtest --dry-run               backtest pré-enregistré de la table de délais, sans réseau
python3 -m radar reactive --dry-run               candidats du jour pour le contenu réactif (--post : envoi au flux n8n)
python3 -m radar scores modeles --buyer FR --seller MA --limit 5   alignement, rentabilité, faisabilité sur 100 (modeles, produits ou assortiment)
python3 -m radar initiatives --buyer FR --seller MA --scenario profil_ia   modèles d'activité : chance, marge, gain par heure (--scenarios pour la liste)
python3 -m radar incitations --pays MA --pour colis_ecommerce --sens freine   aides et freins datés (ou --archetype ID --buyer FR --seller MA)
python3 -m radar rules --detail                   règles par pays : fiches à relire, échéances
```

**Tableau de bord et envoi**

```
python3 -m radar export ~/export-radar            jeux de données du tableau de bord et instantané de la semaine
python3 -m radar envoyer-plan plan.json --resume resume.txt   envoyer au flux n8n un plan déjà calculé par « semaine --json »
python3 -m radar liaison --semaine                tester la liaison avec n8n : « Liaison OK » sur Telegram, sans appel à Claude
```

Tests, sans aucun appel réseau : `python3 -m pytest -q`.

## Les sources

| Source | Mesure | Pays | Cadence | État |
|---|---|---|---|---|
| `apple_charts` | classements App Store (flux v2) | 28 vitrines | chaque jour | active |
| `apple_lookup` | disponibilité de chaque app suivie, vitrine par vitrine | 28 vitrines | chaque jour | active |
| `gtrends_daily` | tendances du jour de Google Trends (flux RSS) | US, FR, MA, AE, SA | toutes les 2 heures | active |
| `autocomplete` | autocomplétion Google et YouTube, par pays et par langue (Amazon exclu : robots.txt) | US, AE, FR, MA (français, arabe, darija) | chaque jour | active |
| `autocomplete_villes` | « tendance + ville » et « métier + ville » | Paris, Lyon, Casablanca, Rabat, Marrakech, Fès, Tanger | le lundi | active |
| `autocomplete_produits` | produits cherchés à l'achat, puis comparés entre Casablanca et Fès | Maroc, Émirats | le lundi | active |
| `autocomplete_assortiment` | familles du magasin : « concept + fès », « + casablanca », « + maroc » | Maroc | le lundi | active |
| `veille_verrous` | pages officielles des plateformes et des paiements (empreinte) | — | le lundi | coupée par défaut, à mettre en service |
| `rss_medias` | presse métier, flux RSS et Atom de `config/medias.toml` | US (un flux aujourd'hui) | toutes les 2 heures | coupée par défaut, à mettre en service |
| `google_play` | classements Google Play | — | — | coupée : robots.txt l'interdit |
| `wikimedia_country` | pages vues par pays | — | — | coupée : sport et célébrités, rien de transposable |

`radar sources` donne aussi les sources prévues sans collecteur (Jumia, fiches Google Play), les sources abandonnées et leur raison (Google News : robots.txt ; Bluesky et Mastodon ; vues Wikipedia par article), et les angles morts (TikTok, Instagram, volumes de ventes). Origines suivies : USA, Golfe (App Store et tendances du jour aux Émirats et en Arabie saoudite, suggestions aux Émirats) et Chine (App Store seulement : Google y est bloqué).

Mettre en service une source coupée par défaut, sur le serveur : `sudo radar-run collect --only veille_verrous --dry-run`, puis `enabled = true` sous `[source.veille_verrous]` dans `<espace>/config/sources.toml`. Même chose pour `rss_medias`.

## Où sont mes données

L'espace de travail est `RADAR_WORKSPACE`, sinon `./workspace`. Il n'est jamais dans le dépôt, qui est public :

- **sur votre serveur** : `/var/lib/radar-decalage`, rempli par le cron ;
- **avec l'agent Console** : un conteneur qui repart vide, et la mémoire `radar-historique` d'un lundi à l'autre ;
- **dans une session Claude Code** : `./workspace` du projet, vide au départ dans une session cloud.

```
<espace>/
├── profile.toml           votre profil : heures, capital, pays, langues (privé)
├── config/                vos réglages, par-dessus ceux du plugin :
│   ├── assortiment.toml   les familles de votre commerce (privé)
│   ├── couts.toml         vos coûts d'achat (privé ; modèle config/couts.example.toml)
│   ├── terms.toml         vos termes validés
│   └── sources.toml …     tout fichier de config/ se surcharge ici
├── ventes/                vos ventes importées (privé)
├── reperages.json         vos repérages suivis (privé)
├── idees.jsonl            vos idées de produits (privé)
├── pros.csv               vos appels aux professionnels : noms de commerces (privé)
├── semaine/               plan-AAAA-MM-JJ.json, un par lundi
├── ledger/                journal des prévisions chaîné
├── detection/             détection du lundi
├── instantanes/           instantané de chaque export, pour comparer d'une semaine à l'autre
├── initiatives/           briefs, kits, journal des initiatives
├── watchlist.json         apps vues dans un classement (écrit par le collecteur)
└── data/
    ├── raw/<source>/<année>/<jour>/<horodatage>.jsonl.gz   un fichier par exécution, en ajout seul
    ├── runs/<mois>.jsonl  journal d'exécution (santé des sources)
    └── state.json
```

Un fichier de `<espace>/config/` complète celui du plugin. Une liste (`[[famille]]`, `[[page]]`, `[[flux]]`…) posée là remplace la liste du plugin en entier.

## Réglages par variables

- `RADAR_WORKSPACE` : l'espace de travail (par défaut `./workspace`).
- `RADAR_N8N_WEBHOOK` et `RADAR_N8N_TOKEN` : le flux n8n du contenu réactif, et le jeton partagé.
- `RADAR_N8N_SEMAINE_WEBHOOK` : le flux n8n du plan de la semaine (même jeton).
- `RADAR_CONTACT` : un contact ajouté à l'identifiant envoyé aux sites. Vide par défaut.

Sur le serveur, elles sont dans `/etc/radar-decalage.env` (modèle : `deploy/hostinger/radar.env.example`).

## Règles de collecte

- robots.txt lu et respecté pour chaque site (RFC 9309) ; site injoignable = abstention.
- Débit limité par site (`config/sources.toml`), reprises bornées sur 429 et 5xx avec respect de `Retry-After` ; une attente demandée trop longue fait abandonner, pas revenir trop tôt.
- Un 403, ou un 429 persistant, coupe le site pour le reste de l'exécution : aucun refus n'est contourné.
- Un seul écrivain (verrou), un fichier par exécution écrit de façon atomique, état avec copie de secours.
- Seuls des agrégats sont stockés : aucun profil de personne.
- Chaque source porte un champ `publishable` ; la plupart ne le sont pas.
