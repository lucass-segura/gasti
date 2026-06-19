import { createFileRoute } from '@tanstack/react-router'
import { addMonths, differenceInCalendarMonths, parseISO } from 'date-fns'
import { useMemo, useState } from 'react'
import { MonthlyBars } from '#/components/gasti/bar-chart'
import { ProjectionChart } from '#/components/gasti/projection-chart'
import { CountUp } from '#/components/ui-ext/count-up'
import { GlassCard } from '#/components/ui-ext/glass-card'
import { Input } from '#/components/ui/input'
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
import { convert, formatMoney } from '#/lib/money'
import { projectSavings } from '#/lib/projection'
import { breakdownByCategoryRange, expenseSeriesRange } from '#/lib/summary'
import { cn } from '#/lib/utils'

export const Route = createFileRoute('/_app/analytics')({ component: Analytics })

const ordOf = (iso: string) => {
  const [y, m] = iso.split('-').map(Number)
  return y * 12 + (m - 1)
}

function Analytics() {
  const now = new Date()
  const [from, setFrom] = useState(currentMonthISO())
  const [to, setTo] = useState(toISODay(addMonths(now, 12)))

  const displayCurrency = useDisplayCurrency()
  const rate = useRateValue()
  const dc = displayCurrency
  const savings = useSavingsConfig().data ?? []
  const adjustments = useSavingsAdjustments().data ?? []
  const subs = useSubscriptions().data ?? []
  const expenses = useExpenses().data ?? []
  const installments = useInstallments().data ?? []
  const priceChanges = usePriceChanges().data ?? []

  const setPreset = (months: number) => {
    setFrom(currentMonthISO())
    setTo(toISODay(addMonths(now, months)))
  }

  const src = { subscriptions: subs, expenses, installments }

  const expenseSeries = useMemo(
    () => expenseSeriesRange(src, dc, rate, from, to, priceChanges),
    [subs, expenses, installments, priceChanges, dc, rate, from, to],
  )
  const totalSpent = expenseSeries.reduce((s, p) => s + p.value, 0)
  const avgMonthly = expenseSeries.length ? totalSpent / expenseSeries.length : 0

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

  const catRange = useMemo(
    () => breakdownByCategoryRange(src, dc, rate, from, to, priceChanges),
    [subs, expenses, installments, priceChanges, dc, rate, from, to],
  )

  const fmt = (n: number) => formatMoney(n, displayCurrency)

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>

      {/* Rango de fechas */}
      <GlassCard className="space-y-3 p-4">
        <div className="flex gap-2">
          {[
            { label: '6m', m: 6 },
            { label: '12m', m: 12 },
            { label: '24m', m: 24 },
          ].map((p) => (
            <button
              key={p.m}
              type="button"
              onClick={() => setPreset(p.m)}
              className={cn(
                'flex-1 rounded-xl py-1.5 text-sm font-medium transition',
                from === currentMonthISO() && to === toISODay(addMonths(now, p.m))
                  ? 'brand-gradient text-white'
                  : 'glass text-muted-foreground',
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground">Desde</label>
            <Input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground">Hasta</label>
            <Input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
      </GlassCard>

      {/* Resumen del rango */}
      <div className="grid grid-cols-2 gap-3">
        <GlassCard className="p-4">
          <p className="text-xs text-muted-foreground">Gasto total del rango</p>
          <p className="mt-0.5 text-xl font-bold tracking-tight">
            <CountUp value={totalSpent} format={fmt} />
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">~{fmt(avgMonthly)}/mes</p>
        </GlassCard>
        <GlassCard className="p-4">
          <p className="text-xs text-muted-foreground">Ahorro proyectado</p>
          <p className="mt-0.5 text-xl font-bold tracking-tight text-positive">
            <CountUp value={projectedTotal} format={fmt} />
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">al final del rango</p>
        </GlassCard>
      </div>

      {/* Gasto en el tiempo */}
      <GlassCard className="p-5">
        <p className="text-sm text-muted-foreground">Gasto en el tiempo</p>
        <p className="mb-1 text-xs text-muted-foreground/80">
          Suscripciones + gastos + cuotas. Baja cuando saldás una compra.
        </p>
        <div className="mt-2">
          <MonthlyBars data={expenseSeries} />
        </div>
      </GlassCard>

      {/* Ahorro en el tiempo */}
      <GlassCard className="p-5">
        <p className="text-sm text-muted-foreground">Ahorro en el tiempo</p>
        <div className="mt-2">
          <ProjectionChart data={savingsData} />
        </div>
      </GlassCard>

      {/* Dónde se va la plata */}
      <section>
        <h2 className="mb-2 px-1 font-semibold">Dónde se va la plata</h2>
        {catRange.length === 0 ? (
          <GlassCard className="p-6 text-center text-sm text-muted-foreground">
            Cargá gastos o suscripciones para ver el desglose.
          </GlassCard>
        ) : (
          <GlassCard className="space-y-3.5 p-4">
            {catRange.map((c) => {
              const pct = totalSpent > 0 ? (c.amount / totalSpent) * 100 : 0
              return (
                <div key={c.slug}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span>{c.name}</span>
                    <span className="tabular text-muted-foreground">
                      {Math.round(pct)}% · {fmt(c.amount)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: c.color }} />
                  </div>
                </div>
              )
            })}
          </GlassCard>
        )}
      </section>
    </div>
  )
}
