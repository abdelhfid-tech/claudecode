/**
 * BM-03 · relecture, tour 2, côté écrans et textes. Chaque test rejoue un
 * défaut relevé à la contre-relecture et échouait avant la correction.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { cleanup, configure, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import i18n from '../../src/i18n'
import fr from '../../src/i18n/locales/fr.json'
import ar from '../../src/i18n/locales/ar.json'
import en from '../../src/i18n/locales/en.json'
import es from '../../src/i18n/locales/es.json'
import zgh from '../../src/i18n/locales/zgh.json'
import { BackendProvider } from '../../src/data/backend'
import type { PgliteBackend } from '../../src/data/demo/pglite-backend'
import { codeErreurSql } from '../../src/data/types'
import { InterrupteursProvider } from '../../src/features/interrupteurs/Interrupteurs'
import { BoutonSignaler } from '../../src/features/signalements/BoutonSignaler'
import { formaterDh } from '../../src/lib/argent'
import { routes } from '../../src/routes'
import { admin, backendDeTest, nouvelleBase, rpc, type Base } from '../aide/base'
import { rendre } from '../aide/rendu'

configure({ asyncUtilTimeout: 8000 })

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage('fr')
})

const id = (fin: string) => `00000000-0000-4000-8000-${fin.padStart(12, '0')}`
const ADMIN = id('a1')
const MODERATEUR = id('a2')
const AICHA = id('35')
const DINANDERIE = id('1011')
const BAZAR = id('1017')
const MAROQUINERIE_TAZI = id('1012')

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

function texte(el: Element | null): string {
  return (el?.textContent ?? '').replace(/\s+/g, ' ').trim()
}

describe('BM-03 relecture 2 · catégorie interdite (R6)', () => {
  it('ses noms existants ne se modifient pas à l’écran ; une langue qui manque reste à remplir', async () => {
    const [{ id: alimentaire }] = await admin<{ id: string }>(db, `select id from public.categories where code = 'alimentaire'`)
    rendreApp(await enTantQue(ADMIN), `/console/categories/${alimentaire}`)
    const nomFr = await screen.findByLabelText(/^Français/)
    for (const l of ['Français', 'العربية', 'English', 'Español']) {
      expect(screen.getByLabelText(new RegExp(`^${l}`)), l).toBeDisabled()
    }
    // Le nom amazigh manque : il s'ajoute.
    const nomZgh = screen.getByLabelText(/^ⵜⴰⵎⴰⵣⵉⵖⵜ/)
    expect(nomZgh).toBeEnabled()
    expect(nomFr).toHaveValue('Alimentaire')
    const aide = screen.getByTestId('noms-r6')
    expect(texte(aide)).toBe(texte({ textContent: fr.console.categories.noms_r6_aide } as Element))
    expect(nomFr.getAttribute('aria-describedby')).toBe(aide.parentElement!.id)
    // L'administrateur ajoute le nom amazigh ; les autres noms partent tels quels.
    const u = userEvent.setup()
    await u.type(nomZgh, 'ⵜⵉⵖⵔⵉⵡⵉⵏ')
    await u.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(await screen.findByText(fr.console.categories.enregistree)).toBeInTheDocument()
    const [{ noms }] = await admin<{ noms: Record<string, string> }>(db, `select noms from public.categories where id = $1`, [alimentaire])
    expect(noms).toMatchObject({ fr: 'Alimentaire', en: 'Food', zgh: 'ⵜⵉⵖⵔⵉⵡⵉⵏ' })
    // Une catégorie ordinaire, elle, se renomme toujours.
    cleanup()
    const [{ id: cuir }] = await admin<{ id: string }>(db, `select id from public.categories where code = 'cuir'`)
    rendreApp(await enTantQue(ADMIN), `/console/categories/${cuir}`)
    expect(await screen.findByLabelText(/^Français/)).toBeEnabled()
    expect(screen.queryByTestId('noms-r6')).not.toBeInTheDocument()
  })

  it('un nom avec un emoji ou une lettre d’une autre écriture : le refus est expliqué', async () => {
    const u = userEvent.setup()
    rendreApp(await enTantQue(ADMIN), '/console/categories/nouvelle')
    await u.type(await screen.findByLabelText(/^Français/), 'Poterie \u{1f3fa}')
    await u.click(screen.getByRole('button', { name: 'Créer la catégorie' }))
    expect(await screen.findByText(fr.erreurs.nom_categorie_ecriture)).toBeInTheDocument()
  })
})

describe('BM-03 relecture 2 · signalements', () => {
  it('le membre qui a signalé une cible ne décide d’aucun de ses signalements : l’écran le dit sur chacun', async () => {
    const base = await nouvelleBase(true)
    await rpc(base, MODERATEUR, 'signaler', {
      p_cible_type: 'vendeur',
      p_cible_id: BAZAR,
      p_motif: 'contrefacon',
      p_details: 'Vu par le modérateur au souk (fictif)',
    })
    rendreApp(await enTantQue(MODERATEUR, base), '/console/signalements')
    const cartes = (await screen.findAllByTestId('signalement')).filter((c) => texte(c).includes('Bazar Attarine'))
    // Le sien et ceux de Leïla et Carlos sur le même atelier.
    expect(cartes).toHaveLength(3)
    for (const carte of cartes) {
      expect(texte(within(carte).getByTestId('signalement-par-moi'))).toBe(
        "Vous avez vous-même envoyé un signalement sur cet élément : un autre membre de l'équipe en décidera.",
      )
      expect(within(carte).queryByRole('button', { name: "Suspendre l'atelier" })).not.toBeInTheDocument()
      expect(within(carte).queryByRole('button', { name: 'Classer sans suite' })).not.toBeInTheDocument()
    }
  })

  it('un motif de retrait fait de ponctuation seule (« ..... ») est bloqué à l’écran', async () => {
    const u = userEvent.setup()
    const base = await nouvelleBase(true)
    rendreApp(await enTantQue(ADMIN, base), '/console/signalements')
    const carte = (await screen.findAllByTestId('signalement')).find((c) => texte(c).includes('Bazar Attarine'))!
    await u.click(within(carte).getByRole('button', { name: "Suspendre l'atelier" }))
    const confirmer = within(carte).getByRole('button', { name: 'Confirmer le retrait' })
    const motif = within(carte).getByLabelText('Motif du retrait (obligatoire)')
    for (const essai of ['.....', '— — — — —', 'ok ! ok']) {
      await u.clear(motif)
      await u.type(motif, essai)
      expect(confirmer, essai).toBeDisabled()
      expect(texte(carte), essai).toContain('Motif trop court : écrivez au moins 5 lettres ou chiffres.')
    }
    await u.clear(motif)
    await u.type(motif, 'غش واضح')
    expect(confirmer).toBeEnabled()
  })

  it('« Autre raison » avec « ... » : l’envoi reste bloqué et l’écran dit pourquoi', async () => {
    const u = userEvent.setup()
    const base = await nouvelleBase(true)
    rendre(<BoutonSignaler cibleType="vendeur" cibleId={DINANDERIE} libelle="Dinanderie Benjelloun" />, {
      backend: await enTantQue(AICHA, base),
    })
    await u.click(await screen.findByTestId('bouton-signaler'))
    const fenetre = await screen.findByTestId('fenetre-signaler')
    await u.click(within(fenetre).getByRole('radio', { name: 'Autre raison' }))
    const precision = within(fenetre).getByLabelText('Précisez le problème (obligatoire)')
    const envoyer = within(fenetre).getByRole('button', { name: 'Envoyer le signalement' })
    await u.type(precision, '...')
    expect(envoyer).toBeDisabled()
    expect(precision).toHaveAttribute('aria-invalid', 'true')
    expect(within(fenetre).getByTestId('precision-manquante')).toHaveTextContent(fr.erreurs.details_requis)
    await u.clear(precision)
    await u.type(precision, 'Pièce différente de la photo (fictif)')
    expect(envoyer).toBeEnabled()
    expect(within(fenetre).queryByTestId('precision-manquante')).not.toBeInTheDocument()
  })
})

describe('BM-03 relecture 2 · fiche vendeur', () => {
  it('un motif de suspension fait de ponctuation seule est bloqué à l’écran', async () => {
    const u = userEvent.setup()
    rendreApp(await enTantQue(ADMIN), `/console/vendeurs/${MAROQUINERIE_TAZI}`)
    const formulaire = await screen.findByTestId('changer-statut')
    await u.click(within(formulaire).getByRole('radio', { name: 'Suspendu' }))
    const bouton = within(formulaire).getByRole('button', { name: "Suspendre l'atelier" })
    const motif = within(formulaire).getByLabelText('Motif de la suspension (obligatoire)')
    await u.type(motif, '.....')
    expect(bouton).toBeDisabled()
    expect(motif).toHaveAttribute('aria-invalid', 'true')
    expect(texte(formulaire)).toContain('Motif trop court : écrivez au moins 5 lettres ou chiffres.')
  })
})

describe('BM-03 relecture 2 · textes et formats', () => {
  it('l’arabe ne parle plus d’un signalement « مؤسّس » (mot savant) dans la console ni dans la confirmation publique', () => {
    expect(ar.console.signalements.aide_retenu).not.toMatch(/مؤسّس|مؤسس/)
    expect(ar.console.signaler.suite).not.toMatch(/مؤسّس|مؤسس/)
    expect(JSON.stringify(ar)).not.toMatch(/مؤسّس|مؤسس/)
  })

  it('« DH » ne passe jamais seul à la ligne : espace insécable entre le nombre et l’unité', () => {
    expect(formaterDh(100_000, 'fr')).toBe('1.000\u00a0DH')
    expect(formaterDh(100_000, 'ar')).toMatch(/\u00a0د\.م\.$/)
    expect(formaterDh(100_000, 'ar')).not.toMatch(/ /)
  })

  it('français : espace insécable avant le deux-points de « demande modifiée »', () => {
    expect(fr.erreurs.demande_modifiee).toContain('\u00a0:')
    expect(fr.erreurs.demande_modifiee).not.toMatch(/ [:;!?]/)
  })

  it('un interblocage ou un conflit de sérialisation devient « conflit_simultane », traduit dans les 5 langues', () => {
    expect(codeErreurSql('deadlock detected', '40P01')).toBe('conflit_simultane')
    expect(codeErreurSql('could not serialize access due to concurrent update', '40001')).toBe('conflit_simultane')
    expect(codeErreurSql('signalement_deja_traite', '40P01')).toBe('signalement_deja_traite')
    for (const [l, f] of Object.entries({ fr, ar, en, es, zgh })) {
      expect(f.erreurs.conflit_simultane, l).toBeTypeOf('string')
      expect(f.erreurs.nom_categorie_ecriture, l).toBeTypeOf('string')
      expect(f.console.categories.noms_r6_aide, l).toBeTypeOf('string')
    }
  })

  it('en arabe, les rôles d’une personne sont séparés par la virgule arabe, pas par une virgule latine', async () => {
    const u = userEvent.setup()
    await i18n.changeLanguage('ar')
    rendreApp(await enTantQue(ADMIN), '/console/interrupteurs')
    const c = await screen.findByTestId('interrupteur-signaler')
    await u.click(within(c).getByRole('button', { name: ar.console.interrupteurs.ajouter_personne }))
    await u.type(within(c).getByLabelText(ar.console.interrupteurs.chercher), 'Rachid')
    const ajouter = await within(c).findByRole('button', {
      name: ar.console.interrupteurs.ajouter_a_essai.replace('{{nom}}', 'Rachid Chraïbi'),
    })
    const ligne = ajouter.closest('li')!
    expect(ligne.textContent).toContain(`${ar.comptes.roles.acheteur}، ${ar.comptes.roles.vendeur}`)
    expect(ligne.textContent).not.toContain(', ')
  })
})
