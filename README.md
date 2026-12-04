# claudecode

Ce dépôt contient **radar-decalage**, un radar d'arbitrage de tendances. Il repère ce qui monte aux USA, dans le Golfe et en Chine, mesure son arrivée en France, au Maroc et à Fès, et rend chaque lundi le plan de la semaine d'un commerce de Fès et des initiatives digitales.

- **Le plugin Claude Code et toutes ses commandes** : [plugins/radar-decalage/README.md](plugins/radar-decalage/README.md).
- **Installer le plugin** : `/plugin install radar-decalage --marketplace abdelhfid-tech/claudecode` (après la fusion de la branche de travail dans `main`). Essai local : `claude --plugin-dir plugins/radar-decalage`.
- **Depuis le téléphone**, dans une session ouverte sur ce dépôt : le skill [`.claude/skills/radar`](.claude/skills/radar/SKILL.md) donne accès au radar sans rien installer.
- **Le faire tourner chaque semaine** : sur votre serveur ([deploy/README.md](deploy/README.md)), ou avec l'agent de la Claude Console ([deploy/console/README.md](deploy/console/README.md)).
- **Le tableau de bord** sur claude.ai : [deploy/tableau-de-bord/README.md](deploy/tableau-de-bord/README.md).
- **Le plan du projet** : [docs/PLAN.md](docs/PLAN.md). L'étude préalable : [docs/etude/](docs/etude/README.md).

## Dépôt public

Le dépôt est public. Il ne contient ni données collectées, ni profil, ni réglages propres à votre commerce : tout cela reste dans votre espace de travail, sur votre serveur ou dans la mémoire de l'agent Console. Le test `plugins/radar-decalage/tests/test_depot_public.py` refuse un numéro de téléphone ou une adresse de courriel dans un fichier suivi.

**À décider par vous** : le nom d'une société qui vous appartient figurait dans `docs/PLAN.md`. Il est retiré des fichiers, mais l'historique git déjà poussé le contient encore. L'effacer demande de réécrire l'historique (puis de forcer la mise à jour sur GitHub), ou de rendre le dépôt privé. Rien n'a été fait sans votre accord.
