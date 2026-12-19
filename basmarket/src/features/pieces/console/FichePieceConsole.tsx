import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chargement } from '../../../components/Chargement'
import { Erreur } from '../../../components/Erreur'
import { useBackend } from '../../../data/backend'
import { ErreurMetier } from '../../../data/types'
import { direction, ressources } from '../../../i18n'
import { formaterDh } from '../../../lib/argent'
import { useRpc, type EtatRpc } from '../../../lib/useRpc'
import { BadgeStatut } from '../../comptes/BadgeStatut'
import { EnTetePage, Phrase, Succes } from '../../console/commun'
import { MOTIF_MIN, depuis, formaterDate, formaterJours, lettresEtChiffres, locale, nomCategorie } from '../../console/format'
import type { LigneJournal, PageJournal } from '../../console/types'
import type { AtelierConsole, LangueTexte, PieceConsole } from '../types'
import { ChampsPiece } from './ChampsPiece'
import { BadgeStatutPiece, ErreurPiece } from './commun'
import { useGeste } from './outils'
import { PhotosPiece } from './PhotosPiece'
import {
  CHAMP_DE_L_ERREUR,
  categoriesPermises,
  couvertsChanges,
  lireSaisie,
  saisieDepuisPiece,
  saisieVide,
  type CategorieListe,
  type ErreursSaisie,
  type Saisie,
} from './saisie'
import { TraductionsPiece } from './TraductionsPiece'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** /console/pieces/:id : une pièce (ou « nouvelle » pour en créer une). */
export default function FichePieceConsole() {
  const { id = '' } = useParams()
  if (id === 'nouvelle') return <NouvellePiece />
  return <ChargerPiece key={id} id={id} />
}

function ChargerPiece({ id }: { id: string }) {
  const { t } = useTranslation()
  const { state } = useLocation()
  const valide = UUID.test(id)
  const lecture = useRpc<PieceConsole>(valide ? 'console_piece' : null, { p_piece_id: id }, { cache: false })
  const categories = useRpc<CategorieListe[]>('lister_categories', { p_avec_interdites: true }, { cache: false })
  const [version, setVersion] = useState(0)
  const retour = { vers: '/console/pieces', texte: t('pieces.console.titre') }

  const erreur = valide ? (lecture.donnees ? null : lecture.erreur) : new ErreurMetier('piece_inconnue')
  if (erreur) {
    return (
      <section>
        <EnTetePage retour={retour} titre={t('pieces.console.introuvable')} />
        <Erreur erreur={erreur} onReessayer={erreur.code === 'piece_inconnue' ? undefined : () => void lecture.recharger()} />
      </section>
    )
  }
  if (categories.erreur && !categories.donnees) return <Erreur erreur={categories.erreur} onReessayer={() => void categories.recharger()} />
  if (!lecture.donnees || !categories.donnees) return <Chargement />
  return (
    <Fiche
      key={version}
      initiale={lecture.donnees}
      categories={categories.donnees}
      creee={version === 0 && (state as { creee?: boolean } | null)?.creee === true}
      onRecharger={async () => {
        await lecture.recharger()
        setVersion((v) => v + 1)
      }}
    />
  )
}

