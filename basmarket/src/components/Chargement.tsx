import { useTranslation } from 'react-i18next'
import { Zellige } from './Zellige'

/** Attente : le sceau de zellige qui tourne doucement (immobile si l'on demande moins d'animation). */
export function Chargement() {
  const { t } = useTranslation()
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-12 text-bois/80">
      <Zellige motif="sceau" tourne className="h-8 w-8" />
      {t('app.chargement')}
    </div>
  )
}
