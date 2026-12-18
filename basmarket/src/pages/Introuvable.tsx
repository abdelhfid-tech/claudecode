import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EtatVide } from '../components/EtatVide'

export default function Introuvable() {
  const { t } = useTranslation()
  return (
    <EtatVide icone="🚪" titre={t('pages.introuvable.titre')} titrePage>
      <Link to="/" className="btn-principal">
        {t('pages.introuvable.retour')}
      </Link>
    </EtatVide>
  )
}
