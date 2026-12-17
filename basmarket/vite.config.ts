/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env }
  // Mode démo (doublure PGlite) : choisi au build. En mode Supabase, tout le
  // code et les ~15 Mo de PGlite disparaissent du build (branche morte).
  const demo = env.VITE_DATA_MODE === 'demo' || (env.VITE_DATA_MODE !== 'supabase' && !env.VITE_SUPABASE_URL)
  return {
  define: { __MODE_DEMO__: JSON.stringify(demo) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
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
        // woff2 seulement (les .woff ne servent qu'aux très vieux navigateurs) ;
        // en démo, la base PGlite (.wasm, .data) est mise en cache pour marcher hors connexion.
        globPatterns: demo ? ['**/*.{js,css,html,svg,png,woff2,wasm,data}'] : ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 16 * 1024 * 1024,
        runtimeCaching: [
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
