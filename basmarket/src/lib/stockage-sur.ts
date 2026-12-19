/**
 * Garde-fou : dans certains cadres isolés (page privée sur claude.ai,
 * navigation privée stricte, stockage bloqué), lire `localStorage` lève une
 * exception et l'application ne démarrerait pas. On le remplace alors par un
 * stockage en mémoire : tout marche, mais rien n'est gardé après la fermeture.
 * Importé en tout premier par main.tsx, avant tout module qui lit le stockage.
 */
class StockageMemoire implements Storage {
  private valeurs = new Map<string, string>()
  get length() {
    return this.valeurs.size
  }
  clear() {
    this.valeurs.clear()
  }
  getItem(cle: string) {
    return this.valeurs.get(String(cle)) ?? null
  }
  key(i: number) {
    return [...this.valeurs.keys()][i] ?? null
  }
  removeItem(cle: string) {
    this.valeurs.delete(String(cle))
  }
  setItem(cle: string, valeur: string) {
    this.valeurs.set(String(cle), String(valeur))
  }
}

export function stockageUtilisable(lire: () => Storage): boolean {
  try {
    const s = lire()
    const cle = '__basmarket_essai__'
    s.setItem(cle, '1')
    s.removeItem(cle)
    return true
  } catch {
    return false
  }
}

export function installerStockageSur(fenetre: Window & typeof globalThis = window): boolean {
  if (stockageUtilisable(() => fenetre.localStorage)) return false
  Object.defineProperty(fenetre, 'localStorage', { value: new StockageMemoire(), configurable: true })
  return true
}

if (typeof window !== 'undefined') installerStockageSur()
