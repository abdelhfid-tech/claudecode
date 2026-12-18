import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useBackend } from '../../data/backend'
import { ErreurMetier } from '../../data/types'
import { Erreur } from '../../components/Erreur'
import { useAction } from '../../lib/useRpc'
import { ICONES_TYPE, METIERS, MODES_VENTE, SOUKS_FES, TYPES_VENDEUR, type ModeVente, type TypeVendeur } from './reperes'
import { signalerCompteModifie, type Compte, type DemandeVendeur, type Vendeur } from './useCompte'
import { champTexteInvalide, erreurDemande } from './validation'

const AUTRE = '__autre__'

/** Champ concerné par chaque erreur de la demande (étape 1 ou 2), pour le signaler et y ramener le focus. */
const CHAMP_ERREUR: Record<string, { champ: string; etape: 1 | 2 }> = {
  type_vendeur_invalide: { champ: 'type', etape: 1 },
  nom_atelier_invalide: { champ: 'nom_atelier', etape: 2 },
  metier_requis: { champ: 'metier', etape: 2 },
  souk_requis: { champ: 'souk', etape: 2 },
  mode_vente_invalide: { champ: 'modes', etape: 2 },
  mode_vente_interdit_particulier: { champ: 'modes', etape: 2 },
  texte_invalide: { champ: 'nom_atelier', etape: 2 },
  texte_trop_long: { champ: 'nom_atelier', etape: 2 },
}

/** Panne réseau : on ne sait pas si la demande est arrivée. */
function reponseIncertaine(e: unknown) {
  return !(e instanceof ErreurMetier) || e.code === 'hors_connexion' || e.code === 'erreur_inconnue'
}

