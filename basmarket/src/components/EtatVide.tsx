import type { ReactNode } from 'react'

export function EtatVide({ icone, titre, children }: { icone: ReactNode; titre: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <div aria-hidden="true" className="arche flex h-28 w-20 items-center justify-center bg-chaux-fonce text-4xl">
        {icone}
      </div>
      <p className="text-lg text-bois/80">{titre}</p>
      {children}
    </div>
  )
}
