import { Link, createFileRoute } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { SubscriptionRow } from '#/components/gasti/subscription-row'
import { CountUp } from '#/components/ui-ext/count-up'
import { GlassCard } from '#/components/ui-ext/glass-card'
import { Stagger, StaggerItem } from '#/components/ui-ext/motion'
import { Skeleton } from '#/components/ui/skeleton'
import { useDisplayCurrency, useRateValue, useSubscriptions } from '#/hooks/use-gasti'
import { CATEGORY_BY_SLUG } from '#/lib/data/catalog'
import { formatMoney } from '#/lib/money'
import { computeMonthlyTotal } from '#/lib/summary'
import { cn } from '#/lib/utils'

export const Route = createFileRoute('/_app/suscripciones/')({ component: List })

function List() {
  const subs = useSubscriptions()
  const displayCurrency = useDisplayCurrency()
  const rate = useRateValue()
  const [filter, setFilter] = useState<string | null>(null)

  const all = subs.data ?? []
  const total = computeMonthlyTotal(
    { subscriptions: all, expenses: [], installments: [] },
    displayCurrency,
    rate,
  )

  const categories = useMemo(() => {
    const present = [...new Set(all.map((s) => s.categorySlug))]
    return present
      .map((slug) => CATEGORY_BY_SLUG[slug])
      .filter(Boolean)
      .sort((a, b) => a.sortOrder - b.sortOrder)
  }, [all])

  const visible = useMemo(() => {
    const list = filter ? all.filter((s) => s.categorySlug === filter) : all
    return [...list].sort((a, b) => a.nextChargeDate.localeCompare(b.nextChargeDate))
  }, [all, filter])

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Suscripciones</h1>
        <Link
          to="/suscripciones/nueva"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-neon transition active:scale-90 dark:ring-1 dark:ring-white/15"
          aria-label="Agregar"
        >
          <Plus size={18} />
        </Link>
      </header>

      <GlassCard className="p-4">
        <p className="text-sm text-muted-foreground">Total mensual estimado</p>
        {subs.isLoading ? (
          <Skeleton className="mt-1 h-8 w-36" />
        ) : (
          <p className="text-2xl font-bold tracking-tight">
            <CountUp value={total} format={(n) => formatMoney(n, displayCurrency)} />
          </p>
        )}
        <p className="mt-1 text-xs text-muted-foreground">
          {all.length} {all.length === 1 ? 'suscripción' : 'suscripciones'}
        </p>
      </GlassCard>

      {categories.length > 0 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <Chip active={filter === null} onClick={() => setFilter(null)}>
            Todas
          </Chip>
          {categories.map((c) => (
            <Chip
              key={c.slug}
              active={filter === c.slug}
              onClick={() => setFilter(c.slug)}
            >
              {c.name}
            </Chip>
          ))}
        </div>
      )}

      {subs.isLoading ? (
        <GlassCard className="space-y-3 p-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </GlassCard>
      ) : visible.length === 0 ? (
        <GlassCard className="p-8 text-center">
          <p className="text-sm text-muted-foreground">No hay suscripciones acá.</p>
          <Link
            to="/suscripciones/nueva"
            className="mt-2 inline-block text-sm text-brand-cyan"
          >
            Agregar una
          </Link>
        </GlassCard>
      ) : (
        <GlassCard className="p-1.5">
          <Stagger>
            {visible.map((sub) => (
              <StaggerItem key={sub.id}>
                <SubscriptionRow sub={sub} />
              </StaggerItem>
            ))}
          </Stagger>
        </GlassCard>
      )}
    </div>
  )
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition active:scale-95',
        active ? 'chip chip-on' : 'chip bg-card text-muted-foreground',
      )}
    >
      {children}
    </button>
  )
}
