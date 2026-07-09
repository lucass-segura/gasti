import { Link, createFileRoute } from '@tanstack/react-router'
import { addMonths, differenceInCalendarMonths, parseISO } from 'date-fns'
import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { MonthlyBars } from '#/components/gasti/bar-chart'
import { ProjectionChart } from '#/components/gasti/projection-chart'
import { DynamicIcon } from '#/components/icon'
import { CountUp } from '#/components/ui-ext/count-up'
import { GlassCard } from '#/components/ui-ext/glass-card'
import { Stagger, StaggerItem } from '#/components/ui-ext/motion'
import {
  useDisplayCurrency,
  useExpenses,
  useInstallments,
  usePriceChanges,
  useRateValue,
  useSavingsAdjustments,
  useSavingsConfig,
  useSubscriptions,
} from '#/hooks/use-gasti'
import { currentMonthISO, toISODay } from '#/lib/billing'
import { CATEGORY_BY_SLUG } from '#/lib/data/catalog'
import { convert, formatMoney } from '#/lib/money'
import { projectSavings } from '#/lib/projection'
import { breakdownByCategoryRange, expenseSeriesRange } from '#/lib/summary'
import { cn } from '#/lib/utils'

export const Route = createFileRoute('/_app/analytics')({ component: Analytics })

const ordOf = (iso: string) => {
  const [y, m] = iso.split('-').map(Number)
  return y * 12 + (m - 1)
}

type Slice = 'todo' | 'subs' | 'compras' | 'cuotas'
const SLICES: { key: Slice; label: string }[] = [
  { key: 'todo', label: 'Todo' },
  { key: 'subs', label: 'Suscripciones' },
  { key: 'compras', label: 'Compras' },
  { key: 'cuotas', label: 'Cuotas' },
]

