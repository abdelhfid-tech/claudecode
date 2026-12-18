import { useCallback, useRef } from 'react'
import { useAction } from '../../../lib/useRpc'

/**
 * Une action de la console protégée du double clic : tant qu'elle tourne,
 * un second appel est ignoré, même avant que le bouton ne soit désactivé
 * par le rendu suivant. (Le serveur refuse aussi le second geste : la date
 * de modification lue ne correspond plus, piece_modifiee.)
 */
export function useGeste<A extends unknown[], R>(fn: (...a: A) => Promise<R>) {
  const enVol = useRef(false)
  const action = useAction(fn)
  const { lancer } = action
  const lancerUneFois = useCallback(
    async (...a: A): Promise<R | undefined> => {
      if (enVol.current) return undefined
      enVol.current = true
      try {
        return await lancer(...a)
      } finally {
        enVol.current = false
      }
    },
    [lancer],
  )
  return { ...action, lancer: lancerUneFois }
}

/** Classe d'un champ désactivé (lecture seule) : il doit se voir inactif. */
export const CHAMP_INACTIF = 'disabled:cursor-not-allowed disabled:bg-chaux-fonce disabled:text-bois/75 disabled:shadow-none'
