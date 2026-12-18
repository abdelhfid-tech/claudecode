/** Mise en forme de la console : commissions (points de base), montants, durées, dates. */

/**
 * Locale Intl d'une langue de l'application, la même que pour les prix
 * (lib/argent, formaterDh) : les usages du Maroc (« 1.000 » en français comme
 * dans un prix en DH). L'arabe du Maroc garde les chiffres latins ; l'amazigh
 * n'est pas connu des navigateurs : dates et nombres suivent le français.
 */
export function locale(langue: string): string {
  if (langue === 'zgh') return 'fr-MA'
  return `${langue}-MA`
}

/** Nombre de lignes au plus d'une liste de la console (vendeurs, signalements), comme la base. */
export const LIGNES_MAX = 500

/**
 * Un motif montré au vendeur (suspension, retrait) compte au moins 5 lettres
 * ou chiffres, comme la base (motif_montre_au_vendeur, motif_trop_court) :
 * « ..... » ou cinq caractères invisibles ne lui disent rien.
 */
export const MOTIF_MIN = 5

/**
 * Nombre de lettres et de chiffres d'un texte, comme public.lettres_et_chiffres :
 * forme NFKD (accents et hamza détachés), puis ni signes combinants (accents,
 * tachkil), ni allongement (tatweel), ni ponctuation, ni blancs, ni
 * caractères invisibles.
 */
export function lettresEtChiffres(texte: string): number {
  return Array.from(texte.normalize('NFKD')).filter((c) => c !== '\u0640' && /[\p{L}\p{Nd}]/u.test(c)).length
}

/** 1000 points de base → « 10 % » ; 850 → « 8,5 % » (selon la langue). */
export function formaterTaux(pb: number, langue: string): string {
  return new Intl.NumberFormat(locale(langue), { style: 'percent', maximumFractionDigits: 2 }).format(pb / 10000)
}

/**
 * Chiffres d'un clavier arabe (٠١٢…, ۰۱۲…) et séparateurs arabes (٫ décimal,
 * ، virgule) ramenés aux chiffres latins : « ٨٫٥ » se lit comme « 8.5 ».
 */
export function chiffresLatins(saisie: string): string {
  return saisie
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
    .replace(/\u066B/g, '.')
    .replace(/\u060C/g, ',')
}

/** « 8 », « 8,5 », « 8.5 », « 8 % » ou « ٨٫٥ » → 850 points de base. null si invalide (hors 0-100, plus de 2 décimales). */
export function tauxEnPointsBase(saisie: string): number | null {
  const s = chiffresLatins(saisie).trim().replace(',', '.').replace(/\s*[%٪]$/, '')
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(s)) return null
  const [entier, decimales = ''] = s.split('.')
  const pb = Number(entier) * 100 + Number(decimales.padEnd(2, '0'))
  return pb <= 10000 ? pb : null
}

/** Langues qui écrivent les décimales avec une virgule (l'arabe du Maroc aussi : « 8,5 »). */
const VIRGULE_DECIMALE = ['fr', 'es', 'zgh', 'ar']

/** Valeur du champ de saisie pour un taux : 850 → « 8,5 » en français, « 8.5 » en anglais. */
export function pointsBaseEnSaisie(pb: number, langue = 'fr'): string {
  const n = String(pb / 100)
  return VIRGULE_DECIMALE.includes(langue) ? n.replace('.', ',') : n
}

/** Valeur du champ de saisie pour un montant : 4500 centimes → « 45 », 4550 → « 45,50 ». */
export function centimesEnSaisie(centimes: number, langue = 'fr'): string {
  const n = centimes % 100 === 0 ? String(centimes / 100) : (centimes / 100).toFixed(2)
  return VIRGULE_DECIMALE.includes(langue) ? n.replace('.', ',') : n
}

