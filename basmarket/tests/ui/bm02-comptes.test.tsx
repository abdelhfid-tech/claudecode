import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import i18n from '../../src/i18n'
import { BackendProvider } from '../../src/data/backend'
import type { PgliteBackend } from '../../src/data/demo/pglite-backend'
import { InterrupteursProvider } from '../../src/features/interrupteurs/Interrupteurs'
import { routes } from '../../src/routes'
import { admin, backendDeTest, nouvelleBase, type Base } from '../aide/base'

afterEach(async () => {
  cleanup()
  // « Mon compte » applique la langue préférée enregistrée : on revient au français.
  await i18n.changeLanguage('fr')
})

const ADMIN = '00000000-0000-4000-8000-0000000000a1'
const ACHETEUSE = '00000000-0000-4000-8000-000000000033'
const ACHETEUR_MEHDI = '00000000-0000-4000-8000-000000000032'
const VENDEUR_SUSPENDU = '00000000-0000-4000-8000-000000000020'
const VENDEUR_EN_ATTENTE = '00000000-0000-4000-8000-000000000016'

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

let db: Base
let telephonesVendeurs: string[]

beforeAll(async () => {
  await i18n.changeLanguage('fr')
  db = await nouvelleBase(true)
  telephonesVendeurs = (
    await admin<{ telephone: string }>(
      db,
      'select p.telephone from public.profils p join public.vendeurs v on v.profil_id = p.id',
    )
  ).map((t) => t.telephone)
})

function sansTelephoneDeVendeur() {
  const texte = document.body.textContent ?? ''
  const html = document.body.innerHTML
  for (const t of telephonesVendeurs) {
    const chiffres = t.slice(4) // 6000000xx
    for (const forme of [t, t.slice(1), `0${chiffres}`, `+212 ${chiffres[0]} ${chiffres.slice(1, 3)} ${chiffres.slice(3, 5)} ${chiffres.slice(5, 7)} ${chiffres.slice(7, 9)}`]) {
      expect(texte).not.toContain(forme)
      expect(html).not.toContain(forme)
    }
  }
}

