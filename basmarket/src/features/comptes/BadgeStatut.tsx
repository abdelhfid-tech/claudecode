import { useTranslation } from 'react-i18next'
import type { StatutVendeur } from './useCompte'

const COULEURS: Record<StatutVendeur, string> = {
  en_attente: 'bg-safran/25 text-bois',
  verifie: 'bg-zellige text-chaux',
  suspendu: 'bg-brique text-chaux',
}
const ICONES: Record<StatutVendeur, string> = { en_attente: '⏳', verifie: '✓', suspendu: '⛔' }

export function BadgeStatut({ statut }: { statut: StatutVendeur }) {
  const { t } = useTranslation()
  return (
    <span data-testid="statut-vendeur" data-statut={statut} className={`etiquette ${COULEURS[statut]}`}>
      <span aria-hidden="true">{ICONES[statut]}</span>
      {t(`comptes.statuts.${statut}`)}
    </span>
  )
}
