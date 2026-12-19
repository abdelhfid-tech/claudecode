import { useCallback, useEffect, useRef, useState } from 'react'
import { useBackend, useSession } from '../data/backend'
import { ErreurMetier, type RpcArgs } from '../data/types'
import { cleCache, ecrireCache, lireCache, oublierCache } from './cacheLectures'

export interface EtatRpc<T> {
  donnees: T | undefined
  chargement: boolean
  erreur: ErreurMetier | null
  /** Vrai quand les données affichées viennent du cache local (réseau coupé ou lent). */
  depuisCache: boolean
  recharger: () => Promise<void>
}

export interface OptionsRpc {
  /**
   * Garder la dernière réponse sur le téléphone pour l'afficher tout de suite
   * et hors connexion (vrai par défaut). Mettre `false` pour la console et
   * pour toute donnée qu'il ne faut pas laisser sur un téléphone partagé.
   */
  cache?: boolean
}

/** Une panne réseau (et non un refus du serveur) : on peut se rabattre sur le cache. */
function estPanneReseau(e: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  if (!(e instanceof ErreurMetier)) return true
  if (e.code === 'hors_connexion') return true
  return e.code === 'erreur_inconnue' && /fetch|network|réseau|timeout|load failed/i.test(e.message)
}

/** Lit une fonction SQL et suit son état. `args` est comparé par valeur. */
export function useRpc<T>(fonction: string | null, args: RpcArgs = {}, options: OptionsRpc = {}): EtatRpc<T> {
  const backend = useBackend()
  const session = useSession()
  const avecCache = options.cache !== false
  const cle = JSON.stringify(args)
  const cleLocale = fonction ? cleCache(session?.userId ?? null, fonction, cle) : null
  const [donnees, setDonnees] = useState<T | undefined>(() =>
    avecCache && cleLocale ? lireCache<T>(cleLocale)?.v : undefined,
  )
  const [depuisCache, setDepuisCache] = useState(() => Boolean(avecCache && cleLocale && lireCache(cleLocale)))
  const [chargement, setChargement] = useState(fonction !== null)
  const [erreur, setErreur] = useState<ErreurMetier | null>(null)
  const derniere = useRef(0)
  // Une autre personne se connecte sur le même téléphone : on n'affiche jamais,
  // même un instant, les données lues pour la précédente.
  const [personne, setPersonne] = useState(session?.userId ?? null)
  if (personne !== (session?.userId ?? null)) {
    setPersonne(session?.userId ?? null)
    const garde = avecCache && cleLocale ? lireCache<T>(cleLocale) : null
    setDonnees(garde?.v)
    setDepuisCache(Boolean(garde))
    setErreur(null)
  }

  const recharger = useCallback(async () => {
    if (!fonction) return
    const id = ++derniere.current
    setChargement(true)
    try {
      const r = await backend.rpc<T>(fonction, JSON.parse(cle) as RpcArgs)
      if (id === derniere.current) {
        setDonnees(r)
        setErreur(null)
        setDepuisCache(false)
        if (avecCache && cleLocale) ecrireCache(cleLocale, r)
      }
    } catch (e) {
      if (id !== derniere.current) return
      const enCache = avecCache && cleLocale ? lireCache<T>(cleLocale) : null
      if (enCache && estPanneReseau(e)) {
        setDonnees(enCache.v)
        setDepuisCache(true)
        setErreur(null)
      } else {
        if (cleLocale) oublierCache(cleLocale)
        // Un refus du serveur (pièce retirée, atelier suspendu, accès retiré) :
        // la réponse d'avant ne vaut plus, l'écran ne doit pas la montrer.
        if (!estPanneReseau(e)) {
          setDonnees(undefined)
          setDepuisCache(false)
        }
        setErreur(e instanceof ErreurMetier ? e : new ErreurMetier('erreur_inconnue'))
      }
    } finally {
      if (id === derniere.current) setChargement(false)
    }
  }, [backend, fonction, cle, avecCache, cleLocale])

  useEffect(() => {
    void recharger()
  }, [recharger])

  return { donnees, chargement, erreur, depuisCache, recharger }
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
