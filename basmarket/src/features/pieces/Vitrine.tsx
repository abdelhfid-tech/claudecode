import { useEffect, useId, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useBackend } from '../../data/backend'
import { ErreurMetier } from '../../data/types'
import { Erreur } from '../../components/Erreur'
import { EtatVide } from '../../components/EtatVide'
import { useRpc } from '../../lib/useRpc'
import { nomCategorie } from '../console/format'
import { useValeurDifferee } from '../console/useValeurDifferee'
import { CarteFantome, CartePiece } from './CartePiece'
import { nomSouk } from './format'
import { useAdressesPhotos } from './usePhotos'
import type { CartePiece as Carte, ListeVitrine } from './types'

/** Pièces par page : deux colonnes de douze sur un téléphone. */
export const PAR_PAGE = 24

/** Puces de filtre : une seule active ; elles défilent sur un téléphone. */
function Puces({ etiquette, options, valeur, onChange }: {
  etiquette: string
  options: { valeur: string; libelle: string; nombre?: number }[]
  valeur: string
  onChange: (v: string) => void
}) {
  return (
    <div role="group" aria-label={etiquette} className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]">
      {options.map((o) => {
        const actif = o.valeur === valeur
        return (
          <button
            key={o.valeur}
            type="button"
            aria-pressed={actif}
            onClick={() => onChange(o.valeur)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium ring-1 transition ${
              actif ? 'bg-bois text-chaux ring-bois' : 'bg-white/70 text-bois ring-bois/15 hover:bg-white'
            }`}
          >
            <bdi>{o.libelle}</bdi>
            {o.nombre !== undefined ? (
              <span className={`min-w-5 rounded-full px-1.5 text-xs leading-5 ${actif ? 'bg-chaux/20' : 'bg-bois/10'}`}>{o.nombre}</span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

/**
 * La vitrine de la Médina : recherche (accents, majuscules et arabe sans effet), filtres
 * par catégorie et par souk, pièces dans des arches, par pages de 24. Les filtres sont
 * dans l'adresse : on peut la partager, et le retour arrière les garde.
 */
export function Vitrine() {
  const { t, i18n } = useTranslation()
  const L = i18n.language
  const backend = useBackend()
  const idRecherche = useId()
  const [params, setParams] = useSearchParams()
  const categorie = params.get('categorie') ?? ''
  const souk = params.get('souk') ?? ''
  const [saisie, setSaisie] = useState(() => params.get('q') ?? '')
  const recherche = useValeurDifferee(saisie.trim(), 300)

  // La recherche suit la saisie (après une courte pause), dans l'adresse aussi.
  useEffect(() => {
    const actuelle = params.get('q') ?? ''
    if (actuelle === recherche) return
    const p = new URLSearchParams(params)
    if (recherche) p.set('q', recherche)
    else p.delete('q')
    setParams(p, { replace: true })
  }, [recherche, params, setParams])

  const filtres = { langue: L, categorie: categorie || null, souk: souk || null, recherche: recherche || null, limite: PAR_PAGE }
  const { donnees, chargement, erreur, recharger } = useRpc<ListeVitrine>('vitrine_lister', { p_filtres: filtres })
  const cleFiltres = JSON.stringify(filtres)

  // Pages suivantes (« Voir plus »), remises à zéro quand les filtres changent.
  const [suite, setSuite] = useState<{ cle: string; pieces: Carte[]; suivant: string | null }>({ cle: '', pieces: [], suivant: null })
  const [chargeSuite, setChargeSuite] = useState(false)
  const [erreurSuite, setErreurSuite] = useState<ErreurMetier | null>(null)
  const suiteValide = suite.cle === cleFiltres
  const pieces = [...(donnees?.pieces ?? []), ...(suiteValide ? suite.pieces : [])]
  const suivant = suiteValide && suite.pieces.length > 0 ? suite.suivant : (donnees?.suivant ?? null)

  async function voirPlus() {
    if (!suivant || chargeSuite) return
    setChargeSuite(true)
    setErreurSuite(null)
    try {
      const r = await backend.rpc<ListeVitrine>('vitrine_lister', { p_filtres: { ...filtres, apres: suivant } })
      setSuite((s) => ({
        cle: cleFiltres,
        pieces: [...(s.cle === cleFiltres ? s.pieces : []), ...r.pieces.filter((p) => !pieces.some((x) => x.id === p.id))],
        suivant: r.suivant,
      }))
    } catch (e) {
      setErreurSuite(e instanceof ErreurMetier ? e : new ErreurMetier('erreur_inconnue'))
    } finally {
      setChargeSuite(false)
    }
  }

  const adresses = useAdressesPhotos(pieces.map((p) => p.photo?.optimisee))

  function filtrer(cle: 'categorie' | 'souk', valeur: string) {
    const p = new URLSearchParams(params)
    if (valeur) p.set(cle, valeur)
    else p.delete(cle)
    setParams(p, { replace: true })
  }

  function toutVoir() {
    setSaisie('')
    setParams({}, { replace: true })
  }

  const filtre = Boolean(categorie || souk || recherche)
  const categories = donnees?.categories ?? []
  const souks = donnees?.souks ?? []

  return (
    <div className="grid gap-3">
      <div role="search">
        <label htmlFor={idRecherche} className="mb-1 block text-sm font-medium">
          {t('pieces.vitrine.rechercher')}
        </label>
        <div className="relative">
          <span aria-hidden="true" className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-bois/60">
            ⌕
          </span>
          <input
            id={idRecherche}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={100}
            dir="auto"
            className="champ ps-10"
            placeholder={t('pieces.vitrine.rechercher_exemple')}
            value={saisie}
            onChange={(e) => setSaisie(e.target.value)}
          />
        </div>
      </div>

      {categories.length > 0 || categorie ? (
        <Puces
          etiquette={t('pieces.vitrine.par_categorie')}
          valeur={categorie}
          onChange={(v) => filtrer('categorie', v)}
          options={[
            { valeur: '', libelle: t('pieces.vitrine.toutes_categories') },
            ...categories.map((c) => ({ valeur: c.code, libelle: nomCategorie(c, L) || c.code, nombre: c.nombre })),
          ]}
        />
      ) : null}
      {souks.length > 1 || souk ? (
        <Puces
          etiquette={t('pieces.vitrine.par_souk')}
          valeur={souk}
          onChange={(v) => filtrer('souk', v)}
          options={[
            { valeur: '', libelle: t('pieces.vitrine.tous_souks') },
            ...souks.map((s) => ({ valeur: s.souk, libelle: nomSouk(s.souk, L), nombre: s.nombre })),
          ]}
        />
      ) : null}

      {erreur && !donnees ? <Erreur erreur={erreur} onReessayer={() => void recharger()} /> : null}

      {donnees ? (
        <p className="text-sm text-bois/75" aria-live="polite" data-testid="resultats-vitrine">
          {filtre ? t('pieces.vitrine.trouvees', { n: donnees.total }) : t('pieces.vitrine.en_vitrine', { n: donnees.total })}
        </p>
      ) : null}

      {!donnees && chargement ? (
        <ul aria-busy="true" aria-label={t('app.chargement')} className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <CarteFantome key={i} />
          ))}
        </ul>
      ) : null}

      {donnees && pieces.length === 0 ? (
        <EtatVide icone="🏺" titre={filtre ? t('pieces.vitrine.aucune') : t('pages.medina.vide')}>
          {filtre ? (
            <button type="button" className="btn-secondaire" onClick={toutVoir}>
              {t('pieces.vitrine.tout_voir')}
            </button>
          ) : null}
        </EtatVide>
      ) : null}

      {pieces.length > 0 ? (
        <ul
          data-testid="grille-vitrine"
          className={`grid grid-cols-2 gap-x-3 gap-y-5 transition-opacity sm:grid-cols-3 ${chargement ? 'opacity-70' : ''}`}
        >
          {pieces.map((p, i) => (
            <CartePiece key={p.id} piece={p} adresse={p.photo ? adresses[p.photo.optimisee] : undefined} prioritaire={i < 4} />
          ))}
        </ul>
      ) : null}

      <Erreur erreur={erreurSuite} onReessayer={() => void voirPlus()} />
      {suivant ? (
        <button type="button" className="btn-secondaire mx-auto mt-2 w-full max-w-xs" onClick={() => void voirPlus()} disabled={chargeSuite}>
          {chargeSuite ? t('app.chargement') : t('pieces.vitrine.voir_plus')}
        </button>
      ) : null}
    </div>
  )
}
