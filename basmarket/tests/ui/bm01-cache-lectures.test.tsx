import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { BackendProvider } from '../../src/data/backend'
import { ErreurMetier, type AuthAdapter, type Backend, type Session } from '../../src/data/types'
import { useRpc } from '../../src/lib/useRpc'
import { viderCache } from '../../src/lib/cacheLectures'

afterEach(cleanup)
beforeEach(() => {
  localStorage.clear()
})

/** Backend minimal piloté par le test : réponse ou panne à la demande. */
function faux() {
  let session: Session | null = { userId: 'u1', telephone: null, email: null }
  const abonnes = new Set<(s: Session | null) => void>()
  const etat = { panne: false as false | 'reseau' | 'refus', valeur: 'pièces du jour' }
  const auth = {
    session: () => session,
    surChangement: (cb: (s: Session | null) => void) => {
      abonnes.add(cb)
      return () => abonnes.delete(cb)
    },
    deconnecter: async () => {
      session = null
      abonnes.forEach((cb) => cb(null))
    },
  } as unknown as AuthAdapter
  const backend: Backend = {
    mode: 'demo',
    auth,
    stockage: {} as Backend['stockage'],
    rpc: async <T,>() => {
      if (etat.panne === 'reseau') throw new ErreurMetier('erreur_inconnue', 'TypeError: Failed to fetch')
      if (etat.panne === 'refus') throw new ErreurMetier('acces_refuse')
      return etat.valeur as T
    },
  }
  return { backend, etat }
}

function Ecran({ cache = true }: { cache?: boolean }) {
  const { donnees, erreur, depuisCache, recharger } = useRpc<string>('lister_pieces', { p_souk: 'Seffarine' }, { cache })
  return (
    <div>
      <p data-testid="donnees">{donnees ?? 'rien'}</p>
      <p data-testid="source">{depuisCache ? 'cache' : 'serveur'}</p>
      <p data-testid="erreur">{erreur?.code ?? 'aucune'}</p>
      <button type="button" onClick={() => void recharger()}>
        recharger
      </button>
    </div>
  )
}

describe('BM-01 · lectures gardées sur le téléphone (hors connexion)', () => {
  it('un écran déjà vu reste lisible quand le réseau coupe', async () => {
    const { backend, etat } = faux()
    render(<BackendProvider backend={backend}><Ecran /></BackendProvider>)
    await waitFor(() => expect(screen.getByTestId('donnees')).toHaveTextContent('pièces du jour'))
    etat.panne = 'reseau'
    act(() => screen.getByText('recharger').click())
    await waitFor(() => expect(screen.getByTestId('source')).toHaveTextContent('cache'))
    expect(screen.getByTestId('donnees')).toHaveTextContent('pièces du jour')
    expect(screen.getByTestId('erreur')).toHaveTextContent('aucune')
  })

  it("au retour sur l'écran, les données s'affichent tout de suite, avant la réponse du serveur", async () => {
    const { backend } = faux()
    const premier = render(<BackendProvider backend={backend}><Ecran /></BackendProvider>)
    await waitFor(() => expect(screen.getByTestId('donnees')).toHaveTextContent('pièces du jour'))
    premier.unmount()
    render(<BackendProvider backend={backend}><Ecran /></BackendProvider>)
    expect(screen.getByTestId('donnees')).toHaveTextContent('pièces du jour')
  })

  it('un refus du serveur ne se cache jamais derrière une ancienne réponse', async () => {
    const { backend, etat } = faux()
    render(<BackendProvider backend={backend}><Ecran /></BackendProvider>)
    await waitFor(() => expect(screen.getByTestId('donnees')).toHaveTextContent('pièces du jour'))
    etat.panne = 'refus'
    act(() => screen.getByText('recharger').click())
    await waitFor(() => expect(screen.getByTestId('erreur')).toHaveTextContent('acces_refuse'))
  })

  it('la déconnexion efface tout ce qui était gardé', async () => {
    const { backend } = faux()
    render(<BackendProvider backend={backend}><Ecran /></BackendProvider>)
    await waitFor(() => expect(screen.getByTestId('donnees')).toHaveTextContent('pièces du jour'))
    const deU1 = () => Object.keys(localStorage).some((k) => k.startsWith('basmarket.cache.u1|'))
    expect(deU1()).toBe(true)
    await act(() => backend.auth.deconnecter())
    expect(deU1()).toBe(false)
  })

  it('avec { cache: false }, rien ne reste sur le téléphone', async () => {
    viderCache()
    const { backend } = faux()
    render(<BackendProvider backend={backend}><Ecran cache={false} /></BackendProvider>)
    await waitFor(() => expect(screen.getByTestId('donnees')).toHaveTextContent('pièces du jour'))
    expect(Object.keys(localStorage).some((k) => k.startsWith('basmarket.cache.'))).toBe(false)
  })
})
