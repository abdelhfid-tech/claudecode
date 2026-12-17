import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/markazi-text/400.css'
import '@fontsource/markazi-text/600.css'
import '@fontsource/readex-pro/400.css'
import '@fontsource/readex-pro/500.css'
import '@fontsource/readex-pro/600.css'
import '@fontsource/aref-ruqaa/400.css'
import '@fontsource/noto-sans-tifinagh/400.css'
import './index.css'
import './i18n'
import App from './App'
import { obtenirBackend } from './data/backend'

const racine = createRoot(document.getElementById('root')!)

obtenirBackend()
  .then((backend) => {
    racine.render(
      <StrictMode>
        <App backend={backend} />
      </StrictMode>,
    )
  })
  .catch((e: unknown) => {
    console.error(e)
    racine.render(
      <p style={{ padding: 24 }}>Basmarket ne peut pas démarrer. Rechargez la page.</p>,
    )
  })