/** « 3 jours », « 1 jour », « 3 أيام » : Intl accorde le pluriel dans chaque langue. */
export function formaterJours(n: number, langue: string): string {
  return new Intl.NumberFormat(locale(langue), { style: 'unit', unit: 'day', unitDisplay: 'long' }).format(n)
}

export function formaterNombre(n: number, langue: string): string {
  return new Intl.NumberFormat(locale(langue)).format(n)
}

/** « 12 déc., 14:05 » */
export function formaterDate(iso: string, langue: string): string {
  return new Intl.DateTimeFormat(locale(langue), {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

/** « 14:05 » */
export function formaterHeure(iso: string, langue: string): string {
  return new Intl.DateTimeFormat(locale(langue), { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}

/** « il y a 5 minutes », « hier », « il y a 3 jours »… */
export function depuis(iso: string, langue: string, maintenant = Date.now()): string {
  const rtf = new Intl.RelativeTimeFormat(locale(langue), { numeric: 'auto' })
  const s = Math.round((new Date(iso).getTime() - maintenant) / 1000)
  const a = Math.abs(s)
  if (a < 60) return rtf.format(0, 'second')
  if (a < 3600) return rtf.format(Math.round(s / 60), 'minute')
  if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour')
  return rtf.format(Math.round(s / 86400), 'day')
}

/** Jour local (AAAA-MM-JJ) d'une date, pour regrouper le journal par jour. */
export function jourLocal(iso: string | number | Date): string {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** « Aujourd'hui », « Hier », sinon « lundi 14 décembre » (selon la langue). */
export function libelleJour(iso: string, langue: string, maintenant = Date.now()): string {
  const jour = jourLocal(iso)
  const rtf = new Intl.RelativeTimeFormat(locale(langue), { numeric: 'auto' })
  if (jour === jourLocal(maintenant)) return majuscule(rtf.format(0, 'day'))
  if (jour === jourLocal(maintenant - 86_400_000)) return majuscule(rtf.format(-1, 'day'))
  return majuscule(
    new Intl.DateTimeFormat(locale(langue), { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso)),
  )
}

function majuscule(s: string): string {
  return s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s
}

/**
 * Actions que la console écrit elle-même et sait dire en clair. La base les
 * réserve (action_journal_reservee) : aucune autre brique ne les écrit.
 */
export const ACTIONS_CONSOLE = [
  'vendeur.verifie',
  'vendeur.suspendu',
  'vendeur.en_attente',
  'categorie.creee',
  'categorie.modifiee',
  'signalement.retenu',
  'signalement.rejete',
  'interrupteur.allume',
  'interrupteur.eteint',
  'interrupteur.cree',
  'interrupteur.commentaire_modifie',
  'interrupteur.profil_ajoute',
  'interrupteur.profil_retire',
  'reglage.modifie',
] as const

export type ActionConsole = (typeof ACTIONS_CONSOLE)[number]

export function estActionConsole(action: string): action is ActionConsole {
  return (ACTIONS_CONSOLE as readonly string[]).includes(action)
}

/**
 * Clé de traduction d'une action du journal : « vendeur.verifie » →
 * « vendeur_verifie ». Seulement pour les actions de la console, à
 * l'identique : « vendeur.en.attente », écrite par une autre brique, ne se lit
 * pas « a remis en attente l'atelier » ; elle s'affiche telle quelle (« inconnue »).
 */
export function cleAction(action: string): string {
  return estActionConsole(action) ? action.replace('.', '_') : 'inconnue'
}

/** Nom d'une catégorie dans la langue de l'écran, sinon en français. */
export function nomCategorie(c: { noms: Partial<Record<string, string>> }, langue: string): string {
  return c.noms[langue] || c.noms.fr || ''
}

/** Première lettre d'un nom (vignettes), lettres composées comprises. */
export function initiale(nom: string): string {
  const n = nom.trim()
  return n ? Array.from(n)[0].toLocaleUpperCase() : '·'
}
