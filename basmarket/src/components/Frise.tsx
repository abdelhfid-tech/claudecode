import { Zellige } from './Zellige'

/**
 * Bande de zellige, purement décorative (fond CSS, `aria-hidden`, sans texte).
 * - `rosaces` (par défaut) : la frise sous les en-têtes ;
 * - `tresse` : la bordure au-dessus de la navigation du bas ;
 * - `chevrons` : la bande fine et sobre de la console.
 */
export function Frise({ motif = 'rosaces', className = '' }: { motif?: 'rosaces' | 'tresse' | 'chevrons'; className?: string }) {
  return <Zellige motif={motif} className={className} />
}
