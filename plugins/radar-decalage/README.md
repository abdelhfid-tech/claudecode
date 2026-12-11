# radar-decalage

Le radar repère ce qui monte aux USA, dans le Golfe et en Chine. Il mesure si cela arrive en France, au Maroc et à Fès. Chaque lundi, il en tire le plan de la semaine d'un commerce de Fès, et des initiatives digitales réalisables avec Claude Code. Le plan complet du projet est dans [docs/PLAN.md](../../docs/PLAN.md).

Le paquet Python `radar` vit dans ce plugin. Il n'utilise que la bibliothèque standard (Python 3.11 ou plus) et compte 31 commandes.

## Installer

- **Depuis la marketplace du dépôt** (Claude Code 2.1.275 ou plus) : `/plugin install radar-decalage --marketplace abdelhfid-tech/claudecode`. La marketplace n'est sur `main` qu'après la fusion de la branche de travail. Si le dépôt est privé, la machine qui installe le plugin doit avoir accès au dépôt (identifiants git : clé SSH, jeton, ou `gh auth login`). Les sessions Claude Code sur le web rattachées au dépôt y ont déjà accès.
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
| 04:23 | `radar-run collect --cadence weekly --attendre 30` | relevés de la semaine : villes, produits, assortiment du magasin (environ 15 minutes) |
| 05:17 | `radar-run collect --cadence daily --attendre 30` | chaque jour, le relevé du jour : App Store, recherches par pays (environ 20 minutes, 23 le lundi) |
| à la suite | `radar-run rattrapage` | chaque jour : reprend un relevé de la semaine raté, une fois dans la semaine au plus, jamais sur un site qui a refusé |
| 05:57 | `radar-run detecter` | statuts des apps par pays, arrivées, prévisions écrites au journal |
| à la suite | `radar-run rules` | règles par pays à relire, échéances |
| à la suite | `radar-run semaine --post-if-set` | plan de la semaine, envoyé au flux n8n puis sur Telegram (vers 06:00) |
| à la suite | `radar-run ledger --anchor` | empreinte du journal des prévisions, la même que dans le plan envoyé |
| 06:37 à 20:37 | `radar-run envoyer-plan --en-attente` | chaque jour, toutes les 2 heures : renvoie le plan du lundi que n8n n'a pas reçu (rien sinon) |

