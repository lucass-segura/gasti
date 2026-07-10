import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Download,
  Eye,
  EyeOff,
  Loader2,
  PiggyBank,
  ReceiptText,
  Share,
  ShieldCheck,
  Smartphone,
  TrendingUp,
  WalletCards,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { toast } from 'sonner'
import { GastiCharacter } from '#/components/brand/gasti-character'
import { Logo } from '#/components/brand/logo'
import { OfflineBanner } from '#/components/gasti/offline-banner'
import { ThemeToggle } from '#/components/theme/theme-toggle'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { usePwaInstall } from '#/hooks/use-pwa-install'
import { useAuth } from '#/lib/auth/context'
import { cn } from '#/lib/utils'

export const Route = createFileRoute('/')({ component: Landing })

const EASE = [0.16, 1, 0.3, 1] as const

function Landing() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const install = usePwaInstall()
  const loginRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!loading && session) navigate({ to: '/home', replace: true })
  }, [loading, session, navigate])

  const scrollToLogin = () => {
    loginRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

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
            <Button size="sm" className="btn-ink hidden sm:inline-flex" onClick={scrollToLogin}>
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
            className="grid min-h-[calc(100dvh-4.5rem)] items-start gap-5 py-4 md:grid-cols-[minmax(0,0.96fr)_minmax(390px,1fr)] md:gap-10 md:py-8"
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
                <GastiCharacter mood="preocupado" size={24} float={false} />
                Los gastos no esperan
              </div>
              <h1 className="text-[2.65rem] font-black leading-[0.92] tracking-tight text-foreground sm:text-6xl md:text-[4.5rem]">
                Que los gastos no te <span className="text-gradient">ahoguen</span>.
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
                <Button size="lg" className="btn-neon" onClick={scrollToLogin}>
                  Iniciar sesión
                  <ArrowRight size={17} />
                </Button>
                <InstallAction install={install} />
              </div>
            </div>

            <div className="relative mx-auto grid w-full max-w-[480px] gap-4 md:max-w-none md:pt-4">
              <div ref={loginRef} className="scroll-mt-5">
                <AuthCard install={install} />
              </div>
              <HeroMascot />
            </div>
          </motion.section>

          <LandingSections install={install} onLogin={scrollToLogin} />
        </main>
      </div>
    </div>
  )
}