function Fiche({ initiale, categories, creee, onRecharger }: {
  initiale: PieceConsole
  categories: CategorieListe[]
  creee: boolean
  onRecharger: () => Promise<void>
}) {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const backend = useBackend()
  const [piece, setPiece] = useState(initiale)
  const [saisie, setSaisie] = useState(() => saisieDepuisPiece(initiale, L))
  const [base, setBase] = useState(() => saisieDepuisPiece(initiale, L))
  const [tente, setTente] = useState(false)
  const [message, setMessage] = useState<'creee' | 'enregistree' | null>(creee ? 'creee' : null)
  const historique = useRpc<PageJournal>(
    'console_lister_journal',
    { p_filtre: { cible_type: 'piece', cible_id: piece.id }, p_limite: 30 },
    { cache: false },
  )
  const sale = JSON.stringify(saisie) !== JSON.stringify(base)
  // R1 : changer le prix ou la fiche d'une pièce en vitrine ou à relire demande l'accord de l'atelier, noté avec.
  const accordRequis = (piece.statut === 'publiee' || piece.statut === 'a_relire') && couvertsChanges(base, saisie)
  const lu = lireSaisie(saisie, accordRequis)
  const enregistrer = useGeste(() =>
    backend.rpc<PieceConsole>('console_modifier_piece', {
      p_piece_id: piece.id,
      p_piece: lu.piece,
      p_modifiee_le: piece.modifie_le,
    }),
  )
  const recharger = () => void onRecharger()

  /** Une action a réussi : la pièce du serveur remplace celle de l'écran ; une saisie en cours est gardée. */
  function remplacer(p: PieceConsole) {
    const s = saisieDepuisPiece(p, L)
    setPiece(p)
    setBase(s)
    if (!sale) setSaisie(s)
    void historique.recharger()
  }

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    setTente(true)
    setMessage(null)
    if (Object.keys(lu.erreurs).length > 0) return
    const r = await enregistrer.lancer()
    if (!r) return
    const s = saisieDepuisPiece(r, L)
    setPiece(r)
    setSaisie(s)
    setBase(s)
    setTente(false)
    setMessage('enregistree')
    void historique.recharger()
  }

  const champServeur = enregistrer.erreur ? CHAMP_DE_L_ERREUR[enregistrer.erreur.code] : undefined
  const erreurs: ErreursSaisie = {
    ...(tente ? lu.erreurs : {}),
    ...(champServeur && enregistrer.erreur ? { [champServeur]: enregistrer.erreur.code } : {}),
  }
  const categorie = nomCategorie(piece.categorie, L)

  return (
    <section>
      <EnTetePage
        retour={{ vers: '/console/pieces', texte: t('pieces.console.titre') }}
        titre={
          <bdi lang={piece.langue_origine} dir={direction(piece.langue_origine)}>
            {piece.titre}
          </bdi>
        }
        sousTitre={
          <>
            <Link
              to={`/console/pieces/ateliers/${piece.vendeur.id}`}
              className="inline-flex min-h-11 items-center font-medium text-zellige-fonce underline decoration-zellige/30 underline-offset-4"
            >
              <bdi>{piece.vendeur.nom_atelier}</bdi>
            </Link>
            {' · '}
            {categorie}
            {' · '}
            <span className="whitespace-nowrap">{formaterDh(piece.prix_centimes, L)}</span>
          </>
        }
        action={<BadgeStatutPiece statut={piece.statut} />}
      />
      {message ? (
        <div className="mb-4">
          <Succes>{t(`pieces.console.fiche.${message}`)}</Succes>
        </div>
      ) : null}

      <div className="grid gap-4">
        <MiseEnVitrine piece={piece} sale={sale} onPiece={remplacer} onRecharger={recharger} />
        <PhotosPiece piece={piece} onPiece={remplacer} onRecharger={recharger} />

        <form onSubmit={envoyer} noValidate className="grid gap-4 md:grid-cols-2" aria-label={t('pieces.console.fiche.formulaire')}>
          <ChampsPiece
            saisie={saisie}
            onChange={(s: Saisie) => {
              enregistrer.effacerErreur()
              setMessage(null)
              setSaisie(s)
            }}
            erreurs={erreurs}
            vendeur={piece.vendeur}
            categories={categories}
            accord={{
              le: piece.accord_atelier_le,
              parNom: piece.accord_atelier_par_nom,
              note: piece.accord_atelier_note,
              valide: piece.accord_valide,
              requis: accordRequis,
            }}
          />
          <div className="grid gap-3 md:col-span-2">
            {piece.traductions.some((tr) => tr.validee) && (saisie.titre !== base.titre || saisie.description !== base.description || saisie.langue_origine !== base.langue_origine) ? (
              <p className="rounded-xl bg-safran/20 px-4 py-3 text-sm" data-testid="avertissement-traductions">
                {t('pieces.console.fiche.traductions_a_revalider')}
              </p>
            ) : null}
            {tente && Object.keys(lu.erreurs).length > 0 ? (
              <p role="alert" className="text-sm font-medium text-brique">
                {t('pieces.console.fiche.a_corriger')}
              </p>
            ) : null}
            <ErreurPiece erreur={champServeur ? null : enregistrer.erreur} onRecharger={recharger} />
            <div className="flex flex-wrap items-center justify-end gap-3">
              {sale ? (
                <button
                  type="button"
                  className="btn-secondaire"
                  onClick={() => {
                    setSaisie(base)
                    setTente(false)
                    enregistrer.effacerErreur()
                  }}
                >
                  {t('pieces.console.fiche.annuler_changements')}
                </button>
              ) : null}
              <button type="submit" className="btn-principal" disabled={enregistrer.enCours || !sale}>
                {t('pieces.console.fiche.enregistrer')}
              </button>
            </div>
          </div>
        </form>

        <TraductionsPiece piece={piece} onPiece={remplacer} onRecharger={recharger} />
        <Historique etat={historique} />
      </div>
    </section>
  )
}

