# L'agent « Radar Décalage » dans la Claude Console

Un agent hébergé par Anthropic (Managed Agents) qui, chaque lundi matin :
- fait tourner le radar ;
- compare avec la semaine précédente ;
- écrit le plan de la semaine : magasin de Fès et digital.

Tu lis le résultat dans la Console, depuis ton téléphone. Aucun serveur à toi n'est nécessaire. Si tu as un n8n, le plan arrive aussi sur Telegram (étape 6, facultative).

Avec un serveur, le cron fait le même travail : voir [deploy/README.md](../README.md). Le tableau de bord sur claude.ai se republie à part : voir [deploy/tableau-de-bord/README.md](../tableau-de-bord/README.md). Toutes les commandes du radar : [plugins/radar-decalage/README.md](../../plugins/radar-decalage/README.md).

| Fichier | Rôle |
|---|---|
| `agents/radar-decalage.md` | L'agent : modèle, outils et, sous les `---`, le prompt système |
| `environments/radar-decalage.yaml` | Le conteneur et son réseau, limité à GitHub et aux sources du radar |
| `memory_stores/radar-historique.yaml` | La mémoire gardée d'un lundi à l'autre (profil, commerce, semaine précédente, journal) |
| `deployments/radar-lundi.md` | La planification : chaque lundi à 5 h 41, heure du Maroc, 5 $ au plus |
| `historique.py` | L'instantané, la comparaison d'une semaine à l'autre et le rappel de la semaine passée, que l'agent lance lui-même ; il remet aussi l'instantané du plan avant `radar semaine` et le garde ensuite, jamais vide ni moins complet |

## Avant de commencer

- **Un compte sur la Claude Console** (platform.claude.com) avec des crédits API. La facturation est séparée de l'abonnement Claude.
- **Le coût :**
  - chaque lundi est plafonné à 5 $ par le budget de la planification ;
  - le vrai coût s'affiche sur chaque session : ajuste le plafond après le premier essai ;
  - `claude-sonnet-5-5` coûte deux fois moins cher que `claude-opus-5-5`.

