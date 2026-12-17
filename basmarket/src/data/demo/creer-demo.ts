import { PGlite } from '@electric-sql/pglite'
import shim from '../../../supabase/tests/shim-supabase.sql?raw'
import seed from '../../../supabase/seed.sql?raw'
import { PgliteBackend, preparerBase } from './pglite-backend'

const fichiers = import.meta.glob('../../../supabase/migrations/*.sql', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const migrations = Object.entries(fichiers).map(([chemin, sql]) => ({
  nom: chemin.split('/').pop()!,
  sql,
}))

/** Empreinte du schéma : si elle change, la base de démo est recréée. */
function empreinte(): string {
  const tout = shim + migrations.map((m) => m.nom + m.sql).join('') + seed
  let h = 0
  for (let i = 0; i < tout.length; i++) h = (Math.imul(31, h) + tout.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

const CLE_VERSION = 'basmarket.demo.version'

export async function creerBackendDemo(): Promise<PgliteBackend> {
  const version = empreinte()
  const nomBase = `basmarket-demo-${version}`
  const ancienne = localStorage.getItem(CLE_VERSION)
  if (ancienne && ancienne !== version) {
    indexedDB.deleteDatabase(`/pglite/basmarket-demo-${ancienne}`)
    localStorage.removeItem('basmarket.demo.session')
  }
  const db = await PGlite.create(`idb://${nomBase}`)
  const dejaPrete = await db
    .query<{ ok: boolean }>(`select to_regclass('demo.pret') is not null as ok`)
    .then((r) => r.rows[0]?.ok)
    .catch(() => false)
  if (!dejaPrete) {
    await preparerBase(db, { shim, migrations, seed })
    await db.exec('create table demo.pret (le timestamptz default now()); insert into demo.pret default values;')
  }
  localStorage.setItem(CLE_VERSION, version)
  return new PgliteBackend(db, localStorage)
}

/** Efface la base de démo (données fictives) et recharge. */
export async function reinitialiserDemo() {
  const version = localStorage.getItem(CLE_VERSION)
  localStorage.removeItem(CLE_VERSION)
  localStorage.removeItem('basmarket.demo.session')
  if (version) indexedDB.deleteDatabase(`/pglite/basmarket-demo-${version}`)
  location.reload()
}
