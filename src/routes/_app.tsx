import {
  Outlet,
  createFileRoute,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router'
import { useEffect } from 'react'
import { AccessGate } from '#/components/auth/access-gate'
import { LogoMark } from '#/components/brand/logo'
import { BottomNav } from '#/components/nav/bottom-nav'
import { OfflineBanner } from '#/components/gasti/offline-banner'
import { Onboarding } from '#/components/gasti/onboarding'
import { PageTransition } from '#/components/ui-ext/motion'
import { useAuth } from '#/lib/auth/context'

export const Route = createFileRoute('/_app')({ component: AppLayout })

function AppLayout() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  useEffect(() => {
    if (!loading && !session) navigate({ to: '/', replace: true })
  }, [loading, session, navigate])

  if (loading || !session) return <Splash />

  return (
    <AccessGate>
      <div className="relative min-h-dvh">
        <main className="mx-auto w-full max-w-md px-4 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-[calc(env(safe-area-inset-bottom)+7rem)]">
          <OfflineBanner />
          <PageTransition key={pathname}>
            <Outlet />
          </PageTransition>
        </main>

        <BottomNav />
        <Onboarding />
      </div>
    </AccessGate>
  )
}

function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <div className="animate-pulse">
        <LogoMark size={72} />
      </div>
    </div>
  )
}
