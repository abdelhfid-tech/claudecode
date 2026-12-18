import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useBackend } from '../../data/backend'
import { Chargement } from '../../components/Chargement'
import { Erreur } from '../../components/Erreur'
import { EtatVide } from '../../components/EtatVide'
import { useAction, useRpc } from '../../lib/useRpc'
import type { StatutSignalement } from '../signalements/motifs'
import { EnTetePage, Puces } from './commun'
import { useConsole } from './contexte'
import { LIGNES_MAX, MOTIF_MIN, depuis, formaterDate, lettresEtChiffres } from './format'
import type { SignalementConsole } from './types'

const FILTRES = ['ouvert', 'retenu', 'rejete', 'tous'] as const
type Filtre = (typeof FILTRES)[number]

const TONS: Record<StatutSignalement, string> = {
  ouvert: 'bg-brique text-chaux',
  retenu: 'bg-zellige text-chaux',
  rejete: 'bg-bois/10 text-bois',
}

/** File des signalements : les ouverts du plus ancien au plus récent ; décision ou retrait en un geste. */
export default function Signalements() {
  const { t } = useTranslation()
  const { tableau, rafraichirTableau } = useConsole()
  const [params, setParams] = useSearchParams()
  const brut = params.get('statut') ?? ''
  const filtre: Filtre = (FILTRES as readonly string[]).includes(brut) ? (brut as Filtre) : 'ouvert'
  const { donnees, erreur, chargement, recharger } = useRpc<SignalementConsole[]>(
    'console_lister_signalements',
    { p_statut: filtre === 'tous' ? null : filtre, p_limite: LIGNES_MAX },
    { cache: false },
  )
  return (
    <section>
      <EnTetePage titre={t('console.signalements.titre')} sousTitre={t('console.signalements.sous_titre')} />
      <Puces
        options={FILTRES}
        valeur={filtre}
        onChange={(f) => setParams(f === 'ouvert' ? {} : { statut: f }, { replace: true })}
        etiquette={t('console.signalements.filtrer')}
        libelle={(f) => t(`console.signalements.filtres.${f}`)}
        compte={(f) => (f === 'ouvert' ? tableau?.signalements.ouverts : undefined)}
      />
      {erreur ? <Erreur erreur={erreur} onReessayer={() => void recharger()} /> : null}
      {!donnees && chargement ? <Chargement /> : null}
      {donnees && donnees.length >= LIGNES_MAX ? (
        <p data-testid="liste-tronquee" className="mb-2 text-sm font-medium text-brique">
          {t('console.liste_tronquee', { n: LIGNES_MAX })}
        </p>
      ) : null}
      {donnees && donnees.length === 0 ? (
        <EtatVide icone="🕊️" titre={filtre === 'ouvert' ? t('console.signalements.vide_ouverts') : t('console.signalements.vide')} />
      ) : null}
      <ul className={`grid gap-3 ${chargement && donnees ? 'opacity-60' : ''}`}>
        {donnees?.map((s) => (
          <CarteSignalement
            key={s.id}
            signalement={s}
            onFait={() => {
              void recharger()
              rafraichirTableau()
            }}
          />
        ))}
      </ul>
    </section>
  )
}

type Choix = 'retirer' | 'retenu' | 'rejete'

