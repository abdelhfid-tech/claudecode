---
# Planification de la Claude Console : chaque lundi à 5 h 41, heure du Maroc.
name: Radar du lundi
agent: ../agents/radar-decalage.md
environment_id: ../environments/radar-decalage.yaml
resources:
  - ../memory_stores/radar-historique.yaml   # mémoire d'un lundi à l'autre, en lecture et écriture
  # Dépôt privé : la ressource « GitHub repository » (dépôt, jeton en lecture seule, branche,
  # montage /workspace/claudecode) s'ajoute dans la Console, sur cette planification.
  # Jamais ici : le jeton n'entre dans aucun fichier du dépôt (deploy/console/README.md, « Si le dépôt est privé »).
schedule:
  type: cron
  expression: "41 5 * * 1"
  timezone: Africa/Casablanca
budget:
  type: limit
  max_list_cost: {amount: "500", currency: USD}   # 5 $ par lundi au plus ; à ajuster après le premier essai
---

Lance le radar de la semaine : installation, collecte, calcul, rapport, mise à jour de la mémoire, envoi sur Telegram si webhook.txt existe, puis le résumé en 15 lignes.
