---
name: radar-saisie
description: Noter un repérage fait à la main (TikTok, Instagram, boutique), une idée de produit, ou les 10 meilleures ventes d'Amazon.fr et de Jumia (palmarès du lundi), et le faire chercher ou comparer. À utiliser quand l'utilisateur dit avoir vu un produit, une tendance ou un hashtag, donne un palmarès Amazon ou Jumia, ou veut voir ses repérages et ses idées.
argument-hint: "<ce que vous avez vu> [tiktok|instagram|boutique|autre] [pays]"
---

# Repérages et idées

Demande : $ARGUMENTS

Ni TikTok ni Instagram n'ont de source gratuite sans connexion. Ce que l'utilisateur repère lui-même est la seule trace de ces formats.

Lance chaque commande depuis le répertoire du projet (espace de travail `./workspace`, ou `RADAR_WORKSPACE`) :

```
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" <commande>
```

## Où noter

Le repérage doit entrer dans l'espace de travail qui fait le relevé du lundi : celui du serveur. Dans une session dont l'espace repart vide (téléphone, cloud), donne la commande à lancer sur le serveur (`sudo radar-run saisie …`), ou propose le formulaire n8n « Tendance repérée ». Ne note ici que si l'utilisateur travaille dans son vrai espace.

## Un repérage

```
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" saisie "<titre>" --origine tiktok --zone MA --lien <adresse> --note "<remarque>"
```

- `--origine` : tiktok, instagram, boutique ou autre. `--zone` : le pays où il l'a vu (MA, FR, US, AE…).
- Pour le chercher chaque lundi à Fès, à Casablanca et au Maroc : ajoute `--suivre`. Avec `--ar`, il est aussi cherché en arabe. Avec `--en`, `--fr` et `--ary` remplis, il entre aussi dans les recherches par pays de chaque jour.
- Une liste collée (export du Creative Center, une ligne par repérage) : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" saisie --liste <fichier> --origine tiktok --zone FR`.
- Voir les repérages récents et les suivis : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" saisie` (`--jours 30` pour remonter plus loin). Arrêter un suivi : `--ne-plus-suivre "<titre>"`.

## Une idée de produit pour le magasin

```
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" idee "<produit en français>" --ar "<le même en arabe>" --note "<où il l'a vu>"
```

Au relevé du lundi suivant, l'idée est cherchée à Fès, à Casablanca et au Maroc, puis montrée dans le plan. `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" idee` liste les idées notées.

## Le palmarès Amazon.fr contre Jumia (le lundi)

Ni Amazon ni Jumia n'ouvrent leurs meilleures ventes, et le radar ne lit pas leurs pages. L'utilisateur donne les 10 premiers d'un site pour un rayon (maison, beaute, cadeaux) ; note-les dans l'ordre, en 2 ou 3 mots par produit :

```
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" palmares amazon maison "bougie parfumée, plaid, diffuseur"
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" palmares jumia maison --liste <fichier>
```

- Une nouvelle liste pour un site et un rayon remplace la précédente. `palmares --rayons` dit où regarder sur chaque site.
- `palmares` sans site donne la comparaison : pistes (en tête sur Amazon.fr, absentes de Jumia), en avance en France, déjà au Maroc, propres au Maroc.
- Ne recopie pas une liste lue en ligne par toi-même : le radar ne collecte rien sur Amazon ni Jumia.
- Les listes notées dans la page Suivi (base Supabase `radar-decalage`) se reprennent avec `palmares --importer <fichier>`, le fichier étant la réponse de `select suivi.tout()` ou la copie téléchargée depuis la page. Une liste déjà reprise ne l'est pas deux fois.

## Règles

- N'invente aucune variante en arabe ou en darija : demande-la, ou laisse le champ vide.
- Les repérages (`workspace/reperages.json`) et les idées (`workspace/idees.jsonl`) restent dans l'espace de travail, jamais dans le dépôt.
- Réponds en 5 lignes : ce qui est noté, s'il est suivi, et quand il sera mesuré (le prochain lundi).
