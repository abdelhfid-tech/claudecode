import { useTranslation } from 'react-i18next'
import { formaterDh } from '../../lib/argent'
import { formaterJours, formaterNombre, formaterTaux } from './format'

/** Valeur d'un réglage lisible selon son unité (journal et écran des réglages). */
export function useValeurLisible() {
  const { t, i18n } = useTranslation()
  return (valeur: unknown, unite: string, type: string): string => {
    if (type === 'booleen' || typeof valeur === 'boolean') return valeur ? t('console.reglages.oui') : t('console.reglages.non')
    const n = Number(valeur)
    if (valeur === null || valeur === '' || !Number.isFinite(n)) return String(valeur)
    if (unite === 'points_base') return formaterTaux(n, i18n.language)
    if (unite === 'centimes') return formaterDh(n, i18n.language)
    if (unite === 'jours') return formaterJours(n, i18n.language)
    if (unite === 'par_jour') return t('console.reglages.par_jour', { n: formaterNombre(n, i18n.language) })
    // Une autre unité traduite (« px » pour la photo principale, BM-04) suit le nombre.
    const u = unite ? t(`console.reglages.unites.${unite}`, { defaultValue: '' }) : ''
    return u ? `${formaterNombre(n, i18n.language)}\u00a0${u}` : formaterNombre(n, i18n.language)
  }
}