## Depuis le téléphone : 5 étapes dans la Console, et une sixième facultative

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
- **Ajoute ensuite un fichier `profil.toml`** à cette mémoire. Il a deux parties :
  - `[profile]` : heures par semaine, capital, pays, langues. Le modèle est `plugins/radar-decalage/config/profile.example.toml` ;
  - `[commerce]` : une ligne `description = "…"` qui décrit ton commerce en une phrase (rayons, lieu, date d'ouverture). L'agent s'en sert pour écrire ; sans elle, il écrit pour « un commerce de Fès ».
- **Facultatif :**
  - `assortiment.toml` : tes familles de produits, sur le modèle de `plugins/radar-decalage/config/assortiment.toml` (moins de 100 Ko) ;
  - `branche.txt` : une ligne avec la branche du dépôt à suivre, par exemple `main` après la fusion.
- Ton profil, ton commerce et ton assortiment ne vont jamais dans ce dépôt, qu'il soit public ou privé.

### 3. L'agent (menu Agents, puis New)
- **Nom :** `Radar Décalage`. **Modèle :** `claude-opus-5-5`, ou `claude-sonnet-5-5` pour payer moins.
- **Prompt système :** tout le texte de `agents/radar-decalage.md` qui suit le second `---`, de « Tu es l'agent » jusqu'à la fin.
- **Outils :** la boîte à outils de l'agent (bash, read, write, edit, glob, grep), en exécution automatique. **web_fetch et web_search désactivés.** Une exécution planifiée n'a personne pour approuver un appel : sans exécution automatique, elle resterait bloquée.

### 4. Un essai (menu Sessions, puis New session)
- Choisis l'agent `Radar Décalage`, l'environnement `radar-decalage` et la mémoire `radar-historique` en lecture et écriture. Fixe un budget de 5 $.
- Dépôt privé : ajoute aussi la ressource « GitHub repository » (voir « Si le dépôt est privé », plus bas).
- Envoie : « Lance le radar de la semaine. »
- Compte 45 à 60 minutes. À la fin :
  - le résumé s'affiche dans la session ;
  - le rapport `plan-semaine-AAAA-MM-JJ.md` se trouve dans les fichiers de la session.

### 5. La planification (menu Deployments, puis New)
- **Nom :** `Radar du lundi`. Même agent, même environnement, même mémoire.
- **Planification :** cron `41 5 * * 1`, fuseau `Africa/Casablanca`.
- **Message de départ :** la dernière ligne de `deployments/radar-lundi.md`. **Budget :** 5 $.
- Dépôt privé : ajoute aussi la ressource « GitHub repository » (voir « Si le dépôt est privé », plus bas).
- Le bouton **Run** lance tout de suite une exécution d'essai.

Ensuite, chaque lundi : menu Sessions, puis la dernière session pour lire le résumé et télécharger le rapport.

### 6. Facultatif : le plan sur Telegram, par ton n8n
Il faut le flux n8n « Radar : plan de la semaine » (voir `deploy/README.md`, étape 4) et son jeton.
- **Environnement :** ajoute l'hôte de ton n8n (par exemple `n8n.ton-domaine.com`) aux hôtes autorisés. Écris-le dans la Console, pas dans ce dépôt.
- **Coffre (Vaults) :** crée un identifiant de type variable d'environnement nommé `RADAR_N8N_TOKEN`, avec le jeton du nœud « Plan du radar ». Limite-le à l'hôte de ton n8n, en en-tête seulement. Le jeton voyage dans l'en-tête `X-Radar-Token` : l'agent ne le voit jamais.
- **Mémoire :** ajoute un fichier `webhook.txt` avec l'adresse de production du nœud « Plan du radar » (elle se termine par `/webhook/radar-semaine`). Cette adresse ne contient aucun secret.
- Chaque lundi, l'agent envoie le plan et son résumé : le résumé arrive en premier sur Telegram, puis le plan du radar et les brouillons.

## Avec un ordinateur : les mêmes réglages en une commande

Depuis la racine du dépôt, avec le CLI `ant` (version 1.30 ou plus) :

```sh
ant apply --dry-run -v deploy/console/agents/radar-decalage.md deploy/console/environments/radar-decalage.yaml \
  deploy/console/memory_stores/radar-historique.yaml deploy/console/deployments/radar-lundi.md
ant apply deploy/console/agents/radar-decalage.md deploy/console/environments/radar-decalage.yaml \
  deploy/console/memory_stores/radar-historique.yaml deploy/console/deployments/radar-lundi.md
```

Nomme toujours les fichiers. Ne lance jamais `ant apply .` : le dépôt contient un plugin Claude Code dont les fichiers `agents/*.md` seraient pris pour des agents. Garde `claude-lock.json`. N'utilise qu'une seule méthode, la Console ou `ant apply` : une ressource créée dans la Console ne peut pas être reprise par `ant apply`.

## Si le dépôt est privé

Le dépôt peut être public ou privé. La règle reste la même : ton profil, ton commerce et tes données n'y entrent jamais.

S'il est privé, l'agent ne peut plus le cloner seul. Tu donnes une fois à la Console un accès en lecture :

1. **Un jeton GitHub pour ce seul dépôt.** Sur github.com : Settings, Developer settings, Personal access tokens, Fine-grained tokens, puis Generate new token.
   - **Repository access :** Only select repositories, puis `abdelhfid-tech/claudecode` seul.
   - **Permissions :** Contents en lecture seule (Read-only), rien d'autre. GitHub ajoute Metadata en lecture : c'est normal.
   - **Expiration :** choisis une date, par exemple dans 90 jours. Mets un rappel dans ton agenda une semaine avant : un jeton expiré bloque le radar du lundi. Pour le renouveler : Regenerate token, puis remplace-le dans la Console (point 2).
   - Si le dépôt appartient à une organisation, elle doit peut-être approuver le jeton.
2. **La ressource « GitHub repository »**, à ajouter à la planification (menu Deployments, `Radar du lundi`, Edit) et à la session d'essai (New session) :
   - **Dépôt :** `https://github.com/abdelhfid-tech/claudecode` ;
   - **Jeton :** celui du point 1 ;
   - **Branche :** celle de `branche.txt`, sinon `claude/social-trends-europe-francophonie-qqsste` ;
   - **Chemin de montage :** `/workspace/claudecode`.

   Si les écrans de la Console diffèrent, cherche « GitHub » ou « Repositories » dans le formulaire de la planification ou de la session.
3. **Rien d'autre à changer.** L'agent trouve le dépôt déjà monté et passe sur la branche de `branche.txt` par le proxy git de la Console. Le jeton reste chez Anthropic : la Console l'injecte hors du conteneur. L'agent ne le voit jamais, et il n'apparaît dans aucune commande.

Sans cette ressource, l'agent essaie de cloner le dépôt public. Si le clone échoue, il s'arrête proprement : aucune collecte, mémoire inchangée, et le résumé commence par « Radar non lancé : le dépôt abdelhfid-tech/claudecode n'a pas pu être cloné ».

**Avec `ant apply` :** n'écris jamais le jeton dans un fichier du dépôt, ni dans `deployments/radar-lundi.md` ni ailleurs. Lance `ant apply` comme plus haut, puis ajoute la ressource « GitHub repository » dans la Console, sur la planification. Limite : cette ressource n'est pas dans les fichiers, donc `ant apply` ne la connaît pas. Après chaque nouveau `ant apply` de la planification, vérifie dans la Console qu'elle est toujours là, et remets-la si besoin.

## À savoir

- **Le premier lundi n'a pas de comparaison**, puisque la mémoire est vide. Elle se remplit ensuite.
- **Le tableau de bord sur claude.ai n'est pas publié par cet agent.** L'agent peut en préparer les jeux (`radar export`, dans les fichiers à télécharger) ; la publication se fait depuis Claude Code : voir [deploy/tableau-de-bord/README.md](../tableau-de-bord/README.md).
- **Si Google ou Apple refusent des requêtes venant des serveurs d'Anthropic** (erreurs 403 ou 429), l'agent le signale et rédige avec ce qu'il a. Il ne contourne aucun blocage.
- **Telegram passe par ton n8n** (étape 6) : le jeton d'un bot Telegram passe dans l'adresse de l'API et ne peut pas être gardé en sécurité dans un coffre de la Console, alors que celui de n8n voyage dans un en-tête.
- **Si le budget de 5 $ est atteint en cours de route**, la session se met en pause sans rapport ni message. Pour en être prévenu, ajoute dans la Console un webhook sur l'événement `session.status_idled` vers ton n8n.
- **La mémoire garde la disponibilité des apps** de la semaine passée : l'agent la remet avant la collecte, pour confirmer une absence sur deux relevés.
