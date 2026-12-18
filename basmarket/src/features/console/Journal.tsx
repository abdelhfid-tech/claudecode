import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useBackend } from '../../data/backend'
import { Chargement } from '../../components/Chargement'
import { Erreur } from '../../components/Erreur'
import { EtatVide } from '../../components/EtatVide'
import { useAction, useRpc } from '../../lib/useRpc'
import { EnTetePage, ListeJournal, Puces } from './commun'
import { useConsole } from './contexte'
import type { LigneJournal, PageJournal } from './types'

const FILTRES = ['tout', 'vendeur', 'signalement', 'categorie', 'interrupteur', 'reglage'] as const
type Filtre = (typeof FILTRES)[number]
// Comme annoncé dans docs/decisions.md : le journal se lit par pages de 50.
const PAR_PAGE = 50

/** Le journal : chaque action de l'équipe, du plus récent au plus ancien. Personne ne peut l'effacer. */
export default function Journal() {
  const { t } = useTranslation()
  const backend = useBackend()
  const { compte } = useConsole()
  const [params, setParams] = useSearchParams()
  const brut = params.get('type') ?? ''
  const filtre: Filtre = (FILTRES as readonly string[]).includes(brut) ? (brut as Filtre) : 'tout'
  const moi = params.get('moi') === '1'
  const p_filtre: Record<string, string> = {}
  if (filtre !== 'tout') p_filtre.cible_type = filtre
  if (moi && compte) p_filtre.auteur_id = compte.profil.id
  const cle = JSON.stringify(p_filtre)

  const premiere = useRpc<PageJournal>('console_lister_journal', { p_filtre, p_limite: PAR_PAGE, p_avant: null }, { cache: false })
  // Pages suivantes, gardées pour le filtre qui les a demandées.
  const [suite, setSuite] = useState<{ cle: string; lignes: LigneJournal[]; suivant: number | null } | null>(null)
  const suiteActive = suite?.cle === cle ? suite : null
  const lignes = premiere.donnees ? [...premiere.donnees.lignes, ...(suiteActive?.lignes ?? [])] : null
  const suivant = suiteActive ? suiteActive.suivant : (premiere.donnees?.suivant ?? null)
  const plus = useAction((avant: number) =>
    backend.rpc<PageJournal>('console_lister_journal', { p_filtre: JSON.parse(cle) as object, p_limite: PAR_PAGE, p_avant: avant }),
  )

  function changer(f: Filtre, m: boolean) {
    setSuite(null)
    const p: Record<string, string> = {}
    if (f !== 'tout') p.type = f
    if (m) p.moi = '1'
    setParams(p, { replace: true })
  }

  async function voirPlus() {
    if (suivant === null) return
    const p = await plus.lancer(suivant)
    if (p) setSuite({ cle, lignes: [...(suiteActive?.lignes ?? []), ...p.lignes], suivant: p.suivant })
  }

  return (
    <section>
      <EnTetePage titre={t('console.journal.titre')} sousTitre={t('console.journal.sous_titre')} />
      <Puces
        options={FILTRES}
        valeur={filtre}
        onChange={(f) => changer(f, moi)}
        etiquette={t('console.journal.filtrer')}
        libelle={(f) => t(`console.journal.filtres.${f}`)}
      />
      <div className="-mt-2 mb-4">
        <button
          type="button"
          aria-pressed={moi}
          onClick={() => changer(filtre, !moi)}
          className={`inline-flex items-center gap-2 rounded-full px-4 text-sm font-medium ring-1 transition ${
            moi ? 'bg-fes text-chaux ring-fes' : 'bg-white/70 text-bois ring-bois/15 hover:bg-white'
          }`}
        >
          <span aria-hidden="true">{moi ? '✓' : '👤'}</span>
          {t('console.journal.mes_actions')}
        </button>
      </div>
      <Erreur erreur={premiere.erreur} onReessayer={() => void premiere.recharger()} />
      {!lignes && premiere.chargement ? <Chargement /> : null}
      {lignes && lignes.length === 0 ? <EtatVide icone="📜" titre={t('console.journal.vide')} /> : null}
      {lignes && lignes.length > 0 ? (
        <div className={premiere.chargement ? 'opacity-60' : ''}>
          <ListeJournal lignes={lignes} idTest="journal" />
        </div>
      ) : null}
      <Erreur erreur={plus.erreur} />
      {suivant !== null && lignes && lignes.length > 0 ? (
        <div className="mt-4 text-center">
          <button type="button" className="btn-secondaire" disabled={plus.enCours} onClick={() => void voirPlus()}>
            {plus.enCours ? t('app.chargement') : t('console.journal.plus')}
          </button>
        </div>
      ) : null}
      {lignes && lignes.length > 0 && suivant === null ? (
        <p className="mt-4 text-center text-sm text-bois/75">{t('console.journal.debut')}</p>
      ) : null}
      <p className="mt-6 flex items-center justify-center gap-2 text-center text-sm text-bois/75">
        <span aria-hidden="true">🔒</span>
        {t('console.journal.inalterable')}
      </p>
    </section>
  )
}
