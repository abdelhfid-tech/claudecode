import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'

// Les lectures sont gardées sur l'appareil (localStorage) : chaque test repart
// d'un appareil vierge, sinon l'état d'un test précédent (interrupteurs,
// compte) s'afficherait avant la première lecture du suivant.
afterEach(() => {
  localStorage.clear()
})
