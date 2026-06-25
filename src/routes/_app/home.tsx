import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  ChevronRight,
  CreditCard,
  PiggyBank,
  Receipt,
  Repeat,
  Wallet,
} from 'lucide-react'
import { useMemo } from 'react'
import { GastiCharacter } from '#/components/brand/gasti-character'
import { CurrencyToggle } from '#/components/gasti/currency-toggle'
import { ExpenseRow } from '#/components/gasti/expense-row'
import { InstallmentCard } from '#/components/gasti/installment-card'
import { NotificationsBell } from '#/components/gasti/notifications'
import { useQuickAdd } from '#/components/gasti/quick-add-context'
import { SubscriptionRow } from '#/components/gasti/subscription-row'
import { WelcomeGuide } from '#/components/gasti/welcome-guide'
import { ThemeToggle } from '#/components/theme/theme-toggle'
import { AnimatedProgress } from '#/components/ui-ext/animated-progress'
import { CountUp } from '#/components/ui-ext/count-up'
import { GlassCard } from '#/components/ui-ext/glass-card'
import { Stagger, StaggerItem } from '#/components/ui-ext/motion'
import { Skeleton } from '#/components/ui/skeleton'
import { useExpenses, useInstallments, useSubscriptions } from '#/hooks/use-gasti'
import { useSummary } from '#/hooks/use-summary'
import { useAuth } from '#/lib/auth/context'
import { formatMoney } from '#/lib/money'
import { installmentsRemaining } from '#/lib/summary'

export const Route = createFileRoute('/_app/home')({ component: Home })

