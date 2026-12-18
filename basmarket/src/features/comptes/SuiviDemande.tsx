import { useTranslation } from 'react-i18next'
import { BadgeStatut } from './BadgeStatut'
import { Recapitulatif } from './FormulaireVendeur'
import { ICONES_TYPE } from './reperes'
import type { Vendeur } from './useCompte'

/** Où en est l'atelier : en attente, vérifié ou suspendu. */
export function SuiviDemande({ vendeur, onModifier }: { vendeur: Vendeur; onModifier: () => void }) {
  const { t } = useTranslation()
  const etapes = [
    { cle: 'envoyee', fait: true },
    // Un atelier suspendu après vérification a bien passé la vérification.
    { cle: 'verification', fait: vendeur.statut === 'verifie' || (vendeur.statut === 'suspendu' && vendeur.verifie_le !== null) },
    { cle: 'publier', fait: vendeur.statut === 'verifie' },
  ]
  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-4">
        <div aria-hidden="true" className="arche flex h-24 w-[4.5rem] shrink-0 items-center justify-center bg-chaux-fonce text-4xl">
          {ICONES_TYPE[vendeur.type]}
        </div>
        <div className="min-w-0">
          <p className="text-sm text-bois/75">{t(`comptes.types.${vendeur.type}.titre`)}</p>
          <h1 className="truncate text-3xl">{vendeur.nom_atelier}</h1>
          <BadgeStatut statut={vendeur.statut} />
        </div>
      </div>

      {vendeur.statut === 'en_attente' ? (
        <div className="carte border-s-4 border-safran">
          <h2 className="text-2xl">{t('comptes.suivi.attente_titre')}</h2>
          <p className="mt-1 text-bois/80">{t('comptes.suivi.attente_texte')}</p>
          <p className="mt-2 text-sm font-medium text-brique">{t('comptes.suivi.rien_publier')}</p>
        </div>
      ) : null}
      {vendeur.statut === 'verifie' ? (
        <div className="carte border-s-4 border-zellige">
          <h2 className="text-2xl">{t('comptes.suivi.verifie_titre')}</h2>
          <p className="mt-1 text-bois/80">{t('comptes.suivi.verifie_texte')}</p>
        </div>
      ) : null}
      {vendeur.statut === 'suspendu' ? (
        <div className="carte border-s-4 border-brique">
          <h2 className="text-2xl">{t('comptes.suivi.suspendu_titre')}</h2>
          {vendeur.motif_statut ? (
            <p className="mt-1">
              <span className="text-bois/75">{t('comptes.suivi.motif')} </span>
              {vendeur.motif_statut}
            </p>
          ) : null}
          <p className="mt-2 text-sm font-medium text-brique">{t('comptes.suivi.suspendu_texte')}</p>
        </div>
      ) : null}

      <ol className="grid gap-3" aria-label={t('comptes.suivi.etapes')}>
        {etapes.map((e, i) => (
          <li key={e.cle} className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                e.fait ? 'bg-zellige text-chaux' : 'bg-bois/10 text-bois/75'
              }`}
            >
              {e.fait ? '✓' : i + 1}
            </span>
            <span className={e.fait ? '' : 'text-bois/75'}>
              {t(`comptes.suivi.etape_${e.cle}`)}
              {e.fait ? <span className="sr-only"> · {t('comptes.suivi.etape_faite')}</span> : null}
            </span>
          </li>
        ))}
      </ol>

      <Recapitulatif d={vendeur} />

      {vendeur.statut === 'en_attente' ? (
        <button type="button" className="btn-secondaire" onClick={onModifier}>
          {t('comptes.suivi.modifier')}
        </button>
      ) : (
        <p className="text-sm text-bois/75">{t('comptes.suivi.changement_equipe')}</p>
      )}
    </div>
  )
}
