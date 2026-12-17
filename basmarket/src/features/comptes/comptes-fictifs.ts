import type { Backend } from '../../data/types'
import type { CompteFictif, PgliteBackend } from '../../data/demo/pglite-backend'

/**
 * Comptes fictifs du seed. MODE DÉMO UNIQUEMENT : la doublure les fournit
 * (PgliteBackend.comptesFictifs) ; avec Supabase, la liste est vide.
 */
export type { CompteFictif }

export function estDemo(backend: Backend): backend is PgliteBackend {
  return backend.mode === 'demo' && 'comptesFictifs' in backend
}

export async function listerComptesFictifs(backend: Backend): Promise<CompteFictif[]> {
  if (!estDemo(backend)) return []
  return backend.comptesFictifs()
}
