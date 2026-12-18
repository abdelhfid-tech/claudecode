import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { cleanup, configure, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import i18n from '../../src/i18n'
import { BackendProvider } from '../../src/data/backend'
import type { PgliteBackend } from '../../src/data/demo/pglite-backend'
import { Interrupteur, InterrupteursProvider } from '../../src/features/interrupteurs/Interrupteurs'
import { BoutonSignaler } from '../../src/features/signalements/BoutonSignaler'
import { formaterDh } from '../../src/lib/argent'
import { routes } from '../../src/routes'
import { admin, backendDeTest, nouvelleBase, rpc, type Base } from '../aide/base'
import { rendre } from '../aide/rendu'

// La console est chargée à la demande (import dynamique) : on laisse le temps.
configure({ asyncUtilTimeout: 8000 })

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage('fr')
})

const id = (fin: string) => `00000000-0000-4000-8000-${fin.padStart(12, '0')}`
const ADMIN = id('a1') // Salma Alaoui
const MODERATEUR = id('a2') // Karim Saidi
const COURSIER = id('a3')
const LEILA = id('31')
const MEHDI = id('32')
const SOPHIE = id('33')
const AICHA = id('35')
const PROFIL_DINANDERIE = id('11')
const PROFIL_LANTERNES = id('20') // atelier suspendu
const DINANDERIE = id('1011')
const BABOUCHES = id('1016') // en attente
const BAZAR = id('1017') // deux signalements ouverts
const GRENIER = id('1019') // un signalement ouvert (« autre »)

let db: Base

