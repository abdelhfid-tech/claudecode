import { describe, expect, it, beforeAll, afterEach } from 'vitest'
import { act, screen, waitFor, cleanup } from '@testing-library/react'
import i18n, { LANGUES, ressources } from '../../src/i18n'
import { Interrupteur, useInterrupteurs } from '../../src/features/interrupteurs/Interrupteurs'
import { admin, backendDeTest, nouvelleBase, type Base } from '../aide/base'
import { rendre } from '../aide/rendu'

afterEach(cleanup)

function cles(o: unknown, prefixe = ''): string[] {
  if (o && typeof o === 'object') {
    return Object.entries(o as Record<string, unknown>).flatMap(([k, v]) =>
      k === '_meta' ? [] : cles(v, prefixe ? `${prefixe}.${k}` : k),
    )
  }
  return [prefixe]
}

describe('BM-01 · langues', () => {
  it('toutes les langues ont exactement les mêmes clés que le français', () => {
    const reference = cles(ressources.fr).sort()
    for (const l of LANGUES) expect(cles(ressources[l]).sort(), l).toEqual(reference)
  })

  it("en arabe, tout l'écran passe de droite à gauche", async () => {
    await act(() => i18n.changeLanguage('ar'))
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.documentElement.lang).toBe('ar')
    await act(() => i18n.changeLanguage('fr'))
    expect(document.documentElement.dir).toBe('ltr')
  })

  it("l'espagnol et l'amazigh sont marqués « à relire »", () => {
    expect(ressources.es._meta.a_relire).toBe(true)
    expect(ressources.zgh._meta.a_relire).toBe(true)
    expect(ressources.fr._meta.a_relire).toBe(false)
  })
})

describe('BM-01 · composant Interrupteur', () => {
  let db: Base
  beforeAll(async () => {
    db = await nouvelleBase()
  })

  function Rafraichir() {
    const { rafraichir } = useInterrupteurs()
    return (
      <button type="button" onClick={() => void rafraichir()}>
        rafraichir
      </button>
    )
  }

  it("cache l'écran quand l'interrupteur est éteint, l'affiche quand il est allumé, sans nouvelle version", async () => {
    const backend = backendDeTest(db)
    rendre(
      <>
        <Rafraichir />
        <Interrupteur nom="demo" sinon="message">
          <p>écran de démo</p>
        </Interrupteur>
      </>,
      { backend },
    )
    await screen.findByTestId('interrupteur-eteint-demo')
    expect(screen.queryByText('écran de démo')).not.toBeInTheDocument()

    await admin(db, `update public.interrupteurs set allume = true where nom = 'demo'`)
    act(() => screen.getByText('rafraichir').click())
    await screen.findByText('écran de démo')

    await admin(db, `update public.interrupteurs set allume = false where nom = 'demo'`)
    act(() => screen.getByText('rafraichir').click())
    await waitFor(() => expect(screen.queryByText('écran de démo')).not.toBeInTheDocument())
  })
})
