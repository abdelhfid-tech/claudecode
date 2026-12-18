import { beforeAll, describe, expect, it } from 'vitest'
import { admin, creerUtilisateur, nouvelleBase, rpc, sql, type Base } from '../aide/base'

// Comptes fictifs du seed (supabase/seed.sql, section BM-02).
const ADMIN = '00000000-0000-4000-8000-0000000000a1'
const MODERATEUR = '00000000-0000-4000-8000-0000000000a2'
const COURSIER = '00000000-0000-4000-8000-0000000000a3'
const VENDEUR_SEFFARINE = '00000000-0000-4000-8000-000000000011'
const VENDEUR_CHOUARA = '00000000-0000-4000-8000-000000000012'
const VENDEUR_EN_ATTENTE = '00000000-0000-4000-8000-000000000016'
const VENDEUR_SUSPENDU = '00000000-0000-4000-8000-000000000020'
const ATELIER_SEFFARINE = '00000000-0000-4000-8000-000000001011'
const ATELIER_CHOUARA = '00000000-0000-4000-8000-000000001012'
const ATELIER_EN_ATTENTE = '00000000-0000-4000-8000-000000001016'
const ATELIER_SUSPENDU = '00000000-0000-4000-8000-000000001020'
const ACHETEUR = '00000000-0000-4000-8000-000000000031'

const DEMANDE_ARTISAN = {
  type: 'artisan',
  nom_atelier: 'Atelier fictif du Derb',
  metier: 'Potier',
  souk: 'Aïn Nokbi',
  modes_vente: ['en_stock', 'sur_commande'],
}

interface Compte {
  profil: { id: string; roles: string[]; telephone: string | null; nom_affiche: string; langue: string }
  vendeur: { id: string; statut: string; type: string } | null
  est_equipe: boolean
}

let db: Base

beforeAll(async () => {
  db = await nouvelleBase(true)
})

describe('BM-02 · profils et rôles', () => {
  it("l'inscription crée un profil acheteur, avec le téléphone au format international", async () => {
    const [u] = await admin<{ id: string }>(db, `insert into auth.users (phone) values ('212611223344') returning id`)
    const c = await rpc<Compte>(db, u.id, 'mon_compte')
    expect(c.profil.roles).toEqual(['acheteur'])
    expect(c.profil.telephone).toBe('+212611223344')
    expect(c.vendeur).toBeNull()
    expect(c.est_equipe).toBe(false)
  })

  it('le profil suit le numéro du compte quand il change', async () => {
    const id = await creerUtilisateur(db, '+212611000001')
    await admin(db, `update auth.users set phone = '212611000002' where id = $1`, [id])
    const [p] = await admin<{ telephone: string }>(db, 'select telephone from public.profils where id = $1', [id])
    expect(p.telephone).toBe('+212611000002')
  })

  it("mon_compte renvoie null sans connexion", async () => {
    expect(await rpc(db, null, 'mon_compte')).toBeNull()
  })

  it('a_le_role et est_equipe lisent profils.roles de la personne connectée', async () => {
    const roles = async (qui: string | null) =>
      (await sql<{ a: boolean; m: boolean; c: boolean; e: boolean }>(
        db,
        qui,
        `select public.a_le_role('administrateur') a, public.a_le_role('moderateur') m, public.a_le_role('coursier') c, public.est_equipe() e`,
      ))[0]
    expect(await roles(ADMIN)).toEqual({ a: true, m: false, c: false, e: true })
    expect(await roles(MODERATEUR)).toEqual({ a: false, m: true, c: false, e: true })
    expect(await roles(COURSIER)).toEqual({ a: false, m: false, c: true, e: false })
    expect(await roles(ACHETEUR)).toEqual({ a: false, m: false, c: false, e: false })
    expect(await roles(null)).toEqual({ a: false, m: false, c: false, e: false })
  })

  it('modifier_mon_profil change le nom et la langue, et refuse une langue inconnue', async () => {
    const id = await creerUtilisateur(db)
    const c = await rpc<Compte>(db, id, 'modifier_mon_profil', { p_nom_affiche: '  Nour  ', p_langue: 'ar' })
    expect(c.profil.nom_affiche).toBe('Nour')
    expect(c.profil.langue).toBe('ar')
    await expect(rpc(db, id, 'modifier_mon_profil', { p_langue: 'xx' })).rejects.toMatchObject({ code: 'langue_invalide' })
    await expect(rpc(db, null, 'modifier_mon_profil', { p_nom_affiche: 'x' })).rejects.toMatchObject({ code: 'connexion_requise' })
  })
})

