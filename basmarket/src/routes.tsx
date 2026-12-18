import type { RouteObject } from 'react-router-dom'
import { Coquille } from './components/Coquille'
import Medina from './pages/Medina'
import Couffin from './pages/Couffin'
import Commandes from './pages/Commandes'
import Vendre from './pages/Vendre'
import Introuvable from './pages/Introuvable'
import Connexion from './features/comptes/Connexion'
import Compte from './features/comptes/Compte'
import { EnteteCompte } from './features/comptes/EnteteCompte'
import { ConsoleDifferee } from './features/console/ConsoleDifferee'
import PageFichePiece from './features/pieces/FichePiece'
import PageAtelier from './features/pieces/PageAtelier'

/**
 * Table des routes. Chaque brique ajoute ses routes dans sa section,
 * sans toucher à celles des autres (carte de propriété : briques/carte.yml).
 */
export const routes: RouteObject[] = [
  {
    path: '/',
    // BM-02 · l'en-tête de compte (se connecter / mon compte) dans la coquille
    element: <Coquille enteteDroite={<EnteteCompte />} />,
    children: [
      // BM-01 · Coquille acheteur
      { index: true, element: <Medina /> },
      { path: 'couffin', element: <Couffin /> },
      { path: 'commandes', element: <Commandes /> },
      { path: 'vendre', element: <Vendre /> }, // reprise par BM-02 : « Devenir vendeur »
      // BM-02 · Comptes et rôles
      { path: 'connexion', element: <Connexion /> },
      { path: 'compte', element: <Compte /> },
      // BM-04 · Pièces et vitrine (la Médina est la page d'accueil, ci-dessus)
      { path: 'piece/:id', element: <PageFichePiece /> },
      { path: 'atelier/:id', element: <PageAtelier /> },
      { path: '*', element: <Introuvable /> },
    ],
  },
  // BM-03 · Console de l'équipe : sa propre mise en page (ordinateur et téléphone),
  // réservée à l'administrateur et au modérateur, chargée à la demande.
  { path: '/console/*', element: <ConsoleDifferee /> },
]
