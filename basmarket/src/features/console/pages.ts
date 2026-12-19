import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { TableauDeBord } from './types'

/**
 * Pages de la console. Les briques suivantes ajoutent les leurs ici, chacune
 * dans sa section (ex. « // BM-05 · Commandes » ; carte de propriété :
 * briques/carte.yml). Chaque page est chargée à la demande.
 */
export interface PageConsole {
  /** Chemin sous /console ('' pour l'accueil), avec ses paramètres (« vendeurs/:id »). */
  chemin: string
  composant: LazyExoticComponent<ComponentType>
  /** Présente dans le menu de la console. */
  menu?: {
    /** Clé de traduction du libellé. */
    libelle: string
    icone: string
    /** Pastille : ce qui attend l'équipe (0 : pas de pastille). */
    compteur?: (t: TableauDeBord) => number
  }
}

export const PAGES_CONSOLE: PageConsole[] = [
  // BM-03 · Console
  {
    chemin: '',
    composant: lazy(() => import('./TableauDeBord')),
    menu: { libelle: 'console.nav.tableau', icone: '🏛️' },
  },
  {
    chemin: 'vendeurs',
    composant: lazy(() => import('./Vendeurs')),
    menu: { libelle: 'console.nav.vendeurs', icone: '🧑‍🎨', compteur: (t) => t.vendeurs.en_attente },
  },
  { chemin: 'vendeurs/:id', composant: lazy(() => import('./FicheVendeur')) },
  {
    chemin: 'signalements',
    composant: lazy(() => import('./Signalements')),
    menu: { libelle: 'console.nav.signalements', icone: '🚩', compteur: (t) => t.signalements.ouverts },
  },
  {
    chemin: 'categories',
    composant: lazy(() => import('./Categories')),
    menu: { libelle: 'console.nav.categories', icone: '🏷️' },
  },
  { chemin: 'categories/:id', composant: lazy(() => import('./FicheCategorie')) },
  {
    chemin: 'interrupteurs',
    composant: lazy(() => import('./InterrupteursConsole')),
    menu: { libelle: 'console.nav.interrupteurs', icone: '🔌' },
  },
  {
    chemin: 'journal',
    composant: lazy(() => import('./Journal')),
    menu: { libelle: 'console.nav.journal', icone: '📜' },
  },
  {
    chemin: 'reglages',
    composant: lazy(() => import('./Reglages')),
    menu: { libelle: 'console.nav.reglages', icone: '⚙️' },
  },

  // BM-04 · Pièces et vitrine
  {
    chemin: 'pieces',
    composant: lazy(() => import('../pieces/console/PiecesConsole')),
    menu: { libelle: 'pieces.console.nav', icone: '🏺', compteur: (t) => t.pieces?.a_relire ?? 0 },
  },
  { chemin: 'pieces/ateliers', composant: lazy(() => import('../pieces/console/AteliersPieces')) },
  { chemin: 'pieces/ateliers/:id', composant: lazy(() => import('../pieces/console/PresentationAtelier')) },
  { chemin: 'pieces/:id', composant: lazy(() => import('../pieces/console/FichePieceConsole')) },
]
