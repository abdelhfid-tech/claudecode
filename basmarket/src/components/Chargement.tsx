import { useTranslation } from 'react-i18next'

export function Chargement() {
  const { t } = useTranslation()
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-12 text-bois/70">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-zellige border-t-transparent" />
      {t('app.chargement')}
    </div>
  )
}
