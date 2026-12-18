import { chiffresLatins } from './chiffres'

/**
 * Argent : toujours en centimes entiers (bigint SQL → number JS, sûr jusqu'à
 * 90 000 milliards de DH). Jamais de flottant pour un montant.
 */
export function formaterDh(centimes: number, langue = 'fr'): string {
  const locale = langue === 'ar' ? 'ar-MA' : langue === 'zgh' ? 'fr-MA' : `${langue}-MA`
  const dh = centimes / 100
  const entier = Number.isInteger(dh)
  const nombre = new Intl.NumberFormat(locale, {
    minimumFractionDigits: entier ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(dh)
  // Espace insécable : le montant et son unité ne se séparent jamais en fin de ligne.
  return langue === 'ar' ? `${nombre}\u00a0د.م.` : `${nombre}\u00a0DH`
}

/**
 * Convertit une saisie « 120,50 », « 120.5 » ou « ١٢٠٫٥ » (chiffres arabes
 * orientaux, virgule arabe) en centimes. Refuse (null) ce qui n'est pas un
 * montant, et tout montant au-delà de ce qu'un nombre JavaScript représente
 * exactement (Number.MAX_SAFE_INTEGER centimes) : jamais de montant arrondi
 * en silence.
 */
export function dhEnCentimes(saisie: string): number | null {
  const propre = chiffresLatins(saisie).replace(/\s/g, '').replace(/[,\u066B]/, '.')
  if (!/^\d+(\.\d{1,2})?$/.test(propre)) return null
  const [e, d = ''] = propre.split('.')
  const centimes = BigInt(e) * 100n + BigInt(d.padEnd(2, '0'))
  if (centimes > BigInt(Number.MAX_SAFE_INTEGER)) return null
  return Number(centimes)
}
