/**
 * BM-03 · relecture (20261218000330_bm03_relecture.sql). Chaque test échouait
 * avant la migration : il rejoue une attaque ou un défaut trouvé en relecture.
 * La concurrence (envois simultanés) est dans bm03-concurrence.test.ts.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { enTantQue } from '../../src/data/demo/pglite-backend'
import { admin, creerUtilisateur, nouvelleBase, rpc, sql, type Base } from '../aide/base'

const ADMIN = '00000000-0000-4000-8000-0000000000a1'
const MODERATEUR = '00000000-0000-4000-8000-0000000000a2'
const LEILA = '00000000-0000-4000-8000-000000000031'
const ATELIER_SEFFARINE = '00000000-0000-4000-8000-000000001011'
const ATELIER_TAZI = '00000000-0000-4000-8000-000000001012'
const ATELIER_CEDRE = '00000000-0000-4000-8000-000000001013'
const ATELIER_POTERIE = '00000000-0000-4000-8000-000000001014'
const ATELIER_TISSAGES = '00000000-0000-4000-8000-000000001015'

const RLO = '\u202e' // forçage de sens (droite à gauche)
const ZWSP = '\u200b' // espace sans chasse
const NBSP = '\u00a0'
const BEL = '\u0007'

interface Categorie {
  id: string
  code: string
  noms: Record<string, string>
  taux_commission_pb: number
  ordre: number
}
interface Signalement {
  id: string
  details: string
  auteur_id: string | null
  statut: string
  par_moi: boolean
}

const derniereLigne = async (db: Base) =>
  (await admin<{ id: number; action: string; details: Record<string, unknown> }>(db, 'select * from public.journal order by id desc limit 1'))[0]
const nombreLignes = async (db: Base) => Number((await admin<{ n: number }>(db, 'select count(*)::int as n from public.journal'))[0].n)
const categorie = async (db: Base, code: string) =>
  (await admin<Categorie>(db, 'select * from public.categories where code = $1', [code]))[0]
const statutVendeur = async (db: Base, id: string) =>
  (await admin<{ statut: string }>(db, 'select statut from public.vendeurs where id = $1', [id]))[0].statut

describe('BM-03 relecture · journal', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('journaliser refuse les variantes d’une action réservée qui s’afficheraient comme elle', async () => {
    const n = await nombreLignes(db)
    // « vendeur.en.attente » s'affichait « a remis en attente l'atelier » (relecture, preuve forge.mjs).
    for (const p_action of [
      'vendeur.en.attente',
      'vendeur_en.attente',
      'interrupteur.profil.ajoute',
      'interrupteur.commentaire.modifie',
      'categorie.creee',
      'signalement.rejete',
    ]) {
      await expect(
        rpc(db, MODERATEUR, 'journaliser', { p_action, p_cible_type: 'vendeur', p_cible_id: ATELIER_SEFFARINE, p_details: { motif: 'Faux' } }),
        p_action,
      ).rejects.toMatchObject({ code: 'action_journal_reservee' })
    }
    expect(await nombreLignes(db)).toBe(n)
    // Une autre action sur le même objet reste permise (une brique suivante peut journaliser « vendeur.appele »).
    await rpc(db, MODERATEUR, 'journaliser', { p_action: 'vendeur.appele', p_cible_type: 'vendeur', p_cible_id: ATELIER_SEFFARINE })
    expect(await nombreLignes(db)).toBe(n + 1)
  })

  it('les détails d’une ligne sont bornés : 8 Ko par journaliser, 16 Ko pour tout le monde', async () => {
    const n = await nombreLignes(db)
    await expect(
      rpc(db, MODERATEUR, 'journaliser', { p_action: 'essai.note', p_cible_type: 'essai', p_details: { texte: 'x'.repeat(9000) } }),
    ).rejects.toMatchObject({ code: 'texte_trop_long' })
    await rpc(db, MODERATEUR, 'journaliser', { p_action: 'essai.note', p_cible_type: 'essai', p_details: { texte: 'x'.repeat(7000) } })
    // Même la base elle-même ne grossit pas une ligne au-delà de 16 Ko.
    await expect(
      admin(db, `select public.journal_ecrire('essai.note', 'essai', null, '', jsonb_build_object('t', repeat('x', 20000)))`),
    ).rejects.toThrow(/journal_details_taille/)
    expect(await nombreLignes(db)).toBe(n + 1)
  })

  it('l’identifiant et le libellé de la cible sont propres (ni forçage de sens, ni caractères étranges)', async () => {
    await expect(
      rpc(db, MODERATEUR, 'journaliser', { p_action: 'essai.note', p_cible_type: 'essai', p_cible_id: `abc${RLO}def` }),
    ).rejects.toMatchObject({ code: 'action_journal_invalide' })
    await expect(
      rpc(db, MODERATEUR, 'journaliser', { p_action: 'essai.note', p_cible_type: 'essai', p_cible_libelle: `Atelier ${RLO}erèiF` }),
    ).rejects.toMatchObject({ code: 'texte_invalide' })
    await rpc(db, MODERATEUR, 'journaliser', {
      p_action: 'essai.note',
      p_cible_type: 'essai',
      p_cible_id: 'commande:2026-12-18_001',
      p_cible_libelle: `  Commande${NBSP}${NBSP}fictive  `,
    })
    expect(await admin(db, 'select cible_libelle from public.journal order by id desc limit 1')).toEqual([{ cible_libelle: 'Commande fictive' }])
  })

  it('personne, hors la base, ne touche à la séquence des identifiants du journal', async () => {
    for (const qui of [null, LEILA, ADMIN]) {
      await expect(sql(db, qui, `select setval('public.journal_id_seq', 1)`), String(qui)).rejects.toThrow(/permission denied/)
      await expect(sql(db, qui, `select nextval('public.journal_id_seq')`)).rejects.toThrow(/permission denied/)
    }
    // Les actions de la console continuent d'écrire.
    await rpc(db, MODERATEUR, 'journaliser', { p_action: 'essai.note', p_cible_type: 'essai' })
  })

  it('une catégorie au journal porte ses noms actuels, pour l’afficher dans la langue de l’écran', async () => {
    const cuir = await categorie(db, 'cuir')
    await rpc(db, ADMIN, 'modifier_categorie', { p_categorie_id: cuir.id, p_modifs: { taux_commission_pb: 900 } })
    const page = await rpc<{ lignes: { cible_type: string; cible_noms?: Record<string, string> }[] }>(db, MODERATEUR, 'console_lister_journal', {
      p_filtre: { cible_type: 'categorie' },
      p_limite: 5,
    })
    expect(page.lignes[0].cible_noms).toMatchObject({ fr: 'Cuir', ar: 'الجلد' })
    const tableau = await rpc<{ journal: { cible_type: string; cible_noms?: Record<string, string> }[] }>(db, ADMIN, 'console_tableau_de_bord')
    expect(tableau.journal.find((l) => l.cible_type === 'categorie')?.cible_noms).toMatchObject({ ar: 'الجلد' })
    // Pas de noms pour une autre cible.
    const vendeurs = await rpc<{ lignes: Record<string, unknown>[] }>(db, MODERATEUR, 'console_lister_journal', { p_filtre: { cible_type: 'vendeur' } })
    expect(vendeurs.lignes.every((l) => !('cible_noms' in l))).toBe(true)
  })
})

describe('BM-03 relecture · droits', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('un visiteur ne lit pas qui a modifié un réglage (identifiant d’un compte de l’équipe, R8)', async () => {
    await rpc(db, ADMIN, 'modifier_reglage', { p_cle: 'signalements_par_jour_max', p_valeur: 11 })
    for (const qui of [null, LEILA]) {
      for (const colonnes of ['modifie_par', 'modifie_le', '*']) {
        await expect(sql(db, qui, `select ${colonnes} from public.reglages`), `${qui} ${colonnes}`).rejects.toThrow(/permission denied/)
      }
      // Le reste se lit toujours (valeurs publiques, BM-30 décidera des réglages privés).
      const [r] = await sql<{ valeur: number }>(db, qui, `select cle, valeur, type, minimum, maximum, unite, brique, en_service, description
        from public.reglages where cle = 'signalements_par_jour_max'`)
      expect(r.valeur).toBe(11)
    }
    // La console, elle, nomme l'auteur.
    const liste = await rpc<{ cle: string; modifie_par_nom: string }[]>(db, MODERATEUR, 'console_lister_reglages')
    expect(liste.find((r) => r.cle === 'signalements_par_jour_max')?.modifie_par_nom).toBe('Salma Alaoui')
  })

  it('les fonctions de l’équipe ne sont pas appelables sans connexion ; les aides techniques ne sont pas appelables du tout', async () => {
    const droits = await admin<{ fonction: string; anon: boolean; authenticated: boolean }>(
      db,
      `select p.oid::regprocedure::text as fonction,
              has_function_privilege('anon', p.oid, 'execute') as anon,
              has_function_privilege('authenticated', p.oid, 'execute') as authenticated
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public'`,
    )
    const par = (debut: string) => droits.filter((d) => d.fonction.startsWith(`${debut}(`))
    const equipe = [
      'console_tableau_de_bord', 'console_lister_vendeurs', 'console_vendeur', 'console_lister_categories',
      'console_lister_signalements', 'console_lister_interrupteurs', 'console_chercher_profils', 'console_lister_reglages',
      'console_lister_journal', 'creer_categorie', 'modifier_categorie', 'modifier_reglage', 'decider_signalement',
      'retirer_cible_signalee', 'journaliser',
    ]
    for (const f of equipe) {
      expect(par(f), f).not.toEqual([])
      for (const d of par(f)) expect(d, f).toMatchObject({ anon: false, authenticated: true })
    }
    // Toute fonction console_* (y compris celles qu'ajouteront d'autres briques) suit la règle.
    for (const d of droits.filter((x) => x.fonction.startsWith('console_'))) expect(d.anon, d.fonction).toBe(false)
    const internes = [
      'retirer_cible', 'champs_categorie', 'noms_nettoyes', 'verifier_noms_categorie', 'code_depuis_nom', 'cle_nom_categorie',
      'signalement_console', 'motif_montre_au_vendeur',
    ]
    for (const f of internes) {
      expect(par(f), f).not.toEqual([])
      for (const d of par(f)) expect(d, f).toMatchObject({ anon: false, authenticated: false })
    }
    for (const f of ['interrupteur_console', 'texte_correspond', 'ligne_journal_console']) {
      for (const d of par(f)) expect(d, f).toMatchObject({ anon: false, authenticated: true })
    }
    // Le visiteur reçoit acces_refuse (42501), comme avant, mais dès la porte.
    await expect(rpc(db, null, 'console_tableau_de_bord')).rejects.toMatchObject({ code: 'acces_refuse' })
    // retirer_cible ne s'appelle plus directement, même par l'équipe : retirer_cible_signalee seulement.
    await expect(
      rpc(db, MODERATEUR, 'retirer_cible', { p_cible_type: 'vendeur', p_cible_id: ATELIER_TISSAGES, p_motif: 'Retrait sans signalement' }),
    ).rejects.toMatchObject({ code: 'acces_refuse' })
    expect(await statutVendeur(db, ATELIER_TISSAGES)).toBe('verifie')
  })

  it('la recherche d’une personne (essai d’un interrupteur) ne montre que les 4 derniers chiffres du téléphone', async () => {
    const r = await rpc<Record<string, unknown>[]>(db, MODERATEUR, 'console_chercher_profils', { p_recherche: 'Leïla' })
    expect(r).toHaveLength(1)
    expect(r[0]).not.toHaveProperty('telephone')
    const [{ telephone }] = await admin<{ telephone: string }>(db, 'select telephone from public.profils where id = $1', [LEILA])
    expect(r[0].telephone_fin).toBe(telephone.replace(/\D/g, '').slice(-4))
    // La recherche par numéro marche toujours.
    const parNumero = await rpc<{ id: string }[]>(db, MODERATEUR, 'console_chercher_profils', { p_recherche: `0${telephone.replace(/\D/g, '').slice(-9)}` })
    expect(parNumero.map((p) => p.id)).toContain(LEILA)
  })
})

describe('BM-03 relecture · catégories', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('l’administrateur n’écrit plus en direct : un doublon d’une catégorie interdite (R6) ne passe plus à côté', async () => {
    // Attaque A7 : « Alimentaire » ouverte aux particuliers, insérée à côté de la catégorie interdite.
    await expect(
      sql(db, ADMIN, `insert into public.categories (code, noms, taux_commission_pb, ouverte_particuliers)
        values ('nourriture', '{"fr": "Alimentaire"}', 1000, true)`),
    ).rejects.toThrow(/permission denied/)
    await expect(rpc(db, ADMIN, 'creer_categorie', { p_categorie: { noms: { fr: 'alimentaire !' }, ouverte_particuliers: true } })).rejects.toMatchObject({
      code: 'categorie_existe',
    })
    // Même la base ne crée pas deux catégories du même nom (index unique).
    await expect(admin(db, `insert into public.categories (code, noms) values ('nourriture', '{"fr": "ALIMENTAIRE"}')`)).rejects.toThrow(
      /categories_nom_fr_unique/,
    )
  })

  it('un nom déjà porté dans une autre langue, ou sans lettre latine, est un doublon aussi', async () => {
    // « الخزف » est le nom arabe de Céramique ; « خزف » aussi (article retiré), « الْخَزَف » aussi (voyelles).
    for (const noms of [
      { fr: 'Poterie', ar: 'الخزف' },
      { fr: 'Poterie', ar: 'خزف' },
      { fr: 'Poterie', ar: 'الْخَزَف' },
      { fr: 'Poterie', en: 'ceramics' },
      { fr: 'Poterie', es: 'CERÁMICA' },
    ]) {
      await expect(rpc(db, ADMIN, 'creer_categorie', { p_categorie: { noms } }), JSON.stringify(noms)).rejects.toMatchObject({
        code: 'categorie_existe',
      })
    }
    // Un nom français sans lettre latine se créait plusieurs fois (« زرابي », codes categorie, categorie_2…).
    const a = await rpc<Categorie>(db, ADMIN, 'creer_categorie', { p_categorie: { noms: { fr: 'زرابي' } } })
    expect(a.code).toBe('categorie')
    for (const fr of ['زرابي', ' زرابي ! ', 'الزرابي']) {
      await expect(rpc(db, ADMIN, 'creer_categorie', { p_categorie: { noms: { fr } } }), fr).rejects.toMatchObject({ code: 'categorie_existe' })
    }
    // Un renommage vers le nom d'une autre catégorie, dans n'importe quelle langue : refusé.
    const cuir = await categorie(db, 'cuir')
    await expect(rpc(db, ADMIN, 'modifier_categorie', { p_categorie_id: cuir.id, p_modifs: { noms: { en: 'Weaving' } } })).rejects.toMatchObject({
      code: 'categorie_existe',
    })
    // Sa propre traduction, elle, se corrige (aux accents et majuscules près).
    const c = await rpc<Categorie>(db, ADMIN, 'modifier_categorie', { p_categorie_id: cuir.id, p_modifs: { noms: { en: 'LEATHER' } } })
    expect(c.noms.en).toBe('LEATHER')
  })

  it('un nom fait seulement de ponctuation, ou qui force le sens d’écriture, est refusé', async () => {
    for (const [noms, code] of [
      [{ fr: '« ! »' }, 'nom_categorie_invalide'],
      [{ fr: 'Vannerie', en: '...' }, 'nom_categorie_invalide'],
      [{ fr: `Vann${ZWSP}erie` }, 'texte_invalide'],
      [{ fr: `Vannerie ${RLO}eiretnaV` }, 'texte_invalide'],
      [{ fr: 'Vannerie', ar: 12 }, 'nom_categorie_invalide'],
      [{ fr: 'Vannerie', ar: null }, 'nom_categorie_invalide'],
    ] as const) {
      await expect(rpc(db, ADMIN, 'creer_categorie', { p_categorie: { noms } }), JSON.stringify(noms)).rejects.toMatchObject({ code })
    }
    // Une valeur qui n'est pas un texte n'efface plus le nom arabe en silence.
    const cedre = await categorie(db, 'cedre')
    await expect(rpc(db, ADMIN, 'modifier_categorie', { p_categorie_id: cedre.id, p_modifs: { noms: { ar: 12 } } })).rejects.toMatchObject({
      code: 'nom_categorie_invalide',
    })
    expect((await categorie(db, 'cedre')).noms.ar).toBe('خشب الأرز')
    // Les blancs (espaces insécables comprises) sont ramenés à une espace.
    const v = await rpc<Categorie>(db, ADMIN, 'creer_categorie', { p_categorie: { noms: { fr: `  Vannerie${NBSP}${NBSP}et   osier ` } } })
    expect(v.noms.fr).toBe('Vannerie et osier')
  })

  it('un taux ou un ordre écrit en décimal entier (800.0) est accepté comme entier, sans erreur technique', async () => {
    const cuir = await categorie(db, 'cuir')
    const c = await rpc<Categorie>(db, ADMIN, 'modifier_categorie', { p_categorie_id: cuir.id, p_modifs: { taux_commission_pb: 800.0, ordre: 25.0 } })
    expect(c).toMatchObject({ taux_commission_pb: 800, ordre: 25 })
    // JSON.stringify écrit 800 pour 800.0 : on envoie le texte JSON tel qu'un client peut l'écrire.
    const [r] = await enTantQue(db, { userId: ADMIN }, async (tx) =>
      (await tx.query<{ c: Categorie }>(`select public.creer_categorie('{"noms": {"fr": "Dinanderie"}, "taux_commission_pb": 900.0, "ordre": 15.0}'::jsonb) as c`)).rows,
    )
    expect(r.c).toMatchObject({ taux_commission_pb: 900, ordre: 15 })
    await expect(
      enTantQue(db, { userId: ADMIN }, (tx) => tx.query(`select public.modifier_categorie($1, '{"taux_commission_pb": 800.5}'::jsonb)`, [cuir.id])),
    ).rejects.toThrow(/taux_commission_invalide/)
  })
})

describe('BM-03 relecture · signalements', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
    // Assez de place pour tous les essais de ce bloc.
    await rpc(db, ADMIN, 'modifier_reglage', { p_cle: 'signalements_par_jour_max', p_valeur: 50 })
  })

  const signaler = (qui: string, p_cible_id: string, p_motif: string, p_details = '') =>
    rpc<Signalement>(db, qui, 'signaler', { p_cible_type: 'vendeur', p_cible_id, p_motif, p_details })

  it('les précisions refusent les forçages de sens et les caractères de contrôle, et gardent les retours à la ligne', async () => {
    const u = await creerUtilisateur(db)
    for (const details of [`Faux ${RLO}ecivres`, `Bip${BEL}`, `Texte${ZWSP}collé`]) {
      await expect(signaler(u, ATELIER_TAZI, 'arnaque', details), JSON.stringify(details)).rejects.toMatchObject({ code: 'texte_invalide' })
    }
    // « Autre » exige des précisions : des espaces insécables seules n'en sont pas.
    for (const details of [`${NBSP}${NBSP}`, ` \n \n `, '\t']) {
      await expect(signaler(u, ATELIER_TAZI, 'autre', details), JSON.stringify(details)).rejects.toMatchObject({ code: 'details_requis' })
    }
    const s = await signaler(u, ATELIER_TAZI, 'autre', `  Première ligne${NBSP}${NBSP}ici \r\n\r\n\r\n\r\n  Deuxième   ligne  `)
    const [{ details }] = await admin<{ details: string }>(db, 'select details from public.signalements where id = $1', [s.id])
    expect(details).toBe('Première ligne ici\n\nDeuxième ligne')
  })

  it('le signalement prend un verrou par auteur avant de compter (envois simultanés : bm03-concurrence)', async () => {
    const u = await creerUtilisateur(db)
    const verrous = await enTantQue(db, { userId: u }, async (tx) => {
      await tx.query(`select public.signaler('vendeur', $1, 'arnaque', 'Signalement fictif')`, [ATELIER_POTERIE])
      return (await tx.query<{ n: number }>(`select count(*)::int as n from pg_locks where locktype = 'advisory' and granted`)).rows[0].n
    })
    expect(verrous).toBe(1)
  })

  it('un membre de l’équipe ne décide pas d’un signalement qu’il a lui-même envoyé', async () => {
    const s = await signaler(MODERATEUR, ATELIER_CEDRE, 'contrefacon', 'Signalement fictif du modérateur')
    const n = await nombreLignes(db)
    await expect(rpc(db, MODERATEUR, 'decider_signalement', { p_signalement_id: s.id, p_decision: 'retenu' })).rejects.toMatchObject({
      code: 'decision_sur_son_signalement_interdite',
    })
    await expect(
      rpc(db, MODERATEUR, 'retirer_cible_signalee', { p_signalement_id: s.id, p_motif: 'Contrefaçon confirmée (fictif)' }),
    ).rejects.toMatchObject({ code: 'decision_sur_son_signalement_interdite' })
    expect(await statutVendeur(db, ATELIER_CEDRE)).toBe('verifie')
    expect(await nombreLignes(db)).toBe(n)
    // La console le lui dit ; un autre membre décide.
    const pourLui = (await rpc<Signalement[]>(db, MODERATEUR, 'console_lister_signalements')).find((x) => x.id === s.id)!
    expect(pourLui.par_moi).toBe(true)
    const pourAdmin = (await rpc<Signalement[]>(db, ADMIN, 'console_lister_signalements')).find((x) => x.id === s.id)!
    expect(pourAdmin.par_moi).toBe(false)
    await rpc(db, ADMIN, 'decider_signalement', { p_signalement_id: s.id, p_decision: 'rejete' })
  })

  it('une décision directe « retenu, cible retirée » sans retrait est refusée (faux registre de modération)', async () => {
    const u = await creerUtilisateur(db)
    const s = await signaler(u, ATELIER_TISSAGES, 'contrefacon', 'Signalement fictif')
    await expect(
      sql(db, MODERATEUR, `update public.signalements set statut = 'retenu', cible_retiree = true, decision = 'Retiré (faux)' where id = $1`, [s.id]),
    ).rejects.toThrow(/permission denied/)
    expect(await admin(db, 'select statut, cible_retiree from public.signalements where id = $1', [s.id])).toEqual([
      { statut: 'ouvert', cible_retiree: false },
    ])
    expect(await statutVendeur(db, ATELIER_TISSAGES)).toBe('verifie')
  })

  it('la note de décision et le motif de retrait sont nettoyés ; un motif montré au vendeur fait 5 caractères au moins', async () => {
    const u = await creerUtilisateur(db)
    const s = await signaler(u, ATELIER_TISSAGES, 'arnaque', 'Signalement fictif')
    await expect(rpc(db, ADMIN, 'decider_signalement', { p_signalement_id: s.id, p_decision: 'rejete', p_note: `Note${BEL}` })).rejects.toMatchObject({
      code: 'texte_invalide',
    })
    for (const [p_motif, code] of [
      ['.', 'motif_trop_court'],
      [' ok  ', 'motif_trop_court'],
      [`${NBSP}${NBSP}`, 'motif_requis'],
      [`Motif ${RLO}esrevni`, 'texte_invalide'],
    ] as const) {
      await expect(rpc(db, ADMIN, 'retirer_cible_signalee', { p_signalement_id: s.id, p_motif }), p_motif).rejects.toMatchObject({ code })
    }
    expect(await statutVendeur(db, ATELIER_TISSAGES)).toBe('verifie')
    const r = await rpc<{ statut: string; decision: string }>(db, ADMIN, 'decider_signalement', {
      p_signalement_id: s.id,
      p_decision: 'rejete',
      p_note: `  Vendeur  rappelé${NBSP}(fictif)  `,
    })
    expect(r).toMatchObject({ statut: 'rejete', decision: 'Vendeur rappelé (fictif)' })
    expect((await derniereLigne(db)).details).toMatchObject({ decision: 'Vendeur rappelé (fictif)' })
  })
})

describe('BM-03 relecture · motif d’une suspension (montré au vendeur)', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase(true)
  })

  it('refuse un forçage de sens ou un caractère de contrôle, et un motif d’un seul signe', async () => {
    for (const [p_motif, code] of [
      [`x${RLO}y motif`, 'texte_invalide'],
      [`Motif${BEL} fictif`, 'texte_invalide'],
      ['.', 'motif_trop_court'],
      ['abcd', 'motif_trop_court'],
      [ZWSP, 'texte_invalide'],
      [`${NBSP} `, 'motif_requis'],
    ] as const) {
      await expect(
        rpc(db, ADMIN, 'definir_statut_vendeur', { p_vendeur_id: ATELIER_SEFFARINE, p_statut: 'suspendu', p_motif }),
        JSON.stringify(p_motif),
      ).rejects.toMatchObject({ code })
    }
    expect(await statutVendeur(db, ATELIER_SEFFARINE)).toBe('verifie')
    const v = await rpc<{ motif_statut: string }>(db, ADMIN, 'definir_statut_vendeur', {
      p_vendeur_id: ATELIER_SEFFARINE,
      p_statut: 'suspendu',
      p_motif: `  Pièces non  conformes${NBSP}(fictif) `,
    })
    expect(v.motif_statut).toBe('Pièces non conformes (fictif)')
    // Une note de vérification courte reste permise (elle n'est pas un motif de sanction).
    const w = await rpc<{ motif_statut: string | null }>(db, ADMIN, 'definir_statut_vendeur', {
      p_vendeur_id: ATELIER_SEFFARINE,
      p_statut: 'verifie',
      p_motif: 'OK',
    })
    expect(w.motif_statut).toBe('OK')
  })
})