`--attendre 30` : si une autre collecte tient le verrou, la collecte l'attend 30 minutes au plus au lieu de s'annuler. Le lundi, `detecter`, `rules`, `semaine` et `ledger --anchor` sont sur une seule ligne du cron, dans cet ordre : chacune part quand la précédente a fini. Si une collecte tourne encore, chacune l'attend 30 minutes au plus, puis part avec un avertissement.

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
python3 -m radar collect                          sans option : la collecte quotidienne (--cadence hourly ou weekly, --only, --zones, --dry-run, --attendre MINUTES)
python3 -m radar rattrapage --dry-run             relevés en retard, à reprendre (--dry-run : rien n'est interrogé)
python3 -m radar health --days 14                 dernier relevé complet par source, retards, alertes
python3 -m radar sources                          sources actives et coupées, sources prévues, angles morts
python3 -m radar watchlist                        apps et termes interrogés
python3 -m radar termes --statut "installé au Maroc"   termes suivis : en avance ailleurs, installés au Maroc, à réexaminer
python3 -m radar saisie "pyjama satin" --origine tiktok --zone FR   noter un repérage fait à la main (--suivre pour le chercher chaque lundi)
python3 -m radar palmares amazon maison "bougie parfumée, plaid, diffuseur"   noter les 10 premiers d'Amazon.fr ou de Jumia (--liste pour coller ; sans site : la comparaison)
python3 -m radar palmares --importer suivi.json                          reprendre les listes notées dans la page Suivi (base Supabase, deploy/supabase)
python3 -m radar descriptions --app-store         apps et produits venus d'ailleurs sans description en français (--noter fichier.json pour les écrire)
python3 -m radar verrous                          pages officielles des plateformes et des paiements : changements à relire
```

**Le magasin**

```
python3 -m radar semaine --dry-run                plan de la semaine, sans rien écrire ni envoyer (--post, --post-if-set, --url, --json)
python3 -m radar semaine --fichier                chemin du dernier plan écrit (<espace>/semaine/plan-AAAA-MM-JJ.json), sans rien calculer
python3 -m radar assortiment --famille cuisine    familles du magasin : en avant, à tester, en ligne, à réduire (--ecosysteme : clients, fournisseurs, relais)
python3 -m radar fiche theiere --hors-ligne       un produit : Fès, Casablanca, Maroc et trois notes (sans --hors-ligne : 5 requêtes au plus)
python3 -m radar commande --saison ramadan --budget 15000   commande d'une saison : prix conseillés, budget, pièces à vendre
python3 -m radar achats                          première commande : produits gagnants, pièces Jumia et magasin, où acheter
python3 -m radar valise                          dans l'avion, France → Maroc et Maroc → France : gratuité, droit, TVA, marge (--sens, --json)
python3 -m radar ventes --importer ventes.csv     ventes du magasin : réassortir, revoir, garder, sortir
python3 -m radar ventes --jumia                  ajoute vos ventes Jumia relevées par l'API vendeur (canal jumia)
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
python3 -m radar scores modeles --buyer FR --seller MA --limit 5   modèles : note du classement, puis rentabilité, faisabilité, atouts (produits ou assortiment : alignement, rentabilité, faisabilité sur 100)
python3 -m radar initiatives --buyer FR --seller MA   modèles d'activité : chance, marge, gain par heure (clients FR, vendeur MA et scénario profil_ia par défaut, comme le plan et « scores » ; --scenario solo : le profil tel quel ; --scenarios pour la liste)
python3 -m radar incitations --pays MA --pour colis_ecommerce --sens freine   aides et freins datés (ou --archetype ID --buyer FR --seller MA)
python3 -m radar rules --detail                   règles par pays : fiches à relire, échéances
```

**Tableau de bord et envoi**

```
python3 -m radar export ~/export-radar            jeux de données du tableau de bord et instantané de la semaine
python3 -m radar envoyer-plan plan.json --resume resume.txt   envoyer au flux n8n un plan déjà calculé par « semaine --json »
python3 -m radar envoyer-plan --en-attente        renvoyer tel quel le plan du lundi que n8n n'a pas reçu (7 jours au plus ; jamais un plan déjà reçu)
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
| `youtube_tendances` | vidéos publiées depuis 30 jours sur vos termes : nombre, vues, mots qui reviennent | FR, MA | le lundi | coupée : clé YouTube à enregistrer |
| `gtrends_dataforseo` | Google Trends par DataForSEO : courbe sur 90 jours et requêtes montantes (0,11 $ par semaine) | MA, FR (MA-FES possible) | le lundi | coupée : identifiants DataForSEO à enregistrer |
| `instagram_hashtags` | vos hashtags : publications, likes, commentaires, hashtags voisins (nombres seulement) | — | le lundi | coupée : compte Instagram pro et jeton Meta |
| `pinterest_tendances` | mots-clés en forte croissance, maison, beauté, design, DIY | FR | le lundi | coupée : application Pinterest et jeton |
| `meta_publicites` | publicités actives sur vos termes : nombre, annonceurs, nouvelles, portée UE | FR (le Maroc n'est pas couvert) | le lundi | coupée : identité confirmée et jeton Meta |
| `jumia_ventes` | vos ventes Jumia par jour et par produit, lecture seule, rien sur les clients | MA | chaque jour | coupée : identifiants vendeur Jumia |
| `google_play` | classements Google Play | — | — | coupée : robots.txt l'interdit |
| `wikimedia_country` | pages vues par pays | — | — | coupée : sport et célébrités, rien de transposable |

`radar sources` donne aussi les sources prévues sans collecteur (Jumia, fiches Google Play), les sources abandonnées et leur raison (Google News : robots.txt ; Bluesky et Mastodon ; vues Wikipedia par article), et les angles morts (TikTok, volumes de ventes, sources sans clé). TikTok n'ouvre ses tendances à aucune API : le plan du lundi rappelle de passer 5 minutes sur son Creative Center et de noter ce qui compte avec `radar saisie`. Amazon et Jumia n'ouvrent pas non plus leurs meilleures ventes, et le radar ne lit pas leurs pages : le même lundi, vous notez les 10 premiers de chaque site dans trois rayons (maison, beauté, cadeaux, voir `config/palmares.toml`) avec `radar palmares`, et le radar sort les pistes, ces produits en tête sur Amazon.fr et absents du palmarès Jumia. Les apps et produits « qui marchent ailleurs » portent une description en français (`config/descriptions.toml`) ; `radar descriptions` liste ceux qui n'en ont pas encore, avec le début de leur fiche App Store. Origines suivies : USA, Golfe (App Store et tendances du jour aux Émirats et en Arabie saoudite, suggestions aux Émirats) et Chine (App Store seulement : Google y est bloqué).

Mettre en service une source coupée par défaut, sur le serveur : `sudo radar-run collect --only veille_verrous --dry-run`, puis `enabled = true` sous `[source.veille_verrous]` dans `<espace>/config/sources.toml`. Même chose pour `rss_medias`.

### Les sources par API, avec une clé

Jamais de clé dans le dépôt, dans `sources.toml` ni dans le chat. Deux façons de la donner :

- **Session Claude dans le cloud** : menu de l'environnement dans la barre de titre de la session, puis Modifier, puis « Network secrets ». Le proxy ajoute la clé aux requêtes vers l'hôte ; le radar n'envoie rien lui-même.
- **Serveur** : une variable dans `/etc/radar-decalage.env` (ou le coffre de la Claude Console pour l'agent).

| Source | Hôte du secret réseau | En-tête | Variable sur le serveur | Ce qu'il faut d'abord |
|---|---|---|---|---|
| `youtube_tendances` | `youtube.googleapis.com` | `X-Goog-Api-Key` | `RADAR_YOUTUBE_KEY` | projet Google Cloud, API « YouTube Data » activée, clé API (gratuit) |
| `gtrends_dataforseo` | `api.dataforseo.com` | `Authorization: Basic` | `RADAR_DATAFORSEO_LOGIN`, `RADAR_DATAFORSEO_PASSWORD` | compte DataForSEO (1 $ offert, recharge de 50 $ au moins) ; login et mot de passe **d'API** |
| `instagram_hashtags` | `graph.facebook.com` | `Authorization: Bearer` | `RADAR_META_TOKEN`, `RADAR_IG_USER_ID` | compte Instagram professionnel relié à une page Facebook, application Meta avec « Instagram Public Content Access » ; `ig_user_id` dans `<espace>/config/sources.toml` |
| `pinterest_tendances` | `api.pinterest.com` | `Authorization: Bearer` | `RADAR_PINTEREST_TOKEN` (ou `_CLIENT_ID`, `_CLIENT_SECRET`, `_REFRESH_TOKEN`) | compte Pinterest professionnel, application approuvée ; jeton de 30 jours |
| `meta_publicites` | `graph.facebook.com` | `Authorization: Bearer` | `RADAR_META_TOKEN` | identité confirmée sur Facebook, application Meta for Developers |
| `jumia_ventes` | — (jeton demandé à chaque passage) | — | `RADAR_JUMIA_CLIENT_ID`, `RADAR_JUMIA_REFRESH_TOKEN` | Seller Center, « Self Authorization » |

Puis, comme pour toute source coupée : un essai `collect --only <source> --dry-run`, et `enabled = true` dans `<espace>/config/sources.toml`. Ces hôtes portent `api = true` : robots.txt, écrit pour les robots qui parcourent des pages, ne s'applique pas aux appels d'une API officielle faits avec sa clé. Un refus (401, 403, 429) coupe l'hôte pour le passage, sans nouvel essai.

L'API Google Trends officielle est en alpha fermée : la candidature se fait sur la page « Google Trends API » de Google Search Central. Si elle est acceptée, elle pourra remplacer DataForSEO.

## Où sont mes données

L'espace de travail est `RADAR_WORKSPACE`, sinon `./workspace`. Il n'est jamais dans le dépôt, que celui-ci soit public ou privé :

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
├── prive/                jeux privés du tableau de bord (--prive) : marques, liens, fournisseurs.json (privé)
├── semaine/               plan-AAAA-MM-JJ.json, un par lundi ; envoi.json : l'issue du dernier envoi du plan à n8n
├── ledger/                journal des prévisions chaîné
├── detection/             détection du lundi
├── instantanes/           instantané de la semaine, écrit chaque lundi par « radar semaine » et par chaque export,
│                          pour comparer d'une semaine à l'autre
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
- `RADAR_DEPLOIEMENT` : `console` quand l'agent de la Claude Console fait tourner le radar. Le plan dit alors de relancer l'agent, et non une commande du serveur. Vide par défaut (le serveur).

Sur le serveur, elles sont dans `/etc/radar-decalage.env` (modèle : `deploy/hostinger/radar.env.example`).

## Règles de collecte

- robots.txt lu et respecté pour chaque site (RFC 9309) ; site injoignable = abstention.
- Débit limité par site (`config/sources.toml`), reprises bornées sur 429 et 5xx avec respect de `Retry-After` ; une attente demandée trop longue fait abandonner, pas revenir trop tôt.
- Un 403, ou un 429 persistant, coupe le site pour le reste de l'exécution : aucun refus n'est contourné.
- `rattrapage` reprend un relevé de la semaine raté une fois dans la semaine au plus, et jamais sur un site qui a refusé depuis le lundi (403, 429, page anti-robot).
- Un seul écrivain (verrou), un fichier par exécution écrit de façon atomique, état avec copie de secours.
- Seuls des agrégats sont stockés : aucun profil de personne.
- Chaque source porte un champ `publishable` ; la plupart ne le sont pas.
