import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useInterrupteur } from '../interrupteurs/Interrupteurs'
import { initiale, useCompte } from './useCompte'

/** En-tête de compte dans la coquille : « Connexion » ou la pastille du compte. */
export function EnteteCompte() {
  const { t } = useTranslation()
  const allume = useInterrupteur('connexion')
  const { session, compte } = useCompte()
  const { pathname } = useLocation()
  if (!allume) return null
  if (!session) {
    const retour = pathname.startsWith('/connexion') ? '' : `?retour=${encodeURIComponent(pathname)}`
    return (
      <Link
        to={`/connexion${retour}`}
        className="inline-flex min-h-[44px] max-w-[6.5rem] items-center rounded-lg px-1.5 text-center text-sm leading-tight font-medium text-safran underline-offset-4 hover:underline sm:max-w-none"
      >
        {t('comptes.entete.connexion')}
      </Link>
    )
  }
  return (
    <Link
      to="/compte"
      aria-label={t('comptes.entete.mon_compte')}
      title={t('comptes.entete.mon_compte')}
      className="flex h-11 w-11 items-center justify-center rounded-full bg-safran font-titre text-xl font-semibold text-bois ring-2 ring-chaux/40"
    >
      {initiale(compte?.profil.nom_affiche)}
    </Link>
  )
}
