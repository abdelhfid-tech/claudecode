import type { ReactNode } from 'react'

/** Photo ou vignette dans une arche (charte). */
export function Arche({ src, alt, className = '', children }: { src?: string; alt?: string; className?: string; children?: ReactNode }) {
  return (
    <div className={`arche relative aspect-[3/4] bg-chaux-fonce ${className}`}>
      {src ? <img src={src} alt={alt ?? ''} loading="lazy" className="h-full w-full object-cover" /> : null}
      {children}
    </div>
  )
}