describe('BM-02 · un utilisateur ne peut jamais s’attribuer un rôle lui-même', () => {
  it('ni par une requête directe sur profils', async () => {
    const id = await creerUtilisateur(db)
    await expect(sql(db, id, `update public.profils set roles = array['acheteur','administrateur'] where id = $1`, [id])).rejects.toThrow()
    const [p] = await admin<{ roles: string[] }>(db, 'select roles from public.profils where id = $1', [id])
    expect(p.roles).toEqual(['acheteur'])
  })

  it('ni par attribuer_role, même administrateur, sur son propre compte', async () => {
    await expect(rpc(db, ADMIN, 'attribuer_role', { p_profil_id: ADMIN, p_role: 'coursier' })).rejects.toMatchObject({
      code: 'role_sur_soi_interdit',
    })
  })

  it('seul un administrateur attribue ou retire un rôle à quelqu’un d’autre', async () => {
    const cible = await creerUtilisateur(db)
    for (const qui of [ACHETEUR, MODERATEUR, VENDEUR_SEFFARINE, null]) {
      await expect(rpc(db, qui, 'attribuer_role', { p_profil_id: cible, p_role: 'coursier' })).rejects.toMatchObject({
        code: 'acces_refuse',
      })
    }
    const r = await rpc<{ roles: string[] }>(db, ADMIN, 'attribuer_role', { p_profil_id: cible, p_role: 'coursier' })
    expect(r.roles).toEqual(['acheteur', 'coursier'])
    await expect(rpc(db, ADMIN, 'attribuer_role', { p_profil_id: cible, p_role: 'roi' })).rejects.toMatchObject({ code: 'role_invalide' })
    await expect(rpc(db, ADMIN, 'retirer_role', { p_profil_id: cible, p_role: 'acheteur' })).rejects.toMatchObject({
      code: 'role_acheteur_permanent',
    })
    const r2 = await rpc<{ roles: string[] }>(db, ADMIN, 'retirer_role', { p_profil_id: cible, p_role: 'coursier' })
    expect(r2.roles).toEqual(['acheteur'])
  })
})

