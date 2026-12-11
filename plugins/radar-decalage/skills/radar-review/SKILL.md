---
name: radar-review
description: Le radar complet du lundi et le plan de la semaine. Rend 3 à 5 actions datées, les dates de commande, le magasin de Fès, les professionnels à appeler, la vue d'ensemble du digital (apps, tendances, termes suivis, prédictions), l'état du relevé, puis une seule décision pour le digital (lancer un test, continuer, arrêter ou ne rien faire). À utiliser quand l'utilisateur demande le plan, la revue, quoi faire cette semaine ou l'état du radar.
---

# Revue et plan de la semaine

Le code relève et calcule. Toi, tu lis, tu résumes et tu proposes. L'utilisateur décide.
Lance chaque commande depuis le répertoire du projet. L'espace de travail est `./workspace`, ou `RADAR_WORKSPACE` :

```
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" <commande>
```

Sur le serveur, le vrai plan du lundi est calculé par le cron vers 06:00, juste après la détection et les règles (`radar-run semaine --post-if-set`), et part sur Telegram. Ici, tu le recalcules sans rien écrire.

## Étapes

0. **Y a-t-il des données ici ?** Lance :
   `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" semaine --dry-run --json`.
   Si `plan.releve` est vide, ou si `plan.age_releve_jours` dépasse 8, dis « pas de relevé récent ici ». Ne conclus jamais « aucune opportunité » sur un espace vide. Propose deux voies :
   - l'utilisateur te donne le plan déjà calculé : `plan-AAAA-MM-JJ.json` du serveur (dossier `semaine/` de l'espace ; `sudo radar-run semaine --fichier` donne le chemin du dernier), ou `plan.json` d'une session de l'agent Console. Lis-le tel quel : le plan est sous la clé `plan`, sinon c'est l'objet entier ;
   - ou tu lances le relevé (skill `radar-scan`) : environ 20 minutes pour le quotidien, 15 pour celui du lundi.
1. **Plan** : la sortie de l'étape 0. `plan.messages` est le texte court déjà envoyé sur le téléphone. `plan.a_faire` donne les actions datées.
2. **Santé** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" health --days 14`. Signale toute source en retard. Une source en panne ne se contourne pas.
3. **Détection** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" detecter --dry-run`. N'affiche aucune probabilité : le journal des prévisions n'a encore rien tranché.
4. **Termes suivis** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" termes`. Cherchés à Dubaï ou aux USA, installés au Maroc, à réexaminer. C'est la lecture de l'autocomplétion : ne lis pas les fichiers bruts compressés.
5. **Modèles d'activité** :
   `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" scores modeles --buyer FR --seller MA --limit 5`, puis la même commande avec `--buyer MA`.

## Rendu, 30 lignes au plus

Dans cet ordre, comme le rapport de l'agent Console (`deploy/console/agents/radar-decalage.md`, étape 4) :

1. **Cette semaine** : 3 à 5 actions datées (`plan.a_faire`).
2. **Dates de commande** : chaque saison et sa date limite, d'abord celles à commander (`plan.saisons`, `plan.commande`).
3. **Le magasin** : à mettre en rayon, à tester, à annoncer d'abord en ligne, ventes s'il y en a (`plan.ventes`).
4. **Ce qui a changé** depuis la semaine dernière (`plan.changements`, `plan.vision.changements`).
5. **Professionnels et concurrents** (`plan.pros_semaine`, `plan.concurrents`). Les noms viennent de suggestions : « à vérifier ».
6. **Le digital** (`plan.vision`) : tendances étrangères absentes ici, apps absentes, termes, demande au Maroc, initiatives (la phrase de `plan.vision.initiatives` telle quelle).
7. **État du relevé** : `plan.alertes_sante`, `plan.vision.erreurs`, `plan.erreurs_techniques`.

## Une seule décision pour le digital

- Au plus un candidat pour un test de demande. Calcule ses initiatives : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" initiatives --buyer <pays> --seller MA`. Le scénario par défaut est `profil_ia` : les limites du profil, avec l'IA.
- Décision en 5 lignes : lancer un test, continuer, arrêter, ou ne rien faire. « Aucune opportunité cette semaine » est une réponse valide. Pour instruire le candidat : `/radar-brief`.
- Un nouveau terme à suivre ? Propose-le. Après l'accord de l'utilisateur seulement, ajoute un bloc `[[term]]` avec `status = "validated"` dans `workspace/config/terms.toml` (même format que `config/seeds.toml`). N'invente aucune variante en arabe ou en darija : demande-la.

## Facultatif : le tableau de bord

S'il le demande : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" export <dossier>`, puis republie l'artifact comme le dit `deploy/tableau-de-bord/README.md`. Son adresse ne va jamais dans le dépôt.

Avant l'export, si le connecteur Supabase est là, reprends le palmarès noté dans la page Suivi : `select suivi.tout()` dans le projet `radar-decalage`, la réponse dans un fichier, puis `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" palmares --importer <fichier>`.

Après l'export, toujours avec le connecteur, ajoute à la base les nouvelles pistes et les nouveaux appels : `python3 deploy/supabase/alimenter.py <dossier export> --prive <dossier privé> --base <fichier> --sortie <dossier>`, puis exécute les fichiers SQL écrits, dans l'ordre. Rien n'est réécrit : ce que l'utilisateur a changé dans la page reste. Ces fichiers ne vont pas dans le dépôt.

Avant l'export, `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" descriptions --app-store` liste les apps et produits venus d'ailleurs sans description en français. Écris une phrase courte pour chacun, d'après le début de la fiche App Store ou les exemples de recherche, jamais de mémoire ; si le sens n'est pas sûr, écris « à vérifier » ; si ce n'est pas un produit (indice boursier, salon, nom de boutique), dis-le. Puis `descriptions --noter <fichier.json>` avec `{"apps": {"<id>": "<phrase>"}, "produits": {"<nom>": "<phrase>"}}`.

## Règles

- Aucun chiffre sans source ni date. Tout vient des commandes. Si une donnée manque, dis-le.
- Le radar mesure ce que les gens cherchent sur Google, pas ce qu'ils achètent : écris « très cherché », « cherché », « peu cherché », jamais « se vend ».
- Les notes sur 100 servent à comparer. La marge et le panier du magasin sont des hypothèses par famille.
- Ne compare jamais deux types de métrique différents (audience publicitaire, sondage, recensement).
- Les règles par pays viennent de `config/rules/`, jamais de ta mémoire.
- Profil absent (`workspace/profile.toml`) : dis que les notes utilisent le profil par défaut.
