/**
 * Un motif de zellige posé dans la page (BM-01, charte ; docs/charte-zellige.md).
 *
 * Toujours décoratif : `aria-hidden`, jamais de texte, rien à lire pour un lecteur d'écran.
 * Le motif est un fond CSS (utilitaires de src/index.css) : aucun SVG dans la page, aucune
 * géométrie dans le JavaScript, et le même fond peut se répéter dans une liste sans peser.
 * La taille vient de `className` (par exemple `h-36 w-36` pour un médaillon) ; une bande
 * a déjà sa hauteur.
 */
export type MotifZellige = 'medaillon' | 'medaillon-table' | 'sceau' | 'rosaces' | 'tresse' | 'chevrons' | 'khatam'

// Noms de classes écrits en entier : Tailwind ne génère que ce qu'il lit dans le code.
const CLASSES: Record<MotifZellige, string> = {
  medaillon: 'medaillon',
  'medaillon-table': 'medaillon-table',
  sceau: 'sceau',
  rosaces: 'bande-rosaces',
  tresse: 'bande-tresse',
  chevrons: 'bande-chevrons',
  khatam: 'marge-zellige',
}

export function Zellige({
  motif,
  tourne = false,
  className = '',
}: {
  motif: MotifZellige
  /** Rotation lente (attente) ; coupée si l'on demande moins d'animation. */
  tourne?: boolean
  className?: string
}) {
  return (
    <span aria-hidden="true" data-zellige={motif} className={`block shrink-0 ${CLASSES[motif]} ${tourne ? 'tourne' : ''} ${className}`} />
  )
}