describe('BM-02 · Les tests des règles d’accès sont verts', () => {
  it('RLS est activée sur profils et vendeurs, et les politiques suivent la convention <table>_<qui>_<quoi>', async () => {
    const tables = await admin<{ relname: string; relrowsecurity: boolean }>(
      db,
      `select relname, relrowsecurity from pg_class where relname in ('profils', 'vendeurs') and relnamespace = 'public'::regnamespace`,
    )
    expect(tables).toHaveLength(2)
    expect(tables.every((t) => t.relrowsecurity)).toBe(true)
    const pol = await admin<{ policyname: string; tablename: string }>(
      db,
      `select policyname, tablename from pg_policies where tablename in ('profils', 'vendeurs')`,
    )
    expect(pol.every((p) => p.policyname.startsWith(`${p.tablename}_`))).toBe(true)
    // Aucune politique pour anon : un visiteur non connecté ne lit rien.
    const anon = await admin(db, `select 1 from pg_policies where tablename in ('profils', 'vendeurs') and 'anon' = any(roles)`)
    expect(anon).toHaveLength(0)
  })

  it('profils : chacun ne lit que son profil ; un visiteur ne lit rien', async () => {
    const lus = await sql<{ id: string }>(db, ACHETEUR, 'select id from public.profils')
    expect(lus.map((l) => l.id)).toEqual([ACHETEUR])
    await expect(sql(db, null, 'select id from public.profils')).rejects.toThrow()
  })

  it('profils : personne ne modifie un profil par une requête directe, le sien compris (relecture)', async () => {
    // Avant la relecture, la requête directe sur son propre profil passait sans
    // les contrôles de modifier_mon_profil (caractères de contrôle, sens d'écriture).
    for (const [qui, cible] of [
      [ACHETEUR, VENDEUR_SEFFARINE],
      [ADMIN, VENDEUR_SEFFARINE],
      [ACHETEUR, ACHETEUR],
    ]) {
      await expect(sql(db, qui, `update public.profils set nom_affiche = 'pirate' where id = $1`, [cible])).rejects.toThrow(
        /permission denied/,
      )
    }
    const lignes = await admin(db, `select 1 from public.profils where nom_affiche = 'pirate'`)
    expect(lignes).toHaveLength(0)
  })

  it('profils : personne ne crée, ne supprime, ni ne change son téléphone directement', async () => {
    await expect(sql(db, ACHETEUR, `insert into public.profils (id) values (gen_random_uuid())`)).rejects.toThrow()
    await expect(sql(db, ACHETEUR, `delete from public.profils where id = $1`, [ACHETEUR])).rejects.toThrow()
    await expect(sql(db, ACHETEUR, `update public.profils set telephone = '+212699999999' where id = $1`, [ACHETEUR])).rejects.toThrow()
  })

  it('profils et vendeurs : l’équipe voit tout', async () => {
    for (const qui of [ADMIN, MODERATEUR]) {
      const p = await sql(db, qui, 'select id from public.profils')
      const v = await sql(db, qui, 'select id from public.vendeurs')
      expect(p.length).toBeGreaterThanOrEqual(18)
      expect(v.length).toBeGreaterThanOrEqual(10)
    }
  })

  it('le coursier ne voit ni les profils ni les ateliers des autres', async () => {
    expect(await sql(db, COURSIER, 'select id from public.profils')).toHaveLength(1)
    expect(await sql(db, COURSIER, 'select id from public.vendeurs')).toHaveLength(0)
  })

  it('vendeurs : un vendeur ne lit jamais les données d’un autre', async () => {
    const v = await sql<{ id: string }>(db, VENDEUR_SEFFARINE, 'select id from public.vendeurs')
    expect(v.map((x) => x.id)).toEqual([ATELIER_SEFFARINE])
    const p = await sql<{ id: string }>(db, VENDEUR_SEFFARINE, 'select id from public.profils')
    expect(p.map((x) => x.id)).toEqual([VENDEUR_SEFFARINE])
    const autre = await sql(db, VENDEUR_SEFFARINE, 'select * from public.vendeurs where id = $1', [ATELIER_CHOUARA])
    expect(autre).toHaveLength(0)
    await expect(rpc(db, VENDEUR_SEFFARINE, 'exiger_vendeur_actif', { p_vendeur_id: ATELIER_CHOUARA })).rejects.toMatchObject({
      code: 'acces_refuse',
    })
  })

  it('vendeurs : un vendeur ne modifie pas l’atelier d’un autre, ni ne crée d’atelier pour un autre', async () => {
    await expect(
      sql(db, VENDEUR_EN_ATTENTE, `update public.vendeurs set nom_atelier = 'pirate' where id = $1`, [ATELIER_CHOUARA]),
    ).rejects.toThrow(/permission denied/)
    const [v] = await admin<{ nom_atelier: string }>(db, 'select nom_atelier from public.vendeurs where id = $1', [ATELIER_CHOUARA])
    expect(v.nom_atelier).toBe('Maroquinerie Tazi')
    const intrus = await creerUtilisateur(db)
    await expect(
      sql(db, intrus, `insert into public.vendeurs (profil_id, type, nom_atelier) values ($1, 'particulier', 'Faux')`, [ACHETEUR]),
    ).rejects.toThrow()
  })

  it('vendeurs : un vendeur ne change jamais son statut lui-même', async () => {
    await expect(sql(db, VENDEUR_EN_ATTENTE, `update public.vendeurs set statut = 'verifie' where id = $1`, [ATELIER_EN_ATTENTE])).rejects.toThrow()
    await expect(sql(db, VENDEUR_SUSPENDU, `update public.vendeurs set statut = 'verifie' where id = $1`, [ATELIER_SUSPENDU])).rejects.toThrow()
    await expect(rpc(db, VENDEUR_EN_ATTENTE, 'definir_statut_vendeur', { p_vendeur_id: ATELIER_EN_ATTENTE, p_statut: 'verifie' })).rejects.toMatchObject({
      code: 'acces_refuse',
    })
    const intrus = await creerUtilisateur(db)
    await expect(
      sql(db, intrus, `insert into public.vendeurs (profil_id, type, nom_atelier, statut) values ($1, 'particulier', 'Vite vérifié', 'verifie')`, [intrus]),
    ).rejects.toThrow()
    const [v] = await admin<{ statut: string }>(db, 'select statut from public.vendeurs where id = $1', [ATELIER_EN_ATTENTE])
    expect(v.statut).toBe('en_attente')
  })

  it('vendeurs : un acheteur ne lit aucun atelier par la table', async () => {
    expect(await sql(db, ACHETEUR, 'select * from public.vendeurs')).toHaveLength(0)
    await expect(sql(db, null, 'select * from public.vendeurs')).rejects.toThrow()
  })
})

