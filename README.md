# claudecode

Dépôt d'apprentissage pour pratiquer Git, GitHub et Claude Code, en appliquant
pas à pas les bonnes pratiques de travail sur GitHub.

## Objectifs

- Apprendre le flux de travail Git : branches, commits, pull requests
- Mettre en place un dépôt propre : README, licence, `.gitignore`, modèles d'issues et de PR
- Automatiser les vérifications avec GitHub Actions
- Sécuriser le dépôt : protection de branche, Dependabot, détection de secrets

## Démarrage

```bash
git clone https://github.com/abdelhfid-tech/claudecode.git
cd claudecode
```

## Flux de travail

1. Créer une branche depuis `main` : `git checkout -b feature/ma-fonctionnalite`
2. Faire des commits petits et clairs : `git commit -m "feat: ajouter ..."`
3. Pousser la branche et ouvrir une pull request
4. Faire relire la pull request, puis la fusionner dans `main`

### Convention des messages de commit

| Préfixe     | Usage                                  |
|-------------|----------------------------------------|
| `feat:`     | nouvelle fonctionnalité                |
| `fix:`      | correction de bug                      |
| `docs:`     | documentation                          |
| `chore:`    | maintenance (configuration, outils...) |
| `refactor:` | restructuration sans changer le comportement |

## Projets

- [`roblox/`](roblox/) : tranche d'essai d'ISNAD sur Roblox (première minute de l'épisode Khâlid,
  caravane fermée de 4 places). Guide pas à pas dans [roblox/README.md](roblox/README.md).

## Licence

Ce projet est distribué sous licence MIT. Voir le fichier [LICENSE](LICENSE).
