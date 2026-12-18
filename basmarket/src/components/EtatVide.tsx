import type { ReactNode } from 'react'
import { Zellige } from './Zellige'

/**
 * Écran vide : un médaillon de zellige, l'icône posée sur sa table de chaux, puis le
 * message sur la chaux (jamais sur le motif) et l'action proposée.
 *
 * `titrePage` : le message est aussi le titre de la page (h1), quand l'écran n'en a pas
 * d'autre (page introuvable). Sinon, c'est un simple paragraphe sous le titre de la page.
 */
export function EtatVide({
  icone,
  titre,
  titrePage = false,
  children,
}: {
  icone: ReactNode
  titre: string
  titrePage?: boolean
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-12 text-center">
      <div className="relative grid h-36 w-36 place-items-center">
        <Zellige motif="medaillon-table" className="absolute inset-0" />
        <span aria-hidden="true" className="relative text-[2.5rem] leading-none">
          {icone}
        </span>
      </div>
      {titrePage ? <h1 className="max-w-xs text-3xl">{titre}</h1> : <p className="max-w-xs text-lg text-bois/80">{titre}</p>}
      {children}
    </div>
  )
}
