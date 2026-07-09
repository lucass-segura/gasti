import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { toast } from 'sonner'
import { QuickAddProvider } from '#/components/gasti/quick-add'
import { ThemeProvider } from '#/components/theme/theme-provider'
import { Toaster } from '#/components/ui/sonner'
import { useOnline } from '#/hooks/use-online'
import { AuthProvider } from '#/lib/auth/context'
import { initData } from '#/lib/data'
import { registerPWA } from '#/pwa'

function ConnectionWatcher() {
  const online = useOnline()
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (!online) {
      // Aviso breve: el estado persistente ya lo muestra el OfflineBanner.
      toast.warning('Sin conexión — tus cambios se guardan en el dispositivo.', {
        id: 'offline',
        duration: 3500,
      })
    } else {
      toast.dismiss('offline')
      toast.success('Volvió la conexión', { duration: 2000 })
    }
  }, [online])
  return null
}

export function AppProviders({ children }: { children: ReactNode }) {
  // Boot offline: seed de IndexedDB + registro del service worker.
  useEffect(() => {
    void initData()
    registerPWA()
  }, [])

  return (
    <ThemeProvider>
      <AuthProvider>
        <QuickAddProvider>
          {children}
          <ConnectionWatcher />
          <Toaster position="top-center" duration={2500} closeButton />
        </QuickAddProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
