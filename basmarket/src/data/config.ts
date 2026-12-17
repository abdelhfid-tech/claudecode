export type ModeDonnees = 'demo' | 'supabase'

/** Mode choisi au build (voir vite.config.ts) : démo (doublure PGlite) ou Supabase. */
export function modeDonnees(): ModeDonnees {
  return __MODE_DEMO__ ? 'demo' : 'supabase'
}
