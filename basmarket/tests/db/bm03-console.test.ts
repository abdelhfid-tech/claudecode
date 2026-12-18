import { beforeAll, describe, expect, it } from 'vitest'
import { admin, creerUtilisateur, lireSources, nouvelleBase, rpc, sql, type Base } from '../aide/base'

// Comptes fictifs du seed (supabase/seed.sql, sections BM-02 et BM-03).
const ADMIN = '00000000-0000-4000-8000-0000000000a1'
const MODERATEUR = '00000000-0000-4000-8000-0000000000a2'
const COURSIER = '00000000-0000-4000-8000-0000000000a3'
const VENDEUR_SEFFARINE = '00000000-0000-4000-8000-000000000011'
const VENDEUR_CEDRE = '00000000-0000-4000-8000-000000000013'
const VENDEUR_ATTARINE = '00000000-0000-4000-8000-000000000017'
const LEILA = '00000000-0000-4000-8000-000000000031'
const MEHDI = '00000000-0000-4000-8000-000000000032'
const SOPHIE = '00000000-0000-4000-8000-000000000033'
const CARLOS = '00000000-0000-4000-8000-000000000034'
const AICHA = '00000000-0000-4000-8000-000000000035'
const ATELIER_SEFFARINE = '00000000-0000-4000-8000-000000001011'
const ATELIER_TAZI = '00000000-0000-4000-8000-000000001012'
const ATELIER_CEDRE = '00000000-0000-4000-8000-000000001013'
const ATELIER_POTERIE = '00000000-0000-4000-8000-000000001014'
const ATELIER_TISSAGES = '00000000-0000-4000-8000-000000001015'
const ATELIER_EN_ATTENTE = '00000000-0000-4000-8000-000000001016'
const ATELIER_ATTARINE = '00000000-0000-4000-8000-000000001017'
const ATELIER_GRENIER = '00000000-0000-4000-8000-000000001019'
const ATELIER_SUSPENDU = '00000000-0000-4000-8000-000000001020'
const SIGNALEMENT_ATTARINE_CONTREFACON = '00000000-0000-4000-8000-000000003001'
const SIGNALEMENT_GRENIER = '00000000-0000-4000-8000-000000003002'
const SIGNALEMENT_ATTARINE_ARNAQUE = '00000000-0000-4000-8000-000000003003'
const SIGNALEMENT_REJETE = '00000000-0000-4000-8000-000000003004'
const INCONNU = '00000000-0000-4000-8000-00000000dead'

interface LigneJournal {
  id: number
  auteur_id: string | null
  auteur_nom: string
  auteur_roles: string[]
  action: string
  cible_type: string
  cible_id: string
  cible_libelle: string
  details: Record<string, unknown>
  cree_le: string
}
interface Categorie {
  id: string
  code: string
  noms: Record<string, string>
  taux_commission_pb: number
  ouverte_particuliers: boolean
  interdite: boolean
  interdite_r6: boolean
  ordre: number
}
interface Signalement {
  id: string
  cible_type: string
  cible_id: string
  motif: string
  statut: string
  cible_retiree: boolean
  decision: string | null
  decide_par: string | null
  auteur_id: string | null
  auteur_nom: string | null
  cible_libelle: string | null
  autres_ouverts: number
}
interface Reglage {
  cle: string
  valeur: unknown
  type: string
  minimum: number | null
  maximum: number | null
  unite: string
  brique: string
  en_service: boolean
  modifie_par: string | null
  modifie_par_nom: string | null
}
interface InterrupteurConsole {
  nom: string
  allume: boolean
  pour_profils: { id: string; nom_affiche: string | null; nom_atelier: string | null }[]
}
interface PageJournal {
  lignes: LigneJournal[]
  suivant: number | null
}

function journalSur(db: Base, cible_type: string, cible_id: string) {
  return admin<LigneJournal>(db, 'select * from public.journal where cible_type = $1 and cible_id = $2 order by id', [cible_type, cible_id])
}

async function derniereLigne(db: Base) {
  const [l] = await admin<LigneJournal>(db, 'select * from public.journal order by id desc limit 1')
  return l
}

async function nombreLignes(db: Base) {
  const [{ n }] = await admin<{ n: number }>(db, 'select count(*)::int as n from public.journal')
  return n
}

async function categorie(db: Base, code: string) {
  const [c] = await admin<Categorie>(db, 'select * from public.categories where code = $1', [code])
  return c
}

async function statutVendeur(db: Base, id: string) {
  const [v] = await admin<{ statut: string; motif_statut: string | null }>(
    db,
    'select statut, motif_statut from public.vendeurs where id = $1',
    [id],
  )
  return v
}

async function statutSignalement(db: Base, id: string) {
  const [s] = await admin<{ statut: string }>(db, 'select statut from public.signalements where id = $1', [id])
  return s.statut
}

// Les personnes hors de l'équipe : acheteur, vendeur, coursier, visiteur.
const HORS_EQUIPE: [string, string | null][] = [
  ['un acheteur', LEILA],
  ['un vendeur', VENDEUR_SEFFARINE],
  ['un coursier', COURSIER],
  ['un visiteur', null],
]

describe('BM-03 · critères d’acceptation', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('Tu vérifies un vendeur fictif : son statut change et une ligne apparaît au journal.', async () => {
    const avant = await journalSur(db, 'vendeur', ATELIER_EN_ATTENTE)
    expect((await statutVendeur(db, ATELIER_EN_ATTENTE)).statut).toBe('en_attente')
    const v = await rpc<{ statut: string }>(db, MODERATEUR, 'definir_statut_vendeur', {
      p_vendeur_id: ATELIER_EN_ATTENTE,
      p_statut: 'verifie',
      p_motif: 'Atelier visité au souk Aïn Allou (fictif)',
    })
    expect(v.statut).toBe('verifie')
    expect((await statutVendeur(db, ATELIER_EN_ATTENTE)).statut).toBe('verifie')
    // L'atelier devient public (BM-02).
    expect(await rpc(db, null, 'vendeur_public', { p_vendeur_id: ATELIER_EN_ATTENTE })).not.toBeNull()
    const apres = await journalSur(db, 'vendeur', ATELIER_EN_ATTENTE)
    expect(apres).toHaveLength(avant.length + 1)
    const ligne = apres.at(-1)!
    // Qui, quoi, quand, sur quoi.
    expect(ligne).toMatchObject({
      auteur_id: MODERATEUR,
      auteur_nom: 'Karim Saidi',
      auteur_roles: ['acheteur', 'moderateur'],
      action: 'vendeur.verifie',
      cible_type: 'vendeur',
      cible_id: ATELIER_EN_ATTENTE,
      cible_libelle: 'Babouches Fassi',
    })
    expect(ligne.details).toMatchObject({ avant: 'en_attente', apres: 'verifie', motif: 'Atelier visité au souk Aïn Allou (fictif)' })
    expect(Date.now() - new Date(ligne.cree_le).getTime()).toBeLessThan(60_000)
    // La console montre la ligne : sur la fiche du vendeur et dans le journal.
    const fiche = await rpc<{ journal: LigneJournal[] }>(db, ADMIN, 'console_vendeur', { p_vendeur_id: ATELIER_EN_ATTENTE })
    expect(fiche.journal[0]).toMatchObject({ action: 'vendeur.verifie', auteur_nom: 'Karim Saidi' })
    const page = await rpc<PageJournal>(db, ADMIN, 'console_lister_journal', { p_filtre: { cible_type: 'vendeur' } })
    expect(page.lignes[0]).toMatchObject({ action: 'vendeur.verifie', cible_id: ATELIER_EN_ATTENTE })
  })

  it("Tu passes la commission d'une catégorie de 10 % à 8 %, puis tu reviens à 10 %.", async () => {
    const c = await categorie(db, 'ceramique')
    expect(c.taux_commission_pb).toBe(1000)
    const a8 = await rpc<Categorie>(db, ADMIN, 'modifier_categorie', { p_categorie_id: c.id, p_modifs: { taux_commission_pb: 800 } })
    expect(a8.taux_commission_pb).toBe(800)
    // Le taux que lira BM-05 pour le figer sur chaque ligne de commande.
    expect(await rpc(db, LEILA, 'taux_commission_categorie', { p_categorie_id: c.id })).toBe(800)
    const a10 = await rpc<Categorie>(db, ADMIN, 'modifier_categorie', { p_categorie_id: c.id, p_modifs: { taux_commission_pb: 1000 } })
    expect(a10.taux_commission_pb).toBe(1000)
    expect((await categorie(db, 'ceramique')).taux_commission_pb).toBe(1000)
    const lignes = await journalSur(db, 'categorie', c.id)
    expect(lignes.map((l) => (l.details.changements as Record<string, unknown>).taux_commission_pb)).toEqual([
      { avant: 1000, apres: 800 },
      { avant: 800, apres: 1000 },
    ])
    expect(lignes.every((l) => l.auteur_id === ADMIN && l.action === 'categorie.modifiee' && l.cible_libelle === 'Céramique')).toBe(true)
  })

  it.each(HORS_EQUIPE)("Un compte acheteur qui tape l'adresse de la console est refusé (côté serveur : %s).", async (_, qui) => {
    const appels: [string, Record<string, unknown>][] = [
      ['console_tableau_de_bord', {}],
      ['console_lister_vendeurs', {}],
      ['console_vendeur', { p_vendeur_id: ATELIER_SEFFARINE }],
      ['console_lister_categories', {}],
      ['console_lister_signalements', {}],
      ['console_lister_interrupteurs', {}],
      ['console_chercher_profils', { p_recherche: 'Leïla' }],
      ['console_lister_reglages', {}],
      ['console_lister_journal', {}],
      ['definir_statut_vendeur', { p_vendeur_id: ATELIER_EN_ATTENTE, p_statut: 'verifie' }],
      ['decider_signalement', { p_signalement_id: SIGNALEMENT_ATTARINE_CONTREFACON, p_decision: 'rejete' }],
      ['retirer_cible_signalee', { p_signalement_id: SIGNALEMENT_ATTARINE_CONTREFACON, p_motif: 'Motif fictif' }],
      ['retirer_cible', { p_cible_type: 'vendeur', p_cible_id: ATELIER_ATTARINE, p_motif: 'Motif fictif' }],
      ['creer_categorie', { p_categorie: { noms: { fr: 'Pirate' } } }],
      ['modifier_categorie', { p_categorie_id: INCONNU, p_modifs: { taux_commission_pb: 0 } }],
      ['modifier_reglage', { p_cle: 'signalements_par_jour_max', p_valeur: 99 }],
      ['ajouter_profil_interrupteur', { p_nom: 'signaler', p_profil_id: LEILA }],
      ['retirer_profil_interrupteur', { p_nom: 'signaler', p_profil_id: LEILA }],
      ['journaliser', { p_action: 'faux.action', p_cible_type: 'vendeur' }],
      ['basculer_interrupteur', { p_nom: 'signaler', p_allume: false }],
    ]
    for (const [fonction, args] of appels) {
      await expect(rpc(db, qui, fonction, args as never), fonction).rejects.toMatchObject({ code: 'acces_refuse' })
    }
    // Rien n'a bougé.
    expect((await statutVendeur(db, ATELIER_ATTARINE)).statut).toBe('verifie')
    expect(await statutSignalement(db, SIGNALEMENT_ATTARINE_CONTREFACON)).toBe('ouvert')
  })

  it('toutes les fonctions console_* refusent quiconque hors de l’équipe, sans exception', async () => {
    const fonctions = await admin<{ nom: string; args: string[] | null }>(
      db,
      `select p.proname as nom, p.proargnames as args
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.proname like 'console\\_%'`,
    )
    expect(fonctions.length).toBeGreaterThanOrEqual(9)
    for (const f of fonctions) {
      const args = Object.fromEntries((f.args ?? []).map((a) => [a, null]))
      for (const qui of [LEILA, VENDEUR_SEFFARINE, COURSIER, null]) {
        await expect(rpc(db, qui, f.nom, args), `${f.nom} (${qui})`).rejects.toMatchObject({ code: 'acces_refuse' })
      }
    }
  })
})

