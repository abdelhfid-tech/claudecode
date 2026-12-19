import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { cleanup, configure, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import i18n from '../../src/i18n'
import fr from '../../src/i18n/locales/fr.json'
import { BackendProvider } from '../../src/data/backend'
import type { PgliteBackend } from '../../src/data/demo/pglite-backend'
import type { RpcArgs } from '../../src/data/types'
import { InterrupteursProvider } from '../../src/features/interrupteurs/Interrupteurs'
import { idPiece } from '../../src/features/pieces/fictives'
import { deposerPhotosFictives } from '../../src/features/pieces/photos-demo'
import { routes } from '../../src/routes'
import { admin, backendDeTest, nouvelleBase, type Base } from '../aide/base'

// La console est chargée à la demande (import dynamique) : on laisse le temps.
configure({ asyncUtilTimeout: 8000 })

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage('fr')
})

const P = idPiece
const id = (fin: string) => `00000000-0000-4000-8000-${fin.padStart(12, '0')}`
const ADMIN = id('a1') // Salma : elle a préparé et envoyé les pièces du seed
const MODERATEUR = id('a2') // Karim
const GRENIER = id('1019') // particulier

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

async function enTantQue(qui: string | null) {
  const backend = backendDeTest(db)
  if (qui) await backend.auth.incarner(qui)
  return backend
}

/** Espaces insécables (typographie française, Intl) ramenées à des espaces simples. */
function norm(s: string): string {
  return s.replace(/[\s\u00a0\u202f]+/g, ' ').trim()
}

function texte(el: Element | null): string {
  return norm(el?.textContent ?? '')
}

/** Remplace la valeur d'un champ (comme quelqu'un qui efface puis tape). */
async function taper(u: ReturnType<typeof userEvent.setup>, champ: HTMLElement, valeur: string) {
  await u.clear(champ)
  if (valeur) await u.type(champ, valeur)
}

