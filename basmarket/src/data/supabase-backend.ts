import { createClient, isAuthRetryableFetchError, type SupabaseClient } from '@supabase/supabase-js'
import {
  BUCKETS_INEFFACABLES,
  ErreurMetier,
  codeErreur,
  codeErreurSql,
  verifierNomSql,
  type AuthAdapter,
  type Backend,
  type RpcArgs,
  type Session,
  type StorageAdapter,
} from './types'

/** Adaptateur Supabase. Seule la clé publique (« anon ») est utilisée ici (R9). */

/** Clé de la session Supabase sur le téléphone (fixée pour pouvoir la relire et l'effacer nous-mêmes). */
export const CLE_SESSION_SUPABASE = 'basmarket.auth'

function versSession(u: { id: string; phone?: string | null; email?: string | null } | null | undefined): Session | null {
  if (!u) return null
  // Supabase Auth rend le téléphone sans « + » ; l'application le veut au format international.
  const tel = u.phone ? `+${u.phone.replace(/\D/g, '')}` : null
  return { userId: u.id, telephone: tel, email: u.email || null }
}

function memoire(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/** La session rangée par Supabase sur le téléphone, lue sans réseau. */
function sessionRangee(): Session | null {
  try {
    const brut = memoire()?.getItem(CLE_SESSION_SUPABASE)
    if (!brut) return null
    return versSession((JSON.parse(brut) as { user?: { id: string; phone?: string; email?: string } } | null)?.user)
  } catch {
    return null
  }
}

function effacerSessionRangee() {
  const m = memoire()
  if (!m) return
  for (const suffixe of ['', '-user', '-code-verifier']) m.removeItem(CLE_SESSION_SUPABASE + suffixe)
}

const MESSAGE_RESEAU = /fetch|network|réseau|load failed|timeout|ECONN|ENOTFOUND/i

/**
 * Traduit une erreur de Supabase Auth en code métier (`erreurs.<code>`).
 * Le message brut est gardé pour le diagnostic, jamais montré tel quel.
 */
export function erreurAuth(error: unknown, parDefaut: string): ErreurMetier {
  const e = (error ?? {}) as { code?: string; status?: number; message?: string; name?: string }
  const message = e.message ?? String(error ?? '')
  if (isAuthRetryableFetchError(error) || (!e.status && MESSAGE_RESEAU.test(message))) {
    return new ErreurMetier('hors_connexion', message)
  }
  if (e.code === 'over_sms_send_rate_limit' || e.code === 'over_email_send_rate_limit' || e.code === 'over_request_rate_limit' || e.status === 429) {
    // « For security purposes, you can only request this after 42 seconds. »
    const s = message.match(/(\d+)\s*sec/i)
    return new ErreurMetier('trop_de_demandes', message, { attenteS: s ? Number(s[1]) : undefined })
  }
  if (e.code === 'otp_expired') return new ErreurMetier('code_expire', message)
  if (e.code === 'sms_send_failed') return new ErreurMetier('envoi_sms_echoue', message)
  if (
    e.code === 'phone_provider_disabled' ||
    e.code === 'email_provider_disabled' ||
    e.code === 'signup_disabled' ||
    e.code === 'otp_disabled'
  ) {
    return new ErreurMetier('fonction_eteinte', message)
  }
  if (e.code === 'captcha_failed') return new ErreurMetier('verification_echouee', message)
  if (e.code === 'email_address_invalid') return new ErreurMetier('courriel_invalide', message)
  // Le crochet avant_creation_compte répond par un code (fonction_eteinte, acces_refuse).
  const code = codeErreur(message)
  return code === 'erreur_inconnue' ? new ErreurMetier(parDefaut, message) : new ErreurMetier(code, message)
}

type Evenement = 'INITIAL_SESSION' | 'SIGNED_IN' | 'SIGNED_OUT' | 'TOKEN_REFRESHED' | 'USER_UPDATED' | 'PASSWORD_RECOVERY' | string

export class AuthSupabase implements AuthAdapter {
  private courante: Session | null
  private readonly client: SupabaseClient
  private readonly abonnes = new Set<(s: Session | null) => void>()
  /** Déconnexion demandée : un renouvellement de jeton en vol ne reconnecte pas la personne. */
  private sortie = false
  private readonly delaiDeconnexionMs: number

  constructor(client: SupabaseClient, { delaiDeconnexionMs = 4000 } = {}) {
    this.client = client
    this.delaiDeconnexionMs = delaiDeconnexionMs
    // Lue sans réseau : pas d'écran « déconnecté » au démarrage, et la personne
    // reste reconnue hors connexion même si son jeton a expiré entre-temps.
    this.courante = sessionRangee()
    client.auth.onAuthStateChange((evenement: Evenement, s) => {
      const suivante = versSession(s?.user)
      if (suivante && this.sortie && evenement !== 'SIGNED_IN') return
      if (evenement === 'SIGNED_IN') this.sortie = false
      // Hors connexion, un jeton expiré ne se renouvelle pas : Supabase annonce
      // alors « pas de session » au démarrage sans l'effacer. On garde la personne
      // connectée ; un vrai refus du serveur arrive en SIGNED_OUT.
      if (!suivante && evenement === 'INITIAL_SESSION' && sessionRangee()) return
      this.publier(suivante)
    })
  }

  private publier(s: Session | null) {
    const avant = this.courante
    this.courante = s
    if (avant?.userId === s?.userId && avant?.telephone === s?.telephone && avant?.email === s?.email) return
    this.abonnes.forEach((cb) => cb(s))
  }

  session() {
    return this.courante
  }

  async envoyerCode(telephone: string) {
    const { error } = await this.client.auth.signInWithOtp({ phone: telephone })
    if (error) throw erreurAuth(error, 'telephone_invalide')
    return { codeAffiche: null }
  }

  async verifierCode(telephone: string, code: string) {
    const { data, error } = await this.client.auth.verifyOtp({ phone: telephone, token: code, type: 'sms' })
    if (error || !data.user) throw erreurAuth(error, 'code_invalide')
    this.sortie = false
    this.publier(versSession(data.user))
    return this.courante!
  }

  async envoyerLienCourriel(email: string) {
    const { error } = await this.client.auth.signInWithOtp({ email })
    if (error) throw erreurAuth(error, 'courriel_invalide')
    return { codeAffiche: null }
  }

  async verifierCodeCourriel(email: string, code: string) {
    const { data, error } = await this.client.auth.verifyOtp({ email, token: code, type: 'email' })
    if (error || !data.user) throw erreurAuth(error, 'code_invalide')
    this.sortie = false
    this.publier(versSession(data.user))
    return this.courante!
  }

  /**
   * Déconnecte cet appareil tout de suite, réseau ou pas : la personne qui
   * rend un téléphone partagé ne doit pas rester connectée parce que le réseau
   * est coupé ou lent. Le serveur est prévenu ensuite, au mieux (scope local :
   * les autres appareils de la personne restent connectés).
   */
  async deconnecter() {
    this.sortie = true
    this.publier(null)
    try {
      await Promise.race([
        this.client.auth.signOut({ scope: 'local' }),
        new Promise((fin) => setTimeout(fin, this.delaiDeconnexionMs)),
      ])
    } catch {
      /* hors connexion : la session est effacée ci-dessous */
    }
    effacerSessionRangee()
  }

  surChangement(cb: (s: Session | null) => void) {
    this.abonnes.add(cb)
    return () => {
      this.abonnes.delete(cb)
    }
  }
}

class StockageSupabase implements StorageAdapter {
  private readonly client: SupabaseClient
  constructor(client: SupabaseClient) {
    this.client = client
  }

  async deposer(bucket: string, chemin: string, fichier: Blob) {
    // Jamais d'écrasement silencieux d'un fichier existant (R2 : les photos
    // d'une pièce ne se remplacent pas en douce) ; un nouveau chemin par dépôt.
    const { error } = await this.client.storage.from(bucket).upload(chemin, fichier, { upsert: false })
    if (error) throw new ErreurMetier('depot_echoue', error.message)
    return chemin
  }

  async adresse(bucket: string, chemin: string) {
    const { data, error } = await this.client.storage.from(bucket).createSignedUrl(chemin, 3600)
    if (error) throw new ErreurMetier('fichier_introuvable', error.message)
    return data.signedUrl
  }

  async adresses(bucket: string, chemins: string[]) {
    const uniques = [...new Set(chemins)]
    const resultat: Record<string, string> = Object.fromEntries(uniques.map((c) => [c, '']))
    if (uniques.length === 0) return resultat
    const { data, error } = await this.client.storage.from(bucket).createSignedUrls(uniques, 3600)
    if (error) throw new ErreurMetier('fichier_introuvable', error.message)
    for (const l of data ?? []) if (l.path && l.signedUrl && !l.error) resultat[l.path] = l.signedUrl
    return resultat
  }

  async supprimer(bucket: string, chemin: string) {
    if (BUCKETS_INEFFACABLES.includes(bucket)) throw new ErreurMetier('suppression_interdite')
    await this.client.storage.from(bucket).remove([chemin])
  }
}

export class SupabaseBackend implements Backend {
  readonly mode = 'supabase' as const
  readonly client: SupabaseClient
  readonly auth: AuthAdapter
  readonly stockage: StorageAdapter

  constructor(url: string, cleAnon: string) {
    this.client = createClient(url, cleAnon, { auth: { storageKey: CLE_SESSION_SUPABASE } })
    this.auth = new AuthSupabase(this.client)
    this.stockage = new StockageSupabase(this.client)
  }

  async rpc<T = unknown>(fonction: string, args: RpcArgs = {}): Promise<T> {
    verifierNomSql(fonction)
    let reponse
    try {
      reponse = await this.client.rpc(fonction, args)
    } catch (e) {
      throw new ErreurMetier('hors_connexion', e instanceof Error ? e.message : String(e))
    }
    const { data, error } = reponse
    if (error) {
      // supabase-js rend une panne réseau comme une erreur sans code SQL.
      if (!error.code && MESSAGE_RESEAU.test(error.message)) throw new ErreurMetier('hors_connexion', error.message)
      throw new ErreurMetier(codeErreurSql(error.message, error.code), error.message)
    }
    return data as T
  }
}
