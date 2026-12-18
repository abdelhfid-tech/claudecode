import { useTranslation } from 'react-i18next'
import { LANGUES, aRelire, ressources } from '../i18n'

export function SelecteurLangue() {
  const { t, i18n } = useTranslation()
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only">{t('langue.choisir')}</span>
      <span aria-hidden="true" className="hidden min-[400px]:inline">
        🌐
      </span>
      <select
        value={i18n.language}
        onChange={(e) => void i18n.changeLanguage(e.target.value)}
        className="min-h-[44px] max-w-[5.75rem] min-[400px]:max-w-[7.25rem] sm:max-w-[9.5rem] rounded-lg border border-chaux/30 bg-bois-clair px-1.5 py-1 text-sm text-chaux"
        aria-label={t('langue.choisir')}
      >
        {LANGUES.map((l) => (
          <option key={l} value={l}>
            {ressources[l]._meta.nom}
            {aRelire(l) ? ` · ${t('langue.a_relire')}` : ''}
          </option>
        ))}
      </select>
    </label>
  )
}
