import type { RouteObject } from 'react-router-dom'
import { Coquille } from './components/Coquille'
import Medina from './pages/Medina'
import Couffin from './pages/Couffin'
import Commandes from './pages/Commandes'
import Vendre from './pages/Vendre'
import Introuvable from './pages/Introuvable'

/**
 * Table des routes. Chaque brique ajoute ses routes dans sa section,
 * sans toucher à celles des autres (carte de propriété : briques/carte.yml).
 */
export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Coquille />,
    children: [
      // BM-01 · Coquille acheteur
      { index: true, element: <Medina /> },
      { path: 'couffin', element: <Couffin /> },
      { path: 'commandes', element: <Commandes /> },
      { path: 'vendre', element: <Vendre /> },
      { path: '*', element: <Introuvable /> },
    ],
  },
]
