import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { modeDonnees } from './config'
import type { Backend, Session } from './types'

let promesse: Promise<Backend> | null = null

/** Crée le backend une seule fois. La doublure PGlite n'est chargée qu'en mode démo. */
export function obtenirBackend(): Promise<Backend> {
  if (!promesse) {
    promesse =
      modeDonnees() === 'supabase'
        ? import('./supabase-backend').then(
            ({ SupabaseBackend }) =>
              new SupabaseBackend(
                import.meta.env.VITE_SUPABASE_URL as string,
                import.meta.env.VITE_SUPABASE_ANON_KEY as string,
              ),
          )
        : import('./demo/creer-demo').then(({ creerBackendDemo }) => creerBackendDemo())
  }
  return promesse
}

const BackendContext = createContext<Backend | null>(null)

export function BackendProvider({ backend, children }: { backend: Backend; children: ReactNode }) {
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
