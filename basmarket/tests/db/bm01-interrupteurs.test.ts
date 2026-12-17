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

  it('sont lisibles par tous, même sans connexion', async () => {
    const lignes = await sql(db, null, 'select nom from public.interrupteurs')
    expect(lignes.length).toBeGreaterThan(0)
  })

  it("ne s'écrivent pas hors de l'équipe, ni par la fonction ni directement", async () => {
    await expect(rpc(db, quelquun, 'basculer_interrupteur', { p_nom: 'demo', p_allume: true })).rejects.toMatchObject({
      code: 'acces_refuse',
    })
    await expect(rpc(db, null, 'basculer_interrupteur', { p_nom: 'demo', p_allume: true })).rejects.toMatchObject({
      code: 'acces_refuse',
    })
    await sql(db, quelquun, `update public.interrupteurs set allume = true where nom = 'demo'`)
    const [r] = await admin<{ allume: boolean }>(db, `select allume from public.interrupteurs where nom = 'demo'`)
    expect(r.allume).toBe(false)
    await expect(sql(db, quelquun, `insert into public.interrupteurs (nom) values ('pirate')`)).rejects.toThrow()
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