function Home() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const quick = useQuickAdd()
  const { summary, isLoading, displayCurrency, threshold, alertEnabled } = useSummary()
  const subs = useSubscriptions()
  const expenses = useExpenses()
  const installments = useInstallments()

  const name = session?.displayName ?? 'che'

  const activeSubs = useMemo(
    () =>
      [...(subs.data ?? [])]
        .filter((s) => s.isActive)
        .sort((a, b) => a.nextChargeDate.localeCompare(b.nextChargeDate)),
    [subs.data],
  )
  const activeInstallments = useMemo(
    () => (installments.data ?? []).filter((i) => installmentsRemaining(i) > 0),
    [installments.data],
  )
  const recentExpenses = useMemo(
    () =>
      [...(expenses.data ?? [])]
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
        .slice(0, 4),
    [expenses.data],
  )

  const fmt = (n: number) => formatMoney(n, displayCurrency)
  const showAlert = alertEnabled && summary?.overThreshold
  const ready = !isLoading && summary != null
  const isEmpty =
    ready &&
    activeSubs.length === 0 &&
    (expenses.data?.length ?? 0) === 0 &&
    (installments.data?.length ?? 0) === 0 &&
    summary.income === 0 &&
    summary.savings === 0

  return (
    <div className="space-y-5">
      {/* Header estilo billetera */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <GastiCharacter mood="feliz" size={52} />
          <div className="min-w-0">
            <p className="text-xs leading-none text-muted-foreground">Hola,</p>
            <p className="truncate text-lg font-bold leading-tight">{name}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <NotificationsBell />
          <ThemeToggle />
        </div>
      </header>

      {isEmpty ? (
        <WelcomeGuide name={name} />
      ) : (
        <>
          {/* Card principal: gasto del mes */}
          <GlassCard glow className="p-5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm text-muted-foreground">Gasto del mes</p>
              <CurrencyToggle />
            </div>
            {!ready ? (
              <Skeleton className="mt-2 h-10 w-44" />
            ) : (
              <p className="mt-1 text-[2.6rem] font-bold leading-none tracking-tight">
                <CountUp value={summary.expenses} format={fmt} />
              </p>
            )}

            {summary && summary.income > 0 && (
              <div className="mt-5">
                <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{Math.round(summary.pctOfIncome)}% de tu sueldo</span>
                  <span>umbral {threshold}%</span>
                </div>
                <AnimatedProgress value={summary.pctOfIncome} tone={showAlert ? 'alert' : 'brand'} />
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Te queda para gastar</span>
                  <span className="font-semibold tabular text-positive">
                    {fmt(Math.max(0, summary.income - summary.expenses))}
                  </span>
                </div>
              </div>
            )}
          </GlassCard>

          {/* Accesos rápidos */}
          <div className="grid grid-cols-3 gap-3">
            <QuickTile icon={Receipt} color="#FF5C7A" label="Gasto" onClick={() => quick.open('gasto')} />
            <QuickTile icon={Repeat} color="#7C5CFC" label="Suscripción" onClick={() => navigate({ to: '/suscripciones/nueva' })} />
            <QuickTile icon={CreditCard} color="#8B5CF6" label="Cuota" onClick={() => quick.open('cuota')} />
          </div>

          {showAlert && (
            <GlassCard className="flex items-center gap-3 border-alert/40 p-4">
              <GastiCharacter mood="preocupado" size={56} float={false} className="shrink-0" />
              <p className="text-sm">
                Ojo: tu gasto del mes ya supera el{' '}
                <strong className="text-alert">{threshold}%</strong> de tu sueldo.
              </p>
            </GlassCard>
          )}

          {/* Ingreso + Ahorro */}
          <div className="grid grid-cols-2 gap-3">
            <Link to="/ingresos">
              <GlassCard tint="income" className="h-full p-4">
                <Wallet className="mb-2 text-brand-cyan" size={18} />
                <p className="text-xs text-muted-foreground">Ingreso del mes</p>
                <p className="mt-0.5 text-2xl font-bold tabular">{ready ? fmt(summary.income) : '—'}</p>
              </GlassCard>
            </Link>
            <Link to="/ahorros">
              <GlassCard tint="savings" className="relative h-full overflow-hidden p-4">
                <GastiCharacter
                  mood="ahorros"
                  size={64}
                  float={false}
                  className="absolute -bottom-2 -right-2 opacity-90"
                />
                <PiggyBank className="mb-2 text-positive" size={18} />
                <p className="text-xs text-muted-foreground">Ahorro total</p>
                <p className="mt-0.5 text-2xl font-bold tabular text-positive">
                  {ready ? fmt(summary.savings) : '—'}
                </p>
              </GlassCard>
            </Link>
          </div>

          {/* Suscripciones */}
          {activeSubs.length > 0 && (
            <Section title="Suscripciones" to="/suscripciones" linkLabel="Ver todas">
              <GlassCard className="p-1.5">
                <Stagger>
                  {activeSubs.slice(0, 4).map((sub) => (
                    <StaggerItem key={sub.id}>
                      <SubscriptionRow sub={sub} />
                    </StaggerItem>
                  ))}
                </Stagger>
              </GlassCard>
            </Section>
          )}

          {/* En cuotas */}
          {activeInstallments.length > 0 && (
            <Section title="En cuotas">
              <div className="space-y-3">
                {activeInstallments.map((i) => (
                  <InstallmentCard key={i.id} item={i} />
                ))}
              </div>
            </Section>
          )}

          {/* Dónde se va la plata */}
          {summary && summary.byCategory.length > 0 && summary.expenses > 0 && (
            <Section title="Dónde se va la plata" to="/analytics" linkLabel="Ver más">
              <GlassCard className="space-y-3 p-4">
                {summary.byCategory.slice(0, 3).map((c) => (
                  <div key={c.slug}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span>{c.name}</span>
                      <span className="tabular text-muted-foreground">
                        {Math.round((c.amount / summary.expenses) * 100)}% · {fmt(c.amount)}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full" style={{ width: `${(c.amount / summary.expenses) * 100}%`, backgroundColor: c.color }} />
                    </div>
                  </div>
                ))}
              </GlassCard>
            </Section>
          )}

          {/* Gastos recientes */}
          {recentExpenses.length > 0 && (
            <Section title="Gastos recientes">
              <GlassCard className="divide-y divide-border p-0">
                {recentExpenses.map((e) => (
                  <ExpenseRow key={e.id} expense={e} />
                ))}
              </GlassCard>
            </Section>
          )}
        </>
      )}
    </div>
  )
}

function QuickTile({
  icon: Icon,
  color,
  label,
  onClick,
}: {
  icon: typeof Receipt
  color: string
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center gap-2 rounded-2xl glass py-3.5 transition active:scale-95"
    >
      <span
        className="flex h-10 w-10 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${color}22`, color }}
      >
        <Icon size={20} />
      </span>
      <span className="text-xs font-medium">{label}</span>
    </button>
  )
}

function Section({
  title,
  to,
  linkLabel,
  children,
}: {
  title: string
  to?: '/suscripciones' | '/analytics'
  linkLabel?: string
  children: React.ReactNode
}) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="font-semibold">{title}</h2>
        {to && linkLabel && (
          <Link to={to} className="flex items-center text-xs text-brand-cyan">
            {linkLabel} <ChevronRight size={13} />
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}
