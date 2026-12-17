import { useTranslation } from 'react-i18next'
import { EtatVide } from '../components/EtatVide'

export default function Commandes() {
  const { t } = useTranslation()
  return (
    <section className="px-4 pt-6">
      <h1 className="text-3xl">{t('pages.commandes.titre')}</h1>
      <EtatVide icone="📦" titre={t('pages.commandes.vide')} />
    </section>
  )
}
