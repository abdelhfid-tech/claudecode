/**
 * BM-03 · relecture, côté écrans. Chaque test rejoue un défaut trouvé en
 * relecture (captures du testeur) et échouait avant la correction.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { cleanup, configure, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import i18n from '../../src/i18n'
import fr from '../../src/i18n/locales/fr.json'
import ar from '../../src/i18n/locales/ar.json'
import en from '../../src/i18n/locales/en.json'
import { BackendProvider } from '../../src/data/backend'
import type { PgliteBackend } from '../../src/data/demo/pglite-backend'
import { InterrupteursProvider } from '../../src/features/interrupteurs/Interrupteurs'
import { cleAction, formaterNombre, locale } from '../../src/features/console/format'
import { formaterDh } from '../../src/lib/argent'
import { routes } from '../../src/routes'
import { admin, backendDeTest, nouvelleBase, rpc, type Base } from '../aide/base'

configure({ asyncUtilTimeout: 8000 })

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage('fr')
})

const id = (fin: string) => `00000000-0000-4000-8000-${fin.padStart(12, '0')}`
const ADMIN = id('a1') // Salma Alaoui
const MODERATEUR = id('a2') // Karim Saidi
const LEILA = id('31')
const DINANDERIE = id('1011') // vérifié
const BAZAR = id('1017') // deux signalements ouverts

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

describe('BM-03 relecture · journal', () => {
  it('une action inconnue de la console s’affiche telle quelle, jamais comme une action de la console', async () => {
    // Une ligne forgée avant la correction (« vendeur.en.attente », relecture : forge.mjs) et une
    // action d'une autre brique : ni phrase de la console, ni motif repris des détails.
    const base = await nouvelleBase(true)
    await admin(
      base,
      `insert into public.journal (auteur_id, auteur_nom, auteur_roles, action, cible_type, cible_id, cible_libelle, details) values
        ($1, 'Karim Saidi', '{moderateur}', 'vendeur.en.attente', 'vendeur', $2, 'Dinanderie Benjelloun', '{"motif": "Fraude avérée (ligne forgée)"}'),
        ($1, 'Karim Saidi', '{moderateur}', 'vendeur.verifiee', 'vendeur', $2, 'Dinanderie Benjelloun', '{"motif": "Vérifié (ligne forgée)"}')`,
      [MODERATEUR, DINANDERIE],
    )
    rendreApp(await enTantQue(ADMIN, base), `/console/vendeurs/${DINANDERIE}`)
    const historique = await screen.findByTestId('historique-vendeur')
    const lignes = within(historique).getAllByTestId('ligne-journal')
    const forgee = lignes.find((l) => l.getAttribute('data-action') === 'vendeur.en.attente')!
    expect(texte(forgee)).toContain('Karim Saidi · vendeur.en.attente · Dinanderie Benjelloun')
    expect(texte(historique)).not.toContain('a remis en attente')
    expect(texte(historique)).not.toContain('forgée')
    expect(texte(lignes.find((l) => l.getAttribute('data-action') === 'vendeur.verifiee') ?? null)).toContain('vendeur.verifiee')
    // La clé de traduction n'existe que pour les actions exactes de la console.
    expect(cleAction('vendeur.en_attente')).toBe('vendeur_en_attente')
    for (const a of ['vendeur.en.attente', 'vendeur_en.attente', 'interrupteur.profil.ajoute', 'vendeur.verifie.manuel']) {
      expect(cleAction(a), a).toBe('inconnue')
    }
  })

  it('en arabe, une catégorie du journal porte son nom arabe ; le journal se lit par pages de 50', async () => {
    const base = await nouvelleBase(true)
    const [{ id: cuir }] = await admin<{ id: string }>(base, `select id from public.categories where code = 'cuir'`)
    await rpc(base, ADMIN, 'modifier_categorie', { p_categorie_id: cuir, p_modifs: { taux_commission_pb: 900 } })
    // 60 lignes de plus : la première page en montre 50.
    await admin(
      base,
      `select public.journal_ecrire('essai.note', 'essai', g::text, 'Essai ' || g, '{}'::jsonb) from generate_series(1, 60) g`,
    )
    await i18n.changeLanguage('ar')
    rendreApp(await enTantQue(ADMIN, base), '/console/journal?type=categorie')
    const ligne = (await screen.findAllByTestId('ligne-journal')).find((l) => l.getAttribute('data-action') === 'categorie.modifiee')!
    expect(texte(ligne)).toContain('الجلد')
    expect(texte(ligne)).not.toContain('Cuir')
    cleanup()
    await i18n.changeLanguage('fr')
    rendreApp(await enTantQue(ADMIN, base), '/console/journal')
    await waitFor(() => expect(screen.getAllByTestId('ligne-journal')).toHaveLength(50))
    expect(screen.getByRole('button', { name: 'Voir plus ancien' })).toBeInTheDocument()
  })
})

describe('BM-03 relecture · interrupteurs', () => {
  it('en arabe, la description (en français) est isolée du nom de code ; la recherche montre la fin du numéro seulement', async () => {
    const u = userEvent.setup()
    await i18n.changeLanguage('ar')
    rendreApp(await enTantQue(ADMIN), '/console/interrupteurs')
    const carte = await screen.findByTestId('interrupteur-devenir_vendeur')
    const description = carte.querySelector('bdi[dir="auto"]')
    expect(description).not.toBeNull()
    expect(description!.textContent).toBe("BM-02 · Parcours « Devenir vendeur » dans l'onglet Vendre")
    // Sur sa propre ligne : le nom de code est dans un autre paragraphe.
    expect(description!.parentElement).toHaveAttribute('data-testid', 'interrupteur-description')
    expect(description!.parentElement!.querySelector('code')).toBeNull()
    expect(carte.querySelector('code[dir="ltr"]')?.textContent).toBe('devenir_vendeur')
    cleanup()

    await i18n.changeLanguage('fr')
    rendreApp(await enTantQue(ADMIN), '/console/interrupteurs')
    const c = await screen.findByTestId('interrupteur-signaler')
    await u.click(within(c).getByRole('button', { name: 'Ajouter une personne' }))
    await u.type(within(c).getByLabelText('Chercher une personne'), 'Leïla')
    await within(c).findByRole('button', { name: "Ajouter Leïla Benali à l'essai" })
    const [{ telephone }] = await admin<{ telephone: string }>(db, 'select telephone from public.profils where id = $1', [LEILA])
    const chiffres = telephone.replace(/\D/g, '')
    const fin = within(c).getByText(`tél. finissant par ${chiffres.slice(-4)}`)
    expect(fin).toHaveClass('whitespace-nowrap')
    // Le numéro complet n'est plus envoyé à l'écran (R8).
    expect(texte(c).replace(/\D/g, '')).not.toContain(chiffres.slice(-9))
  })
})

describe('BM-03 relecture · fiche catégorie', () => {
  it('une erreur du serveur s’efface dès qu’on corrige le formulaire', async () => {
    const u = userEvent.setup()
    rendreApp(await enTantQue(ADMIN), '/console/categories/nouvelle')
    const nom = await screen.findByLabelText(/^Français/)
    await u.type(nom, 'Céramique !')
    await u.click(screen.getByRole('button', { name: 'Créer la catégorie' }))
    expect(await screen.findByText('Une catégorie porte déjà ce nom.')).toBeInTheDocument()
    await u.type(nom, 'x')
    expect(screen.queryByText('Une catégorie porte déjà ce nom.')).not.toBeInTheDocument()
    // Même chose avec le taux.
    await u.clear(nom)
    await u.type(nom, 'Céramique')
    await u.click(screen.getByRole('button', { name: 'Créer la catégorie' }))
    expect(await screen.findByText('Une catégorie porte déjà ce nom.')).toBeInTheDocument()
    await u.type(screen.getByLabelText('Taux de commission'), '5')
    expect(screen.queryByText('Une catégorie porte déjà ce nom.')).not.toBeInTheDocument()
  })

  it('en lecture seule (modérateur), les champs ont l’air inactifs, pas seulement désactivés', async () => {
    const u = userEvent.setup()
    rendreApp(await enTantQue(MODERATEUR), '/console/categories')
    await u.click(await screen.findByTestId('categorie-ceramique'))
    const nom = await screen.findByLabelText(/^Français/)
    expect(nom).toBeDisabled()
    expect(nom.className).toMatch(/disabled:bg-chaux-fonce/)
    expect(nom.className).toMatch(/disabled:cursor-not-allowed/)
  })

  it('en arabe, l’exemple de commission ne finit pas par un double point', async () => {
    await i18n.changeLanguage('ar')
    rendreApp(await enTantQue(ADMIN), '/console/categories/nouvelle')
    const aide = await screen.findByText((_, el) => el?.tagName === 'P' && (el.textContent ?? '').startsWith('على قطعة بيعت'))
    expect(aide.textContent).not.toMatch(/\.\s*\.\s*$/)
    expect(aide.textContent!.trim().endsWith(formaterDh(90_000, 'ar').trim())).toBe(true)
  })
})

describe('BM-03 relecture · signalements', () => {
  it('trois choix de même poids : la couleur du danger n’apparaît qu’au moment de confirmer un retrait', async () => {
    const u = userEvent.setup()
    const base = await nouvelleBase(true)
    rendreApp(await enTantQue(ADMIN, base), '/console/signalements')
    const carte = (await screen.findAllByTestId('signalement')).find((c) => texte(c).includes('Bazar Attarine'))!
    for (const nom of ["Suspendre l'atelier", 'Fondé, sans retrait', 'Classer sans suite']) {
      const b = within(carte).getByRole('button', { name: nom })
      expect(b).toHaveClass('btn-secondaire')
      expect(b).not.toHaveClass('btn-danger')
    }
    await u.click(within(carte).getByRole('button', { name: "Suspendre l'atelier" }))
    const confirmer = within(carte).getByRole('button', { name: 'Confirmer le retrait' })
    expect(confirmer).toHaveClass('btn-danger')
    // Un motif de moins de 5 lettres ou chiffres ne passe pas, et l'écran dit pourquoi.
    const motif = within(carte).getByLabelText('Motif du retrait (obligatoire)')
    await u.type(motif, 'Non')
    expect(confirmer).toBeDisabled()
    expect(texte(carte)).toContain('Motif trop court : écrivez au moins 5 lettres ou chiffres.')
    await u.type(motif, ' conforme (fictif)')
    expect(confirmer).toBeEnabled()
  })

  it('le membre de l’équipe qui a envoyé un signalement ne le décide pas : l’écran le lui dit', async () => {
    const base = await nouvelleBase(true)
    await rpc(base, MODERATEUR, 'signaler', {
      p_cible_type: 'vendeur',
      p_cible_id: id('1013'),
      p_motif: 'contrefacon',
      p_details: 'Signalé par le modérateur (fictif)',
    })
    rendreApp(await enTantQue(MODERATEUR, base), '/console/signalements')
    const carte = (await screen.findAllByTestId('signalement')).find((c) => texte(c).includes('Signalé par le modérateur'))!
    expect(texte(within(carte).getByTestId('signalement-par-moi'))).toBe(
      "Vous avez vous-même envoyé un signalement sur cet élément : un autre membre de l'équipe en décidera.",
    )
    expect(within(carte).queryByRole('button', { name: 'Classer sans suite' })).not.toBeInTheDocument()
  })

  it('une liste coupée à 500 lignes le dit', async () => {
    const base = await nouvelleBase(true)
    await admin(
      base,
      `insert into public.signalements (cible_type, cible_id, motif, details, statut)
       select 'vendeur', $1, 'arnaque', 'Signalement fictif ' || g, 'ouvert' from generate_series(1, 500) g`,
      [BAZAR],
    )
    rendreApp(await enTantQue(ADMIN, base), '/console/signalements')
    expect(await screen.findByTestId('liste-tronquee', {}, { timeout: 20_000 })).toHaveTextContent(
      'Seules les 500 premières lignes sont affichées : précisez la recherche ou le filtre.',
    )
  }, 60_000)
})

describe('BM-03 relecture · textes', () => {
  it('le libellé « fondé, sans retrait » n’est plus ambigu en arabe ni en anglais', () => {
    expect(ar.console.signalements.retenir).toBe('بلاغ صحيح، دون سحب')
    expect(en.console.signalements.retenir).toBe('Upheld, no removal')
  })

  it('français de la console : espace insécable avant « ; : ! ? % » » et après « « » (le signe ne passe jamais seul à la ligne)', () => {
    const fautes: string[] = []
    const verifier = (cle: string, v: unknown) => {
      if (typeof v === 'string') {
        if (/ [;:!?%»]|« /.test(v)) fautes.push(`${cle} : ${v}`)
      } else if (v && typeof v === 'object') {
        for (const [k, x] of Object.entries(v)) verifier(`${cle}.${k}`, x)
      }
    }
    verifier('console', fr.console)
    const erreursBm03 = [
      'action_journal_invalide', 'action_journal_reservee', 'categorie_existe', 'categorie_inconnue', 'categorie_interdite_r6',
      'cible_inconnue', 'cible_type_invalide', 'conflit_simultane', 'decision_invalide', 'decision_sur_soi_interdite',
      'decision_sur_son_signalement_interdite', 'demande_modifiee', 'details_requis', 'filtre_invalide', 'journal_inalterable',
      'motif_signalement_invalide', 'motif_trop_court', 'nom_categorie_ecriture', 'nom_categorie_invalide', 'reglage_inconnu',
      'retrait_indisponible',
      'signalement_deja_fait', 'signalement_deja_traite', 'signalement_inconnu', 'signalement_sur_soi_interdit',
      'taux_commission_invalide', 'trop_de_signalements', 'valeur_reglage_invalide',
    ] as const
    for (const k of erreursBm03) {
      expect(fr.erreurs[k], k).toBeTypeOf('string')
      verifier(`erreurs.${k}`, fr.erreurs[k])
    }
    expect(fautes).toEqual([])
  })

  it('les nombres de la console suivent les usages du Maroc, comme les prix (« 1.000 » et « 1.000 DH »)', () => {
    expect(locale('fr')).toBe('fr-MA')
    expect(locale('ar')).toBe('ar-MA')
    expect(locale('zgh')).toBe('fr-MA')
    expect(formaterNombre(1000, 'fr')).toBe('1.000')
    // Espace insécable entre le nombre et l'unité : « DH » ne passe jamais seul à la ligne.
    expect(formaterDh(100_000, 'fr')).toBe('1.000\u00a0DH')
  })
})
