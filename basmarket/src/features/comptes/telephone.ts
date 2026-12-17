/** Numéros de téléphone : saisie locale → format international E.164 (« +212612345678 »). */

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

/**
 * Compose le numéro international à partir de l'indicatif et de la saisie.
 * Accepte « 06 12 34 56 78 », « 612345678 », « +212 6… », « 00212 6… ».
 * Renvoie null si le numéro n'est pas plausible.
 */
export function composerTelephone(prefixe: string, saisie: string): string | null {
  const brut = saisie.trim()
  const chiffres = brut.replace(/\D/g, '')
  if (!chiffres) return null
  let complet: string
  if (brut.startsWith('+')) complet = `+${chiffres}`
  else if (chiffres.startsWith('00')) complet = `+${chiffres.slice(2)}`
  else {
    const indicatif = prefixe.replace(/\D/g, '')
    let local = chiffres
    if (local.startsWith(indicatif) && local.length >= indicatif.length + 8) local = local.slice(indicatif.length)
    complet = `+${indicatif}${local.replace(/^0+/, '')}`
  }
  if (complet.startsWith('+212')) return /^\+212[5-7]\d{8}$/.test(complet) ? complet : null
  return /^\+[1-9]\d{7,14}$/.test(complet) ? complet : null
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

/** Une adresse de retour interne à l'application, jamais un autre site. */
export function retourSur(valeur: string | null, defaut = '/compte'): string {
  if (!valeur || !valeur.startsWith('/') || valeur.startsWith('//') || valeur.includes('\\')) return defaut
  return valeur
}
