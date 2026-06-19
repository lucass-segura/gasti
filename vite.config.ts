import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// PWA: usamos un service worker propio (public/sw.js) + manifest estático
// (public/manifest.webmanifest), más confiable que vite-plugin-pwa bajo el
// build SSR de TanStack Start. El SW se registra en src/pwa.ts.
const config = defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [devtools(), tailwindcss(), tanstackStart(), viteReact()],
})

export default config
