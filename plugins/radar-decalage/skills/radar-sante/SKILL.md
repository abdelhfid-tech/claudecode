---
name: radar-sante
description: Santé des relevés et rattrapage. Donne le dernier relevé complet par source, les retards et alertes, les sources actives et coupées, les relevés de la semaine à reprendre, et teste la liaison avec n8n. À utiliser quand l'utilisateur demande si le radar tourne, pourquoi une partie du plan manque, ou après une panne du serveur.
---

# Santé et rattrapage

Lance chaque commande depuis le répertoire du projet (espace de travail `./workspace`, ou `RADAR_WORKSPACE`). Sur le serveur, c'est `sudo radar-run <commande>`.

```
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" <commande>
```

## Étapes

1. **Santé** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" health --days 14`. Par source : dernier relevé complet, jours bons sur jours attendus, retards. Une source quotidienne est en retard après 2 jours sans relevé, une source du lundi après 8 jours.
2. **Registre** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" sources`. Sources actives, coupées, prévues ou abandonnées (avec la raison), et ce que le radar ne voit pas.
3. **Rattrapage** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" rattrapage --dry-run` dit ce qui serait repris. Sans `--dry-run`, il relance les relevés de la semaine en retard. Le cron le fait chaque jour à 06:03.
4. **Liste de suivi** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" watchlist` (apps et termes interrogés).
5. **Liaison avec n8n**, sur le serveur : `sudo radar-run liaison` (contenu réactif) ou `sudo radar-run liaison --semaine` (plan du lundi). « Liaison OK » doit arriver sur Telegram, sans appel à Claude.

## Rendu, 15 lignes au plus

Ce qui va, ce qui est en retard et depuis quand, la dernière erreur en clair, et la commande à lancer. Une source en panne ne se contourne pas : on attend, on rattrape, ou on la coupe.

## Mettre en service une source coupée par défaut

`veille_verrous` (pages officielles des plateformes, le lundi) et `rss_medias` (presse métier) sont coupées par défaut. Sur le serveur :
1. un essai sans rien écrire : `sudo radar-run collect --only veille_verrous --dry-run` (puis `--only rss_medias`) ;
2. si l'essai passe, `enabled = true` dans `<espace>/config/sources.toml`, sous `[source.veille_verrous]` ou `[source.rss_medias]` ;
3. le cron existant les relève ensuite.

## Règles

- Ne relance jamais une source refusée (403, 429, robots.txt) : signale-la.
- Une session cloud a souvent un réseau limité : un échec ici ne dit rien du serveur.
