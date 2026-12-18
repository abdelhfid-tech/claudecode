import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import i18n from '../../src/i18n'
import { BackendProvider } from '../../src/data/backend'
import type { PgliteBackend } from '../../src/data/demo/pglite-backend'
import { ErreurMetier, type RpcArgs } from '../../src/data/types'
import { InterrupteursProvider } from '../../src/features/interrupteurs/Interrupteurs'
import { routes } from '../../src/routes'
import { admin, backendDeTest, nouvelleBase, rpc, type Base } from '../aide/base'

// Relecture BM-02 (2026-12-18) : réponse perdue, double envoi, visiteur sans
// connexion ouverte, caractère refusé, suivi d'un atelier suspendu.

const ACHETEUSE = '00000000-0000-4000-8000-000000000033'
const VENDEUR_SUSPENDU = '00000000-0000-4000-8000-000000000020'

let db: Base
beforeEach(async () => {
  await i18n.changeLanguage('fr')
  db = await nouvelleBase(true)
})
afterEach(() => cleanup())

function rendreApp(backend: PgliteBackend, chemin: string) {
  const router = createMemoryRouter(routes, { initialEntries: [chemin] })
  render(
    <BackendProvider backend={backend}>
      <InterrupteursProvider intervalleMs={60_000}>
        <RouterProvider router={router} />
      </InterrupteursProvider>
    </BackendProvider>,
  )
  return router
}

async function remplirDemande(u: ReturnType<typeof userEvent.setup>, nom = 'Zellige Amrani') {
  await u.click(await screen.findByRole('button', { name: 'Devenir vendeur' }))
  await u.click(screen.getByText('Artisan'))
  await u.click(screen.getByRole('button', { name: 'Continuer' }))
  await u.type(screen.getByLabelText("Nom de l'atelier ou de la boutique"), nom)
  await u.type(screen.getByLabelText('Métier'), 'Zelligeur')
  await u.selectOptions(screen.getByLabelText('Souk ou quartier'), 'Seffarine')
  await u.click(screen.getByRole('button', { name: 'Continuer' }))
}

