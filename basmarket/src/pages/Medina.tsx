import { useTranslation } from 'react-i18next'
import { EtatVide } from '../components/EtatVide'
import { Interrupteur } from '../features/interrupteurs/Interrupteurs'
import { Vitrine } from '../features/pieces/Vitrine'
import { useTitreOnglet } from '../features/pieces/useTitreOnglet'

/**
 * Onglet Médina (BM-04) : la vitrine des pièces publiées par les ateliers vérifiés.
 * Interrupteur « vitrine » éteint : la page reste une invitation, sans pièce.
 */
export default function Medina() {
  const { t } = useTranslation()
  useTitreOnglet(`${t('app.nom')} · ${t('app.slogan')}`, true)
  return (
    <section className="px-4 pt-5">
      <h1 className="text-3xl">{t('pages.medina.titre')}</h1>
      <p className="mt-1 mb-4 text-bois/80">{t('pieces.vitrine.accroche')}</p>
      <Interrupteur nom="vitrine" sinon={<EtatVide icone="🕌" titre={t('pages.medina.vide')} />}>
        <Vitrine />
      </Interrupteur>
    </section>
  )
}
