/**
 * AccessGate: puerta de entrada post-login.
 *
 *  1. Sin username  → lo crea (aparece en el home, sin $).
 *  2. Sin PIN       → lo elige y lo repite (obligatorio, no se puede saltear).
 *  3. PIN vencido   → lo pide de nuevo (pasó más de 1 hora del último uso).
 *
 * El "vencimiento" se evalúa SOLO por eventos (montaje y volver a la app con
 * visibilitychange/focus) — nada de intervalos ni polling. Cada validación
 * exitosa persiste pin_last_used_at en la misma fila del perfil.
 */
import { Delete, LogOut } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useReducer, useState, type ReactNode } from 'react'
import { GastiCharacter } from '#/components/brand/gasti-character'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Skeleton } from '#/components/ui/skeleton'
import { useProfile, useUpdateProfile } from '#/hooks/use-gasti'
import { useAuth } from '#/lib/auth/context'
import { PIN_WINDOW_MS, hashPin, pinIsFresh } from '#/lib/auth/pin'
import { cn } from '#/lib/utils'

const EASE = [0.16, 1, 0.3, 1] as const

export function AccessGate({ children }: { children: ReactNode }) {
  const { session, signOut } = useAuth()
  const { data: profile, isLoading } = useProfile()
  const [unlockedUntil, setUnlockedUntil] = useState<number | null>(null)
  const [, revalidate] = useReducer((x: number) => x + 1, 0)

  // Si el último uso del PIN sigue fresco, entrar directo.
  useEffect(() => {
    if (profile?.pinLastUsedAt && pinIsFresh(profile.pinLastUsedAt)) {
      setUnlockedUntil(new Date(profile.pinLastUsedAt).getTime() + PIN_WINDOW_MS)
    }
  }, [profile?.pinLastUsedAt])

  // Re-chequear al volver a la app (sin polling: solo eventos).
  useEffect(() => {
    const check = () => {
      if (document.visibilityState === 'visible') revalidate()
    }
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    return () => {
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
    }
  }, [])

  if (!session) return <>{children}</>
  if (isLoading || !profile) {
    return (
      <GateShell>
        <Skeleton className="mx-auto h-24 w-24 rounded-full" />
        <Skeleton className="mx-auto mt-6 h-6 w-48 rounded-lg" />
      </GateShell>
    )
  }

  if (!profile.username) {
    return <UsernameStep onSaved={() => revalidate()} />
  }
  if (!profile.pinHash) {
    return (
      <PinStep
        mode="create"
        userId={profile.id}
        onUnlocked={(until) => setUnlockedUntil(until)}
      />
    )
  }

  const locked = unlockedUntil == null || Date.now() > unlockedUntil
  if (locked) {
    return (
      <PinStep
        mode="enter"
        userId={profile.id}
        pinHash={profile.pinHash}
        username={profile.username}
        onUnlocked={(until) => setUnlockedUntil(until)}
        onSignOut={() => void signOut()}
      />
    )
  }

  return <>{children}</>
}

function GateShell({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[var(--bg-base)] px-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-safe">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE }}
        className="w-full max-w-sm"
      >
        {children}
      </motion.div>
    </div>
  )
}

// ── Paso 1: nombre de usuario ──────────────────────────────────────────
function UsernameStep({ onSaved }: { onSaved: () => void }) {
  const update = useUpdateProfile()
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)

  const clean = value.trim().toLowerCase().replace(/\s+/g, '')
  const valid = /^[a-z0-9_]{3,20}$/.test(clean)

  const save = () => {
    if (!valid) {
      setError('De 3 a 20 caracteres: letras, números o _')
      return
    }
    update.mutate(
      { username: clean },
      {
        onSuccess: onSaved,
        onError: (e) => {
          setError(
            /duplicate|unique|23505/i.test(String(e))
              ? 'Ese nombre ya está en uso, probá otro.'
              : 'No se pudo guardar, probá de nuevo.',
          )
        },
      },
    )
  }

  return (
    <GateShell>
      <div className="text-center">
        <GastiCharacter mood="feliz" size={110} className="mx-auto" />
        <h1 className="mt-5 text-2xl font-bold tracking-tight">
          Elegí tu nombre de usuario
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Así te vamos a saludar en el inicio.
        </p>
      </div>

      <div className="mt-7 space-y-3">
        <Input
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setError(null)
          }}
          onKeyDown={(e) => e.key === 'Enter' && save()}
          autoFocus
          autoCapitalize="none"
          autoComplete="username"
          placeholder="ej. lucassegura"
          className="text-center text-lg font-semibold"
        />
        {error && <p className="text-center text-sm text-alert">{error}</p>}
        <Button
          className="btn-neon w-full"
          size="lg"
          disabled={!valid}
          loading={update.isPending}
          loadingText="Guardando…"
          onClick={save}
        >
          Continuar
        </Button>
      </div>
    </GateShell>
  )
}

