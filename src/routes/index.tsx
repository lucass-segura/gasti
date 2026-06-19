import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  Bell,
  Calendar,
  Download,
  Loader2,
  PiggyBank,
  Share,
  TrendingUp,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Logo } from '#/components/brand/logo'
import { ThemeToggle } from '#/components/theme/theme-toggle'
import { OfflineBanner } from '#/components/gasti/offline-banner'
import { GlassCard } from '#/components/ui-ext/glass-card'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { usePwaInstall } from '#/hooks/use-pwa-install'
import { useAuth } from '#/lib/auth/context'
import { DEMO_PASSWORD, DEMO_USERNAME } from '#/lib/data'

export const Route = createFileRoute('/')({ component: Landing })

const FEATURES = [
  { icon: Calendar, title: 'Suscripciones y cobros', desc: 'Todo lo que pagás, con su próxima fecha.' },
  { icon: TrendingUp, title: 'ARS + USD', desc: 'Dólar oficial automático, TC congelado al pagar.' },
  { icon: PiggyBank, title: 'Proyección de ahorro', desc: 'Cuánta plata vas a tener en 6, 12 o 24 meses.' },
  { icon: Bell, title: 'Alertas', desc: 'Te avisa si el gasto supera tu % del sueldo.' },
]

function Landing() {
  const { session, signIn, signUp, signInWithGoogle, googleEnabled, loading } = useAuth()
  const navigate = useNavigate()
  const install = usePwaInstall()

  const [username, setUsername] = useState(googleEnabled ? '' : DEMO_USERNAME)
  const [password, setPassword] = useState(googleEnabled ? '' : DEMO_PASSWORD)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!loading && session) navigate({ to: '/home', replace: true })
  }, [loading, session, navigate])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (mode === 'register') {
        const { needsConfirmation } = await signUp(username, password)
        if (needsConfirmation) {
          toast.success('Te mandamos un email para confirmar tu cuenta.')
          setMode('login')
        } else {
          navigate({ to: '/home', replace: true })
        }
      } else {
        await signIn(username, password)
        navigate({ to: '/home', replace: true })
      }
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)]">
      <header className="flex items-center justify-between">
        <Logo size={34} />
        <ThemeToggle />
      </header>

      <OfflineBanner />

      {!install.standalone && (
        <section className="mt-2">
          <h1 className="text-3xl font-bold leading-tight tracking-tight">
            Tus finanzas,{' '}
            <span className="text-gradient">sin estrés</span>.
          </h1>
          <p className="mt-2 text-muted-foreground">
            Controlá suscripciones, gastos, ingresos y ahorros en un solo lugar.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <GlassCard key={title} className="p-3.5">
                <Icon className="mb-2 text-brand-cyan" size={20} />
                <p className="text-sm font-semibold">{title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>
              </GlassCard>
            ))}
          </div>
        </section>
      )}

      {/* Login */}
      <GlassCard className="mt-auto p-5">
        <h2 className="text-lg font-semibold">
          {mode === 'register' ? 'Crear cuenta' : 'Entrar'}
        </h2>
        <p className="mb-4 text-sm text-muted-foreground">
          {googleEnabled
            ? 'Ingresá con tu email o con Google.'
            : 'Modo offline — usuario de prueba ya cargado.'}
        </p>
        <form onSubmit={onSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="user">{googleEnabled ? 'Email' : 'Usuario'}</Label>
            <Input
              id="user"
              type={googleEnabled ? 'email' : 'text'}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoCapitalize="none"
              autoComplete={googleEnabled ? 'email' : 'username'}
              placeholder={googleEnabled ? 'vos@email.com' : undefined}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pass">Contraseña</Label>
            <Input
              id="pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            />
          </div>
          <Button type="submit" className="w-full brand-gradient text-white" disabled={submitting}>
            {submitting && <Loader2 className="mr-2 animate-spin" size={16} />}
            {mode === 'register' ? 'Crear cuenta' : 'Entrar'}
          </Button>
        </form>

        {googleEnabled && (
          <button
            type="button"
            onClick={() => setMode((m) => (m === 'login' ? 'register' : 'login'))}
            className="mt-3 w-full text-center text-sm text-brand-cyan"
          >
            {mode === 'login' ? '¿No tenés cuenta? Registrate' : '¿Ya tenés cuenta? Entrá'}
          </button>
        )}

        <button
          type="button"
          onClick={async () => {
            if (!googleEnabled) {
              toast.info('Google OAuth se habilita al conectar Supabase (ver CONNECTION.md).')
              return
            }
            try {
              await signInWithGoogle()
            } catch (e) {
              toast.error((e as Error).message)
            }
          }}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background/40 py-2.5 text-sm font-medium transition active:scale-[0.98]"
        >
          <GoogleGlyph /> Continuar con Google
        </button>
      </GlassCard>

      {/* Instalar PWA */}
      {!install.standalone && (
        <GlassCard className="p-4">
          {install.canInstall ? (
            <Button
              onClick={() => install.promptInstall()}
              variant="secondary"
              className="w-full"
            >
              <Download className="mr-2" size={16} /> Instalar app
            </Button>
          ) : install.ios ? (
            <p className="flex items-center gap-2 text-center text-sm text-muted-foreground">
              <Share size={16} className="shrink-0 text-brand-cyan" />
              Para instalar: tocá <strong>Compartir</strong> y luego{' '}
              <strong>Agregar a pantalla de inicio</strong>.
            </p>
          ) : (
            <p className="text-center text-sm text-muted-foreground">
              Agregá Gasti a tu pantalla de inicio desde el menú del navegador.
            </p>
          )}
        </GlassCard>
      )}
    </div>
  )
}

function GoogleGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.6-3-11.3-7.6l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C40.9 36 44 30.5 44 24c0-1.3-.1-2.3-.4-3.5z" />
    </svg>
  )
}