describe('BM-02 · Aucun numéro de téléphone de vendeur n’apparaît dans l’application côté acheteur', () => {
  it('un acheteur ne lit aucun téléphone de vendeur dans profils', async () => {
    const lignes = await sql<{ telephone: string }>(db, ACHETEUR, 'select telephone from public.profils where id <> $1', [ACHETEUR])
    expect(lignes).toHaveLength(0)
  })

  it('la vitrine publique (vendeur_public, lister_vendeurs_publics) n’expose aucun téléphone ni profil', async () => {
    const tels = (await admin<{ telephone: string }>(db, `select telephone from public.profils where telephone is not null`)).map((t) => t.telephone)
    for (const qui of [ACHETEUR, null]) {
      const liste = await rpc<Record<string, unknown>[]>(db, qui, 'lister_vendeurs_publics')
      const un = await rpc<Record<string, unknown>>(db, qui, 'vendeur_public', { p_vendeur_id: ATELIER_SEFFARINE })
      const texte = JSON.stringify([liste, un])
      for (const t of tels) {
        expect(texte).not.toContain(t)
        expect(texte).not.toContain(t.slice(1))
      }
      expect(texte).not.toMatch(/telephone|profil_id|motif/)
      expect(Object.keys(un).sort()).toEqual(['depuis', 'id', 'metier', 'modes_vente', 'nom_atelier', 'souk', 'type', 'verifie'])
    }
  })

  it('seuls les ateliers vérifiés sont publics', async () => {
    const liste = await rpc<{ id: string }[]>(db, null, 'lister_vendeurs_publics')
    const ids = liste.map((v) => v.id)
    expect(ids).toContain(ATELIER_SEFFARINE)
    expect(ids).not.toContain(ATELIER_EN_ATTENTE)
    expect(ids).not.toContain(ATELIER_SUSPENDU)
    expect(await rpc(db, null, 'vendeur_public', { p_vendeur_id: ATELIER_SUSPENDU })).toBeNull()
    const seffarine = await rpc<{ souk: string }[]>(db, null, 'lister_vendeurs_publics', { p_souk: 'Seffarine' })
    expect(seffarine.every((v) => v.souk === 'Seffarine')).toBe(true)
  })
})

describe('BM-02 · Un compte fictif demande à devenir vendeur et reste « en attente »', () => {
  it('la demande crée un atelier « en attente », sans rôle vendeur', async () => {
    const v = await rpc<{ statut: string; type: string }>(db, ACHETEUR, 'demander_a_devenir_vendeur', { p_demande: DEMANDE_ARTISAN })
    expect(v.statut).toBe('en_attente')
    const c = await rpc<Compte>(db, ACHETEUR, 'mon_compte')
    expect(c.vendeur?.statut).toBe('en_attente')
    expect(c.profil.roles).toEqual(['acheteur'])
    // L'atelier reste en attente : il n'apparaît pas dans la vitrine.
    const liste = await rpc<{ id: string }[]>(db, null, 'lister_vendeurs_publics')
    expect(liste.map((x) => x.id)).not.toContain(c.vendeur!.id)
  })

  it('une seule demande par compte', async () => {
    await expect(rpc(db, ACHETEUR, 'demander_a_devenir_vendeur', { p_demande: DEMANDE_ARTISAN })).rejects.toMatchObject({
      code: 'demande_deja_faite',
    })
  })

  it('il faut être connecté', async () => {
    await expect(rpc(db, null, 'demander_a_devenir_vendeur', { p_demande: DEMANDE_ARTISAN })).rejects.toMatchObject({
      code: 'connexion_requise',
    })
  })
})

