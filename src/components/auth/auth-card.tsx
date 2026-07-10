import { useNavigate } from '@tanstack/react-router'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { GastiCharacter } from '#/components/brand/gasti-character'
import { InstallAction, type PwaInstallState } from '#/components/gasti/install-action'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { useAuth } from '#/lib/auth/context'
import { cn } from '#/lib/utils'

const EASE = [0.16, 1, 0.3, 1] as const

type Mode = 'login' | 'register'

export function AuthCard({ install }: { install: PwaInstallState }) {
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

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!canSubmit || submitting) return
    setSubmitting(true)
    try {
      if (mode === 'register') {
        const { needsConfirmation } = await signUp(email, password)
        if (needsConfirmation) {
          toast.success('Revisá tu correo para confirmar la cuenta.', { duration: 5000 })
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
    <div className="glass glow-brand rounded-[26px] p-5 ring-1 ring-white/50 dark:ring-white/5">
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
                    ? 'Google todavía no está habilitado en Supabase. Falta configurar el provider en el dashboard.'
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
