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
import { admin, backendDeTest, nouvelleBase, rpc, type Base } from '../aide/base'

configure({ asyncUtilTimeout: 8000 })

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage('fr')
})

const P = idPiece
const ADMIN = '00000000-0000-4000-8000-0000000000a1'
const DINANDERIE = '00000000-0000-4000-8000-000000001011'
const IDRISSI = '00000000-0000-4000-8000-000000001015'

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

/** Texte d'un élément, espaces insécables ramenées à des espaces simples. */
function texte(el: Element | null): string {
  return (el?.textContent ?? '').replace(/[\s\u00a0\u202f]+/g, ' ').trim()
}

describe('BM-04 · critères d’acceptation (écrans de la vitrine)', () => {
  it("Une pièce publiée s'affiche en arabe de droite à gauche quand tu choisis l'arabe.", async () => {
    const u = userEvent.setup()
    rendreApp(backendDeTest(db), `/piece/${P(4)}`)
    // En français : le seau de hammam, texte original, de gauche à droite.
    const titre = await screen.findByTestId('titre-piece')
    expect(texte(titre)).toBe('Seau de hammam en cuivre martelé')
    expect(titre).toHaveAttribute('dir', 'ltr')
    expect(document.documentElement).toHaveAttribute('dir', 'ltr')

    // Tu choisis l'arabe dans l'en-tête.
    await u.selectOptions(screen.getByRole('combobox', { name: fr.langue.choisir }), 'ar')
    await waitFor(() => expect(texte(screen.getByTestId('titre-piece'))).toBe('سطل حمّام من النحاس المطروق'))
    expect(document.documentElement).toHaveAttribute('dir', 'rtl')
    expect(document.documentElement).toHaveAttribute('lang', 'ar')
    const titreAr = screen.getByTestId('titre-piece')
    expect(titreAr).toHaveAttribute('dir', 'rtl')
    expect(titreAr).toHaveAttribute('lang', 'ar')
    expect(screen.getByTestId('description-piece')).toHaveAttribute('dir', 'rtl')
    expect(texte(screen.getByTestId('description-piece'))).toMatch(/^سطل صغير للحمّام/)
    // R3 : la fiche dit que c'est une traduction, et de quelle langue.
    expect(texte(screen.getByTestId('mention-texte'))).toBe(
      ar.pieces.fiche.traduit.equipe.replace('{{depuis}}', ar.pieces.langues_depuis.fr),
    )
    // Le reste de la fiche est en arabe aussi.
    expect(screen.getByRole('heading', { name: ar.pieces.fiche.caracteristiques })).toBeInTheDocument()
    expect(texte(screen.getByTestId('mode-vente'))).toContain(ar.pieces.fiche.en_stock)
    expect(texte(screen.getByTestId('matieres'))).toBe(`${ar.pieces.matieres.cuivre} و${ar.pieces.matieres.laiton}`)
  })

  it("Une pièce publiée s'affiche en arabe de droite à gauche quand tu choisis l'arabe : la Médina aussi, et une pièce sans traduction garde son texte original", async () => {
    await i18n.changeLanguage('ar')
    rendreApp(backendDeTest(db), '/')
    const carte = await screen.findByRole('link', { name: /سطل حمّام من النحاس المطروق/ })
    expect(carte.closest('[dir="rtl"]') ?? document.documentElement).toHaveAttribute('dir', 'rtl')
    cleanup()
    // Une pièce écrite en arabe, lue en français sans traduction validée : le texte arabe, de droite à gauche, avec sa mention.
    await i18n.changeLanguage('fr')
    rendreApp(backendDeTest(db), `/piece/${P(2)}`)
    const titre = await screen.findByTestId('titre-piece')
    expect(texte(titre)).toBe('فانوس نحاسي مخرّم بزجاج ملوّن')
    expect(titre).toHaveAttribute('dir', 'rtl')
    expect(document.documentElement).toHaveAttribute('dir', 'ltr')
    expect(texte(screen.getByTestId('mention-texte'))).toBe('Texte original en arabe')
    // « Lire en » propose la traduction anglaise validée, pas la française en attente.
    const lireEn = screen.getByRole('group', { name: fr.pieces.fiche.lire_en })
    expect(within(lireEn).getAllByRole('button').map((b) => b.getAttribute('lang'))).toEqual(['ar', 'en'])
  })

  it("La photo d'origine reste accessible depuis la fiche.", async () => {
    const u = userEvent.setup()
    const backend = backendDeTest(db)
    rendreApp(backend, `/piece/${P(1)}`)
    const bouton = await screen.findByRole('button', { name: fr.pieces.fiche.voir_origine })
    await u.click(bouton)
    const fenetre = await screen.findByTestId('fenetre-photo-origine')
    expect(within(fenetre).getByRole('heading', { name: fr.pieces.fiche.origine_titre })).toBeInTheDocument()
    // L'original tel quel : le fichier d'origine (pas la copie optimisée), à sa taille.
    const chemin = `${P(1)}/00000000-0000-4000-8000-000000050110/origine.svg`
    const attendu = await backend.stockage.adresse('pieces', chemin)
    expect(attendu).toMatch(/^data:image\/svg\+xml;base64,/)
    const image = await within(fenetre).findByTestId('photo-origine')
    expect(image).toHaveAttribute('src', attendu)
    expect(image).toHaveAttribute('width', '1600')
    expect(image).toHaveAttribute('height', '1200')
    expect(image.getAttribute('src')).not.toBe(await backend.stockage.adresse('pieces', chemin.replace('origine', 'optimisee')))
    expect(texte(fenetre)).toContain('1.600 × 1.200 pixels')
    // Elle se télécharge aussi.
    const lien = within(fenetre).getByRole('link', { name: new RegExp(fr.pieces.fiche.origine_telecharger) })
    expect(lien).toHaveAttribute('href', attendu)
    expect(lien.getAttribute('download')).toMatch(/\.svg$/)
    // Fermer rend la main au bouton.
    await u.click(within(fenetre).getByRole('button', { name: fr.actions.fermer }))
    await waitFor(() => expect(screen.queryByTestId('fenetre-photo-origine')).not.toBeInTheDocument())
    expect(bouton).toHaveFocus()
    // Chaque photo montrée a son original : la deuxième aussi.
    await u.click(screen.getByRole('button', { name: /Photo 2 sur 3/ }))
    await u.click(bouton)
    const seconde = await screen.findByTestId('photo-origine')
    expect(seconde).toHaveAttribute('src', await backend.stockage.adresse('pieces', `${P(1)}/00000000-0000-4000-8000-000000050120/origine.svg`))
  })

  it(
    "(Export) Une pièce enregistrée avec ses dimensions, son poids et ses matières les affiche sur sa fiche, en centimètres et dans la langue choisie ; une pièce sans ces champs s'enregistre et se publie quand même.",
    async () => {
      // Le tapis de Tissages Idrissi : 3 × 2 m, 12 kg, laine.
      rendreApp(backendDeTest(db), `/piece/${P(16)}`)
      expect(texte(await screen.findByTestId('dimensions'))).toBe('300 × 200 cm')
      expect(texte(screen.getByTestId('poids'))).toBe('12 kg')
      expect(texte(screen.getByTestId('matieres'))).toBe('Laine')
      cleanup()
      // La lanterne, en arabe : centimètres, grammes ou kilos, et les matières en arabe.
      await i18n.changeLanguage('ar')
      rendreApp(backendDeTest(db), `/piece/${P(2)}`)
      const dimensions = texte(await screen.findByTestId('dimensions'))
      expect(dimensions).toMatch(/25 × 25 × 65 سم|٢٥ × ٢٥ × ٦٥ سم/)
      expect(texte(screen.getByTestId('poids'))).toMatch(/3[.,٫]2 كغ|٣[.,٫]٢ كغ/)
      expect(texte(screen.getByTestId('matieres'))).toBe(`${ar.pieces.matieres.laiton} و${ar.pieces.matieres.verre}`)
      expect(screen.getByText(ar.pieces.fiche.fragile_oui)).toBeInTheDocument()
      cleanup()
      // Le porte-documents n'a ni dimensions, ni poids, ni matières : il est en vitrine, sa fiche n'en parle pas.
      await i18n.changeLanguage('fr')
      rendreApp(backendDeTest(db), `/piece/${P(7)}`)
      expect(texte(await screen.findByTestId('titre-piece'))).toBe('Porte-documents en cuir')
      expect(screen.queryByTestId('dimensions')).not.toBeInTheDocument()
      expect(screen.queryByTestId('poids')).not.toBeInTheDocument()
      expect(screen.queryByTestId('matieres')).not.toBeInTheDocument()
      expect(texte(screen.getByTestId('caracteristiques'))).toContain('Cuir')
    },
  )

  it("Une pièce en « à relire » n'apparaît pas dans la vitrine, même par son adresse.", async () => {
    rendreApp(backendDeTest(db), `/piece/${P(21)}`)
    expect(await screen.findByRole('heading', { level: 1, name: fr.pieces.fiche.introuvable })).toBeInTheDocument()
    expect(document.title).toBe(`${fr.pieces.fiche.introuvable} · ${fr.app.nom}`)
    expect(screen.queryByTestId('fiche-piece')).not.toBeInTheDocument()
    cleanup()
    // Ni dans la Médina, ni en la cherchant.
    rendreApp(backendDeTest(db), '/')
    await screen.findByRole('link', { name: /Seau de hammam en cuivre martelé/ })
    expect(screen.queryByText(/Lanterne en laiton et verres/)).not.toBeInTheDocument()
    cleanup()
    // « lanterne bougie » ne décrit que la n° 21 (« Livrée avec sa bougie ») : rien ne doit sortir.
    rendreApp(backendDeTest(db), '/?q=lanterne%20bougie')
    expect(await screen.findByText(fr.pieces.vitrine.aucune)).toBeInTheDocument()
    expect(screen.queryByText(/Lanterne en laiton et verres/)).not.toBeInTheDocument()
  })
})