beforeAll(async () => {
  await i18n.changeLanguage('fr')
  db = await nouvelleBase(true)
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

async function enTantQue(qui: string | null, base: Base = db) {
  const backend = backendDeTest(base)
  if (qui) await backend.auth.incarner(qui)
  return backend
}

/** Texte d'un élément, espaces insécables (Intl : « 10 % », « 1 000 DH ») ramenés à des espaces simples. */
function texte(el: Element | null): string {
  return (el?.textContent ?? '').replace(/\s+/g, ' ').trim()
}

/** Le menu existe deux fois (colonne sur ordinateur, bandeau sur téléphone) : on prend le premier lien. */
async function menu(nom: string) {
  return (await screen.findAllByRole('link', { name: new RegExp(`^${nom}`) }))[0]
}

describe('BM-03 · critères d’acceptation', () => {
  it('Tu vérifies un vendeur fictif : son statut change et une ligne apparaît au journal.', async () => {
    const u = userEvent.setup()
    const router = rendreApp(await enTantQue(MODERATEUR), '/console')

    // L'accueil montre la demande en attente ; un geste mène à la file.
    const tuile = await screen.findByTestId('a-traiter-vendeurs')
    expect(texte(tuile)).toMatch(/Ateliers à vérifier\s*1/)
    await u.click(tuile)
    await waitFor(() => expect(router.state.location.search).toBe('?statut=en_attente'))
    await u.click(await screen.findByRole('link', { name: /Babouches Fassi/ }))

    // La fiche : la décision vient en premier pour une demande en attente.
    const formulaire = await screen.findByTestId('changer-statut')
    expect(within(formulaire).getByRole('radio', { name: 'Vérifié' })).toBeChecked()
    await u.type(within(formulaire).getByLabelText('Note (facultative)'), 'Atelier vu au souk Aïn Allou (note fictive)')
    await u.click(within(formulaire).getByRole('button', { name: "Vérifier l'atelier" }))

    expect(await screen.findByText("Statut changé : Atelier vérifié. L'action est inscrite au journal.")).toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByTestId('statut-vendeur')[0]).toHaveAttribute('data-statut', 'verifie'))
    const [v] = await admin<{ statut: string; motif_statut: string | null }>(db, 'select statut, motif_statut from public.vendeurs where id = $1', [BABOUCHES])
    expect(v).toEqual({ statut: 'verifie', motif_statut: 'Atelier vu au souk Aïn Allou (note fictive)' })

    // Une ligne au journal (base) : qui, quoi, quand, sur quoi.
    const [l] = await admin<{ action: string; auteur_id: string; auteur_nom: string; cible_type: string; cible_libelle: string; details: { avant: string; apres: string } }>(
      db,
      `select action, auteur_id, auteur_nom, cible_type, cible_libelle, details from public.journal where cible_id = $1 order by id desc limit 1`,
      [BABOUCHES],
    )
    expect(l).toMatchObject({
      action: 'vendeur.verifie',
      auteur_id: MODERATEUR,
      auteur_nom: 'Karim Saidi',
      cible_type: 'vendeur',
      cible_libelle: 'Babouches Fassi',
      details: { avant: 'en_attente', apres: 'verifie' },
    })

    // … dans l'historique de la fiche …
    const historique = await screen.findByTestId('historique-vendeur')
    await waitFor(() => expect(texte(historique)).toContain("Karim Saidi a vérifié l'atelier Babouches Fassi"))

    // … et en tête du journal de la console.
    await u.click(await menu('Journal'))
    const journal = await screen.findByTestId('journal')
    const premiere = within(journal).getAllByTestId('ligne-journal')[0]
    expect(premiere).toHaveAttribute('data-action', 'vendeur.verifie')
    expect(texte(premiere)).toContain("Karim Saidi a vérifié l'atelier Babouches Fassi")
    expect(within(premiere).getByRole('link', { name: 'Babouches Fassi' })).toHaveAttribute('href', `/console/vendeurs/${BABOUCHES}`)
  })

  it("Tu passes la commission d'une catégorie de 10 % à 8 %, puis tu reviens à 10 %.", async () => {
    const u = userEvent.setup()
    rendreApp(await enTantQue(ADMIN), '/console/categories')
    const taux = async () =>
      (await admin<{ taux_commission_pb: number }>(db, `select taux_commission_pb from public.categories where code = 'ceramique'`))[0]
        .taux_commission_pb

    expect(texte(await screen.findByTestId('commission-ceramique'))).toBe('10 %')
    await u.click(screen.getByTestId('categorie-ceramique'))
    const champ = await screen.findByLabelText('Taux de commission')
    expect(champ).toHaveValue('10')
    await u.clear(champ)
    await u.type(champ, '8')
    // Ce que représente le taux, sur une pièce de 1 000 DH.
    expect(texte(screen.getByText(/Basmarket garde/))).toBe(
      texte(Object.assign(document.createElement('p'), {
        textContent: `Sur une pièce vendue ${formaterDh(100_000)}, Basmarket garde 80 DH (8 %) et l'artisan reçoit 920 DH.`,
      })),
    )
    await u.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByText('Catégorie enregistrée. Chaque changement est inscrit au journal.')).toBeInTheDocument()
    expect(await taux()).toBe(800)
    await waitFor(() => expect(texte(screen.getByTestId('historique-categorie'))).toContain('Commission : 10 % → 8 %'))

    // La liste montre 8 %.
    await u.click(await menu('Catégories'))
    expect(texte(await screen.findByTestId('commission-ceramique'))).toBe('8 %')

    // Retour à 10 %.
    await u.click(screen.getByTestId('categorie-ceramique'))
    const champ2 = await screen.findByLabelText('Taux de commission')
    expect(champ2).toHaveValue('8')
    await u.clear(champ2)
    await u.type(champ2, '10')
    await u.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByText('Catégorie enregistrée. Chaque changement est inscrit au journal.')).toBeInTheDocument()
    expect(await taux()).toBe(1000)
    await waitFor(() => expect(texte(screen.getByTestId('historique-categorie'))).toContain('Commission : 8 % → 10 %'))

    // Les deux changements sont au journal, au nom de l'administratrice.
    const lignes = await admin<{ auteur_nom: string; details: { changements: Record<string, { avant: number; apres: number }> } }>(
      db,
      `select j.auteur_nom, j.details from public.journal j join public.categories c on c.id::text = j.cible_id
        where c.code = 'ceramique' and j.action = 'categorie.modifiee' order by j.id`,
    )
    expect(lignes.map((x) => [x.auteur_nom, x.details.changements.taux_commission_pb])).toEqual([
      ['Salma Alaoui', { avant: 1000, apres: 800 }],
      ['Salma Alaoui', { avant: 800, apres: 1000 }],
    ])
    expect(Object.keys(lignes[0].details.changements)).toEqual(['taux_commission_pb'])
  })

  it("Un compte acheteur qui tape l'adresse de la console est refusé.", async () => {
    for (const adresse of ['/console', '/console/vendeurs', `/console/vendeurs/${DINANDERIE}`, '/console/reglages', '/console/journal']) {
      rendreApp(await enTantQue(LEILA), adresse)
      expect(await screen.findByTestId('console-refusee')).toHaveTextContent("Accès réservé à l'équipe")
      expect(screen.queryByRole('navigation', { name: 'Menu de la console' })).not.toBeInTheDocument()
      expect(screen.queryByTestId('journal')).not.toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Retour à la médina' })).toHaveAttribute('href', '/')
      cleanup()
    }
    // Le serveur refuse aussi, même en appelant directement les fonctions de la console.
    for (const [fonction, args] of [
      ['console_tableau_de_bord', {}],
      ['console_lister_vendeurs', {}],
      ['console_lister_journal', {}],
      ['console_lister_reglages', {}],
      ['definir_statut_vendeur', { p_vendeur_id: DINANDERIE, p_statut: 'suspendu', p_motif: 'non' }],
    ] as const) {
      await expect(rpc(db, LEILA, fonction, args)).rejects.toMatchObject({ code: 'acces_refuse' })
    }
  })
})

