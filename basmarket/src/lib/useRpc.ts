import { useCallback, useEffect, useRef, useState } from 'react'
import { useBackend } from '../data/backend'
import { ErreurMetier, type RpcArgs } from '../data/types'

export interface EtatRpc<T> {
  donnees: T | undefined
  chargement: boolean
  erreur: ErreurMetier | null
  recharger: () => Promise<void>
}

/** Lit une fonction SQL et suit son état. `args` est comparé par valeur. */
export function useRpc<T>(fonction: string | null, args: RpcArgs = {}): EtatRpc<T> {
  const backend = useBackend()
  const cle = JSON.stringify(args)
  const [donnees, setDonnees] = useState<T>()
  const [chargement, setChargement] = useState(fonction !== null)
  const [erreur, setErreur] = useState<ErreurMetier | null>(null)
  const derniere = useRef(0)

  const recharger = useCallback(async () => {
    if (!fonction) return
    const id = ++derniere.current
    setChargement(true)
    try {
      const r = await backend.rpc<T>(fonction, JSON.parse(cle) as RpcArgs)
      if (id === derniere.current) {
        setDonnees(r)
        setErreur(null)
      }
    } catch (e) {
      if (id === derniere.current) setErreur(e instanceof ErreurMetier ? e : new ErreurMetier('erreur_inconnue'))
    } finally {
      if (id === derniere.current) setChargement(false)
    }
  }, [backend, fonction, cle])

  useEffect(() => {
    void recharger()
  }, [recharger])

  return { donnees, chargement, erreur, recharger }
}

/** Exécute une action (écriture) et expose son état. */
export function useAction<A extends unknown[], R>(fn: (...a: A) => Promise<R>) {
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState<ErreurMetier | null>(null)
  const lancer = useCallback(
    async (...a: A): Promise<R | undefined> => {
      setEnCours(true)
      setErreur(null)
      try {
        return await fn(...a)
      } catch (e) {
        setErreur(e instanceof ErreurMetier ? e : new ErreurMetier('erreur_inconnue', String(e)))
        return undefined
      } finally {
        setEnCours(false)
      }
    },
    [fn],
  )
  return { lancer, enCours, erreur, effacerErreur: () => setErreur(null) }
}
