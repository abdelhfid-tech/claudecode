import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useBackend, useSession } from '../../data/backend'
import { ErreurMetier } from '../../data/types'
import { Erreur } from '../../components/Erreur'
import { Interrupteur, useInterrupteur } from '../interrupteurs/Interrupteurs'
import { ComptesFictifs } from './ComptesFictifs'
import { chiffresLatins } from '../../lib/chiffres'
import { PREFIXES, PREFIXE_DEFAUT, analyserTelephone, courrielValide, formaterTelephone, retourSur } from './telephone'

type Canal = 'telephone' | 'courriel'
/**
 * Délai avant de pouvoir redemander un code : 60 s, comme l'intervalle minimal
 * d'envoi par défaut de Supabase Auth (sms.max_frequency). Si Supabase répond
 * « trop de demandes » avec une attente plus longue, c'est elle qui s'affiche.
 */
const DELAI_RENVOI_S = 60

/**
 * Écran de connexion : téléphone et code (SMS), courriel en secours.
 * Le titre est hors de l'interrupteur : la page a son h1 dès le premier rendu,
 * avant la lecture des interrupteurs, et aussi quand la connexion est éteinte.
 */
export default function Connexion() {
  const { t } = useTranslation()
  return (
    <section className="mx-auto max-w-md px-4 pt-6 pb-10">
      <div className="flex items-end gap-4">
        <div aria-hidden="true" className="arche flex h-24 w-[4.5rem] shrink-0 items-center justify-center bg-zellige text-3xl">
          🗝️
        </div>
        <div>
          <p className="font-calli text-xl text-brique">{t('app.marhba')}</p>
          <h1 className="text-3xl">{t('comptes.connexion.titre')}</h1>
        </div>
      </div>
      <Interrupteur nom="connexion" sinon="message">
        <FormulaireConnexion />
      </Interrupteur>
    </section>
  )
}

