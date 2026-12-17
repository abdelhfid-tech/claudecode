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
  return langue === 'ar' ? `${nombre} د.م.` : `${nombre} DH`
}

/** Convertit une saisie « 120,50 » ou « 120.5 » en centimes. */
export function dhEnCentimes(saisie: string): number | null {
  const propre = saisie.replace(/\s/g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(propre)) return null
  const [e, d = ''] = propre.split('.')
  return Number(e) * 100 + Number(d.padEnd(2, '0'))
}
