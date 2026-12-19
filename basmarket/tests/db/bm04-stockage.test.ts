import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'
import { idPhoto, idPiece } from '../../src/features/pieces/fictives'
import { preparerBase } from '../../src/data/demo/pglite-backend'
import type { PieceConsole } from '../../src/features/pieces/types'
import { admin, lireSources, rpc, sql, type Base } from '../aide/base'

// Règles du bucket « pieces » sur le schéma storage de Supabase (bloc DO de
// la migration 20261218000400, complété par 000410) : la démo et les autres
// tests n'ont pas ce schéma, ces règles n'étaient donc jamais exécutées.
const id = (fin: string) => `00000000-0000-4000-8000-${fin.padStart(12, '0')}`
const ADMIN = id('a1')
const LEILA = id('31')
const PROFIL_SEFFARINE = id('11')
const PROFIL_ATTARINE = id('17')
const BASMA = id('1018')
const P = idPiece
const SHIM_STOCKAGE = readFileSync(join(__dirname, '..', '..', 'supabase', 'tests', 'shim-stockage.sql'), 'utf8')

async function baseAvecStockage(avecSeed: boolean): Promise<Base> {
  const db = new PGlite()
  const sources = lireSources(avecSeed)
  await preparerBase(db, { ...sources, shim: `${sources.shim}\n${SHIM_STOCKAGE}` })
  return db
}

/** Ce que l'adaptateur Supabase fait en déposant : un INSERT relu (RETURNING) au nom de la personne. */
const deposer = (db: Base, qui: string | null, chemin: string) =>
  sql<{ name: string }>(db, qui, `insert into storage.objects (bucket_id, name) values ('pieces', $1) returning name`, [chemin])

const lisibles = async (db: Base, qui: string | null) =>
  (await sql<{ name: string }>(db, qui, `select name from storage.objects where bucket_id = 'pieces' order by name`)).map((o) => o.name)

describe('BM-04 · stockage Supabase : règles du bucket « pieces »', () => {
  let db: Base
  const p1 = `${P(1)}/${idPhoto(1, 1)}/origine.svg`
  const p21 = `${P(21)}/${idPhoto(21, 1)}/origine.svg`

  beforeAll(async () => {
    db = await baseAvecStockage(true)
    // Les fichiers du seed, déposés en propriétaire (comme scripts/pieces-fictives.mjs en préproduction).
    await admin(db, `insert into storage.objects (bucket_id, name) values ('pieces', $1), ('pieces', $2)`, [p1, p21])
  })

  it('le bucket est privé ; la production n’accepte pas le SVG, la préproduction (seed) si', async () => {
    const sansSeed = await baseAvecStockage(false)
    expect(await admin(sansSeed, `select public, allowed_mime_types from storage.buckets where id = 'pieces'`)).toEqual([
      { public: false, allowed_mime_types: ['image/jpeg', 'image/png', 'image/webp'] },
    ])
    expect((await admin<{ m: string[] }>(db, `select allowed_mime_types as m from storage.buckets where id = 'pieces'`))[0].m).toContain(
      'image/svg+xml',
    )
  })

  it('lecture : le public voit les photos d’une pièce en vitrine, pas celles d’une pièce à relire ; l’atelier et l’équipe voient les siennes', async () => {
    for (const qui of [null, LEILA]) expect(await lisibles(db, qui), String(qui)).toEqual([p1])
    expect(await lisibles(db, PROFIL_ATTARINE)).toEqual([p1, p21])
    expect(await lisibles(db, ADMIN)).toEqual([p1, p21])
  })

  it('dépôt : ni le public, ni une acheteuse, ni un vendeur ; l’équipe seulement, sur un chemin permis, et le relit aussitôt', async () => {
    const chemin = `${P(1)}/${randomUUID()}/origine.jpg`
    for (const qui of [null, LEILA, PROFIL_SEFFARINE]) {
      await expect(deposer(db, qui, chemin), String(qui)).rejects.toThrow(/row-level security|permission denied/)
    }
    // L'INSERT … RETURNING de l'équipe passe : la règle de lecture la laisse relire un fichier pas encore rattaché à une photo.
    expect(await deposer(db, ADMIN, chemin)).toEqual([{ name: chemin }])
    for (const mauvais of [
      `${P(1)}/${randomUUID()}/origine.svg`,
      `${P(1)}/${randomUUID()}/../origine.jpg`,
      `${randomUUID()}/${randomUUID()}/origine.jpg`, // pièce inconnue
      `${P(1)}/${randomUUID()}/autre.jpg`,
    ]) {
      await expect(deposer(db, ADMIN, mauvais), mauvais).rejects.toThrow(/row-level security/)
    }
    // Ni modification ni suppression (R2) : aucune règle ne les permet, même à l'équipe.
    expect(await sql(db, ADMIN, `update storage.objects set name = name || '.x' where name = $1 returning name`, [chemin])).toEqual([])
    expect(await sql(db, ADMIN, `delete from storage.objects where name = $1 returning name`, [chemin])).toEqual([])
    expect(await admin(db, `select name from storage.objects where name = $1`, [chemin])).toEqual([{ name: chemin }])
  })

  it('une photo déposée par l’équipe se rattache à la pièce ; le public lit sa copie sans métadonnées, pas l’original', async () => {
    const p = await rpc<PieceConsole>(db, ADMIN, 'console_creer_piece', {
      p_vendeur_id: BASMA,
      p_piece: {
        categorie: 'tissage', titre: 'Coussin au stockage', langue_origine: 'fr', prix_centimes: 40_000, etat: 'neuf',
        mode_vente: 'en_stock', stock: 2, accord_atelier: 'Prix et fiche relus avec l’atelier (accord fictif).',
      },
    })
    const pid = randomUUID()
    const base = `${p.id}/${pid}/`
    const photo = {
      id: pid, vue: 'face', type_mime: 'image/jpeg', largeur_px: 1600, hauteur_px: 1200, poids_octets: 300_000,
      chemin_origine: `${base}origine.jpg`, chemin_origine_publique: `${base}origine-publique.jpg`,
      chemin_optimisee: `${base}optimisee.webp`, chemin_vignette: `${base}vignette.webp`,
    }
    // Sans fichiers dans storage.objects, la base refuse (fichier_existe lit le vrai stockage).
    await expect(rpc(db, ADMIN, 'console_ajouter_photo', { p_piece_id: p.id, p_photo: photo, p_modifiee_le: p.modifie_le })).rejects.toMatchObject({
      code: 'fichier_introuvable',
    })
    for (const c of [photo.chemin_origine, photo.chemin_origine_publique, photo.chemin_optimisee, photo.chemin_vignette]) {
      await deposer(db, ADMIN, c)
    }
    const avecPhoto = await rpc<PieceConsole>(db, ADMIN, 'console_ajouter_photo', { p_piece_id: p.id, p_photo: photo, p_modifiee_le: p.modifie_le })
    await expect(lisibles(db, null)).resolves.not.toContain(photo.chemin_origine_publique)
    await rpc(db, ADMIN, 'console_publier_piece', { p_piece_id: p.id, p_modifiee_le: avecPhoto.modifie_le })
    const publics = await lisibles(db, null)
    expect(publics).toEqual(expect.arrayContaining([photo.chemin_origine_publique, photo.chemin_optimisee, photo.chemin_vignette]))
    expect(publics).not.toContain(photo.chemin_origine)
    expect(await lisibles(db, ADMIN)).toContain(photo.chemin_origine)
  })
})
