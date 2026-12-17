import type { PGlite, Transaction } from '@electric-sql/pglite'
import {
  ErreurMetier,
  codeErreur,
  verifierNomSql,
  type AuthAdapter,
  type Backend,
  type DemandeCode,
  type RpcArgs,
  type Session,
  type StorageAdapter,
} from '../types'

/**
 * Doublure de Supabase : une vraie base Postgres (PGlite, WebAssembly) qui
 * applique les mêmes migrations et les mêmes règles d'accès que la production.
 * Sert aux tests automatiques et au mode démonstration.
 */

export interface SourcesSql {
  shim: string
  migrations: { nom: string; sql: string }[]
  seed?: string
}

export async function preparerBase(db: PGlite, sources: SourcesSql): Promise<void> {
  await db.exec(sources.shim)
  await db.exec(`create table if not exists demo.migrations (nom text primary key, appliquee_le timestamptz default now())`)
  const deja = new Set(
    (await db.query<{ nom: string }>('select nom from demo.migrations')).rows.map((r) => r.nom),
  )
  for (const m of [...sources.migrations].sort((a, b) => a.nom.localeCompare(b.nom))) {
    if (deja.has(m.nom)) continue
    await db.transaction(async (tx) => {
      await tx.exec(m.sql)
      await tx.query('insert into demo.migrations (nom) values ($1)', [m.nom])
    })
  }
  if (sources.seed) await db.exec(sources.seed)
}

export type Identite = { userId: string; role?: 'authenticated' } | null

/** Exécute `fn` comme le ferait PostgREST pour cet utilisateur (RLS active). */
export async function enTantQue<T>(
  db: PGlite,
  identite: Identite,
  fn: (tx: Transaction) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    const claims = identite
      ? { sub: identite.userId, role: 'authenticated' }
      : { role: 'anon' }
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)])
    await tx.exec(identite ? 'set local role authenticated' : 'set local role anon')
    return fn(tx)
  })
}

function serialiser(v: RpcArgs[string]): unknown {
  if (v !== null && typeof v === 'object' && !(v instanceof Date)) return JSON.stringify(v)
  return v
}

export async function appelerRpc<T>(
  db: PGlite,
  identite: Identite,
  fonction: string,
  args: RpcArgs = {},
): Promise<T> {
  verifierNomSql(fonction)
  const cles = Object.keys(args).map(verifierNomSql)
  const params = cles.map((c, i) => `${c} => $${i + 1}`).join(', ')
  const valeurs = cles.map((c) => serialiser(args[c]))
  try {
    const res = await enTantQue(db, identite, (tx) =>
      tx.query<{ r: T }>(`select public.${fonction}(${params}) as r`, valeurs),
    )
    return res.rows[0]?.r as T
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    throw new ErreurMetier(codeErreur(message), message)
  }
}

const CLE_SESSION = 'basmarket.demo.session'

/**
 * Supabase Auth (GoTrue) stocke auth.users.phone en chiffres seuls, sans « + ».
 * La doublure fait de même, pour que le seed serve aux deux.
 */
export function telephoneAuth(telephone: string): string {
  return telephone.replace(/\D/g, '')
}

function telephoneSession(phone: string | null): string | null {
  return phone ? `+${telephoneAuth(phone)}` : null
}

/** Compte fictif du seed, pour le sélecteur de la démonstration. */
export interface CompteFictif {
  id: string
  nom_affiche: string
  roles: string[]
  nom_atelier: string | null
  statut: string | null
  groupe: 'equipe' | 'vendeurs' | 'acheteurs'
}

function codeAleatoire(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000
  return n.toString().padStart(6, '0')
}

/** Auth de la doublure : le code s'affiche à l'écran au lieu d'être envoyé. */
class AuthDoublure implements AuthAdapter {
  private courante: Session | null
  private codes = new Map<string, string>()
  private abonnes = new Set<(s: Session | null) => void>()
  private readonly db: PGlite
  private readonly memoire: Storage | null

  constructor(db: PGlite, memoire: Storage | null) {
    this.db = db
    this.memoire = memoire
    const brut = memoire?.getItem(CLE_SESSION)
    this.courante = brut ? (JSON.parse(brut) as Session) : null
  }

  session() {
    return this.courante
  }

  private changer(s: Session | null) {
    this.courante = s
    if (s) this.memoire?.setItem(CLE_SESSION, JSON.stringify(s))
    else this.memoire?.removeItem(CLE_SESSION)
    this.abonnes.forEach((cb) => cb(s))
  }

  async envoyerCode(telephone: string): Promise<DemandeCode> {
    const code = codeAleatoire()
    this.codes.set(`tel:${telephone}`, code)
    return { codeAffiche: code }
  }

  async envoyerLienCourriel(email: string): Promise<DemandeCode> {
    const code = codeAleatoire()
    this.codes.set(`mail:${email.toLowerCase()}`, code)
    return { codeAffiche: code }
  }

