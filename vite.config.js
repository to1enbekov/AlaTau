import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }
import vercel from './vercel.json' with { type: 'json' }
// `vite preview` answers with the production security headers, so a CSP mistake shows up before deploy.
const headers = Object.fromEntries(vercel.headers[0].headers.map(({ key, value }) => [key, value]))
export default defineConfig({
  preview: { headers },
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  test: { include: ['tests/**/*.test.js'] },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      injectManifest: {
        globPatterns: [
          'index.html',
          'assets/*.{js,css}',
          'assets/inter-{latin,cyrillic,cyrillic-ext}-wght-normal-*.woff2',
          'icon-192.png',
          'icon-512.png',
          'topo?.webp',
          'paths.geojson',
          'manifest.webmanifest',
        ],
        globIgnores: [
          'assets/{Map3D,maplibre-gl,Relief,Flyover,MarketplacePage,TripBuilderPage,TripDetailsPage,PaymentPage,BookingHistoryPage,SellerDashboardPage,NotificationsPage,SettingsPage,ChallengesPage}-*.*',
        ],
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
