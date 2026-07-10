import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  ArrowRight,
  Bell,
  CalendarDays,
  PiggyBank,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  TrendingUp,
  WalletCards,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, type ComponentType, type ReactNode } from 'react'
import { Logo } from '#/components/brand/logo'
import { InstallAction } from '#/components/gasti/install-action'
import { OfflineBanner } from '#/components/gasti/offline-banner'
import { ThemeToggle } from '#/components/theme/theme-toggle'
import { Button } from '#/components/ui/button'
import { usePwaInstall } from '#/hooks/use-pwa-install'
import { useAuth } from '#/lib/auth/context'
import { cn } from '#/lib/utils'

export const Route = createFileRoute('/')({ component: Landing })

const EASE = [0.16, 1, 0.3, 1] as const

function Landing() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const install = usePwaInstall()

  useEffect(() => {
    if (loading) return
    if (session) {
      navigate({ to: '/home', replace: true })
      return
    }
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches) {
      navigate({ to: '/login', replace: true })
    }
  }, [loading, session, navigate])

  const goToLogin = () => navigate({ to: '/login' })

  return (
    <div className="relative isolate min-h-dvh overflow-hidden bg-[var(--bg-base)]">
      <div className="pointer-events-none absolute left-1/2 top-[-12rem] -z-10 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-neon/12 blur-3xl dark:bg-neon/18" />
      <div className="pointer-events-none absolute bottom-[18rem] right-[-16rem] -z-10 h-[36rem] w-[36rem] rounded-full bg-positive/8 blur-3xl dark:bg-positive/10" />
      <TentacleRibbon className="left-[-7rem] top-[7.5rem] rotate-[-18deg] opacity-35" />
      <TentacleRibbon className="right-[-8rem] top-[26rem] rotate-[158deg] opacity-25" />

      <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+0.75rem)] md:px-8 md:pb-10">
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE }}
          className="flex items-center justify-between gap-3"
        >
          <Logo size={32} />
          <div className="flex items-center gap-2">
            <InstallAction install={install} compact className="hidden sm:inline-flex" />
            <Button size="sm" className="btn-ink hidden sm:inline-flex" onClick={goToLogin}>
              Iniciar sesión
            </Button>
            <ThemeToggle />
          </div>
        </motion.header>

        <OfflineBanner />

        <main className="flex flex-1 flex-col">
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.55, ease: EASE }}
            className="grid min-h-[calc(100dvh-4.5rem)] items-start gap-5 py-4 md:grid-cols-[minmax(0,0.96fr)_minmax(360px,1fr)] md:items-center md:gap-10 md:py-8"
          >
            <div className="relative mx-auto w-full max-w-xl pt-1 text-center md:mx-0 md:pt-10 md:text-left">
              <img
                src="/gasti-expenses-hero.webp"
                alt=""
                aria-hidden="true"
                draggable={false}
                className="pointer-events-none absolute right-[-4.5rem] top-[-1rem] -z-10 h-40 w-40 rounded-[2rem] object-cover opacity-35 blur-[0.2px] sm:hidden"
              />
              <div className="mx-auto mb-3 flex w-fit items-center gap-2 rounded-full bg-card/90 px-3 py-2 text-xs font-bold text-foreground shadow-sm ring-1 ring-border md:mx-0">
                <ReceiptText size={15} className="text-neon" />
                Los gastos no esperan
              </div>
              <h1 className="text-[2.65rem] font-black leading-[1.02] tracking-tight text-foreground sm:text-6xl md:text-[4.5rem]">
                Que los gastos no te{' '}
                <span className="relative inline-block whitespace-nowrap">
                  ahoguen
                  <span className="absolute inset-x-0 bottom-1 -z-10 h-4 rounded-full bg-neon/24 md:h-5" />
                </span>
                .
              </h1>
              <p className="mx-auto mt-4 max-w-md text-base leading-7 text-muted-foreground md:mx-0 md:text-lg">
                Gasti te ayuda a ordenar suscripciones, cuotas, ingresos y ahorro
                antes de que todo se convierta en una ola de recibos.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2 text-left sm:grid-cols-4 md:max-w-lg">
                <MiniBenefit icon={ReceiptText} label="Gastos" value="claros" />
                <MiniBenefit icon={CalendarDays} label="Cuotas" value="visibles" />
                <MiniBenefit icon={PiggyBank} label="Ahorro" value="guiado" />
                <MiniBenefit icon={ShieldCheck} label="PIN" value="privado" />
              </div>

              <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center md:justify-start">
                <Button size="lg" className="btn-neon" onClick={goToLogin}>
                  Iniciar sesión
                  <ArrowRight size={17} />
                </Button>
                <InstallAction install={install} />
              </div>
            </div>

            <div className="relative mx-auto grid w-full max-w-[480px] gap-4 md:max-w-none md:pt-4">
              <HeroMascot />
            </div>
          </motion.section>

          <LandingSections install={install} onLogin={goToLogin} />
        </main>
      </div>
    </div>
  )
}

function HeroMascot() {
  return (
    <div className="relative mx-auto hidden aspect-[1.08] w-full max-w-[420px] sm:block md:max-w-[520px]">
      <div className="absolute inset-x-8 bottom-6 top-8 rounded-[3rem] bg-neon/10 blur-3xl" />
      <div className="glass-strong relative h-full overflow-hidden rounded-[2.25rem] p-3 ring-1 ring-white/40 dark:ring-white/10">
        <div className="relative h-full overflow-hidden rounded-[1.75rem] bg-[#f7f1ec] dark:bg-[#191716]">
          <img
            src="/gasti-expenses-hero.webp"
            alt="Gasti rodeado de gastos, recibos y monedas"
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#f7f1ec] via-[#f7f1ec]/70 to-transparent dark:from-[#191716] dark:via-[#191716]/70" />

          <FloatChip delay={0.3} className="left-4 top-5 md:left-5">
            Ola de gastos
          </FloatChip>
          <FloatChip delay={0.6} className="bottom-6 right-4 md:right-5">
            Gasti te tira una mano
          </FloatChip>
        </div>
      </div>
    </div>
  )
}

