---
name: radar-magasin
description: Le magasin de Fès et la fiche d'un produit à la demande. Famille par famille - ce que Fès cherche, ce qui est en avance à Casablanca, à vendre d'abord en ligne ou à réduire, avec trois notes sur 100 et les risques. Aussi la commande d'une saison chiffrée et les ventes importées. À utiliser pour savoir quoi mettre en rayon, quoi commander, ou si un produit précis est cherché à Fès.
argument-hint: "[produit, ou identifiant de famille]"
---

# Le magasin et la fiche produit

Demande : $ARGUMENTS

Lance chaque commande depuis le répertoire du projet (espace de travail `./workspace`, ou `RADAR_WORKSPACE`) :

```
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" <commande>
```

## Un produit précis

1. D'abord sans réseau : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" fiche <produit> --hors-ligne`.
2. S'il manque des requêtes, et seulement si l'utilisateur est d'accord : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" fiche <produit>`. Cinq requêtes au plus, rien d'autre. Ajoute `--ar <mot en arabe>` s'il te le donne, `--famille <id>` pour les notes.
3. Rends le niveau à Fès, à Casablanca et au Maroc, le verdict, les trois notes et ce qu'il faut confirmer.

Produits de la liste absents du dernier relevé (sans réponse au dernier relevé ni aux 14 jours d'avant) : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" fiche --manquants`.

## Le magasin, famille par famille

- `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" assortiment` (ou `--famille <id>` ; les identifiants sont dans `assortiment --json`).
- `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" scores assortiment --limit 15` : alignement, rentabilité, faisabilité.
- `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" produits --fes` : installés à Casablanca, pas encore à Fès.
- `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" villes --decalage casablanca:fes` : tendances de Casablanca pas encore à Fès. Un « ? » veut dire case non mesurée (Google ne dit rien de la ville), pas une absence.
- `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" precisions <concept> --lieu fes` : pourquoi une suggestion compte ou non.

## Commander et vendre

- `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" commande` : les saisons et leur date limite de commande.
- `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" commande --saison <id> --budget <DH>` : prix conseillés, répartition du budget, pièces à vendre. Il faut les coûts d'achat dans `workspace/config/couts.toml` (modèle : `config/couts.example.toml`). Un produit peut y être écrit en arabe ou sous un autre nom de la liste. « 15.000 » se lit 15 000.
- `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" ventes --importer <fichier.csv>` puis `ventes` : réassortir, revoir le prix ou la place, garder, sortir. Colonnes : date, produit, quantite, prix, canal, stock (modèle : `config/ventes.example.csv`).
  - Une importation remplace ce qui est déjà noté pour le même jour, le même canal, le même produit et la même sorte (vente ou note de stock). Réimporter un fichier corrigé ne compte rien deux fois.
  - Un inventaire (quantite 0 et un stock) n'efface pas les ventes du jour.
  - Pour effacer une vente notée par erreur : réimporter la même ligne avec quantite 0 et le stock vide.
  - Le stock affiché est le dernier stock noté, moins les ventes des jours suivants.

## Rendu, 25 lignes au plus

Par produit : pourquoi, ses trois notes, et les risques que donne le radar (contrefaçon : vendre seulement sans marque ; cosmétique : AMMPS ; alimentaire : ONSSA ; jouet ; émail au contact des aliments).

## Règles

- Sans relevé de l'assortiment (« Aucun relevé assortiment »), dis-le : ne conclus rien. Le relevé se fait le lundi (`collect --cadence weekly`, environ 15 minutes).
- Écris « très cherché », « cherché », « peu cherché », jamais « se vend ».
- Les coûts, les ventes et l'assortiment de l'utilisateur restent dans `workspace/`. Ne les copie jamais dans le dépôt.
