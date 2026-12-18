import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  test: { include: ['tests/**/*.test.js'] },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,png,svg,webp,bin,geojson,json,woff2}'],
        maximumFileSizeToCacheInBytes: 4000000,
      },
      manifest: {
        name: 'AlaTau · Горы Алматы',
        short_name: 'AlaTau',
        id: '/app',
        lang: 'ru',
        start_url: '/app',
        scope: '/',
        display: 'standalone',
        background_color: '#123c30',
        theme_color: '#123c30',
        icons: [192, 512, 1024].map((n) => ({
          src: '/icon-' + n + '.png',
          sizes: n + 'x' + n,
          type: 'image/png',
          purpose: n === 1024 ? 'maskable' : 'any',
        })),
      },
    }),
  ],
})
