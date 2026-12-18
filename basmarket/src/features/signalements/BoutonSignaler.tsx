import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useBackend, useSession } from '../../data/backend'
import { Erreur } from '../../components/Erreur'
import { Frise } from '../../components/Frise'
import { Zellige } from '../../components/Zellige'
import { useAction } from '../../lib/useRpc'
import { Interrupteur } from '../interrupteurs/Interrupteurs'
import {
  DETAILS_MAX,
  MOTIFS_PAR_CIBLE,
  detailsObligatoires,
  precisionSuffisante,
  type CibleSignalement,
  type MotifSignalement,
} from './motifs'

export interface BoutonSignalerProps {
  /** Ce qui est signalé : un atelier (BM-03), une pièce (BM-04), un avis ou une réponse (BM-12). */
  cibleType: CibleSignalement
  cibleId: string
  /** Nom de la cible, rappelé dans la fenêtre (« Signaler Dinanderie Benjelloun »). */
  libelle?: string
  /** Lien discret (sous une fiche) plutôt que bouton. */
  discret?: boolean
}

/**
 * Bouton « Signaler », réutilisable par tous les écrans publics (BM-04 et suivantes) :
 *
 *   <BoutonSignaler cibleType="piece" cibleId={piece.id} libelle={piece.titre} />
 *
 * Derrière l'interrupteur `signaler` (R10). Un visiteur est invité à se connecter.
 * La fonction SQL `signaler` contrôle tout : cible visible, pas soi-même, un
 * signalement ouvert par cible et par personne, plafond par jour (réglage
 * `signalements_par_jour_max`).
 */
export function BoutonSignaler(props: BoutonSignalerProps) {
  return (
    <Interrupteur nom="signaler">
      <Signaler {...props} />
    </Interrupteur>
  )
}

function Signaler({ discret = false, ...cible }: BoutonSignalerProps) {
  const { t } = useTranslation()
  const [ouvert, setOuvert] = useState(false)
  const bouton = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button
        ref={bouton}
        type="button"
        aria-haspopup="dialog"
        data-testid="bouton-signaler"
        onClick={() => setOuvert(true)}
        className={
          discret
            ? 'inline-flex items-center gap-1.5 rounded-lg px-2 text-sm text-bois/75 underline-offset-4 hover:text-brique hover:underline'
            : 'btn-secondaire px-4 py-2 text-sm'
        }
      >
        <span aria-hidden="true">🚩</span>
        {t('console.signaler.bouton')}
      </button>
      {ouvert ? (
        <Fenetre
          {...cible}
          onFermer={() => {
            setOuvert(false)
            bouton.current?.focus()
          }}
        />
      ) : null}
    </>
  )
}

/**
 * Fenêtre native (<dialog> ouverte par showModal) : le navigateur garde le
 * focus dedans, la ferme avec Échap et rend le reste de la page inerte.
 * jsdom (tests) n'a pas showModal : on l'ouvre alors avec l'attribut `open`.
 */