/** Les textes qui décrivent un champ (aria-describedby), dans l'ordre. */
function descriptions(champ: HTMLElement): string[] {
  return (champ.getAttribute('aria-describedby') ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .map((i) => texte(document.getElementById(i)))
}

async function lignesJournal(action: string, piece: string): Promise<number> {
  const r = await admin<{ n: number }>(db, 'select count(*)::int as n from public.journal where action = $1 and cible_id = $2', [action, piece])
  return r[0].n
}

describe('BM-04 · critères d’acceptation (écrans de la console)', () => {
  it("(Export) Une photo principale fictive de 480 × 480 pixels déclenche l'avertissement dans la console, sans bloquer la publication.", async () => {
    // La file « à relire » : les deux premières pièces du Bazar Attarine.
    rendreApp(await enTantQue(MODERATEUR), '/console/pieces?statut=a_relire')
    const liste = await screen.findByTestId('liste-pieces-console')
    await waitFor(() => expect(within(liste).getAllByTestId('piece-console')).toHaveLength(2))
    for (const s of within(liste).getAllByTestId('statut-piece')) expect(s).toHaveAttribute('data-statut', 'a_relire')
    cleanup()

    // Salma a préparé et envoyé la pièce : quatre yeux, elle ne peut pas la relire.
    rendreApp(await enTantQue(ADMIN), `/console/pieces/${P(21)}`)
    expect(texte(await screen.findByTestId('quatre-yeux'))).toBe(norm(fr.pieces.console.vitrine.quatre_yeux))
    expect(screen.queryByTestId('relire-publier')).not.toBeInTheDocument()
    // L'avertissement est là pour elle aussi.
    expect(screen.getByTestId('avertissement-photo-petite')).toBeInTheDocument()
    cleanup()

    // Karim relit : l'avertissement donne la taille de la photo et le minimum réglé (500).
    const u = userEvent.setup()
    rendreApp(await enTantQue(MODERATEUR), `/console/pieces/${P(21)}`)
    const avertissement = await screen.findByTestId('avertissement-photo-petite')
    expect(avertissement).toHaveAttribute('role', 'note')
    expect(texte(avertissement)).toContain(
      norm(
        fr.pieces.console.photos.principale_petite
          .replace('{{largeur}}', '480')
          .replace('{{hauteur}}', '480')
          .replace('{{min}}', '500'),
      ),
    )
    expect(screen.getByTestId('statut-piece')).toHaveAttribute('data-statut', 'a_relire')

    // Rien ne bloque : « Relue : publier » est actif et met la pièce en vitrine.
    const publier = screen.getByTestId('relire-publier')
    expect(publier).toBeEnabled()
    await u.click(publier)
    await waitFor(() => expect(screen.getAllByTestId('statut-piece')[0]).toHaveAttribute('data-statut', 'publiee'))
    // La photo est toujours petite : l'avertissement reste, la pièce est publiée quand même.
    expect(screen.getByTestId('avertissement-photo-petite')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getAllByTestId('ligne-historique').map((l) => l.getAttribute('data-action'))).toContain('piece.relue_publiee'),
    )
    const [p] = await admin<{ statut: string; relue_par: string }>(db, 'select statut, relue_par::text from public.pieces where id = $1', [P(21)])
    expect(p).toEqual({ statut: 'publiee', relue_par: MODERATEUR })
    cleanup()

    // Et l'acheteur la voit dans la vitrine.
    rendreApp(await enTantQue(null), `/piece/${P(21)}`)
    expect(texte(await screen.findByTestId('titre-piece'))).toMatch(/lanterne/i)
  })

  it('Un particulier fictif ne peut pas publier dans « céramique » en neuf (écran de saisie).', async () => {
    const u = userEvent.setup()
    rendreApp(await enTantQue(ADMIN), `/console/pieces/nouvelle?atelier=${GRENIER}`)
    const categorie = await screen.findByRole('combobox', { name: fr.pieces.console.champs.categorie })

    // Seules les catégories ouvertes aux particuliers sont proposées : pas de céramique.
    const ouvertes = await admin<{ code: string }>(
      db,
      'select code from public.categories where ouverte_particuliers and not interdite order by ordre, code',
    )
    const proposees = within(categorie)
      .getAllByRole('option')
      .map((o) => (o as HTMLOptionElement).value)
      .filter(Boolean)
    expect(proposees).toEqual(ouvertes.map((c) => c.code))
    expect(proposees).not.toContain('ceramique')
    expect(within(categorie).queryByRole('option', { name: /céramique/i })).not.toBeInTheDocument()
    expect(screen.getByText(fr.pieces.console.champs.categories_particulier)).toBeInTheDocument()

    // « Neuf » est grisé, « Occasion » choisi d'office, et l'écran dit pourquoi.
    const neuf = screen.getByRole('radio', { name: fr.pieces.etats.neuf })
    const occasion = screen.getByRole('radio', { name: fr.pieces.etats.occasion })
    expect(neuf).toBeDisabled()
    expect(occasion).toBeChecked()
    expect(screen.getByRole('group', { name: fr.pieces.console.champs.etat })).toHaveAccessibleDescription(
      fr.pieces.console.champs.particulier_occasion,
    )

    // Une pièce d'occasion, sans dimensions ni poids : elle se crée.
    await u.selectOptions(categorie, 'occasion')
    await u.type(screen.getByLabelText(fr.pieces.console.champs.titre), 'Plateau ancien en cuivre')
    await u.type(screen.getByLabelText(fr.pieces.console.champs.prix), '350')
    await u.click(screen.getByRole('button', { name: fr.pieces.console.nouvelle.creer }))
    expect(await screen.findByText(fr.pieces.console.fiche.creee)).toBeInTheDocument()
    expect(screen.getByTestId('statut-piece')).toHaveAttribute('data-statut', 'brouillon')
    const [cree] = await admin<{ etat: string; categorie: string; poids_g: number | null }>(
      db,
      `select p.etat, c.code as categorie, p.poids_g from public.pieces p join public.categories c on c.id = p.categorie_id
        where p.vendeur_id = $1 and p.titre = 'Plateau ancien en cuivre'`,
      [GRENIER],
    )
    expect(cree).toEqual({ etat: 'occasion', categorie: 'occasion', poids_g: null })
  })

  it('(Export) Un poids ou une dimension nuls, négatifs ou hors plafond, ou une matière inconnue, sont refusés avec un message clair sous le champ (console).', async () => {
    const u = userEvent.setup()
    // Le serveur refait chaque contrôle : pour le voir répondre, on glisse dans
    // l'envoi des valeurs que l'écran aurait arrêtées (comme un écran périmé).
    const backend = await enTantQue(ADMIN)
    const rpc = backend.rpc.bind(backend)
    let glisser: Record<string, RpcArgs[string]> | null = null
    backend.rpc = (<T,>(fonction: string, args: RpcArgs = {}) =>
      rpc<T>(
        fonction,
        fonction === 'console_modifier_piece' && glisser
          ? { ...args, p_piece: { ...(args.p_piece as Record<string, unknown>), ...glisser } }
          : args,
      )) as typeof backend.rpc
    const avant = await lignesJournal('piece.modifiee', P(7))

    rendreApp(backend, `/console/pieces/${P(7)}`)
    const poids = await screen.findByLabelText(fr.pieces.console.champs.poids)
    const longueur = screen.getByLabelText(fr.pieces.console.champs.longueur)
    const hauteur = screen.getByLabelText(fr.pieces.console.champs.hauteur)
    const enregistrer = screen.getByRole('button', { name: fr.pieces.console.fiche.enregistrer })
    // Les unités sont lues avec le champ.
    expect(descriptions(poids)).toEqual([fr.pieces.console.champs.poids_aide, fr.pieces.console.champs.en_g])
    expect(descriptions(longueur)).toEqual([fr.pieces.console.champs.en_cm])

    // 1. L'écran arrête un poids nul, une longueur négative, une hauteur hors plafond.
    await taper(u, poids, '0')
    await taper(u, longueur, '-5')
    await taper(u, hauteur, '1000,5')
    await u.click(enregistrer)
    expect(await screen.findByText(norm(fr.pieces.console.fiche.a_corriger))).toBeInTheDocument()
    expect(poids).toHaveAttribute('aria-invalid', 'true')
    expect(descriptions(poids)[0]).toBe(fr.erreurs.poids_invalide)
    expect(longueur).toHaveAttribute('aria-invalid', 'true')
    expect(hauteur).toHaveAttribute('aria-invalid', 'true')
    expect(descriptions(hauteur)[0]).toBe(norm(fr.erreurs.dimension_invalide))
    expect(screen.getByLabelText(fr.pieces.console.champs.largeur)).toHaveAttribute('aria-invalid', 'false')
    // Un poids au-delà de 500 kg aussi.
    await taper(u, poids, '500001')
    await taper(u, longueur, '')
    await taper(u, hauteur, '')
    await u.click(enregistrer)
    await waitFor(() => expect(poids).toHaveAttribute('aria-invalid', 'true'))
    expect(longueur).toHaveAttribute('aria-invalid', 'false')
    expect(await lignesJournal('piece.modifiee', P(7))).toBe(avant)

    // 2. Le serveur refuse ce que l'écran n'a pas vu, avec le même message clair.
    // (La pièce est en vitrine : changer son poids demande l'accord de l'atelier, R1.)
    await taper(u, poids, '1200')
    await taper(u, screen.getByLabelText(fr.pieces.console.accord.label_requis), 'Poids vérifié avec l’atelier au téléphone (accord fictif).')
    glisser = { matieres: ['plastique'] }
    await u.click(enregistrer)
    const matieres = screen.getByRole('group', { name: fr.pieces.console.champs.matieres })
    await waitFor(() => expect(matieres).toHaveAccessibleDescription(fr.erreurs.matiere_inconnue))
    expect(screen.queryByText(fr.pieces.console.fiche.enregistree)).not.toBeInTheDocument()

    glisser = { poids_g: 0 }
    await u.click(screen.getByRole('checkbox', { name: fr.pieces.matieres.cuir_chevre }))
    await u.click(enregistrer)
    await waitFor(() => expect(poids).toHaveAttribute('aria-invalid', 'true'))
    expect(descriptions(poids)[0]).toBe(fr.erreurs.poids_invalide)

    glisser = { longueur_mm: 10_001 }
    await taper(u, poids, '1200')
    await u.click(enregistrer)
    // Le refus du serveur sur une dimension se lit sous le champ « Longueur » (relecture), pas dans une alerte en haut.
    await waitFor(() => expect(longueur).toHaveAttribute('aria-invalid', 'true'))
    expect(descriptions(longueur)[0]).toBe(norm(fr.erreurs.dimension_invalide))
    expect(await lignesJournal('piece.modifiee', P(7))).toBe(avant)
    const [inchangee] = await admin<{ poids_g: number | null; matieres: string[] }>(
      db,
      'select poids_g, matieres from public.pieces where id = $1',
      [P(7)],
    )
    expect(inchangee).toEqual({ poids_g: null, matieres: [] })

    // 3. Des valeurs justes passent : l'écran dit ce que montrera la fiche.
    glisser = null
    await taper(u, longueur, '22,5')
    await taper(u, screen.getByLabelText(fr.pieces.console.champs.largeur), '15')
    expect(texte(screen.getByTestId('apercu-dimensions'))).toBe('Sur la fiche : 22,5 × 15 cm')
    expect(texte(screen.getByTestId('apercu-poids'))).toBe('Sur la fiche : 1,2 kg')
    // Le rappel « la pièce seule, sans emballage » reste lu avec le champ une fois le poids tapé.
    expect(descriptions(poids)).toEqual([fr.pieces.console.champs.poids_aide, fr.pieces.console.champs.en_g])
    await u.click(enregistrer)
    expect(await screen.findByText(fr.pieces.console.fiche.enregistree)).toBeInTheDocument()
    expect(await lignesJournal('piece.modifiee', P(7))).toBe(avant + 1)
    const [enregistree] = await admin<Record<string, unknown>>(
      db,
      'select longueur_mm, largeur_mm, hauteur_mm, poids_g, matieres, statut from public.pieces where id = $1',
      [P(7)],
    )
    expect(enregistree).toEqual({
      longueur_mm: 225,
      largeur_mm: 150,
      hauteur_mm: null,
      poids_g: 1200,
      matieres: ['cuir_chevre'],
      statut: 'publiee',
    })
    cleanup()

    // La fiche de la vitrine les affiche, en centimètres et en français.
    rendreApp(await enTantQue(null), `/piece/${P(7)}`)
    expect(texte(await screen.findByTestId('dimensions'))).toBe('22,5 × 15 cm')
    expect(texte(screen.getByTestId('poids'))).toBe('1,2 kg')
    expect(texte(screen.getByTestId('matieres'))).toBe(fr.pieces.matieres.cuir_chevre)
  })
})
