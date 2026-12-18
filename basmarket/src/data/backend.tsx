import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Backend, Session } from './types'
import { viderCache } from '../lib/cacheLectures'

let promesse: Promise<Backend> | null = null

/**
 * Crée le backend une seule fois. La doublure PGlite n'est chargée qu'en mode démo.
 * `surProgression` : téléchargement de la base de démonstration (octets reçus).
 */
export function obtenirBackend(surProgression?: (p: { recu: number; total: number }) => void): Promise<Backend> {
  if (!promesse) {
    // __MODE_DEMO__ est une constante remplacée au build (vite.config.ts) :
    // la branche inutile, et ses imports, disparaissent du build.
    if (__MODE_DEMO__) {
      promesse = import('./demo/creer-demo').then(({ creerBackendDemo }) => creerBackendDemo(surProgression))
    } else {
      promesse = import('./supabase-backend').then(
        ({ SupabaseBackend }) =>
          new SupabaseBackend(
            import.meta.env.VITE_SUPABASE_URL as string,
            import.meta.env.VITE_SUPABASE_ANON_KEY as string,
          ),
      )
    }
  }
  return promesse
}

const BackendContext = createContext<Backend | null>(null)

export function BackendProvider({ backend, children }: { backend: Backend; children: ReactNode }) {
  // Déconnexion : on efface les lectures gardées sur le téléphone (téléphone partagé).
  useEffect(
    () =>
      backend.auth.surChangement((s) => {
        if (!s) viderCache()
      }),
    [backend],
  )
  return <BackendContext.Provider value={backend}>{children}</BackendContext.Provider>
}

export function useBackend(): Backend {
  const b = useContext(BackendContext)
  if (!b) throw new Error('useBackend hors de BackendProvider')
  return b
}

export function useSession(): Session | null {
  const b = useBackend()
  const [s, setS] = useState<Session | null>(() => b.auth.session())
  useEffect(() => b.auth.surChangement(setS), [b])
  return s
}
