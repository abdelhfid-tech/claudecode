import { Fragment, useId, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { cleAction, depuis, estActionConsole, formaterDate, formaterHeure, formaterTaux, jourLocal, libelleJour, nomCategorie } from './format'
import { useValeurLisible } from './valeurs'
import type { LigneJournal } from './types'

/** Titre de page de la console, avec un sous-titre, un lien de retour et une action à droite. */
export function EnTetePage({ titre, sousTitre, action, retour }: {
  titre: ReactNode
  sousTitre?: ReactNode
  action?: ReactNode
  retour?: { vers: string; texte: string }
}) {
  return (
    <div className="mb-5">
      {retour ? (
        <Link
          to={retour.vers}
          className="mb-1 inline-flex min-h-11 items-center gap-1 rounded-lg text-sm text-bois/75 underline-offset-4 hover:underline"
        >
          <span aria-hidden="true" className="inline-block rtl:rotate-180">
            ←
          </span>
          {retour.texte}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl break-words md:text-4xl">{titre}</h1>
          {sousTitre ? <p className="mt-1 max-w-prose text-bois/75">{sousTitre}</p> : null}
        </div>
        {action}
      </div>
    </div>
  )
}

/** Puces de filtre : une seule active. Défilent sur un téléphone. */
export function Puces<T extends string>({ options, valeur, onChange, libelle, etiquette, compte }: {
  options: readonly T[]
  valeur: T
  onChange: (v: T) => void
  libelle: (v: T) => string
  etiquette: string
  /** Nombre affiché dans la puce (rien si undefined). */
  compte?: (v: T) => number | undefined
}) {
  return (
    <div role="group" aria-label={etiquette} className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
      {options.map((o) => {
        const n = compte?.(o)
        return (
          <button
            key={o}
            type="button"
            aria-pressed={valeur === o}
            onClick={() => onChange(o)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium ring-1 transition ${
              valeur === o ? 'bg-bois text-chaux ring-bois' : 'bg-white/70 text-bois ring-bois/15 hover:bg-white'
            }`}
          >
            {libelle(o)}
            {n !== undefined ? (
              <span
                className={`min-w-6 rounded-full px-1.5 text-xs leading-5 ${valeur === o ? 'bg-chaux/20' : 'bg-bois/10'}`}
              >
                {n}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

/** Interrupteur à bascule accessible (role="switch"), avec son libellé et une aide. */
export function Bascule({ id, libelle, aide, valeur, onChange, danger = false, disabled = false }: {
  id: string
  libelle: ReactNode
  aide?: ReactNode
  valeur: boolean
  onChange: (v: boolean) => void
  danger?: boolean
  disabled?: boolean
}) {
  const idAide = useId()
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className={`font-medium ${disabled ? 'text-bois/75' : 'cursor-pointer'}`}>
          {libelle}
        </label>
        {aide ? (
          <p id={idAide} className="text-sm text-bois/75">
            {aide}
          </p>
        ) : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={valeur}
        aria-describedby={aide ? idAide : undefined}
        disabled={disabled}
        onClick={() => onChange(!valeur)}
        className="flex h-11 w-16 shrink-0 items-center justify-center rounded-full disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span
          aria-hidden="true"
          className={`relative block h-8 w-14 rounded-full transition-colors ${
            valeur ? (danger ? 'bg-brique' : 'bg-zellige') : 'bg-bois/30'
          }`}
        >
          <span
            className={`absolute top-1 block h-6 w-6 rounded-full bg-white shadow transition-all ${valeur ? 'start-7' : 'start-1'}`}
          />
        </span>
      </button>
    </div>
  )
}

/** Confirmation d'une action réussie (annoncée aux lecteurs d'écran). */
export function Succes({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-start gap-2 rounded-xl bg-zellige/10 px-4 py-3 font-medium text-zellige-fonce">
      <span aria-hidden="true">✓</span>
      <span>{children}</span>
    </p>
  )
}

/** Bandeau « lecture seule » pour le modérateur sur les écrans de l'administrateur. */
export function LectureSeule({ children }: { children: ReactNode }) {
  return (
    <p data-testid="lecture-seule" className="mb-4 flex items-start gap-2 rounded-xl bg-fes/10 px-4 py-3 text-sm text-fes">
      <span aria-hidden="true">👁️</span>
      <span>{children}</span>
    </p>
  )
}

/** Vignette en arche avec l'initiale d'un nom. */
export function Vignette({ texte, ton = 'bg-chaux-fonce' }: { texte: string; ton?: string }) {
  return (
    <span aria-hidden="true" className={`arche flex h-16 w-12 shrink-0 items-center justify-center font-titre text-2xl ${ton}`}>
      {texte}
    </span>
  )
}

const MARQUE = /\uE000(\w+)\uE001/

/**
 * Compose une phrase traduite avec des éléments React (nom en gras, lien…),
 * sans jamais faire passer un texte saisi par quelqu'un dans la traduction :
 * la phrase reçoit des marques, remplacées ensuite par les éléments.
 */
export function Phrase({ cle, morceaux }: { cle: string; morceaux: Record<string, ReactNode> }) {
  const { t } = useTranslation()
  const marques = Object.fromEntries(Object.keys(morceaux).map((k) => [k, `\uE000${k}\uE001`]))
  const texte = t(cle, { ...marques, defaultValue: t('console.journal.actions.inconnue', marques) })
  const parts = texte.split(MARQUE)
  return (
    <>
      {parts.map((p, i) => (
        <Fragment key={i}>{i % 2 === 1 ? (morceaux[p] ?? null) : p}</Fragment>
      ))}
    </>
  )
}

const ICONES_CIBLE: Record<string, string> = {
  vendeur: '🧑‍🎨',
  categorie: '🏷️',
  signalement: '🚩',
  interrupteur: '🔌',
  reglage: '⚙️',
}

/** Lien vers ce que vise une ligne du journal, quand la console a un écran pour ça. */
function lienCible(l: LigneJournal): string | null {
  if (!l.cible_id) return null
  if (l.cible_type === 'vendeur') return `/console/vendeurs/${l.cible_id}`
  if (l.cible_type === 'categorie') return `/console/categories/${l.cible_id}`
  if (l.cible_type === 'signalement') {
    return l.details.cible_type === 'vendeur' && typeof l.details.cible_id === 'string'
      ? `/console/vendeurs/${l.details.cible_id}`
      : '/console/signalements?statut=tous'
  }
  if (l.cible_type === 'interrupteur') return '/console/interrupteurs'
  if (l.cible_type === 'reglage') return '/console/reglages'
  return null
}

/** Ce qui a changé, en une ligne (motif, commission avant → après, décision…). */
function Resume({ ligne: l }: { ligne: LigneJournal }) {
  const { t, i18n } = useTranslation()
  const lisible = useValeurLisible()
  const d = l.details
  const morceaux: ReactNode[] = []
  // Les détails ne se lisent que pour les actions de la console : ceux d'une
  // autre brique (journaliser) n'ont pas la même forme ni la même garantie.
  if (!estActionConsole(l.action)) return null
  // Texte écrit par quelqu'un (motif, note, description) : isolé (<bdi>) pour qu'un texte latin
  // dans une phrase arabe, ou l'inverse, garde sa ponctuation à sa place.
  const libre = (cle: string, nom: string, valeur: string) => <Phrase cle={cle} morceaux={{ [nom]: <bdi>{valeur}</bdi> }} />
  if (l.cible_type === 'vendeur' && typeof d.motif === 'string' && d.motif) {
    morceaux.push(libre('console.journal.motif', 'motif', d.motif))
  }
  if (l.action === 'categorie.creee' && typeof d.taux_commission_pb === 'number') {
    morceaux.push(t('console.journal.commission_initiale', { taux: formaterTaux(d.taux_commission_pb, i18n.language) }))
  }
  if (l.action === 'categorie.modifiee' && d.changements && typeof d.changements === 'object') {
    for (const [champ, c] of Object.entries(d.changements as Record<string, { avant: unknown; apres: unknown }>)) {
      if (champ === 'taux_commission_pb') {
        morceaux.push(
          t('console.journal.commission', {
            avant: formaterTaux(Number(c.avant), i18n.language),
            apres: formaterTaux(Number(c.apres), i18n.language),
          }),
        )
      } else if (champ === 'ouverte_particuliers') {
        morceaux.push(t(c.apres ? 'console.journal.ouverte_particuliers' : 'console.journal.fermee_particuliers'))
      } else if (champ === 'interdite') {
        morceaux.push(t(c.apres ? 'console.journal.interdite' : 'console.journal.autorisee'))
      } else if (champ === 'noms') {
        morceaux.push(t('console.journal.noms'))
      } else {
        morceaux.push(t('console.journal.ordre'))
      }
    }
  }
  if (l.cible_type === 'signalement') {
    if (typeof d.motif === 'string') morceaux.push(t(`console.signaler.motifs.${d.motif}`, { defaultValue: d.motif }))
    if (d.cible_retiree === true) morceaux.push(t('console.journal.cible_retiree'))
    if (typeof d.decision === 'string' && d.decision) morceaux.push(libre('console.journal.decision', 'decision', d.decision))
  }
  if (l.action === 'interrupteur.commentaire_modifie' && typeof d.apres === 'string') {
    morceaux.push(libre('console.journal.description', 'texte', d.apres))
  }
  if ((l.action.startsWith('interrupteur.profil_') || l.action === 'interrupteur.cree') && Array.isArray(d.profils) && d.profils.length > 0) {
    const noms = (d.profils as { nom?: string }[]).map((p) => p.nom || t('console.sans_nom'))
    morceaux.push(
      noms.map((n, i) => (
        <Fragment key={i}>
          {i > 0 ? t('console.separateur_liste') : null}
          <bdi>{n}</bdi>
        </Fragment>
      )),
    )
  }
  if (l.action === 'reglage.modifie') {
    const unite = typeof d.unite === 'string' ? d.unite : ''
    const type = typeof d.type === 'string' ? d.type : ''
    morceaux.push(t('console.journal.valeur', { avant: lisible(d.avant, unite, type), apres: lisible(d.apres, unite, type) }))
  }
  if (morceaux.length === 0) return null
  return (
    <p className="text-sm break-words text-bois/75">
      {morceaux.map((m, i) => (
        <Fragment key={i}>
          {i > 0 ? ' · ' : null}
          {m}
        </Fragment>
      ))}
    </p>
  )
}

/** Une ligne du journal : qui, quoi, sur quoi, quand. */
export function LigneJournalVue({ ligne: l, compacte = false, heureSeule = false }: {
  ligne: LigneJournal
  compacte?: boolean
  /** Heure seule (le jour est donné par le groupe), sinon « il y a … ». */
  heureSeule?: boolean
}) {
  const { t, i18n } = useTranslation()
  const vers = lienCible(l)
  const nomCible =
    l.cible_type === 'interrupteur'
      ? t(`console.interrupteurs.noms.${l.cible_id ?? ''}`, { defaultValue: l.cible_libelle || l.cible_id || '' })
      : l.cible_type === 'reglage'
        ? t(`console.reglages.cles.${l.cible_id ?? ''}.titre`, { defaultValue: l.cible_libelle || l.cible_id || '' })
        : l.cible_type === 'categorie' && l.cible_noms
          ? nomCategorie({ noms: l.cible_noms }, i18n.language) || l.cible_libelle || t('console.sans_nom')
          : l.cible_libelle || t('console.sans_nom')
  // Le lien (inline-block) est déjà isolé ; un nom sans lien est isolé par <bdi>.
  const cible = vers ? (
    <Link
      to={vers}
      className="-my-3 inline-block py-3 font-medium text-zellige-fonce underline decoration-zellige/30 underline-offset-4 hover:decoration-zellige"
    >
      {nomCible}
    </Link>
  ) : (
    <bdi className="font-medium">{nomCible}</bdi>
  )
  return (
    <li data-testid="ligne-journal" data-action={l.action} className="flex gap-3 py-3">
      <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-chaux-fonce text-base">
        {ICONES_CIBLE[l.cible_type] ?? '•'}
      </span>
      <div className="min-w-0 flex-1">
        <p className="leading-snug break-words">
          <Phrase
            cle={`console.journal.actions.${cleAction(l.action)}`}
            morceaux={{
              qui: <bdi className="font-semibold">{l.auteur_nom || t('console.sans_nom')}</bdi>,
              cible,
              action: <code className="text-sm">{l.action}</code>,
            }}
          />
        </p>
        {!compacte ? <Resume ligne={l} /> : null}
        <p className="text-xs text-bois/75">
          <time dateTime={l.cree_le} title={formaterDate(l.cree_le, i18n.language)}>
            {heureSeule ? formaterHeure(l.cree_le, i18n.language) : depuis(l.cree_le, i18n.language)}
          </time>
        </p>
      </div>
    </li>
  )
}

/** Lignes du journal, regroupées par jour (« Aujourd'hui », « Hier », « lundi 14 décembre »). */
export function ListeJournal({ lignes, idTest }: { lignes: LigneJournal[]; idTest?: string }) {
  const { i18n } = useTranslation()
  const jours: { jour: string; lignes: LigneJournal[] }[] = []
  for (const l of lignes) {
    const jour = jourLocal(l.cree_le)
    const dernier = jours[jours.length - 1]
    if (dernier && dernier.jour === jour) dernier.lignes.push(l)
    else jours.push({ jour, lignes: [l] })
  }
  return (
    <div data-testid={idTest} className="grid gap-4">
      {jours.map((j) => (
        <section key={j.jour} aria-label={libelleJour(j.lignes[0].cree_le, i18n.language)}>
          <h2 className="mb-1 font-texte text-sm font-semibold tracking-wide text-bois/75 uppercase">
            {libelleJour(j.lignes[0].cree_le, i18n.language)}
          </h2>
          <ul className="carte divide-y divide-bois/10 py-1">
            {j.lignes.map((l) => (
              <LigneJournalVue key={l.id} ligne={l} heureSeule />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