describe('BM-02 · règles métier de la demande', () => {
  it.each([
    [{ ...DEMANDE_ARTISAN, type: 'grossiste' }, 'type_vendeur_invalide'],
    [{ ...DEMANDE_ARTISAN, nom_atelier: ' x ' }, 'nom_atelier_invalide'],
    [{ ...DEMANDE_ARTISAN, nom_atelier: 'x'.repeat(61) }, 'nom_atelier_invalide'],
    [{ ...DEMANDE_ARTISAN, metier: '  ' }, 'metier_requis'],
    [{ ...DEMANDE_ARTISAN, souk: '' }, 'souk_requis'],
    [{ ...DEMANDE_ARTISAN, type: 'commercant', souk: '' }, 'souk_requis'],
    [{ ...DEMANDE_ARTISAN, modes_vente: [] }, 'mode_vente_invalide'],
    [{ ...DEMANDE_ARTISAN, modes_vente: ['troc'] }, 'mode_vente_invalide'],
    // Relecture : un scalaire faisait échouer jsonb_array_elements_text (erreur_inconnue).
    [{ ...DEMANDE_ARTISAN, modes_vente: 'sur_commande' }, 'mode_vente_invalide'],
    [{ ...DEMANDE_ARTISAN, modes_vente: { a: 'en_stock' } }, 'mode_vente_invalide'],
    [{ ...DEMANDE_ARTISAN, modes_vente: [1] }, 'mode_vente_invalide'],
    [{ type: 'particulier', nom_atelier: 'Mon grenier', modes_vente: ['sur_commande'] }, 'mode_vente_interdit_particulier'],
  ])('refuse %j avec %s', async (demande, code) => {
    const id = await creerUtilisateur(db)
    await expect(rpc(db, id, 'demander_a_devenir_vendeur', { p_demande: demande })).rejects.toMatchObject({ code })
  })

  it('modifier sa demande refuse aussi un mode de vente scalaire, avec une erreur métier', async () => {
    const id = await creerUtilisateur(db)
    await rpc(db, id, 'demander_a_devenir_vendeur', { p_demande: DEMANDE_ARTISAN })
    await expect(
      rpc(db, id, 'modifier_ma_demande_vendeur', { p_demande: { ...DEMANDE_ARTISAN, modes_vente: 'sur_commande' } }),
    ).rejects.toMatchObject({ code: 'mode_vente_invalide' })
  })

  it('un particulier n’a besoin ni de métier ni de souk, et vend seulement des pièces prêtes', async () => {
    const id = await creerUtilisateur(db)
    const v = await rpc<{ modes_vente: string[]; type: string }>(db, id, 'demander_a_devenir_vendeur', {
      p_demande: { type: 'particulier', nom_atelier: 'Le grenier fictif' },
    })
    expect(v.type).toBe('particulier')
    expect(v.modes_vente).toEqual(['en_stock'])
  })

  it('la demande se modifie tant qu’elle est en attente, plus après vérification', async () => {
    const id = await creerUtilisateur(db)
    const v = await rpc<{ id: string }>(db, id, 'demander_a_devenir_vendeur', { p_demande: DEMANDE_ARTISAN })
    const m = await rpc<{ nom_atelier: string }>(db, id, 'modifier_ma_demande_vendeur', {
      p_demande: { ...DEMANDE_ARTISAN, nom_atelier: 'Nouveau nom fictif' },
    })
    expect(m.nom_atelier).toBe('Nouveau nom fictif')
    await rpc(db, MODERATEUR, 'definir_statut_vendeur', { p_vendeur_id: v.id, p_statut: 'verifie' })
    await expect(rpc(db, id, 'modifier_ma_demande_vendeur', { p_demande: DEMANDE_ARTISAN })).rejects.toMatchObject({
      code: 'demande_non_modifiable',
    })
    await expect(sql(db, id, `update public.vendeurs set nom_atelier = 'Changé en douce' where id = $1`, [v.id])).rejects.toThrow(
      /permission denied/,
    )
    const [x] = await admin<{ nom_atelier: string }>(db, 'select nom_atelier from public.vendeurs where id = $1', [v.id])
    expect(x.nom_atelier).toBe('Nouveau nom fictif')
  })
})

