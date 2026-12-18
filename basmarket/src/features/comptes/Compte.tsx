import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useBackend } from '../../data/backend'
import { Chargement } from '../../components/Chargement'
import { Erreur } from '../../components/Erreur'
import { LANGUES, ressources } from '../../i18n'
import { useAction } from '../../lib/useRpc'
import { Interrupteur, useInterrupteur } from '../interrupteurs/Interrupteurs'
import { BadgeStatut } from './BadgeStatut'
import { ComptesFictifs } from './ComptesFictifs'
import { formaterTelephone } from './telephone'
import { initiale, signalerCompteModifie, useCompte, type Compte as CompteT } from './useCompte'

/** Mon compte : profil, rôles, atelier éventuel, déconnexion. */
export default function Compte() {
  return (
    <Interrupteur nom="connexion" sinon="message">
      <MonCompte />
    </Interrupteur>
  )
}

function MonCompte() {
  const { t } = useTranslation()
  const backend = useBackend()
  const navigate = useNavigate()
  const { session, compte, chargement, erreur, recharger } = useCompte()
  const devenirVendeur = useInterrupteur('devenir_vendeur')

  if (!session) return <Navigate to="/connexion?retour=/compte" replace />
  if (chargement && !compte) return <Chargement />
  if (!compte) return <div className="px-4 pt-6"><Erreur erreur={erreur} onReessayer={() => void recharger()} /></div>

  const { profil, vendeur } = compte
  return (
    <section className="mx-auto max-w-md px-4 pt-6 pb-10">
      <div className="flex items-center gap-4">
        <div aria-hidden="true" className="arche flex h-24 w-[4.5rem] shrink-0 items-center justify-center bg-safran font-titre text-4xl font-semibold text-bois">
          {initiale(profil.nom_affiche)}
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-3xl">{profil.nom_affiche || t('comptes.compte.sans_nom')}</h1>
          {profil.telephone ? (
            <p dir="ltr" className="text-bois/70 rtl:text-end">{formaterTelephone(profil.telephone)}</p>
          ) : profil.email ? (
            <p dir="ltr" className="text-bois/70 rtl:text-end">{profil.email}</p>
          ) : null}
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={t('comptes.compte.roles')}>
            {profil.roles.map((r) => (
              <li key={r} className="etiquette bg-bois text-chaux">
                {t(`comptes.roles.${r}`)}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {profil.telephone ? <p className="mt-3 text-xs text-bois/75">{t('comptes.compte.telephone_prive')}</p> : null}

      <FormulaireProfil key={profil.id} compte={compte} />

      <div className="carte mt-4">
        <h2 className="text-2xl">{t('comptes.compte.mon_atelier')}</h2>
        {vendeur ? (
          <div className="mt-2 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-medium">{vendeur.nom_atelier}</p>
              <BadgeStatut statut={vendeur.statut} />
            </div>
            <Link to="/vendre" className="btn-secondaire shrink-0 px-4 py-2">
              {t('comptes.compte.voir')}
            </Link>
          </div>
        ) : (
          <div className="mt-2">
            <p className="text-bois/75">{t('comptes.compte.pas_vendeur')}</p>
            {devenirVendeur ? (
              <Link to="/vendre" className="btn-principal mt-3 w-full">
                {t('comptes.vendre.devenir')}
              </Link>
            ) : null}
          </div>
        )}
      </div>

      <div className="mt-4">
        <ComptesFictifs />
      </div>

      <button
        type="button"
        className="btn-secondaire mt-6 w-full"
        onClick={() => {
          // D'abord quitter l'écran du compte, puis déconnecter : la déconnexion
          // locale est immédiate, même sans réseau (relecture BM-02).
          navigate('/', { replace: true })
          void backend.auth.deconnecter()
        }}
      >
        {t('comptes.compte.deconnexion')}
      </button>
    </section>
  )
}

function FormulaireProfil({ compte }: { compte: CompteT }) {
  const { t, i18n } = useTranslation()
  const backend = useBackend()
  const [nom, setNom] = useState(compte.profil.nom_affiche)
  const [langue, setLangue] = useState(compte.profil.langue)
  const [enregistre, setEnregistre] = useState(false)
  const action = useAction((n: string, l: string) => backend.rpc('modifier_mon_profil', { p_nom_affiche: n, p_langue: l }))

  async function enregistrer(e: FormEvent) {
    e.preventDefault()
    setEnregistre(false)
    const r = await action.lancer(nom.trim(), langue)
    if (r === undefined) return
    setEnregistre(true)
    if (langue !== i18n.language) await i18n.changeLanguage(langue)
    signalerCompteModifie()
  }

  return (
    <form onSubmit={enregistrer} className="carte mt-6 grid gap-4">
      <h2 className="text-2xl">{t('comptes.compte.mon_profil')}</h2>
      <div>
        <label htmlFor="nom_affiche" className="mb-1 block font-medium">
          {t('comptes.compte.nom_affiche')}
        </label>
        <input id="nom_affiche" className="champ" maxLength={60} value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="name" />
      </div>
      <div>
        <label htmlFor="langue_preferee" className="mb-1 block font-medium">
          {t('comptes.compte.langue')}
        </label>
        <select id="langue_preferee" className="champ" value={langue} onChange={(e) => setLangue(e.target.value)}>
          {LANGUES.map((l) => (
            <option key={l} value={l}>
              {ressources[l]._meta.nom}
            </option>
          ))}
        </select>
      </div>
      <Erreur erreur={action.erreur} />
      {enregistre ? (
        <p role="status" className="text-sm text-zellige">
          ✓ {t('comptes.compte.enregistre')}
        </p>
      ) : null}
      <button type="submit" className="btn-principal" disabled={action.enCours}>
        {t('actions.enregistrer')}
      </button>
    </form>
  )
}
