---
name: radar-scan
description: Relevé à la demande du radar (classements et disponibilité App Store, autocomplétion Google et YouTube, tendances du jour de Google, et le lundi les relevés ville par ville, produits et assortiment), puis lecture des nouveaux écarts entre l'origine, la France et le Maroc. À utiliser quand l'utilisateur veut des données fraîches ou les signaux du jour.
---

# Relevé à la demande

Depuis le répertoire du projet (espace de travail `./workspace`, ou `RADAR_WORKSPACE`) :

```
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" collect                     # sans option : la collecte quotidienne (environ 20 minutes, 23 le lundi)
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" collect --cadence weekly    # relevés du lundi : villes, produits, assortiment (environ 15 minutes)
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" collect --cadence hourly    # tendances du jour de Google seulement (court)
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" collect --only apple_charts,apple_lookup --zones US,FR,MA
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" collect --dry-run           # interroger sans rien écrire
```

Les relevés sont longs : lance-les en arrière-plan et suis leur sortie. Un seul relevé à la fois (un verrou l'impose) : si un autre tourne, le tien est annulé. `--attendre 30` l'attend jusqu'à 30 minutes, comme le cron.

Puis lis le résultat :

```
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" gaps --limit 20
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" termes
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" detecter --dry-run
```

Résume en 10 lignes au plus :
- les apps fortes à l'origine et indisponibles en France ou au Maroc (récentes d'abord) ;
- les apps classées en France et absentes au Maroc (la France sert de relais) ;
- les termes cherchés à Dubaï ou aux USA sans précision au Maroc, et ceux qui viennent de s'y installer.

## Règles

- Ne relance pas une source qui échoue : signale-la. `health` la suit, et `rattrapage` reprend un relevé de la semaine raté.
- Une session cloud a souvent un réseau limité : si les sites sont refusés, le relevé se fait sur le serveur (`sudo radar-run collect`).
- Les données ne quittent pas `workspace/`.