function LandingSections({
  install,
  onLogin,
}: {
  install: ReturnType<typeof usePwaInstall>
  onLogin: () => void
}) {
  return (
    <>
      <section className="grid gap-5 border-t border-border/70 py-10 md:grid-cols-[0.85fr_1fr] md:items-center md:gap-10 md:py-14">
        <div className="relative mx-auto aspect-square w-full max-w-[390px] overflow-hidden rounded-[2rem] bg-card shadow-sm ring-1 ring-border">
          <img
            src="/gasti-control.webp"
            alt="Gasti ordenando gastos y categorías"
            draggable={false}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>
        <div>
          <h2 className="text-3xl font-black leading-tight tracking-tight md:text-5xl">
            Del caos al orden, con varios tentáculos trabajando por vos.
          </h2>
          <p className="mt-3 max-w-xl text-base leading-7 text-muted-foreground">
            Gasti junta lo que suele quedar desperdigado: vencimientos, cuotas,
            gastos recurrentes, ingresos y metas. Menos sustos, más decisiones
            claras.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Feature icon={Bell} title="Alertas útiles" text="Recordá cuotas y suscripciones antes del golpe." />
            <Feature icon={TrendingUp} title="Proyección" text="Mirás el mes y el futuro sin abrir una planilla." />
            <Feature icon={WalletCards} title="ARS + USD" text="Tus números conviven como en tu vida real." />
            <Feature icon={Smartphone} title="Siempre a mano" text="Instalable, rápida y pensada para el teléfono." />
          </div>
        </div>
      </section>

      <section className="grid gap-5 rounded-[2rem] bg-ink p-5 text-white md:grid-cols-[1fr_0.9fr] md:items-center md:p-8">
        <div>
          <h2 className="text-3xl font-black leading-tight tracking-tight md:text-5xl">
            Entrá, instalá y dejá que Gasti haga de salvavidas financiero.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/68 md:text-base">
            El acceso queda protegido con PIN después del login. Si el navegador
            permite instalar la app, el botón te guía; si no, te muestra el camino.
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Button size="lg" className="bg-white text-ink hover:bg-white/90" onClick={onLogin}>
              Iniciar sesión
            </Button>
            <InstallAction install={install} className="bg-white/10 text-white hover:bg-white/15" />
          </div>
        </div>
        <div className="relative min-h-44 overflow-hidden rounded-[1.5rem] bg-white/8">
          <img
            src="/login-finance-hero.webp"
            alt="Panel visual de finanzas personales"
            draggable={false}
            loading="lazy"
            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-95"
          />
        </div>
      </section>
    </>
  )
}

function MiniBenefit({
  icon: Icon,
  label,
  value,
}: {
  icon: ComponentType<{ size?: number; className?: string }>
  label: string
  value: string
}) {
  return (
    <div className="rounded-2xl bg-card/80 p-3 shadow-sm ring-1 ring-border">
      <Icon size={17} className="text-neon" />
      <p className="mt-2 text-[0.7rem] font-bold uppercase leading-none text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-xs font-bold leading-none text-foreground">{value}</p>
    </div>
  )
}

function Feature({
  icon: Icon,
  title,
  text,
}: {
  icon: ComponentType<{ size?: number; className?: string }>
  title: string
  text: string
}) {
  return (
    <div className="rounded-2xl bg-card/90 p-4 shadow-sm ring-1 ring-border">
      <Icon size={20} className="text-neon" />
      <h3 className="mt-3 text-base font-black leading-tight">{title}</h3>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">{text}</p>
    </div>
  )
}

function TentacleRibbon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 120"
      aria-hidden
      className={cn('pointer-events-none absolute -z-10 hidden w-[26rem] text-neon md:block', className)}
    >
      <path
        d="M5 66 C72 10 124 116 190 61 C252 9 318 14 415 64"
        fill="none"
        stroke="currentColor"
        strokeWidth="28"
        strokeLinecap="round"
        opacity="0.42"
      />
      <path
        d="M38 64 C95 30 126 92 183 60 C242 26 306 31 381 66"
        fill="none"
        stroke="white"
        strokeWidth="9"
        strokeLinecap="round"
        opacity="0.45"
      />
      {[64, 108, 152, 250, 296, 340].map((x, index) => (
        <circle
          key={x}
          cx={x}
          cy={index % 2 ? 50 : 76}
          r="9"
          fill="currentColor"
          opacity="0.5"
        />
      ))}
    </svg>
  )
}

/** Chip glass que entra con delay y flota en loop suave. */
function FloatChip({
  children,
  className,
  delay,
}: {
  children: ReactNode
  className?: string
  delay: number
}) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.85 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, duration: 0.45, ease: EASE }}
      className={cn('absolute z-10', className)}
    >
      <motion.div
        animate={reduced ? undefined : { y: [0, -7, 0] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut', delay: delay * 2 }}
        className="glass-neon rounded-2xl px-3 py-2 text-xs font-semibold shadow-sm"
      >
        {children}
      </motion.div>
    </motion.div>
  )
}
