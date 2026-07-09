import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Download, Eye, EyeOff, Loader2, Share, TrendingUp } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState, type ReactNode } from 'react'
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

  useEffect(() => {
    if (!loading && session) navigate({ to: '/home', replace: true })
  }, [loading, session, navigate])

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="flex items-center justify-between"
      >
        <Logo size={32} />
        <ThemeToggle />
      </motion.header>

      <OfflineBanner />

      {/* Instalar la app: visible apenas se entra */}
      {!install.standalone && (install.canInstall || install.ios) && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.4, ease: EASE }}
          className="glass-neon mt-4 flex items-center gap-3 rounded-[22px] p-3.5"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neon text-white">
            <Download size={18} />
          </span>
          {install.canInstall ? (
            <>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold leading-tight">Llevá Gasti en el teléfono</p>
                <p className="text-xs text-muted-foreground">Rápida, offline y sin app store.</p>
              </div>
              <Button size="sm" className="btn-ink shrink-0" onClick={() => install.promptInstall()}>
                Instalar
              </Button>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">
              Para instalar: tocá <Share size={13} className="inline text-foreground" />{' '}
              <strong className="text-foreground">Compartir</strong> y después{' '}
              <strong className="text-foreground">Agregar a inicio</strong>.
            </p>
          )}
        </motion.div>
      )}

      {/* Hero: mascota + chips flotantes de finanzas */}
      <section className="relative mt-6 flex flex-col items-center text-center">
        <div className="relative h-[150px] w-full">
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="absolute left-1/2 top-0 -translate-x-1/2"
          >
            <GastiCharacter mood="ahorros" size={130} />
          </motion.div>

          <FloatChip delay={0.3} className="left-1 top-3">
            <span className="tabular text-positive">+$120.000</span>&nbsp;ahorrados
          </FloatChip>
          <FloatChip delay={0.5} className="right-0 top-12">
            <TrendingUp size={13} className="mr-1 inline text-neon" />
            Proyección 12 meses
          </FloatChip>
          <FloatChip delay={0.7} className="bottom-0 left-4">
            Netflix <span className="tabular text-muted-foreground">–$15.999</span>
          </FloatChip>
        </div>

        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5, ease: EASE }}
          className="mt-4 text-[2rem] font-bold leading-tight tracking-tight"
        >
          Tu plata, <span className="text-gradient">bajo control</span>.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5, ease: EASE }}
          className="mt-2 max-w-xs text-sm text-muted-foreground"
        >
          Gastos, suscripciones, cuotas y ahorro en ARS + USD, con proyección a
          futuro. Sin planillas.
        </motion.p>
      </section>

      {/* Card de acceso */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.5, ease: EASE }}
        className="mt-7"
      >
        <AuthCard />
      </motion.div>
    </div>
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
        className="glass-neon rounded-2xl px-3 py-2 text-xs font-semibold"
      >
        {children}
      </motion.div>
    </motion.div>
  )
}

type Mode = 'login' | 'register'

function AuthCard() {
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
    <div className="glass rounded-[28px] p-5">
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

      <form onSubmit={onSubmit} className={cn('space-y-3', !googleEnabled && 'mt-4')}>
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
