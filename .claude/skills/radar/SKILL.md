---
name: radar
description: Le radar de tendances de ce dépôt, sans installer le plugin (session ouverte depuis le téléphone ou sur claude.ai). Plan de la semaine et radar complet du lundi, magasin et fiche produit, professionnels de Fès, initiatives digitales et notes sur 100, détection et prédictions, saisie de repérages, santé et rattrapage. À utiliser pour toute demande sur le radar, le plan de la semaine, le magasin ou les tendances.
argument-hint: "[plan | magasin | produit <nom> | pros | digital | detection | saisie <titre> | sante]"
---

# Le radar, depuis ce dépôt

Demande : $ARGUMENTS

Le radar est le plugin `plugins/radar-decalage/`. Une session ouverte sur ce dépôt (téléphone, claude.ai) ne charge pas les skills du plugin. Ce skill y donne accès, sans les recopier.

## Comment faire

1. Choisis le skill du plugin qui répond à la demande :

| Demande | Skill à lire et à suivre |
|---|---|
| Plan de la semaine, radar du lundi, revue, quoi faire | `plugins/radar-decalage/skills/radar-review/SKILL.md` |
| Magasin, rayon, commande de saison, ventes, fiche d'un produit | `plugins/radar-decalage/skills/radar-magasin/SKILL.md` |
| Professionnels à appeler, noter un appel | `plugins/radar-decalage/skills/radar-pros/SKILL.md` |
| Initiatives digitales, notes sur 100, aides et freins | `plugins/radar-decalage/skills/radar-digital/SKILL.md` |
| Apps absentes, arrivées, prédictions, journal | `plugins/radar-decalage/skills/radar-detection/SKILL.md` |
| Repérage TikTok ou Instagram, idée de produit, palmarès Amazon.fr contre Jumia | `plugins/radar-decalage/skills/radar-saisie/SKILL.md` |
| Suivi des pistes, appels, ventes dans la base Supabase, page Suivi | `deploy/supabase/README.md` |
| Santé des relevés, panne, rattrapage, liaison n8n | `plugins/radar-decalage/skills/radar-sante/SKILL.md` |
| Relevé frais à la demande | `plugins/radar-decalage/skills/radar-scan/SKILL.md` |
| Brief d'une piste | `plugins/radar-decalage/skills/radar-brief/SKILL.md` |

2. Lis ce fichier et suis-le, avec deux changements :
   - remplace `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh"` par `sh plugins/radar-decalage/scripts/radar.sh`, lancé depuis la racine du dépôt ;
   - remplace tout autre `${CLAUDE_PLUGIN_ROOT}` par `plugins/radar-decalage`.

Exemple, depuis la racine du dépôt :

```
sh plugins/radar-decalage/scripts/radar.sh semaine --dry-run
```

## À savoir

- L'espace de travail est `./workspace`, à la racine. Il est exclu de git. Dans une session cloud, il part vide : les vrais relevés sont sur le serveur (`/var/lib/radar-decalage`) ou dans la mémoire de l'agent Console. Ne conclus rien sur un espace vide : dis « pas de relevé récent ici » et demande le plan du serveur ou de la Console (étape 0 de `radar-review`).
- Rien de l'espace de travail ne va dans le dépôt, qu'il soit public ou privé.
- La liste de toutes les commandes, avec un exemple chacune, est dans `plugins/radar-decalage/README.md`.
- Le suivi (pistes, palmarès, appels, ventes) est dans la base Supabase `radar-decalage`, schéma `suivi`, tenue depuis la page Suivi. Avec le connecteur Supabase, lis-la par `select suivi.tout()` et écris par les fonctions de `deploy/supabase/README.md`, jamais dans les tables. Avant un relevé ou un export, reprends le palmarès : enregistre la réponse de `suivi.tout()` dans un fichier, puis `palmares --importer <fichier>`. Après un export, `deploy/supabase/alimenter.py` écrit le SQL des nouvelles pistes et des nouveaux appels : exécute-le avec le connecteur.
