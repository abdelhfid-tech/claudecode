# Contribuer

Merci de votre intérêt pour ce projet. Voici comment proposer un changement.

## Signaler un bug ou proposer une idée

Ouvrez une [issue](https://github.com/abdelhfid-tech/claudecode/issues/new/choose)
et choisissez le modèle adapté : **Signaler un bug** ou **Proposer une idée**.
Vérifiez d'abord qu'une issue similaire n'existe pas déjà.

## Proposer une modification

1. Mettez `main` à jour :

   ```bash
   git checkout main
   git pull
   ```

2. Créez une branche avec un nom explicite :

   ```bash
   git checkout -b feature/ma-fonctionnalite
   ```

   Préfixes conseillés : `feature/`, `fix/`, `docs/`, `chore/`.

3. Faites des commits petits et ciblés, en suivant la convention :

   ```bash
   git commit -m "feat: ajouter la page de contact"
   ```

4. Poussez la branche :

   ```bash
   git push -u origin feature/ma-fonctionnalite
   ```

5. Ouvrez une pull request vers `main` et remplissez le modèle proposé.
6. Attendez la relecture, appliquez les corrections demandées, puis fusionnez.

## Convention des messages de commit

| Préfixe     | Usage                                        |
|-------------|----------------------------------------------|
| `feat:`     | nouvelle fonctionnalité                      |
| `fix:`      | correction de bug                            |
| `docs:`     | documentation                                |
| `chore:`    | maintenance (configuration, outils...)       |
| `refactor:` | restructuration sans changer le comportement |
| `test:`     | ajout ou modification de tests               |

## Règles importantes

- Ne poussez jamais directement sur `main` : passez toujours par une pull request.
- Ne commitez jamais de secrets (clés API, mots de passe, fichiers `.env`).
- Une pull request traite un seul sujet.
- Lors des relectures, commentez le code, pas la personne.