describe('BM-03 · journal inaltérable', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
    await rpc(db, MODERATEUR, 'definir_statut_vendeur', { p_vendeur_id: ATELIER_EN_ATTENTE, p_statut: 'verifie' })
  })

  it('personne ne modifie, n’efface, ne vide ni n’ajoute directement une ligne, même l’administrateur', async () => {
    const [l] = await admin<{ id: number }>(db, 'select id from public.journal order by id limit 1')
    const n = await nombreLignes(db)
    for (const qui of [ADMIN, MODERATEUR, LEILA, null]) {
      await expect(sql(db, qui, `update public.journal set auteur_nom = 'faux' where id = $1`, [l.id])).rejects.toThrow()
      await expect(sql(db, qui, 'delete from public.journal where id = $1', [l.id])).rejects.toThrow()
      await expect(
        sql(db, qui, `insert into public.journal (action, cible_type, auteur_nom) values ('vendeur.verifie', 'vendeur', 'Faux')`),
      ).rejects.toThrow()
      await expect(sql(db, qui, 'truncate public.journal')).rejects.toThrow()
    }
    expect(await nombreLignes(db)).toBe(n)
  })

  it('même le propriétaire de la base ne peut ni modifier, ni effacer, ni vider le journal', async () => {
    const [l] = await admin<{ id: number; auteur_nom: string }>(db, 'select id, auteur_nom from public.journal order by id limit 1')
    await expect(admin(db, `update public.journal set auteur_nom = 'faux' where id = $1`, [l.id])).rejects.toThrow(/journal_inalterable/)
    await expect(admin(db, 'delete from public.journal where id = $1', [l.id])).rejects.toThrow(/journal_inalterable/)
    await expect(admin(db, 'delete from public.journal')).rejects.toThrow(/journal_inalterable/)
    await expect(admin(db, 'truncate public.journal')).rejects.toThrow(/journal_inalterable/)
    const [apres] = await admin<{ auteur_nom: string }>(db, 'select auteur_nom from public.journal where id = $1', [l.id])
    expect(apres.auteur_nom).toBe(l.auteur_nom)
  })

  it('les fonctions internes d’écriture du journal ne sont pas appelables depuis l’application', async () => {
    for (const qui of [ADMIN, LEILA, null]) {
      await expect(
        rpc(db, qui, 'journal_ecrire', { p_action: 'vendeur.verifie', p_cible_type: 'vendeur', p_cible_id: 'x' }),
      ).rejects.toThrow(/permission denied/)
      await expect(rpc(db, qui, 'profils_pour_journal', { p_ids: `{${LEILA}}` })).rejects.toThrow(/permission denied/)
    }
  })

  it('seule l’équipe lit le journal ; une personne hors équipe ne voit aucune ligne', async () => {
    expect((await sql(db, ADMIN, 'select id from public.journal')).length).toBeGreaterThan(0)
    expect((await sql(db, MODERATEUR, 'select id from public.journal')).length).toBeGreaterThan(0)
    for (const qui of [LEILA, VENDEUR_SEFFARINE, COURSIER]) {
      expect(await sql(db, qui, 'select id from public.journal')).toEqual([])
    }
    await expect(sql(db, null, 'select id from public.journal')).rejects.toThrow(/permission denied/)
  })

  it('journaliser (pour les briques suivantes) : l’équipe seulement, au nom de la personne connectée', async () => {
    const r = await rpc<{ id: number }>(db, ADMIN, 'journaliser', {
      p_action: 'commande.annulee',
      p_cible_type: 'commande',
      p_cible_id: 'C-001',
      p_cible_libelle: 'Commande fictive',
      p_details: { motif: 'Rupture de stock (fictif)' },
    })
    const l = await derniereLigne(db)
    expect(l).toMatchObject({
      id: r.id,
      auteur_id: ADMIN,
      auteur_nom: 'Salma Alaoui',
      action: 'commande.annulee',
      cible_id: 'C-001',
      details: { motif: 'Rupture de stock (fictif)' },
    })
    for (const [p_action, p_cible_type] of [
      ['sans_point', 'commande'],
      ['Majuscule.action', 'commande'],
      ['commande.annulee', 'Commande'],
      ['commande.annulee', ''],
    ]) {
      await expect(rpc(db, ADMIN, 'journaliser', { p_action, p_cible_type }), p_action).rejects.toMatchObject({
        code: 'action_journal_invalide',
      })
    }
    await expect(
      rpc(db, ADMIN, 'journaliser', { p_action: 'commande.annulee', p_cible_type: 'commande', p_details: [1, 2] }),
    ).rejects.toMatchObject({ code: 'action_journal_invalide' })
    await expect(
      rpc(db, ADMIN, 'journaliser', { p_action: 'commande.annulee', p_cible_type: 'commande', p_cible_id: 'x'.repeat(101) }),
    ).rejects.toMatchObject({ code: 'action_journal_invalide' })
  })

  it('journaliser refuse les actions que seule la console écrit : personne n’inscrit « a vérifié l’atelier » sans l’avoir fait', async () => {
    const n = await nombreLignes(db)
    for (const p_action of [
      'vendeur.verifie',
      'vendeur.suspendu',
      'categorie.modifiee',
      'signalement.rejete',
      'interrupteur.allume',
      'interrupteur.cree',
      'reglage.modifie',
    ]) {
      await expect(
        rpc(db, ADMIN, 'journaliser', { p_action, p_cible_type: 'vendeur', p_cible_id: ATELIER_CEDRE }),
        p_action,
      ).rejects.toMatchObject({ code: 'action_journal_reservee' })
    }
    expect(await nombreLignes(db)).toBe(n)
    // Une action d'une autre brique sur le même objet reste permise.
    await rpc(db, MODERATEUR, 'journaliser', { p_action: 'vendeur.appele', p_cible_type: 'vendeur', p_cible_id: ATELIER_CEDRE })
    expect(await derniereLigne(db)).toMatchObject({ action: 'vendeur.appele', auteur_id: MODERATEUR })
  })

  it('les changements faits par la base elle-même (migrations, données fictives) ne sont pas des actions de l’équipe', async () => {
    // Le seed allume tous les interrupteurs et la migration crée les catégories : aucune ligne « système ».
    expect(await admin(db, 'select id from public.journal where auteur_id is null')).toEqual([])
  })
})

describe('BM-03 · journal dans la console (pages et filtres) et tableau de bord', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('pagine du plus récent au plus ancien, sans doublon ni oubli', async () => {
    const toutes = await rpc<PageJournal>(db, MODERATEUR, 'console_lister_journal', { p_limite: 200 })
    expect(toutes.suivant).toBeNull()
    expect(toutes.lignes.length).toBe(await nombreLignes(db))
    const lues: number[] = []
    let avant: number | null = null
    for (let i = 0; i < 10; i++) {
      const page: PageJournal = await rpc<PageJournal>(db, MODERATEUR, 'console_lister_journal', { p_limite: 2, p_avant: avant })
      lues.push(...page.lignes.map((l) => l.id))
      if (!page.suivant) break
      avant = page.suivant
    }
    expect(lues).toEqual(toutes.lignes.map((l) => l.id))
    const dates = toutes.lignes.map((l) => new Date(l.cree_le).getTime())
    expect([...dates].sort((a, b) => b - a)).toEqual(dates)
  })

  it('filtre par type de cible, par action (préfixe), par cible et par auteur', async () => {
    const f = (p_filtre: Record<string, string>) =>
      rpc<PageJournal>(db, ADMIN, 'console_lister_journal', { p_filtre }).then((p) => p.lignes)
    expect((await f({ cible_type: 'signalement' })).map((l) => l.action).sort()).toEqual(['signalement.rejete', 'signalement.retenu'])
    expect((await f({ action: 'vendeur' })).every((l) => l.action.startsWith('vendeur.'))).toBe(true)
    expect((await f({ action: 'vendeur' })).length).toBe(3)
    expect(await f({ action: 'vend' })).toEqual([])
    expect((await f({ action: 'vendeur.suspendu' })).map((l) => l.cible_libelle)).toEqual(['Lanternes Kettani'])
    expect((await f({ cible_id: ATELIER_SEFFARINE })).map((l) => l.action)).toEqual(['vendeur.verifie'])
    // BM-04 ajoute au seed deux lignes « pièce » de Karim (relecture, retrait).
    expect((await f({ auteur_id: MODERATEUR })).filter((l) => l.cible_type !== 'piece').map((l) => l.auteur_nom)).toEqual(['Karim Saidi', 'Karim Saidi'])
    expect(await f({ action: 'vendeur', auteur_id: MODERATEUR })).toHaveLength(1)
    await expect(rpc(db, ADMIN, 'console_lister_journal', { p_filtre: { inconnu: 'x' } })).rejects.toMatchObject({ code: 'filtre_invalide' })
    await expect(rpc(db, ADMIN, 'console_lister_journal', { p_filtre: [1] })).rejects.toMatchObject({ code: 'filtre_invalide' })
    await expect(rpc(db, ADMIN, 'console_lister_journal', { p_filtre: { action: 3 } })).rejects.toMatchObject({ code: 'filtre_invalide' })
  })

  it('le tableau de bord compte ce qui attend l’équipe et montre ses dernières actions', async () => {
    const t = await rpc<{
      vendeurs: { en_attente: number; verifie: number; suspendu: number; attente_depuis: string | null }
      signalements: { ouverts: number; ouvert_depuis: string | null }
      categories: { ouvertes: number; interdites: number }
      interrupteurs: { allumes: number; total: number }
      journal: LigneJournal[]
      administrateur: boolean
    }>(db, MODERATEUR, 'console_tableau_de_bord')
    expect(t.vendeurs).toMatchObject({ en_attente: 1, verifie: 8, suspendu: 1 })
    expect(t.vendeurs.attente_depuis).not.toBeNull()
    expect(t.signalements.ouverts).toBe(4) // dont un sur une pièce (seed BM-04)
    // Le plus ancien signalement ouvert date de deux jours (seed).
    expect(Date.now() - new Date(t.signalements.ouvert_depuis!).getTime()).toBeGreaterThan(47 * 3600_000)
    expect(t.categories).toEqual({ ouvertes: 7, interdites: 4 })
    expect(t.interrupteurs.allumes).toBe(t.interrupteurs.total)
    // Les six dernières lignes, toutes briques confondues (seed BM-03 et BM-04).
    expect(t.journal.length).toBe(6)
    expect(t.journal.filter((l) => l.cible_type !== 'piece')[0].action).toBe('signalement.rejete')
    expect(t.administrateur).toBe(false)
    expect((await rpc<{ administrateur: boolean }>(db, ADMIN, 'console_tableau_de_bord')).administrateur).toBe(true)
  })
})