function Fenetre({ cibleType, cibleId, libelle, onFermer }: Omit<BoutonSignalerProps, 'discret'> & { onFermer: () => void }) {
  const { t } = useTranslation()
  const backend = useBackend()
  const session = useSession()
  const { pathname, search } = useLocation()
  const idTitre = useId()
  const idDetails = useId()
  const idAide = useId()
  const dialogue = useRef<HTMLDialogElement>(null)
  const premier = useRef<HTMLElement | null>(null)
  const [motif, setMotif] = useState<MotifSignalement | null>(null)
  const [details, setDetails] = useState('')
  const [envoye, setEnvoye] = useState(false)
  const action = useAction((m: MotifSignalement, d: string) =>
    backend.rpc('signaler', { p_cible_type: cibleType, p_cible_id: cibleId, p_motif: m, p_details: d }),
  )
  const motifs: readonly MotifSignalement[] = MOTIFS_PAR_CIBLE[cibleType]
  const precisionObligatoire = detailsObligatoires(motif)
  // « autre » : au moins une lettre ou un chiffre (« ... » n'explique rien), comme le serveur.
  const precisionManquante = precisionObligatoire && !precisionSuffisante(details)
  // Pas de garde de type ici : TypeScript croit que showModal existe toujours.
  const natif = (d: HTMLDialogElement | null) => typeof d?.showModal === 'function'

  useEffect(() => {
    const d = dialogue.current
    if (!d) return
    if (natif(d)) {
      if (!d.open) d.showModal()
    } else {
      d.setAttribute('open', '')
    }
    premier.current?.focus()
    // Pas de nettoyage : retirer la fenêtre du document la sort aussi de la couche modale.
  }, [])

  // Après l'envoi, le contenu change : le focus va sur le bouton « Fermer ».
  useEffect(() => {
    if (envoye) premier.current?.focus()
  }, [envoye])

  function fermer() {
    const d = dialogue.current
    if (d && natif(d) && d.open) d.close() // déclenche l'événement close, donc onFermer
    else onFermer()
  }

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    if (!motif || precisionManquante) return
    const r = await action.lancer(motif, details.trim())
    if (r !== undefined) setEnvoye(true)
  }

  return (
    <dialog
      ref={dialogue}
      aria-labelledby={idTitre}
      data-testid="fenetre-signaler"
      onClose={onFermer}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !natif(dialogue.current)) onFermer()
      }}
      onClick={(e) => {
        // Un clic sur le voile, en dehors du contenu, ferme la fenêtre.
        if (e.target === dialogue.current) fermer()
      }}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-chaux p-0 text-bois shadow-xl backdrop:bg-bois/60 sm:mb-auto sm:rounded-3xl"
    >
      {/* Décor sobre (docs/charte-zellige.md) : la bande de chevrons, au bord de la fenêtre. */}
      <Frise motif="chevrons" />
      <div className="p-5">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 id={idTitre} className="text-2xl break-words">
            {libelle ? t('console.signaler.titre_cible', { cible: libelle }) : t('console.signaler.titre')}
          </h2>
          {/* Après l'envoi, le grand bouton « Fermer » suffit. */}
          {!envoye ? (
            <button
              type="button"
              onClick={fermer}
              aria-label={t('actions.fermer')}
              className="-me-2 flex w-11 shrink-0 items-center justify-center rounded-lg text-2xl text-bois/75 hover:bg-bois/5"
            >
              <span aria-hidden="true">×</span>
            </button>
          ) : null}
        </div>

        {!session ? (
          <div className="grid gap-3">
            <p className="text-bois/80">{t('console.signaler.connexion')}</p>
            <Link
              ref={(el) => {
                premier.current = el
              }}
              to={`/connexion?retour=${encodeURIComponent(pathname + search)}`}
              className="btn-principal"
            >
              {t('console.signaler.se_connecter')}
            </Link>
          </div>
        ) : envoye ? (
          <div role="status" className="grid gap-3 text-center">
            {/* La colombe posée sur la table de chaux d'un médaillon, comme un état vide. */}
            <div className="relative mx-auto grid h-24 w-24 place-items-center">
              <Zellige motif="medaillon-table" className="absolute inset-0" />
              <span aria-hidden="true" className="relative text-[1.625rem] leading-none">
                🕊️
              </span>
            </div>
            <p className="text-lg font-medium">{t('console.signaler.merci')}</p>
            <p className="text-bois/80">{t('console.signaler.suite')}</p>
            <button
              ref={(el) => {
                premier.current = el
              }}
              type="button"
              className="btn-principal"
              onClick={fermer}
            >
              {t('actions.fermer')}
            </button>
          </div>
        ) : (
          <form onSubmit={envoyer} className="grid gap-4" noValidate>
            <fieldset>
              <legend className="mb-2 font-medium">{t('console.signaler.pourquoi')}</legend>
              <div className="grid gap-2">
                {motifs.map((m, i) => (
                  <label
                    key={m}
                    className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 ring-2 transition has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-safran ${
                      motif === m ? 'bg-white ring-brique' : 'bg-white/60 ring-bois/10 hover:bg-white'
                    }`}
                  >
                    <input
                      ref={
                        i === 0
                          ? (el) => {
                              premier.current = el
                            }
                          : undefined
                      }
                      type="radio"
                      name="motif"
                      value={m}
                      checked={motif === m}
                      onChange={() => {
                        setMotif(m)
                        action.effacerErreur()
                      }}
                      className="h-5 w-5 shrink-0 accent-brique focus-visible:outline-none"
                    />
                    <span>{t(`console.signaler.motifs.${m}`)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <label htmlFor={idDetails} className="mb-1 block font-medium">
                {precisionObligatoire ? t('console.signaler.details_obligatoires') : t('console.signaler.details')}
              </label>
              <textarea
                dir="auto"
                id={idDetails}
                className="champ min-h-[5.5rem]"
                maxLength={DETAILS_MAX}
                aria-describedby={idAide}
                aria-required={precisionObligatoire}
                aria-invalid={precisionManquante && details.trim() !== ''}
                value={details}
                onChange={(e) => {
                  setDetails(e.target.value)
                  action.effacerErreur()
                }}
              />
              <p id={idAide} className="mt-1 text-sm text-bois/75">
                {precisionManquante && details.trim() !== '' ? (
                  <span data-testid="precision-manquante" className="block font-medium text-brique">
                    {t('erreurs.details_requis')}
                  </span>
                ) : null}
                {t('console.signaler.confidentiel')}
              </p>
            </div>
            <Erreur erreur={action.erreur} />
            <button
              type="submit"
              className="btn-danger"
              disabled={!motif || action.enCours || precisionManquante}
            >
              {action.enCours ? t('console.signaler.envoi') : t('console.signaler.envoyer')}
            </button>
          </form>
        )}
      </div>
    </dialog>
  )
}
