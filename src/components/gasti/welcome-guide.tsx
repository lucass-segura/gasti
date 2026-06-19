import { CreditCard, PiggyBank, Plus, Receipt, Repeat } from 'lucide-react'
import { GastiCharacter } from '#/components/brand/gasti-character'
import { GlassCard } from '#/components/ui-ext/glass-card'
import { MaskedSlideReveal } from '#/components/ui-ext/masked-slide-reveal'
import { Stagger, StaggerItem } from '#/components/ui-ext/motion'

const STEPS = [
  {
    icon: Receipt,
    color: '#FF5C7A',
    title: 'Anotá un gasto',
    desc: 'Tocá el botón + del centro. Suelto (el súper) o mensual (la luz).',
  },
  {
    icon: Repeat,
    color: '#7C5CFC',
    title: 'Sumá tus suscripciones',
    desc: 'Netflix, Spotify, alquiler… elegilas del catálogo en + → Suscripción.',
  },
  {
    icon: CreditCard,
    color: '#8B5CF6',
    title: 'Compraste en cuotas',
    desc: '¿Una moto en 12 cuotas? Cargala y seguí cuánto te falta.',
  },
  {
    icon: PiggyBank,
    color: '#3BC9FF',
    title: 'Sueldo, ahorro y metas',
    desc: 'Cargalos en Ajustes para ver el % que gastás y tu proyección.',
  },
]

export function WelcomeGuide({ name }: { name: string }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center pt-2 text-center">
        <GastiCharacter mood="feliz" size={132} />
        <h2 className="mt-3 text-2xl font-bold tracking-tight">
          <MaskedSlideReveal text={`¡Bienvenido, ${name}!`} className="justify-center" />
        </h2>
        <p className="mt-1.5 max-w-xs text-sm text-muted-foreground">
          Soy Gasti 🐙 Te ayudo a tener tus gastos, ingresos y ahorros bajo
          control. Empecemos:
        </p>
      </div>

      <Stagger className="space-y-3">
        {STEPS.map((s, i) => (
          <StaggerItem key={s.title}>
            <GlassCard className="flex items-start gap-3.5 p-4">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-bold"
                style={{ backgroundColor: `${s.color}22`, color: s.color }}
              >
                {i + 1}
              </span>
              <div>
                <p className="flex items-center gap-1.5 font-semibold">
                  <s.icon size={15} style={{ color: s.color }} /> {s.title}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
              </div>
            </GlassCard>
          </StaggerItem>
        ))}
      </Stagger>

      <div className="flex items-center justify-center gap-2 pt-1 text-sm text-muted-foreground">
        <span>Empezá tocando</span>
        <span className="flex h-7 w-7 items-center justify-center rounded-lg brand-gradient text-white">
          <Plus size={16} />
        </span>
      </div>
    </div>
  )
}
