import { useEffect, useState } from 'react'
import { useBackend } from '../../data/backend'
import type { Backend } from '../../data/types'

/**
 * Adresses affichables des photos des pièces (bucket « pieces »), demandées en une seule
 * fois pour tout un écran (adaptateur de stockage, BM-01 : URL signées d'une heure sur
 * Supabase, data URL dans la démo). Gardées en mémoire 50 minutes : revenir sur la Médina
 * ne redemande rien. Un fichier absent vaut '' (l'arche reste vide, sans image cassée).
 */
const DUREE_MS = 50 * 60 * 1000
const memoires = new WeakMap<Backend, Map<string, { url: string; le: number }>>()

function memoire(backend: Backend) {
  let m = memoires.get(backend)
  if (!m) {
    m = new Map()
    memoires.set(backend, m)
  }
  return m
}

function connues(backend: Backend, chemins: string[]): Record<string, string> {
  const m = memoire(backend)
  const maintenant = Date.now()
  const r: Record<string, string> = {}
  for (const c of chemins) {
    const e = m.get(c)
    if (e && maintenant - e.le < DUREE_MS) r[c] = e.url
  }
  return r
}

export function useAdressesPhotos(chemins: readonly (string | null | undefined)[]): Record<string, string> {
  const backend = useBackend()
  const cle = [...new Set(chemins.filter((c): c is string => Boolean(c)))].join('\n')
  const [etat, setEtat] = useState(() => ({ cle, backend, adresses: connues(backend, cle ? cle.split('\n') : []) }))
  // Nouvel écran (autres photos) : on repart de ce qui est déjà connu, sans attendre l'effet.
  if (etat.cle !== cle || etat.backend !== backend) {
    setEtat({ cle, backend, adresses: connues(backend, cle ? cle.split('\n') : []) })
  }

  useEffect(() => {
    const liste = cle ? cle.split('\n') : []
    const deja = connues(backend, liste)
    const manquants = liste.filter((c) => !(c in deja))
    if (manquants.length === 0) return
    let actif = true
    backend.stockage
      .adresses('pieces', manquants)
      .then((r) => {
        const m = memoire(backend)
        const le = Date.now()
        for (const [c, url] of Object.entries(r)) if (url) m.set(c, { url, le })
        if (actif) setEtat({ cle, backend, adresses: connues(backend, liste) })
      })
      .catch(() => {
        /* hors connexion : les arches restent vides, le texte reste lisible */
      })
    return () => {
      actif = false
    }
  }, [backend, cle])

  return etat.adresses
}