describe('BM-02 · Un vendeur « en attente » ou « suspendu » ne peut rien publier', () => {
  it('vendeur_peut_publier : vrai seulement pour un atelier vérifié', async () => {
    const peut = (id: string) => rpc<boolean>(db, null, 'vendeur_peut_publier', { p_vendeur_id: id })
    expect(await peut(ATELIER_SEFFARINE)).toBe(true)
    expect(await peut(ATELIER_EN_ATTENTE)).toBe(false)
    expect(await peut(ATELIER_SUSPENDU)).toBe(false)
  })

  it('exiger_vendeur_actif lève vendeur_en_attente ou vendeur_suspendu', async () => {
    await expect(rpc(db, VENDEUR_EN_ATTENTE, 'exiger_vendeur_actif', { p_vendeur_id: ATELIER_EN_ATTENTE })).rejects.toMatchObject({
      code: 'vendeur_en_attente',
    })
    await expect(rpc(db, VENDEUR_SUSPENDU, 'exiger_vendeur_actif', { p_vendeur_id: ATELIER_SUSPENDU })).rejects.toMatchObject({
      code: 'vendeur_suspendu',
    })
    await expect(rpc(db, VENDEUR_SEFFARINE, 'exiger_vendeur_actif', { p_vendeur_id: ATELIER_SEFFARINE })).resolves.toBeFalsy()
    await expect(rpc(db, ADMIN, 'exiger_vendeur_actif', { p_vendeur_id: ATELIER_SUSPENDU })).rejects.toMatchObject({
      code: 'vendeur_suspendu',
    })
  })

  it('exiger_vendeur_actif contrôle l’accès d’abord : un atelier inconnu ou celui d’un autre donnent la même réponse', async () => {
    const inconnu = '00000000-0000-4000-8000-00000000ffff'
    for (const id of [inconnu, ATELIER_EN_ATTENTE, ATELIER_SUSPENDU]) {
      await expect(rpc(db, ACHETEUR, 'exiger_vendeur_actif', { p_vendeur_id: id })).rejects.toMatchObject({ code: 'acces_refuse' })
    }
    await expect(rpc(db, null, 'exiger_vendeur_actif', { p_vendeur_id: ATELIER_SEFFARINE })).rejects.toMatchObject({ code: 'acces_refuse' })
    await expect(rpc(db, ADMIN, 'exiger_vendeur_actif', { p_vendeur_id: inconnu })).rejects.toMatchObject({ code: 'vendeur_inconnu' })
  })

  it('le rôle vendeur et le statut ne se contredisent jamais : sans le rôle, un atelier vérifié ne publie pas', async () => {
    const base = await nouvelleBase(true)
    // Le rôle vendeur ne s'attribue ni ne se retire à la main : il suit le statut.
    await expect(rpc(base, ADMIN, 'retirer_role', { p_profil_id: VENDEUR_SEFFARINE, p_role: 'vendeur' })).rejects.toMatchObject({
      code: 'role_gere_par_statut',
    })
    await expect(rpc(base, ADMIN, 'attribuer_role', { p_profil_id: ACHETEUR, p_role: 'vendeur' })).rejects.toMatchObject({
      code: 'role_gere_par_statut',
    })
    const [p] = await admin<{ roles: string[] }>(base, 'select roles from public.profils where id = $1', [VENDEUR_SEFFARINE])
    expect(p.roles).toEqual(['acheteur', 'vendeur'])
    // Défense en profondeur : même si le rôle disparaissait (propriétaire de la base), plus de publication.
    await admin(base, `update public.profils set roles = array['acheteur'] where id = $1`, [VENDEUR_SEFFARINE])
    expect(await rpc(base, null, 'vendeur_peut_publier', { p_vendeur_id: ATELIER_SEFFARINE })).toBe(false)
    await expect(rpc(base, VENDEUR_SEFFARINE, 'exiger_vendeur_actif', { p_vendeur_id: ATELIER_SEFFARINE })).rejects.toThrow()
  })
})

