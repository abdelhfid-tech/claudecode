# L'agent « Radar Décalage » dans la Claude Console

Un agent hébergé par Anthropic (Managed Agents) qui, chaque lundi matin :
- fait tourner le radar ;
- compare avec la semaine précédente ;
- écrit le plan de la semaine : magasin de Fès et digital.

Tu lis le résultat dans la Console, depuis ton téléphone. Aucun serveur à toi n'est nécessaire.

| Fichier | Rôle |
|---|---|
| `agents/radar-decalage.md` | L'agent : modèle, outils et, sous les `---`, le prompt système |
| `environments/radar-decalage.yaml` | Le conteneur et son réseau, limité à GitHub et aux sources du radar |
| `memory_stores/radar-historique.yaml` | La mémoire gardée d'un lundi à l'autre (profil, semaine précédente, journal) |
| `deployments/radar-lundi.md` | La planification : chaque lundi à 5 h 41, heure du Maroc, 5 $ au plus |
| `historique.py` | L'instantané et la comparaison d'une semaine à l'autre, que l'agent lance lui-même |

## Avant de commencer

- **Un compte sur la Claude Console** (platform.claude.com) avec des crédits API. La facturation est séparée de l'abonnement Claude.
- **Le coût :**
  - chaque lundi est plafonné à 5 $ par le budget de la planification ;
  - le vrai coût s'affiche sur chaque session : ajuste le plafond après le premier essai ;
  - `claude-sonnet-5-5` coûte deux fois moins cher que `claude-opus-5-5`.

## Depuis le téléphone : 5 étapes dans la Console

Tout se passe dans le menu **Managed Agents** de la Console. Les intitulés peuvent varier un peu.

### 1. L'environnement (menu Environments, puis New)
- **Nom :** `radar-decalage`. **Type :** cloud.
- **Réseau :** limité.
- **Hôtes autorisés :**
  - `github.com`
  - `suggestqueries.google.com`
  - `trends.google.com`
  - `itunes.apple.com`
  - `rss.marketingtools.apple.com`
- **Gestionnaires de paquets :** autorisés. **Serveurs MCP :** non.

### 2. La mémoire (menu Memory stores, puis New)
- **Nom :** `radar-historique`.
- **Description :** copie le texte de `memory_stores/radar-historique.yaml`.
- **Ajoute ensuite un fichier `profil.toml`** à cette mémoire, avec ton profil : heures par semaine, capital, pays, langues. Le modèle est `plugins/radar-decalage/config/profile.example.toml`. Ton profil ne va jamais dans ce dépôt public.

### 3. L'agent (menu Agents, puis New)
- **Nom :** `Radar Décalage`. **Modèle :** `claude-opus-5-5`, ou `claude-sonnet-5-5` pour payer moins.
- **Prompt système :** tout le texte de `agents/radar-decalage.md` qui suit le second `---`, de « Tu es l'agent » jusqu'à la fin.
- **Outils :** la boîte à outils de l'agent (bash, read, write, edit, glob, grep), en exécution automatique. **web_fetch et web_search désactivés.** Une exécution planifiée n'a personne pour approuver un appel : sans exécution automatique, elle resterait bloquée.

### 4. Un essai (menu Sessions, puis New session)
- Choisis l'agent `Radar Décalage`, l'environnement `radar-decalage` et la mémoire `radar-historique` en lecture et écriture. Fixe un budget de 5 $.
- Envoie : « Lance le radar de la semaine. »
- Compte 45 à 60 minutes. À la fin :
  - le résumé s'affiche dans la session ;
  - le rapport `plan-semaine-AAAA-MM-JJ.md` se trouve dans les fichiers de la session.

### 5. La planification (menu Deployments, puis New)
- **Nom :** `Radar du lundi`. Même agent, même environnement, même mémoire.
- **Planification :** cron `41 5 * * 1`, fuseau `Africa/Casablanca`.
- **Message de départ :** la dernière ligne de `deployments/radar-lundi.md`. **Budget :** 5 $.
- Le bouton **Run** lance tout de suite une exécution d'essai.

Ensuite, chaque lundi : menu Sessions, puis la dernière session pour lire le résumé et télécharger le rapport.

## Avec un ordinateur : les mêmes réglages en une commande

Depuis la racine du dépôt, avec le CLI `ant` (version 1.30 ou plus) :

```sh
ant apply --dry-run -v deploy/console/agents/radar-decalage.md deploy/console/environments/radar-decalage.yaml \
  deploy/console/memory_stores/radar-historique.yaml deploy/console/deployments/radar-lundi.md
ant apply deploy/console/agents/radar-decalage.md deploy/console/environments/radar-decalage.yaml \
  deploy/console/memory_stores/radar-historique.yaml deploy/console/deployments/radar-lundi.md
```

Nomme toujours les fichiers. Ne lance jamais `ant apply .` : le dépôt contient un plugin Claude Code dont les fichiers `agents/*.md` seraient pris pour des agents. Garde `claude-lock.json`. N'utilise qu'une seule méthode, la Console ou `ant apply` : une ressource créée dans la Console ne peut pas être reprise par `ant apply`.

## À savoir

- **Le premier lundi n'a pas de comparaison**, puisque la mémoire est vide. Elle se remplit ensuite.
- **Le tableau de bord sur claude.ai n'est pas mis à jour par cet agent.** Il se met à jour depuis Claude Code.
- **Si Google ou Apple refusent des requêtes venant des serveurs d'Anthropic** (erreurs 403 ou 429), l'agent le signale et rédige avec ce qu'il a. Il ne contourne aucun blocage.
- **Pour être prévenu sur Telegram ou par courriel**, il faudra un webhook vers n8n, à ajouter plus tard. Le jeton d'un bot Telegram passe dans l'adresse de l'API : il ne peut pas être gardé en sécurité dans un coffre de la Console.
