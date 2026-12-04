---
name: radar-digital
description: Les initiatives digitales et leurs notes sur 100. Classe les modèles d'activité selon les limites du profil (note du classement, avec ses parts rentabilité, faisabilité et atouts ; gain par heure), compare les scénarios, donne les aides et freins datés au Maroc et en France, et les règles des plateformes à relire. Rend une seule piste, puis renvoie à /radar-brief. À utiliser pour choisir quoi tester en ligne ou savoir si un modèle paie l'heure de l'utilisateur.
argument-hint: "[acheteur FR|MA] [scénario profil_ia|solo|petit_ia|petit_ia_fort|agence]"
---

# Initiatives digitales et notes

Demande : $ARGUMENTS (par défaut : acheteur FR, vendeur MA, scénario `profil_ia`).

Lance chaque commande depuis le répertoire du projet (espace de travail `./workspace`, ou `RADAR_WORKSPACE`) :

```
sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" <commande>
```

## Étapes

1. **Les modèles notés** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" scores modeles --buyer <A> --seller MA --limit 8`. Chaque modèle a d'abord la note du classement (sur 100, prudente : c'est elle qui classe), puis ses parts : rentabilité (50 = vos heures payées, sans plus), faisabilité (délai et capital), atouts (levier de l'IA, défendabilité). La porte (paiement, plateformes, règles) multiplie la note. En JSON : `note`, `rentabilite`, `faisabilite`, `atouts`, `porte`. Ajoute `--scenario <S>` si l'utilisateur en choisit un (liste : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" initiatives --scenarios`).
2. **Le détail** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" initiatives --buyer <A> --seller MA`. Même scénario par défaut que les notes et le plan : `profil_ia` ; `--scenario solo` donne le profil tel quel. Pour chaque modèle : chance de décoller en 12 mois, marge par mois si ça marche, gain par heure (médiane et cas favorable), moyenne sur 24 mois et heures. Dis clairement si aucun modèle ne paie son heure.
3. **Aides et freins du modèle retenu** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" incitations --archetype <id> --buyer <A> --seller MA`. Pour un usage précis, filtre toujours : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" incitations --pays MA --pour service_numerique --sens freine`. Sans filtre, la sortie est trop longue. Pour un projet numérique (service en ligne, sans produit, colis ni commerce sur place), une fiche marocaine montre d'abord sa phrase « pour le projet », si elle en a une ; pour le magasin et les produits, sa phrase « pour Fès ».
4. **Règles à relire** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" rules`, et `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" verrous` pour les pages officielles des plateformes et des paiements.
5. **Ce qui pourrait nourrir une piste** (si un relevé existe) : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" gaps --independants --limit 10` (apps de petits éditeurs absentes ici), `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" villes --decalage paris:casablanca` et `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" demande` (ce que les gens cherchent au Maroc).

## Rendu, 25 lignes au plus

Les 3 meilleurs modèles avec leur note du classement, ses parts (rentabilité, faisabilité, atouts) et leur raison, puis **une seule piste** : le modèle, pour qui, le test de demande (heures et euros du modèle), et 3 freins au plus. Pour l'instruire : `/radar-brief <piste> <pays acheteur> MA`.

## Règles

- Tous les chiffres sont des hypothèses [H] tant que le premier test n'a rien mesuré. Dis-le.
- Les règles par pays viennent de `config/rules/`, jamais de ta mémoire.
- Profil absent (`workspace/profile.toml`) : les notes utilisent les limites par défaut. Rappelle-le.
