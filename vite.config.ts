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
          theme_color: '#f6f4ef',
          background_color: '#f6f4ef',
          display: 'standalone',
          start_url: base,
          scope: base,
          prefer_related_applications: false,
          icons: [
            { src: `${base}icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: `${base}icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: `${base}icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          ],
        },
        devOptions: { enabled: false },
      }),
    ],
  }
})
