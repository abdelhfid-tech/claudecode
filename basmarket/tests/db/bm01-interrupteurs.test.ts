import { beforeAll, describe, expect, it } from 'vitest'
import { admin, creerUtilisateur, nouvelleBase, rpc, sql, type Base } from '../aide/base'

describe('BM-01 · interrupteurs (R10)', () => {
  let db: Base
  let quelquun: string

  beforeAll(async () => {
    db = await nouvelleBase()
    quelquun = await creerUtilisateur(db)
  })

  it('sont éteints par défaut après les migrations', async () => {
    const etat = await rpc<Record<string, boolean>>(db, null, 'lister_interrupteurs')
    expect(Object.values(etat).every((v) => v === false)).toBe(true)
  })

  it('leur état se lit par tous, même sans connexion, par lister_interrupteurs (booléens seulement)', async () => {
    const etat = await rpc<Record<string, unknown>>(db, null, 'lister_interrupteurs')
    expect(Object.keys(etat).length).toBeGreaterThan(0)
    expect(Object.values(etat).every((v) => typeof v === 'boolean')).toBe(true)
  })

  it('la table elle-même ne se lit que par l’équipe : pour_profils reste caché (relecture)', async () => {
    // Avant la relecture, un visiteur lisait toute la table, identifiants des profils en essai compris.
    await expect(sql(db, null, 'select nom, pour_profils from public.interrupteurs')).rejects.toThrow(/permission denied/)
    expect(await sql(db, quelquun, 'select nom, pour_profils from public.interrupteurs')).toEqual([])
  })

  it("ne s'écrivent pas hors de l'équipe, ni par la fonction ni directement", async () => {
    await expect(rpc(db, quelquun, 'basculer_interrupteur', { p_nom: 'demo', p_allume: true })).rejects.toMatchObject({
      code: 'acces_refuse',
    })
    await expect(rpc(db, null, 'basculer_interrupteur', { p_nom: 'demo', p_allume: true })).rejects.toMatchObject({
      code: 'acces_refuse',
    })
    await expect(sql(db, quelquun, `update public.interrupteurs set allume = true where nom = 'demo'`)).rejects.toThrow(/permission denied/)
    const [r] = await admin<{ allume: boolean }>(db, `select allume from public.interrupteurs where nom = 'demo'`)
    expect(r.allume).toBe(false)
    await expect(sql(db, quelquun, `insert into public.interrupteurs (nom) values ('pirate')`)).rejects.toThrow()
  })

  it('personne ne vide la table, pas même un visiteur (TRUNCATE échappe à la RLS)', async () => {
    for (const qui of [null, quelquun]) {
      await expect(sql(db, qui, 'truncate public.interrupteurs')).rejects.toThrow(/permission denied/)
      await expect(sql(db, qui, `delete from public.interrupteurs where nom = 'demo'`)).rejects.toThrow(/permission denied/)
    }
    expect(await admin(db, `select 1 from public.interrupteurs where nom = 'demo'`)).toHaveLength(1)
  })

  it('peuvent être allumés pour quelques profils seulement (allumage progressif)', async () => {
    await admin(db, `update public.interrupteurs set pour_profils = array[$1::uuid] where nom = 'demo'`, [quelquun])
    const pourLui = await rpc<Record<string, boolean>>(db, quelquun, 'lister_interrupteurs')
    const pourTous = await rpc<Record<string, boolean>>(db, null, 'lister_interrupteurs')
    expect(pourLui.demo).toBe(true)
    expect(pourTous.demo).toBe(false)
    await admin(db, `update public.interrupteurs set pour_profils = '{}' where nom = 'demo'`)
  })

  it('le seed de préproduction les allume', async () => {
    const pre = await nouvelleBase(true)
    const etat = await rpc<Record<string, boolean>>(pre, null, 'lister_interrupteurs')
    expect(Object.values(etat).every((v) => v === true)).toBe(true)
  })
})

describe('BM-01 · interrupteurs contrôlés côté serveur (R10)', () => {
  let db: Base
  let testeur: string
  let autre: string

  beforeAll(async () => {
    db = await nouvelleBase()
    testeur = await creerUtilisateur(db)
    autre = await creerUtilisateur(db)
  })

  it("une fonction derrière un interrupteur éteint refuse l'appel, même en contournant l'écran", async () => {
    await expect(rpc(db, null, 'exiger_interrupteur', { p_nom: 'demo' })).rejects.toMatchObject({ code: 'fonction_eteinte' })
    await expect(rpc(db, testeur, 'exiger_interrupteur', { p_nom: 'demo' })).rejects.toMatchObject({ code: 'fonction_eteinte' })
  })

  it('un interrupteur inconnu compte comme éteint', async () => {
    await expect(rpc(db, testeur, 'exiger_interrupteur', { p_nom: 'inconnu' })).rejects.toMatchObject({ code: 'fonction_eteinte' })
  })

  it("l'allumage progressif ouvre la fonction à ces profils seulement", async () => {
    await admin(db, `update public.interrupteurs set pour_profils = array[$1::uuid] where nom = 'demo'`, [testeur])
    await expect(rpc(db, testeur, 'exiger_interrupteur', { p_nom: 'demo' })).resolves.not.toThrow()
    await expect(rpc(db, autre, 'exiger_interrupteur', { p_nom: 'demo' })).rejects.toMatchObject({ code: 'fonction_eteinte' })
    await admin(db, `update public.interrupteurs set pour_profils = '{}' where nom = 'demo'`)
  })

  it('allumé pour tous, la fonction répond à tous', async () => {
    await admin(db, `update public.interrupteurs set allume = true where nom = 'demo'`)
    await expect(rpc(db, null, 'exiger_interrupteur', { p_nom: 'demo' })).resolves.not.toThrow()
    await admin(db, `update public.interrupteurs set allume = false where nom = 'demo'`)
  })
})
