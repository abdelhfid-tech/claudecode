import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useBackend, useSession } from '../../data/backend'
import { Chargement } from '../../components/Chargement'
import { cleCache, ecrireCache, lireCache } from '../../lib/cacheLectures'

type Etat = Record<string, boolean>

interface Ctx {
  etat: Etat
  /** Une première réponse est arrivée (ou un état gardé sur le téléphone a été relu). */
  pret: boolean
  /** Faux si l'état n'a jamais pu être lu : première visite hors connexion. */
  connu: boolean
  rafraichir: () => Promise<void>
}

const InterrupteursContext = createContext<Ctx>({ etat: {}, pret: false, connu: false, rafraichir: async () => {} })

function cleInterrupteurs(userId: string | null) {
  return cleCache(userId, 'lister_interrupteurs', '{}')
}

/**
 * Charge les interrupteurs (R10) et les relit régulièrement : éteindre un
 * interrupteur dans Supabase cache son écran sans nouvelle version.
 * Le dernier état lu est gardé sur le téléphone (cache des lectures, par
 * personne, vidé à la déconnexion) : hors connexion, les écrans déjà vus
 * restent ouverts au lieu de paraître « éteints ».
 */
export function InterrupteursProvider({ children, intervalleMs = 30_000 }: { children: ReactNode; intervalleMs?: number }) {
  const backend = useBackend()
  const session = useSession()
  const cle = cleInterrupteurs(session?.userId ?? null)
  const [etat, setEtat] = useState<Etat | null>(() => lireCache<Etat>(cle)?.v ?? null)
  const [pret, setPret] = useState(() => lireCache(cle) !== null)
  const derniere = useRef(0)

  const rafraichir = useCallback(async () => {
    const id = ++derniere.current
    try {
      const r = (await backend.rpc<Etat>('lister_interrupteurs')) ?? {}
      if (id !== derniere.current) return
      setEtat(r)
      ecrireCache(cle, r)
    } catch {
      /* hors connexion : on garde le dernier état connu */
    } finally {
      if (id === derniere.current) setPret(true)
    }
  }, [backend, cle])

  // Changement de personne : son état gardé s'affiche tout de suite ; sans état
  // gardé, on attend sa lecture plutôt que de montrer celui de la personne d'avant.
  const [cleVue, setCleVue] = useState(cle)
  if (cleVue !== cle) {
    setCleVue(cle)
    const garde = lireCache<Etat>(cle)
    setEtat(garde?.v ?? null)
    setPret(garde !== null)
  }

  useEffect(() => {
    void rafraichir()
  }, [rafraichir])

  useEffect(() => {
    const id = setInterval(() => void rafraichir(), intervalleMs)
    const auFocus = () => void rafraichir()
    window.addEventListener('focus', auFocus)
    window.addEventListener('online', auFocus)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', auFocus)
      window.removeEventListener('online', auFocus)
    }
  }, [rafraichir, intervalleMs])

  return (
    <InterrupteursContext.Provider value={{ etat: etat ?? {}, pret, connu: etat !== null, rafraichir }}>
      {children}
    </InterrupteursContext.Provider>
  )
}

export function useInterrupteurs() {
  return useContext(InterrupteursContext)
}

/** Vrai si l'interrupteur est allumé pour l'utilisateur courant. Inconnu = éteint. */
export function useInterrupteur(nom: string): boolean {
  return useContext(InterrupteursContext).etat[nom] === true
}

/** État jamais lu (première visite sans réseau) : on le dit, plutôt que « pas encore disponible ». */
export function InterrupteursInconnus() {
  const { t } = useTranslation()
  const { rafraichir } = useContext(InterrupteursContext)
  return (
    <div data-testid="interrupteurs-inconnus" className="px-6 py-12 text-center text-bois/80">
      <p>{t('interrupteur.inconnu')}</p>
      <button type="button" className="btn-secondaire mt-4" onClick={() => void rafraichir()}>
        {t('actions.reessayer')}
      </button>
    </div>
  )
}

/**
 * Cache son contenu quand l'interrupteur est éteint.
 * Avec `sinon` (écran entier) : une attente pendant la première lecture, et un
 * message honnête si l'état n'a jamais pu être lu. Sans `sinon` (un bouton, un
 * lien) : rien tant que l'interrupteur n'est pas connu allumé.
 */
export function Interrupteur({ nom, children, sinon }: { nom: string; children: ReactNode; sinon?: ReactNode | 'message' }) {
  const { t } = useTranslation()
  const { pret, etat, connu } = useContext(InterrupteursContext)
  const pleinEcran = sinon !== undefined
  if (!pret) return pleinEcran ? <Chargement /> : null
  if (etat[nom] === true) return <>{children}</>
  if (!connu) return pleinEcran ? <InterrupteursInconnus /> : null
  if (sinon === 'message') {
    return (
      <p data-testid={`interrupteur-eteint-${nom}`} className="px-6 py-12 text-center text-bois/70">
        {t('interrupteur.eteint')}
      </p>
    )
  }
  return <>{sinon ?? null}</>
}
