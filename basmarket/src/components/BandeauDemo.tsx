import { useTranslation } from 'react-i18next'
import { useBackend } from '../data/backend'

/** Rappelle en permanence qu'on est sur des données fictives (doublure). */
export function BandeauDemo() {
  const { t } = useTranslation()
  const backend = useBackend()
  // __MODE_DEMO__ (constante de build) : en build Supabase, ce composant et
  // l'import de la doublure disparaissent du code livré.
  if (!__MODE_DEMO__ || backend.mode !== 'demo') return null
  return (
    <aside aria-label={t('app.mode_demo')} className="flex items-center justify-between gap-2 bg-safran/90 ps-4 pe-2 text-xs text-bois">
      <span>{t('app.mode_demo')}</span>
      <button
        type="button"
        className="min-h-[44px] px-2 underline underline-offset-2"
        onClick={() => void import('../data/demo/creer-demo').then((m) => m.reinitialiserDemo())}
      >
        {t('app.reinitialiser_demo')}
      </button>
    </aside>
  )
}