describe('BM-03 · accès à la console', () => {
  it('un visiteur est envoyé vers la connexion, avec le retour vers la page demandée', async () => {
    const router = rendreApp(await enTantQue(null), '/console/vendeurs?statut=en_attente')
    await waitFor(() => expect(router.state.location.pathname).toBe('/connexion'))
    expect(router.state.location.search).toBe(`?retour=${encodeURIComponent('/console/vendeurs?statut=en_attente')}`)
  })

  it('connexion éteinte et personne de connecté : la console explique comment la rouvrir, sans impasse', async () => {
    const base = await nouvelleBase(true)
    await admin(base, `update public.interrupteurs set allume = false where nom = 'connexion'`)
    const router = rendreApp(await enTantQue(null, base), '/console/signalements')
    const ecran = await screen.findByTestId('console-connexion-eteinte')
    expect(within(ecran).getByRole('heading', { level: 1 })).toHaveTextContent('La connexion est éteinte')
    // Une consigne pour l'administrateur, sans nommer de table ni de ligne internes (relecture).
    expect(ecran).toHaveTextContent("l'administrateur rallume cet interrupteur dans la base de données de Basmarket")
    expect(ecran).not.toHaveTextContent(/table|ligne « connexion »|Supabase/)
    expect(within(ecran).getByRole('button', { name: 'Recharger la page' })).toBeInTheDocument()
    expect(within(ecran).getByRole('link', { name: 'Retour à la médina' })).toHaveAttribute('href', '/')
    // On reste sur l'adresse demandée : recharger y ramène une fois la connexion rallumée.
    expect(router.state.location.pathname).toBe('/console/signalements')
  })

  it.each([
    ['un vendeur vérifié', PROFIL_DINANDERIE],
    ['un vendeur suspendu', PROFIL_LANTERNES],
    ['un coursier', COURSIER],
    ['un acheteur', MEHDI],
  ])('%s est refusé', async (_, qui) => {
    rendreApp(await enTantQue(qui), '/console/categories')
    expect(await screen.findByTestId('console-refusee')).toBeInTheDocument()
    expect(screen.queryByTestId('categorie-ceramique')).not.toBeInTheDocument()
    await expect(rpc(db, qui, 'console_lister_categories')).rejects.toMatchObject({ code: 'acces_refuse' })
  })

  it('le modérateur entre, mais catégories et réglages restent en lecture seule', async () => {
    const u = userEvent.setup()
    rendreApp(await enTantQue(MODERATEUR), '/console/reglages')
    expect((await screen.findAllByTestId('role-console'))[0]).toHaveTextContent('Modérateur')
    expect(await screen.findByTestId('lecture-seule')).toHaveTextContent('seul un administrateur modifie les réglages')
    expect(within(screen.getByTestId('reglage-commission_par_defaut_pb')).queryByRole('textbox')).not.toBeInTheDocument()

    await u.click(await menu('Catégories'))
    expect(await screen.findByTestId('lecture-seule')).toHaveTextContent('seul un administrateur modifie les catégories')
    expect(screen.queryByTestId('nouvelle-categorie')).not.toBeInTheDocument()
    await u.click(screen.getByTestId('categorie-cuir'))
    expect(await screen.findByLabelText('Taux de commission')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Enregistrer' })).not.toBeInTheDocument()
    // Le serveur refuse aussi au modérateur.
    await expect(rpc(db, MODERATEUR, 'modifier_reglage', { p_cle: 'signalements_par_jour_max', p_valeur: 20 })).rejects.toMatchObject({
      code: 'acces_refuse',
    })
  })

  it('une adresse inconnue de la console ramène à l’accueil de la console', async () => {
    const router = rendreApp(await enTantQue(ADMIN), '/console/nimporte-quoi')
    await waitFor(() => expect(router.state.location.pathname).toBe('/console'))
    expect(await screen.findByRole('heading', { level: 1, name: 'Marhba Salma' })).toBeInTheDocument()
    expect(screen.getAllByTestId('role-console')[0]).toHaveTextContent('Administrateur')
  })

  it('un membre de l’équipe ne peut pas changer le statut de son propre atelier', async () => {
    // BASMA HOME (1018) appartient au profil 18 ; on lui donne le rôle de modérateur pour le test.
    const base = await nouvelleBase(true)
    await admin(base, `update public.profils set roles = array['acheteur', 'vendeur', 'moderateur'] where id = $1`, [id('18')])
    rendreApp(await enTantQue(id('18'), base), `/console/vendeurs/${id('1018')}`)
    expect(await screen.findByTestId('statut-sur-soi')).toHaveTextContent('Personne ne peut changer le statut de son propre atelier')
    expect(screen.queryByTestId('changer-statut')).not.toBeInTheDocument()
  })
})

describe('BM-03 · vendeurs', () => {
  it('la recherche trouve un atelier par son souk, et la suspension exige un motif montré au vendeur', async () => {
    const u = userEvent.setup()
    const base = await nouvelleBase(true)
    rendreApp(await enTantQue(ADMIN, base), '/console/vendeurs')
    await u.type(await screen.findByLabelText('Rechercher'), 'Chouara')
    await waitFor(() => expect(screen.getAllByTestId('vendeur-console')).toHaveLength(1))
    expect(screen.getByText('Ateliers affichés : 1')).toBeInTheDocument()
    await u.click(screen.getByRole('link', { name: /Maroquinerie Tazi/ }))

    const formulaire = await screen.findByTestId('changer-statut')
    // Atelier vérifié : rien n'est coché d'avance, surtout pas la suspension (relecture).
    for (const radio of within(formulaire).getAllByRole('radio')) expect(radio).not.toBeChecked()
    expect(within(formulaire).getByRole('button', { name: 'Choisissez un nouveau statut' })).toBeDisabled()
    await u.click(within(formulaire).getByRole('radio', { name: 'Suspendu' }))
    const bouton = within(formulaire).getByRole('button', { name: "Suspendre l'atelier" })
    expect(bouton).toBeDisabled()
    const motif = within(formulaire).getByLabelText('Motif de la suspension (obligatoire)')
    // Un motif de moins de 5 caractères ne dit rien au vendeur.
    await u.type(motif, 'ok.')
    expect(bouton).toBeDisabled()
    expect(motif).toHaveAttribute('aria-invalid', 'true')
    expect(texte(formulaire)).toContain('Motif trop court : écrivez au moins 5 lettres ou chiffres.')
    await u.clear(motif)
    await u.type(motif, 'Pièces en cuir synthétique (motif fictif)')
    expect(within(formulaire).getByText('Le vendeur verra ce motif dans son espace. Restez factuel et poli.')).toBeInTheDocument()
    await u.click(bouton)
    await waitFor(() => expect(screen.getAllByTestId('statut-vendeur')[0]).toHaveAttribute('data-statut', 'suspendu'))
    expect(screen.getByTestId('motif-statut')).toHaveTextContent('Pièces en cuir synthétique (motif fictif)')
    const [l] = await admin<{ action: string; details: { motif: string } }>(
      base,
      `select action, details from public.journal where cible_id = $1 order by id desc limit 1`,
      [id('1012')],
    )
    expect(l).toMatchObject({ action: 'vendeur.suspendu', details: { motif: 'Pièces en cuir synthétique (motif fictif)' } })
  })
})

describe('BM-03 · signalements', () => {
  it('classer sans suite : la note reste dans l’équipe et le journal garde la décision', async () => {
    const u = userEvent.setup()
    rendreApp(await enTantQue(MODERATEUR), '/console/signalements')
    const carte = (await screen.findAllByTestId('signalement')).find((c) => texte(c).includes('Le grenier de Samira'))!
    expect(texte(carte)).toContain('Signalé par Sophie Martin')
    await u.click(within(carte).getByRole('button', { name: 'Classer sans suite' }))
    await u.type(within(carte).getByLabelText('Note interne (facultative)'), 'Objet bien d’occasion, vérifié (note fictive)')
    await u.click(within(carte).getAllByRole('button', { name: 'Classer sans suite' }).at(-1)!)
    await waitFor(() => expect(screen.queryAllByTestId('signalement').some((c) => texte(c).includes('Le grenier de Samira'))).toBe(false))

    const [s] = await admin<{ statut: string; decide_par: string; decision: string }>(
      db,
      `select statut, decide_par, decision from public.signalements where cible_id = $1`,
      [GRENIER],
    )
    expect(s).toEqual({ statut: 'rejete', decide_par: MODERATEUR, decision: 'Objet bien d’occasion, vérifié (note fictive)' })
    // L'auteure du signalement ne voit que le statut, jamais la note de l'équipe.
    const miens = await rpc<{ statut: string; decision?: unknown }[]>(db, SOPHIE, 'mes_signalements')
    expect(miens[0].statut).toBe('rejete')
    expect(JSON.stringify(miens)).not.toContain('note fictive')
    // Visible dans l'onglet « Classés ».
    await u.click(screen.getByRole('button', { name: /^Classés/ }))
    const decisions = await screen.findAllByText(/Décidé par Karim Saidi/)
    expect(decisions.length).toBeGreaterThanOrEqual(2) // la décision du jour et celle des données fictives
  })

  it('retrait en un geste : l’atelier est suspendu avec le motif et tous ses signalements ouverts sont retenus', async () => {
    const u = userEvent.setup()
    rendreApp(await enTantQue(ADMIN), '/console/signalements')
    const carte = (await screen.findAllByTestId('signalement')).find((c) => texte(c).includes('Contrefaçon'))!
    expect(texte(carte)).toContain('Bazar Attarine')
    expect(texte(carte)).toContain('Autres signalements à traiter sur la même cible : 1')
    await u.click(within(carte).getByRole('button', { name: "Suspendre l'atelier" }))
    const confirmer = within(carte).getByRole('button', { name: 'Confirmer le retrait' })
    expect(confirmer).toBeDisabled() // motif obligatoire
    await u.type(within(carte).getByLabelText('Motif du retrait (obligatoire)'), 'Contrefaçon confirmée (motif fictif)')
    await u.click(confirmer)
    await waitFor(() => expect(screen.queryAllByTestId('signalement').some((c) => texte(c).includes('Bazar Attarine'))).toBe(false))

    const [v] = await admin<{ statut: string; motif_statut: string }>(db, 'select statut, motif_statut from public.vendeurs where id = $1', [BAZAR])
    expect(v).toEqual({ statut: 'suspendu', motif_statut: 'Contrefaçon confirmée (motif fictif)' })
    const sig = await admin<{ statut: string; cible_retiree: boolean }>(db, 'select statut, cible_retiree from public.signalements where cible_id = $1', [BAZAR])
    expect(sig).toHaveLength(2)
    expect(sig.every((s) => s.statut === 'retenu' && s.cible_retiree)).toBe(true)
    const actions = (await admin<{ action: string }>(db, `select action from public.journal where cible_id = $1 or details ->> 'cible_id' = $1 order by id`, [BAZAR])).map(
      (a) => a.action,
    )
    expect(actions).toEqual(['vendeur.suspendu', 'signalement.retenu', 'signalement.retenu'])
  })
})

describe('BM-03 · signalement sur son propre atelier', () => {
  it('le membre de l’équipe qui a l’atelier ne voit pas les boutons de décision : un autre le traitera', async () => {
    const base = await nouvelleBase(true)
    // BASMA HOME (1018) appartient au profil 18 ; on lui donne le rôle de modérateur pour le test.
    await admin(base, `update public.profils set roles = array['acheteur', 'vendeur', 'moderateur'] where id = $1`, [id('18')])
    await admin(
      base,
      `insert into public.signalements (cible_type, cible_id, motif, auteur_id, details)
       values ('vendeur', $1, 'contrefacon', $2, 'Signalement fictif sur BASMA HOME')`,
      [id('1018'), AICHA],
    )
    rendreApp(await enTantQue(id('18'), base), '/console/signalements')
    const carte = (await screen.findAllByTestId('signalement')).find((c) => texte(c).includes('Signalement fictif sur BASMA HOME'))!
    expect(within(carte).getByTestId('signalement-sur-moi')).toHaveTextContent(
      "Ce signalement concerne votre propre atelier : un autre membre de l'équipe doit le traiter.",
    )
    expect(within(carte).queryByRole('button', { name: 'Classer sans suite' })).not.toBeInTheDocument()
    // Les autres signalements restent à sa portée.
    const autre = (await screen.findAllByTestId('signalement')).find((c) => texte(c).includes('Le grenier de Samira'))!
    expect(within(autre).getByRole('button', { name: 'Classer sans suite' })).toBeInTheDocument()
  })
})

describe('BM-03 · interrupteurs', () => {
  it('éteindre (avec confirmation), essayer avec une personne, puis rallumer : tout est journalisé', async () => {
    const u = userEvent.setup()
    const base = await nouvelleBase(true)
    rendreApp(await enTantQue(ADMIN, base), '/console/interrupteurs')
    const carte = await screen.findByTestId('interrupteur-signaler')
    expect(carte).toHaveAttribute('data-allume', 'true')
    expect(within(carte).getByRole('heading', { name: 'Bouton Signaler' })).toBeInTheDocument()

    await u.click(within(carte).getByRole('switch', { name: 'Allumé pour tout le monde' }))
    expect(texte(within(carte).getByText(/pour tout le monde \?$/))).toBe('Éteindre « Bouton Signaler » pour tout le monde ?')
    await u.click(within(carte).getByRole('button', { name: 'Éteindre' }))
    await waitFor(() => expect(screen.getByTestId('interrupteur-signaler')).toHaveAttribute('data-allume', 'false'))

    // Essai avec Leïla seulement.
    const c2 = screen.getByTestId('interrupteur-signaler')
    await u.click(within(c2).getByRole('button', { name: 'Ajouter une personne' }))
    await u.type(within(c2).getByLabelText('Chercher une personne'), 'Leïla')
    await u.click(await within(c2).findByRole('button', { name: "Ajouter Leïla Benali à l'essai" }))
    await waitFor(() => expect(texte(screen.getByTestId('interrupteur-signaler'))).toContain('Éteint, sauf pour les personnes en essai (1)'))
    const [i] = await admin<{ allume: boolean; pour_profils: string[] }>(base, `select allume, pour_profils from public.interrupteurs where nom = 'signaler'`)
    expect(i).toEqual({ allume: false, pour_profils: [LEILA] })
    // Le serveur l'applique : Leïla voit le bouton, Mehdi non.
    expect((await rpc<Record<string, boolean>>(base, LEILA, 'lister_interrupteurs')).signaler).toBe(true)
    expect((await rpc<Record<string, boolean>>(base, MEHDI, 'lister_interrupteurs')).signaler).not.toBe(true)

    await u.click(within(screen.getByTestId('interrupteur-signaler')).getByRole('button', { name: "Retirer Leïla Benali de l'essai" }))
    await waitFor(() => expect(texte(screen.getByTestId('interrupteur-signaler'))).toContain('Personne en essai'))
    await u.click(within(screen.getByTestId('interrupteur-signaler')).getByRole('switch', { name: 'Allumé pour tout le monde' }))
    await u.click(within(screen.getByTestId('interrupteur-signaler')).getByRole('button', { name: 'Allumer' }))
    await waitFor(() => expect(screen.getByTestId('interrupteur-signaler')).toHaveAttribute('data-allume', 'true'))

    const actions = (
      await admin<{ action: string; auteur_nom: string }>(base, `select action, auteur_nom from public.journal where cible_type = 'interrupteur' order by id`)
    ).map((a) => `${a.action} · ${a.auteur_nom}`)
    expect(actions).toEqual([
      'interrupteur.eteint · Salma Alaoui',
      'interrupteur.profil_ajoute · Salma Alaoui',
      'interrupteur.profil_retire · Salma Alaoui',
      'interrupteur.allume · Salma Alaoui',
    ])
  })

  it('éteindre la connexion avertit que plus personne ne pourra se connecter', async () => {
    const u = userEvent.setup()
    rendreApp(await enTantQue(MODERATEUR), '/console/interrupteurs')
    const carte = await screen.findByTestId('interrupteur-connexion')
    await u.click(within(carte).getByRole('switch', { name: 'Allumé pour tout le monde' }))
    expect(within(carte).getByText(/plus personne ne pourra se connecter, l'équipe non plus/)).toBeInTheDocument()
    await u.click(within(carte).getByRole('button', { name: 'Annuler' }))
    expect(screen.getByTestId('interrupteur-connexion')).toHaveAttribute('data-allume', 'true')
  })
})

describe('BM-03 · réglages', () => {
  it('l’administratrice change un réglage ; une valeur hors bornes est refusée avant l’envoi', async () => {
    const u = userEvent.setup()
    const base = await nouvelleBase(true)
    rendreApp(await enTantQue(ADMIN, base), '/console/reglages')
    const carte = await screen.findByTestId('reglage-signalements_par_jour_max')
    expect(screen.getByTestId('valeur-signalements_par_jour_max')).toHaveTextContent('10 par jour')
    const champ = within(carte).getByRole('textbox', { name: 'Signalements par personne et par jour Nouvelle valeur' })
    await u.clear(champ)
    await u.type(champ, '0')
    expect(texte(within(carte).getByText(/^Valeur non permise/))).toBe('Valeur non permise. Entre 1 par jour et 1.000 par jour')
    expect(within(carte).getByRole('button', { name: 'Enregistrer' })).toBeDisabled()
    await u.clear(champ)
    await u.type(champ, '١٢') // clavier arabe
    expect(within(carte).getByText('Après enregistrement : 12 par jour')).toBeInTheDocument()
    await u.click(within(carte).getByRole('button', { name: 'Enregistrer' }))
    expect(await within(carte).findByText('Réglage enregistré. Le changement est inscrit au journal.')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByTestId('valeur-signalements_par_jour_max')).toHaveTextContent('12 par jour'))
    expect(texte(screen.getByTestId('reglage-signalements_par_jour_max'))).toContain('Modifié par Salma Alaoui')
    const [l] = await admin<{ action: string; cible_id: string; details: { avant: number; apres: number } }>(
      base,
      `select action, cible_id, details from public.journal where cible_type = 'reglage'`,
    )
    expect(l).toMatchObject({ action: 'reglage.modifie', cible_id: 'signalements_par_jour_max', details: { avant: 10, apres: 12 } })

    // Les montants se saisissent en dirhams et s'affichent en DH.
    const frais = screen.getByTestId('reglage-frais_livraison_fes_medina_centimes')
    expect(texte(screen.getByTestId('valeur-frais_livraison_fes_medina_centimes'))).toBe('20 DH')
    const champFrais = within(frais).getByRole('textbox')
    await u.clear(champFrais)
    await u.type(champFrais, '22,50')
    await u.click(within(frais).getByRole('button', { name: 'Enregistrer' }))
    await waitFor(() => expect(texte(screen.getByTestId('valeur-frais_livraison_fes_medina_centimes'))).toBe('22,50 DH'))
    const [r] = await admin<{ valeur: number }>(base, `select valeur from public.reglages where cle = 'frais_livraison_fes_medina_centimes'`)
    expect(r.valeur).toBe(2250)
  })
})

describe('BM-03 · journal', () => {
  it('filtre par type et « seulement mes actions » ; aucun bouton pour effacer', async () => {
    const u = userEvent.setup()
    rendreApp(await enTantQue(MODERATEUR), '/console/journal')
    const journal = await screen.findByTestId('journal')
    expect(within(journal).getAllByTestId('ligne-journal').length).toBeGreaterThanOrEqual(5)
    await u.click(screen.getByRole('button', { name: 'Signalements' }))
    await waitFor(() =>
      expect(within(screen.getByTestId('journal')).getAllByTestId('ligne-journal').every((l) => l.getAttribute('data-action')?.startsWith('signalement.'))).toBe(true),
    )
    await u.click(screen.getByRole('button', { name: 'Seulement mes actions' }))
    await waitFor(() => {
      const lignes = within(screen.getByTestId('journal')).getAllByTestId('ligne-journal')
      expect(lignes.length).toBeGreaterThan(0)
      expect(lignes.every((l) => texte(l).includes('Karim Saidi a '))).toBe(true)
    })
    expect(screen.getByText(/Le journal est inaltérable/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /effacer|supprimer/i })).not.toBeInTheDocument()
  })
})

describe('BM-03 · le fraudeur', () => {
  it('un nom d’atelier piégé (HTML, accolades) s’affiche comme du texte, partout dans la console', async () => {
    const u = userEvent.setup()
    const base = await nouvelleBase(true)
    const piege = '<img src=x onerror=alert(1)> {{qui}}'
    await admin(
      base,
      `insert into public.vendeurs (id, profil_id, type, nom_atelier, metier, souk, statut, modes_vente)
       values ($1, $2, 'artisan', $3, 'Zelligeur', 'Seffarine', 'en_attente', array['en_stock'])`,
      [id('1035'), AICHA, piege],
    )
    rendreApp(await enTantQue(MODERATEUR, base), '/console/vendeurs?statut=en_attente')
    expect(await screen.findByText(piege)).toBeInTheDocument()
    await u.click(screen.getByRole('link', { name: /Zelligeur/ }))
    expect(await screen.findByRole('heading', { level: 1, name: piege })).toBeInTheDocument()
    await u.click(within(screen.getByTestId('changer-statut')).getByRole('button', { name: "Vérifier l'atelier" }))
    await waitFor(() => expect(texte(screen.getByTestId('historique-vendeur'))).toContain(`Karim Saidi a vérifié l'atelier ${piege}`))
    expect(document.querySelector('img[src="x"]')).toBeNull()
  })
})

describe('BM-03 · bouton « Signaler » (réutilisable)', () => {
  const bouton = <BoutonSignaler cibleType="vendeur" cibleId={DINANDERIE} libelle="Dinanderie Benjelloun" />

  it('interrupteur éteint : aucun bouton', async () => {
    const vierge = await nouvelleBase() // migrations seules : « signaler » est éteint
    rendre(
      <>
        {bouton}
        <Interrupteur nom="signaler" sinon={<p>interrupteurs lus</p>}>
          {null}
        </Interrupteur>
      </>,
      { backend: backendDeTest(vierge) },
    )
    expect(await screen.findByText('interrupteurs lus')).toBeInTheDocument()
    expect(screen.queryByTestId('bouton-signaler')).not.toBeInTheDocument()
  })

  it('un visiteur est invité à se connecter, puis revient sur la page', async () => {
    const u = userEvent.setup()
    rendre(bouton, { backend: await enTantQue(null), chemin: '/atelier/dinanderie?vue=1' })
    await u.click(await screen.findByTestId('bouton-signaler'))
    const fenetre = await screen.findByTestId('fenetre-signaler')
    expect(within(fenetre).getByRole('heading', { name: 'Signaler «\u00A0Dinanderie Benjelloun\u00A0»' })).toBeInTheDocument()
    expect(within(fenetre).getByRole('link', { name: 'Se connecter' })).toHaveAttribute(
      'href',
      `/connexion?retour=${encodeURIComponent('/atelier/dinanderie?vue=1')}`,
    )
  })

  it('une acheteuse signale un atelier ; un second signalement de la même cible est refusé', async () => {
    const u = userEvent.setup()
    const base = await nouvelleBase(true)
    rendre(bouton, { backend: await enTantQue(AICHA, base) })
    await u.click(await screen.findByTestId('bouton-signaler'))
    const fenetre = await screen.findByTestId('fenetre-signaler')
    // Les motifs proposés dépendent de la cible (un atelier ici).
    expect(within(fenetre).getAllByRole('radio').map((r) => (r as HTMLInputElement).value)).toEqual([
      'arnaque',
      'faux_atelier',
      'contrefacon',
      'contenu_offensant',
      'autre',
    ])
    const envoyer = within(fenetre).getByRole('button', { name: 'Envoyer le signalement' })
    expect(envoyer).toBeDisabled()
    // « Autre raison » exige une précision.
    await u.click(within(fenetre).getByRole('radio', { name: 'Autre raison' }))
    expect(within(fenetre).getByLabelText('Précisez le problème (obligatoire)')).toBeInTheDocument()
    expect(envoyer).toBeDisabled()
    await u.click(within(fenetre).getByRole('radio', { name: 'Arnaque ou paiement hors de Basmarket' }))
    await u.type(within(fenetre).getByLabelText('Précisez (facultatif)'), 'On m’a demandé un virement (signalement fictif)')
    await u.click(envoyer)
    expect(await within(fenetre).findByText("Merci, c'est bien reçu.")).toBeInTheDocument()
    const [s] = await admin<{ auteur_id: string; motif: string; statut: string }>(
      base,
      'select auteur_id, motif, statut from public.signalements where cible_id = $1 and auteur_id = $2',
      [DINANDERIE, AICHA],
    )
    expect(s).toEqual({ auteur_id: AICHA, motif: 'arnaque', statut: 'ouvert' })
    await u.click(within(fenetre).getByRole('button', { name: 'Fermer' }))
    await waitFor(() => expect(screen.queryByTestId('fenetre-signaler')).not.toBeInTheDocument())
    // Le focus revient sur le bouton.
    expect(screen.getByTestId('bouton-signaler')).toHaveFocus()

    // Deuxième fois : refusé, message clair.
    await u.click(screen.getByTestId('bouton-signaler'))
    const f2 = await screen.findByTestId('fenetre-signaler')
    await u.click(within(f2).getByRole('radio', { name: 'Contrefaçon ou copie' }))
    await u.click(within(f2).getByRole('button', { name: 'Envoyer le signalement' }))
    expect(await within(f2).findByRole('alert')).toHaveTextContent("Vous avez déjà signalé cet élément : l'équipe s'en occupe.")
  })

  it('un vendeur ne peut pas signaler son propre atelier', async () => {
    const u = userEvent.setup()
    rendre(bouton, { backend: await enTantQue(PROFIL_DINANDERIE) })
    await u.click(await screen.findByTestId('bouton-signaler'))
    const fenetre = await screen.findByTestId('fenetre-signaler')
    await u.click(within(fenetre).getByRole('radio', { name: 'Arnaque ou paiement hors de Basmarket' }))
    await u.click(within(fenetre).getByRole('button', { name: 'Envoyer le signalement' }))
    expect(await within(fenetre).findByRole('alert')).toHaveTextContent('Vous ne pouvez pas signaler votre propre atelier ni ce que vous avez publié.')
  })
})

/** Les décors de zellige de la page : muets (aria-hidden, sans texte ni enfant), et aucun SVG dans le DOM. */
function decors(racine: ParentNode = document.body) {
  const liste = [...racine.querySelectorAll('[data-zellige]')]
  for (const d of liste) {
    expect(d.getAttribute('aria-hidden'), d.outerHTML).toBe('true')
    expect(d.textContent, d.outerHTML).toBe('')
    expect(d.children.length, d.outerHTML).toBe(0)
  }
  expect(racine.querySelectorAll('svg')).toHaveLength(0)
  return liste.map((d) => d.getAttribute('data-zellige'))
}

describe('BM-03 · décor zellige, version sobre (docs/charte-zellige.md)', () => {
  it('la console ne porte que la bande de chevrons : ni rosaces, ni tresse, ni mur', async () => {
    rendreApp(await enTantQue(ADMIN), '/console/vendeurs')
    expect(await screen.findAllByTestId('vendeur-console')).not.toHaveLength(0)
    const motifs = decors()
    // Une bande sous la marque (colonne de l'ordinateur), une sous le menu (téléphone).
    expect(motifs.filter((m) => m === 'chevrons')).toHaveLength(2)
    expect(motifs.filter((m) => m !== 'chevrons' && m !== 'sceau')).toEqual([])
    expect(document.querySelector('.marge-zellige, [class*="marge-zellige"], .cadre-zellige')).toBeNull()
  })

  it('le cadre simple (refus, connexion éteinte) porte aussi les chevrons', async () => {
    rendreApp(await enTantQue(LEILA), '/console')
    expect(await screen.findByTestId('console-refusee')).toBeInTheDocument()
    expect(decors()).toEqual(['chevrons'])
    expect(document.querySelector('header [data-zellige="chevrons"]')).not.toBeNull()
  })

  it('la fenêtre « Signaler » : une bande de chevrons, puis la colombe sur un médaillon une fois envoyé', async () => {
    const u = userEvent.setup()
    const base = await nouvelleBase(true)
    rendre(<BoutonSignaler cibleType="vendeur" cibleId={DINANDERIE} libelle="Dinanderie Benjelloun" />, {
      backend: await enTantQue(SOPHIE, base),
    })
    await u.click(await screen.findByTestId('bouton-signaler'))
    const fenetre = await screen.findByTestId('fenetre-signaler')
    expect(decors(fenetre)).toEqual(['chevrons'])
    // La bande est au bord de la fenêtre, avant le titre, jamais sous un texte.
    expect(fenetre.firstElementChild?.getAttribute('data-zellige')).toBe('chevrons')
    await u.click(within(fenetre).getByRole('radio', { name: 'Contrefaçon ou copie' }))
    await u.click(within(fenetre).getByRole('button', { name: 'Envoyer le signalement' }))
    const statut = await within(fenetre).findByRole('status')
    expect(statut).toHaveTextContent("Merci, c'est bien reçu.")
    expect(decors(fenetre)).toEqual(['chevrons', 'medaillon-table'])
    const medaillon = within(statut).getByText('🕊️')
    expect(medaillon).toHaveAttribute('aria-hidden', 'true')
    expect(within(statut).getByText("Merci, c'est bien reçu.").closest('[data-zellige]')).toBeNull()
  })
})

describe('BM-03 · en arabe (Karim)', () => {
  it('la console passe de droite à gauche, menu et accueil traduits', async () => {
    await i18n.changeLanguage('ar')
    rendreApp(await enTantQue(MODERATEUR), '/console')
    expect(await screen.findByRole('heading', { level: 1, name: 'مرحبا Karim' })).toBeInTheDocument()
    expect(document.documentElement.dir).toBe('rtl')
    expect(screen.getAllByRole('navigation', { name: 'قائمة لوحة الإدارة' }).length).toBeGreaterThan(0)
    expect((await menu('البائعون')).getAttribute('href')).toBe('/console/vendeurs')
    expect(screen.getAllByTestId('role-console')[0]).toHaveTextContent('مشرف')
  })
})
