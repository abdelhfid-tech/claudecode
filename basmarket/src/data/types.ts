/**
 * Contrat de la couche de données (R11 : chaque service extérieur passe par
 * un adaptateur qui a une doublure).
 *
 * Convention : toute lecture et toute écriture passent par une fonction SQL
 * (RPC) du schéma public. Les règles métier et les règles d'accès (RLS) vivent
 * donc en SQL, une seule fois, et sont testées avec PGlite. Le client n'a que
 * deux implémentations triviales : Supabase (production, préproduction) et la
 * doublure PGlite (tests, démonstration hors connexion).
 *
 * Conventions des fonctions SQL :
 *  - nom en snake_case français, paramètres préfixés `p_` ;
 *  - retour `jsonb` (ou `void`) ;
 *  - arguments complexes passés en `jsonb` ;
 *  - erreurs métier levées par `raise exception '<code_erreur>'`, code traduit
 *    côté interface dans `erreurs.<code_erreur>`.
 */

export type RpcArgs = Record<string, string | number | boolean | null | object>

export interface Session {
  userId: string
  telephone: string | null
  email: string | null
}

export interface DemandeCode {
  /** La doublure affiche le code au lieu d'envoyer un SMS. Toujours null en production. */
  codeAffiche: string | null
}

export interface AuthAdapter {
  session(): Session | null
  envoyerCode(telephone: string): Promise<DemandeCode>
  verifierCode(telephone: string, code: string): Promise<Session>
  envoyerLienCourriel(email: string): Promise<DemandeCode>
  verifierCodeCourriel(email: string, code: string): Promise<Session>
  deconnecter(): Promise<void>
  surChangement(cb: (s: Session | null) => void): () => void
}

export interface StorageAdapter {
  /** Dépose un fichier tel quel et renvoie son chemin. */
  deposer(bucket: string, chemin: string, fichier: Blob): Promise<string>
  /** Adresse affichable d'un fichier (URL signée ou data URL en démo). */
  adresse(bucket: string, chemin: string): Promise<string>
  /**
   * Adresses de plusieurs fichiers en une seule requête (une page de la vitrine : une
   * requête, pas vingt-quatre). Un fichier absent ou illisible vaut ''. Ajout de BM-04.
   */
  adresses(bucket: string, chemins: string[]): Promise<Record<string, string>>
  /**
   * Supprime un fichier. Refusé pour le bucket « pieces » (`suppression_interdite`) :
   * l'original d'une photo de pièce est gardé tel quel (R2, BM-04) ; le bucket n'a
   * d'ailleurs aucune règle de suppression.
   */
  supprimer(bucket: string, chemin: string): Promise<void>
}

/** Buckets dont aucun fichier ne se supprime (R2). */
export const BUCKETS_INEFFACABLES: readonly string[] = ['pieces']

export interface Backend {
  readonly mode: 'demo' | 'supabase'
  rpc<T = unknown>(fonction: string, args?: RpcArgs): Promise<T>
  auth: AuthAdapter
  stockage: StorageAdapter
}

export class ErreurMetier extends Error {
  readonly code: string
  /** Secondes à attendre avant de réessayer, quand le service le dit (plafond d'envoi de SMS). */
  readonly attenteS?: number
  constructor(code: string, message?: string, options: { attenteS?: number } = {}) {
    super(message ?? code)
    this.code = code
    this.name = 'ErreurMetier'
    this.attenteS = options.attenteS
  }
}

const NOM_SQL = /^[a-z_][a-z0-9_]*$/

export function verifierNomSql(nom: string): string {
  if (!NOM_SQL.test(nom)) throw new ErreurMetier('nom_invalide', `Nom SQL invalide : ${nom}`)
  return nom
}

/** Extrait un code d'erreur stable depuis un message Postgres ou Supabase. */
export function codeErreur(message: string): string {
  const m = message.trim().match(/^([a-z][a-z0-9_]*)$/)
  return m ? m[1] : 'erreur_inconnue'
}

/**
 * Code d'erreur d'un appel de fonction SQL. Un refus de droit de Postgres
 * (« permission denied for function … », SQLSTATE 42501) devient
 * `acces_refuse`, comme les refus levés par les fonctions elles-mêmes. Un
 * interblocage (40P01) ou un conflit de sérialisation (40001) entre deux
 * actions simultanées devient `conflit_simultane` : recharger et réessayer
 * (BM-03, relecture : jamais « erreur inconnue » pour ce cas).
 */
export function codeErreurSql(message: string, sqlstate?: string | null): string {
  const code = codeErreur(message)
  if (code === 'erreur_inconnue' && sqlstate === '42501') return 'acces_refuse'
  if (code === 'erreur_inconnue' && (sqlstate === '40P01' || sqlstate === '40001')) return 'conflit_simultane'
  return code
}
