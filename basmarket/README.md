# Basmarket · La médina dans votre poche

Place de marché web et mobile de BASMA HOME SARL (Fès). Application web installable (PWA) : React, TypeScript, Vite, Tailwind, Supabase, Cloudflare Pages.

Le brief permanent est dans [AGENTS.md](AGENTS.md) ; le dossier de construction dans [docs/dossier-mvp.md](docs/dossier-mvp.md) ; l'avancement dans [JOURNAL.md](JOURNAL.md) et [briques/](briques/).

## Lancer en local, sans aucun compte

```bash
npm install
npm run dev
```

Sans variables Supabase, l'application tourne en **mode démonstration** : une vraie base Postgres (PGlite) tourne dans le navigateur, avec les mêmes migrations et les mêmes règles d'accès que la production, et des données **fictives** (`supabase/seed.sql`). Le bandeau jaune le rappelle ; « Réinitialiser la démo » repart de zéro. En démo, la connexion par SMS affiche le code à l'écran au lieu de l'envoyer.

## Lancer contre Supabase (préproduction)

1. Copier `.env.example` en `.env.local`.
2. Renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (clé publique « anon » du projet `basmarket-preprod`).
3. Appliquer les migrations : `npx supabase db push` (ou les coller dans l'éditeur SQL, dans l'ordre des noms de fichiers), puis `supabase/seed.sql` en préproduction seulement.
4. `npm run dev`.

La clé secrète de Supabase ne va jamais dans ce dépôt ni dans `.env.local` (R9).

## Vérifier

```bash
npm run typecheck   # types
npm run lint        # oxlint
npm test            # Vitest : règles d'accès (PGlite), règles métier, écrans
npm run build       # build de production + service worker
```

## Déployer (Cloudflare Pages)

- Commande de build : `npm run build` ; dossier de sortie : `dist`.
- Variables : `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (préproduction pour les aperçus de branche, production pour la branche principale).
- `public/_redirects` gère les routes de l'application ; `public/_headers` les en-têtes de sécurité.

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
