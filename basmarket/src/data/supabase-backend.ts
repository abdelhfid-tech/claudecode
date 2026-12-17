import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  ErreurMetier,
  codeErreur,
  verifierNomSql,
  type AuthAdapter,
  type Backend,
  type RpcArgs,
  type Session,
  type StorageAdapter,
} from './types'

/** Adaptateur Supabase. Seule la clé publique (« anon ») est utilisée ici (R9). */

function versSession(u: { id: string; phone?: string | null; email?: string | null } | null | undefined): Session | null {
  if (!u) return null
  return { userId: u.id, telephone: u.phone || null, email: u.email || null }
}

class AuthSupabase implements AuthAdapter {
  private courante: Session | null = null
  private readonly client: SupabaseClient

  constructor(client: SupabaseClient) {
    this.client = client
    client.auth.getSession().then(({ data }) => {
      this.courante = versSession(data.session?.user)
    })
    client.auth.onAuthStateChange((_e, s) => {
      this.courante = versSession(s?.user)
    })
  }

  session() {
    return this.courante
  }

  async envoyerCode(telephone: string) {
    const { error } = await this.client.auth.signInWithOtp({ phone: telephone })
    if (error) throw new ErreurMetier(codeErreur(error.message), error.message)
    return { codeAffiche: null }
  }

  async verifierCode(telephone: string, code: string) {
    const { data, error } = await this.client.auth.verifyOtp({ phone: telephone, token: code, type: 'sms' })
    if (error || !data.user) throw new ErreurMetier('code_invalide', error?.message)
    return (this.courante = versSession(data.user))!
  }

  async envoyerLienCourriel(email: string) {
    const { error } = await this.client.auth.signInWithOtp({ email })
    if (error) throw new ErreurMetier(codeErreur(error.message), error.message)
    return { codeAffiche: null }
  }

  async verifierCodeCourriel(email: string, code: string) {
    const { data, error } = await this.client.auth.verifyOtp({ email, token: code, type: 'email' })
    if (error || !data.user) throw new ErreurMetier('code_invalide', error?.message)
    return (this.courante = versSession(data.user))!
  }

  async deconnecter() {
    await this.client.auth.signOut()
    this.courante = null
  }

  surChangement(cb: (s: Session | null) => void) {
    const { data } = this.client.auth.onAuthStateChange((_e, s) => cb(versSession(s?.user)))
    return () => data.subscription.unsubscribe()
  }
}

class StockageSupabase implements StorageAdapter {
  private readonly client: SupabaseClient
  constructor(client: SupabaseClient) {
    this.client = client
  }

  async deposer(bucket: string, chemin: string, fichier: Blob) {
    const { error } = await this.client.storage.from(bucket).upload(chemin, fichier, { upsert: true })
    if (error) throw new ErreurMetier('depot_echoue', error.message)
    return chemin
  }

  async adresse(bucket: string, chemin: string) {
    const { data, error } = await this.client.storage.from(bucket).createSignedUrl(chemin, 3600)
    if (error) throw new ErreurMetier('fichier_introuvable', error.message)
    return data.signedUrl
  }

  async supprimer(bucket: string, chemin: string) {
    await this.client.storage.from(bucket).remove([chemin])
  }
}

export class SupabaseBackend implements Backend {
  readonly mode = 'supabase' as const
  readonly client: SupabaseClient
  readonly auth: AuthAdapter
  readonly stockage: StorageAdapter

  constructor(url: string, cleAnon: string) {
    this.client = createClient(url, cleAnon)
    this.auth = new AuthSupabase(this.client)
    this.stockage = new StockageSupabase(this.client)
  }

  async rpc<T = unknown>(fonction: string, args: RpcArgs = {}): Promise<T> {
    verifierNomSql(fonction)
    const { data, error } = await this.client.rpc(fonction, args)
    if (error) throw new ErreurMetier(codeErreur(error.message), error.message)
    return data as T
  }
}