  private async connecter(cle: string, code: string, champ: 'phone' | 'email', valeur: string) {
    if (this.codes.get(cle) !== code) throw new ErreurMetier('code_invalide')
    this.codes.delete(cle)
    const existant = await this.db.query<{ id: string }>(
      `select id from auth.users where ${champ} = $1`,
      [valeur],
    )
    let id = existant.rows[0]?.id
    if (!id) {
      const cree = await this.db.query<{ id: string }>(
        `insert into auth.users (${champ}) values ($1) returning id`,
        [valeur],
      )
      id = cree.rows[0].id
    }
    const s: Session = {
      userId: id,
      telephone: champ === 'phone' ? telephoneSession(valeur) : null,
      email: champ === 'email' ? valeur : null,
    }
    this.changer(s)
    return s
  }

  verifierCode(telephone: string, code: string) {
    return this.connecter(`tel:${telephone}`, code, 'phone', telephoneAuth(telephone))
  }

  verifierCodeCourriel(email: string, code: string) {
    return this.connecter(`mail:${email.toLowerCase()}`, code, 'email', email.toLowerCase())
  }

  /** Réservé aux tests et au sélecteur de comptes fictifs de la démo. */
  async incarner(userId: string) {
    const r = await this.db.query<{ phone: string | null; email: string | null }>(
      'select phone, email from auth.users where id = $1',
      [userId],
    )
    if (!r.rows[0]) throw new ErreurMetier('compte_inconnu')
    this.changer({ userId, telephone: telephoneSession(r.rows[0].phone), email: r.rows[0].email })
  }

  async deconnecter() {
    this.changer(null)
  }

  surChangement(cb: (s: Session | null) => void) {
    this.abonnes.add(cb)
    return () => {
      this.abonnes.delete(cb)
    }
  }
}

class StockageDoublure implements StorageAdapter {
  private readonly db: PGlite
  constructor(db: PGlite) {
    this.db = db
  }

  async deposer(bucket: string, chemin: string, fichier: Blob) {
    const dataUrl = await blobEnDataUrl(fichier)
    await this.db.query(
      `insert into demo.fichiers (bucket, chemin, type_mime, donnees) values ($1, $2, $3, $4)
       on conflict (bucket, chemin) do update set donnees = excluded.donnees, type_mime = excluded.type_mime`,
      [bucket, chemin, fichier.type || 'application/octet-stream', dataUrl],
    )
    return chemin
  }

  async adresse(bucket: string, chemin: string) {
    const r = await this.db.query<{ donnees: string }>(
      'select donnees from demo.fichiers where bucket = $1 and chemin = $2',
      [bucket, chemin],
    )
    return r.rows[0]?.donnees ?? ''
  }

  async supprimer(bucket: string, chemin: string) {
    await this.db.query('delete from demo.fichiers where bucket = $1 and chemin = $2', [bucket, chemin])
  }
}

export async function blobEnDataUrl(b: Blob): Promise<string> {
  if (typeof FileReader !== 'undefined') {
    return new Promise((ok, ko) => {
      const r = new FileReader()
      r.onload = () => ok(String(r.result))
      r.onerror = () => ko(r.error)
      r.readAsDataURL(b)
    })
  }
  const octets = new Uint8Array(await b.arrayBuffer())
  let binaire = ''
  for (let i = 0; i < octets.length; i += 0x8000) binaire += String.fromCharCode(...octets.subarray(i, i + 0x8000))
  return `data:${b.type || 'application/octet-stream'};base64,${btoa(binaire)}`
}

export class PgliteBackend implements Backend {
  readonly mode = 'demo' as const
  readonly db: PGlite
  readonly auth: AuthDoublure
  readonly stockage: StorageAdapter

  constructor(db: PGlite, memoire: Storage | null = null) {
    this.db = db
    this.auth = new AuthDoublure(db, memoire)
    this.stockage = new StockageDoublure(db)
  }

  rpc<T = unknown>(fonction: string, args: RpcArgs = {}): Promise<T> {
    const s = this.auth.session()
    return appelerRpc<T>(this.db, s ? { userId: s.userId } : null, fonction, args)
  }

  /**
   * Comptes fictifs du seed (UUID 00000000-0000-4000-8000-…). MODE DÉMO
   * UNIQUEMENT : la doublure lit sa propre base ; l'interface ne connaît pas
   * les tables et n'appelle que cette méthode.
   */
  async comptesFictifs(): Promise<CompteFictif[]> {
    const r = await this.db.query<Omit<CompteFictif, 'groupe'>>(
      `select p.id, p.nom_affiche, p.roles, v.nom_atelier, v.statut
         from public.profils p left join public.vendeurs v on v.profil_id = p.id
        where p.id::text like '00000000-0000-4000-8000-%'
        order by p.id`,
    )
    return r.rows.map((c) => ({
      ...c,
      groupe: c.roles.some((x) => ['administrateur', 'moderateur', 'coursier'].includes(x))
        ? 'equipe'
        : c.nom_atelier
          ? 'vendeurs'
          : 'acheteurs',
    }))
  }
}
