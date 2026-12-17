import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useBackend, useSession } from '../../data/backend'

type Etat = Record<string, boolean>

interface Ctx {
  etat: Etat
  pret: boolean
  rafraichir: () => Promise<void>
}

const InterrupteursContext = createContext<Ctx>({ etat: {}, pret: false, rafraichir: async () => {} })

/**
 * Charge les interrupteurs (R10) et les relit régulièrement : éteindre un
 * interrupteur dans Supabase cache son écran sans nouvelle version.
 */
export function InterrupteursProvider({ children, intervalleMs = 30_000 }: { children: ReactNode; intervalleMs?: number }) {
  const backend = useBackend()
  const session = useSession()
  const [etat, setEtat] = useState<Etat>({})
  const [pret, setPret] = useState(false)

  const rafraichir = useCallback(async () => {
    try {
      const r = await backend.rpc<Etat>('lister_interrupteurs')
      setEtat(r ?? {})
    } catch {
      /* hors connexion : on garde le dernier état connu */
    } finally {
      setPret(true)
    }
  }, [backend])

  useEffect(() => {
    void rafraichir()
  }, [rafraichir, session?.userId])

  useEffect(() => {
    const id = setInterval(() => void rafraichir(), intervalleMs)
    const auFocus = () => void rafraichir()
    window.addEventListener('focus', auFocus)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', auFocus)
    }
  }, [rafraichir, intervalleMs])

  return <InterrupteursContext.Provider value={{ etat, pret, rafraichir }}>{children}</InterrupteursContext.Provider>
}

export function useInterrupteurs() {
  return useContext(InterrupteursContext)
}

/** Vrai si l'interrupteur est allumé pour l'utilisateur courant. Inconnu = éteint. */
export function useInterrupteur(nom: string): boolean {
  return useContext(InterrupteursContext).etat[nom] === true
}

/** Cache son contenu quand l'interrupteur est éteint. */
export function Interrupteur({ nom, children, sinon }: { nom: string; children: ReactNode; sinon?: ReactNode | 'message' }) {
  const { t } = useTranslation()
  const { pret, etat } = useContext(InterrupteursContext)
  if (!pret) return null
  if (etat[nom] === true) return <>{children}</>
  if (sinon === 'message') {
    return (
      <p data-testid={`interrupteur-eteint-${nom}`} className="px-6 py-12 text-center text-bois/70">
        {t('interrupteur.eteint')}
      </p>
    )
  }
  return <>{sinon ?? null}</>
}