describe('BM-03 · vendeurs', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('suspendre exige un motif (vu par le vendeur), journalisé avec l’avant et l’après', async () => {
    await expect(
      rpc(db, MODERATEUR, 'definir_statut_vendeur', { p_vendeur_id: ATELIER_CEDRE, p_statut: 'suspendu', p_motif: '   ' }),
    ).rejects.toMatchObject({ code: 'motif_requis' })
    await expect(
      rpc(db, MODERATEUR, 'definir_statut_vendeur', { p_vendeur_id: ATELIER_CEDRE, p_statut: 'suspendu', p_motif: 'x'.repeat(501) }),
    ).rejects.toMatchObject({ code: 'texte_trop_long' })
    const motif = 'Pièces annoncées en cèdre, faites en contreplaqué (fictif)'
    await rpc(db, MODERATEUR, 'definir_statut_vendeur', { p_vendeur_id: ATELIER_CEDRE, p_statut: 'suspendu', p_motif: `  ${motif}  ` })
    expect(await statutVendeur(db, ATELIER_CEDRE)).toEqual({ statut: 'suspendu', motif_statut: motif })
    // Le vendeur voit le motif dans son compte (BM-02) ; le public ne voit plus l'atelier.
    const compte = await rpc<{ vendeur: { statut: string; motif_statut: string } }>(db, VENDEUR_CEDRE, 'mon_compte')
    expect(compte.vendeur).toMatchObject({ statut: 'suspendu', motif_statut: motif })
    expect(await rpc(db, null, 'vendeur_public', { p_vendeur_id: ATELIER_CEDRE })).toBeNull()
    const l = await derniereLigne(db)
    expect(l).toMatchObject({ action: 'vendeur.suspendu', cible_id: ATELIER_CEDRE, auteur_id: MODERATEUR, cible_libelle: 'Atelier du cèdre' })
    expect(l.details).toEqual({ avant: 'verifie', apres: 'suspendu', motif })
    // Remis en attente puis vérifié : deux lignes de plus.
    await rpc(db, ADMIN, 'definir_statut_vendeur', { p_vendeur_id: ATELIER_CEDRE, p_statut: 'en_attente' })
    await rpc(db, ADMIN, 'definir_statut_vendeur', { p_vendeur_id: ATELIER_CEDRE, p_statut: 'verifie' })
    expect((await journalSur(db, 'vendeur', ATELIER_CEDRE)).map((x) => x.action)).toEqual([
      'vendeur.suspendu',
      'vendeur.en_attente',
      'vendeur.verifie',
    ])
  })

  it('statut invalide, atelier inconnu, son propre atelier : refusés, sans ligne au journal', async () => {
    const n = await nombreLignes(db)
    await expect(rpc(db, ADMIN, 'definir_statut_vendeur', { p_vendeur_id: ATELIER_CEDRE, p_statut: 'banni' })).rejects.toMatchObject({
      code: 'statut_invalide',
    })
    await expect(rpc(db, ADMIN, 'definir_statut_vendeur', { p_vendeur_id: INCONNU, p_statut: 'verifie' })).rejects.toMatchObject({
      code: 'vendeur_inconnu',
    })
    // Une modératrice qui a aussi un atelier ne le vérifie pas elle-même.
    const moderatrice = await creerUtilisateur(db)
    await admin(db, `update public.profils set roles = array['acheteur', 'moderateur'] where id = $1`, [moderatrice])
    const [{ id: atelier }] = await admin<{ id: string }>(
      db,
      `insert into public.vendeurs (profil_id, type, nom_atelier, metier, souk)
       values ($1, 'artisan', 'Atelier de la modératrice', 'Brodeuse', 'Blida') returning id`,
      [moderatrice],
    )
    await expect(rpc(db, moderatrice, 'definir_statut_vendeur', { p_vendeur_id: atelier, p_statut: 'verifie' })).rejects.toMatchObject({
      code: 'statut_sur_soi_interdit',
    })
    // Sa fiche le lui dit (la console masque alors les boutons).
    expect(await rpc<{ est_moi: boolean }>(db, moderatrice, 'console_vendeur', { p_vendeur_id: atelier })).toMatchObject({ est_moi: true })
    expect(await nombreLignes(db)).toBe(n)
  })

  it('la liste met les demandes en attente en tête, filtre par statut et cherche sans joker', async () => {
    type V = { id: string; nom_atelier: string; statut: string; signalements_ouverts: number }
    const tous = await rpc<V[]>(db, MODERATEUR, 'console_lister_vendeurs')
    expect(tous).toHaveLength(11)
    expect(tous.slice(0, 2).map((v) => v.statut)).toEqual(['en_attente', 'en_attente'])
    expect(tous.find((v) => v.id === ATELIER_ATTARINE)?.signalements_ouverts).toBe(2)
    expect((await rpc<V[]>(db, MODERATEUR, 'console_lister_vendeurs', { p_statut: 'suspendu' })).map((v) => v.nom_atelier)).toEqual([
      'Lanternes Kettani',
    ])
    const cherche = (q: string) =>
      rpc<V[]>(db, MODERATEUR, 'console_lister_vendeurs', { p_recherche: q }).then((r) => r.map((v) => v.nom_atelier))
    expect(await cherche('seffarine')).toEqual(['Dinanderie Benjelloun', 'Lanternes Kettani'])
    expect(await cherche('  Omar ')).toEqual(['Lanternes Kettani'])
    // Par le numéro, quelle que soit sa forme (06…, +212…, espaces).
    expect(await cherche('06 00 00 00 16')).toEqual(['Babouches Fassi'])
    expect(await cherche('+212600000019')).toEqual(['Le grenier de Samira'])
    // Les jokers ne sont que du texte.
    expect(await cherche('%')).toEqual([])
    expect(await cherche('_')).toEqual([])
    await expect(rpc(db, MODERATEUR, 'console_lister_vendeurs', { p_statut: 'banni' })).rejects.toMatchObject({ code: 'statut_invalide' })
    await expect(rpc(db, MODERATEUR, 'console_lister_vendeurs', { p_recherche: 'x'.repeat(61) })).rejects.toMatchObject({
      code: 'texte_trop_long',
    })
  })

  it('la fiche donne l’atelier, la personne (téléphone pour la joindre), l’historique et les signalements', async () => {
    const f = await rpc<{
      vendeur: { nom_atelier: string }
      profil: { telephone: string; nom_affiche: string }
      est_moi: boolean
      journal: LigneJournal[]
      signalements: Signalement[]
    }>(db, MODERATEUR, 'console_vendeur', { p_vendeur_id: ATELIER_SUSPENDU })
    expect(f.vendeur.nom_atelier).toBe('Lanternes Kettani')
    expect(f.profil).toMatchObject({ telephone: '+212600000020', nom_affiche: 'Omar Kettani' })
    expect(f.est_moi).toBe(false)
    expect(f.journal.map((l) => l.action)).toEqual(['signalement.retenu', 'vendeur.suspendu'])
    expect(f.signalements).toHaveLength(1)
    expect(f.signalements[0]).toMatchObject({ statut: 'retenu', cible_retiree: true, auteur_nom: 'Aïcha Bennani' })
    await expect(rpc(db, MODERATEUR, 'console_vendeur', { p_vendeur_id: INCONNU })).rejects.toMatchObject({ code: 'vendeur_inconnu' })
  })
})

