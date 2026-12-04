---
name: radar-detection
description: Détection et prédictions. Apps fortes à l'origine (USA, Golfe, Chine) et absentes en France ou au Maroc, arrivées confirmées, apps classées en France et absentes au Maroc, termes suivis, journal des prévisions et backtest. Aucune probabilité n'est affichée tant que le journal n'a rien tranché. À utiliser quand l'utilisateur demande ce qui arrive, ce qui manque ici, ou l'état des prévisions.
---

# Détection et prédictions

Lance chaque commande depuis le répertoire du projet (espace de travail `./workspace`, ou `RADAR_WORKSPACE`) :

```
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" <commande>
```

## Étapes

1. **Détection, sans rien écrire** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" detecter --dry-run`. Statuts par pays, arrivées de la semaine, apps à vérifier.
2. **Écarts de disponibilité** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" gaps --limit 20`. Ajoute `--independants` pour les petits éditeurs (seuls copiables par un indépendant), `--established` pour les absences de plus de 3 ans.
3. **Termes suivis** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" termes` (ou `--statut "en avance ailleurs"`).
4. **Journal des prévisions** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" ledger`. Chaîne intacte ou non, prévisions ouvertes, résolues, scores.
5. **Backtest**, si on le demande : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" backtest --dry-run`. Sans réseau. Il dit lui-même que ce n'est pas une validation.

## Écrire au journal

`detecter` sans `--dry-run` écrit des prévisions dans `workspace/ledger/predictions.jsonl`, et `ledger --anchor` note l'empreinte de tête. Sur le serveur, le cron le fait chaque lundi : `detecter` à 05:57, `ledger --anchor` à la suite, après le plan. Une seule prévision reste ouverte par app, pays et événement, quelle que soit la version du modèle : le journal refuse la deuxième. Chaque prévision garde sa règle de résolution (relevés négatifs, jours de grâce) : changer `config/detection.toml` ne la change pas. Dans une session dont l'espace repart vide (téléphone, cloud), garde `--dry-run` : un journal écrit ici serait perdu, et le vrai journal est sur le serveur.

## Rendu, 20 lignes au plus

Ce qui manque ici et qui monte ailleurs, ce qui est arrivé, ce qui est à vérifier. Pas de probabilité, pas de date d'arrivée promise. « Absent » exige deux relevés négatifs, sinon « à vérifier ». Une app déjà vue dans la vitrine, retirée puis revenue, est un « retour », pas une arrivée.

## Pièges

- Une app à récompenses, ou un rang de Black Friday, ne prouve pas une demande.
- La date de sortie App Store est tronquée dans les vitrines ouvertes en 2020 (Maroc, Côte d'Ivoire, Sénégal, Algérie, Tunisie).
- Avec peu de jours de classements, la force du signal reste provisoire : la sortie le dit.
