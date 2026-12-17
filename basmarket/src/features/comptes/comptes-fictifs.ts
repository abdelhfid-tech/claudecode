import type { Backend } from '../../data/types'
import type { PgliteBackend } from '../../data/demo/pglite-backend'

/**
 * Comptes fictifs du seed (UUID 00000000-0000-4000-8000-…), lus directement
 * dans la base de la doublure. MODE DÉMO UNIQUEMENT : n'existe pas avec Supabase.
 */
export interface CompteFictif {
  id: string
  nom_affiche: string
  roles: string[]
  nom_atelier: string | null
  statut: string | null
  groupe: 'equipe' | 'vendeurs' | 'acheteurs'
}

export function estDemo(backend: Backend): backend is PgliteBackend {
  return backend.mode === 'demo' && 'db' in backend
}

export async function listerComptesFictifs(backend: Backend): Promise<CompteFictif[]> {
  if (!estDemo(backend)) return []
  const r = await backend.db.query<Omit<CompteFictif, 'groupe'>>(
    `select p.id, p.nom_affiche, p.roles, v.nom_atelier, v.statut
       from public.profils p left join public.vendeurs v on v.profil_id = p.id
      where p.id::text like '00000000-0000-4000-8000-%'
      order by p.id`,
  )
  return r.rows.map((c) => ({
    ...c,
    groupe: c.roles.some((x) => ['administrateur', 'moderateur', 'coursier'].includes(x))
      ? 'equipe'
      : c.nom_atelier
        ? 'vendeurs'
        : 'acheteurs',
  }))
}
