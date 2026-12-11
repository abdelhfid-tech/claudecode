# Mise en service sur votre serveur Hostinger

Deux éléments, sur le même serveur :

1. **Le radar** (Python, sans dépendance) collecte chaque jour, calcule le plan du lundi et prépare les candidats du contenu réactif. Ses données restent sur le serveur, jamais sur GitHub, que le dépôt soit public ou privé.
2. **Trois flux n8n** :
   - « Radar : contenu réactif » reçoit les candidats, demande à Claude d'en choisir un et de rédiger un brouillon, vous l'envoie sur Telegram, puis attend votre décision. Rien n'est publié sans vous (niveau A) ;
   - « Radar : plan de la semaine » envoie chaque lundi le plan du magasin et ses brouillons ;
   - « Radar : alerte d'erreur » vous prévient sur Telegram si l'un des deux autres échoue.

```
cron (heure du serveur)           n8n
─────────────                     ──────────────────────────────────────────────────────────
05:17 collecte du jour            Candidats du radar ─┐
toutes les 2 h : tendances                            ├─ Réglages ─ Claude choisit et rédige
06:47 candidats ── webhook ──►    Tendance repérée ───┘          │
                                  (formulaire)                   ▼
                                                     Telegram : brouillon + lien du formulaire
                                                                  │  vous choisissez
                                                      Programmer ─┴─ Rejeter
                                                          │
                                            Blotato (comptes texte) ou « à publier vous-même »
```

Le lundi, le radar complet tourne en plus (voir « Le lundi » plus bas) et le plan de la semaine part sur Telegram vers 06:00, après la détection et les règles.

Pas de serveur ? L'agent de la Claude Console fait le travail du lundi : [console/README.md](console/README.md).

Le suivi des pistes, du palmarès, des appels et des ventes se tient à part, dans une base Supabase et sa page Suivi : [supabase/README.md](supabase/README.md).

Durée d'installation : 30 à 45 minutes la première fois.

---

## Étape 1. Installer le radar (10 minutes)

Ouvrez un terminal sur le serveur : dans hPanel, VPS, puis « Terminal du navigateur », ou en SSH. Lancez :

```bash
BRANCHE=claude/social-trends-europe-francophonie-qqsste   # « main » une fois cette branche fusionnée
curl -fsSL "https://raw.githubusercontent.com/abdelhfid-tech/claudecode/$BRANCHE/deploy/hostinger/install.sh" -o install-radar.sh
less install-radar.sh            # relisez le script avant de le lancer (q pour quitter)
sudo BRANCH="$BRANCHE" bash install-radar.sh
```

Le script retient la branche installée. Si elle disparaît de GitHub après une fusion, la mise à jour passe d'elle-même à `main`.

Dépôt privé : `curl` ne peut plus lire le script. Suivez « Si le dépôt est privé », juste après la liste ci-dessous.

Le script :
- vérifie Python 3.11 ou plus, git et cron, et les installe s'il le faut (Ubuntu 22.04 ou 24.04, Debian 12) ;
- installe le code dans `/opt/radar-decalage` et crée l'utilisateur système `radar`, sans droits d'administration ;
- met les données dans `/var/lib/radar-decalage` et les journaux dans `/var/log/radar-decalage` ;
- programme le radar (fichier `/etc/cron.d/radar-decalage`) : la collecte chaque jour, suivie du rattrapage, les tendances toutes les 2 heures, la reprise du plan que n8n n'a pas reçu, et le radar complet du lundi (voir plus bas).

`radar-run` tourne toujours sous l'utilisateur `radar`, même lancé en administrateur : `sudo radar-run …` suffit.

### Si le dépôt est privé

Le serveur lit alors le dépôt avec une **clé de déploiement** : une clé SSH qui n'ouvre que ce dépôt, en lecture seule.

1. Créez la clé, pour l'utilisateur `radar` (une seule fois) :

   ```bash
   id -u radar >/dev/null 2>&1 || sudo useradd --system --home-dir /var/lib/radar-decalage --shell /usr/sbin/nologin radar
   sudo install -d -m 700 -o radar -g radar /var/lib/radar-decalage/.ssh
   sudo -u radar ssh-keygen -t ed25519 -N "" -C "serveur radar, lecture seule" -f /var/lib/radar-decalage/.ssh/id_ed25519
   sudo cat /var/lib/radar-decalage/.ssh/id_ed25519.pub     # la clé publique, à copier
   ```