describe('BM-03 · catégories', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('les catégories de départ existent à 10 %, seule « occasion » est ouverte aux particuliers, R6 interdites', async () => {
    const toutes = await admin<Categorie>(db, 'select * from public.categories order by ordre')
    expect(toutes.filter((c) => !c.interdite).map((c) => c.code)).toEqual([
      'ceramique',
      'cuir',
      'cuivre_laiton',
      'cedre',
      'babouches',
      'tissage',
      'occasion',
    ])
    expect(toutes.filter((c) => c.interdite).map((c) => c.code)).toEqual([
      'alimentaire',
      'cosmetiques_complements_occasion',
      'medicaments',
      'armes',
    ])
    expect(toutes.every((c) => c.taux_commission_pb === 1000)).toBe(true)
    expect(toutes.filter((c) => c.ouverte_particuliers).map((c) => c.code)).toEqual(['occasion'])
    expect(toutes.filter((c) => c.interdite).every((c) => c.interdite_r6)).toBe(true)
    expect(toutes.every((c) => c.noms.fr && c.noms.ar && c.noms.en && c.noms.es)).toBe(true)
  })

  it('tout le monde lit les catégories ; la vitrine ne reçoit les interdites que sur demande', async () => {
    type C = { code: string; interdite: boolean; taux_commission_pb: number }
    for (const qui of [null, LEILA]) {
      const vitrine = await rpc<C[]>(db, qui, 'lister_categories')
      expect(vitrine).toHaveLength(7)
      expect(vitrine.some((c) => c.interdite)).toBe(false)
      expect(vitrine[0]).toMatchObject({ code: 'ceramique', taux_commission_pb: 1000 })
      const avec = await rpc<C[]>(db, qui, 'lister_categories', { p_avec_interdites: true })
      expect(avec).toHaveLength(11)
      expect(avec.slice(7).every((c) => c.interdite)).toBe(true)
    }
  })

  it('categorie_permise : un particulier seulement dans les catégories ouvertes, personne dans une interdite (R6)', async () => {
    const permise = async (code: string, type: string) =>
      rpc<boolean>(db, LEILA, 'categorie_permise', { p_categorie_id: (await categorie(db, code)).id, p_type_vendeur: type })
    expect(await permise('ceramique', 'artisan')).toBe(true)
    expect(await permise('ceramique', 'commercant')).toBe(true)
    expect(await permise('ceramique', 'particulier')).toBe(false)
    expect(await permise('occasion', 'particulier')).toBe(true)
    for (const type of ['artisan', 'commercant', 'particulier']) expect(await permise('armes', type)).toBe(false)
    expect(await permise('ceramique', 'pirate')).toBe(false)
    expect(await rpc(db, LEILA, 'categorie_permise', { p_categorie_id: INCONNU, p_type_vendeur: 'artisan' })).toBe(false)
  })

  it('créer une catégorie : administrateur, code tiré du nom, taux par défaut réglable, journalisé', async () => {
    await rpc(db, ADMIN, 'modifier_reglage', { p_cle: 'commission_par_defaut_pb', p_valeur: 900 })
    const c = await rpc<Categorie>(db, ADMIN, 'creer_categorie', {
      p_categorie: { noms: { fr: '  Lanterne et luminaire ', ar: 'الفوانيس', en: '', es: 'Faroles' } },
    })
    expect(c).toMatchObject({
      code: 'lanterne_et_luminaire',
      taux_commission_pb: 900,
      ouverte_particuliers: false,
      interdite: false,
      interdite_r6: false,
      ordre: 80,
    })
    expect(c.noms).toEqual({ fr: 'Lanterne et luminaire', ar: 'الفوانيس', es: 'Faroles' })
    expect(await derniereLigne(db)).toMatchObject({
      action: 'categorie.creee',
      cible_type: 'categorie',
      cible_id: c.id,
      cible_libelle: 'Lanterne et luminaire',
      auteur_id: ADMIN,
    })
    // Le même nom, aux accents et aux majuscules près : refusé.
    for (const fr of ['LANTERNE ET LUMINAIRE', 'Céramique', 'Ceramique', ' cuivre ET laiton ']) {
      await expect(rpc(db, ADMIN, 'creer_categorie', { p_categorie: { noms: { fr } } }), fr).rejects.toMatchObject({
        code: 'categorie_existe',
      })
    }
    // Le français est obligatoire ; 60 caractères au plus ; langues connues seulement.
    for (const noms of [{ ar: 'خزف' }, { fr: ' x ' }, { fr: 'y'.repeat(61) }, { fr: 'Bijoux', de: 'Schmuck' }, { fr: 'Bijoux', en: 'z'.repeat(61) }]) {
      await expect(rpc(db, ADMIN, 'creer_categorie', { p_categorie: { noms } }), JSON.stringify(noms)).rejects.toMatchObject({
        code: 'nom_categorie_invalide',
      })
    }
    await expect(rpc(db, ADMIN, 'creer_categorie', { p_categorie: { noms: { fr: 'Bijoux' }, couleur: 'or' } })).rejects.toMatchObject({
      code: 'modification_invalide',
    })
    // Le modérateur lit, il ne crée pas.
    await expect(rpc(db, MODERATEUR, 'creer_categorie', { p_categorie: { noms: { fr: 'Bijoux' } } })).rejects.toMatchObject({
      code: 'acces_refuse',
    })
    // Deux noms différents sans lettre latine ne sont pas des doublons (le même nom deux fois, si : bm03-relecture).
    const a = await rpc<Categorie>(db, ADMIN, 'creer_categorie', { p_categorie: { noms: { fr: '« ⵣ »' } } })
    const b = await rpc<Categorie>(db, ADMIN, 'creer_categorie', { p_categorie: { noms: { fr: 'زربية' } } })
    expect([a.code, b.code]).toEqual(['categorie', 'categorie_2'])
    await rpc(db, ADMIN, 'modifier_categorie', { p_categorie_id: b.id, p_modifs: { noms: { fr: 'سجاد' } } })
    await rpc(db, ADMIN, 'modifier_reglage', { p_cle: 'commission_par_defaut_pb', p_valeur: 1000 })
  })

  it('modifier : taux en points de base entiers de 0 à 100 %, noms fusionnés, chaque changement au journal', async () => {
    const cuir = await categorie(db, 'cuir')
    for (const taux of [10001, -1, 8.5, '800', null, true]) {
      await expect(
        rpc(db, ADMIN, 'modifier_categorie', { p_categorie_id: cuir.id, p_modifs: { taux_commission_pb: taux } }),
        String(taux),
      ).rejects.toMatchObject({ code: 'taux_commission_invalide' })
    }
    await expect(rpc(db, ADMIN, 'modifier_categorie', { p_categorie_id: cuir.id, p_modifs: { code: 'peau' } })).rejects.toMatchObject({
      code: 'modification_invalide',
    })
    await expect(rpc(db, ADMIN, 'modifier_categorie', { p_categorie_id: INCONNU, p_modifs: { ordre: 5 } })).rejects.toMatchObject({
      code: 'categorie_inconnue',
    })
    // 0 % et 100 % sont permis ; 8,5 % s'écrit 850.
    const a0 = await rpc<Categorie>(db, ADMIN, 'modifier_categorie', { p_categorie_id: cuir.id, p_modifs: { taux_commission_pb: 0 } })
    expect(a0.taux_commission_pb).toBe(0)
    const a850 = await rpc<Categorie>(db, ADMIN, 'modifier_categorie', { p_categorie_id: cuir.id, p_modifs: { taux_commission_pb: 850 } })
    expect(a850.taux_commission_pb).toBe(850)
    // Noms : une langue vide est retirée, les autres gardées ; le français ne se vide pas.
    const c = await rpc<Categorie>(db, ADMIN, 'modifier_categorie', {
      p_categorie_id: cuir.id,
      p_modifs: { noms: { es: '', zgh: 'ⴰⵍⴻⵎ (essai)', en: 'Leather goods' } },
    })
    expect(c.noms).toEqual({ fr: 'Cuir', ar: 'الجلد', en: 'Leather goods', zgh: 'ⴰⵍⴻⵎ (essai)' })
    await expect(rpc(db, ADMIN, 'modifier_categorie', { p_categorie_id: cuir.id, p_modifs: { noms: { fr: '' } } })).rejects.toMatchObject({
      code: 'nom_categorie_invalide',
    })
    await expect(
      rpc(db, ADMIN, 'modifier_categorie', { p_categorie_id: cuir.id, p_modifs: { noms: { fr: 'Tissage' } } }),
    ).rejects.toMatchObject({ code: 'categorie_existe' })
    expect((await derniereLigne(db)).details.changements).toEqual({
      noms: {
        avant: { fr: 'Cuir', ar: 'الجلد', en: 'Leather', es: 'Cuero' },
        apres: { fr: 'Cuir', ar: 'الجلد', en: 'Leather goods', zgh: 'ⴰⵍⴻⵎ (essai)' },
      },
    })
    // Une modification qui ne change rien n'écrit rien.
    const n = await nombreLignes(db)
    await rpc(db, ADMIN, 'modifier_categorie', { p_categorie_id: cuir.id, p_modifs: { taux_commission_pb: 850 } })
    expect(await nombreLignes(db)).toBe(n)
    await expect(
      rpc(db, MODERATEUR, 'modifier_categorie', { p_categorie_id: cuir.id, p_modifs: { taux_commission_pb: 1000 } }),
    ).rejects.toMatchObject({ code: 'acces_refuse' })
  })

  it('interdire ferme aussi aux particuliers ; une catégorie interdite par R6 ne se rouvre jamais', async () => {
    const occasion = await categorie(db, 'occasion')
    const interdite = await rpc<Categorie>(db, ADMIN, 'modifier_categorie', { p_categorie_id: occasion.id, p_modifs: { interdite: true } })
    expect(interdite).toMatchObject({ interdite: true, ouverte_particuliers: false })
    expect((await derniereLigne(db)).details.changements).toEqual({
      interdite: { avant: false, apres: true },
      ouverte_particuliers: { avant: true, apres: false },
    })
    const rouverte = await rpc<Categorie>(db, ADMIN, 'modifier_categorie', {
      p_categorie_id: occasion.id,
      p_modifs: { interdite: false, ouverte_particuliers: true },
    })
    expect(rouverte).toMatchObject({ interdite: false, ouverte_particuliers: true })

    const armes = await categorie(db, 'armes')
    for (const p_modifs of [{ interdite: false }, { ouverte_particuliers: true }]) {
      await expect(
        rpc(db, ADMIN, 'modifier_categorie', { p_categorie_id: armes.id, p_modifs }),
        JSON.stringify(p_modifs),
      ).rejects.toMatchObject({ code: 'categorie_interdite_r6' })
    }
    // L'administrateur n'écrit pas en direct dans la table (relecture) ; même le
    // propriétaire de la base ne rouvre pas une catégorie R6.
    await expect(sql(db, ADMIN, 'update public.categories set interdite = false where id = $1', [armes.id])).rejects.toThrow(
      /permission denied/,
    )
    await expect(sql(db, ADMIN, 'update public.categories set interdite_r6 = false where id = $1', [armes.id])).rejects.toThrow(
      /permission denied/,
    )
    await expect(admin(db, 'update public.categories set interdite = false where id = $1', [armes.id])).rejects.toThrow(
      /categorie_interdite_r6/,
    )
    // Ses noms ne se libèrent pas (relecture, tour 2 : renommer puis recréer le
    // nom contournait R6) ; une langue qui manque s'ajoute, une majuscule se corrige.
    await expect(
      rpc(db, ADMIN, 'modifier_categorie', { p_categorie_id: armes.id, p_modifs: { noms: { en: 'Weapons and arms' } } }),
    ).rejects.toMatchObject({ code: 'categorie_interdite_r6' })
    const traduite = await rpc<Categorie>(db, ADMIN, 'modifier_categorie', {
      p_categorie_id: armes.id,
      p_modifs: { noms: { en: 'WEAPONS', zgh: 'ⵉⵊⵏⵡⴰⵏ' } },
    })
    expect(traduite).toMatchObject({ interdite: true, interdite_r6: true, noms: { en: 'WEAPONS', zgh: 'ⵉⵊⵏⵡⴰⵏ' } })
    // Une catégorie créée dans la console n'est jamais « R6 » : elle peut être rouverte.
    const { id } = await rpc<Categorie>(db, ADMIN, 'creer_categorie', {
      p_categorie: { noms: { fr: 'Essai interdit' }, interdite: true, ouverte_particuliers: true },
    })
    const [c] = await admin<Categorie>(db, 'select * from public.categories where id = $1', [id])
    expect(c).toMatchObject({ interdite: true, interdite_r6: false, ouverte_particuliers: false })
    const rouvrable = await rpc<Categorie>(db, ADMIN, 'modifier_categorie', { p_categorie_id: id, p_modifs: { interdite: false } })
    expect(rouvrable.interdite).toBe(false)
  })

  it('règles d’accès de la table : lecture pour tous, écriture par les fonctions seulement (même pour l’administrateur), code figé', async () => {
    const cedre = await categorie(db, 'cedre')
    const total = (await admin(db, 'select 1 from public.categories')).length
    for (const qui of [null, LEILA]) {
      expect((await sql(db, qui, 'select code from public.categories')).length).toBe(total)
    }
    // Personne n'écrit en direct, administrateur compris : une écriture directe
    // passait à côté du contrôle des doublons (relecture).
    for (const qui of [null, ADMIN, MODERATEUR, LEILA, VENDEUR_SEFFARINE]) {
      await expect(sql(db, qui, 'update public.categories set taux_commission_pb = 1 where id = $1', [cedre.id]), String(qui)).rejects.toThrow(
        /permission denied/,
      )
      await expect(sql(db, qui, `insert into public.categories (code, noms) values ('pirate', '{"fr": "Pirate"}')`)).rejects.toThrow(
        /permission denied/,
      )
      await expect(sql(db, qui, 'delete from public.categories where id = $1', [cedre.id])).rejects.toThrow(/permission denied/)
    }
    await expect(sql(db, ADMIN, `update public.categories set code = 'bois' where id = $1`, [cedre.id])).rejects.toThrow(/permission denied/)
    expect((await categorie(db, 'cedre')).taux_commission_pb).toBe(1000)
    // Par la fonction : journalisé.
    await rpc(db, ADMIN, 'modifier_categorie', { p_categorie_id: cedre.id, p_modifs: { taux_commission_pb: 1200 } })
    expect((await derniereLigne(db)).details.changements).toEqual({ taux_commission_pb: { avant: 1000, apres: 1200 } })
  })
})

