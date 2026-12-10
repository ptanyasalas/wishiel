import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const base = mode === 'github-pages' ? '/wishiel/' : '/'

  return {
    base,
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        manifest: {
          id: base,
          name: 'Wishiel',
          short_name: 'Wishiel',
          description: 'A quiet place to keep the things you are waiting for.',
          theme_color: '#fbf9fa',
          background_color: '#fbf9fa',
          display: 'standalone',
          start_url: base,
          scope: base,
          prefer_related_applications: false,
          icons: [
            { src: `${base}icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: `${base}icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: `${base}icon.svg`, sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          ],
        },
        workbox: {
          // The Material Symbols variable font is one ~5 MB asset; cache it so
          // the icon set keeps working offline like the rest of the app.
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        },
        devOptions: { enabled: false },
      }),
    ],
  }
})