function Ligne({ etiquette, children }: { etiquette: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap gap-x-2">
      <dt className="text-bois/75">{etiquette}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  )
}

/** Où en est la pièce, et ce qu'on peut en faire : publier, relire, renvoyer, retirer. */
function MiseEnVitrine({ piece, sale, onPiece, onRecharger }: {
  piece: PieceConsole
  sale: boolean
  onPiece: (p: PieceConsole) => void
  onRecharger: () => void
}) {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const backend = useBackend()
  const idTitre = useId()
  const [motif, setMotif] = useState<'renvoyer' | 'retirer' | null>(null)
  const geste = useGeste(async (fonction: string, args: Record<string, unknown>) => {
    const r = await backend.rpc<PieceConsole>(fonction, { ...args, p_piece_id: piece.id, p_modifiee_le: piece.modifie_le })
    onPiece(r)
    setMotif(null)
    return r
  })
  const photos = piece.photos.filter((p) => !p.retiree_le).length
  const atelierActif = piece.vendeur.statut === 'verifie'
  const quand = (iso: string | null) => (iso ? formaterDate(iso, L) : '')
  const s = piece.statut

  let explication: ReactNode
  if (s === 'brouillon') explication = t('pieces.console.vitrine.brouillon')
  else if (s === 'a_relire') explication = t('pieces.console.vitrine.a_relire', { quand: depuis(piece.soumise_le ?? piece.modifie_le, L) })
  else if (s === 'publiee') {
    explication = !piece.visible
      ? t(`pieces.console.vitrine.cachee.${piece.raison_cachee ?? 'categorie'}`)
      : piece.epuisee
        ? t('pieces.console.vitrine.epuisee')
        : t('pieces.console.vitrine.publiee')
  } else explication = t('pieces.console.vitrine.retiree')

  const bloque: string | null = !atelierActif
    ? t('pieces.console.vitrine.atelier_inactif')
    : photos === 0
      ? t('pieces.console.vitrine.sans_photo')
      : !piece.accord_valide
        ? t('pieces.console.vitrine.accord_requis')
        : sale
          ? t('pieces.console.vitrine.enregistrer_dabord')
          : null
  const boutonRenvoyer = (
    <button type="button" className="btn-secondaire" disabled={geste.enCours} onClick={() => setMotif('renvoyer')}>
      {t('pieces.console.vitrine.renvoyer')}
    </button>
  )

  return (
    <section aria-labelledby={idTitre} className="carte" data-testid="mise-en-vitrine">
      <h2 id={idTitre} className="text-2xl">
        {t('pieces.console.vitrine.titre')}
      </h2>
      <p className="mt-1 max-w-prose" data-testid="explication-vitrine">
        {explication}
      </p>
      {piece.vitrine_allumee ? null : (
        <p className="mt-3 rounded-xl bg-safran/20 px-4 py-3 text-sm" data-testid="vitrine-eteinte">
          {t('pieces.console.vitrine.vitrine_eteinte')}
        </p>
      )}
      <dl className="mt-2 grid gap-1 text-sm">
        <Ligne etiquette={t('pieces.console.vitrine.atelier')}>
          <span className="inline-flex flex-wrap items-center gap-2">
            <bdi>{piece.vendeur.nom_atelier}</bdi>
            <BadgeStatut statut={piece.vendeur.statut} />
          </span>
        </Ligne>
        {piece.cree_par_nom ? (
          <Ligne etiquette={t('pieces.console.vitrine.preparee_par')}>
            <bdi>{piece.cree_par_nom}</bdi> · {quand(piece.cree_le)}
          </Ligne>
        ) : null}
        {piece.soumise_par_nom && piece.soumise_le ? (
          <Ligne etiquette={t('pieces.console.vitrine.envoyee_par')}>
            <bdi>{piece.soumise_par_nom}</bdi> · {quand(piece.soumise_le)}
          </Ligne>
        ) : null}
        {piece.relue_par_nom && piece.relue_le ? (
          <Ligne etiquette={t('pieces.console.vitrine.relue_par')}>
            <bdi>{piece.relue_par_nom}</bdi> · {quand(piece.relue_le)}
          </Ligne>
        ) : null}
        {piece.publiee_le ? <Ligne etiquette={t('pieces.console.vitrine.publiee_le')}>{quand(piece.publiee_le)}</Ligne> : null}
      </dl>
      {piece.motif_statut && (s === 'brouillon' || s === 'retiree') ? (
        <p className="mt-3 rounded-xl bg-brique/10 px-4 py-3 text-sm" data-testid="motif-statut">
          <Phrase
            cle={s === 'brouillon' ? 'pieces.console.vitrine.motif_renvoi' : 'pieces.console.vitrine.motif_retrait'}
            morceaux={{ motif: <bdi className="font-medium">{piece.motif_statut}</bdi> }}
          />
        </p>
      ) : null}
      {s === 'publiee' && piece.visible ? (
        <p className="mt-3">
          <Link
            to={`/piece/${piece.id}`}
            target="_blank"
            rel="noopener"
            className="inline-flex min-h-11 items-center gap-1 font-medium text-zellige-fonce underline underline-offset-4"
          >
            {t('pieces.console.vitrine.voir')}
            <span aria-hidden="true">↗</span>
          </Link>
        </p>
      ) : null}

      <div className="mt-4 grid gap-3">
        {(s === 'brouillon' || s === 'retiree') && (
          <>
            {piece.premiere_piece ? (
              <p className="text-sm text-bois/75">{t('pieces.console.vitrine.premiere_piece')}</p>
            ) : piece.relecture_requise ? (
              <p className="text-sm text-bois/75" data-testid="relecture-exigee">
                {t('pieces.console.vitrine.relecture_exigee')}
              </p>
            ) : null}
            {bloque ? <p className="text-sm font-medium text-brique">{bloque}</p> : null}
            <div>
              <button
                type="button"
                className="btn-principal"
                data-testid="publier-piece"
                disabled={geste.enCours || bloque !== null}
                onClick={() => void geste.lancer('console_publier_piece', {})}
              >
                {piece.relecture_requise
                  ? t('pieces.console.vitrine.envoyer_relecture')
                  : s === 'retiree'
                    ? t('pieces.console.vitrine.remettre')
                    : t('pieces.console.vitrine.publier')}
              </button>
            </div>
          </>
        )}

        {s === 'a_relire' &&
          (piece.peut_relire ? (
            <>
              <p className="text-sm text-bois/75">{t('pieces.console.vitrine.relire_aide')}</p>
              {bloque && bloque !== t('pieces.console.vitrine.enregistrer_dabord') ? (
                <p className="text-sm font-medium text-brique">{bloque}</p>
              ) : null}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  className="btn-principal"
                  data-testid="relire-publier"
                  disabled={geste.enCours || !atelierActif || photos === 0 || !piece.accord_valide || sale}
                  onClick={() => void geste.lancer('console_relire_piece', { p_decision: 'publier', p_motif: null })}
                >
                  {t('pieces.console.vitrine.relire_publier')}
                </button>
                {boutonRenvoyer}
              </div>
              {sale ? <p className="text-sm text-bois/75">{t('pieces.console.vitrine.enregistrer_dabord')}</p> : null}
            </>
          ) : piece.peut_renvoyer ? (
            // A changé la pièce depuis son envoi en relecture : ne la publie pas, peut la renvoyer.
            <>
              <p className="rounded-xl bg-fes/10 px-4 py-3 text-sm text-fes" data-testid="quatre-yeux">
                {t('pieces.console.vitrine.quatre_yeux_modifiee')}
              </p>
              <div>{boutonRenvoyer}</div>
            </>
          ) : (
            <p className="rounded-xl bg-fes/10 px-4 py-3 text-sm text-fes" data-testid="quatre-yeux">
              {t('pieces.console.vitrine.quatre_yeux')}
            </p>
          ))}

        {s === 'publiee' && motif === null ? (
          <div>
            <button type="button" className="btn-danger" disabled={geste.enCours} onClick={() => setMotif('retirer')}>
              {t('pieces.console.vitrine.retirer')}
            </button>
          </div>
        ) : null}

        {motif ? (
          <FormulaireMotif
            mode={motif}
            enCours={geste.enCours}
            onAnnuler={() => {
              setMotif(null)
              geste.effacerErreur()
            }}
            onConfirmer={(m) =>
              void (motif === 'renvoyer'
                ? geste.lancer('console_relire_piece', { p_decision: 'renvoyer', p_motif: m })
                : geste.lancer('console_retirer_piece', { p_motif: m }))
            }
          />
        ) : null}
        <ErreurPiece erreur={geste.erreur} onRecharger={onRecharger} />
      </div>
    </section>
  )
}

