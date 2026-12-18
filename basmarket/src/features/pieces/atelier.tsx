import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { moisAnnee, nomSouk } from './format'
import { nomPersonne } from './libelles'
import type { AtelierPublic } from './types'

/** Lien de retour vers la Médina (ou la page d'avant, si on vient de l'application). */
export function RetourMedina() {
  const { t } = useTranslation()
  return (
    <Link
      to="/"
      onClick={(e) => {
        // Venu de la vitrine : le retour arrière garde ses filtres et sa position.
        const etat = window.history.state as { idx?: number } | null
        if (etat && typeof etat.idx === 'number' && etat.idx > 0) {
          e.preventDefault()
          window.history.back()
        }
      }}
      className="inline-flex min-h-11 items-center gap-1 rounded-lg text-sm text-bois/80 underline-offset-4 hover:underline"
    >
      <span aria-hidden="true" className="inline-block rtl:rotate-180">
        ←
      </span>
      {t('pieces.fiche.retour')}
    </Link>
  )
}

/** Badge « Atelier vérifié » (« Boutique vérifiée », « Vendeur vérifié ») : l'équipe est passée. */
export function BadgeVerifie({ type }: { type: AtelierPublic['type'] }) {
  const { t } = useTranslation()
  return (
    <span data-testid="badge-verifie" className="etiquette bg-zellige text-chaux">
      <span aria-hidden="true">✓</span>
      {t(`pieces.verifie.${type}`)}
    </span>
  )
}

/** Métier et souk d'un atelier, en une ligne (le souk dans la langue quand il est connu). */
export function MetierSouk({ atelier: a, className = '' }: { atelier: AtelierPublic; className?: string }) {
  const { t, i18n } = useTranslation()
  const morceaux = [
    a.metier ? <bdi key="m">{a.metier}</bdi> : null,
    a.souk ? (
      <span key="s" className="whitespace-nowrap">
        <span aria-hidden="true">📍</span>
        <span className="sr-only">{t('pieces.atelier.lieu')} </span>
        <bdi>{nomSouk(a.souk, i18n.language)}</bdi>
      </span>
    ) : null,
  ].filter(Boolean)
  if (morceaux.length === 0) return null
  return (
    <p className={className}>
      {morceaux.map((m, i) => (
        <span key={i}>
          {i > 0 ? ' · ' : null}
          {m}
        </span>
      ))}
    </p>
  )
}

/** L'atelier sur la fiche d'une pièce : qui l'a faite (ou choisie), son métier, son souk. */
export function BlocAtelier({ atelier: a }: { atelier: AtelierPublic }) {
  const { t, i18n } = useTranslation()
  const personne = nomPersonne(a, t)
  return (
    <section aria-labelledby="atelier-de-la-piece" className="carte grid gap-2" data-testid="bloc-atelier">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-bois/75">{t(`pieces.fiche.par.${a.type}`)}</p>
        <BadgeVerifie type={a.type} />
      </div>
      <h2 id="atelier-de-la-piece" className="text-2xl break-words">
        <bdi>{a.nom_atelier}</bdi>
      </h2>
      {personne ? (
        <p data-testid="nom-maalem" className="font-calli text-lg text-zellige-fonce">
          <bdi>{personne}</bdi>
        </p>
      ) : null}
      <MetierSouk atelier={a} className="text-sm text-bois/80" />
      {a.depuis ? <p className="text-xs text-bois/75">{t('pieces.atelier.depuis', { quand: moisAnnee(a.depuis, i18n.language) })}</p> : null}
      <Link to={`/atelier/${a.id}`} className="btn-secondaire mt-1">
        {a.type === 'particulier' ? t('pieces.atelier.voir_particulier') : t('pieces.atelier.voir')}
        <span aria-hidden="true" className="inline-block rtl:rotate-180">
          →
        </span>
      </Link>
    </section>
  )
}
