import type { PGlite, Transaction } from '@electric-sql/pglite'
import {
  BUCKETS_INEFFACABLES,
  ErreurMetier,
  codeErreur,
  codeErreurSql,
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
  const resultat = await db.transaction(async (tx) => {
    const claims = identite
      ? { sub: identite.userId, role: 'authenticated' }
      : { role: 'anon' }
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)])
    await tx.exec(identite ? 'set local role authenticated' : 'set local role anon')
    return fn(tx)
  })
  // PGlite n'écrit pas la base dans IndexedDB à la fin d'une transaction, seulement
  // après la requête suivante hors transaction : recharger la page juste après
  // une écriture (publier une pièce, enregistrer un réglage) la perdait.
  await db.syncToFs()
  return resultat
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
    const sqlstate = (e as { code?: unknown } | null)?.code
    throw new ErreurMetier(codeErreurSql(message, typeof sqlstate === 'string' ? sqlstate : null), message)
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

  /**
   * Comme Supabase Auth : un compte inconnu ne se crée que si le crochet
   * « Before User Created » (avant_creation_compte) l'accepte, et Supabase
   * l'appelle dès la demande de code (avant tout SMS). Renvoie l'id du compte
   * existant, ou null s'il sera créé.
   */
  private async compteOuCreationPermise(champ: 'phone' | 'email', valeur: string): Promise<string | null> {
    const existant = await this.db.query<{ id: string }>(`select id from auth.users where ${champ} = $1`, [valeur])
    if (existant.rows[0]) return existant.rows[0].id
    const evenement = { user: { [champ]: valeur, app_metadata: { provider: champ } } }
    const r = await this.db.query<{ r: { error?: { message?: string } } | null }>(
      'select public.avant_creation_compte($1::jsonb) as r',
      [JSON.stringify(evenement)],
    )
    const refus = r.rows[0]?.r?.error
    if (refus) throw new ErreurMetier(codeErreur(refus.message ?? ''), refus.message)
    return null
  }

  async envoyerCode(telephone: string): Promise<DemandeCode> {
    await this.compteOuCreationPermise('phone', telephoneAuth(telephone))
    const code = codeAleatoire()
    this.codes.set(`tel:${telephone}`, code)
    return { codeAffiche: code }
  }

  async envoyerLienCourriel(email: string): Promise<DemandeCode> {
    await this.compteOuCreationPermise('email', email.toLowerCase())
    const code = codeAleatoire()
    this.codes.set(`mail:${email.toLowerCase()}`, code)
    return { codeAffiche: code }
  }

  private async connecter(cle: string, code: string, champ: 'phone' | 'email', valeur: string) {
    if (this.codes.get(cle) !== code) throw new ErreurMetier('code_invalide')
    this.codes.delete(cle)
    let id = await this.compteOuCreationPermise(champ, valeur)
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

/**
 * Buckets dont les règles d'accès sont celles de Supabase Storage (BM-04) :
 * la doublure les évalue avec les mêmes fonctions SQL, au nom de la personne
 * connectée. `depot` : peut-elle déposer ce chemin ; `lecture` : peut-elle
 * lire ce fichier (sinon, son adresse est vide, comme une URL signée refusée).
 */
const REGLES_STOCKAGE: Record<string, { depot: string; lecture: string }> = {
  pieces: { depot: 'public.chemin_photo_permis', lecture: 'public.photo_lisible' },
}

class StockageDoublure implements StorageAdapter {
  private readonly db: PGlite
  private readonly identite: () => Identite
  constructor(db: PGlite, identite: () => Identite = () => null) {
    this.db = db
    this.identite = identite
  }

  /** Les chemins que la personne connectée peut lire dans ce bucket. */
  private async lisibles(bucket: string, chemins: string[]): Promise<Set<string>> {
    const regle = REGLES_STOCKAGE[bucket]
    if (!regle) return new Set(chemins)
    const r = await enTantQue(this.db, this.identite(), (tx) =>
      tx.query<{ c: string }>(`select c from unnest($1::text[]) c where ${regle.lecture}(c)`, [chemins]),
    )
    return new Set(r.rows.map((l) => l.c))
  }

  /** Écriture unique, comme StockageSupabase (R2) : un fichier déposé ne se remplace pas. */
  async deposer(bucket: string, chemin: string, fichier: Blob) {
    const regle = REGLES_STOCKAGE[bucket]
    if (regle) {
      const qui = this.identite()
      const permis =
        qui !== null &&
        (await enTantQue(this.db, qui, (tx) => tx.query<{ ok: boolean }>(`select ${regle.depot}($1) as ok`, [chemin])))
          .rows[0]?.ok === true
      if (!permis) throw new ErreurMetier('acces_refuse', `Dépôt refusé : ${bucket}/${chemin}`)
    }
    const dataUrl = await blobEnDataUrl(fichier)
    const r = await this.db.query(
      `insert into demo.fichiers (bucket, chemin, type_mime, donnees) values ($1, $2, $3, $4)
       on conflict (bucket, chemin) do nothing returning chemin`,
      [bucket, chemin, fichier.type || 'application/octet-stream', dataUrl],
    )
    if (r.rows.length === 0) throw new ErreurMetier('depot_echoue', `Fichier déjà présent : ${bucket}/${chemin}`)
    return chemin
  }

  async adresse(bucket: string, chemin: string) {
    if (!(await this.lisibles(bucket, [chemin])).has(chemin)) return ''
    const r = await this.db.query<{ donnees: string }>(
      'select donnees from demo.fichiers where bucket = $1 and chemin = $2',
      [bucket, chemin],
    )
    return r.rows[0]?.donnees ?? ''
  }

  async adresses(bucket: string, chemins: string[]) {
    const uniques = [...new Set(chemins)]
    const resultat: Record<string, string> = Object.fromEntries(uniques.map((c) => [c, '']))
    if (uniques.length === 0) return resultat
    const permis = [...(await this.lisibles(bucket, uniques))]
    const r = await this.db.query<{ chemin: string; donnees: string }>(
      'select chemin, donnees from demo.fichiers where bucket = $1 and chemin = any($2::text[])',
      [bucket, permis],
    )
    for (const l of r.rows) resultat[l.chemin] = l.donnees
    return resultat
  }

  async supprimer(bucket: string, chemin: string) {
    if (BUCKETS_INEFFACABLES.includes(bucket)) throw new ErreurMetier('suppression_interdite')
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
    this.stockage = new StockageDoublure(db, () => {
      const s = this.auth.session()
      return s ? { userId: s.userId } : null
    })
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