describe('BM-02 · statut d’un atelier (fonction de l’équipe)', () => {
  it('l’équipe vérifie un atelier : il devient public et son profil reçoit le rôle vendeur', async () => {
    const id = await creerUtilisateur(db)
    const v = await rpc<{ id: string }>(db, id, 'demander_a_devenir_vendeur', { p_demande: DEMANDE_ARTISAN })
    const r = await rpc<{ statut: string; verifie_le: string }>(db, MODERATEUR, 'definir_statut_vendeur', {
      p_vendeur_id: v.id,
      p_statut: 'verifie',
    })
    expect(r.statut).toBe('verifie')
    expect(r.verifie_le).toBeTruthy()
    const c = await rpc<Compte>(db, id, 'mon_compte')
    expect(c.profil.roles).toEqual(['acheteur', 'vendeur'])
    expect(await rpc(db, null, 'vendeur_public', { p_vendeur_id: v.id })).not.toBeNull()
  })

  it('remis « en attente », l’atelier perd le rôle vendeur et sa date de vérification ; suspendu, il garde le rôle mais ne publie pas', async () => {
    const id = await creerUtilisateur(db)
    const v = await rpc<{ id: string }>(db, id, 'demander_a_devenir_vendeur', { p_demande: DEMANDE_ARTISAN })
    await rpc(db, MODERATEUR, 'definir_statut_vendeur', { p_vendeur_id: v.id, p_statut: 'verifie' })
    const s = await rpc<{ statut: string; verifie_le: string }>(db, ADMIN, 'definir_statut_vendeur', {
      p_vendeur_id: v.id,
      p_statut: 'suspendu',
      p_motif: 'Motif fictif',
    })
    expect(s.verifie_le).toBeTruthy()
    expect((await rpc<Compte>(db, id, 'mon_compte')).profil.roles).toEqual(['acheteur', 'vendeur'])
    expect(await rpc(db, null, 'vendeur_peut_publier', { p_vendeur_id: v.id })).toBe(false)
    const r = await rpc<{ statut: string; verifie_le: string | null }>(db, MODERATEUR, 'definir_statut_vendeur', {
      p_vendeur_id: v.id,
      p_statut: 'en_attente',
    })
    expect(r).toMatchObject({ statut: 'en_attente', verifie_le: null })
    expect((await rpc<Compte>(db, id, 'mon_compte')).profil.roles).toEqual(['acheteur'])
  })

  it('un membre de l’équipe qui a un atelier ne peut ni le vérifier, ni le suspendre, ni lever sa suspension', async () => {
    const base = await nouvelleBase(true)
    for (const membre of [MODERATEUR, ADMIN]) {
      const v = await rpc<{ id: string }>(base, membre, 'demander_a_devenir_vendeur', { p_demande: DEMANDE_ARTISAN })
      for (const [statut, motif] of [['verifie', null], ['suspendu', 'Motif fictif'], ['en_attente', null]] as const) {
        await expect(
          rpc(base, membre, 'definir_statut_vendeur', { p_vendeur_id: v.id, p_statut: statut, p_motif: motif }),
        ).rejects.toMatchObject({ code: 'statut_sur_soi_interdit' })
      }
      const [x] = await admin<{ statut: string }>(base, 'select statut from public.vendeurs where id = $1', [v.id])
      expect(x.statut).toBe('en_attente')
      const [p] = await admin<{ roles: string[] }>(base, 'select roles from public.profils where id = $1', [membre])
      expect(p.roles).not.toContain('vendeur')
    }
    // Un atelier suspendu d'un modérateur : il ne lève pas lui-même la suspension ; un autre membre le peut.
    const [m] = await admin<{ id: string }>(base, 'select id from public.vendeurs where profil_id = $1', [MODERATEUR])
    await rpc(base, ADMIN, 'definir_statut_vendeur', { p_vendeur_id: m.id, p_statut: 'suspendu', p_motif: 'Motif fictif' })
    await expect(rpc(base, MODERATEUR, 'definir_statut_vendeur', { p_vendeur_id: m.id, p_statut: 'verifie' })).rejects.toMatchObject({
      code: 'statut_sur_soi_interdit',
    })
    const r = await rpc<{ statut: string }>(base, ADMIN, 'definir_statut_vendeur', { p_vendeur_id: m.id, p_statut: 'verifie' })
    expect(r.statut).toBe('verifie')
  })

  it('suspendre demande un motif ; hors équipe, refusé', async () => {
    await expect(rpc(db, ADMIN, 'definir_statut_vendeur', { p_vendeur_id: ATELIER_CHOUARA, p_statut: 'suspendu' })).rejects.toMatchObject({
      code: 'motif_requis',
    })
    await expect(rpc(db, ADMIN, 'definir_statut_vendeur', { p_vendeur_id: ATELIER_CHOUARA, p_statut: 'ferme' })).rejects.toMatchObject({
      code: 'statut_invalide',
    })
    for (const qui of [COURSIER, ACHETEUR, VENDEUR_CHOUARA, null]) {
      await expect(rpc(db, qui, 'definir_statut_vendeur', { p_vendeur_id: ATELIER_CHOUARA, p_statut: 'verifie' })).rejects.toMatchObject({
        code: 'acces_refuse',
      })
    }
  })
})