describe('Relecture BM-02 · demande vendeur', () => {
  it('réponse perdue : la demande est en base, l’écran montre le suivi au lieu d’une erreur', async () => {
    const u = userEvent.setup()
    const backend = backendDeTest(db)
    await backend.auth.incarner(ACHETEUSE)
    const rpcOrigine = backend.rpc.bind(backend)
    // Le serveur enregistre, puis le réseau tombe avant la réponse.
    backend.rpc = (async (fonction: string, args?: RpcArgs) => {
      const r = await rpcOrigine(fonction, args)
      if (fonction === 'demander_a_devenir_vendeur') throw new ErreurMetier('hors_connexion')
      return r
    }) as typeof backend.rpc
    rendreApp(backend, '/vendre')
    await remplirDemande(u)
    await u.click(screen.getByRole('button', { name: 'Envoyer ma demande' }))
    expect(await screen.findByTestId('statut-vendeur')).toHaveAttribute('data-statut', 'en_attente')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    const lignes = await admin(db, 'select 1 from public.vendeurs where profil_id = $1', [ACHETEUSE])
    expect(lignes).toHaveLength(1)
  })

  it('double envoi (deux onglets) : « déjà faite » mène au suivi, pas à un formulaire bloqué', async () => {
    const u = userEvent.setup()
    const backend = backendDeTest(db)
    await backend.auth.incarner(ACHETEUSE)
    rendreApp(backend, '/vendre')
    await remplirDemande(u)
    // L'autre onglet a envoyé la même demande entre-temps.
    await rpc(db, ACHETEUSE, 'demander_a_devenir_vendeur', {
      p_demande: { type: 'artisan', nom_atelier: 'Zellige Amrani', metier: 'Zelligeur', souk: 'Seffarine', modes_vente: ['en_stock'] },
    })
    await u.click(screen.getByRole('button', { name: 'Envoyer ma demande' }))
    expect(await screen.findByTestId('statut-vendeur')).toHaveAttribute('data-statut', 'en_attente')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('un caractère invisible est signalé sur le bon champ, avec le message lié', async () => {
    const u = userEvent.setup()
    const backend = backendDeTest(db)
    await backend.auth.incarner(ACHETEUSE)
    rendreApp(backend, '/vendre')
    await u.click(await screen.findByRole('button', { name: 'Devenir vendeur' }))
    await u.click(screen.getByText('Artisan'))
    await u.click(screen.getByRole('button', { name: 'Continuer' }))
    await u.type(screen.getByLabelText("Nom de l'atelier ou de la boutique"), 'Zellige Amrani')
    await u.type(screen.getByLabelText('Métier'), 'Zellig\u200beur')
    await u.selectOptions(screen.getByLabelText('Souk ou quartier'), 'Seffarine')
    await u.click(screen.getByRole('button', { name: 'Continuer' }))
    const alerte = await screen.findByRole('alert')
    expect(alerte).toHaveTextContent('caractères non permis')
    const metier = screen.getByLabelText('Métier')
    expect(metier).toHaveAttribute('aria-invalid', 'true')
    expect(metier.getAttribute('aria-describedby')).toBe(alerte.id)
    await waitFor(() => expect(metier).toHaveFocus())
    expect(screen.getByLabelText("Nom de l'atelier ou de la boutique")).not.toHaveAttribute('aria-invalid')
  })

  it('le serveur refuse aussi le caractère, et l’écran ramène au champ', async () => {
    const u = userEvent.setup()
    const backend = backendDeTest(db)
    await backend.auth.incarner(ACHETEUSE)
    const rpcOrigine = backend.rpc.bind(backend)
    // On contourne le contrôle de l'écran pour vérifier le chemin serveur.
    backend.rpc = (async (fonction: string, args?: RpcArgs) => {
      if (fonction === 'demander_a_devenir_vendeur') {
        const d = (args as { p_demande: Record<string, string> }).p_demande
        return rpcOrigine(fonction, { p_demande: { ...d, nom_atelier: 'Zellige\u202eAmrani' } })
      }
      return rpcOrigine(fonction, args)
    }) as typeof backend.rpc
    rendreApp(backend, '/vendre')
    await remplirDemande(u)
    await u.click(screen.getByRole('button', { name: 'Envoyer ma demande' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('caractères non permis')
    expect(screen.getByLabelText("Nom de l'atelier ou de la boutique")).toHaveAttribute('aria-invalid', 'true')
    expect(await admin(db, 'select 1 from public.vendeurs where profil_id = $1', [ACHETEUSE])).toHaveLength(0)
  })
})

describe('Relecture BM-02 · Vendre et suivi', () => {
  it('visiteur, devenir_vendeur allumé, connexion éteinte : une explication au lieu d’un écran sans action', async () => {
    await admin(db, `update public.interrupteurs set allume = false where nom = 'connexion'`)
    rendreApp(backendDeTest(db), '/vendre')
    expect(await screen.findByTestId('connexion-bientot')).toHaveTextContent("La connexion n'est pas encore ouverte")
    expect(screen.queryByRole('link', { name: 'Se connecter pour commencer' })).not.toBeInTheDocument()
  })

  it('devenir_vendeur éteint : le suivi d’un atelier existant reste visible', async () => {
    await admin(db, `update public.interrupteurs set allume = false where nom = 'devenir_vendeur'`)
    const backend = backendDeTest(db)
    await backend.auth.incarner(VENDEUR_SUSPENDU)
    rendreApp(backend, '/vendre')
    expect(await screen.findByTestId('statut-vendeur')).toHaveAttribute('data-statut', 'suspendu')
  })

  it('atelier suspendu après vérification : l’étape de vérification reste franchie', async () => {
    const backend = backendDeTest(db)
    await backend.auth.incarner(VENDEUR_SUSPENDU)
    rendreApp(backend, '/vendre')
    const etapes = await screen.findByRole('list', { name: 'Étapes' })
    const items = within(etapes).getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('étape franchie')
    expect(items[1]).toHaveTextContent("Vérification par l'équipe · étape franchie")
    expect(items[2]).not.toHaveTextContent('étape franchie')
  })
})