describe('BM-03 · signalements', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  const signaler = (qui: string | null, p_cible_id: string, p_motif: string, p_details = '', p_cible_type = 'vendeur') =>
    rpc<{ id: string; statut: string }>(db, qui, 'signaler', { p_cible_type, p_cible_id, p_motif, p_details })

  it('le bouton « Signaler » est éteint tant que l’interrupteur signaler l’est, même en appelant la fonction', async () => {
    await rpc(db, ADMIN, 'basculer_interrupteur', { p_nom: 'signaler', p_allume: false })
    await expect(signaler(LEILA, ATELIER_POTERIE, 'contrefacon')).rejects.toMatchObject({ code: 'fonction_eteinte' })
    // Ni par une écriture directe dans la table.
    await expect(
      sql(db, LEILA, `insert into public.signalements (cible_type, cible_id, motif) values ('vendeur', $1, 'contrefacon')`, [ATELIER_POTERIE]),
    ).rejects.toThrow(/fonction_eteinte/)
    // Allumé pour une seule personne (allumage progressif) : elle seule peut signaler.
    await rpc(db, ADMIN, 'ajouter_profil_interrupteur', { p_nom: 'signaler', p_profil_id: SOPHIE })
    await expect(signaler(LEILA, ATELIER_POTERIE, 'contrefacon')).rejects.toMatchObject({ code: 'fonction_eteinte' })
    expect((await signaler(SOPHIE, ATELIER_POTERIE, 'contrefacon')).statut).toBe('ouvert')
    await rpc(db, ADMIN, 'retirer_profil_interrupteur', { p_nom: 'signaler', p_profil_id: SOPHIE })
    await rpc(db, ADMIN, 'basculer_interrupteur', { p_nom: 'signaler', p_allume: true })
  })

  it('signaler un atelier public : connexion requise, motif permis pour ce type de cible, détails pour « autre »', async () => {
    await expect(signaler(null, ATELIER_TISSAGES, 'arnaque')).rejects.toMatchObject({ code: 'connexion_requise' })
    await expect(signaler(LEILA, ATELIER_TISSAGES, 'arnaque', '', 'atelier')).rejects.toMatchObject({ code: 'cible_type_invalide' })
    await expect(signaler(LEILA, ATELIER_TISSAGES, 'faux_avis')).rejects.toMatchObject({ code: 'motif_signalement_invalide' })
    await expect(signaler(LEILA, ATELIER_TISSAGES, 'autre', '   ')).rejects.toMatchObject({ code: 'details_requis' })
    await expect(signaler(LEILA, ATELIER_TISSAGES, 'arnaque', 'x'.repeat(501))).rejects.toMatchObject({ code: 'texte_trop_long' })
    const s = await signaler(LEILA, ATELIER_TISSAGES, 'autre', '  Le tissage montré n’est pas fait main (fictif)  ')
    const [ligne] = await admin<Signalement & { details: string }>(db, 'select * from public.signalements where id = $1', [s.id])
    expect(ligne).toMatchObject({
      auteur_id: LEILA,
      statut: 'ouvert',
      motif: 'autre',
      details: 'Le tissage montré n’est pas fait main (fictif)',
      decision: null,
    })
    // Signaler n'est pas une action de l'équipe : rien au journal.
    expect(await journalSur(db, 'signalement', s.id)).toEqual([])
  })

  it('on ne signale ni un atelier invisible, ni le sien, ni deux fois la même cible ; pièces et avis viendront avec leurs briques', async () => {
    await expect(signaler(LEILA, ATELIER_EN_ATTENTE, 'arnaque')).rejects.toMatchObject({ code: 'cible_inconnue' })
    await expect(signaler(LEILA, ATELIER_SUSPENDU, 'arnaque')).rejects.toMatchObject({ code: 'cible_inconnue' })
    await expect(signaler(LEILA, INCONNU, 'arnaque')).rejects.toMatchObject({ code: 'cible_inconnue' })
    await expect(signaler(VENDEUR_SEFFARINE, ATELIER_SEFFARINE, 'arnaque')).rejects.toMatchObject({ code: 'signalement_sur_soi_interdit' })
    // Le seed : Leïla a déjà signalé Bazar Attarine (ouvert).
    await expect(signaler(LEILA, ATELIER_ATTARINE, 'arnaque')).rejects.toMatchObject({ code: 'signalement_deja_fait' })
    // Une autre personne le peut.
    await signaler(MEHDI, ATELIER_ATTARINE, 'contrefacon')
    for (const [type, motif] of [
      ['piece', 'contrefacon'],
      ['avis', 'faux_avis'],
      ['reponse', 'contenu_offensant'],
    ]) {
      await expect(signaler(LEILA, INCONNU, motif, '', type), type).rejects.toMatchObject({ code: 'cible_inconnue' })
    }
  })

  it('un plafond de signalements par personne et par jour, réglable dans la console', async () => {
    await rpc(db, ADMIN, 'modifier_reglage', { p_cle: 'signalements_par_jour_max', p_valeur: 2 })
    await signaler(AICHA, ATELIER_TAZI, 'arnaque')
    await signaler(AICHA, ATELIER_POTERIE, 'arnaque')
    await expect(signaler(AICHA, ATELIER_CEDRE, 'arnaque')).rejects.toMatchObject({ code: 'trop_de_signalements' })
    await rpc(db, ADMIN, 'modifier_reglage', { p_cle: 'signalements_par_jour_max', p_valeur: 10 })
    await signaler(AICHA, ATELIER_CEDRE, 'arnaque')
  })

  it('l’auteur suit ses signalements, sans la note de l’équipe ; le vendeur signalé n’en voit rien', async () => {
    const miens = await rpc<Record<string, unknown>[]>(db, MEHDI, 'mes_signalements')
    expect(miens.length).toBe(2)
    const rejete = miens.find((s) => s.id === SIGNALEMENT_REJETE)!
    expect(rejete).toMatchObject({ statut: 'rejete', motif: 'faux_atelier' })
    expect(rejete).not.toHaveProperty('decision')
    expect(rejete).not.toHaveProperty('auteur_id')
    expect(rejete).not.toHaveProperty('decide_par')
    // Lecture directe : ses propres lignes seulement.
    const directes = await sql<{ auteur_id: string }>(db, MEHDI, 'select auteur_id from public.signalements')
    expect(directes.length).toBe(2)
    expect(directes.every((s) => s.auteur_id === MEHDI)).toBe(true)
    // Même en lisant la table, ni la note de l'équipe ni qui a décidé.
    for (const colonnes of ['decision', 'decide_par', '*']) {
      await expect(sql(db, MEHDI, `select ${colonnes} from public.signalements`), colonnes).rejects.toThrow(/permission denied/)
    }
    // Le vendeur d'Attarine ne voit aucun des signalements qui le visent.
    expect(await sql(db, VENDEUR_ATTARINE, 'select id from public.signalements')).toEqual([])
    expect(await rpc(db, VENDEUR_ATTARINE, 'mes_signalements')).toEqual([])
    await expect(sql(db, null, 'select id from public.signalements')).rejects.toThrow(/permission denied/)
    await expect(rpc(db, null, 'mes_signalements')).rejects.toMatchObject({ code: 'connexion_requise' })
  })

  it('personne hors équipe ne décide, ne falsifie ni n’efface un signalement', async () => {
    for (const qui of [LEILA, VENDEUR_ATTARINE]) {
      await expect(
        sql(db, qui, `update public.signalements set statut = 'rejete' where id = $1 returning id`, [SIGNALEMENT_ATTARINE_CONTREFACON]),
      ).rejects.toThrow(/permission denied/)
      await expect(sql(db, qui, 'delete from public.signalements where id = $1', [SIGNALEMENT_ATTARINE_CONTREFACON])).rejects.toThrow(
        /permission denied/,
      )
    }
    // L'auteur ne choisit ni l'auteur, ni le statut, ni la décision d'un nouveau signalement.
    await expect(
      sql(db, LEILA, `insert into public.signalements (cible_type, cible_id, motif, auteur_id) values ('vendeur', $1, 'arnaque', $2)`, [
        ATELIER_CEDRE,
        MEHDI,
      ]),
    ).rejects.toThrow(/permission denied/)
    await expect(
      sql(db, LEILA, `insert into public.signalements (cible_type, cible_id, motif, statut) values ('vendeur', $1, 'arnaque', 'retenu')`, [
        ATELIER_CEDRE,
      ]),
    ).rejects.toThrow(/permission denied/)
    // L'équipe ne supprime pas non plus.
    await expect(sql(db, ADMIN, 'delete from public.signalements where id = $1', [SIGNALEMENT_ATTARINE_CONTREFACON])).rejects.toThrow(
      /permission denied/,
    )
    expect(await statutSignalement(db, SIGNALEMENT_ATTARINE_CONTREFACON)).toBe('ouvert')
  })

  it('la file de la console : les ouverts du plus ancien au plus récent, avec la cible, l’auteur et les autres signalements', async () => {
    const file = await rpc<(Signalement & { cree_le: string })[]>(db, MODERATEUR, 'console_lister_signalements')
    expect(file.length).toBeGreaterThan(3)
    expect(file.every((s) => s.statut === 'ouvert')).toBe(true)
    const dates = file.map((s) => new Date(s.cree_le).getTime())
    expect([...dates].sort((a, b) => a - b)).toEqual(dates)
    expect(file[0].id).toBe(SIGNALEMENT_ATTARINE_CONTREFACON)
    expect(file[0]).toMatchObject({ cible_libelle: 'Bazar Attarine', auteur_nom: 'Leïla Benali', autres_ouverts: 2 })
    const traites = await rpc<Signalement[]>(db, MODERATEUR, 'console_lister_signalements', { p_statut: 'rejete' })
    expect(traites.map((s) => s.id)).toEqual([SIGNALEMENT_REJETE])
    expect(traites[0]).toMatchObject({ decide_par: MODERATEUR })
    expect(traites[0].decision).toContain('Seffarine')
    const tous = await rpc<Signalement[]>(db, MODERATEUR, 'console_lister_signalements', { p_statut: null })
    expect(tous.length).toBe(file.length + 2)
    expect(tous.slice(0, file.length).every((s) => s.statut === 'ouvert')).toBe(true)
    expect(await rpc<Signalement[]>(db, MODERATEUR, 'console_lister_signalements', { p_statut: null, p_limite: 2 })).toHaveLength(2)
    await expect(rpc(db, MODERATEUR, 'console_lister_signalements', { p_statut: 'perdu' })).rejects.toMatchObject({
      code: 'statut_invalide',
    })
  })

  it('classer sans suite ou retenir sans retrait : une seule décision, journalisée, la cible reste en ligne', async () => {
    const d = await rpc<Signalement>(db, MODERATEUR, 'decider_signalement', {
      p_signalement_id: SIGNALEMENT_GRENIER,
      p_decision: 'rejete',
      p_note: '  Plateau ancien : facture de brocante vue (fictif)  ',
    })
    expect(d).toMatchObject({
      statut: 'rejete',
      decision: 'Plateau ancien : facture de brocante vue (fictif)',
      decide_par: MODERATEUR,
      cible_retiree: false,
    })
    const l = await derniereLigne(db)
    expect(l).toMatchObject({
      action: 'signalement.rejete',
      cible_type: 'signalement',
      cible_id: SIGNALEMENT_GRENIER,
      cible_libelle: 'Le grenier de Samira',
      auteur_id: MODERATEUR,
    })
    expect(l.details).toMatchObject({ cible_type: 'vendeur', cible_id: ATELIER_GRENIER, motif: 'autre', cible_retiree: false })
    await expect(rpc(db, ADMIN, 'decider_signalement', { p_signalement_id: SIGNALEMENT_GRENIER, p_decision: 'retenu' })).rejects.toMatchObject({
      code: 'signalement_deja_traite',
    })
    await expect(
      rpc(db, ADMIN, 'retirer_cible_signalee', { p_signalement_id: SIGNALEMENT_GRENIER, p_motif: 'Motif fictif' }),
    ).rejects.toMatchObject({ code: 'signalement_deja_traite' })
    await expect(rpc(db, ADMIN, 'decider_signalement', { p_signalement_id: INCONNU, p_decision: 'rejete' })).rejects.toMatchObject({
      code: 'signalement_inconnu',
    })
    const [ouvert] = await admin<{ id: string }>(db, `select id from public.signalements where statut = 'ouvert' and cible_id = $1`, [
      ATELIER_TISSAGES,
    ])
    for (const p_decision of ['ouvert', 'supprime', null]) {
      await expect(rpc(db, ADMIN, 'decider_signalement', { p_signalement_id: ouvert.id, p_decision }), String(p_decision)).rejects.toMatchObject({
        code: 'decision_invalide',
      })
    }
    await expect(
      rpc(db, ADMIN, 'decider_signalement', { p_signalement_id: ouvert.id, p_decision: 'rejete', p_note: 'x'.repeat(501) }),
    ).rejects.toMatchObject({ code: 'texte_trop_long' })
    const retenu = await rpc<Signalement>(db, ADMIN, 'decider_signalement', {
      p_signalement_id: ouvert.id,
      p_decision: 'retenu',
      p_note: 'Maâlema prévenue (fictif)',
    })
    expect(retenu).toMatchObject({ statut: 'retenu', cible_retiree: false })
    expect((await statutVendeur(db, ATELIER_TISSAGES)).statut).toBe('verifie')
  })

  it('retrait en un geste : l’atelier est suspendu avec le motif, tous ses signalements ouverts sont retenus, chaque étape au journal', async () => {
    await expect(
      rpc(db, MODERATEUR, 'retirer_cible_signalee', { p_signalement_id: SIGNALEMENT_ATTARINE_ARNAQUE, p_motif: '  ' }),
    ).rejects.toMatchObject({ code: 'motif_requis' })
    await expect(
      rpc(db, MODERATEUR, 'retirer_cible_signalee', { p_signalement_id: SIGNALEMENT_ATTARINE_ARNAQUE, p_motif: 'x'.repeat(501) }),
    ).rejects.toMatchObject({ code: 'texte_trop_long' })
    const ouvertsAvant = await admin<{ id: string }>(db, `select id from public.signalements where cible_id = $1 and statut = 'ouvert'`, [
      ATELIER_ATTARINE,
    ])
    expect(ouvertsAvant).toHaveLength(3)
    const n = await nombreLignes(db)
    const motif = 'Paiements demandés hors de Basmarket (motif fictif)'
    const s = await rpc<Signalement>(db, MODERATEUR, 'retirer_cible_signalee', { p_signalement_id: SIGNALEMENT_ATTARINE_ARNAQUE, p_motif: motif })
    expect(s).toMatchObject({ statut: 'retenu', cible_retiree: true, decision: motif, autres_ouverts: 0 })
    expect(await statutVendeur(db, ATELIER_ATTARINE)).toEqual({ statut: 'suspendu', motif_statut: motif })
    expect(await rpc(db, null, 'vendeur_public', { p_vendeur_id: ATELIER_ATTARINE })).toBeNull()
    const apres = await admin<{ statut: string; cible_retiree: boolean; decide_par: string }>(
      db,
      'select statut, cible_retiree, decide_par from public.signalements where cible_id = $1',
      [ATELIER_ATTARINE],
    )
    expect(apres.every((x) => x.statut === 'retenu' && x.cible_retiree && x.decide_par === MODERATEUR)).toBe(true)
    // Une ligne pour la suspension, une par signalement retenu.
    const nouvelles = await admin<LigneJournal>(db, 'select * from public.journal order by id desc limit $1', [(await nombreLignes(db)) - n])
    expect(nouvelles.reverse().map((l) => l.action)).toEqual(['vendeur.suspendu', 'signalement.retenu', 'signalement.retenu', 'signalement.retenu'])
    expect(nouvelles.every((l) => l.auteur_id === MODERATEUR)).toBe(true)
    // Le vendeur voit le motif ; jamais qui l'a signalé.
    const compte = await rpc<{ vendeur: { motif_statut: string } }>(db, VENDEUR_ATTARINE, 'mon_compte')
    expect(compte.vendeur.motif_statut).toBe(motif)
    expect(JSON.stringify(compte)).not.toContain('Leïla')
  })

  it('un atelier déjà suspendu : le retrait retient les signalements sans changer le statut ni réécrire le motif', async () => {
    const [{ id }] = await admin<{ id: string }>(
      db,
      `insert into public.signalements (cible_type, cible_id, motif, auteur_id, details)
       values ('vendeur', $1, 'arnaque', $2, 'Signalement fictif') returning id`,
      ['00000000-0000-4000-8000-000000001020', CARLOS],
    )
    const s = await rpc<Signalement>(db, ADMIN, 'retirer_cible_signalee', { p_signalement_id: id, p_motif: 'Déjà suspendu (fictif)' })
    expect(s).toMatchObject({ statut: 'retenu', cible_retiree: true })
    expect(await statutVendeur(db, '00000000-0000-4000-8000-000000001020')).toEqual({
      statut: 'suspendu',
      motif_statut: 'Pièces non conformes à leur description (motif fictif)',
    })
  })

  it('le retrait d’un avis attend sa brique (retrait_indisponible) ; une pièce inconnue est refusée ; rien ne change', async () => {
    // BM-04 branche le retrait des pièces (crochet retirer_cible) : une pièce
    // qui n'existe pas est refusée (cible_inconnue) ; les avis attendent BM-12.
    for (const [type, code] of [
      ['piece', 'cible_inconnue'],
      ['avis', 'retrait_indisponible'],
    ]) {
      const [{ id }] = await admin<{ id: string }>(
        db,
        `insert into public.signalements (cible_type, cible_id, motif, auteur_id) values ($1, $2, 'contrefacon', $3) returning id`,
        [type, INCONNU, LEILA],
      )
      await expect(rpc(db, ADMIN, 'retirer_cible_signalee', { p_signalement_id: id, p_motif: 'Contrefaçon (fictif)' })).rejects.toMatchObject({
        code,
      })
      expect(await statutSignalement(db, id)).toBe('ouvert')
    }
  })

  it('l’équipe décide par les fonctions seulement ; le déclencheur contrôle encore toute écriture de la base', async () => {
    const [{ id }] = await admin<{ id: string }>(
      db,
      `insert into public.signalements (cible_type, cible_id, motif, auteur_id, details) values ('vendeur', $1, 'arnaque', $2, 'Signalement fictif') returning id`,
      [ATELIER_TAZI, CARLOS],
    )
    // Plus d'écriture directe (relecture) : un modérateur écrivait « retenu,
    // cible retirée » sans rien retirer.
    for (const ecriture of [
      `update public.signalements set statut = 'rejete', decision = 'Doublon (fictif)' where id = $1`,
      `update public.signalements set statut = 'retenu', cible_retiree = true where id = $1`,
    ]) {
      await expect(sql(db, MODERATEUR, ecriture, [id]), ecriture).rejects.toThrow(/permission denied/)
    }
    expect(await statutSignalement(db, id)).toBe('ouvert')
    // Le déclencheur reste un filet pour la base elle-même.
    await expect(admin(db, `update public.signalements set statut = 'ouvert', decision = 'x' where id = $1`, [id])).rejects.toThrow(
      /decision_invalide/,
    )
    await expect(
      admin(db, `update public.signalements set statut = 'rejete', cible_retiree = true where id = $1`, [id]),
    ).rejects.toThrow(/decision_invalide|signalements_retrait_retenu/)
    await rpc(db, MODERATEUR, 'decider_signalement', { p_signalement_id: id, p_decision: 'rejete', p_note: 'Doublon (fictif)' })
    expect(await derniereLigne(db)).toMatchObject({ action: 'signalement.rejete', cible_id: id, auteur_id: MODERATEUR })
    await expect(rpc(db, MODERATEUR, 'decider_signalement', { p_signalement_id: id, p_decision: 'retenu' })).rejects.toMatchObject({
      code: 'signalement_deja_traite',
    })
  })

  it('un membre de l’équipe ne décide pas d’un signalement sur son propre atelier, par aucun chemin', async () => {
    // BASMA HOME (atelier 1018) appartient au profil 18 ; on lui donne le rôle de modérateur.
    const profilBasma = '00000000-0000-4000-8000-000000000018'
    const atelierBasma = '00000000-0000-4000-8000-000000001018'
    await admin(db, `update public.profils set roles = array['acheteur', 'vendeur', 'moderateur'] where id = $1`, [profilBasma])
    const [{ id }] = await admin<{ id: string }>(
      db,
      `insert into public.signalements (cible_type, cible_id, motif, auteur_id, details)
       values ('vendeur', $1, 'contrefacon', $2, 'Signalement fictif') returning id`,
      [atelierBasma, AICHA],
    )
    const n = await nombreLignes(db)
    await expect(rpc(db, profilBasma, 'decider_signalement', { p_signalement_id: id, p_decision: 'rejete' })).rejects.toMatchObject({
      code: 'decision_sur_soi_interdite',
    })
    await expect(
      rpc(db, profilBasma, 'retirer_cible_signalee', { p_signalement_id: id, p_motif: 'Motif fictif' }),
    ).rejects.toMatchObject({ code: 'decision_sur_soi_interdite' })
    await expect(sql(db, profilBasma, `update public.signalements set statut = 'rejete' where id = $1`, [id])).rejects.toThrow(
      /permission denied/,
    )
    expect(await statutSignalement(db, id)).toBe('ouvert')
    expect(await nombreLignes(db)).toBe(n)
    // La console le lui dit (sur_moi) ; pour les autres, la décision reste possible.
    const vuePourLui = (await rpc<(Signalement & { sur_moi: boolean })[]>(db, profilBasma, 'console_lister_signalements')).find((x) => x.id === id)!
    expect(vuePourLui.sur_moi).toBe(true)
    const vuePourAdmin = (await rpc<(Signalement & { sur_moi: boolean })[]>(db, ADMIN, 'console_lister_signalements')).find((x) => x.id === id)!
    expect(vuePourAdmin.sur_moi).toBe(false)
    await rpc(db, ADMIN, 'decider_signalement', { p_signalement_id: id, p_decision: 'rejete', p_note: 'Vérifié (note fictive)' })
    expect(await statutSignalement(db, id)).toBe('rejete')
    await admin(db, `update public.profils set roles = array['acheteur', 'vendeur'] where id = $1`, [profilBasma])
  })

  it('l’effacement du compte d’un auteur garde le signalement, sans auteur', async () => {
    const u = await creerUtilisateur(db)
    const s = await signaler(u, ATELIER_POTERIE, 'contenu_offensant')
    await admin(db, 'delete from auth.users where id = $1', [u])
    const [apres] = await admin<{ auteur_id: string | null; statut: string }>(
      db,
      'select auteur_id, statut from public.signalements where id = $1',
      [s.id],
    )
    expect(apres).toEqual({ auteur_id: null, statut: 'ouvert' })
    const vue = (await rpc<Signalement[]>(db, ADMIN, 'console_lister_signalements')).find((x) => x.id === s.id)!
    expect(vue.auteur_nom).toBeNull()
  })
})

