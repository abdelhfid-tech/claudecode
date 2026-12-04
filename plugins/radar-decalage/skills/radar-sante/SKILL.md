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

1. **Santé** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" health --days 14`. Par source : dernier relevé complet, jours bons sur jours attendus, retards. Chaque source est jugée selon sa cadence :
   - chaque jour : en retard après 2 jours sans relevé complet ; un relevé du jour absent après 05:17 est signalé ;
   - chaque lundi : due dès 04:23 le lundi, jugée par semaine (un relevé repris le mardi fait une bonne semaine) ; en retard sans relevé complet depuis le lundi 04:23 ;
   - toutes les 2 heures : jugée sur ses passages (dernier passage complet, passages d'hier) ; en retard sans passage complet depuis 6 heures.

   Une collecte annulée (une autre tenait le verrou) ne compte aucune unité.
2. **Registre** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" sources`. Sources actives, coupées, prévues ou abandonnées (avec la raison), et ce que le radar ne voit pas.
3. **Rattrapage** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" rattrapage --dry-run` dit ce qui serait repris, et s'arrête : rien n'est interrogé. Sans `--dry-run`, il relance les relevés de la semaine en retard : une seule reprise par semaine au plus, jamais sur un site qui a refusé depuis le lundi (403, 429, page anti-robot). Une collecte du jour annulée par le verrou est reprise le jour même. Le cron le lance chaque jour juste après la collecte du jour (05:17), le lundi avant la détection.
4. **Liste de suivi** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" watchlist` (apps et termes interrogés).
5. **Liaison avec n8n**, sur le serveur : `sudo radar-run liaison` (contenu réactif) ou `sudo radar-run liaison --semaine` (plan du lundi). « Liaison OK » doit arriver sur Telegram, sans appel à Claude.
6. **Plan du lundi non reçu** : l'issue du dernier envoi est dans `<espace>/semaine/envoi.json`. Le cron renvoie le plan non reçu toutes les 2 heures (06:37 à 20:37), 7 jours au plus. À la main : `sudo radar-run envoyer-plan --en-attente`. Un plan déjà reçu par n8n ne repart jamais.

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
