export type ModeDonnees = 'demo' | 'supabase'

export function modeDonnees(): ModeDonnees {
  const explicite = import.meta.env.VITE_DATA_MODE as string | undefined
  if (explicite === 'demo' || explicite === 'supabase') return explicite
  return import.meta.env.VITE_SUPABASE_URL ? 'supabase' : 'demo'
}
