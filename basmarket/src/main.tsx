import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Polices de la charte : seulement les sous-ensembles utiles (latin, arabe,
// tifinagh). Le navigateur ne télécharge que ceux dont la page a besoin.
import '@fontsource/markazi-text/latin-400.css'
import '@fontsource/markazi-text/latin-600.css'
import '@fontsource/markazi-text/latin-ext-600.css'
import '@fontsource/markazi-text/arabic-400.css'
import '@fontsource/markazi-text/arabic-600.css'
import '@fontsource/readex-pro/latin-400.css'
import '@fontsource/readex-pro/latin-500.css'
import '@fontsource/readex-pro/latin-600.css'
import '@fontsource/readex-pro/latin-ext-400.css'
import '@fontsource/readex-pro/arabic-400.css'
import '@fontsource/readex-pro/arabic-500.css'
import '@fontsource/readex-pro/arabic-600.css'
import '@fontsource/aref-ruqaa/arabic-400.css'
import '@fontsource/aref-ruqaa/latin-400.css'
import '@fontsource/noto-sans-tifinagh/tifinagh-400.css'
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