function FormulaireMotif({ mode, enCours, onAnnuler, onConfirmer }: {
  mode: 'renvoyer' | 'retirer'
  enCours: boolean
  onAnnuler: () => void
  onConfirmer: (motif: string) => void
}) {
  const { t } = useTranslation()
  const id = useId()
  const [motif, setMotif] = useState('')
  const [tente, setTente] = useState(false)
  const court = lettresEtChiffres(motif) < MOTIF_MIN
  return (
    <form
      className="grid gap-2 rounded-xl bg-chaux p-3 ring-1 ring-bois/10"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        setTente(true)
        if (!court) onConfirmer(motif.trim())
      }}
    >
      <label htmlFor={`${id}-motif`} className="font-medium">
        {t(`pieces.console.vitrine.motif_${mode}`)}
      </label>
      <textarea
        id={`${id}-motif`}
        className="champ min-h-24"
        dir="auto"
        maxLength={500}
        value={motif}
        aria-invalid={tente && court}
        aria-describedby={`${id}-aide`}
        placeholder={t(`pieces.console.vitrine.motif_${mode}_exemple`)}
        onChange={(e) => setMotif(e.target.value)}
      />
      <p id={`${id}-aide`} className={`text-sm ${tente && court ? 'font-medium text-brique' : 'text-bois/75'}`}>
        {tente && court ? t('erreurs.motif_trop_court') : t('pieces.console.vitrine.motif_aide')}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn-danger" disabled={enCours} data-testid={`confirmer-${mode}`}>
          {t(`pieces.console.vitrine.confirmer_${mode}`)}
        </button>
        <button type="button" className="btn-secondaire" onClick={onAnnuler}>
          {t('actions.annuler')}
        </button>
      </div>
    </form>
  )
}

