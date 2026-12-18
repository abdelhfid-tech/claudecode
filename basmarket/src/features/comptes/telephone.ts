/** Numéros de téléphone : saisie locale → format international E.164 (« +212612345678 »). */
import { chiffresLatins } from '../../lib/chiffres'

export const PREFIXE_DEFAUT = '+212'

/** Indicatifs proposés. Le Maroc d'abord (brief : préfixe +212 par défaut). */
export const PREFIXES = [
  { indicatif: '+212', pays: 'MA', drapeau: '🇲🇦' },
  { indicatif: '+33', pays: 'FR', drapeau: '🇫🇷' },
  { indicatif: '+34', pays: 'ES', drapeau: '🇪🇸' },
  { indicatif: '+32', pays: 'BE', drapeau: '🇧🇪' },
  { indicatif: '+39', pays: 'IT', drapeau: '🇮🇹' },
  { indicatif: '+49', pays: 'DE', drapeau: '🇩🇪' },
  { indicatif: '+44', pays: 'GB', drapeau: '🇬🇧' },
  { indicatif: '+1', pays: 'US', drapeau: '🇺🇸' },
] as const

/** Indicatifs où un 0 « de ligne » précède le numéro national (06…, 01…) : on le retire après l'indicatif. */
const AVEC_ZERO_NATIONAL = ['212', '33', '32', '49', '44']

export type AnalyseTelephone = { numero: string } | { erreur: 'telephone_invalide' | 'telephone_fixe' }

/**
 * Analyse la saisie : numéro international (E.164) ou code d'erreur.
 * Accepte « 06 12 34 56 78 », « 612345678 », « +212 6… », « +212 06… »,
 * « +212 (0)6… », « 00212 6… », « 00212 06… », en chiffres latins ou arabes.
 * Pour le Maroc, seuls les mobiles (6 et 7) reçoivent un SMS : un fixe (5)
 * reçoit un message dédié.
 */
export function analyserTelephone(prefixe: string, saisie: string): AnalyseTelephone {
  const brut = chiffresLatins(saisie).trim().replace(/\(\s*0\s*\)/g, '')
  const chiffres = brut.replace(/\D/g, '')
  if (!chiffres) return { erreur: 'telephone_invalide' }
  let international: string
  if (brut.startsWith('+')) international = chiffres
  else if (chiffres.startsWith('00')) international = chiffres.slice(2)
  else {
    const indicatif = prefixe.replace(/\D/g, '')
    let local = chiffres
    if (local.startsWith(indicatif) && local.length >= indicatif.length + 8) local = local.slice(indicatif.length)
    international = `${indicatif}${local.replace(/^0+/, '')}`
  }
  const avecZero = AVEC_ZERO_NATIONAL.find((i) => international.startsWith(`${i}0`))
  if (avecZero) international = avecZero + international.slice(avecZero.length).replace(/^0+/, '')
  const complet = `+${international}`
  if (complet.startsWith('+212')) {
    if (/^\+212[67]\d{8}$/.test(complet)) return { numero: complet }
    if (/^\+2125\d{8}$/.test(complet)) return { erreur: 'telephone_fixe' }
    return { erreur: 'telephone_invalide' }
  }
  return /^\+[1-9]\d{7,14}$/.test(complet) ? { numero: complet } : { erreur: 'telephone_invalide' }
}

/** Le numéro international, ou null s'il n'est pas plausible (voir analyserTelephone). */
export function composerTelephone(prefixe: string, saisie: string): string | null {
  const r = analyserTelephone(prefixe, saisie)
  return 'numero' in r ? r.numero : null
}

/** Affichage lisible : « +212 6 00 00 00 11 ». */
export function formaterTelephone(tel: string | null | undefined): string {
  if (!tel) return ''
  const m = tel.match(/^\+212(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/)
  if (m) return `+212 ${m.slice(1).join(' ')}`
  return tel
}

export function courrielValide(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())
}

/**
 * Une adresse de retour interne à l'application, jamais un autre site.
 * Refuse aussi tout caractère de contrôle : le navigateur ignore
 * tabulations et retours à la ligne dans une adresse, si bien que
 * « /\t/pirate.example » se lirait « //pirate.example ».
 */
export function retourSur(valeur: string | null, defaut = '/compte'): string {
  if (!valeur) return defaut
  let decode: string
  try {
    decode = decodeURIComponent(valeur)
  } catch {
    return defaut
  }
  for (const v of [valeur, decode]) {
    // oxlint-disable-next-line no-control-regex -- voulu : refuser les caractères de contrôle
    if (!v.startsWith('/') || v.startsWith('//') || v.includes('\\') || /[\u0000-\u001f\u007f-\u009f]/.test(v)) return defaut
  }
  try {
    const origine = typeof location !== 'undefined' && location.origin !== 'null' ? location.origin : 'https://basmarket.invalid'
    const url = new URL(valeur, origine)
    if (url.origin !== origine) return defaut
    return url.pathname + url.search + url.hash
  } catch {
    return defaut
  }
}
