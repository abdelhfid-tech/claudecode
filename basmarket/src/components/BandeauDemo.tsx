import { useTranslation } from 'react-i18next'
import { useBackend } from '../data/backend'

/** Rappelle en permanence qu'on est sur des données fictives (doublure). */
export function BandeauDemo() {
  const { t } = useTranslation()
  const backend = useBackend()
  if (backend.mode !== 'demo') return null
  return (
    <div className="flex items-center justify-between gap-2 bg-safran/90 px-4 py-1 text-xs text-bois">
      <span>{t('app.mode_demo')}</span>
      <button
        type="button"
        className="min-h-0 underline"
        onClick={() => void import('../data/demo/creer-demo').then((m) => m.reinitialiserDemo())}
      >
        {t('app.reinitialiser_demo')}
      </button>
    </div>
  )
}
