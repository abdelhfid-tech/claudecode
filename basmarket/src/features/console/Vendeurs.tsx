import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chargement } from '../../components/Chargement'
import { Erreur } from '../../components/Erreur'
import { EtatVide } from '../../components/EtatVide'
import { useRpc } from '../../lib/useRpc'
import { BadgeStatut } from '../comptes/BadgeStatut'
import { EnTetePage, Puces, Vignette } from './commun'
import { useConsole } from './contexte'
import { LIGNES_MAX, depuis, initiale } from './format'
import type { VendeurConsole } from './types'
import { useValeurDifferee } from './useValeurDifferee'

const FILTRES = ['tous', 'en_attente', 'verifie', 'suspendu'] as const
type Filtre = (typeof FILTRES)[number]

/** Liste des vendeurs : demandes en attente d'abord (la plus ancienne en tête), filtre par statut, recherche. */
export default function Vendeurs() {
  const { t, i18n } = useTranslation()
  const { tableau } = useConsole()
  const [params, setParams] = useSearchParams()
  const brut = params.get('statut') ?? ''
  const filtre: Filtre = (FILTRES as readonly string[]).includes(brut) ? (brut as Filtre) : 'tous'
  const [recherche, setRecherche] = useState(() => params.get('q') ?? '')
  const q = useValeurDifferee(recherche.trim(), 250)
  const { donnees, erreur, chargement, recharger } = useRpc<VendeurConsole[]>(
    'console_lister_vendeurs',
    { p_statut: filtre === 'tous' ? null : filtre, p_recherche: q || null },
    { cache: false },
  )

  function changer(statut: Filtre, texte: string) {
    const p: Record<string, string> = {}
    if (statut !== 'tous') p.statut = statut
    if (texte.trim()) p.q = texte.trim()
    setParams(p, { replace: true })
  }

  const compte = (f: Filtre): number | undefined => {
    if (!tableau) return undefined
    const v = tableau.vendeurs
    return f === 'tous' ? v.en_attente + v.verifie + v.suspendu : v[f]
  }

  return (
    <section>
      <EnTetePage titre={t('console.vendeurs.titre')} sousTitre={t('console.vendeurs.sous_titre')} />
      <Puces
        options={FILTRES}
        valeur={filtre}
        etiquette={t('console.vendeurs.filtrer')}
        onChange={(f) => changer(f, recherche)}
        libelle={(f) => t(`console.vendeurs.filtres.${f}`)}
        compte={compte}
      />
      <div className="mb-4">
        <label htmlFor="recherche-vendeurs" className="mb-1 block text-sm font-medium">
          {t('console.vendeurs.rechercher')}
        </label>
        <input
          id="recherche-vendeurs"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={60}
          className="champ"
          placeholder={t('console.vendeurs.rechercher_exemple')}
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
          {t('console.vendeurs.resultats', { n: donnees.length })}
          {donnees.length >= LIGNES_MAX ? (
            <span data-testid="liste-tronquee" className="block font-medium text-brique">
              {t('console.liste_tronquee', { n: LIGNES_MAX })}
            </span>
          ) : null}
        </p>
      ) : null}
      {donnees && donnees.length === 0 ? (
        <EtatVide icone="🧑‍🎨" titre={q ? t('console.vendeurs.aucun_resultat', { q }) : t('console.vendeurs.vide')} />
      ) : null}
      <ul className={`grid gap-3 md:grid-cols-2 ${chargement && donnees ? 'opacity-60' : ''}`}>
        {donnees?.map((v) => (
          <li key={v.id}>
            <Link
              to={`/console/vendeurs/${v.id}`}
              data-testid="vendeur-console"
              className="carte flex h-full items-start gap-3 transition hover:shadow-md"
            >
              <Vignette texte={initiale(v.nom_atelier)} ton={v.statut === 'en_attente' ? 'bg-safran/30' : 'bg-chaux-fonce'} />
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold break-words">{v.nom_atelier}</span>
                <span className="block text-sm text-bois/75">
                  {[t(`comptes.types.${v.type}.titre`), v.metier, v.souk].filter(Boolean).join(' · ')}
                </span>
                <span className="mt-2 flex flex-wrap items-center gap-2">
                  <BadgeStatut statut={v.statut} />
                  {v.signalements_ouverts > 0 ? (
                    <span className="etiquette bg-brique/10 text-brique">
                      <span aria-hidden="true">🚩</span>
                      {t('console.vendeurs.signalements_ouverts', { n: v.signalements_ouverts })}
                    </span>
                  ) : null}
                </span>
                <span className="mt-1 block text-sm text-bois/75">
                  {v.nom_affiche || t('console.sans_nom')}
                  {' · '}
                  {v.statut === 'en_attente'
                    ? t('console.vendeurs.demande', { quand: depuis(v.cree_le, i18n.language) })
                    : t('console.vendeurs.statut_depuis', { quand: depuis(v.statut_modifie_le, i18n.language) })}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