describe('BM-03 · interrupteurs dans la console', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('allumer, éteindre : l’équipe, chaque bascule au journal avec son auteur', async () => {
    await rpc(db, MODERATEUR, 'basculer_interrupteur', { p_nom: 'devenir_vendeur', p_allume: false })
    expect(await derniereLigne(db)).toMatchObject({
      action: 'interrupteur.eteint',
      cible_type: 'interrupteur',
      cible_id: 'devenir_vendeur',
      auteur_id: MODERATEUR,
      details: { avant: true, apres: false },
    })
    expect((await rpc<Record<string, boolean>>(db, LEILA, 'lister_interrupteurs')).devenir_vendeur).toBe(false)
    await rpc(db, ADMIN, 'basculer_interrupteur', { p_nom: 'devenir_vendeur', p_allume: true })
    expect(await derniereLigne(db)).toMatchObject({ action: 'interrupteur.allume', auteur_id: ADMIN })
    // Rebasculer dans le même état n'écrit rien.
    const n = await nombreLignes(db)
    await rpc(db, ADMIN, 'basculer_interrupteur', { p_nom: 'devenir_vendeur', p_allume: true })
    expect(await nombreLignes(db)).toBe(n)
  })

  it('allumage progressif : une fonction éteinte pour tous, allumée pour quelques profils choisis', async () => {
    await rpc(db, ADMIN, 'basculer_interrupteur', { p_nom: 'signaler', p_allume: false })
    const i = await rpc<InterrupteurConsole>(db, MODERATEUR, 'ajouter_profil_interrupteur', { p_nom: 'signaler', p_profil_id: SOPHIE })
    expect(i.pour_profils).toEqual([expect.objectContaining({ id: SOPHIE, nom_affiche: 'Sophie Martin' })])
    expect((await rpc<Record<string, boolean>>(db, SOPHIE, 'lister_interrupteurs')).signaler).toBe(true)
    expect((await rpc<Record<string, boolean>>(db, LEILA, 'lister_interrupteurs')).signaler).toBe(false)
    expect((await rpc<Record<string, boolean>>(db, null, 'lister_interrupteurs')).signaler).toBe(false)
    expect(await derniereLigne(db)).toMatchObject({
      action: 'interrupteur.profil_ajoute',
      cible_id: 'signaler',
      auteur_id: MODERATEUR,
      details: { profils: [{ id: SOPHIE, nom: 'Sophie Martin' }] },
    })
    // Ajouter deux fois ne double rien ; un vendeur montre son atelier dans la console.
    const n = await nombreLignes(db)
    await rpc(db, MODERATEUR, 'ajouter_profil_interrupteur', { p_nom: 'signaler', p_profil_id: SOPHIE })
    expect(await nombreLignes(db)).toBe(n)
    const avecVendeur = await rpc<InterrupteurConsole>(db, MODERATEUR, 'ajouter_profil_interrupteur', {
      p_nom: 'signaler',
      p_profil_id: VENDEUR_SEFFARINE,
    })
    expect(avecVendeur.pour_profils.map((p) => p.nom_atelier)).toEqual([null, 'Dinanderie Benjelloun'])
    const liste = await rpc<InterrupteurConsole[]>(db, MODERATEUR, 'console_lister_interrupteurs')
    expect(liste.find((x) => x.nom === 'signaler')?.pour_profils).toHaveLength(2)
    expect(liste.map((x) => x.nom)).toEqual([...liste.map((x) => x.nom)].sort())
    // Retirer : la personne n'y a plus accès, et c'est au journal.
    await rpc(db, ADMIN, 'retirer_profil_interrupteur', { p_nom: 'signaler', p_profil_id: SOPHIE })
    expect((await rpc<Record<string, boolean>>(db, SOPHIE, 'lister_interrupteurs')).signaler).toBe(false)
    expect(await derniereLigne(db)).toMatchObject({
      action: 'interrupteur.profil_retire',
      auteur_id: ADMIN,
      details: { profils: [{ id: SOPHIE, nom: 'Sophie Martin' }] },
    })
    await expect(rpc(db, ADMIN, 'ajouter_profil_interrupteur', { p_nom: 'inconnu', p_profil_id: SOPHIE })).rejects.toMatchObject({
      code: 'interrupteur_inconnu',
    })
    await expect(rpc(db, ADMIN, 'ajouter_profil_interrupteur', { p_nom: 'signaler', p_profil_id: INCONNU })).rejects.toMatchObject({
      code: 'profil_inconnu',
    })
    await expect(rpc(db, ADMIN, 'retirer_profil_interrupteur', { p_nom: 'inconnu', p_profil_id: SOPHIE })).rejects.toMatchObject({
      code: 'interrupteur_inconnu',
    })
  })

  // Adaptation de la relecture BM-01 : la table n'a plus de droit d'écriture
  // directe (ni l'équipe ni personne). Le déclencheur journalise toujours une
  // écriture faite au nom d'une personne (fonction security definer, ou
  // propriétaire de la base avec le jeton d'une personne) : c'est ce chemin qu'on vérifie.
  it('une écriture directe de l’équipe dans la table est refusée ; faite au nom d’une personne, elle est journalisée', async () => {
    await expect(sql(db, ADMIN, `update public.interrupteurs set allume = false where nom = 'demo'`)).rejects.toThrow(/permission denied/)
    await expect(sql(db, MODERATEUR, `insert into public.interrupteurs (nom, allume) values ('brique_future', true)`)).rejects.toThrow(
      /permission denied/,
    )
    await expect(sql(db, MODERATEUR, `update public.interrupteurs set nom = 'renomme' where nom = 'signaler'`)).rejects.toThrow(
      /permission denied/,
    )
    await expect(sql(db, LEILA, `update public.interrupteurs set allume = true where nom = 'demo' returning nom`)).rejects.toThrow()
    const auNomDe = (qui: string, requete: string, params: unknown[] = []) =>
      db.transaction(async (tx) => {
        await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: qui, role: 'authenticated' })])
        await tx.query(requete, params)
      })
    await auNomDe(ADMIN, `update public.interrupteurs set allume = false where nom = 'demo'`)
    expect(await derniereLigne(db)).toMatchObject({ action: 'interrupteur.eteint', cible_id: 'demo', auteur_id: ADMIN })
    // Une description changée, un interrupteur créé à la main : au journal aussi.
    await auNomDe(MODERATEUR, `update public.interrupteurs set commentaire = 'Écran de démonstration (fictif)' where nom = 'demo'`)
    expect(await derniereLigne(db)).toMatchObject({
      action: 'interrupteur.commentaire_modifie',
      cible_id: 'demo',
      auteur_id: MODERATEUR,
      details: { avant: 'Écran de démonstration du socle', apres: 'Écran de démonstration (fictif)' },
    })
    await auNomDe(ADMIN, `insert into public.interrupteurs (nom, commentaire, pour_profils) values ('essai_fictif', 'Essai fictif', array[$1::uuid])`, [SOPHIE])
    expect(await derniereLigne(db)).toMatchObject({
      action: 'interrupteur.cree',
      cible_id: 'essai_fictif',
      auteur_id: ADMIN,
      details: { allume: false, commentaire: 'Essai fictif', profils: [{ id: SOPHIE, nom: 'Sophie Martin' }] },
    })
    await expect(sql(db, LEILA, `insert into public.interrupteurs (nom) values ('pirate')`)).rejects.toThrow()
  })

  it('chercher une personne par son nom, son atelier ou son numéro (10 au plus, 2 caractères au moins)', async () => {
    type P = { id: string; nom_affiche: string; nom_atelier: string | null }
    const cherche = (q: string) => rpc<P[]>(db, MODERATEUR, 'console_chercher_profils', { p_recherche: q })
    expect((await cherche('sophie')).map((p) => p.id)).toEqual([SOPHIE])
    expect((await cherche('Tazi')).map((p) => p.nom_atelier)).toEqual(['Maroquinerie Tazi'])
    expect((await cherche('06 00 00 00 34')).map((p) => p.id)).toEqual([CARLOS])
    expect(await cherche('s')).toEqual([])
    expect(await cherche('%%')).toEqual([])
    expect((await cherche('an')).length).toBeLessThanOrEqual(10)
    await expect(cherche('x'.repeat(61))).rejects.toMatchObject({ code: 'texte_trop_long' })
  })
})

