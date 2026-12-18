import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Chargement } from '../components/Chargement'
import { EtatVide } from '../components/EtatVide'
import { Erreur } from '../components/Erreur'
import { Interrupteur, useInterrupteur } from '../features/interrupteurs/Interrupteurs'
import { FormulaireVendeur } from '../features/comptes/FormulaireVendeur'
import { SuiviDemande } from '../features/comptes/SuiviDemande'
import { useCompte } from '../features/comptes/useCompte'

/**
 * Onglet Vendre (BM-02) : devenir vendeur, puis suivre la vérification de son atelier.
 * L'interrupteur « devenir_vendeur » ouvre la demande ; le suivi d'un atelier
 * déjà demandé n'en dépend pas (convention de AGENTS.md, relecture BM-02) :
 * éteindre la fonction ne fait pas disparaître l'atelier de son vendeur.
 */
export default function Vendre() {
  return (
    <section className="mx-auto max-w-md px-4 pt-6 pb-10">
      <EspaceVendre />
    </section>
  )
}

function Bientot() {
  const { t } = useTranslation()
  return (
    <>
      <h1 className="text-3xl">{t('pages.vendre.titre')}</h1>
      <EtatVide icone="🏺" titre={t('pages.vendre.vide')} />
    </>
  )
}

function EspaceVendre() {
  const { session, compte, chargement, erreur, recharger } = useCompte()
  const [formulaire, setFormulaire] = useState(false)

  if (session && chargement && !compte) return <Chargement />
  if (session && erreur && !compte) return <Erreur erreur={erreur} onReessayer={() => void recharger()} />

  const vendeur = compte?.vendeur ?? null
  if (formulaire && session) {
    return <FormulaireVendeur existant={vendeur} onFini={() => setFormulaire(false)} />
  }
  if (vendeur) return <SuiviDemande vendeur={vendeur} onModifier={() => setFormulaire(true)} />
  return (
    <Interrupteur nom="devenir_vendeur" sinon={<Bientot />}>
      <Presentation connecte={Boolean(session)} onCommencer={() => setFormulaire(true)} />
    </Interrupteur>
  )
}

function Presentation({ connecte, onCommencer }: { connecte: boolean; onCommencer: () => void }) {
  const { t } = useTranslation()
  const connexion = useInterrupteur('connexion')
  const atouts = ['vitrine', 'livraison', 'verification'] as const
  const icones = { vitrine: '🏺', livraison: '🛵', verification: '🤝' }
  return (
    <div className="grid gap-6">
      <div className="overflow-hidden rounded-3xl bg-bois text-chaux">
        <div className="px-5 pt-6 pb-5">
          <p className="font-calli text-xl text-safran">{t('app.marhba')}</p>
          <h1 className="mt-1 text-4xl">{t('comptes.vendre.accroche')}</h1>
          <p className="mt-2 text-chaux/85">{t('comptes.vendre.sous_titre')}</p>
        </div>
        <div aria-hidden="true" className="frise" />
      </div>
      <ul className="grid gap-3">
        {atouts.map((a) => (
          <li key={a} className="carte flex items-start gap-3">
            <span aria-hidden="true" className="arche flex h-12 w-9 shrink-0 items-center justify-center bg-chaux-fonce text-xl">
              {icones[a]}
            </span>
            <span>
              <span className="block font-medium">{t(`comptes.vendre.atout_${a}_titre`)}</span>
              <span className="block text-sm text-bois/70">{t(`comptes.vendre.atout_${a}_texte`)}</span>
            </span>
          </li>
        ))}
      </ul>
      {connecte ? (
        <button type="button" className="btn-principal w-full text-lg" onClick={onCommencer}>
          {t('comptes.vendre.devenir')}
        </button>
      ) : connexion ? (
        <Link to="/connexion?retour=/vendre" className="btn-principal w-full text-lg">
          {t('comptes.vendre.se_connecter')}
        </Link>
      ) : (
        <p data-testid="connexion-bientot" className="carte border-s-4 border-safran text-center">
          {t('comptes.vendre.connexion_bientot')}
        </p>
      )}
    </div>
  )
}