function Analytics() {
  const now = new Date()
  const [preset, setPreset] = useState(12)
  const [slice, setSlice] = useState<Slice>('todo')

  const from = currentMonthISO()
  const to = toISODay(addMonths(now, preset))

  const displayCurrency = useDisplayCurrency()
  const rate = useRateValue()
  const dc = displayCurrency
  const savings = useSavingsConfig().data ?? []
  const adjustments = useSavingsAdjustments().data ?? []
  const subs = useSubscriptions().data ?? []
  const expenses = useExpenses().data ?? []
  const installments = useInstallments().data ?? []
  const priceChanges = usePriceChanges().data ?? []

  const src = { subscriptions: subs, expenses, installments }

  const expenseSeries = useMemo(
    () => expenseSeriesRange(src, dc, rate, from, to, priceChanges),
    [subs, expenses, installments, priceChanges, dc, rate, from, to],
  )
  // La serie incluye el mes actual Y el mes final: dividir por su largo real
  // (no por el preset) para que el promedio mensual cierre con el total.
  const monthsInRange = Math.max(1, expenseSeries.length)
  const totalSpent = expenseSeries.reduce((s, p) => s + p.value, 0)
  const avgMonthly = totalSpent / monthsInRange

  const { savingsData, projectedTotal } = useMemo(() => {
    const balance = savings.reduce((s, c) => s + convert(c.currentBalance, c.currency, dc, rate), 0)
    const base = savings.reduce((s, c) => s + convert(c.monthlyBase, c.currency, dc, rate), 0)
    const convAdj = adjustments.map((a) => ({ ...a, amount: convert(a.amount, a.currency, dc, rate) }))
    const horizon = Math.max(1, differenceInCalendarMonths(parseISO(to), now))
    const series = projectSavings({ currentBalance: balance, monthlyBase: base, adjustments: convAdj }, horizon)
    const fromOrd = ordOf(from)
    const toOrd = ordOf(to)
    const filtered = series.filter((p) => {
      const o = ordOf(p.monthISO)
      return o >= fromOrd && o <= toOrd
    })
    const data = (filtered.length ? filtered : series).map((p) => ({ time: p.monthISO, value: Math.round(p.value) }))
    return { savingsData: data, projectedTotal: series[series.length - 1]?.value ?? balance }
  }, [savings, adjustments, rate, dc, from, to])

  const savingsFirst = savingsData[0]?.value ?? 0
  const savingsLast = savingsData[savingsData.length - 1]?.value ?? savingsFirst
  const savingsFlat = savingsData.length < 2 || savingsLast === savingsFirst

  /* Desglose por categoría, filtrable por tipo de gasto */
  const sliceSrc = useMemo(() => {
    if (slice === 'subs') return { subscriptions: subs, expenses: [], installments: [] }
    if (slice === 'compras') return { subscriptions: [], expenses, installments: [] }
    if (slice === 'cuotas') return { subscriptions: [], expenses: [], installments }
    return src
  }, [slice, subs, expenses, installments])

  const catRange = useMemo(
    () => breakdownByCategoryRange(sliceSrc, dc, rate, from, to, priceChanges),
    [sliceSrc, priceChanges, dc, rate, from, to],
  )
  const sliceTotal = catRange.reduce((s, c) => s + c.amount, 0)

  const fmt = (n: number) => formatMoney(n, displayCurrency)

  return (
    <div className="space-y-4">
      <h1 className="pt-2 text-2xl font-bold tracking-tight">Análisis</h1>

      {/* Card violeta destacada: resumen del período */}
      <div className="glow-neon rounded-[28px] bg-pop p-6 text-white">
        <div className="flex items-center justify-between gap-2">
          <p className="text-lg font-bold tracking-tight">Tu plata en el tiempo</p>
          <span className="tabular rounded-full bg-white px-3 py-1.5 text-xs font-bold text-pop whitespace-nowrap">
            ~{fmt(avgMonthly)}/mes
          </span>
        </div>

        {/* Números apilados: con montos grandes (30-40M) no entran lado a lado */}
        <div className="mt-5 space-y-4">
          <div>
            <p className="text-sm font-semibold text-white/70">Gasto total</p>
            <p className="tabular mt-1 text-xl font-bold leading-none tracking-tight">
              <CountUp value={totalSpent} format={fmt} />
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-white/70">Ahorro proyectado</p>
            <p className="tabular mt-1 text-xl font-bold leading-none tracking-tight">
              <CountUp value={projectedTotal} format={fmt} />
            </p>
          </div>
        </div>

        <div className="mt-6 flex gap-2.5">
          {[6, 12, 24].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setPreset(m)}
              className={cn(
                'relative h-11 flex-1 rounded-full text-sm font-semibold transition active:scale-[0.98]',
                preset === m ? 'text-white' : 'bg-white/20 text-white',
              )}
            >
              {preset === m && (
                <motion.span
                  layoutId="analytics-preset"
                  transition={{ type: 'spring', bounce: 0.22, duration: 0.5 }}
                  className="absolute inset-0 rounded-full bg-ink"
                />
              )}
              <span className="relative">{m} meses</span>
            </button>
          ))}
        </div>
      </div>

      {/* Dónde se va la plata: lo más importante, arriba de todo */}
      <GlassCard className="p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold tracking-tight">Dónde se va la plata</h2>
          <span className="text-sm font-medium text-muted-foreground">{preset} meses</span>
        </div>

        <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1">
          {SLICES.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setSlice(s.key)}
              className={cn(
                'chip relative shrink-0 px-4 py-2 text-sm transition active:scale-95',
                slice === s.key && 'font-semibold text-neon-ink',
              )}
            >
              {slice === s.key && (
                <motion.span
                  layoutId="analytics-slice"
                  transition={{ type: 'spring', bounce: 0.22, duration: 0.5 }}
                  className="absolute inset-0 rounded-full bg-neon"
                />
              )}
              <span className="relative">{s.label}</span>
            </button>
          ))}
        </div>

        {catRange.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No hay movimientos de este tipo en el período.
          </p>
        ) : (
          <Stagger key={slice} className="mt-4 space-y-4">
            {catRange.map((c) => {
              const pct = sliceTotal > 0 ? (c.amount / sliceTotal) * 100 : 0
              return (
                <StaggerItem key={c.slug} className="flex items-center gap-3">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: `${c.color}1f`, color: c.color }}
                  >
                    <DynamicIcon name={CATEGORY_BY_SLUG[c.slug]?.icon ?? 'tag'} size={19} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate font-bold leading-tight">{c.name}</p>
                      <p className="tabular shrink-0 font-bold">{fmt(c.amount)}</p>
                    </div>
                    <div className="mt-0.5 flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
                      <span className="tabular">~{fmt(c.amount / monthsInRange)}/mes</span>
                      <span className="tabular">{Math.round(pct)}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: c.color }}
                      />
                    </div>
                  </div>
                </StaggerItem>
              )
            })}
          </Stagger>
        )}
      </GlassCard>

      {/* Gasto en el tiempo */}
      <GlassCard className="p-5">
        <h2 className="mb-4 text-lg font-bold tracking-tight">Gasto en el tiempo</h2>
        <MonthlyBars data={expenseSeries} format={fmt} />
      </GlassCard>

      {/* Ahorro en el tiempo */}
      <GlassCard className="p-5">
        <h2 className="text-lg font-bold tracking-tight">Ahorro en el tiempo</h2>
        {savingsFlat ? (
          <p className="mt-3 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
            Cargá tu aporte mensual en{' '}
            <Link to="/ahorros" className="font-semibold text-foreground underline underline-offset-2">
              Ahorros
            </Link>{' '}
            y acá ves cuánta plata vas a tener en {preset} meses.
          </p>
        ) : (
          <>
            <div className="mt-3 space-y-1.5">
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-muted-foreground">Hoy</span>
                <span className="tabular font-semibold">{fmt(savingsFirst)}</span>
              </div>
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-muted-foreground">En {preset} meses</span>
                <span className="tabular font-bold text-positive">{fmt(savingsLast)}</span>
              </div>
            </div>
            <div className="mt-3">
              <ProjectionChart data={savingsData} />
            </div>
          </>
        )}
      </GlassCard>
    </div>
  )
}
