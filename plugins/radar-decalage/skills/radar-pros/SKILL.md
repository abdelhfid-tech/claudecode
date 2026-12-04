---
name: radar-pros
description: Les professionnels de Fès à démarcher cette semaine (secteurs cherchés, coffret à proposer, qui appeler), le journal des appels et un brouillon de message. N'envoie rien. À utiliser quand l'utilisateur veut savoir qui appeler, noter un appel ou préparer un message à un professionnel.
argument-hint: "[secteur appelé] [oui|non|plus-tard]"
---

# Les professionnels de Fès

Demande : $ARGUMENTS

Lance chaque commande depuis le répertoire du projet (espace de travail `./workspace`, ou `RADAR_WORKSPACE`) :

```
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" <commande>
```

## Qui appeler cette semaine

1. `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" pros` : trois secteurs cette semaine, le coffret à proposer, des commerces à appeler et la saison qui compte.
2. Pour le détail des clients, fournisseurs et relais de Fès : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" assortiment --ecosysteme`.
3. Les noms viennent des suggestions de Google : écris « à vérifier » à côté de chacun.

## Noter un appel

Quand l'utilisateur dit avoir appelé :

```
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" pros --contacte <secteur> --nom "<commerce>" --reponse <oui|non|plus-tard> --note "<remarque courte>"
```

Le secteur est reconnu sans majuscules, sans accents et au singulier comme au pluriel (« ECOLE PRIVEE » vaut « Écoles privées »). Un secteur hors de la liste est noté tel quel, avec un message : vérifie l'orthographe avec l'utilisateur.

Puis `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" pros --journal` pour les derniers appels. Un secteur appelé il y a moins de 8 semaines n'est plus proposé.

## Brouillon de message

Si l'utilisateur le demande, écris un message court (5 lignes) en français ou en darija, selon sa demande : qui il est, le coffret proposé, la saison, une question simple. Tu ne l'envoies jamais : il le copie lui-même.

## Règles

- Le journal des appels (`workspace/pros.csv`) reste dans l'espace de travail. Les noms et téléphones des commerces ne vont jamais dans le dépôt, ni dans un message de commit.
- Sans relevé de l'assortiment, il n'y a pas de liste : dis-le.
