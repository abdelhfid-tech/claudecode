import { lazy, Suspense } from 'react'
import { Chargement } from '../../components/Chargement'

// La console est chargée à la demande : elle ne pèse rien sur les écrans des acheteurs.
const Console = lazy(() => import('./Console'))

/** Point d'entrée de la route /console/* (BM-03). */
export function ConsoleDifferee() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-chaux">
          <Chargement />
        </div>
      }
    >
      <Console />
    </Suspense>
  )
}