// ── Pasos 2 y 3: crear PIN / desbloquear con PIN ───────────────────────
function PinStep({
  mode,
  userId,
  pinHash,
  username,
  onUnlocked,
  onSignOut,
}: {
  mode: 'create' | 'enter'
  userId: string
  pinHash?: string
  username?: string
  onUnlocked: (until: number) => void
  onSignOut?: () => void
}) {
  const update = useUpdateProfile()
  const [pin, setPin] = useState('')
  const [first, setFirst] = useState<string | null>(null) // fase "repetilo" al crear
  const [error, setError] = useState<string | null>(null)
  const [shake, setShake] = useState(0)
  const [busy, setBusy] = useState(false)

  const fail = (msg: string) => {
    setError(msg)
    setShake((s) => s + 1)
    setPin('')
  }

  const complete = async (full: string) => {
    setBusy(true)
    try {
      if (mode === 'create') {
        if (first == null) {
          setFirst(full)
          setPin('')
          setError(null)
          return
        }
        if (full !== first) {
          setFirst(null)
          fail('No coinciden — arranquemos de nuevo.')
          return
        }
        const now = new Date().toISOString()
        const hash = await hashPin(userId, full)
        await update.mutateAsync({ pinHash: hash, pinLastUsedAt: now })
        onUnlocked(Date.now() + PIN_WINDOW_MS)
      } else {
        const hash = await hashPin(userId, full)
        if (hash !== pinHash) {
          fail('PIN incorrecto')
          return
        }
        const now = new Date().toISOString()
        // Registrar el uso: si falla la red igual desbloqueamos localmente.
        update.mutate({ pinLastUsedAt: now })
        onUnlocked(Date.now() + PIN_WINDOW_MS)
      }
    } finally {
      setBusy(false)
    }
  }

  const push = (d: string) => {
    if (busy || pin.length >= 4) return
    const next = pin + d
    setPin(next)
    setError(null)
    if (next.length === 4) void complete(next)
  }
  const pop = () => setPin((p) => p.slice(0, -1))

  const title =
    mode === 'enter'
      ? `Hola de nuevo${username ? `, ${username}` : ''} 👋`
      : first == null
        ? 'Creá tu PIN de acceso'
        : 'Repetí el PIN'
  const subtitle =
    mode === 'enter'
      ? 'Ingresá tu PIN de 4 dígitos.'
      : first == null
        ? 'Con 4 dígitos protegés tus finanzas al volver a entrar.'
        : 'Una vez más para confirmarlo.'

  return (
    <GateShell>
      <div className="text-center">
        <GastiCharacter mood="ahorros" size={96} className="mx-auto" />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: EASE }}
          >
            <h1 className="mt-5 text-2xl font-bold tracking-tight">{title}</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Puntos del PIN */}
      <motion.div
        key={shake}
        animate={{ x: shake ? [0, -12, 12, -7, 7, 0] : 0 }}
        transition={{ duration: 0.4 }}
        className="mt-7 flex justify-center gap-4"
      >
        {[0, 1, 2, 3].map((i) => (
          <motion.span
            key={i}
            animate={{ scale: pin.length === i + 1 ? [1, 1.35, 1] : 1 }}
            transition={{ duration: 0.22 }}
            className={cn(
              'h-4 w-4 rounded-full border-2 transition-colors duration-150',
              i < pin.length ? 'border-neon bg-neon' : 'border-muted-foreground/40',
            )}
          />
        ))}
      </motion.div>
      <p className={cn('mt-3 h-5 text-center text-sm text-alert', !error && 'invisible')}>
        {error ?? '.'}
      </p>

      {/* Teclado numérico */}
      <div className="mx-auto mt-4 grid w-full max-w-[280px] grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k, i) =>
          k === '' ? (
            <span key={i} />
          ) : (
            <button
              key={i}
              type="button"
              disabled={busy}
              onClick={() => (k === 'del' ? pop() : push(k))}
              aria-label={k === 'del' ? 'Borrar' : k}
              className={cn(
                'flex h-16 items-center justify-center rounded-full text-2xl font-bold transition active:scale-90',
                k === 'del' ? 'text-muted-foreground' : 'glass',
              )}
            >
              {k === 'del' ? <Delete size={24} /> : k}
            </button>
          ),
        )}
      </div>

      {mode === 'enter' && (
        <div className="mt-7 flex items-center justify-center gap-6 text-sm">
          <button
            type="button"
            onClick={onSignOut}
            className="flex items-center gap-1.5 text-muted-foreground transition active:scale-95"
          >
            <LogOut size={15} /> Cerrar sesión
          </button>
        </div>
      )}
    </GateShell>
  )
}
