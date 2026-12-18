import { createContext, useContext } from 'react'
import type { ErreurMetier } from '../../data/types'
import type { Compte } from '../comptes/useCompte'
import type { TableauDeBord } from './types'

export interface EtatConsole {
  compte: Compte | null
  /** Vrai pour un administrateur : catégories et réglages modifiables (le serveur le vérifie aussi). */
  administrateur: boolean
  /** Compteurs du tableau de bord (pastilles du menu, accueil). */
  tableau: TableauDeBord | undefined
  erreurTableau: ErreurMetier | null
  /** À appeler après une action qui change un compteur (vendeur vérifié, signalement traité…). */
  rafraichirTableau: () => void
}

export const ConsoleContext = createContext<EtatConsole>({
  compte: null,
  administrateur: false,
  tableau: undefined,
  erreurTableau: null,
  rafraichirTableau: () => {},
})

export function useConsole(): EtatConsole {
  return useContext(ConsoleContext)
}
