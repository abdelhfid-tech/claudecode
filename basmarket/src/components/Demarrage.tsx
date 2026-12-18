import { useTranslation } from 'react-i18next'
import { Zellige } from './Zellige'

export interface Progression {
  /** Octets reçus et attendus (0 si inconnu) pour la base de démonstration. */
  recu: number
  total: number
}

/**
 * Écran de démarrage, dans la langue choisie, affiché dès que le JavaScript
 * est chargé et avant la base : en démonstration, la base (environ 16 Mo à
 * la première visite) se télécharge avec une progression visible.
 */
export function Demarrage({ progression }: { progression?: Progression }) {
  const { t } = useTranslation()
  const pourcent = progression && progression.total > 0 ? Math.min(100, Math.floor((progression.recu / progression.total) * 100)) : null
  return (
    <main aria-busy="true" className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-chaux px-6 text-center text-bois">
      <Zellige motif="sceau" tourne className="h-24 w-24" />
      <h1 className="text-4xl">{t('app.nom')}</h1>
      <div className="grid justify-items-center gap-3">
        {/* Seul ce message est annoncé : le pourcentage passe par la barre de progression. */}
        <p role="status">{progression ? t('demarrage.base_demo') : t('app.chargement')}</p>
        {progression ? (
          <>
            <progress
              className="h-2 w-56 appearance-none overflow-hidden rounded-full bg-bois/15 [&::-moz-progress-bar]:bg-zellige [&::-webkit-progress-bar]:bg-bois/15 [&::-webkit-progress-value]:bg-zellige"
              max={100}
              value={pourcent ?? undefined}
              aria-label={t('demarrage.base_demo')}
            />
            <p aria-hidden="true" className="text-sm text-bois/75">
              {pourcent !== null ? t('demarrage.pourcent', { n: pourcent }) : t('demarrage.mo', { n: (progression.recu / 1e6).toFixed(1) })}
            </p>
            <p className="max-w-xs text-sm text-bois/75">{t('demarrage.premiere_fois')}</p>
          </>
        ) : null}
      </div>
    </main>
  )
}

/** Échec du démarrage (réseau coupé à la première visite, navigateur trop ancien) : message traduit et Réessayer. */
export function EchecDemarrage() {
  const { t } = useTranslation()
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-chaux px-6 text-center text-bois">
      <Zellige motif="sceau" className="h-20 w-20" />
      <h1 className="text-4xl">{t('app.nom')}</h1>
      <div role="alert" className="grid max-w-sm gap-4">
        <p>{t('demarrage.echec')}</p>
        <button type="button" className="btn-principal" onClick={() => location.reload()}>
          {t('actions.reessayer')}
        </button>
      </div>
    </main>
  )
}