function FormulaireConnexion() {
  const { t } = useTranslation()
  const backend = useBackend()
  const session = useSession()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const retour = retourSur(params.get('retour'))
  const courrielPermis = useInterrupteur('connexion_courriel')

  const [canal, setCanal] = useState<Canal>('telephone')
  const [prefixe, setPrefixe] = useState(PREFIXE_DEFAUT)
  const [saisie, setSaisie] = useState('')
  const [courriel, setCourriel] = useState('')
  const [destinataire, setDestinataire] = useState<string | null>(null)
  const [codeAffiche, setCodeAffiche] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState<ErreurMetier | null>(null)
  const [renvoiDans, setRenvoiDans] = useState(0)
  const idErreur = useId()
  const champ = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (renvoiDans <= 0) return
    const id = setTimeout(() => setRenvoiDans((s) => s - 1), 1000)
    return () => clearTimeout(id)
  }, [renvoiDans])

  if (session && !destinataire) return <Navigate to={retour} replace />

  /** Une erreur s'affiche sous le champ concerné, qui la décrit et reprend le focus. */
  function signaler(e: ErreurMetier) {
    setErreur(e)
    if (e.attenteS) setRenvoiDans(e.attenteS)
    setTimeout(() => champ.current?.focus(), 0)
  }

  async function executer(fn: () => Promise<void>) {
    setEnCours(true)
    setErreur(null)
    try {
      await fn()
    } catch (e) {
      signaler(e instanceof ErreurMetier ? e : new ErreurMetier('erreur_inconnue'))
    } finally {
      setEnCours(false)
    }
  }

  function demanderCode(e?: FormEvent) {
    e?.preventDefault()
    let cible: string
    if (canal === 'telephone') {
      const analyse = analyserTelephone(prefixe, saisie)
      if ('erreur' in analyse) return signaler(new ErreurMetier(analyse.erreur))
      cible = analyse.numero
    } else {
      cible = courriel.trim().toLowerCase()
      if (!courrielValide(cible)) return signaler(new ErreurMetier('courriel_invalide'))
    }
    void executer(async () => {
      const r = canal === 'telephone' ? await backend.auth.envoyerCode(cible) : await backend.auth.envoyerLienCourriel(cible)
      setDestinataire(cible)
      setCodeAffiche(r.codeAffiche)
      setCode('')
      setRenvoiDans(DELAI_RENVOI_S)
    })
  }

  function verifier(e: FormEvent) {
    e.preventDefault()
    if (!destinataire) return
    if (!/^\d{6}$/.test(code)) return signaler(new ErreurMetier('code_invalide'))
    void executer(async () => {
      if (canal === 'telephone') await backend.auth.verifierCode(destinataire, code)
      else await backend.auth.verifierCodeCourriel(destinataire, code)
      navigate(retour, { replace: true })
    })
  }

  function changerCanal(c: Canal) {
    setCanal(c)
    setDestinataire(null)
    setCodeAffiche(null)
    setErreur(null)
  }

  return (
    <>
      <p className="mt-3 text-bois/75">{t(canal === 'telephone' ? 'comptes.connexion.intro' : 'comptes.connexion.intro_courriel')}</p>

      <div className="carte mt-6">
        {!destinataire ? (
          <form onSubmit={demanderCode} noValidate className="grid gap-4">
            {canal === 'telephone' ? (
              <div>
                <label htmlFor="telephone" className="mb-1 block font-medium">
                  {t('comptes.connexion.telephone')}
                </label>
                <div className="flex gap-2" dir="ltr">
                  <select
                    aria-label={t('comptes.connexion.indicatif')}
                    value={prefixe}
                    onChange={(e) => setPrefixe(e.target.value)}
                    className="champ w-[6.5rem] shrink-0 px-2"
                  >
                    {PREFIXES.map((p) => (
                      <option key={p.indicatif} value={p.indicatif}>
                        {p.drapeau} {p.indicatif}
                      </option>
                    ))}
                  </select>
                  <input
                    id="telephone"
                    ref={champ}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    placeholder="6 12 34 56 78"
                    value={saisie}
                    onChange={(e) => setSaisie(e.target.value)}
                    aria-invalid={erreur ? true : undefined}
                    aria-describedby={erreur ? `${idErreur} aide-telephone` : 'aide-telephone'}
                    className="champ min-w-0 text-lg tracking-wide"
                  />
                </div>
                <p id="aide-telephone" className="mt-1 text-sm text-bois/75">
                  {t('comptes.connexion.aide_telephone')}
                </p>
              </div>
            ) : (
              <div>
                <label htmlFor="courriel" className="mb-1 block font-medium">
                  {t('comptes.connexion.courriel')}
                </label>
                <input
                  id="courriel"
                  ref={champ}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  dir="ltr"
                  placeholder={t('comptes.connexion.exemple_courriel')}
                  value={courriel}
                  onChange={(e) => setCourriel(e.target.value)}
                  aria-invalid={erreur ? true : undefined}
                  aria-describedby={erreur ? idErreur : undefined}
                  className="champ"
                />
              </div>
            )}
            <Erreur erreur={erreur} id={idErreur} />
            {erreur?.code === 'trop_de_demandes' && renvoiDans > 0 ? (
              // Attente donnée par Supabase (« after 42 seconds ») : affichée, sans être annoncée chaque seconde.
              <p data-testid="attente-envoi" className="text-sm text-bois/75">
                {t('comptes.connexion.renvoyer_dans', { secondes: renvoiDans })}
              </p>
            ) : null}
            <button type="submit" className="btn-principal w-full" disabled={enCours}>
              {t('comptes.connexion.recevoir_code')}
            </button>
          </form>
        ) : (
          <form onSubmit={verifier} noValidate className="grid gap-4">
            <p>
              {t('comptes.connexion.code_envoye')}{' '}
              <strong dir="ltr" className="whitespace-nowrap">
                {canal === 'telephone' ? formaterTelephone(destinataire) : destinataire}
              </strong>
              <button type="button" className="ms-1 inline-flex min-h-[44px] items-center px-2 text-sm text-fes underline" onClick={() => changerCanal(canal)}>
                {t('comptes.connexion.modifier')}
              </button>
            </p>
            {codeAffiche ? (
              <div role="status" data-testid="code-affiche" className="rounded-xl border-2 border-safran bg-safran/15 p-3">
                <p className="text-sm">{t(canal === 'telephone' ? 'comptes.connexion.code_demo' : 'comptes.connexion.code_demo_courriel')}</p>
                <p className="mt-1 flex items-center justify-between gap-2">
                  <span dir="ltr" className="font-titre text-3xl font-semibold tracking-[0.3em]">
                    {codeAffiche}
                  </span>
                  <button type="button" className="btn-secondaire px-3 py-2 text-sm" onClick={() => setCode(codeAffiche)}>
                    {t('comptes.connexion.remplir')}
                  </button>
                </p>
              </div>
            ) : null}
            <div>
              <label htmlFor="code" className="mb-1 block font-medium">
                {t('comptes.connexion.code')}
              </label>
              <input
                id="code"
                ref={champ}
                inputMode="numeric"
                autoComplete="one-time-code"
                dir="ltr"
                placeholder="••••••"
                value={code}
                // Chiffres arabes acceptés (clavier arabe) ; collé avec des espaces aussi.
                onChange={(e) => setCode(chiffresLatins(e.target.value).replace(/\D/g, '').slice(0, 6))}
                aria-invalid={erreur ? true : undefined}
                aria-describedby={erreur ? idErreur : undefined}
                className="champ text-center font-titre text-3xl tracking-[0.4em]"
              />
            </div>
            <Erreur erreur={erreur} id={idErreur} />
            <button type="submit" className="btn-principal w-full" disabled={enCours || code.length !== 6}>
              {t('comptes.connexion.se_connecter')}
            </button>
            <button type="button" className="min-h-[44px] text-sm text-fes underline disabled:text-bois/40 disabled:no-underline" disabled={renvoiDans > 0 || enCours} onClick={() => demanderCode()}>
              {renvoiDans > 0 ? t('comptes.connexion.renvoyer_dans', { secondes: renvoiDans }) : t('comptes.connexion.renvoyer')}
            </button>
          </form>
        )}
      </div>

      {courrielPermis ? (
        <p className="mt-4 text-center">
          <button type="button" className="min-h-[44px] text-fes underline" onClick={() => changerCanal(canal === 'telephone' ? 'courriel' : 'telephone')}>
            {canal === 'telephone' ? t('comptes.connexion.par_courriel') : t('comptes.connexion.par_telephone')}
          </button>
        </p>
      ) : null}

      <p className="mt-4 text-center text-xs text-bois/75">{t('comptes.connexion.donnees')}</p>

      <div className="mt-6">
        <ComptesFictifs onIncarne={() => navigate(retour, { replace: true })} />
      </div>
    </>
  )
}