/** Un signalement et, s'il est ouvert, ses trois décisions. Réutilisé dans la fiche vendeur. */
export function CarteSignalement({ signalement: s, onFait, sansLienCible = false }: {
  signalement: SignalementConsole
  onFait: () => void
  sansLienCible?: boolean
}) {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const nomCible = s.cible_libelle ?? t('console.signalements.cible_disparue')
  return (
    <li data-testid="signalement" data-statut={s.statut} className="carte">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-bois/75 uppercase">{t(`console.signalements.cibles.${s.cible_type}`)}</p>
          <p className="text-lg font-semibold break-words">
            {s.cible_type === 'vendeur' && !sansLienCible && s.cible_libelle ? (
              <Link
                to={`/console/vendeurs/${s.cible_id}`}
                className="-my-3 inline-block py-3 underline decoration-bois/30 underline-offset-4 hover:decoration-bois"
              >
                {nomCible}
              </Link>
            ) : (
              nomCible
            )}
          </p>
        </div>
        <span className={`etiquette ${TONS[s.statut]}`}>{t(`console.signalements.statuts.${s.statut}`)}</span>
      </div>
      <p className="mt-2">
        <span className="etiquette bg-safran/25 text-bois">{t(`console.signaler.motifs.${s.motif}`, { defaultValue: s.motif })}</span>
      </p>
      {s.details ? (
        <blockquote dir="auto" className="mt-2 border-s-4 border-bois/15 ps-3 text-start break-words whitespace-pre-line text-bois/85">
          {s.details}
        </blockquote>
      ) : null}
      <p className="mt-2 text-sm text-bois/75">
        {t('console.signalements.par', {
          nom: s.auteur_id === null ? t('console.signalements.compte_supprime') : s.auteur_nom || t('console.sans_nom'),
        })}
        {' · '}
        <time dateTime={s.cree_le} title={formaterDate(s.cree_le, L)}>
          {depuis(s.cree_le, L)}
        </time>
      </p>
      {s.statut === 'ouvert' && s.autres_ouverts > 0 ? (
        <p className="mt-1 text-sm font-medium text-brique">{t('console.signalements.autres', { n: s.autres_ouverts })}</p>
      ) : null}

      {s.statut === 'ouvert' && s.sur_moi ? (
        <p data-testid="signalement-sur-moi" className="mt-3 border-t border-bois/10 pt-3 text-sm font-medium text-bois/80">
          {t('erreurs.decision_sur_soi_interdite')}
        </p>
      ) : s.statut === 'ouvert' && (s.par_moi || s.cible_signalee_par_moi) ? (
        <p data-testid="signalement-par-moi" className="mt-3 border-t border-bois/10 pt-3 text-sm font-medium text-bois/80">
          {t('erreurs.decision_sur_son_signalement_interdite')}
        </p>
      ) : s.statut === 'ouvert' ? (
        <Decisions signalement={s} onFait={onFait} />
      ) : (
        <div className="mt-3 border-t border-bois/10 pt-3 text-sm">
          <p>
            <span className="font-medium">
              {t('console.signalements.decide_par', { nom: s.decide_par_nom || t('console.sans_nom') })}
            </span>
            {s.decide_le ? (
              <>
                {' · '}
                <time dateTime={s.decide_le} title={formaterDate(s.decide_le, L)}>
                  {depuis(s.decide_le, L)}
                </time>
              </>
            ) : null}
            {s.cible_retiree ? (
              <span className="etiquette ms-2 bg-brique/10 text-brique">{t(`console.signalements.retiree.${s.cible_type}`)}</span>
            ) : null}
          </p>
          {s.decision ? (
            <p className="mt-1 break-words text-bois/80">
              <span className="text-bois/75">
                {s.cible_retiree ? t('console.signalements.motif_retrait') : t('console.signalements.note_interne')}
              </span>{' '}
              <bdi>{s.decision}</bdi>
            </p>
          ) : null}
        </div>
      )}
    </li>
  )
}