/** Parcours « Devenir vendeur » en trois temps : type, atelier, vérification. */
export function FormulaireVendeur({ existant, onFini }: { existant?: Vendeur | null; onFini: () => void }) {
  const { t } = useTranslation()
  const backend = useBackend()
  const idTitre = useId()
  const [etape, setEtape] = useState<1 | 2 | 3>(existant ? 2 : 1)
  const [d, setD] = useState<DemandeVendeur>(() => ({
    type: existant?.type ?? ('' as TypeVendeur),
    nom_atelier: existant?.nom_atelier ?? '',
    metier: existant?.metier ?? '',
    souk: existant?.souk ?? '',
    modes_vente: existant?.modes_vente ?? ['en_stock'],
  }))
  const [soukLibre, setSoukLibre] = useState(() => Boolean(existant?.souk) && !(SOUKS_FES as readonly string[]).includes(existant!.souk))
  const [erreurLocale, setErreurLocale] = useState<ErreurMetier | null>(null)
  const idErreur = useId()
  const envoi = useAction(async (demande: DemandeVendeur) => {
    try {
      return await backend.rpc(existant ? 'modifier_ma_demande_vendeur' : 'demander_a_devenir_vendeur', { p_demande: { ...demande } })
    } catch (e) {
      if (!existant && e instanceof ErreurMetier && e.code === 'demande_deja_faite') {
        // La demande est déjà en base (réponse perdue, double envoi) : on montre le suivi.
        return true
      }
      if (!existant && reponseIncertaine(e)) {
        // Réponse perdue : la demande est peut-être arrivée. On vérifie avant d'inviter à réessayer.
        const compte = await backend.rpc<Compte | null>('mon_compte').catch(() => null)
        if (compte?.vendeur) return compte.vendeur
      }
      const champ = e instanceof ErreurMetier ? CHAMP_ERREUR[e.code] : undefined
      if (champ) {
        setEtape(champ.etape)
        signalerChamp(e as ErreurMetier)
        return undefined
      }
      throw e
    }
  })
  /** Champ à signaler : pour un caractère refusé, celui qui le contient. */
  const champDe = (code: string) => (code === 'texte_invalide' ? (champTexteInvalide(d) ?? 'nom_atelier') : CHAMP_ERREUR[code]?.champ)
  const champEnErreur = erreurLocale ? champDe(erreurLocale.code) : undefined
  /** Propriétés d'accessibilité d'un champ : en erreur, il est marqué et décrit par le message. */
  const aria = (champ: string) =>
    champEnErreur === champ ? { 'aria-invalid': true as const, 'aria-describedby': idErreur } : {}

  function signalerChamp(e: ErreurMetier) {
    setErreurLocale(e)
    const cible = champDe(e.code)
    setTimeout(() => {
      const id = cible === 'type' ? `${idErreur}-type` : cible === 'modes' ? `${idErreur}-modes` : cible === 'souk' && soukLibre ? 'souk_libre' : cible
      const el = id ? document.getElementById(id) : null
      ;(el?.tagName === 'FIELDSET' ? el.querySelector<HTMLElement>('input') : el)?.focus()
    }, 0)
  }

  const particulier = d.type === 'particulier'

  function maj(p: Partial<DemandeVendeur>) {
    setErreurLocale(null)
    setD((x) => ({ ...x, ...p }))
  }

  function choisirType(type: TypeVendeur) {
    maj(
      type === 'particulier'
        ? { type, metier: '', souk: '', modes_vente: ['en_stock'] }
        : { type },
    )
  }

  function basculerMode(m: ModeVente) {
    maj({ modes_vente: d.modes_vente.includes(m) ? d.modes_vente.filter((x) => x !== m) : [...d.modes_vente, m] })
  }

  function suivant(e: FormEvent) {
    e.preventDefault()
    const code = erreurDemande(d, etape)
    if (code) return signalerChamp(new ErreurMetier(code))
    if (etape < 3) return setEtape((etape + 1) as 2 | 3)
    void envoi
      .lancer({ ...d, nom_atelier: d.nom_atelier.trim(), metier: d.metier.trim(), souk: d.souk.trim() })
      .then((r) => {
        if (r === undefined) return
        signalerCompteModifie()
        onFini()
      })
  }

  const titres = [t('comptes.vendre.etape_type'), t('comptes.vendre.etape_atelier'), t('comptes.vendre.etape_verifier')]

  return (
    <form onSubmit={suivant} noValidate className="grid gap-5" aria-labelledby={idTitre}>
      {/* Le titre de la page : l'accroche de « Vendre » a laissé place au formulaire. */}
      <h1 id={idTitre} className="text-3xl">
        {t('comptes.vendre.formulaire')}
      </h1>
      <ol className="flex gap-2" aria-label={t('comptes.vendre.progression')}>
        {titres.map((titre, i) => (
          <li key={titre} className="flex-1" aria-current={etape === i + 1 ? 'step' : undefined}>
            <span className={`block h-1.5 rounded-full ${i + 1 <= etape ? 'bg-zellige' : 'bg-bois/15'}`} />
            <span className={`mt-1 block text-xs ${etape === i + 1 ? 'font-semibold text-bois' : 'text-bois/75'}`}>{titre}</span>
          </li>
        ))}
      </ol>

      {etape === 1 ? (
        <fieldset id={`${idErreur}-type`} className="grid gap-3" {...aria('type')}>
          <legend className="mb-2 font-titre text-2xl font-semibold">{t('comptes.vendre.question_type')}</legend>
          {TYPES_VENDEUR.map((type) => (
            <label
              key={type}
              className={`flex cursor-pointer items-center gap-4 rounded-2xl p-4 ring-2 transition has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-safran ${
                d.type === type ? 'bg-zellige/10 ring-zellige' : 'bg-white/70 ring-bois/10 hover:ring-bois/30'
              }`}
            >
              <input type="radio" name="type" value={type} checked={d.type === type} onChange={() => choisirType(type)} className="sr-only" />
              <span aria-hidden="true" className="arche flex h-16 w-12 shrink-0 items-center justify-center bg-chaux-fonce text-2xl">
                {ICONES_TYPE[type]}
              </span>
              <span>
                <span className="block text-lg font-medium">{t(`comptes.types.${type}.titre`)}</span>
                <span className="block text-sm text-bois/70">{t(`comptes.types.${type}.description`)}</span>
              </span>
            </label>
          ))}
        </fieldset>
      ) : null}

      {etape === 2 ? (
        <div className="grid gap-4">
          <h2 className="text-2xl">{t(particulier ? 'comptes.vendre.titre_vitrine' : 'comptes.vendre.titre_atelier')}</h2>
          <div>
            <label htmlFor="nom_atelier" className="mb-1 block font-medium">
              {t(particulier ? 'comptes.vendre.nom_vitrine' : 'comptes.vendre.nom_atelier')}
            </label>
            <input
              id="nom_atelier"
              className="champ"
              maxLength={60}
              value={d.nom_atelier}
              placeholder={t(particulier ? 'comptes.vendre.exemple_vitrine' : 'comptes.vendre.exemple_atelier')}
              onChange={(e) => maj({ nom_atelier: e.target.value })}
              {...aria('nom_atelier')}
            />
          </div>
          {!particulier ? (
            <>
              <div>
                <label htmlFor="metier" className="mb-1 block font-medium">
                  {t('comptes.vendre.metier')}
                </label>
                <input
                  id="metier"
                  className="champ"
                  list="metiers-suggeres"
                  maxLength={60}
                  value={d.metier}
                  placeholder={t('comptes.metiers.dinandier')}
                  onChange={(e) => maj({ metier: e.target.value })}
                  {...aria('metier')}
                />
                <datalist id="metiers-suggeres">
                  {METIERS.map((m) => (
                    <option key={m} value={t(`comptes.metiers.${m}`)} />
                  ))}
                </datalist>
              </div>
              <div>
                <label htmlFor="souk" className="mb-1 block font-medium">
                  {t('comptes.vendre.souk')}
                </label>
                <select
                  id="souk"
                  className="champ"
                  value={soukLibre ? AUTRE : d.souk}
                  {...(soukLibre ? {} : aria('souk'))}
                  onChange={(e) => {
                    const libre = e.target.value === AUTRE
                    setSoukLibre(libre)
                    maj({ souk: libre ? '' : e.target.value })
                  }}
                >
                  <option value="">{t('comptes.vendre.choisir_souk')}</option>
                  {SOUKS_FES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                  <option value={AUTRE}>{t('comptes.vendre.autre_souk')}</option>
                </select>
                {soukLibre ? (
                  <input
                    id="souk_libre"
                    aria-label={t('comptes.vendre.souk_libre')}
                    className="champ mt-2"
                    maxLength={60}
                    {...aria('souk')}
                    value={d.souk}
                    placeholder={t('comptes.vendre.souk_libre')}
                    onChange={(e) => maj({ souk: e.target.value })}
                  />
                ) : null}
              </div>
              <fieldset id={`${idErreur}-modes`} {...aria('modes')}>
                <legend className="mb-1 font-medium">{t('comptes.vendre.modes_vente')}</legend>
                <div className="grid gap-2">
                  {MODES_VENTE.map((m) => (
                    <label key={m} className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl bg-white/70 px-3 ring-1 ring-bois/10">
                      <input type="checkbox" className="h-5 w-5 accent-zellige" checked={d.modes_vente.includes(m)} onChange={() => basculerMode(m)} />
                      <span>
                        <span className="block">{t(`comptes.modes.${m}.titre`)}</span>
                        <span className="block text-xs text-bois/75">{t(`comptes.modes.${m}.description`)}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </>
          ) : (
            <p className="rounded-xl bg-fes/10 p-3 text-sm text-fes">{t('comptes.vendre.regle_particulier')}</p>
          )}
        </div>
      ) : null}

      {etape === 3 ? (
        <div className="grid gap-4">
          <h2 className="text-2xl">{t('comptes.vendre.etape_verifier')}</h2>
          <Recapitulatif d={d} />
          <p className="rounded-xl bg-safran/15 p-3 text-sm">{t('comptes.vendre.avant_envoi')}</p>
        </div>
      ) : null}

      <Erreur erreur={erreurLocale ?? envoi.erreur} id={idErreur} />

      <div className="flex gap-3">
        {etape > 1 && !(existant && etape === 2) ? (
          <button type="button" className="btn-secondaire" onClick={() => setEtape((etape - 1) as 1 | 2)}>
            {t('actions.retour')}
          </button>
        ) : existant ? (
          <button type="button" className="btn-secondaire" onClick={onFini}>
            {t('actions.annuler')}
          </button>
        ) : null}
        <button type="submit" className="btn-principal flex-1" disabled={envoi.enCours || (etape === 1 && !d.type)}>
          {etape < 3 ? t('comptes.vendre.continuer') : existant ? t('comptes.vendre.enregistrer_demande') : t('comptes.vendre.envoyer')}
        </button>
      </div>
    </form>
  )
}

export function Recapitulatif({ d }: { d: DemandeVendeur | Vendeur }) {
  const { t } = useTranslation()
  const lignes: [string, string][] = [
    [t('comptes.vendre.type'), t(`comptes.types.${d.type}.titre`)],
    [t(d.type === 'particulier' ? 'comptes.vendre.nom_vitrine' : 'comptes.vendre.nom_atelier'), d.nom_atelier],
  ]
  if (d.type !== 'particulier') {
    lignes.push([t('comptes.vendre.metier'), d.metier], [t('comptes.vendre.souk'), d.souk])
  }
  lignes.push([t('comptes.vendre.modes_vente'), d.modes_vente.map((m) => t(`comptes.modes.${m}.titre`)).join(' · ')])
  return (
    <dl className="divide-y divide-bois/10 rounded-2xl bg-white/70 ring-1 ring-bois/10">
      {lignes.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 px-4 py-3">
          <dt className="text-sm text-bois/75">{k}</dt>
          <dd className="text-end font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  )
}
