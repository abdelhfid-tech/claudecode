# Basmarket · La médina dans votre poche

Place de marché web et mobile de BASMA HOME SARL (Fès). Application web installable (PWA) : React, TypeScript, Vite, Tailwind, Supabase, Cloudflare Pages.

Le brief permanent est dans [AGENTS.md](AGENTS.md) ; le dossier de construction dans [docs/dossier-mvp.md](docs/dossier-mvp.md) ; l'avancement dans [JOURNAL.md](JOURNAL.md) et [briques/](briques/).

## Lancer en local, sans aucun compte

```bash
npm install
npm run dev
```

Sans variables Supabase, l'application tourne en **mode démonstration** : une vraie base Postgres (PGlite) tourne dans le navigateur, avec les mêmes migrations et les mêmes règles d'accès que la production, et des données **fictives** (`supabase/seed.sql`). Le bandeau jaune le rappelle ; « Réinitialiser la démo » repart de zéro. En démo, la connexion par SMS affiche le code à l'écran au lieu de l'envoyer.

## Démo à partager (page privée sur claude.ai)

Même démo (PGlite, données fictives), construite pour vivre dans un cadre isolé : chemins relatifs, pas de service worker, navigation en mémoire, stockage de secours si le navigateur refuse `localStorage` ou IndexedDB (la démo repart alors des données fictives à chaque ouverture).

```bash
BASMARKET_CIBLE=artefact VITE_DATA_MODE=demo npx vite build --outDir dist-artefact
```

Le dossier `dist-artefact` (sans `_headers` ni `_redirects`) se publie tel quel comme page. Jamais en production : le build refuse cette cible hors mode démo.

## Lancer contre Supabase (préproduction)

1. Copier `.env.example` en `.env.local`.
2. Garder `VITE_DATA_MODE=supabase` et renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (clé publique « anon » du projet `basmarket-preprod`). Sans adresse ou sans clé, `npm run dev` et `npm run build` s'arrêtent avec un message, au lieu de tourner en démo sans le dire.
3. Appliquer les migrations : `npx supabase db push` (ou les coller dans l'éditeur SQL, dans l'ordre des noms de fichiers), puis `supabase/seed.sql` en préproduction seulement.
4. Régler Supabase Auth (voir plus bas).
5. `npm run dev`.

La clé secrète de Supabase ne va jamais dans ce dépôt ni dans `.env.local` (R9).

## Vérifier

```bash
npm run typecheck   # types
npm run lint        # oxlint
npm test            # Vitest : règles d'accès (PGlite), règles métier, écrans
npm run build       # build de production + service worker
```

## Déployer (Cloudflare Pages)

- Commande de build : `npm run build` ; dossier de sortie : `dist`. Le build écrit le mode choisi (`[basmarket] Build en mode …`).
- Variables : `VITE_DATA_MODE` (`supabase` ou `demo`), `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (préproduction pour les aperçus de branche, production pour la branche principale). Sur la branche de production (`main`, ou `BASMARKET_BRANCHE_PRODUCTION`), le build refuse de partir sans `VITE_DATA_MODE` explicite.
- `public/_redirects` gère les routes de l'application ; `public/_headers` les en-têtes de sécurité. Hors démo, le build retire `'wasm-unsafe-eval'` de la CSP (il ne sert qu'à PGlite) et écrit un `robots.txt` qui autorise l'indexation ; en démo, `robots.txt` l'interdit.
- En démo, la base PGlite (environ 16 Mo) n'est pas préchargée par le service worker : l'application la télécharge à la première ouverture en affichant la progression, puis la garde dans le cache du navigateur.

## Régler Supabase Auth (préproduction et production)

Réglages faits par le porteur dans le tableau de bord de Supabase (le dépôt n'y touche pas). **À vérifier en préproduction** avant toute ouverture : ils n'ont pas pu être testés contre un vrai Supabase.

- **Tant que l'interrupteur `connexion` est éteint en production**, laisser les fournisseurs Téléphone et Courriel désactivés : sinon `/auth/v1/otp` reste appelable avec la clé publique, crée des comptes et peut faire envoyer des SMS facturés.
- **Hook « Before User Created »** (Authentication → Hooks) : choisir la fonction Postgres `public.avant_creation_compte`. Elle refuse la création d'un compte quand `connexion` est éteint, et par courriel quand `connexion_courriel` est éteint. Équivalent dans `supabase/config.toml` (non versionné ici) :
  ```toml
  [auth.hook.before_user_created]
  enabled = true
  uri = "pg-functions://postgres/public/avant_creation_compte"
  ```
  Vérifier qu'un compte de l'équipe créé depuis le tableau de bord passe bien (sinon allumer `connexion` le temps de le créer).
- **CAPTCHA** (Turnstile) activé, et plafonds stricts : SMS envoyés par heure, vérifications de code par heure. L'écran attend 60 secondes avant de proposer un nouvel envoi (`DELAI_RENVOI_S` dans `Connexion.tsx`) : garder « SMS max frequency » à 60 secondes ou moins.
- **Courriel de secours** : l'écran attend un code à 6 chiffres. Mettre `{{ .Token }}` dans les modèles « Magic Link » **et** « Confirm signup » (un nouveau compte reçoit le second), sinon la personne reçoit un lien et ne peut pas saisir de code.
- **Connexions anonymes** (« Allow anonymous sign-ins ») : désactivées. Un compte anonyme aurait le rôle `authenticated`.
- **Numéros de test** (Phone → Test phone numbers) en préproduction : la doublure n'affiche plus le code face à un vrai Supabase.

## Organisation

| Dossier | Contenu |
|---|---|
| `src/data/` | Couche de données : adaptateur Supabase et doublure PGlite (R11) |
| `src/features/` | Une fonctionnalité par dossier |
| `src/i18n/locales/` | Textes de l'interface : fr, ar, en, es, zgh |
| `supabase/migrations/` | Schéma, règles d'accès, fonctions (une migration par brique) |
| `supabase/seed.sql` | Données fictives de préproduction et de démo |
| `tests/` | Tests des règles d'accès (`db/`) et des écrans (`ui/`) |
| `briques/` | Une fiche par brique, carte de propriété, file de fusion |
| `.claude/agents/` | Sous-agents : chef d'orchestre, gardien, relecteurs, responsable de version |