/** Retirer la cible (motif obligatoire, montré à son propriétaire), retenir sans retrait, ou classer sans suite. */
function Decisions({ signalement: s, onFait }: { signalement: SignalementConsole; onFait: () => void }) {
  const { t } = useTranslation()
  const backend = useBackend()
  const idTexte = useId()
  const idAide = useId()
  const [choix, setChoix] = useState<Choix | null>(null)
  const [texte, setTexte] = useState('')
  const champ = useRef<HTMLTextAreaElement>(null)
  const boutons = useRef<Partial<Record<Choix, HTMLButtonElement | null>>>({})
  const action = useAction(async (c: Choix, valeur: string) => {
    if (c === 'retirer') return backend.rpc('retirer_cible_signalee', { p_signalement_id: s.id, p_motif: valeur })
    return backend.rpc('decider_signalement', { p_signalement_id: s.id, p_decision: c, p_note: valeur || null })
  })

  useEffect(() => {
    if (choix) champ.current?.focus()
  }, [choix])

  function annuler() {
    const c = choix
    setChoix(null)
    setTexte('')
    action.effacerErreur()
    if (c) boutons.current[c]?.focus()
  }

  // Le motif d'un retrait est montré au propriétaire de la cible : 5 lettres ou chiffres au moins.
  const motifManquant = choix === 'retirer' && lettresEtChiffres(texte) < MOTIF_MIN
  const motifCourt = motifManquant && texte.trim() !== ''

  async function confirmer(e: FormEvent) {
    e.preventDefault()
    if (!choix || motifManquant) return
    const r = await action.lancer(choix, texte.trim())
    if (r !== undefined) onFait()
  }

  // Trois choix de même poids : aucun n'est mis en avant tant que rien n'est choisi
  // (relecture : un grand bouton rouge en tête poussait au retrait). La couleur du
  // danger n'apparaît que sur le bouton qui confirme un retrait.
  const options: { c: Choix; libelle: string; classe: string }[] = [
    { c: 'rejete', libelle: t('console.signalements.classer'), classe: 'btn-secondaire' },
    { c: 'retenu', libelle: t('console.signalements.retenir'), classe: 'btn-secondaire' },
    { c: 'retirer', libelle: t(`console.signalements.retirer.${s.cible_type}`), classe: 'btn-secondaire text-brique' },
  ]

  return (
    <div className="mt-3 border-t border-bois/10 pt-3">
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map((o) => (
          <button
            key={o.c}
            ref={(el) => {
              boutons.current[o.c] = el
            }}
            type="button"
            aria-expanded={choix === o.c}
            className={`${o.classe} px-3 text-sm ${choix === o.c ? 'ring-2 ring-bois ring-offset-2 ring-offset-white' : ''}`}
            onClick={() => {
              setChoix(o.c)
              action.effacerErreur()
            }}
          >
            {o.libelle}
          </button>
        ))}
      </div>
      {choix ? (
        <form onSubmit={confirmer} className="mt-3 grid gap-2 rounded-xl bg-chaux/70 p-3 ring-1 ring-bois/10" noValidate>
          <label htmlFor={idTexte} className="font-medium">
            {choix === 'retirer' ? t('console.signalements.motif_retrait_obligatoire') : t('console.signalements.note_facultative')}
          </label>
          <textarea
            dir="auto"
            ref={champ}
            id={idTexte}
            className="champ min-h-[4.5rem]"
            maxLength={500}
            value={texte}
            aria-required={choix === 'retirer'}
            aria-invalid={motifCourt}
            aria-describedby={idAide}
            placeholder={choix === 'retirer' ? t('console.signalements.motif_retrait_exemple') : ''}
            onChange={(e) => {
              action.effacerErreur()
              setTexte(e.target.value)
            }}
          />
          <p id={idAide} className="text-sm text-bois/75">
            {choix === 'retirer'
              ? t(`console.signalements.aide_retrait.${s.cible_type}`)
              : choix === 'retenu'
                ? t('console.signalements.aide_retenu')
                : t('console.signalements.aide_rejete')}
            {motifCourt ? <span className="block font-medium text-brique">{t('erreurs.motif_trop_court')}</span> : null}
          </p>
          <Erreur erreur={action.erreur} />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className={choix === 'retirer' ? 'btn-danger' : 'btn-principal'}
              disabled={action.enCours || motifManquant}
            >
              {t(`console.signalements.confirmer.${choix}`)}
            </button>
            <button type="button" className="btn-secondaire" onClick={annuler}>
              {t('actions.annuler')}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  )
}
