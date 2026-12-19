import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chargement } from '../../../components/Chargement'
import { EtatVide } from '../../../components/EtatVide'
import { Erreur } from '../../../components/Erreur'
import { direction } from '../../../i18n'
import { formaterDh } from '../../../lib/argent'
import { useRpc } from '../../../lib/useRpc'
import { EnTetePage, Puces } from '../../console/commun'
import { depuis, nomCategorie } from '../../console/format'
import { useValeurDifferee } from '../../console/useValeurDifferee'
import { useAdressesPhotos } from '../usePhotos'
import type { AtelierConsole, ListePiecesConsole, StatutPiece } from '../types'
import { BadgeStatutPiece } from './commun'

const FILTRES = ['toutes', 'a_relire', 'brouillon', 'publiee', 'retiree'] as const
type Filtre = (typeof FILTRES)[number]
/** Le serveur rend 300 pièces au plus par liste (console_lister_pieces). */
export const PIECES_MAX = 300

/** Pièces de tous les ateliers : la file « à relire » d'abord (la plus ancienne en tête), filtres, recherche. */
export default function PiecesConsole() {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const [params, setParams] = useSearchParams()
  const brut = params.get('statut') ?? ''
  const filtre: Filtre = (FILTRES as readonly string[]).includes(brut) ? (brut as Filtre) : 'toutes'
  const atelier = params.get('atelier') ?? ''
  const [recherche, setRecherche] = useState(() => params.get('q') ?? '')
  const q = useValeurDifferee(recherche.trim(), 250)
  const { donnees, erreur, chargement, recharger } = useRpc<ListePiecesConsole>(
    'console_lister_pieces',
    { p_filtre: { statut: filtre === 'toutes' ? null : filtre, vendeur_id: atelier || null, recherche: q || null } },
    { cache: false },
  )
  const ateliers = useRpc<AtelierConsole[]>(atelier ? 'console_ateliers_pieces' : null, {}, { cache: false })
  const nomAtelier = ateliers.donnees?.find((a) => a.id === atelier)?.nom_atelier
  const adresses = useAdressesPhotos(donnees?.pieces.map((p) => p.photo?.vignette) ?? [])

  function changer(statut: Filtre, texte: string, idAtelier = atelier) {
    const p: Record<string, string> = {}
    if (statut !== 'toutes') p.statut = statut
    if (texte.trim()) p.q = texte.trim()
    if (idAtelier) p.atelier = idAtelier
    setParams(p, { replace: true })
  }

  const compte = (f: Filtre): number | undefined => {
    if (!donnees) return undefined
    const c = donnees.compteurs
    return f === 'toutes' ? c.brouillon + c.a_relire + c.publiee + c.retiree : c[f as StatutPiece]
  }

  return (
    <section>
      <EnTetePage
        titre={t('pieces.console.titre')}
        sousTitre={t('pieces.console.sous_titre')}
        action={
          <div className="flex flex-wrap gap-2">
            <Link to="/console/pieces/ateliers" className="btn-secondaire">
              {t('pieces.console.ateliers.lien')}
            </Link>
            <Link to={atelier ? `/console/pieces/nouvelle?atelier=${atelier}` : '/console/pieces/nouvelle'} className="btn-principal">
              <span aria-hidden="true">＋</span>
              {t('pieces.console.nouvelle.titre')}
            </Link>
          </div>
        }
      />
      {atelier ? (
        <p className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <span>
            {t('pieces.console.liste.atelier_filtre')} <bdi className="font-semibold">{nomAtelier ?? '…'}</bdi>
          </span>
          <button
            type="button"
            className="min-h-11 rounded-lg px-2 font-medium text-zellige-fonce underline underline-offset-4"
            onClick={() => changer(filtre, recherche, '')}
          >
            {t('pieces.console.liste.tous_ateliers')}
          </button>
        </p>
      ) : null}
      <Puces
        options={FILTRES}
        valeur={filtre}
        etiquette={t('pieces.console.liste.filtrer')}
        onChange={(f) => changer(f, recherche)}
        libelle={(f) => t(`pieces.console.liste.filtres.${f}`)}
        compte={compte}
      />
      <div className="mb-4">
        <label htmlFor="recherche-pieces" className="mb-1 block text-sm font-medium">
          {t('pieces.console.liste.rechercher')}
        </label>
        <input
          id="recherche-pieces"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={60}
          className="champ"
          placeholder={t('pieces.console.liste.rechercher_exemple')}
          value={recherche}
          onChange={(e) => {
            setRecherche(e.target.value)
            changer(filtre, e.target.value)
          }}
        />
      </div>
      {erreur ? <Erreur erreur={erreur} onReessayer={() => void recharger()} /> : null}
      {!donnees && chargement ? <Chargement /> : null}
      {donnees ? (
        <p className="mb-2 text-sm text-bois/75" aria-live="polite">
          {t('pieces.console.liste.resultats', { n: donnees.pieces.length })}
          {donnees.pieces.length >= PIECES_MAX ? (
            <span className="block font-medium text-brique">{t('console.liste_tronquee', { n: PIECES_MAX })}</span>
          ) : null}
        </p>
      ) : null}
      {donnees && donnees.pieces.length === 0 ? (
        <EtatVide icone="🏺" titre={q ? t('pieces.console.liste.aucun_resultat', { q }) : t('pieces.console.liste.vide')} />
      ) : null}
      <ul className={`grid gap-3 md:grid-cols-2 ${chargement && donnees ? 'opacity-60' : ''}`} data-testid="liste-pieces-console">
        {donnees?.pieces.map((p) => {
          const adresse = p.photo ? adresses[p.photo.vignette] : ''
          return (
            <li key={p.id}>
              <Link
                to={`/console/pieces/${p.id}`}
                data-testid="piece-console"
                data-statut={p.statut}
                className="carte flex h-full items-start gap-3 transition hover:shadow-md"
              >
                <span aria-hidden="true" className="arche block h-20 w-16 shrink-0 overflow-hidden bg-chaux-fonce">
                  {adresse ? <img src={adresse} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" /> : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className="block text-lg font-semibold break-words"
                    lang={p.langue_origine}
                    dir={direction(p.langue_origine)}
                  >
                    {p.titre}
                  </span>
                  <span className="block text-sm text-bois/75">
                    <bdi>{p.vendeur.nom_atelier}</bdi>
                    {' · '}
                    {nomCategorie(p.categorie, L)}
                    {' · '}
                    <span className="whitespace-nowrap">{formaterDh(p.prix_centimes, L)}</span>
                  </span>
                  <span className="mt-2 flex flex-wrap items-center gap-2">
                    <BadgeStatutPiece statut={p.statut} />
                    {p.photos === 0 ? (
                      <span className="etiquette bg-brique/10 text-brique">{t('pieces.console.liste.sans_photo')}</span>
                    ) : null}
                    {p.statut === 'publiee' && p.epuisee ? (
                      <span className="etiquette bg-bois/10 text-bois" data-testid="liste-epuisee">
                        {t('pieces.console.liste.epuisee')}
                      </span>
                    ) : null}
                    {p.signalements_ouverts > 0 ? (
                      <span className="etiquette bg-brique/10 text-brique">
                        <span aria-hidden="true">🚩</span>
                        {t('pieces.console.liste.signalements', { n: p.signalements_ouverts })}
                      </span>
                    ) : null}
                    {p.statut === 'a_relire' && !p.peut_relire ? (
                      <span className="etiquette bg-fes/10 text-fes">{t('pieces.console.liste.pas_vous')}</span>
                    ) : null}
                  </span>
                  <span className="mt-1 block text-sm text-bois/75">
                    {p.statut === 'a_relire' && p.soumise_le
                      ? t('pieces.console.liste.envoyee', { quand: depuis(p.soumise_le, L) })
                      : t('pieces.console.liste.modifiee', { quand: depuis(p.modifie_le, L) })}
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
