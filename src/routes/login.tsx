import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect } from 'react'
import { AuthCard } from '#/components/auth/auth-card'
import { Logo } from '#/components/brand/logo'
import { InstallAction } from '#/components/gasti/install-action'
import { OfflineBanner } from '#/components/gasti/offline-banner'
import { ThemeToggle } from '#/components/theme/theme-toggle'
import { Button } from '#/components/ui/button'
import { usePwaInstall } from '#/hooks/use-pwa-install'
import { useAuth } from '#/lib/auth/context'

export const Route = createFileRoute('/login')({ component: LoginRoute })

const EASE = [0.16, 1, 0.3, 1] as const

function LoginRoute() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const install = usePwaInstall()

  useEffect(() => {
    if (!loading && session) navigate({ to: '/home', replace: true })
  }, [loading, session, navigate])

  return (
    <div className="relative isolate min-h-dvh overflow-hidden bg-[var(--bg-base)]">
      <div className="pointer-events-none absolute left-[-8rem] top-[-10rem] -z-10 h-[26rem] w-[26rem] rounded-full bg-neon/14 blur-3xl dark:bg-neon/18" />
      <div className="pointer-events-none absolute bottom-[-12rem] right-[-10rem] -z-10 h-[30rem] w-[30rem] rounded-full bg-positive/10 blur-3xl" />
      <LoginTentacle className="left-[-12rem] top-[8rem] rotate-[-24deg] opacity-25" />

      <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-[calc(env(safe-area-inset-top)+0.75rem)] md:px-8 md:pb-8">
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE }}
          className="flex items-center justify-between gap-3"
        >
          <button
            type="button"
            onClick={() => navigate({ to: '/' })}
            className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Volver a la landing"
          >
            <Logo size={32} />
          </button>
          <div className="flex items-center gap-2">
            <InstallAction install={install} compact className="hidden sm:inline-flex" />
            <ThemeToggle />
          </div>
        </motion.header>

        <OfflineBanner />

        <main className="grid flex-1 items-start gap-6 py-5 md:grid-cols-[minmax(0,0.9fr)_minmax(380px,440px)] md:items-center md:gap-10 md:py-8">
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: 0.5, ease: EASE }}
            className="hidden md:block"
          >
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mb-5 px-0 text-muted-foreground hover:bg-transparent"
              onClick={() => navigate({ to: '/' })}
            >
              <ArrowLeft size={16} />
              Volver
            </Button>
            <div className="relative overflow-hidden rounded-[2rem] bg-ink p-6 text-white shadow-sm">
              <img
                src="/login-finance-hero.webp"
                alt="Gasti cuidando el acceso financiero"
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover opacity-50"
              />
              <div className="absolute inset-0 bg-gradient-to-br from-ink/82 via-ink/58 to-ink/20" />
              <div className="relative min-h-[430px]">
                <p className="max-w-sm text-sm font-bold uppercase tracking-[0.18em] text-white/70">
                  Acceso separado
                </p>
                <h1 className="mt-5 max-w-md text-5xl font-black leading-[1.02] tracking-tight">
                  Tu tablero queda detrás de una entrada clara.
                </h1>
                <div className="absolute bottom-0 left-0 grid gap-3 text-sm text-white/82">
                  {['Inicio en tiempo real', 'Instalación disponible', 'PIN después del login'].map((item) => (
                    <div key={item} className="flex items-center gap-2">
                      <CheckCircle2 size={17} className="text-neon" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5, ease: EASE }}
            className="mx-auto w-full max-w-[440px] md:pt-8"
          >
            <AuthCard install={install} />
          </motion.section>
        </main>
      </div>
    </div>
  )
}

function LoginTentacle({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 440 150"
      aria-hidden
      className={['pointer-events-none absolute -z-10 hidden w-[28rem] text-neon md:block', className]
        .filter(Boolean)
        .join(' ')}
    >
      <path
        d="M10 92 C82 16 148 142 224 70 C294 3 360 48 430 28"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="26"
        opacity="0.48"
      />
      <path
        d="M48 88 C102 48 152 112 212 66 C282 12 342 58 392 44"
        fill="none"
        stroke="white"
        strokeLinecap="round"
        strokeWidth="8"
        opacity="0.45"
      />
    </svg>
  )
}
