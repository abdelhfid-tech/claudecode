import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chargement } from '../../../components/Chargement'
import { EtatVide } from '../../../components/EtatVide'
import { Erreur } from '../../../components/Erreur'
import { useRpc } from '../../../lib/useRpc'
import { BadgeStatut } from '../../comptes/BadgeStatut'
import { EnTetePage, Vignette } from '../../console/commun'
import { initiale } from '../../console/format'
import { nomPersonne } from '../libelles'
import type { AtelierConsole, StatutPiece } from '../types'

const STATUTS: StatutPiece[] = ['a_relire', 'publiee', 'brouillon', 'retiree']

/** /console/pieces/ateliers : comment chaque atelier se présente dans la vitrine, et ses pièces. */
export default function AteliersPieces() {
  const { t } = useTranslation()
  const { donnees, erreur, chargement, recharger } = useRpc<AtelierConsole[]>('console_ateliers_pieces', {}, { cache: false })

  return (
    <section>
      <EnTetePage
        retour={{ vers: '/console/pieces', texte: t('pieces.console.titre') }}
        titre={t('pieces.console.ateliers.titre')}
        sousTitre={t('pieces.console.ateliers.sous_titre')}
      />
      {erreur ? <Erreur erreur={erreur} onReessayer={() => void recharger()} /> : null}
      {!donnees && chargement ? <Chargement /> : null}
      {donnees && donnees.length === 0 ? <EtatVide icone="🧑‍🎨" titre={t('pieces.console.ateliers.vide')} /> : null}
      <ul className="grid gap-3 md:grid-cols-2" data-testid="ateliers-pieces">
        {donnees?.map((a) => {
          const nom = a.presentation ? nomPersonne({ nom_maalem: a.presentation.nom_maalem, appellation: a.presentation.appellation }, t) : null
          const comptes = STATUTS.filter((s) => a.pieces[s] > 0)
          return (
            <li key={a.id}>
              <Link
                to={`/console/pieces/ateliers/${a.id}`}
                data-testid="atelier-pieces"
                className="carte flex h-full items-start gap-3 transition hover:shadow-md"
              >
                <Vignette texte={initiale(a.nom_atelier)} />
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-semibold break-words">
                    <bdi>{a.nom_atelier}</bdi>
                  </span>
                  <span className="block text-sm text-bois/75">
                    {[t(`comptes.types.${a.type}.titre`), a.metier, a.souk].filter(Boolean).join(' · ')}
                  </span>
                  <span className="mt-2 flex flex-wrap items-center gap-2">
                    <BadgeStatut statut={a.statut} />
                  </span>
                  <span className="mt-1 block text-sm">
                    {nom ? (
                      <>
                        <span aria-hidden="true">👤 </span>
                        <bdi>{nom}</bdi>
                      </>
                    ) : (
                      <span className="text-bois/75">{t('pieces.console.ateliers.nom_non_montre')}</span>
                    )}
                  </span>
                  <span className="mt-1 block text-sm text-bois/75">
                    {comptes.length > 0
                      ? comptes.map((s) => t(`pieces.console.ateliers.compte.${s}`, { n: a.pieces[s] })).join(' · ')
                      : t('pieces.console.ateliers.aucune_piece')}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
