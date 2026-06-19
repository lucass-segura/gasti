import { createFileRoute } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight, CreditCard } from 'lucide-react'
import { useMemo, useState } from 'react'
import { z } from 'zod'
import { BrandLogo } from '#/components/brand/brand-logo'
import { logoPropsFor } from '#/components/gasti/subscription-row'
import { DynamicIcon } from '#/components/icon'
import { GlassCard } from '#/components/ui-ext/glass-card'
import { Stagger, StaggerItem } from '#/components/ui-ext/motion'
import { useExpenses, useInstallments, useSubscriptions } from '#/hooks/use-gasti'
import { monthEvents, type CalendarEvent, type EventType } from '#/lib/calendar'
import { CATEGORY_BY_SLUG, categoryColor } from '#/lib/data/catalog'
import { formatMoney } from '#/lib/money'
import { cn } from '#/lib/utils'

const searchSchema = z.object({
  mes: z.string().regex(/^\d{4}-\d{2}$/).optional(),
})

export const Route = createFileRoute('/_app/calendario')({
  validateSearch: (s) => searchSchema.parse(s),
  component: Calendario,
})

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]
const DOW = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

type Filter = 'todo' | EventType
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'todo', label: 'Todo' },
  { key: 'subscription', label: 'Suscripciones' },
  { key: 'expense', label: 'Compras' },
  { key: 'installment', label: 'Cuotas' },
]

function Calendario() {
  const { mes } = Route.useSearch()
  const navigate = Route.useNavigate()
  const subs = useSubscriptions()
  const expenses = useExpenses()
  const installments = useInstallments()
  const [filter, setFilter] = useState<Filter>('todo')

  const now = new Date()
  const current = mes ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const [year, month] = current.split('-').map(Number)

  const setMonth = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1)
    navigate({ search: { mes: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` } })
  }

  const events = useMemo(
    () =>
      monthEvents(year, month, {
        subscriptions: subs.data ?? [],
        expenses: expenses.data ?? [],
        installments: installments.data ?? [],
      }),
    [subs.data, expenses.data, installments.data, year, month],
  )

  const filtered = useMemo(
    () => (filter === 'todo' ? events : events.filter((e) => e.type === filter)),
    [events, filter],
  )
  const daysWithEvents = useMemo(() => new Set(filtered.map((e) => e.day)), [filtered])

  const daysInMonth = new Date(year, month, 0).getDate()
  const firstDow = (new Date(year, month - 1, 1).getDay() + 6) % 7
  const cells = [...Array(firstDow).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)]
  const isThisMonth = year === now.getFullYear() && month === now.getMonth() + 1
  const today = now.getDate()

  const total = filtered.reduce((s, e) => s + (e.currency === 'ARS' ? e.amount : 0), 0)

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">
          {MESES[month - 1]} <span className="text-muted-foreground">{year}</span>
        </h1>
        <div className="flex gap-2">
          <NavBtn onClick={() => setMonth(-1)}><ChevronLeft size={18} /></NavBtn>
          <NavBtn onClick={() => setMonth(1)}><ChevronRight size={18} /></NavBtn>
        </div>
      </header>

      {/* Filtros */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={cn(
              'shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition active:scale-95',
              filter === f.key ? 'brand-gradient text-white' : 'glass text-muted-foreground',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <GlassCard className="p-4">
        <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[11px] text-muted-foreground">
          {DOW.map((d, i) => (<span key={i}>{d}</span>))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, i) => {
            const has = day != null && daysWithEvents.has(day)
            const isToday = isThisMonth && day === today
            return (
              <div
                key={i}
                className={cn(
                  'flex aspect-square items-center justify-center rounded-xl text-sm',
                  day == null && 'opacity-0',
                  has && !isToday && 'bg-brand-violet/12 font-medium text-foreground',
                  isToday && 'brand-gradient font-bold text-white',
                )}
              >
                <span>{day}</span>
              </div>
            )
          })}
        </div>
      </GlassCard>

      <section>
        <div className="mb-2 flex items-center justify-between px-1">
          <h2 className="font-semibold">Este mes</h2>
          {total > 0 && (
            <span className="text-sm text-muted-foreground tabular">
              {formatMoney(total, 'ARS')} en ARS
            </span>
          )}
        </div>
        {filtered.length === 0 ? (
          <GlassCard className="p-6 text-center text-sm text-muted-foreground">
            No hay movimientos este mes.
          </GlassCard>
        ) : (
          <GlassCard className="p-1.5">
            <Stagger>
              {filtered.map((e, idx) => (
                <StaggerItem key={`${e.type}-${e.id}-${idx}`}>
                  <EventRow event={e} month={month} />
                </StaggerItem>
              ))}
            </Stagger>
          </GlassCard>
        )}
      </section>
    </div>
  )
}

const TYPE_LABEL: Record<EventType, string> = {
  subscription: 'Suscripción',
  expense: 'Compra',
  installment: 'Cuota',
}

function EventRow({ event, month }: { event: CalendarEvent; month: number }) {
  const color = categoryColor(event.categorySlug)
  return (
    <div className="flex items-center gap-3 rounded-2xl p-3">
      {event.type === 'subscription' && event.sub ? (
        <BrandLogo {...logoPropsFor(event.sub)} size={40} />
      ) : (
        <span
          className="flex h-10 w-10 items-center justify-center rounded-xl"
          style={{ backgroundColor: `${color}22`, color }}
        >
          {event.type === 'installment' ? (
            <CreditCard size={18} />
          ) : (
            <DynamicIcon name={CATEGORY_BY_SLUG[event.categorySlug]?.icon} size={18} />
          )}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold leading-tight">{event.name}</p>
        <p className="text-xs text-muted-foreground">
          {event.day} de {MESES[month - 1]} · {TYPE_LABEL[event.type]}
        </p>
      </div>
      <p className="font-semibold tabular">{formatMoney(event.amount, event.currency)}</p>
    </div>
  )
}

function NavBtn({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-9 w-9 items-center justify-center rounded-xl glass text-foreground/80 transition active:scale-90"
    >
      {children}
    </button>
  )
}