2. Sur GitHub, dans le dépôt : **Settings > Deploy keys > Add deploy key**. Titre : `serveur radar`. Collez la clé publique. Laissez **« Allow write access » décoché** : le serveur lit le dépôt, il n'y écrit jamais.

3. Installez, ou mettez à jour, par l'adresse SSH du dépôt :

   ```bash
   BRANCHE=claude/social-trends-europe-francophonie-qqsste   # « main » une fois cette branche fusionnée
   DEPOT=git@github.com:abdelhfid-tech/claudecode.git
   CLE="ssh -i /var/lib/radar-decalage/.ssh/id_ed25519 -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new"
   [ -d /opt/radar-decalage/.git ] || sudo GIT_SSH_COMMAND="$CLE" git clone -q --depth 1 --branch "$BRANCHE" "$DEPOT" /opt/radar-decalage
   sudo git -C /opt/radar-decalage remote set-url origin "$DEPOT"   # utile si le radar était installé avant le passage en privé
   sudo GIT_SSH_COMMAND="$CLE" git -C /opt/radar-decalage fetch -q --depth 1 origin "$BRANCHE"
   sudo git -C /opt/radar-decalage show FETCH_HEAD:deploy/hostinger/install.sh > install-radar.sh
   less install-radar.sh            # relisez le script avant de le lancer (q pour quitter)
   sudo REPO_URL="$DEPOT" GIT_SSH_COMMAND="$CLE" BRANCH="$BRANCHE" bash install-radar.sh
   ```

   Gardez ces lignes : chaque mise à jour les relance (sans l'étape 1). La première connexion enregistre la clé de GitHub sur le serveur (`accept-new`).

Si GitHub refuse l'accès (clé absente des Deploy keys, adresse en `https://` au lieu de `git@github.com:`), le script le dit et s'arrête sans rien changer.

Premier relevé, tout de suite :

```bash
sudo radar-run collect                    # sans option : la collecte du jour (environ 20 minutes, 23 le lundi)
sudo radar-run health                     # état des sources : c'est le pilote de 14 jours
sudo radar-run gaps                       # premiers écarts de disponibilité des apps
sudo radar-run collect --cadence weekly   # relevés du lundi : villes, produits, assortiment (environ 15 minutes)
sudo radar-run villes --decalage casablanca:fes   # ce qui est installé à Casablanca et pas encore à Fès
sudo radar-run produits --fes             # produits installés à Casablanca, pas encore à Fès
sudo radar-run assortiment                # familles du magasin : demandé à Fès, en avance à Casablanca, en ligne, à réduire
sudo radar-run scores assortiment --limit 15   # les mêmes familles, avec trois notes sur 100
sudo radar-run semaine --dry-run          # plan de la semaine, sans rien écrire ni envoyer
sudo radar-run scores modeles --buyer FR --seller MA --limit 5   # modèles d'activité notés selon votre profil
sudo radar-run incitations --pays MA --pour produit_importe      # aides et freins à l'import au Maroc
```

Toutes les commandes, avec un exemple chacune : [plugins/radar-decalage/README.md](../plugins/radar-decalage/README.md).

**Mise à jour** : relancez `sudo bash install-radar.sh` (dépôt privé : les lignes de l'étape 3 de « Si le dépôt est privé »), puis réimportez les flux n8n s'ils ont changé (voir l'étape 4). Vos données, votre profil et vos réglages ne sont pas touchés.

**Profil** : `sudo -u radar nano /var/lib/radar-decalage/profile.toml` (pays vendeurs, langues, heures). Il reste sur le serveur.

**Votre assortiment** : copiez `config/assortiment.toml` dans `/var/lib/radar-decalage/config/assortiment.toml` (le dossier existe déjà) et remplacez les familles par les vôtres. Il reste sur le serveur, hors du dépôt.

**Vos coûts d'achat** (pour la commande de saison) : copiez `config/couts.example.toml` dans `/var/lib/radar-decalage/config/couts.toml` et remplissez-le : `sudo -u radar nano /var/lib/radar-decalage/config/couts.toml`. Puis `sudo radar-run commande --saison ramadan --budget 15000`.

**Vos ventes** : déposez l'export de votre caisse (CSV : date, produit, quantite, prix, canal, stock) sur le serveur, par exemple dans `/tmp/ventes.csv` avec le gestionnaire de fichiers de hPanel ou `scp`. Puis `sudo radar-run ventes --importer /tmp/ventes.csv`, et supprimez le fichier de `/tmp`. Les ventes restent dans `/var/lib/radar-decalage/ventes/`.

**Ce qui reste privé**, dans `/var/lib/radar-decalage` : `profile.toml`, `config/assortiment.toml`, `config/couts.toml`, `ventes/`, `reperages.json` (vos repérages), `pros.csv` (vos appels aux professionnels), `idees.jsonl` (vos idées de produits). Rien de cela ne va dans le dépôt.

---

## Étape 2. Créer le robot Telegram (5 minutes)

1. Dans Telegram, ouvrez **@BotFather**, envoyez `/newbot`, choisissez un nom. Notez le **jeton** qu'il donne.
2. Envoyez un message quelconque à votre nouveau robot.
3. Dans un navigateur, ouvrez `https://api.telegram.org/bot<JETON>/getUpdates` (remplacez `<JETON>`). Notez le nombre après `"chat":{"id":`. C'est votre **identifiant de discussion**.

---

## Étape 3. Clé de l'API Claude (5 minutes)

Le flux appelle l'API Claude une fois par jour, et une fois par tendance que vous saisissez.

1. Sur `console.anthropic.com`, créez une clé (menu API Keys) et ajoutez un moyen de paiement. Cette facturation à l'usage est distincte de votre abonnement Claude.
2. Coût estimé avec le modèle réglé dans le flux (4 $ par million de jetons en entrée, 20 $ en sortie) : environ 3 000 jetons lus et 2 000 à 4 000 écrits par brouillon, soit 5 à 10 centimes, ou 2 à 5 $ par mois. C'est une estimation : vérifiez la dépense réelle sur la console après une semaine, et fixez-y une limite mensuelle.

---

## Étape 4. Importer les trois flux dans n8n (20 minutes)

Les trois flux sont dans [`n8n/`](n8n/) : contenu réactif, plan de la semaine, alerte d'erreur. Commencez par le premier.

1. Téléchargez [`n8n/radar-contenu-reactif.json`](n8n/radar-contenu-reactif.json) (bouton « Download raw file » sur GitHub, connecté à votre compte si le dépôt est privé).
2. Dans n8n : Workflows, puis « Import from File ».
3. Créez les identifiants (menu Credentials), puis choisissez-les sur chaque nœud :

| Nœud | Type d'identifiant | Contenu |
|---|---|---|
| Candidats du radar | Header Auth | Name : `X-Radar-Token` ; Value : un jeton créé sur le serveur avec `openssl rand -hex 24` |
| Tendance repérée | Basic Auth | un identifiant et un mot de passe de votre choix (le formulaire déclenche un appel payant) |
| Claude : choisir et rédiger | Header Auth | Name : `x-api-key` ; Value : votre clé Anthropic |
| Blotato : programmer | Header Auth | Name : `blotato-api-key` ; Value : votre clé Blotato (facultatif) |
| Tous les nœuds Telegram | Telegram API | le jeton de @BotFather |

4. Ouvrez le nœud **Réglages** et remplissez `telegram_chat_id`. Pour Blotato, voir l'étape 5.
5. Activez (ou publiez) le flux.
6. Ouvrez le nœud **Candidats du radar** et copiez l'adresse **de production** (elle se termine par `/webhook/radar-reactif`).

Puis, sur le serveur :

```bash
sudo nano /etc/radar-decalage.env
# RADAR_N8N_WEBHOOK=https://<votre-n8n>/webhook/radar-reactif
# RADAR_N8N_TOKEN=<le même jeton que dans n8n>
sudo radar-run liaison           # test : vous devez recevoir « Liaison OK » sur Telegram, sans appel à Claude
sudo radar-run reactive --post   # les candidats du jour : un brouillon arrive si Claude en retient un
```

`radar-run liaison` dit en clair ce qui ne va pas : n8n injoignable, jeton refusé (401), adresse de test au lieu de l'adresse de production (404).

### Le plan de la semaine (5 minutes de plus)

Chaque lundi vers 06:00 (heure du serveur), après la détection et les règles, le radar envoie son plan de la semaine : le magasin de Fès (ce que la ville cherche, les saisons et leurs dates de commande, les professionnels à démarcher) et la vue d'ensemble du radar (tendances étrangères, apps absentes, produits, villes, initiatives digitales). Sur Telegram, vous recevez :
- d'abord le plan du radar, écrit sans IA, en deux messages courts : saisons, produits à pousser, rayon, à annoncer en ligne, changements, professionnels et vue d'ensemble ;
- puis les brouillons de Claude : 3 statuts WhatsApp, une publication Instagram, un message aux pros, une idée de contenu, une initiative à tester, et la liste « À vérifier ».

1. Importez [`n8n/radar-plan-semaine.json`](n8n/radar-plan-semaine.json), choisissez les mêmes identifiants que pour le premier flux (Header Auth « X-Radar-Token », clé Anthropic, Telegram).
2. Dans son nœud **Réglages**, remplissez `telegram_chat_id` et décrivez votre commerce en une phrase (`commerce`). Cette phrase reste dans votre n8n, jamais dans le dépôt.
3. Activez le flux, copiez l'adresse de production du nœud **Plan du radar** (elle se termine par `/webhook/radar-semaine`).
4. Sur le serveur, ajoutez `RADAR_N8N_SEMAINE_WEBHOOK=<cette adresse>` dans `/etc/radar-decalage.env`, puis testez : `sudo radar-run liaison --semaine`, et `sudo radar-run semaine --post`.

### L'alerte d'erreur (2 minutes de plus)

1. Importez [`n8n/radar-alerte-erreur.json`](n8n/radar-alerte-erreur.json), choisissez l'identifiant Telegram et remplissez `telegram_chat_id` dans son nœud **Réglages**. Enregistrez-le (inutile de l'activer).
2. Dans chacun des deux autres flux : menu **Settings** du flux, puis **Error workflow** : choisissez « Radar : alerte d'erreur ».

### Après une mise à jour des flux

Quand un flux change dans le dépôt, réimportez-le dans n8n, puis :
- rechoisissez les identifiants sur chaque nœud (des nœuds Telegram ont pu changer de nom) ;
- dans le flux du lundi, réécrivez votre phrase `commerce` et `telegram_chat_id` dans le nœud **Réglages** ;
- vérifiez que les deux flux ont toujours « Radar : alerte d'erreur » comme **Error workflow** ;
- testez : `sudo radar-run liaison`, puis `sudo radar-run liaison --semaine`.

### Quand quelque chose échoue

- **Claude ne répond pas** (clé refusée, service saturé) : deux essais, puis un message Telegram le dit. Le lundi, le plan du radar est déjà parti : seuls les brouillons manquent.
- **Claude refuse ou répond de façon illisible** : un message Telegram le dit.
- **Claude ne retient aucun candidat** (un jour de sport et de célébrités) : rien n'arrive ce jour-là. Au bout de 7 jours sans brouillon, un court message le dit.
- **Un nœud du flux échoue** (Telegram, Blotato) : le flux « alerte d'erreur » vous prévient.
- **n8n est injoignable** : rien ne peut arriver sur Telegram. Le radar le note dans son journal : `sudo tail /var/log/radar-decalage/reactive.log`.
- **Le plan du lundi n'est pas parti** (n8n arrêté vers 06:00) : l'échec est noté dans `/var/lib/radar-decalage/semaine/envoi.json`. Le cron renvoie le même plan toutes les 2 heures, de 06:37 à 20:37, pendant 7 jours au plus. Un plan que n8n a déjà reçu ne repart jamais. À la main : `sudo radar-run envoyer-plan --en-attente`. Le chemin du dernier plan écrit : `sudo radar-run semaine --fichier`.

---

## Étape 5. Blotato (facultatif, 29 $ par mois et plus)

Sans Blotato, le flux s'arrête à votre validation : vous publiez vous-même le texte reçu. Avec Blotato, un texte validé est programmé au prochain créneau libre :

1. Récupérez l'identifiant de chaque compte connecté à Blotato :
   `curl -s -H "blotato-api-key: <CLÉ>" https://backend.blotato.com/v2/users/me/accounts`
2. Dans le nœud **Réglages**, remplissez la liste `blotato`, par exemple :
   `{ accountId: "12345", platform: "linkedin", langue: "fr" }`.
   Pour Facebook, ajoutez `pageId` (voir `/v2/users/me/accounts/<id>/subaccounts`).
3. Seuls les comptes texte sont programmés (LinkedIn, Threads, X, Bluesky, Facebook). Pour TikTok, Instagram ou YouTube, vous recevez un script de vidéo à filmer vous-même : l'IA en coulisses, vous en façade.

Le nœud n8n officiel de Blotato (`@blotato/n8n-nodes-blotato`) peut remplacer l'appel HTTP si vous préférez.

---

## Le lundi : le radar complet

Le cron enchaîne, à l'heure du serveur :

| Heure | Commande | Journal |
|---|---|---|
| 04:23 | `radar-run collect --cadence weekly --attendre 30` : villes, produits, assortiment (environ 15 minutes) | `weekly.log` |
| 05:17 | `radar-run collect --cadence daily --attendre 30` : la collecte du jour (environ 23 minutes le lundi, 20 les autres jours) | `collect.log` |
| à la suite | `radar-run rattrapage` (chaque jour) : reprend un relevé de la semaine raté, une fois dans la semaine au plus, jamais sur un site qui a refusé ; une collecte du jour annulée est reprise le jour même | `rattrapage.log` |
| 05:57 | `radar-run detecter` : statuts des apps par pays, arrivées, prévisions écrites au journal | `detecter.log` |
| à la suite | `radar-run rules` : règles par pays à relire, échéances | `rules.log` |
| à la suite | `radar-run semaine --post-if-set` : le plan, envoyé au flux n8n vers 06:00 | `semaine.log` |
| à la suite | `radar-run ledger --anchor` : empreinte du journal des prévisions | `ledger.log` |
| 06:37 à 20:37 | `radar-run envoyer-plan --en-attente` (chaque jour, toutes les 2 heures) : renvoie le plan du lundi que n8n n'a pas reçu, rien sinon | `semaine.log` |

`--attendre 30` : si une autre collecte tient le verrou, la collecte l'attend 30 minutes au plus au lieu de s'annuler. Les quatre commandes de 05:57 sont sur une seule ligne du cron : chacune part quand la précédente a fini. Si une collecte tourne encore, chacune l'attend 30 minutes au plus, puis part avec un avertissement.

Les journaux sont dans `/var/log/radar-decalage/`. `detecter` rend le code 3 si le journal des prévisions est occupé par une autre commande : relancez-le à la main (`sudo radar-run detecter`), puis `sudo radar-run semaine --post` si le plan est déjà parti sans la détection.

## Mettre en service les sources coupées par défaut

Deux sources sont prêtes mais coupées : `veille_verrous` (pages officielles des plateformes et des paiements, chaque lundi) et `rss_medias` (presse métier). Pour chacune :

```bash
sudo radar-run collect --only veille_verrous --dry-run   # un essai, sans rien écrire
sudo -u radar nano /var/lib/radar-decalage/config/sources.toml
# [source.veille_verrous]
# enabled = true
sudo radar-run verrous                                   # après le lundi suivant : ce qui a changé
```

Même chose pour `rss_medias` (`collect --only rss_medias --dry-run`, puis `[source.rss_medias]`). Le cron existant les relève ensuite.

## Au quotidien

- **06:47** (heure du serveur, UTC le plus souvent) : le radar envoie les candidats du jour. Si Claude en retient un, vous recevez le brouillon sur Telegram avec un lien vers un formulaire. Choisissez « Programmer » ou « Rejeter ». Sans réponse sous 48 heures, rien n'est publié.
- **Quand vous voyez une tendance** (TikTok, Instagram) : remplissez le formulaire **Tendance repérée** pour un brouillon tout de suite. Pour que le radar la cherche chaque lundi à Fès, à Casablanca et au Maroc : `sudo radar-run saisie "pyjama satin" --origine tiktok --zone FR --suivre`. Une idée de produit pour le magasin : `sudo radar-run idee "bougie sculptee"`.
- **Un produit précis** : `sudo radar-run fiche theiere` (cinq requêtes au plus).
- **Après un appel à un professionnel** : `sudo radar-run pros --contacte clinique --nom "Clinique X" --reponse oui`.
- **Lundi vers 06:00** : le plan de la semaine arrive sur Telegram, avec ses brouillons. Sans le flux, `sudo radar-run semaine` l'affiche dans le terminal.
- **Alerte** : un message Telegram vous prévient quand une source est en retard, quand les relevés du contenu réactif ont plus de 3 jours, ou quand le plan du lundi n'est pas parti. Une source est en retard :
  - chaque jour : plus de 2 jours sans relevé complet ;
  - chaque lundi : aucun relevé complet depuis le lundi 04:23 ;
  - toutes les 2 heures : aucun passage complet depuis 6 heures.

  Le message est rappelé tous les 3 jours tant que le problème dure, pas chaque matin.
- **Bilan du pilote** : `sudo radar-run health --days 14`. Un relevé de la semaine raté est repris par `rattrapage`, une fois dans la semaine au plus, jamais sur un site qui a refusé.

## Règles respectées

- Le radar lit et respecte le fichier robots.txt de chaque site, et ne contourne aucun refus.
- Seules des données agrégées sont stockées : aucun profil de personne.
- Le formulaire de validation ne se déclenche que par votre clic sur « Envoyer » : un aperçu de lien ne peut rien publier.
- Les visuels générés par IA sont signalés dans le brouillon ; ils doivent porter la mention « contenu généré par IA ».