describe('BM-03 · réglages', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('les réglages de départ, avec les propositions pour les briques suivantes, lisibles par tous', async () => {
    const r = await rpc<Reglage[]>(db, MODERATEUR, 'console_lister_reglages')
    expect(Object.fromEntries(r.map((x) => [x.cle, x.valeur]))).toEqual({
      commission_par_defaut_pb: 1000,
      signalements_par_jour_max: 10,
      frais_livraison_fes_medina_centimes: 2000,
      frais_livraison_fes_ville_centimes: 3000,
      frais_livraison_maroc_centimes: 4500,
      delai_confirmation_auto_jours: 3,
      duree_validite_code_achat_jours: 30,
      alerte_commande_bloquee_jours: 7,
      alerte_reversement_retard_jours: 10,
      photo_principale_min_px: 500, // BM-04
    })
    expect(r.filter((x) => x.en_service).map((x) => x.cle).sort()).toEqual(['commission_par_defaut_pb', 'photo_principale_min_px', 'signalements_par_jour_max'])
    expect(r.every((x) => x.type === 'entier' && x.minimum !== null && x.maximum !== null)).toBe(true)
    // Rien de secret : un visiteur lit un réglage (frais de livraison montrés avant la commande).
    expect(await rpc(db, null, 'lire_reglage', { p_cle: 'frais_livraison_fes_medina_centimes' })).toBe(2000)
    expect(await rpc(db, LEILA, 'reglage_entier', { p_cle: 'delai_confirmation_auto_jours' })).toBe(3)
    expect(await rpc(db, null, 'lire_reglage', { p_cle: 'inconnu' })).toBeNull()
    await expect(rpc(db, null, 'reglage_entier', { p_cle: 'inconnu' })).rejects.toMatchObject({ code: 'reglage_inconnu' })
  })

  it('l’administrateur modifie un réglage dans ses bornes ; l’ancienne et la nouvelle valeur vont au journal', async () => {
    const r = await rpc<Reglage>(db, ADMIN, 'modifier_reglage', { p_cle: 'delai_confirmation_auto_jours', p_valeur: 5 })
    expect(r).toMatchObject({ valeur: 5, modifie_par: ADMIN, modifie_par_nom: 'Salma Alaoui' })
    expect(await derniereLigne(db)).toMatchObject({
      action: 'reglage.modifie',
      cible_type: 'reglage',
      cible_id: 'delai_confirmation_auto_jours',
      auteur_id: ADMIN,
      details: { avant: 3, apres: 5, unite: 'jours' },
    })
    for (const p_valeur of [0, 31, 2.5, true, { jours: 5 }, [5], null]) {
      await expect(
        rpc(db, ADMIN, 'modifier_reglage', { p_cle: 'delai_confirmation_auto_jours', p_valeur }),
        JSON.stringify(p_valeur),
      ).rejects.toMatchObject({ code: 'valeur_reglage_invalide' })
    }
    await expect(rpc(db, ADMIN, 'modifier_reglage', { p_cle: 'inconnu', p_valeur: 1 })).rejects.toMatchObject({ code: 'reglage_inconnu' })
    expect(await rpc(db, null, 'lire_reglage', { p_cle: 'delai_confirmation_auto_jours' })).toBe(5)
  })

  it('règles d’accès : seul l’administrateur change une valeur, par la console ; personne ne change la définition d’un réglage', async () => {
    await expect(rpc(db, MODERATEUR, 'modifier_reglage', { p_cle: 'signalements_par_jour_max', p_valeur: 99 })).rejects.toMatchObject({
      code: 'acces_refuse',
    })
    // Plus d'écriture directe, administrateur compris (relecture) : modifier_reglage seulement.
    for (const qui of [null, ADMIN, MODERATEUR, LEILA]) {
      await expect(
        sql(db, qui, `update public.reglages set valeur = '99' where cle = 'signalements_par_jour_max'`),
        String(qui),
      ).rejects.toThrow(/permission denied/)
      await expect(
        sql(db, qui, `insert into public.reglages (cle, valeur, type, brique) values ('pirate', '1', 'entier', 'BM-03')`),
      ).rejects.toThrow(/permission denied/)
      await expect(sql(db, qui, `delete from public.reglages where cle = 'signalements_par_jour_max'`)).rejects.toThrow(/permission denied/)
    }
    await expect(sql(db, ADMIN, `update public.reglages set maximum = 1000000 where cle = 'signalements_par_jour_max'`)).rejects.toThrow(
      /permission denied/,
    )
    expect(await rpc(db, null, 'lire_reglage', { p_cle: 'signalements_par_jour_max' })).toBe(10)
    // La valeur est contrôlée et journalisée.
    await expect(rpc(db, ADMIN, 'modifier_reglage', { p_cle: 'signalements_par_jour_max', p_valeur: 5000 })).rejects.toMatchObject({
      code: 'valeur_reglage_invalide',
    })
    await rpc(db, ADMIN, 'modifier_reglage', { p_cle: 'signalements_par_jour_max', p_valeur: 12 })
    expect(await derniereLigne(db)).toMatchObject({ action: 'reglage.modifie', details: { avant: 10, apres: 12 } })
    // Le déclencheur garde la définition, même pour une écriture de la base (filet).
    const [{ maximum }] = await admin<{ maximum: number }>(db, `select maximum from public.reglages where cle = 'signalements_par_jour_max'`)
    expect(maximum).toBe(1000)
  })


  it('une brique suivante ajoute ses réglages par sa migration ; un type inconnu est refusé', async () => {
    await admin(
      db,
      `insert into public.reglages (cle, valeur, type, minimum, maximum, unite, brique) values ('essai_brique', '4', 'entier', 1, 9, 'jours', 'BM-07')`,
    )
    expect(await rpc(db, null, 'reglage_entier', { p_cle: 'essai_brique' })).toBe(4)
    await expect(
      admin(db, `insert into public.reglages (cle, valeur, type, brique) values ('essai_texte', '"x"', 'texte', 'BM-07')`),
    ).rejects.toThrow(/valeur_reglage_invalide/)
    await expect(admin(db, `insert into public.reglages (cle, valeur, type, brique) values ('essai_hors', '12', 'entier', 'BM-7')`)).rejects.toThrow()
    await admin(db, `insert into public.reglages (cle, valeur, type, brique) values ('essai_booleen', 'true', 'booleen', 'BM-07')`)
    await expect(rpc(db, ADMIN, 'modifier_reglage', { p_cle: 'essai_booleen', p_valeur: 1 })).rejects.toMatchObject({
      code: 'valeur_reglage_invalide',
    })
    expect(await rpc<Reglage>(db, ADMIN, 'modifier_reglage', { p_cle: 'essai_booleen', p_valeur: false })).toMatchObject({ valeur: false })
  })
})

