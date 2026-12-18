import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { AuthRetryableFetchError, AuthApiError } from '@supabase/supabase-js'
import { BackendProvider } from '../../src/data/backend'
import { AuthSupabase, CLE_SESSION_SUPABASE, SupabaseBackend, erreurAuth } from '../../src/data/supabase-backend'
import { ErreurMetier, type AuthAdapter, type Backend, type Session } from '../../src/data/types'
import { Interrupteur, InterrupteursProvider, useInterrupteur } from '../../src/features/interrupteurs/Interrupteurs'
import { CompteProvider, useCompte } from '../../src/features/comptes/useCompte'
import '../../src/i18n'

// Relecture de sécurité BM-01 / BM-02 (2026-12-18) : chaque test échouait avant la correction.

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
beforeEach(() => {
  localStorage.clear()
})

type Rappel = (evenement: string, s: { user: { id: string; phone?: string } } | null) => void

/** Client Supabase minimal : signOut programmable, événements d'auth déclenchés par le test. */
function fauxClient(signOut: () => Promise<unknown>) {
  const rappels: Rappel[] = []
  const client = {
    auth: {
      onAuthStateChange: (cb: Rappel) => {
        rappels.push(cb)
        return { data: { subscription: { unsubscribe() {} } } }
      },
      signOut: vi.fn(signOut),
    },
  }
  return { client: client as unknown as SupabaseClient, emettre: (e: string, s: Parameters<Rappel>[1]) => rappels.forEach((cb) => cb(e, s)) }
}

function rangerSession(userId: string) {
  localStorage.setItem(CLE_SESSION_SUPABASE, JSON.stringify({ access_token: 'x', user: { id: userId, phone: '212600000031' } }))
}

describe('BM-02 (relecture) · se déconnecter sans réseau déconnecte quand même', () => {
  it('signOut qui ne répond jamais (réseau lent) : la personne est déconnectée tout de suite, la session effacée', async () => {
    rangerSession('u1')
    const { client } = fauxClient(() => new Promise(() => {}))
    const auth = new AuthSupabase(client, { delaiDeconnexionMs: 20 })
    expect(auth.session()?.userId).toBe('u1')
    const vus: (Session | null)[] = []
    auth.surChangement((s) => vus.push(s))
    await auth.deconnecter()
    expect(auth.session()).toBeNull()
    expect(vus).toEqual([null])
    expect(localStorage.getItem(CLE_SESSION_SUPABASE)).toBeNull()
    // Cet appareil seulement : les autres téléphones de la personne restent connectés.
    expect(client.auth.signOut).toHaveBeenCalledWith({ scope: 'local' })
  })

  it('signOut qui échoue (hors connexion) : même résultat, sans erreur', async () => {
    rangerSession('u1')
    const { client } = fauxClient(() => Promise.reject(new AuthRetryableFetchError('Failed to fetch', 0)))
    const auth = new AuthSupabase(client)
    await expect(auth.deconnecter()).resolves.toBeUndefined()
    expect(auth.session()).toBeNull()
    expect(localStorage.getItem(CLE_SESSION_SUPABASE)).toBeNull()
  })

  it('un renouvellement de jeton qui arrive après la déconnexion ne reconnecte pas', async () => {
    rangerSession('u1')
    const { client, emettre } = fauxClient(() => new Promise(() => {}))
    const auth = new AuthSupabase(client, { delaiDeconnexionMs: 10 })
    await auth.deconnecter()
    emettre('TOKEN_REFRESHED', { user: { id: 'u1' } })
    expect(auth.session()).toBeNull()
    emettre('SIGNED_IN', { user: { id: 'u2' } })
    expect(auth.session()?.userId).toBe('u2')
  })
})

describe('BM-01 (relecture) · hors connexion, la personne reste reconnue', () => {
  it('jeton expiré sans réseau : Supabase annonce « pas de session » au démarrage, la session rangée est gardée', () => {
    rangerSession('u1')
    const { client, emettre } = fauxClient(async () => ({}))
    const auth = new AuthSupabase(client)
    expect(auth.session()).toEqual({ userId: 'u1', telephone: '+212600000031', email: null })
    emettre('INITIAL_SESSION', null)
    expect(auth.session()?.userId).toBe('u1')
    // Un vrai refus du serveur (jeton révoqué) arrive en SIGNED_OUT : là, on déconnecte.
    localStorage.removeItem(CLE_SESSION_SUPABASE)
    emettre('SIGNED_OUT', null)
    expect(auth.session()).toBeNull()
  })
})

describe('BM-02 (relecture) · erreurs de Supabase Auth traduites', () => {
  it.each([
    [new AuthApiError('For security purposes, you can only request this after 42 seconds.', 429, 'over_sms_send_rate_limit'), 'trop_de_demandes', 42],
    [new AuthApiError('Token has expired or is invalid', 403, 'otp_expired'), 'code_expire', undefined],
    [new AuthApiError('Error sending sms', 500, 'sms_send_failed'), 'envoi_sms_echoue', undefined],
    [new AuthApiError('Phone signups are disabled', 400, 'phone_provider_disabled'), 'fonction_eteinte', undefined],
    [new AuthApiError('fonction_eteinte', 403, 'unexpected_failure'), 'fonction_eteinte', undefined],
    [new AuthRetryableFetchError('Failed to fetch', 0), 'hors_connexion', undefined],
    [new AuthApiError('Something else', 400, 'validation_failed'), 'telephone_invalide', undefined],
  ])('%s → %s', (erreur, code, attente) => {
    const e = erreurAuth(erreur, 'telephone_invalide')
    expect(e.code).toBe(code)
    expect(e.attenteS).toBe(attente)
  })
})

