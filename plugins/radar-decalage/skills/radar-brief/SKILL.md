---
name: radar-brief
description: Brief stratégique d'une opportunité du radar (une tendance, un pays acheteur, un pays vendeur). Il donne les preuves datées, le statut et la fenêtre, les portes, trois initiatives au plus, l'hypothèse de demande, un test de demande à 20 h et 150 € au plus, le plan de canal, la conformité et une prédiction à journaliser. À utiliser quand l'utilisateur demande un brief ou veut instruire un candidat.
argument-hint: "<tendance ou app> <pays acheteur> [pays vendeur]"
---

# Brief stratégique

Arguments : $ARGUMENTS

Écris le brief dans `workspace/initiatives/<identifiant>/brief.md`, en français, avec ces sections :

1. **Thèse** en une phrase.
2. **Preuves** : chaque chiffre avec sa source, sa date et son niveau de preuve (F, F2, E, H). Données du radar d'abord (`sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" gaps --json`, `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" termes`, `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" detecter --dry-run`, `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" fiche <produit> --hors-ligne`), presse ensuite.
3. **Statut et fenêtre par pays** : intérêt, disponibilité, classe de friction et sa justification, fenêtre restante. Ce qui pourrait arriver avant vous.
4. **Portes** côté acheteur et côté vendeur : rail de paiement, plateformes, réglementation (fichiers `config/rules/`). Aides et freins datés : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" incitations --archetype <id> --buyer <A> --seller <V>`.
5. **Initiatives** : `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" initiatives --buyer <A> --seller <V>` (scénario `profil_ia` par défaut : les limites du profil, avec l'IA), et `sh "${CLAUDE_PLUGIN_ROOT}/scripts/radar.sh" scores modeles --buyer <A> --seller <V> --limit 5` pour la note du classement sur 100 et ses parts (rentabilité, faisabilité, atouts). La force de la tendance n'entre pas dans le calcul : elle n'est pas validée. Trois initiatives au plus, avec les chiffres que la commande affiche : chance de décoller en 12 mois, marge par mois si ça marche, gain par heure (médiane et cas favorable) face à l'heure du profil, moyenne sur 24 mois et heures. Précise que ce sont des hypothèses.
6. **Hypothèse de demande**, écrite pour pouvoir être fausse : qui paie, combien, pourquoi maintenant.
7. **Test de demande** : 20 h et 150 € au plus, 2 à 3 semaines, seuil chiffré écrit d'avance (par exemple 30 inscrits, 10 conversations qualifiées, 3 précommandes).
8. **Plan de canal** : où trouver les 100 premiers prospects, comment obtenir 20 conversations, ou quel test payant de 50 à 100 €.
9. **Conformité** : mention des contenus générés par IA (AI Act, article 50), loi influenceurs en France, RGPD, CNDP au Maroc, règles WhatsApp Business, statut fiscal du vendeur et seuils (`config/rules/fiscal.toml`).
10. **Critère d'arrêt**.
11. **Prédiction à journaliser** : événement binaire proche, probabilité, horizon, règle de résolution vérifiable par le radar.

Avant de rendre le brief, confie-le à l'agent `skeptic-verifier` et intègre ses corrections. Ne propose rien qui vise des mineurs, des jeux d'argent ou des marchés de prédiction, de la nicotine, des allégations de santé non étayées.
