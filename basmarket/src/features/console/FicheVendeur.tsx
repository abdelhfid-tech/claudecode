import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useBackend } from '../../data/backend'
import { ErreurMetier } from '../../data/types'
import { Chargement } from '../../components/Chargement'
import { Erreur } from '../../components/Erreur'
import { useAction, useRpc } from '../../lib/useRpc'
import { ressources, LANGUES } from '../../i18n'
import { BadgeStatut } from '../comptes/BadgeStatut'
import { formaterTelephone } from '../comptes/telephone'
import type { StatutVendeur } from '../comptes/useCompte'
import { EnTetePage, LigneJournalVue, Succes } from './commun'
import { useConsole } from './contexte'
import { MOTIF_MIN, formaterDate, lettresEtChiffres } from './format'
import { CarteSignalement } from './Signalements'
import type { FicheVendeurConsole } from './types'

/** Changements de statut possibles depuis chaque statut (le premier est proposé par défaut). */
const PASSAGES: Record<StatutVendeur, StatutVendeur[]> = {
  en_attente: ['verifie', 'suspendu'],
  verifie: ['en_attente', 'suspendu'],
  suspendu: ['verifie', 'en_attente'],
}

function Info({ terme, children }: { terme: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-bois/75">{terme}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  )
}

/** Fiche d'un vendeur : décision (vérifier, suspendre avec motif), atelier, personne, signalements, historique. */
export default function FicheVendeur() {
  const { id = '' } = useParams()
  const { t, i18n } = useTranslation()
  const { rafraichirTableau } = useConsole()
  const { donnees: f, erreur, recharger } = useRpc<FicheVendeurConsole>('console_vendeur', { p_vendeur_id: id }, { cache: false })
  const [fait, setFait] = useState<StatutVendeur | null>(null)
  const retour = { vers: '/console/vendeurs', texte: t('console.vendeurs.titre') }

  if (!f && erreur) {
    return (
      <section>
        <EnTetePage retour={retour} titre={t('console.fiche.introuvable')} />
        <Erreur erreur={erreur} onReessayer={() => void recharger()} />
      </section>
    )
  }
  if (!f) return <Chargement />
  const { vendeur: v, profil: p } = f
  const L = i18n.language
  const nomLangue = (LANGUES as readonly string[]).includes(p.langue)
    ? ressources[p.langue as (typeof LANGUES)[number]]._meta.nom
    : p.langue

  const decision = (
    <ChangerStatut
      key={v.statut}
      fiche={f}
      onFait={(s) => {
        setFait(s)
        void recharger()
        rafraichirTableau()
      }}
      onPerime={() => void recharger()}
    />
  )

  return (
    <section>
      <EnTetePage
        retour={retour}
        titre={v.nom_atelier}
        sousTitre={[t(`comptes.types.${v.type}.titre`), v.metier, v.souk].filter(Boolean).join(' · ')}
        action={<BadgeStatut statut={v.statut} />}
      />

      {fait ? (
        <div className="mb-4">
          <Succes>{t('console.fiche.statut_change', { statut: t(`comptes.statuts.${fait}`) })}</Succes>
        </div>
      ) : null}

      {v.statut === 'en_attente' ? decision : null}

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="carte">
          <h2 className="text-2xl">{t('console.fiche.atelier')}</h2>
          <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
            <Info terme={t('console.fiche.modes_vente')}>
              {v.modes_vente.map((m) => t(`comptes.modes.${m}.titre`)).join(t('console.separateur_liste'))}
            </Info>
            <Info terme={t('console.fiche.demande_le')}>{formaterDate(v.cree_le, L)}</Info>
            {v.verifie_le ? <Info terme={t('console.fiche.verifie_le')}>{formaterDate(v.verifie_le, L)}</Info> : null}
            {v.motif_statut ? (
              <Info terme={v.statut === 'suspendu' ? t('console.fiche.motif_suspension') : t('console.fiche.derniere_note')}>
                <bdi data-testid="motif-statut">{v.motif_statut}</bdi>
              </Info>
            ) : null}
          </dl>
        </div>
        <div className="carte">
          <h2 className="text-2xl">{t('console.fiche.personne')}</h2>
          <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
            <Info terme={t('console.fiche.nom')}>{p.nom_affiche || t('console.sans_nom')}</Info>
            {p.telephone ? (
              <Info terme={t('console.fiche.telephone')}>
                <a className="-my-3 inline-block py-3 underline underline-offset-4" dir="ltr" href={`tel:${p.telephone}`}>
                  {formaterTelephone(p.telephone)}
                </a>
              </Info>
            ) : null}
            {p.email ? (
              <Info terme={t('console.fiche.courriel')}>
                <span dir="ltr">{p.email}</span>
              </Info>
            ) : null}
            <Info terme={t('console.fiche.langue')}>{nomLangue}</Info>
            <Info terme={t('console.fiche.roles')}>
              <span className="flex flex-wrap gap-1">
                {p.roles.map((r) => (
                  <span key={r} className="etiquette bg-bois/10 text-bois">
                    {t(`comptes.roles.${r}`)}
                  </span>
                ))}
              </span>
            </Info>
          </dl>
          <p className="mt-3 text-xs text-bois/75">{t('console.fiche.donnees_personnelles')}</p>
        </div>
      </div>

      {v.statut !== 'en_attente' ? <div className="mt-4">{decision}</div> : null}

      <div className="mt-8">
        <h2 className="mb-3 text-2xl">{t('console.fiche.signalements')}</h2>
        {f.signalements.length === 0 ? (
          <p className="carte text-bois/75">{t('console.fiche.aucun_signalement')}</p>
        ) : (
          <ul className="grid gap-3">
            {f.signalements.map((s) => (
              <CarteSignalement
                key={s.id}
                signalement={s}
                sansLienCible
                onFait={() => {
                  void recharger()
                  rafraichirTableau()
                }}
              />
            ))}
          </ul>
        )}
      </div>

      <div className="carte mt-8">
        <h2 className="text-2xl">{t('console.fiche.historique')}</h2>
        {f.journal.length === 0 ? (
          <p className="py-3 text-bois/75">{t('console.fiche.historique_vide')}</p>
        ) : (
          <ul className="divide-y divide-bois/10" data-testid="historique-vendeur">
            {f.journal.map((l) => (
              <LigneJournalVue key={l.id} ligne={l} />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

/** Vérifier, suspendre (motif obligatoire, montré au vendeur) ou remettre en attente. */
function ChangerStatut({
  fiche,
  onFait,
  onPerime,
}: {
  fiche: FicheVendeurConsole
  onFait: (s: StatutVendeur) => void
  /** La fiche a changé depuis qu'elle a été lue (relecture BM-02) : on la recharge. */
  onPerime: () => void
}) {
  const { t } = useTranslation()
  const backend = useBackend()
  const idMotif = useId()
  const idAide = useId()
  const v = fiche.vendeur
  // Une demande en attente propose « Vérifier » (l'action attendue). Sur un atelier déjà
  // vérifié ou suspendu, rien n'est choisi d'avance : la suspension, montrée au vendeur,
  // ne doit jamais être l'option déjà cochée (relecture).
  const [choix, setChoix] = useState<StatutVendeur | null>(v.statut === 'en_attente' ? 'verifie' : null)
  const [motif, setMotif] = useState('')
  const action = useAction(async (statut: StatutVendeur, m: string) => {
    try {
      // La date de modification lue est envoyée : si le vendeur a changé sa demande
      // entre-temps, la base refuse (demande_modifiee) au lieu de vérifier autre chose,
      // et la fiche est rechargée (le message reste affiché).
      return await backend.rpc('definir_statut_vendeur', {
        p_vendeur_id: v.id,
        p_statut: statut,
        p_motif: m || null,
        p_modifie_le: v.modifie_le,
      })
    } catch (e) {
      if (e instanceof ErreurMetier && e.code === 'demande_modifiee') onPerime()
      throw e
    }
  })
  const suspension = choix === 'suspendu'
  // Le motif est montré au vendeur : 5 lettres ou chiffres au moins (« ..... » ou « ok » ne lui disent rien).
  const motifManquant = suspension && lettresEtChiffres(motif) < MOTIF_MIN
  const motifCourt = motifManquant && motif.trim() !== ''

  if (fiche.est_moi) {
    return (
      <p data-testid="statut-sur-soi" className="carte border-s-4 border-safran text-bois/80">
        {t('erreurs.statut_sur_soi_interdit')}
      </p>
    )
  }

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    if (choix === null || motifManquant) return
    const r = await action.lancer(choix, motif.trim())
    if (r !== undefined) onFait(choix)
  }

  return (
    <form
      onSubmit={envoyer}
      data-testid="changer-statut"
      className={`carte grid gap-4 border-s-4 ${v.statut === 'en_attente' ? 'border-safran' : 'border-bois/20'}`}
    >
      <div>
        <h2 className="text-2xl">{v.statut === 'en_attente' ? t('console.fiche.decision_titre') : t('console.fiche.changer_statut')}</h2>
        {v.statut === 'en_attente' ? <p className="text-sm text-bois/75">{t('console.fiche.decision_aide')}</p> : null}
      </div>
      <fieldset>
        <legend className="mb-2 font-medium">{t('console.fiche.nouveau_statut')}</legend>
        <div className="flex flex-wrap gap-2">
          {PASSAGES[v.statut].map((s) => (
            <label
              key={s}
              className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-4 ring-2 transition has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-safran ${
                choix === s
                  ? s === 'suspendu'
                    ? 'bg-brique text-chaux ring-brique'
                    : 'bg-zellige text-chaux ring-zellige'
                  : 'bg-white ring-bois/15 hover:ring-bois/30'
              }`}
            >
              <input
                type="radio"
                name="statut"
                value={s}
                checked={choix === s}
                onChange={() => {
                  setChoix(s)
                  action.effacerErreur()
                }}
                className="sr-only"
              />
              <span aria-hidden="true">{s === 'verifie' ? '✓' : s === 'suspendu' ? '⛔' : '⏳'}</span>
              {t(`console.fiche.vers.${s}`)}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor={idMotif} className="mb-1 block font-medium">
          {suspension ? t('console.fiche.motif_obligatoire') : t('console.fiche.note_facultative')}
        </label>
        <textarea
          dir="auto"
          id={idMotif}
          className="champ min-h-[5rem]"
          maxLength={500}
          value={motif}
          aria-required={suspension}
          aria-invalid={motifCourt}
          aria-describedby={idAide}
          onChange={(e) => {
            action.effacerErreur()
            setMotif(e.target.value)
          }}
          placeholder={suspension ? t('console.fiche.motif_exemple') : t('console.fiche.note_exemple')}
        />
        <p id={idAide} className="mt-1 text-sm text-bois/75">
          {suspension ? t('console.fiche.motif_visible') : t('console.fiche.note_aide')}
          {motifCourt ? <span className="block font-medium text-brique">{t('erreurs.motif_trop_court')}</span> : null}
        </p>
      </div>
      <Erreur erreur={action.erreur} />
      <button
        type="submit"
        disabled={action.enCours || choix === null || motifManquant}
        className={`${suspension ? 'btn-danger' : 'btn-principal'} sm:justify-self-start`}
      >
        {choix === null ? t('console.fiche.confirmer.aucun') : t(`console.fiche.confirmer.${choix}`)}
      </button>
    </form>
  )
}