/** Clé de traduction d'une ligne d'historique (actions de BM-04, sinon une ligne neutre). */
const ACTIONS_PIECE = [
  'piece.creee', 'piece.modifiee', 'piece.publiee', 'piece.envoyee_relecture', 'piece.relue_publiee',
  'piece.relue_renvoyee', 'piece.retiree', 'piece.photo_ajoutee', 'piece.photo_retiree', 'piece.photos_rangees',
  'piece.traduction_enregistree', 'piece.traduction_supprimee',
]

function LigneHistorique({ ligne: l }: { ligne: LigneJournal }) {
  const { t, i18n } = useTranslation()
  const connue = ACTIONS_PIECE.includes(l.action)
  const langue = typeof l.details.langue === 'string' && l.details.langue in ressources ? (l.details.langue as LangueTexte) : null
  const motif = typeof l.details.motif === 'string' && l.details.motif ? l.details.motif : null
  return (
    <li className="py-3" data-testid="ligne-historique" data-action={l.action}>
      <p className="leading-snug break-words">
        <Phrase
          cle={`pieces.console.historique.${connue ? l.action.replace('.', '_') : 'autre'}`}
          morceaux={{
            qui: <bdi className="font-semibold">{l.auteur_nom || t('console.sans_nom')}</bdi>,
            action: <code className="text-sm">{l.action}</code>,
            langue: langue ? ressources[langue]._meta.nom : '',
          }}
        />
      </p>
      <ValeursChangees details={l.details} />
      {motif ? (
        <p className="text-sm break-words text-bois/75">
          <Phrase cle="console.journal.motif" morceaux={{ motif: <bdi>{motif}</bdi> }} />
          {l.details.source === 'signalement' ? ` · ${t('pieces.console.historique.apres_signalement')}` : ''}
        </p>
      ) : null}
      <p className="text-xs text-bois/75">
        <time dateTime={l.cree_le} title={formaterDate(l.cree_le, i18n.language)}>
          {depuis(l.cree_le, i18n.language)}
        </time>
      </p>
    </li>
  )
}

