---
name: radar-setup
description: Mise en place du radar dans un projet. Vérifie Python, crée l'espace de travail, le profil, l'assortiment et les coûts du commerçant, teste les sources, puis explique les deux façons de faire tourner le radar chaque semaine (votre serveur, ou l'agent de la Claude Console).
disable-model-invocation: true
---

# Mise en place

Pose les questions une à une. Ne devine aucune réponse.

1. Vérifie `python3 --version` : 3.11 ou plus. Le radar n'utilise que la bibliothèque standard.
2. Crée `workspace/` dans le répertoire du projet et vérifie qu'il est exclu de git (`.gitignore`). Tout ce qui suit y reste, jamais dans le dépôt, qu'il soit public ou privé.
3. **Profil** : crée `workspace/profile.toml` à partir de `${CLAUDE_PLUGIN_ROOT}/config/profile.example.toml`. Pays d'où l'utilisateur peut vendre et structure par pays, langues (dont la darija), canaux et audiences existants, heures par semaine, capital maximal par initiative, coût horaire de référence, projets en cours.
4. **Assortiment** (s'il a un commerce) : copie `${CLAUDE_PLUGIN_ROOT}/config/assortiment.toml` vers `workspace/config/assortiment.toml`, puis remplace les familles par les siennes. Une liste `[[famille]]` posée dans `workspace/config/` remplace celle du plugin en entier.
5. **Coûts d'achat** (facultatif) : copie `${CLAUDE_PLUGIN_ROOT}/config/couts.example.toml` vers `workspace/config/couts.toml`. La commande de saison s'en sert pour les prix conseillés.
6. Teste : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" sources`, puis `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" rules`, puis un essai sans rien écrire : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" collect --only apple_charts --zones US,FR,MA --dry-run`.
7. Montre le résultat : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" semaine --dry-run`. Sans relevé, le plan le dit.
8. Explique les deux façons de faire tourner le radar, sans rien activer :
   - **son serveur** : cron chaque jour et chaque lundi, flux n8n vers Telegram. Voir `deploy/README.md` du dépôt. Test de la liaison : `sudo radar-run liaison` ;
   - **l'agent de la Claude Console**, sans serveur, chaque lundi : voir `deploy/console/README.md`.
   La collecte ne tourne jamais sur GitHub : les données n'entrent pas dans le dépôt, public ou privé, et certaines sources interdisent la redistribution.
9. `RADAR_CONTACT` ajoute un contact à l'identifiant envoyé aux sites. Il est vide par défaut. Ne le remplis jamais toi-même avec ses données personnelles.
