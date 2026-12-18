import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { useMemo } from 'react'
import { BackendProvider } from './data/backend'
import type { Backend } from './data/types'
import { CompteProvider } from './features/comptes/useCompte'
import { InterrupteursProvider } from './features/interrupteurs/Interrupteurs'
import { routes } from './routes'

export default function App({ backend }: { backend: Backend }) {
  const router = useMemo(() => createBrowserRouter(routes), [])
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
