import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chargement } from '../../components/Chargement'
import { Erreur } from '../../components/Erreur'
import { LANGUES } from '../../i18n'
import { useRpc } from '../../lib/useRpc'
import { EnTetePage, LectureSeule } from './commun'
import { useConsole } from './contexte'
import { formaterTaux, nomCategorie } from './format'
import type { Categorie } from './types'

/** Catégories : commission, ouverture aux particuliers, interdiction, noms dans les 5 langues. */
export default function Categories() {
  const { t, i18n } = useTranslation()
  const { administrateur } = useConsole()
  const { donnees, erreur, recharger } = useRpc<Categorie[]>('console_lister_categories', {}, { cache: false })
  if (!donnees && erreur) return <Erreur erreur={erreur} onReessayer={() => void recharger()} />
  if (!donnees) return <Chargement />
  const ouvertes = donnees.filter((c) => !c.interdite)
  const interdites = donnees.filter((c) => c.interdite)

  const carte = (c: Categorie) => {
    const traduites = LANGUES.filter((l) => c.noms[l]?.trim()).length
    return (
      <li key={c.id}>
        <Link
          to={`/console/categories/${c.id}`}
          data-testid={`categorie-${c.code}`}
          className="carte flex h-full items-center gap-3 transition hover:shadow-md"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-semibold break-words">{nomCategorie(c, i18n.language)}</span>
            <span className="mt-1 flex flex-wrap gap-1.5">
              {c.interdite ? (
                <span className="etiquette bg-brique text-chaux">
                  <span aria-hidden="true">⛔</span>
                  {c.interdite_r6 ? t('console.categories.interdite_r6') : t('console.categories.interdite')}
                </span>
              ) : null}
              {c.ouverte_particuliers ? (
                <span className="etiquette bg-fes/10 text-fes">{t('console.categories.ouverte_particuliers')}</span>
              ) : null}
              <span className={`etiquette ${traduites === LANGUES.length ? 'bg-zellige/10 text-zellige-fonce' : 'bg-safran/25 text-bois'}`}>
                {t('console.categories.traductions', { n: traduites, total: LANGUES.length })}
              </span>
            </span>
          </span>
          {!c.interdite ? (
            <span className="shrink-0 text-end">
              <span className="prix block" data-testid={`commission-${c.code}`}>
                {formaterTaux(c.taux_commission_pb, i18n.language)}
              </span>
              <span className="text-xs text-bois/75">{t('console.categories.commission')}</span>
            </span>
          ) : null}
        </Link>
      </li>
    )
  }

  return (
    <section>
      <EnTetePage
        titre={t('console.categories.titre')}
        sousTitre={t('console.categories.sous_titre')}
        action={
          administrateur ? (
            <Link to="/console/categories/nouvelle" className="btn-principal" data-testid="nouvelle-categorie">
              <span aria-hidden="true">+</span>
              {t('console.categories.nouvelle')}
            </Link>
          ) : null
        }
      />
      {!administrateur ? <LectureSeule>{t('console.categories.lecture_seule')}</LectureSeule> : null}
      <h2 className="sr-only">{t('console.categories.ouvertes')}</h2>
      <ul className="grid gap-3 md:grid-cols-2">{ouvertes.map(carte)}</ul>
      {interdites.length > 0 ? (
        <>
          <h2 className="mt-8 mb-1 text-2xl">{t('console.categories.interdites')}</h2>
          <p className="mb-3 max-w-prose text-sm text-bois/75">{t('console.categories.interdites_aide')}</p>
          <ul className="grid gap-3 md:grid-cols-2">{interdites.map(carte)}</ul>
        </>
      ) : null}
    </section>
  )
}