describe('BM-02 · connexion', () => {
  it("En préproduction, tu te connectes avec un numéro fictif (la doublure affiche le code au lieu d'envoyer un SMS)", async () => {
    const u = userEvent.setup()
    const backend = backendDeTest(db)
    const router = rendreApp(backend, '/connexion')
    // L'indicatif +212 est proposé par défaut.
    expect(await screen.findByLabelText('Indicatif du pays')).toHaveValue('+212')
    await u.type(screen.getByLabelText('Votre numéro de téléphone'), '06 00 00 00 31')
    await u.click(screen.getByRole('button', { name: 'Recevoir mon code' }))
    const encart = await screen.findByTestId('code-affiche')
    expect(encart).toHaveTextContent(/aucun SMS n'est envoyé/)
    expect(encart.textContent).toMatch(/\d{6}/)
    await u.click(within(encart).getByRole('button', { name: 'Remplir' }))
    await u.click(screen.getByRole('button', { name: 'Se connecter' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/compte'))
    expect(backend.auth.session()?.userId).toBe('00000000-0000-4000-8000-000000000031')
    expect(await screen.findByRole('heading', { name: 'Leïla Benali' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Mon compte' })).toBeInTheDocument()
  })

  it('un code faux est refusé', async () => {
    const u = userEvent.setup()
    rendreApp(backendDeTest(db), '/connexion')
    await u.type(await screen.findByLabelText('Votre numéro de téléphone'), '612345678')
    await u.click(screen.getByRole('button', { name: 'Recevoir mon code' }))
    await screen.findByTestId('code-affiche')
    await u.type(screen.getByLabelText('Code à 6 chiffres'), '000000')
    const code = screen.getByTestId('code-affiche').textContent!.match(/\d{6}/)![0]
    if (code === '000000') return
    await u.click(screen.getByRole('button', { name: 'Se connecter' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Code incorrect.')
  })

  it('un numéro invalide est signalé avant tout envoi', async () => {
    const u = userEvent.setup()
    rendreApp(backendDeTest(db), '/connexion')
    await u.type(await screen.findByLabelText('Votre numéro de téléphone'), '12')
    await u.click(screen.getByRole('button', { name: 'Recevoir mon code' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ce numéro de téléphone ne semble pas valide.')
    expect(screen.queryByTestId('code-affiche')).not.toBeInTheDocument()
  })

  it('le courriel sert de secours', async () => {
    const u = userEvent.setup()
    const backend = backendDeTest(db)
    rendreApp(backend, '/connexion')
    await u.click(await screen.findByRole('button', { name: 'Pas de téléphone ? Recevoir un code par courriel' }))
    await u.type(screen.getByLabelText('Votre adresse courriel'), 'Visiteur.Fictif@exemple.ma')
    await u.click(screen.getByRole('button', { name: 'Recevoir mon code' }))
    await u.click(within(await screen.findByTestId('code-affiche')).getByRole('button', { name: 'Remplir' }))
    await u.click(screen.getByRole('button', { name: 'Se connecter' }))
    await waitFor(() => expect(backend.auth.session()?.email).toBe('visiteur.fictif@exemple.ma'))
  })

  it("l'en-tête propose « Connexion » à un visiteur, puis la pastille du compte, et la déconnexion ramène à la médina", async () => {
    const u = userEvent.setup()
    const backend = backendDeTest(db)
    const router = rendreApp(backend, '/')
    expect(await screen.findByRole('link', { name: 'Connexion' })).toHaveAttribute('href', '/connexion?retour=%2F')
    await act(() => backend.auth.incarner(ACHETEUSE))
    await u.click(await screen.findByRole('link', { name: 'Mon compte' }))
    await u.click(await screen.findByRole('button', { name: 'Se déconnecter' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(backend.auth.session()).toBeNull()
  })
})

describe('BM-02 · comptes fictifs (démo)', () => {
  it('le sélecteur incarne un compte en un geste, sans montrer de numéro', async () => {
    const u = userEvent.setup()
    const backend = backendDeTest(db)
    const router = rendreApp(backend, '/connexion')
    const selecteur = await screen.findByTestId('comptes-fictifs')
    expect(within(selecteur).getByText('Équipe BASMA HOME')).toBeInTheDocument()
    expect(within(selecteur).getByText('BASMA HOME')).toBeInTheDocument()
    sansTelephoneDeVendeur()
    await u.click(within(selecteur).getByRole('button', { name: /Salma Alaoui/ }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/compte'))
    expect(backend.auth.session()?.userId).toBe(ADMIN)
    expect(await screen.findByText('Administrateur')).toBeInTheDocument()
  })
})

describe('BM-02 · Un compte fictif demande à devenir vendeur et reste « en attente »', () => {
  it('parcours complet dans l’onglet Vendre', async () => {
    const u = userEvent.setup()
    const backend = backendDeTest(db)
    await backend.auth.incarner(ACHETEUR_MEHDI)
    rendreApp(backend, '/vendre')
    await u.click(await screen.findByRole('button', { name: 'Devenir vendeur' }))
    // 1. Type
    await u.click(screen.getByText('Artisan'))
    await u.click(screen.getByRole('button', { name: 'Continuer' }))
    // 2. Atelier : le métier et le souk sont demandés
    await u.type(screen.getByLabelText("Nom de l'atelier ou de la boutique"), 'Zellige Amrani')
    await u.click(screen.getByRole('button', { name: 'Continuer' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Indiquez votre métier.')
    await u.type(screen.getByLabelText('Métier'), 'Zelligeur')
    await u.selectOptions(screen.getByLabelText('Souk ou quartier'), 'Seffarine')
    await u.click(screen.getByRole('button', { name: 'Continuer' }))
    // 3. Vérifier et envoyer
    expect(await screen.findByText('Zellige Amrani')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Envoyer ma demande' }))
    const statut = await screen.findByTestId('statut-vendeur')
    expect(statut).toHaveAttribute('data-statut', 'en_attente')
    expect(screen.getByText("Tant que votre atelier n'est pas vérifié, vous ne pouvez rien publier.")).toBeInTheDocument()
    const [v] = await admin<{ statut: string; souk: string; type: string }>(
      db,
      'select statut, souk, type from public.vendeurs where profil_id = $1',
      [ACHETEUR_MEHDI],
    )
    expect(v).toEqual({ statut: 'en_attente', souk: 'Seffarine', type: 'artisan' })
  })

  it('un visiteur est invité à se connecter avant de commencer', async () => {
    rendreApp(backendDeTest(db), '/vendre')
    expect(await screen.findByRole('link', { name: 'Se connecter pour commencer' })).toHaveAttribute('href', '/connexion?retour=/vendre')
  })

  it('un atelier en attente peut modifier sa demande', async () => {
    const u = userEvent.setup()
    const backend = backendDeTest(db)
    await backend.auth.incarner(VENDEUR_EN_ATTENTE)
    rendreApp(backend, '/vendre')
    await u.click(await screen.findByRole('button', { name: 'Modifier ma demande' }))
    const nom = screen.getByLabelText("Nom de l'atelier ou de la boutique")
    expect(nom).toHaveValue('Babouches Fassi')
    expect(screen.getByLabelText('Souk ou quartier')).toHaveValue('Aïn Allou')
  })

  it('un atelier suspendu voit le motif et ne peut rien publier', async () => {
    const backend = backendDeTest(db)
    await backend.auth.incarner(VENDEUR_SUSPENDU)
    rendreApp(backend, '/vendre')
    expect(await screen.findByTestId('statut-vendeur')).toHaveAttribute('data-statut', 'suspendu')
    expect(screen.getByText(/Pièces non conformes/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Modifier ma demande' })).not.toBeInTheDocument()
  })
})

describe('BM-02 · Aucun numéro de téléphone de vendeur n’apparaît dans l’application côté acheteur', () => {
  it.each(['/', '/vendre', '/compte', '/couffin', '/commandes'])('écran %s, acheteuse connectée', async (chemin) => {
    const backend = backendDeTest(db)
    await backend.auth.incarner(ACHETEUSE)
    rendreApp(backend, chemin)
    await screen.findByRole('link', { name: 'Mon compte' })
    if (chemin === '/compte') await screen.findByRole('heading', { name: 'Sophie Martin' })
    sansTelephoneDeVendeur()
  })

  it('le compte d’une acheteuse ne montre que son propre numéro', async () => {
    const backend = backendDeTest(db)
    await backend.auth.incarner(ACHETEUSE)
    rendreApp(backend, '/compte')
    expect(await screen.findByText('+212 6 00 00 00 33')).toBeInTheDocument()
    sansTelephoneDeVendeur()
  })
})

describe('BM-02 · mon compte', () => {
  it('modifier son nom et sa langue préférée', async () => {
    const u = userEvent.setup()
    const backend = backendDeTest(db)
    await backend.auth.incarner('00000000-0000-4000-8000-000000000034')
    rendreApp(backend, '/compte')
    const champ = await screen.findByLabelText('Votre nom')
    await u.clear(champ)
    await u.type(champ, 'Carlos R.')
    await u.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByRole('heading', { name: 'Carlos R.' })).toBeInTheDocument()
    const [p] = await admin<{ nom_affiche: string }>(db, `select nom_affiche from public.profils where id = '00000000-0000-4000-8000-000000000034'`)
    expect(p.nom_affiche).toBe('Carlos R.')
    // Sa langue préférée (espagnol) est appliquée à l'interface.
    expect(i18n.language).toBe('es')
  })
})

describe('BM-02 · interrupteurs éteints', () => {
  it('sans interrupteur, ni connexion dans l’en-tête, ni parcours vendeur', async () => {
    const vierge = await nouvelleBase()
    rendreApp(backendDeTest(vierge), '/vendre')
    expect(await screen.findByText('Bientôt : devenez vendeur et montrez votre atelier.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Connexion' })).not.toBeInTheDocument()
    cleanup()
    rendreApp(backendDeTest(vierge), '/connexion')
    expect(await screen.findByTestId('interrupteur-eteint-connexion')).toBeInTheDocument()
  })
})
