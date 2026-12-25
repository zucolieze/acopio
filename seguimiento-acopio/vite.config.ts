import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'

// Versión visible en el login: 0.MM.DD con el mes y el día de la compilación
// (hora de Argentina), por ejemplo 0.11.18. La primera cifra sigue en 0.
function appVersion() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const month = parts.find((part) => part.type === 'month')?.value ?? '00'
  const day = parts.find((part) => part.type === 'day')?.value ?? '00'
  return `0.${month}.${day}`
}

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  define: {
    __APP_VERSION__: JSON.stringify(appVersion()),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['pwa-192x192.svg', 'apple-touch-icon.png'],
      workbox: {
        // assetlinks.json lo lee Android para vincular la app de Play con el
        // dominio: el service worker no lo tiene que reemplazar por index.html.
        navigateFallbackDenylist: [/^\/\.well-known\//],
      },
      // Manifest para instalar la PWA y para empaquetarla como TWA en Play Store
      // (ver docs/PLAY-STORE.md). `id` no se cambia nunca: identifica la app
      // instalada.
      manifest: {
        id: '/',
        start_url: '/',
        scope: '/',
        name: 'Acopio | Seguimiento de cosecha',
        short_name: 'Acopio',
        description: 'Seguimiento simple y en tiempo real de cada descarga de cereal.',
        lang: 'es-AR',
        dir: 'ltr',
        theme_color: '#173f35',
        background_color: '#f6f7f2',
        display: 'standalone',
        orientation: 'any',
        categories: ['business', 'productivity'],
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          { src: '/pwa-512x512.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
        screenshots: [
          {
            src: '/capturas/celular-activos.png',
            sizes: '720x1440',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'Destinos activos con los kilos de cada descarga',
          },
          {
            src: '/capturas/celular-reportes.png',
            sizes: '720x1440',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'Resumen de pesadas y descarga para Excel',
          },
          {
            src: '/capturas/pc-reportes.png',
            sizes: '1920x1080',
            type: 'image/png',
            form_factor: 'wide',
            label: 'Tabla de pesadas con filtros y totales',
          },
        ],
      },
    }),
  ],
})
