/**
 * Cache local des lectures (useRpc) : un écran déjà vu se réaffiche
 * instantanément, et reste lisible hors connexion (réseau lent ou coupé).
 * Par utilisateur ; vidé à la déconnexion (téléphone partagé à l'atelier).
 * Les écritures ne sont jamais mises en cache.
 */
const PREFIXE = 'basmarket.cache.'
const CLE_INDEX = `${PREFIXE}#index`
const MAX_ENTREES = 120
const MAX_CARACTERES = 250_000

interface Entree<T> {
  v: T
  le: number
}

function stockage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function cleCache(userId: string | null, fonction: string, argsJson: string): string {
  return `${PREFIXE}${userId ?? 'anon'}|${fonction}|${argsJson}`
}

function lireIndex(s: Storage): string[] {
  try {
    const brut = s.getItem(CLE_INDEX)
    return brut ? (JSON.parse(brut) as string[]) : []
  } catch {
    return []
  }
}

export function lireCache<T>(cle: string): Entree<T> | null {
  const s = stockage()
  if (!s) return null
  try {
    const brut = s.getItem(cle)
    return brut ? (JSON.parse(brut) as Entree<T>) : null
  } catch {
    return null
  }
}

export function ecrireCache<T>(cle: string, valeur: T): void {
  const s = stockage()
  if (!s) return
  try {
    const brut = JSON.stringify({ v: valeur, le: Date.now() } satisfies Entree<T>)
    if (brut.length > MAX_CARACTERES) return
    const index = lireIndex(s).filter((k) => k !== cle)
    index.push(cle)
    while (index.length > MAX_ENTREES) {
      const ancienne = index.shift()
      if (ancienne) s.removeItem(ancienne)
    }
    s.setItem(cle, brut)
    s.setItem(CLE_INDEX, JSON.stringify(index))
  } catch {
    /* stockage plein ou interdit : on se passe du cache */
  }
}

export function oublierCache(cle: string): void {
  const s = stockage()
  if (!s) return
  s.removeItem(cle)
  s.setItem(CLE_INDEX, JSON.stringify(lireIndex(s).filter((k) => k !== cle)))
}

/** Vide tout le cache des lectures (déconnexion, changement de compte). */
export function viderCache(): void {
  const s = stockage()
  if (!s) return
  const cles: string[] = []
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i)
    if (k?.startsWith(PREFIXE)) cles.push(k)
  }
  cles.forEach((k) => s.removeItem(k))
}