/** Champs sensibles dont l'historique montre l'avant et l'après (R1 : ce que l'atelier a accepté). */
const VALEURS_SUIVIES = ['prix_centimes', 'stock', 'mode_vente', 'delai_jours', 'etat', 'categorie'] as const

function ValeursChangees({ details }: { details: LigneJournal['details'] }) {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const valeurs = (details.valeurs ?? null) as Record<string, { avant: unknown; apres: unknown }> | null
  const accord = (details.accord ?? null) as { note?: unknown } | null
  const lisible = (champ: string, v: unknown): string => {
    if (v === null || v === undefined) return '—'
    if (champ === 'prix_centimes' && typeof v === 'number') return formaterDh(v, L)
    if (champ === 'mode_vente' && typeof v === 'string') return t(`comptes.modes.${v}.titre`)
    if (champ === 'etat' && typeof v === 'string') return t(`pieces.etats.${v}`)
    if (champ === 'delai_jours' && typeof v === 'number') return formaterJours(v, L)
    if (typeof v === 'number') return new Intl.NumberFormat(locale(L)).format(v)
    return String(v)
  }
  const lignes = valeurs && typeof valeurs === 'object' ? VALEURS_SUIVIES.filter((c) => c in valeurs) : []
  if (lignes.length === 0 && !(accord && typeof accord.note === 'string')) return null
  return (
    <ul className="mt-1 text-sm text-bois/80" data-testid="valeurs-changees">
      {lignes.map((c) => (
        <li key={c}>
          {t('pieces.console.historique.valeur', {
            champ: t(`pieces.console.historique.champs.${c}`),
            avant: lisible(c, valeurs?.[c]?.avant),
            apres: lisible(c, valeurs?.[c]?.apres),
          })}
        </li>
      ))}
      {accord && typeof accord.note === 'string' ? (
        <li>
          <Phrase cle="pieces.console.historique.accord" morceaux={{ note: <bdi>{accord.note}</bdi> }} />
        </li>
      ) : null}
    </ul>
  )
}

function Historique({ etat }: { etat: EtatRpc<PageJournal> }) {
  const { t } = useTranslation()
  const idTitre = useId()
  return (
    <section aria-labelledby={idTitre} className="carte">
      <h2 id={idTitre} className="text-2xl">
        {t('pieces.console.historique.titre')}
      </h2>
      {etat.donnees && etat.donnees.lignes.length > 0 ? (
        <ul className="divide-y divide-bois/10" data-testid="historique-piece">
          {etat.donnees.lignes.map((l) => (
            <LigneHistorique key={l.id} ligne={l} />
          ))}
        </ul>
      ) : etat.donnees ? (
        <p className="py-3 text-bois/75">{t('pieces.console.historique.vide')}</p>
      ) : etat.erreur ? (
        <Erreur erreur={etat.erreur} onReessayer={() => void etat.recharger()} />
      ) : (
        <Chargement />
      )}
    </section>
  )
}

