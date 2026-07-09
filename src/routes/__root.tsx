import {
  HeadContent,
  Link,
  Scripts,
  createRootRouteWithContext,
} from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import '@fontsource-variable/inter'
import appCss from '../styles.css?url'
import { AppProviders } from '#/components/providers'

interface RouterContext {
  queryClient: QueryClient
}

// Setea la clase de tema antes del primer pintado (evita flash claro/oscuro).
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('gasti.theme')||'light';if(t==='system'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}var c=document.documentElement.classList;c.remove('light','dark');c.add(t==='dark'?'dark':'light');}catch(e){document.documentElement.classList.add('light');}})();`

export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      {
        name: 'viewport',
        content:
          'width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1',
      },
      { title: 'Gasti — Finanzas personales' },
      {
        name: 'description',
        content:
          'Controlá suscripciones, gastos, ingresos y ahorros, con proyección a futuro. Sin estrés.',
      },
      { name: 'theme-color', content: '#F1F1EF' },
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
      { name: 'apple-mobile-web-app-title', content: 'Gasti' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'manifest', href: '/manifest.webmanifest' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'icon', type: 'image/png', href: '/favicon-32x32.png' },
      { rel: 'icon', href: '/favicon.ico', sizes: 'any' },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
})

function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-6xl font-bold text-gradient">404</p>
      <p className="text-muted-foreground">Esta página no existe.</p>
      <Link
        to="/home"
        className="btn-ink rounded-full px-6 py-3"
      >
        Ir al inicio
      </Link>
    </div>
  )
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <AppProviders>{children}</AppProviders>
        {import.meta.env.DEV && <DevTools />}
        <Scripts />
      </body>
    </html>
  )
}

function DevTools() {
  // Cargado solo en desarrollo.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return null
}
