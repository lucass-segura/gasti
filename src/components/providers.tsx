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
      toast.error('Sin conexión — estás en modo offline.', {
        id: 'offline',
        duration: Infinity,
      })
    } else {
      toast.dismiss('offline')
      toast.success('Volvió la conexión')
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
          <Toaster position="top-center" richColors closeButton />
        </QuickAddProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
