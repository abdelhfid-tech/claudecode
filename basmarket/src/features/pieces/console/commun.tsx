import { useTranslation } from 'react-i18next'
import { Erreur } from '../../../components/Erreur'
import type { ErreurMetier } from '../../../data/types'
import type { StatutPiece } from '../types'

const COULEURS: Record<StatutPiece, string> = {
  brouillon: 'bg-chaux-fonce text-bois',
  a_relire: 'bg-safran/30 text-bois',
  publiee: 'bg-zellige text-chaux',
  retiree: 'bg-brique text-chaux',
}
const ICONES: Record<StatutPiece, string> = { brouillon: '✎', a_relire: '⏳', publiee: '✓', retiree: '⛔' }

/** Statut d'une pièce : une couleur, une icône et un mot. */
export function BadgeStatutPiece({ statut }: { statut: StatutPiece }) {
  const { t } = useTranslation()
  return (
    <span data-testid="statut-piece" data-statut={statut} className={`etiquette ${COULEURS[statut]}`}>
      <span aria-hidden="true">{ICONES[statut]}</span>
      {t(`pieces.console.statuts.${statut}`)}
    </span>
  )
}

/** Message d'erreur sous un champ (relié par aria-describedby). */
export function ErreurChamp({ id, code }: { id: string; code?: string }) {
  const { t } = useTranslation()
  if (!code) return null
  return (
    <p id={id} className="mt-1 text-sm font-medium text-brique">
      {t(`erreurs.${code}`, { defaultValue: t('erreurs.erreur_inconnue') })}
    </p>
  )
}

/**
 * Erreur d'une action sur une pièce. Si quelqu'un l'a modifiée entre-temps
 * (piece_modifiee), le bouton recharge la pièce au lieu de réessayer à l'aveugle.
 */
export function ErreurPiece({ erreur, onRecharger }: { erreur: ErreurMetier | null; onRecharger: () => void }) {
  const { t } = useTranslation()
  if (!erreur) return null
  if (erreur.code !== 'piece_modifiee' && erreur.code !== 'presentation_modifiee') return <Erreur erreur={erreur} />
  return (
    <div role="alert" className="rounded-xl border-2 border-brique/30 bg-brique/10 px-4 py-3 text-brique">
      <p>{t(`erreurs.${erreur.code}`)}</p>
      <button type="button" className="mt-2 min-h-11 font-medium underline underline-offset-4" onClick={onRecharger}>
        {t('pieces.console.recharger')}
      </button>
    </div>
  )
}
