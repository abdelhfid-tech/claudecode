import { render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { ReactNode } from 'react'
import { BackendProvider } from '../../src/data/backend'
import type { Backend } from '../../src/data/types'
import { InterrupteursProvider } from '../../src/features/interrupteurs/Interrupteurs'
import '../../src/i18n'

/** Rend un écran avec le backend de test, les interrupteurs et un routeur en mémoire. */
export function rendre(ui: ReactNode, { backend, chemin = '/', motif = '*' }: { backend: Backend; chemin?: string; motif?: string }) {
  return render(
    <BackendProvider backend={backend}>
      <InterrupteursProvider intervalleMs={60_000}>
        <MemoryRouter initialEntries={[chemin]}>
          <Routes>
            <Route path={motif} element={ui} />
          </Routes>
        </MemoryRouter>
      </InterrupteursProvider>
    </BackendProvider>,
  )
}