/** /console/pieces/nouvelle : choisir l'atelier, saisir la pièce ; les photos s'ajoutent ensuite. */
function NouvellePiece() {
  const { t } = useTranslation()
  const backend = useBackend()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const idAtelier = useId()
  const ateliers = useRpc<AtelierConsole[]>('console_ateliers_pieces', {}, { cache: false })
  const categories = useRpc<CategorieListe[]>('lister_categories', { p_avec_interdites: false }, { cache: false })
  const [vendeurId, setVendeurId] = useState(() => params.get('atelier') ?? '')
  const [saisie, setSaisie] = useState<Saisie>(() => saisieVide())
  const [tente, setTente] = useState(false)
  const vendeur = ateliers.donnees?.find((a) => a.id === vendeurId) ?? null
  // Les champs suivent l'atelier choisi, y compris celui venu de l'adresse
  // (?atelier=…) : état d'un particulier, façons de vendre, catégories permises.
  const [ajustePour, setAjustePour] = useState('')
  if (vendeur && categories.donnees && ajustePour !== vendeur.id) {
    const permises = categoriesPermises(categories.donnees, vendeur.type)
    setAjustePour(vendeur.id)
    setSaisie((s) => ({
      ...s,
      etat: vendeur.type === 'particulier' ? 'occasion' : s.etat,
      mode_vente: vendeur.modes_vente.includes(s.mode_vente) ? s.mode_vente : (vendeur.modes_vente[0] ?? 'en_stock'),
      categorie: permises.some((c) => c.code === s.categorie) ? s.categorie : '',
    }))
  }
  const lu = lireSaisie(saisie)
  const creer = useGeste(() =>
    backend.rpc<PieceConsole>('console_creer_piece', { p_vendeur_id: vendeurId, p_piece: lu.piece }),
  )
  const retour = { vers: '/console/pieces', texte: t('pieces.console.titre') }

  function choisirAtelier(id: string) {
    setVendeurId(id)
    creer.effacerErreur()
  }

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    setTente(true)
    if (!vendeur || Object.keys(lu.erreurs).length > 0) return
    const r = await creer.lancer()
    if (r) navigate(`/console/pieces/${r.id}`, { replace: true, state: { creee: true } })
  }

  if ((ateliers.erreur && !ateliers.donnees) || (categories.erreur && !categories.donnees)) {
    const e = ateliers.erreur ?? categories.erreur
    return (
      <section>
        <EnTetePage retour={retour} titre={t('pieces.console.nouvelle.titre')} />
        <Erreur
          erreur={e}
          onReessayer={() => {
            void ateliers.recharger()
            void categories.recharger()
          }}
        />
      </section>
    )
  }
  if (!ateliers.donnees || !categories.donnees) return <Chargement />

  const champServeur = creer.erreur ? CHAMP_DE_L_ERREUR[creer.erreur.code] : undefined
  const erreurs: ErreursSaisie = {
    ...(tente ? lu.erreurs : {}),
    ...(champServeur && creer.erreur ? { [champServeur]: creer.erreur.code } : {}),
  }

  return (
    <section>
      <EnTetePage retour={retour} titre={t('pieces.console.nouvelle.titre')} sousTitre={t('pieces.console.nouvelle.sous_titre')} />
      <form onSubmit={envoyer} noValidate className="grid gap-4 md:grid-cols-2">
        <div className="carte md:col-span-2">
          <label htmlFor={idAtelier} className="mb-1 block font-titre text-2xl font-semibold">
            {t('pieces.console.nouvelle.atelier')}
          </label>
          <select
            id={idAtelier}
            className="champ"
            value={vendeurId}
            aria-invalid={tente && !vendeur}
            aria-describedby={`${idAtelier}-aide`}
            onChange={(e) => choisirAtelier(e.target.value)}
          >
            <option value="">{t('pieces.console.nouvelle.choisir_atelier')}</option>
            {ateliers.donnees.map((a) => (
              <option key={a.id} value={a.id}>
                {[a.nom_atelier, t(`comptes.types.${a.type}.titre`), a.souk, a.statut !== 'verifie' ? t(`comptes.statuts.${a.statut}`) : '']
                  .filter(Boolean)
                  .join(' · ')}
              </option>
            ))}
          </select>
          <p id={`${idAtelier}-aide`} className={`mt-1 text-sm ${tente && !vendeur ? 'font-medium text-brique' : 'text-bois/75'}`}>
            {tente && !vendeur ? t('pieces.console.nouvelle.atelier_requis') : t('pieces.console.nouvelle.atelier_aide')}
          </p>
          {vendeur && vendeur.statut !== 'verifie' ? (
            <p className="mt-2 rounded-xl bg-safran/20 px-4 py-3 text-sm">{t('pieces.console.nouvelle.atelier_non_verifie')}</p>
          ) : null}
        </div>
        {vendeur ? (
          <>
            <ChampsPiece
              saisie={saisie}
              onChange={(s) => {
                creer.effacerErreur()
                setSaisie(s)
              }}
              erreurs={erreurs}
              vendeur={vendeur}
              categories={categories.donnees}
            />
            <div className="grid gap-3 md:col-span-2">
              <p className="text-sm text-bois/75">{t('pieces.console.nouvelle.photos_ensuite')}</p>
              {tente && Object.keys(lu.erreurs).length > 0 ? (
                <p role="alert" className="text-sm font-medium text-brique">
                  {t('pieces.console.fiche.a_corriger')}
                </p>
              ) : null}
              <Erreur erreur={champServeur ? null : creer.erreur} />
              <button type="submit" className="btn-principal md:justify-self-end" disabled={creer.enCours}>
                {t('pieces.console.nouvelle.creer')}
              </button>
            </div>
          </>
        ) : null}
      </form>
    </section>
  )
}
