import { describe, expect, it } from 'vitest'
import { installerStockageSur, stockageUtilisable } from '../../src/lib/stockage-sur'

describe('stockage de secours (cadre isolé)', () => {
  it('ne touche à rien quand localStorage marche', () => {
    const fenetre = { localStorage } as unknown as Window & typeof globalThis
    expect(installerStockageSur(fenetre)).toBe(false)
    expect(fenetre.localStorage).toBe(localStorage)
  })

  it('remplace un localStorage qui lève une exception par un stockage en mémoire', () => {
    const fenetre = {} as Window & typeof globalThis
    Object.defineProperty(fenetre, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('refusé', 'SecurityError')
      },
    })
    expect(stockageUtilisable(() => fenetre.localStorage)).toBe(false)
    expect(installerStockageSur(fenetre)).toBe(true)
    const s = fenetre.localStorage
    s.setItem('langue', 'ar')
    expect(s.getItem('langue')).toBe('ar')
    expect(s.length).toBe(1)
    expect(s.key(0)).toBe('langue')
    s.removeItem('langue')
    expect(s.getItem('langue')).toBeNull()
    s.setItem('a', '1')
    s.clear()
    expect(s.length).toBe(0)
  })
})
