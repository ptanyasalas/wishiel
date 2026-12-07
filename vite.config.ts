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
            { src: `${base}icon.svg`, sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          ],
        },
        devOptions: { enabled: false },
      }),
    ],
  }
})
