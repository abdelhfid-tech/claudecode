/// <reference types="vitest/config" />
import { readFileSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { choisirModeDonnees } from './mode-donnees.ts'

/**
 * Fichiers de Cloudflare Pages selon le mode :
 * - _headers : 'wasm-unsafe-eval' (nécessaire à PGlite) retiré de la CSP hors démo ;
 * - robots.txt : la démo (données fictives) n'est pas indexée, la production l'est.
 */
function fichiersSelonMode(demo: boolean): Plugin {
  let sortie = 'dist'
  return {
    name: 'basmarket-fichiers-selon-mode',
    apply: 'build',
    configResolved(config) {
      sortie = config.build.outDir.startsWith('/') ? config.build.outDir : join(config.root, config.build.outDir)
    },
    closeBundle() {
      const entetes = join(sortie, '_headers')
      if (!demo) writeFileSync(entetes, readFileSync(entetes, 'utf8').replace(/ 'wasm-unsafe-eval'/g, ''))
      writeFileSync(
        join(sortie, 'robots.txt'),
        demo ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nAllow: /\n',
      )
    },
  }
}

/** Taille réelle (décompressée) des fichiers de PGlite, pour la progression du démarrage en démo. */
function taillePglite(): number {
  const exiger = createRequire(import.meta.url)
  return ['pglite.wasm', 'initdb.wasm', 'pglite.data']
    .map((f) => statSync(exiger.resolve(`@electric-sql/pglite/${f}`)).size)
    .reduce((a, b) => a + b, 0)
}

export default defineConfig(({ mode, command }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
  // Mode démo (doublure PGlite) : choisi au build. En mode Supabase, tout le
  // code et les ~15 Mo de PGlite disparaissent du build (branche morte).
  const demo = choisirModeDonnees(env, command) === 'demo'
  // Cible « artefact » : la démo servie comme page privée sur claude.ai (cadre
  // isolé, adresse inconnue d'avance) : chemins relatifs, pas de service
  // worker (refusé par le cadre), routeur en mémoire (App.tsx). Démo seulement.
  const artefact = env.BASMARKET_CIBLE === 'artefact'
  if (artefact && !demo) throw new Error('BASMARKET_CIBLE=artefact demande le mode démo (VITE_DATA_MODE=demo).')
  if (command === 'build' && mode !== 'test') {
    console.info(demo ? '[basmarket] Build en mode DÉMO (PGlite, données fictives).' : '[basmarket] Build en mode SUPABASE.')
  }
  return {
  base: artefact ? './' : '/',
  define: {
    __MODE_DEMO__: JSON.stringify(demo),
    __TAILLE_PGLITE__: JSON.stringify(demo ? taillePglite() : 0),
    __CIBLE_ARTEFACT__: JSON.stringify(artefact),
  },
  plugins: [
    fichiersSelonMode(demo),
    react(),
    tailwindcss(),
    VitePWA({
      disable: artefact,
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        name: 'Basmarket · La médina dans votre poche',
        short_name: 'Basmarket',
        description: 'La place de marché des artisans de la médina de Fès.',
        lang: 'fr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F4ECDD',
        theme_color: '#3A2417',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Pages déjà vues disponibles hors connexion
        navigateFallback: '/index.html',
        // woff2 seulement (les .woff ne servent qu'aux très vieux navigateurs).
        // En démo, la base PGlite (.wasm, .data, environ 16 Mo) n'est PAS préchargée
        // à l'installation : l'application la télécharge elle-même en affichant la
        // progression, et la range dans le cache « pglite » (creer-demo.ts).
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /\.(wasm|data)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'pglite', expiration: { maxEntries: 6 } },
          },
          {
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'images', expiration: { maxEntries: 300 } },
          },
        ],
      },
    }),
  ],
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
  worker: { format: 'es' },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}', 'src/**/*.test.{ts,tsx}'],
    testTimeout: 30000,
    hookTimeout: 60000,
    pool: 'forks',
  },
}
})