describe('BM-01 (relecture) · appels SQL : panne réseau et refus de droit', () => {
  it('une panne réseau donne hors_connexion ; un refus de droit Postgres donne acces_refuse', async () => {
    const backend = new SupabaseBackend('https://exemple-fictif.supabase.co', 'cle-publique-fictive')
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))))
    await expect(backend.rpc('lister_interrupteurs')).rejects.toMatchObject({ code: 'hors_connexion' })
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ code: '42501', message: 'permission denied for function basculer_interrupteur' }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    )
    await expect(backend.rpc('basculer_interrupteur', { p_nom: 'demo', p_allume: true })).rejects.toMatchObject({ code: 'acces_refuse' })
  })
})

/** Backend piloté par le test : interrupteurs et compte, avec panne réseau à la demande. */
function fauxBackend(session: Session | null = { userId: 'u1', telephone: '+212600000031', email: null }) {
  let courante = session
  const abonnes = new Set<(s: Session | null) => void>()
  const etat = { panne: false, appels: [] as string[] }
  const auth = {
    session: () => courante,
    surChangement: (cb: (s: Session | null) => void) => {
      abonnes.add(cb)
      return () => abonnes.delete(cb)
    },
    deconnecter: async () => {
      courante = null
      abonnes.forEach((cb) => cb(null))
    },
  } as unknown as AuthAdapter
  const backend: Backend = {
    mode: 'supabase',
    auth,
    stockage: {} as Backend['stockage'],
    rpc: async <T,>(fonction: string) => {
      etat.appels.push(fonction)
      if (etat.panne) throw new ErreurMetier('hors_connexion', 'Failed to fetch')
      if (fonction === 'lister_interrupteurs') return { connexion: true, devenir_vendeur: true } as T
      if (fonction === 'mon_compte')
        return { profil: { id: 'u1', nom_affiche: 'Leïla (fictive)', roles: ['acheteur'] }, vendeur: null, est_equipe: false } as T
      return null as T
    },
  }
  return { backend, etat }
}

function Ecrans() {
  const connexion = useInterrupteur('connexion')
  const { compte, depuisCache } = useCompte()
  return (
    <div>
      <p data-testid="connexion">{connexion ? 'ouverte' : 'fermée'}</p>
      <p data-testid="compte">{compte?.profil.nom_affiche ?? 'aucun'}</p>
      <p data-testid="source">{depuisCache ? 'cache' : 'serveur'}</p>
      <Interrupteur nom="devenir_vendeur" sinon="message">
        <p data-testid="vendre">espace vendre</p>
      </Interrupteur>
      <Interrupteur nom="devenir_vendeur">
        <p data-testid="bouton">bouton</p>
      </Interrupteur>
    </div>
  )
}

function rendreApp(backend: Backend) {
  return render(
    <BackendProvider backend={backend}>
      <CompteProvider>
        <InterrupteursProvider intervalleMs={60_000}>
          <Ecrans />
        </InterrupteursProvider>
      </CompteProvider>
    </BackendProvider>,
  )
}

describe('BM-01 (relecture) · les pages déjà vues se rouvrent hors connexion', () => {
  it('interrupteurs et compte relus du téléphone quand le réseau est coupé au rechargement', async () => {
    const { backend, etat } = fauxBackend()
    const premier = rendreApp(backend)
    await waitFor(() => expect(screen.getByTestId('compte')).toHaveTextContent('Leïla (fictive)'))
    expect(screen.getByTestId('connexion')).toHaveTextContent('ouverte')
    premier.unmount()
    // Rechargement de l'application, réseau coupé.
    etat.panne = true
    rendreApp(backend)
    expect(screen.getByTestId('connexion')).toHaveTextContent('ouverte')
    expect(screen.getByTestId('vendre')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByTestId('source')).toHaveTextContent('cache'))
    expect(screen.getByTestId('compte')).toHaveTextContent('Leïla (fictive)')
  })

  it('un seul appel à mon_compte pour toute l’application', async () => {
    const { backend, etat } = fauxBackend()
    function Trois() {
      useCompte()
      useCompte()
      return <Ecrans />
    }
    render(
      <BackendProvider backend={backend}>
        <CompteProvider>
          <Trois />
        </CompteProvider>
      </BackendProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('compte')).toHaveTextContent('Leïla (fictive)'))
    expect(etat.appels.filter((f) => f === 'mon_compte')).toHaveLength(1)
  })

  it('première visite sans réseau : un écran dit honnêtement qu’il ne sait pas, et propose de réessayer', async () => {
    const { backend, etat } = fauxBackend(null)
    etat.panne = true
    rendreApp(backend)
    await waitFor(() => expect(screen.getByTestId('interrupteurs-inconnus')).toBeInTheDocument())
    expect(screen.queryByTestId('interrupteur-eteint-devenir_vendeur')).not.toBeInTheDocument()
    expect(screen.queryByTestId('bouton')).not.toBeInTheDocument()
    etat.panne = false
    act(() => screen.getByRole('button', { name: 'Réessayer' }).click())
    await waitFor(() => expect(screen.getByTestId('vendre')).toBeInTheDocument())
  })

  it('la déconnexion efface du téléphone le compte et les interrupteurs gardés', async () => {
    const { backend } = fauxBackend()
    rendreApp(backend)
    await waitFor(() => expect(screen.getByTestId('compte')).toHaveTextContent('Leïla (fictive)'))
    expect(Object.keys(localStorage).some((k) => k.startsWith('basmarket.cache.u1|mon_compte'))).toBe(true)
    await act(() => backend.auth.deconnecter())
    await waitFor(() => expect(screen.getByTestId('compte')).toHaveTextContent('aucun'))
    expect(Object.keys(localStorage).some((k) => k.startsWith('basmarket.cache.u1|'))).toBe(false)
  })
})
