import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { appelerRpc, enTantQue, preparerBase, PgliteBackend, type Identite } from '../../src/data/demo/pglite-backend'
import type { RpcArgs } from '../../src/data/types'

const RACINE = join(__dirname, '..', '..', 'supabase')

export function lireSources(avecSeed = false) {
  const dossier = join(RACINE, 'migrations')
  return {
    shim: readFileSync(join(RACINE, 'tests', 'shim-supabase.sql'), 'utf8'),
    migrations: readdirSync(dossier)
      .filter((f) => f.endsWith('.sql'))
      .sort()
      .map((nom) => ({ nom, sql: readFileSync(join(dossier, nom), 'utf8') })),
    seed: avecSeed ? readFileSync(join(RACINE, 'seed.sql'), 'utf8') : undefined,
  }
}

/** Une base neuve, migrations appliquées. `avecSeed` ajoute les données fictives. */
export async function nouvelleBase(avecSeed = false) {
  const db = new PGlite()
  await preparerBase(db, lireSources(avecSeed))
  return db
}

export type Base = PGlite

/** Crée un utilisateur Supabase fictif et renvoie son id. */
export async function creerUtilisateur(db: PGlite, telephone?: string): Promise<string> {
  const tel = telephone ?? `+2126${Math.floor(10000000 + Math.random() * 89999999)}`
  // Comme Supabase Auth : auth.users.phone sans « + ».
  const r = await db.query<{ id: string }>('insert into auth.users (phone) values ($1) returning id', [tel.replace(/\D/g, '')])
  return r.rows[0].id
}

/** Appelle une fonction SQL comme le ferait l'application pour cet utilisateur. */
export function rpc<T = unknown>(db: PGlite, qui: string | null, fonction: string, args: RpcArgs = {}) {
  const identite: Identite = qui ? { userId: qui } : null
  return appelerRpc<T>(db, identite, fonction, args)
}

/** Exécute du SQL brut sous l'identité donnée (pour tester les règles d'accès directes sur les tables). */
export function sql<T = Record<string, unknown>>(db: PGlite, qui: string | null, requete: string, params: unknown[] = []) {
  return enTantQue(db, qui ? { userId: qui } : null, async (tx) => (await tx.query<T>(requete, params)).rows)
}

/** SQL en superutilisateur (préparer des données fictives sans passer par les règles). */
export async function admin<T = Record<string, unknown>>(db: PGlite, requete: string, params: unknown[] = []) {
  return (await db.query<T>(requete, params)).rows
}

export function backendDeTest(db: PGlite) {
  return new PgliteBackend(db, null)
}
