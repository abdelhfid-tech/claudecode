import { PGlite } from '@electric-sql/pglite'
import urlPgliteWasm from '@electric-sql/pglite/pglite.wasm?url'
import urlInitdbWasm from '@electric-sql/pglite/initdb.wasm?url'
import urlPgliteData from '@electric-sql/pglite/pglite.data?url'
import shim from '../../../supabase/tests/shim-supabase.sql?raw'
import seed from '../../../supabase/seed.sql?raw'
import { PgliteBackend, preparerBase } from './pglite-backend'
// BM-04 · photos fictives des pièces du seed, déposées dans la doublure du stockage.
import { VERSION_DESSINS } from '../../features/pieces/fictives'
import { deposerPhotosFictives } from '../../features/pieces/photos-demo'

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
  const tout = shim + migrations.map((m) => m.nom + m.sql).join('') + seed + `dessins:${VERSION_DESSINS}`
  let h = 0
  for (let i = 0; i < tout.length; i++) h = (Math.imul(31, h) + tout.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

const CLE_VERSION = 'basmarket.demo.version'

function effacerBase(version: string) {
  try {
    indexedDB.deleteDatabase(`/pglite/basmarket-demo-${version}`)
  } catch {
    // IndexedDB indisponible : il n'y a rien à effacer.
  }
}

export type SurProgression = (p: { recu: number; total: number }) => void

async function ouvrirCachePglite(): Promise<Cache | null> {
  try {
    return typeof caches === 'undefined' ? null : await caches.open('pglite')
  } catch {
    return null
  }
}

/**
 * Télécharge les fichiers de PGlite (moteur et base, environ 16 Mo) en
 * comptant les octets, pour afficher une progression : sur un réseau lent, la
 * première ouverture de la démo prend plusieurs minutes. Ils sont rangés dans
 * le cache « pglite » : les visites suivantes démarrent sans réseau.
 */
async function telechargerPglite(surProgression?: SurProgression) {
  const urls = [urlPgliteWasm, urlInitdbWasm, urlPgliteData].map((u) => new URL(u, location.href).href)
  // Le cache « pglite » est le même que celui du service worker (vite.config.ts) :
  // il sert dès la première visite, même avant que le service worker contrôle la page.
  const cache = await ouvrirCachePglite()
  const reponses = await Promise.all(
    urls.map(async (u) => {
      const enCache = await cache?.match(u).catch(() => undefined)
      if (enCache?.body) return { r: enCache, aRanger: false }
      const r = await fetch(u)
      if (!r.ok || !r.body) throw new Error(`Téléchargement impossible : ${u} (${r.status})`)
      return { r, aRanger: true }
    }),
  ).then((liste) => {
    // Les anciennes versions (noms avec empreinte) sont retirées du cache.
    void cache
      ?.keys()
      .then((cles) => Promise.all(cles.filter((c) => !urls.includes(c.url)).map((c) => cache.delete(c))))
      .catch(() => undefined)
    return liste
  })
  // Les serveurs compressent souvent ces fichiers : content-length manque ou compte
  // les octets compressés. La taille décompressée est connue au build.
  const total = __TAILLE_PGLITE__
  const recus = urls.map(() => 0)
  const signaler = () => surProgression?.({ recu: recus.reduce((a, b) => a + b, 0), total })
  signaler()
  const contenus = await Promise.all(
    reponses.map(async ({ r, aRanger }, i) => {
      const lecteur = r.body!.getReader()
      const morceaux: Uint8Array[] = []
      for (;;) {
        const { done, value } = await lecteur.read()
        if (done) break
        morceaux.push(value)
        recus[i] += value.byteLength
        signaler()
      }
      const blob = new Blob(morceaux as BlobPart[])
      if (aRanger && cache) {
        const entetes = new Headers({ 'content-length': String(blob.size) })
        const type = r.headers.get('content-type')
        if (type) entetes.set('content-type', type)
        await cache.put(urls[i], new Response(blob, { headers: entetes })).catch(() => undefined)
      }
      return blob
    }),
  )
  const [pglite, initdb, donnees] = contenus
  const [pgliteWasmModule, initdbWasmModule] = await Promise.all([
    WebAssembly.compile(await pglite.arrayBuffer()),
    WebAssembly.compile(await initdb.arrayBuffer()),
  ])
  return { pgliteWasmModule, initdbWasmModule, fsBundle: donnees }
}

export async function creerBackendDemo(surProgression?: SurProgression): Promise<PgliteBackend> {
  const version = empreinte()
  const nomBase = `basmarket-demo-${version}`
  const ancienne = localStorage.getItem(CLE_VERSION)
  if (ancienne && ancienne !== version) {
    effacerBase(ancienne)
    localStorage.removeItem('basmarket.demo.session')
  }
  const fichiers = await telechargerPglite(surProgression)
  // Sans IndexedDB (cadre isolé, stockage bloqué), la démo tourne en mémoire :
  // elle marche, mais repart des données fictives à chaque ouverture.
  const db = await PGlite.create(`idb://${nomBase}`, fichiers).catch((e: unknown) => {
    console.warn('[démo] IndexedDB indisponible : base en mémoire.', e)
    return PGlite.create(fichiers)
  })
  const dejaPrete = await db
    .query<{ ok: boolean }>(`select to_regclass('demo.pret') is not null as ok`)
    .then((r) => r.rows[0]?.ok)
    .catch(() => false)
  if (!dejaPrete) {
    await preparerBase(db, { shim, migrations, seed })
    await deposerPhotosFictives(db)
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
  if (version) effacerBase(version)
  location.reload()
}