function InstallAction({
  install,
  compact = false,
  className,
}: {
  install: ReturnType<typeof usePwaInstall>
  compact?: boolean
  className?: string
}) {
  const label = install.standalone ? 'Instalada' : compact ? 'Instalar' : 'Llevá Gasti en el teléfono'

  const handleInstall = async () => {
    if (install.standalone) {
      toast.info('Gasti ya está instalada en este dispositivo.')
      return
    }
    if (install.canInstall) {
      const accepted = await install.promptInstall()
      toast[accepted ? 'success' : 'info'](
        accepted ? 'Gasti quedó lista en tu teléfono.' : 'Podés instalarla cuando quieras.',
      )
      return
    }
    toast.info(
      install.ios
        ? 'En iPhone: tocá Compartir y después Agregar a inicio.'
        : 'Abrí el menú del navegador y elegí Instalar app o Agregar a pantalla de inicio.',
    )
  }

  return (
    <Button
      type="button"
      size={compact ? 'sm' : 'lg'}
      variant="secondary"
      onClick={handleInstall}
      className={cn(
        'border border-border bg-card/90 font-bold shadow-sm hover:bg-card',
        compact ? 'px-3' : 'w-full sm:w-auto',
        className,
      )}
    >
      {install.ios && !install.canInstall ? <Share size={16} /> : <Download size={16} />}
      {label}
    </Button>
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

type Mode = 'login' | 'register'

function AuthCard({ install }: { install: ReturnType<typeof usePwaInstall> }) {
  const { signIn, signUp, signInWithGoogle, googleEnabled } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState(googleEnabled ? '' : 'pocholo')
  const [password, setPassword] = useState(googleEnabled ? '' : '12346')
  const [repeat, setRepeat] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const repeatMismatch = mode === 'register' && repeat.length > 0 && repeat !== password
  const canSubmit =
    email.trim().length > 2 &&
    password.length >= (googleEnabled ? 6 : 1) &&
    (mode === 'login' || (repeat === password && password.length >= 6))

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit || submitting) return
    setSubmitting(true)
    try {
      if (mode === 'register') {
        const { needsConfirmation } = await signUp(email, password)
        if (needsConfirmation) {
          toast.success('Revisá tu correo para confirmar la cuenta ✉️', { duration: 5000 })
          setMode('login')
        } else {
          navigate({ to: '/home', replace: true })
        }
      } else {
        await signIn(email, password)
        navigate({ to: '/home', replace: true })
      }
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="glass glow-brand rounded-[28px] p-5 ring-1 ring-white/50 dark:ring-white/5">
      <div className="mb-4 flex items-center gap-3">
        <GastiCharacter mood="feliz" size={44} float={false} />
        <div className="min-w-0">
          <p className="text-lg font-black leading-tight tracking-tight">Entrá a Gasti</p>
          <p className="text-xs font-medium text-muted-foreground">
            Tu resumen financiero en segundos.
          </p>
        </div>
      </div>

      <InstallAction install={install} compact className="mb-4 w-full justify-center" />

      {/* Tabs Entrar / Crear cuenta con morph */}
      <div className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
        {(['login', 'register'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={cn(
              'relative h-10 rounded-full text-sm font-semibold transition-colors',
              mode === m ? 'text-neon-ink' : 'text-muted-foreground',
            )}
          >
            {mode === m && (
              <motion.span
                layoutId="auth-mode"
                transition={{ type: 'spring', bounce: 0.22, duration: 0.5 }}
                className="absolute inset-0 rounded-full bg-neon"
              />
            )}
            <span className="relative">{m === 'login' ? 'Entrar' : 'Crear cuenta'}</span>
          </button>
        ))}
      </div>

      {googleEnabled && (
        <>
          <button
            type="button"
            onClick={async () => {
              try {
                await signInWithGoogle()
              } catch (e) {
                const msg = (e as Error).message
                toast.error(
                  /not enabled|unsupported provider/i.test(msg)
                    ? 'Google todavía no está habilitado en Supabase — falta configurar el provider en el dashboard.'
                    : msg,
                )
              }
            }}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-card font-semibold shadow-sm ring-1 ring-border transition active:scale-[0.98]"
          >
            <GoogleGlyph /> Continuar con Google
          </button>
          <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            o con tu correo
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}

      <form onSubmit={onSubmit} className={cn('space-y-3.5', !googleEnabled && 'mt-4')}>
        <div className="space-y-1.5">
          <Label htmlFor="user">{googleEnabled ? 'Correo' : 'Usuario'}</Label>
          <Input
            id="user"
            type={googleEnabled ? 'email' : 'text'}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoCapitalize="none"
            autoComplete={googleEnabled ? 'email' : 'username'}
            placeholder={googleEnabled ? 'vos@email.com' : undefined}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pass">Contraseña</Label>
          <div className="relative">
            <Input
              id="pass"
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              className="pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPass((s) => !s)}
              aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {mode === 'register' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            transition={{ duration: 0.25, ease: EASE }}
            className="space-y-1.5 overflow-hidden"
          >
            <Label htmlFor="repeat">Repetí la contraseña</Label>
            <Input
              id="repeat"
              type={showPass ? 'text' : 'password'}
              value={repeat}
              onChange={(e) => setRepeat(e.target.value)}
              autoComplete="new-password"
              aria-invalid={repeatMismatch || undefined}
            />
            <p className={cn('text-xs text-alert', !repeatMismatch && 'invisible')}>
              Las contraseñas no coinciden.
            </p>
          </motion.div>
        )}

        <Button
          type="submit"
          size="lg"
          className="btn-neon w-full"
          disabled={!canSubmit || submitting}
        >
          {submitting && <Loader2 className="mr-2 animate-spin" size={16} />}
          {mode === 'register' ? 'Crear mi cuenta' : 'Entrar'}
        </Button>
      </form>

      {!googleEnabled && (
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Modo local: tus datos se guardan en este dispositivo.
        </p>
      )}
    </div>
  )
}

function GoogleGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.6-3-11.3-7.6l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C40.9 36 44 30.5 44 24c0-1.3-.1-2.3-.4-3.5z" />
    </svg>
  )
}
