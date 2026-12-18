import type { ReactNode } from 'react'

/**
 * Photo ou vignette dans une arche (charte). `cadre` l'entoure d'une marge de zellige,
 * comme le décor d'une porte de la médina, avec un filet de chaux contre la photo. C'est
 * un fond CSS : léger, même répété dans une liste.
 */
export function Arche({
  src,
  alt,
  className = '',
  children,
  cadre = false,
}: {
  src?: string
  alt?: string
  className?: string
  children?: ReactNode
  cadre?: boolean
}) {
  const contenu = (
    <>
      {src ? <img src={src} alt={alt ?? ''} loading="lazy" className="h-full w-full object-cover" /> : null}
      {children}
    </>
  )
  if (!cadre) return <div className={`arche relative aspect-[3/4] bg-chaux-fonce ${className}`}>{contenu}</div>
  return (
    <div data-cadre="zellige" className={`arche cadre-zellige relative aspect-[3/4] ${className}`}>
      <div className="arche relative h-full w-full bg-chaux-fonce ring-2 ring-chaux">{contenu}</div>
    </div>
  )
}
