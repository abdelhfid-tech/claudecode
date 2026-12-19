import { RouterProvider, createBrowserRouter, createMemoryRouter } from 'react-router-dom'
import { useMemo } from 'react'
import { BackendProvider } from './data/backend'
import type { Backend } from './data/types'
import { CompteProvider } from './features/comptes/useCompte'
import { InterrupteursProvider } from './features/interrupteurs/Interrupteurs'
import { routes } from './routes'

export default function App({ backend }: { backend: Backend }) {
  // Build « artefact » (vite.config.ts) : la page vit dans un cadre isolé dont
  // l'adresse n'est pas la nôtre ; la navigation reste donc en mémoire.
  const router = useMemo(() => (__CIBLE_ARTEFACT__ ? createMemoryRouter(routes) : createBrowserRouter(routes)), [])
  return (
    <BackendProvider backend={backend}>
      <CompteProvider>
        <InterrupteursProvider>
          <RouterProvider router={router} />
        </InterrupteursProvider>
      </CompteProvider>
    </BackendProvider>
  )
}
