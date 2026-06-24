import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  ChevronRight,
  LogOut,
  PiggyBank,
  Repeat,
  RotateCcw,
  Wallet,
} from 'lucide-react'
import { useState } from 'react'
import { CurrencyToggle } from '#/components/gasti/currency-toggle'
import { ThemeToggle } from '#/components/theme/theme-toggle'
import { GlassCard } from '#/components/ui-ext/glass-card'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '#/components/ui/dialog'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { Switch } from '#/components/ui/switch'
import {
  useAlertSettings,
  useProfile,
  useUpdateAlertSettings,
  useUpdateProfile,
} from '#/hooks/use-gasti'
import { useAuth } from '#/lib/auth/context'
import { resetData } from '#/lib/data'

export const Route = createFileRoute('/_app/ajustes')({ component: Ajustes })

function Ajustes() {
  const { signOut } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight">Ajustes</h1>

      <ProfileSection />

      {/* Atajos: acceso persistente a las vistas que no están en la barra inferior */}
      <section className="space-y-2">
        <h2 className="px-1 text-sm font-semibold text-muted-foreground">Atajos</h2>
        <div className="grid grid-cols-2 gap-3">
          <NavCard to="/ingresos" icon={Wallet} color="#3BC9FF" label="Ingresos" />
          <NavCard to="/ahorros" icon={PiggyBank} color="#22C55E" label="Ahorros y metas" />
          <NavCard
            to="/suscripciones"
            icon={Repeat}
            color="#7C5CFC"
            label="Suscripciones"
            className="col-span-2"
          />
        </div>
      </section>

      <AlertSection />

      <GlassCard className="p-4 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">Modo offline</p>
        <p className="mt-1">
          Estás usando la cache local (sin conexión). Para sincronizar con la nube
          y habilitar Google, seguí <code>CONNECTION.md</code>.
        </p>
      </GlassCard>

      <ResetSection />

      <Button
        variant="secondary"
        className="w-full"
        onClick={async () => {
          await signOut()
          navigate({ to: '/' })
        }}
      >
        <LogOut className="mr-2" size={16} /> Cerrar sesión
      </Button>
    </div>
  )
}

function NavCard({
  to,
  icon: Icon,
  color,
  label,
  className,
}: {
  to: '/ingresos' | '/ahorros' | '/suscripciones'
  icon: typeof Wallet
  color: string
  label: string
  className?: string
}) {
  return (
    <Link to={to} className={className}>
      <GlassCard className="flex h-full items-center justify-between p-4">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl"
            style={{ backgroundColor: `${color}22`, color }}
          >
            <Icon size={18} />
          </span>
          <span className="text-sm font-semibold">{label}</span>
        </div>
        <ChevronRight size={16} className="text-muted-foreground" />
      </GlassCard>
    </Link>
  )
}

// ── Perfil ──
function ProfileSection() {
  const { data: profile } = useProfile()
  const update = useUpdateProfile()
  const [name, setName] = useState('')
  const value = name || profile?.fullName || ''

  return (
    <GlassCard className="space-y-4 p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl brand-gradient text-xl font-bold text-white">
          {(profile?.fullName ?? 'P').charAt(0).toUpperCase()}
        </span>
        <div>
          <p className="font-semibold">{profile?.fullName ?? 'Pocholo'}</p>
          <p className="text-xs text-muted-foreground">{profile?.email}</p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="name">Nombre</Label>
        <div className="flex gap-2">
          <Input id="name" value={value} onChange={(e) => setName(e.target.value)} />
          <Button
            variant="secondary"
            disabled={!name || name === profile?.fullName}
            loading={update.isPending}
            onClick={() => update.mutate({ fullName: name })}
          >
            Guardar
          </Button>
        </div>
      </div>

      <Row label="Moneda de visualización">
        <CurrencyToggle />
      </Row>
      <Row label="Tema">
        <ThemeToggle />
      </Row>
    </GlassCard>
  )
}

// ── Alertas ──
function AlertSection() {
  const { data } = useAlertSettings()
  const update = useUpdateAlertSettings()
  const [pct, setPct] = useState<number | null>(null)
  const current = pct ?? data?.salaryThresholdPct ?? 70

  return (
    <GlassCard className="space-y-4 p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-semibold">Alerta de gasto</p>
          <p className="text-xs text-muted-foreground">
            Avisar cuando el gasto supere un % del sueldo.
          </p>
        </div>
        <Switch
          checked={data?.enabled ?? true}
          onCheckedChange={(v) => update.mutate({ enabled: v })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="thr">Umbral (% del sueldo)</Label>
        <div className="flex gap-2">
          <Input
            id="thr"
            type="number"
            min={1}
            max={100}
            value={current}
            onChange={(e) => setPct(Math.min(100, Math.max(1, Number(e.target.value) || 1)))}
          />
          <Button
            variant="secondary"
            disabled={pct == null || pct === data?.salaryThresholdPct}
            loading={update.isPending}
            onClick={() => update.mutate({ salaryThresholdPct: current })}
          >
            Guardar
          </Button>
        </div>
      </div>
    </GlassCard>
  )
}

// ── Empezar de cero ──
function ResetSection() {
  const [open, setOpen] = useState(false)
  const [working, setWorking] = useState(false)

  const reset = async () => {
    setWorking(true)
    await resetData()
    window.location.href = '/'
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" className="w-full text-alert hover:text-alert">
          <RotateCcw className="mr-2" size={16} /> Empezar de cero
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Borrar todos los datos?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Se eliminan suscripciones, gastos, cuotas, ingresos y ahorros de este
          dispositivo. No se puede deshacer.
        </p>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)} disabled={working}>
            Cancelar
          </Button>
          <Button className="bg-alert text-white hover:bg-alert/90" onClick={reset} disabled={working}>
            Borrar todo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm">{label}</span>
      {children}
    </div>
  )
}