describe('BM-02 · données fictives et interrupteurs', () => {
  it('le seed crée 10 vendeurs, 5 acheteurs, 1 administrateur, 1 modérateur, 1 coursier', async () => {
    const base = await nouvelleBase(true)
    const [n] = await admin<Record<string, number>>(
      base,
      `select
         (select count(*)::int from public.vendeurs) vendeurs,
         (select count(*)::int from public.profils p where roles = array['acheteur'] and not exists (select 1 from public.vendeurs v where v.profil_id = p.id)) acheteurs,
         (select count(*)::int from public.profils where 'administrateur' = any(roles)) administrateurs,
         (select count(*)::int from public.profils where 'moderateur' = any(roles)) moderateurs,
         (select count(*)::int from public.profils where 'coursier' = any(roles)) coursiers,
         (select count(*)::int from public.vendeurs where statut = 'en_attente') en_attente,
         (select count(*)::int from public.vendeurs where statut = 'suspendu') suspendus,
         (select count(*)::int from public.vendeurs where type = 'particulier') particuliers`,
    )
    expect(n).toEqual({ vendeurs: 10, acheteurs: 5, administrateurs: 1, moderateurs: 1, coursiers: 1, en_attente: 1, suspendus: 1, particuliers: 1 })
    const [b] = await admin<{ type: string; statut: string }>(base, `select type, statut from public.vendeurs where nom_atelier = 'BASMA HOME'`)
    expect(b).toEqual({ type: 'commercant', statut: 'verifie' })
    const tels = await admin<{ telephone: string }>(base, 'select telephone from public.profils')
    expect(tels.every((t) => /^\+2126000000\d\d$/.test(t.telephone))).toBe(true)
  })

  it('le seed écrit auth.users comme Supabase Auth : téléphone sans « + », colonnes attendues par GoTrue', async () => {
    const base = await nouvelleBase(true)
    const u = await admin<Record<string, unknown>>(
      base,
      `select phone, aud, role, instance_id::text, phone_confirmed_at, confirmation_token, recovery_token
         from auth.users where id::text like '00000000-0000-4000-8000-%'`,
    )
    expect(u).toHaveLength(18)
    for (const x of u) {
      expect(x.phone).toMatch(/^2126000000\d\d$/)
      expect(x).toMatchObject({ aud: 'authenticated', role: 'authenticated', instance_id: '00000000-0000-0000-0000-000000000000', confirmation_token: '', recovery_token: '' })
      expect(x.phone_confirmed_at).toBeTruthy()
    }
  })

  it('le seed est idempotent', async () => {
    const base = await nouvelleBase(true)
    const { readFileSync } = await import('node:fs')
    const { join } = await import('node:path')
    await base.exec(readFileSync(join(__dirname, '..', '..', 'supabase', 'seed.sql'), 'utf8'))
    const [n] = await admin<{ n: number }>(base, 'select count(*)::int n from public.vendeurs')
    expect(n.n).toBe(10)
  })

  it('les interrupteurs de la brique naissent éteints', async () => {
    const vierge = await nouvelleBase()
    const etat = await rpc<Record<string, boolean>>(vierge, null, 'lister_interrupteurs')
    expect(etat).toMatchObject({ connexion: false, connexion_courriel: false, devenir_vendeur: false })
  })
})