describe('BM-03 · sécurité de la migration', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(false)
  })

  it('sans les données fictives : l’interrupteur signaler naît éteint et la fonction refuse', async () => {
    const [i] = await admin<{ allume: boolean }>(db, `select allume from public.interrupteurs where nom = 'signaler'`)
    expect(i.allume).toBe(false)
    const u = await creerUtilisateur(db)
    await expect(rpc(db, u, 'signaler', { p_cible_type: 'vendeur', p_cible_id: INCONNU, p_motif: 'arnaque' })).rejects.toMatchObject({
      code: 'fonction_eteinte',
    })
    // La console n'a pas d'interrupteur : elle reste joignable pour éteindre les autres.
    expect(await admin(db, `select nom from public.interrupteurs where nom = 'console'`)).toEqual([])
    // Ni journal ni signalement au départ.
    expect(await admin(db, 'select id from public.journal')).toEqual([])
    expect(await admin(db, 'select id from public.signalements')).toEqual([])
  })

  it('RLS activée et politiques nommées <table>_<qui>_<quoi> sur chaque table de la brique', async () => {
    const tables = await admin<{ relname: string; relrowsecurity: boolean }>(
      db,
      `select relname, relrowsecurity from pg_class
        where relnamespace = 'public'::regnamespace and relname in ('journal', 'reglages', 'categories', 'signalements')`,
    )
    expect(tables).toHaveLength(4)
    expect(tables.every((t) => t.relrowsecurity)).toBe(true)
    const politiques = await admin<{ tablename: string; policyname: string }>(
      db,
      `select tablename, policyname from pg_policies where tablename in ('journal', 'reglages', 'categories', 'signalements')`,
    )
    for (const p of politiques) expect(p.policyname).toMatch(new RegExp(`^${p.tablename}_[a-z]+_[a-z]+$`))
    // Le journal : une seule politique, de lecture.
    expect(politiques.filter((p) => p.tablename === 'journal').map((p) => p.policyname)).toEqual(['journal_equipe_lecture'])
  })

  it('chaque fonction security definer fixe son search_path ; les fonctions internes ne sont pas appelables', async () => {
    const definer = await admin<{ proname: string; proconfig: string[] | null }>(
      db,
      `select proname, proconfig from pg_proc where pronamespace = 'public'::regnamespace and prosecdef`,
    )
    for (const f of definer) expect(f.proconfig ?? [], f.proname).toContain('search_path=public')
    const internes = [
      'journal_ecrire',
      'journal_inalterable',
      'reglages_avant_ecriture',
      'reglages_journaliser',
      'categories_avant_ecriture',
      'categories_journaliser',
      'signalements_avant_ecriture',
      'signalements_journaliser',
      'interrupteurs_journaliser',
      'profils_pour_journal',
    ]
    for (const f of internes) {
      const [r] = await admin<{ anon: boolean; auth: boolean }>(
        db,
        `select has_function_privilege('anon', p.oid, 'execute') as anon,
                has_function_privilege('authenticated', p.oid, 'execute') as auth
           from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = $1`,
        [f],
      )
      expect(r, f).toEqual({ anon: false, auth: false })
    }
  })
})

describe('BM-03 · données fictives', () => {
  it('le seed se rejoue sans rien doubler et ne laisse aucune ligne « système » au journal', async () => {
    const db = await nouvelleBase(true)
    const compter = async () =>
      (
        await admin<{ s: number; j: number; c: number; r: number }>(
          db,
          `select (select count(*)::int from public.signalements) as s, (select count(*)::int from public.journal) as j,
                  (select count(*)::int from public.categories) as c, (select count(*)::int from public.reglages) as r`,
        )
      )[0]
    const avant = await compter()
    // BM-04 ajoute un signalement (pièce), quatre lignes de journal et un réglage.
    expect(avant).toEqual({ s: 6, j: 9, c: 11, r: 10 })
    await db.exec(lireSources(true).seed!)
    expect(await compter()).toEqual(avant)
    const [i] = await admin<{ allume: boolean }>(db, `select allume from public.interrupteurs where nom = 'signaler'`)
    expect(i.allume).toBe(true)
    // Les décisions fictives sont prises par l'équipe fictive.
    const decides = await admin<{ decide_par: string }>(db, `select decide_par from public.signalements where statut <> 'ouvert'`)
    expect(decides.map((d) => d.decide_par).sort()).toEqual([ADMIN, MODERATEUR])
    expect(await admin(db, 'select id from public.journal where auteur_id is null')).toEqual([])
  })
})
