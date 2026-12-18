import { useEffect, useState } from 'react'

/** La valeur, mais seulement quand elle n'a plus changé depuis `ms` (recherche pendant la frappe). */
export function useValeurDifferee<T>(valeur: T, ms = 300): T {
  const [differee, setDifferee] = useState(valeur)
  useEffect(() => {
    const id = setTimeout(() => setDifferee(valeur), ms)
    return () => clearTimeout(id)
  }, [valeur, ms])
  return differee
}
