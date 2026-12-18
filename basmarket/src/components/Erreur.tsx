import { useTranslation } from 'react-i18next'
import type { ErreurMetier } from '../data/types'

/** Affiche une erreur métier traduite (`erreurs.<code>`). */
export function Erreur({ erreur, onReessayer, id }: { erreur: ErreurMetier | null; onReessayer?: () => void; id?: string }) {
  const { t } = useTranslation()
  if (!erreur) return null
  return (
    <div id={id} role="alert" className="rounded-xl border-2 border-brique/30 bg-brique/10 px-4 py-3 text-brique">
      <p>{t(`erreurs.${erreur.code}`, { defaultValue: t('erreurs.erreur_inconnue') })}</p>
      {onReessayer ? (
        <button type="button" className="mt-2 underline" onClick={onReessayer}>
          {t('actions.reessayer')}
        </button>
      ) : null}
    </div>
  )
}
