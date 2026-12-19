import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { cleanup, configure, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import i18n from '../../src/i18n'
import ar from '../../src/i18n/locales/ar.json'
import fr from '../../src/i18n/locales/fr.json'
import { BackendProvider } from '../../src/data/backend'
import type { PgliteBackend } from '../../src/data/demo/pglite-backend'
import { InterrupteursProvider } from '../../src/features/interrupteurs/Interrupteurs'
import { idPiece } from '../../src/features/pieces/fictives'
import { deposerPhotosFictives } from '../../src/features/pieces/photos-demo'
import { routes } from '../../src/routes'
import { admin, backendDeTest, nouvelleBase, type Base } from '../aide/base'

// Corrections de relecture de BM-04 côté écrans : chaque essai échouait avant elles.
configure({ asyncUtilTimeout: 8000 })

afterEach(async () => {
  cleanup()
  localStorage.clear()
  await i18n.changeLanguage('fr')
})

const P = idPiece
const id = (fin: string) => `00000000-0000-4000-8000-${fin.padStart(12, '0')}`
const ADMIN = id('a1') // Salma : a préparé et envoyé les pièces du seed
const MODERATEUR = id('a2') // Karim
const BAZAR_ATTARINE = id('1017') // commerçant : ses pièces attendent encore la relecture
const BASMA = id('1018') // commerçant

let db: Base

beforeAll(async () => {
  await i18n.changeLanguage('fr')
  db = await nouvelleBase(true)
  await deposerPhotosFictives(db)
})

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

async function enTantQue(base: Base, qui: string | null) {
  const backend = backendDeTest(base)
  if (qui) await backend.auth.incarner(qui)
  return backend
}

function norm(s: string): string {
  return s.replace(/[\s\u00a0\u202f]+/g, ' ').trim()
}
function texte(el: Element | null): string {
  return norm(el?.textContent ?? '')
}
/** La valeur d'une ligne de « Caractéristiques » (dt → dd). */
function caracteristique(terme: string): string | null {
  const dt = within(screen.getByTestId('caracteristiques'))
    .queryAllByText(terme)
    .find((e) => e.tagName === 'DT')
  return dt ? texte(dt.nextElementSibling) : null
}
async function taper(u: ReturnType<typeof userEvent.setup>, champ: HTMLElement, valeur: string) {
  await u.clear(champ)
  if (valeur) await u.type(champ, valeur)
}

describe('BM-04 relecture · vitrine', () => {
  it('une pièce retirée entre deux visites : « introuvable », pas la fiche gardée en cache', async () => {
    const base = await nouvelleBase(true)
    rendreApp(await enTantQue(base, null), `/piece/${P(1)}`)
    expect(await screen.findByTestId('titre-piece')).toBeInTheDocument()
    cleanup()
    await admin(base, `update public.pieces set statut = 'retiree', retiree_le = now() where id = $1`, [P(1)])
    rendreApp(await enTantQue(base, null), `/piece/${P(1)}`)
    expect(await screen.findByRole('heading', { name: fr.pieces.fiche.introuvable })).toBeInTheDocument()
    expect(screen.queryByTestId('titre-piece')).not.toBeInTheDocument()
    expect(screen.queryByTestId('prix-piece')).not.toBeInTheDocument()

    // Même chose pour la page d'un atelier suspendu entre deux visites.
    cleanup()
    rendreApp(await enTantQue(base, null), `/atelier/${BASMA}`)
    expect(await screen.findByTestId('page-atelier')).toBeInTheDocument()
    cleanup()
    await admin(base, `update public.vendeurs set statut = 'suspendu' where id = $1`, [BASMA])
    rendreApp(await enTantQue(base, null), `/atelier/${BASMA}`)
    expect(await screen.findByRole('heading', { name: fr.pieces.atelier.introuvable })).toBeInTheDocument()
    expect(screen.queryByTestId('page-atelier')).not.toBeInTheDocument()
  })

  it('une pièce épuisée se distingue de « Prête à partir » (couleur neutre, autre icône)', async () => {
    const base = await nouvelleBase(true)
    await admin(base, `update public.pieces set stock = 0 where id = $1`, [P(4)])
    rendreApp(await enTantQue(base, null), `/piece/${P(4)}`)
    const mode = await screen.findByTestId('mode-vente')
    expect(texte(mode)).toContain(fr.pieces.fiche.epuisee)
    expect(texte(mode)).toContain('⏳')
    expect(mode).toHaveAttribute('data-disponible', 'false')
    expect(mode.className).toContain('bg-bois/10')
    expect(mode.className).not.toContain('zellige')
    cleanup()
    rendreApp(await enTantQue(base, null), `/piece/${P(5)}`)
    const enStock = await screen.findByTestId('mode-vente')
    expect(texte(enStock)).toContain(fr.pieces.fiche.en_stock)
    expect(enStock.className).toContain('bg-zellige/10')
  })

  it('fiche d’une boutique : les mentions disent « la boutique », pas « l’atelier » ; usage alimentaire déclaré', async () => {
    rendreApp(await enTantQue(db, null), `/piece/${P(26)}`)
    expect(texte(await screen.findByTestId('mention-texte'))).toBe(norm(fr.pieces.fiche.redige_ia_boutique))
    expect(within(screen.getByTestId('bloc-atelier')).getByRole('link', { name: new RegExp(fr.pieces.atelier.voir_boutique) })).toBeInTheDocument()
    cleanup()

    rendreApp(await enTantQue(db, null), `/piece/${P(25)}`)
    await screen.findByTestId('titre-piece')
    expect(caracteristique(fr.pieces.fiche.usage)).toBe(norm(fr.pieces.fiche.contact_alimentaire_boutique))
    expect(caracteristique(fr.pieces.fiche.fragile)).toBe('Oui')
    expect(texte(screen.getByTestId('matieres'))).toBe('Laiton et verre')
    cleanup()

    // Un atelier : « déclaré par l'atelier », et aucune promesse d'emballage.
    rendreApp(await enTantQue(db, null), `/piece/${P(13)}`)
    await screen.findByTestId('titre-piece')
    expect(caracteristique(fr.pieces.fiche.usage)).toBe(norm(fr.pieces.fiche.contact_alimentaire))
    expect(fr.pieces.fiche.contact_alimentaire).toMatch(/déclaré/)
    expect(caracteristique(fr.pieces.fiche.fragile)).toBe(fr.pieces.fiche.fragile_oui)
    expect(within(screen.getByTestId('bloc-atelier')).getByRole('link', { name: new RegExp(fr.pieces.atelier.voir) })).toBeInTheDocument()
    cleanup()

    // Un particulier : « Voir ses autres objets ».
    rendreApp(await enTantQue(db, null), `/piece/${P(28)}`)
    await screen.findByTestId('titre-piece')
    expect(within(screen.getByTestId('bloc-atelier')).getByRole('link', { name: new RegExp(fr.pieces.atelier.voir_particulier) })).toBeInTheDocument()
  })

  it('une boutique sans pièce en vitrine : le titre de section n’invite pas à commander', async () => {
    rendreApp(await enTantQue(db, null), `/atelier/${BAZAR_ATTARINE}`)
    const titre = await screen.findByRole('heading', { level: 2, name: fr.pieces.atelier.ses_pieces })
    expect(titre).toHaveAttribute('id', 'titre-pieces-atelier')
    expect(screen.queryByText(fr.pieces.atelier.commander.boutique)).not.toBeInTheDocument()
    expect(screen.getByText(fr.pieces.atelier.aucune_piece)).toBeInTheDocument()
    cleanup()
    // Avec des pièces, « Commander à cette boutique » reste le titre.
    rendreApp(await enTantQue(db, null), `/atelier/${BASMA}`)
    expect(await screen.findByRole('heading', { level: 2, name: fr.pieces.atelier.commander.boutique })).toBeInTheDocument()
  })

  it('carte de la Médina : le souk a sa ligne à lui (il ne disparaît plus derrière « … »)', async () => {
    rendreApp(await enTantQue(db, null), '/')
    const cartes = await screen.findAllByTestId('carte-piece')
    const carte = cartes.find((c) => c.getAttribute('data-piece') === P(1))!
    expect(texte(within(carte).getByTestId('carte-atelier'))).toBe('Dinanderie Benjelloun')
    expect(texte(within(carte).getByTestId('carte-souk'))).toBe('Seffarine')
    expect(within(carte).getByTestId('carte-atelier').className).not.toContain('truncate')
  })

  it('en arabe, la marque s’écrit « بازماركت » dans les mentions de la vitrine', async () => {
    expect(JSON.stringify(ar.pieces)).not.toContain('Basmarket')
    expect(ar.pieces.fiche.traduit.equipe).toContain(ar.app.nom)
    expect(ar.pieces.atelier.depuis).toContain(ar.app.nom)
  })
})

describe('BM-04 relecture · console', () => {
  it('quatre yeux : qui a modifié la pièce depuis son envoi en relecture ne peut plus la publier, seulement la renvoyer', async () => {
    const base = await nouvelleBase(true)
    await deposerPhotosFictives(base)
    const u = userEvent.setup()
    rendreApp(await enTantQue(base, MODERATEUR), `/console/pieces/${P(22)}`)
    expect(await screen.findByTestId('relire-publier')).toBeInTheDocument()
    // « Retirer » n'est pas proposé pour une pièce qui attend sa relecture.
    expect(screen.queryByRole('button', { name: fr.pieces.console.vitrine.retirer })).not.toBeInTheDocument()

    // Karim corrige le prix (accord de l'atelier exigé : la pièce est en relecture).
    const prix = screen.getByLabelText(fr.pieces.console.champs.prix)
    await taper(u, prix, '390')
    await u.click(screen.getByRole('button', { name: fr.pieces.console.fiche.enregistrer }))
    const accord = await screen.findByLabelText(fr.pieces.console.accord.label_requis)
    await waitFor(() => expect(accord).toHaveAttribute('aria-invalid', 'true'))
    await taper(u, accord, 'Nouveau prix accepté par le bazar au téléphone (accord fictif).')
    await u.click(screen.getByRole('button', { name: fr.pieces.console.fiche.enregistrer }))
    expect(await screen.findByText(norm(fr.pieces.console.fiche.enregistree))).toBeInTheDocument()

    // Il a changé la pièce : il ne la publie plus, il peut la renvoyer.
    expect(texte(await screen.findByTestId('quatre-yeux'))).toBe(norm(fr.pieces.console.vitrine.quatre_yeux_modifiee))
    expect(screen.queryByTestId('relire-publier')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: fr.pieces.console.vitrine.renvoyer })).toBeInTheDocument()
    // L'historique garde l'ancien et le nouveau prix, et l'accord.
    const valeurs = await screen.findByTestId('valeurs-changees')
    expect(texte(valeurs)).toContain(`${fr.pieces.console.historique.champs.prix_centimes} :`)
    expect(texte(valeurs)).toMatch(/→ 390/)
    expect(texte(valeurs)).toContain('Nouveau prix accepté par le bazar')
  })

  it('pièce épuisée, vitrine éteinte : la console dit ce que voit l’acheteur', async () => {
    const base = await nouvelleBase(true)
    await admin(base, `update public.pieces set stock = 0 where id = $1`, [P(4)])
    rendreApp(await enTantQue(base, ADMIN), `/console/pieces/${P(4)}`)
    expect(texte(await screen.findByTestId('explication-vitrine'))).toBe(norm(fr.pieces.console.vitrine.epuisee))
    expect(screen.queryByTestId('vitrine-eteinte')).not.toBeInTheDocument()
    cleanup()
    // La liste de la console le dit aussi, sur la seule pièce épuisée.
    rendreApp(await enTantQue(base, ADMIN), '/console/pieces?statut=publiee')
    const epuisees = await screen.findAllByTestId('liste-epuisee')
    expect(epuisees).toHaveLength(1)
    expect(texte(epuisees[0])).toBe(fr.pieces.console.liste.epuisee)
    expect(texte(epuisees[0].closest('a'))).toContain('Seau de hammam')
    cleanup()
    await admin(base, `update public.interrupteurs set allume = false where nom = 'vitrine'`)
    rendreApp(await enTantQue(base, ADMIN), `/console/pieces/${P(1)}`)
    expect(texte(await screen.findByTestId('vitrine-eteinte'))).toBe(norm(fr.pieces.console.vitrine.vitrine_eteinte))
  })

  it('tableau de bord : les pièces à relire ont leur carte et leur pastille', async () => {
    rendreApp(await enTantQue(db, MODERATEUR), '/console')
    const carte = await screen.findByTestId('a-traiter-pieces')
    expect(texte(carte)).toContain(fr.pieces.console.tableau.a_relire)
    expect(texte(carte)).toContain('2')
    expect(carte).toHaveAttribute('href', '/console/pieces?statut=a_relire')
    const nav = screen.getAllByRole('link').find((a) => a.getAttribute('href') === '/console/pieces')!
    expect(texte(nav)).toContain(norm(fr.console.nav.a_traiter.replace('{{n}}', '2')))
    // Le texte réservé aux lecteurs d'écran (position absolue) reste dans le menu défilant :
    // sans « relative », l'onglet Pièces, hors de l'écran, élargissait la page à 360 px.
    for (const menu of screen.getAllByRole('navigation', { name: fr.console.nav.titre })) expect(menu).toHaveClass('relative')
  })

  it('réglages : la taille minimale de la photo a son titre traduit et son unité', async () => {
    rendreApp(await enTantQue(db, ADMIN), '/console/reglages')
    expect(await screen.findByText(fr.console.reglages.cles.photo_principale_min_px.titre)).toBeInTheDocument()
    expect(screen.queryByText(/Google refuse ces images dès/)).not.toBeInTheDocument()
    expect(texte(screen.getByTestId('valeur-photo_principale_min_px'))).toBe('500 px')
    expect(texte(within(screen.getByTestId('reglage-photo_principale_min_px')).getByText(/Entre/))).toBe('Entre 100 px et 5.000 px')
  })
})
