import type { ReactNode } from 'react'
import { Zellige } from './Zellige'

/**
 * Écran vide : un médaillon de zellige, l'icône posée sur sa table de chaux, puis le
 * message sur la chaux (jamais sur le motif) et l'action proposée.
 */
export function EtatVide({ icone, titre, children }: { icone: ReactNode; titre: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-12 text-center">
      <div className="relative grid h-36 w-36 place-items-center">
        <Zellige motif="medaillon-table" className="absolute inset-0" />
        <span aria-hidden="true" className="relative text-[2.5rem] leading-none">
          {icone}
        </span>
      </div>
      <p className="max-w-xs text-lg text-bois/80">{titre}</p>
      {children}
    </div>
  )
}
