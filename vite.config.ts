import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'

// PWA: usamos un service worker propio (public/sw.js) + manifest estático
// (public/manifest.webmanifest), más confiable que vite-plugin-pwa bajo el
// build SSR de TanStack Start. El SW se registra en src/pwa.ts.
const config = defineConfig({
  resolve: { tsconfigPaths: true },
  // nitro(): empaqueta el server para el host (en Vercel emite .vercel/output
  // automáticamente; sin él, Vercel no sabe servir el SSR y da 404).
  plugins: [devtools(), tailwindcss(), tanstackStart(), nitro(), viteReact()],
  optimizeDeps: {
    // Pre-optimizar deps de chunks lazy (rutas con code-split). Si Vite las
    // descubre a mitad de sesión, re-optimiza y duplica React (hash viejo vs
    // nuevo) → "Invalid hook call / reading 'useState'" en la primera carga.
    include: [
      'react',
      'react-dom',
      'motion/react',
      'lightweight-charts',
      'dexie',
      'date-fns',
      'sonner',
      'react-hook-form',
    ],
  },
  server: {
    // Hosts permitidos para acceder al dev server (p. ej. túneles de ngrok).
    allowedHosts: [
      '3135-2803-9810-8796-4a10-80d-1e25-d9bc-4474.ngrok-free.app',
    ],
  },
})

export default config