describe('BM-04 · vitrine : atelier, recherche, interrupteur', () => {
  it('la fiche nomme le maâlem, son métier et son souk, avec le badge « Atelier vérifié » ; sa page commence par lui', async () => {
    const u = userEvent.setup()
    const router = rendreApp(backendDeTest(db), `/piece/${P(1)}`)
    const bloc = await screen.findByTestId('bloc-atelier')
    expect(within(bloc).getByRole('heading', { name: 'Dinanderie Benjelloun' })).toBeInTheDocument()
    expect(texte(within(bloc).getByTestId('nom-maalem'))).toContain('Driss Benjelloun')
    expect(texte(bloc)).toContain('Seffarine')
    expect(within(bloc).getByTestId('badge-verifie')).toBeInTheDocument()
    await u.click(within(bloc).getByRole('link', { name: new RegExp(fr.pieces.atelier.voir) }))
    await waitFor(() => expect(router.state.location.pathname).toBe(`/atelier/${DINANDERIE}`))
    const page = await screen.findByTestId('page-atelier')
    expect(texte(within(page).getByRole('heading', { level: 1 }))).toMatch(/Dinanderie Benjelloun/)
    expect(texte(within(page).getByTestId('nom-maalem'))).toContain('Driss Benjelloun')
    expect(texte(within(page).getByTestId('commander-atelier'))).toMatch(/Commander à ce maâlem/)
    // Ses pièces : la lanterne sur commande d'abord.
    const pieces = within(within(page).getByTestId('pieces-atelier')).getAllByRole('link')
    expect(texte(pieces[0])).toMatch(/فانوس نحاسي|Lanterne/)
  })

  it('une coopérative : « Commander à cette coopérative », sans nom de personne', async () => {
    rendreApp(backendDeTest(db), `/atelier/${IDRISSI}`)
    expect(texte(await screen.findByTestId('commander-atelier'))).toMatch(/Commander à cette coopérative/)
    expect(screen.queryByTestId('nom-maalem')).not.toBeInTheDocument()
  })

  it('l’interrupteur « vitrine » éteint : la Médina et les fiches se taisent', async () => {
    const base = await nouvelleBase(true)
    await rpc(base, ADMIN, 'basculer_interrupteur', { p_nom: 'vitrine', p_allume: false })
    expect((await admin<{ allume: boolean }>(base, `select allume from public.interrupteurs where nom = 'vitrine'`))[0].allume).toBe(false)
    rendreApp(backendDeTest(base), `/piece/${P(1)}`)
    expect(await screen.findByRole('heading', { level: 1, name: fr.pages.medina.vide })).toBeInTheDocument()
    expect(screen.queryByTestId('fiche-piece')).not.toBeInTheDocument()
  })
})
