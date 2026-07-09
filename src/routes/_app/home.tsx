import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  ArrowDown,
  ChevronRight,
  CreditCard,
  Eye,
  EyeOff,
  PiggyBank,
  Receipt,
  Repeat,
  Wallet,
  X,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { GastiCharacter } from '#/components/brand/gasti-character'
import { CurrencyToggle } from '#/components/gasti/currency-toggle'
import { ExpenseRow } from '#/components/gasti/expense-row'
import { InstallmentCard } from '#/components/gasti/installment-card'
import { NotificationsBell } from '#/components/gasti/notifications'
import { useQuickAdd } from '#/components/gasti/quick-add-context'
import { SubscriptionRow } from '#/components/gasti/subscription-row'
import { WelcomeGuide } from '#/components/gasti/welcome-guide'
import { ThemeToggle } from '#/components/theme/theme-toggle'
import { BigMoney } from '#/components/ui-ext/big-money'
import { GlassCard } from '#/components/ui-ext/glass-card'
import { Stagger, StaggerItem } from '#/components/ui-ext/motion'
import { Skeleton } from '#/components/ui/skeleton'
import { useExpenses, useInstallments, useProfile, useSubscriptions } from '#/hooks/use-gasti'
import { useSummary } from '#/hooks/use-summary'
import { useAuth } from '#/lib/auth/context'
import type { Currency } from '#/lib/data/types'
import { convert, formatMoney, monthlyEquivalent, toDisplayCurrency } from '#/lib/money'
import { installmentsRemaining } from '#/lib/summary'
import { cn } from '#/lib/utils'

export const Route = createFileRoute('/_app/home')({ component: Home })

type HomeTab = 'inicio' | 'gastos'

const EASE = [0.16, 1, 0.3, 1] as const
const SPRING = { type: 'spring', bounce: 0.16, duration: 0.5 } as const
/** Fade + slide + blur: la sensación "morph" al cambiar de tab. */
const MORPH = {
  initial: { opacity: 0, y: 12, filter: 'blur(4px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -10, filter: 'blur(4px)' },
  transition: { duration: 0.22, ease: EASE },
} as const

function Home() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const quick = useQuickAdd()
  const { summary, isLoading, displayCurrency, rate, threshold, alertEnabled } = useSummary()
  const subs = useSubscriptions()
  const expenses = useExpenses()
  const installments = useInstallments()

  const [tab, setTab] = useState<HomeTab>('inicio')
  const [hidden, setHidden] = useState(false)
  const [promoOpen, setPromoOpen] = useState(true)
  const [expensesShown, setExpensesShown] = useState(10)

  const { data: prof } = useProfile()
  const name = session?.displayName ?? 'che'
  // Nombre de usuario elegido por el usuario (sin $); fallback al displayName.
  const handle = prof?.username ?? name.toLowerCase().replace(/\s+/g, '')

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
  const sortedExpenses = useMemo(
    () =>
      [...(expenses.data ?? [])].sort(
        (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
      ),
    [expenses.data],
  )
  // Paginado simple: arranca en 10 y "Ver más" suma de a 10.
  const recentExpenses = sortedExpenses.slice(0, expensesShown)
  const hasMoreExpenses = sortedExpenses.length > expensesShown
  const subsMonthly = useMemo(
    () =>
      activeSubs.reduce(
        (s, sub) =>
          s +
          toDisplayCurrency(
            monthlyEquivalent(sub.amount, sub.billingCycle),
            sub.currency,
            displayCurrency,
            rate,
          ),
        0,
      ),
    [activeSubs, displayCurrency, rate],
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

  const balance = ready ? summary.income - summary.expenses : 0
  const altCurrency: Currency = displayCurrency === 'ARS' ? 'USD' : 'ARS'
  const altBalance = convert(balance, displayCurrency, altCurrency, rate)
  const pct = ready && summary.income > 0 ? Math.round(summary.pctOfIncome) : null

  return (
    <div className="space-y-4">
      {/* Header: avatar + $usuario en píldora, iconos planos a la derecha */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2 rounded-full glass-strong py-1.5 pl-1.5 pr-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-neon/50">
            <GastiCharacter mood="feliz" size={30} float={false} />
          </span>
          <p className="truncate text-base font-bold tracking-tight">{handle}</p>
        </div>
        <div className="flex shrink-0 items-center">
          <NotificationsBell />
          <ThemeToggle />
        </div>
      </header>

      {isEmpty ? (
        <WelcomeGuide name={handle} />
      ) : (
        <>
          {/* Alerta de gasto: arriba de todo, visible en cualquier tab */}
          <AnimatePresence initial={false}>
            {promoOpen && ready && showAlert && (
              <motion.div
                key="alerta-gasto"
                initial={{ opacity: 0, y: -14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.25, ease: EASE }}
              >
                <div className="glass-neon relative flex items-center gap-3 rounded-[28px] p-4 pr-11">
                  <GastiCharacter mood="preocupado" size={56} float={false} className="shrink-0" />
                  <div className="min-w-0">
                    <p className="font-bold leading-snug">
                      Ojo: superaste el {threshold}% de tu sueldo 😬
                    </p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      Tu gasto del mes ya pasó el umbral que configuraste.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPromoOpen(false)}
                    aria-label="Cerrar aviso"
                    className="absolute right-4 top-4 text-foreground/60 transition active:scale-90"
                  >
                    <X size={18} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Tabs tipo carpeta */}
          <div>
            <div role="tablist" aria-label="Vista" className="grid grid-cols-2">
              <FolderTab active={tab === 'inicio'} onClick={() => setTab('inicio')}>
                Inicio
              </FolderTab>
              <FolderTab active={tab === 'gastos'} onClick={() => setTab('gastos')}>
                Gastos
              </FolderTab>
            </div>

            {/* Card principal: pisa la cola de los tabs (efecto carpeta).
                Sin borde para fundirse con el tab activo blanco. */}
            <motion.div
              layout
              transition={SPRING}
              style={{ borderRadius: 28 }}
              className="relative z-10 -mt-6 bg-card p-6 shadow-[0_16px_32px_-16px_rgba(16,16,16,0.14)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <p className="text-lg font-bold tracking-tight">
                    {tab === 'inicio' ? 'Balance del mes' : 'Gasto del mes'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setHidden((h) => !h)}
                    aria-label={hidden ? 'Mostrar montos' : 'Ocultar montos'}
                    className="text-muted-foreground transition active:scale-90"
                  >
                    {hidden ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <CurrencyToggle />
              </div>

              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div key={!ready ? 'loading' : tab} {...MORPH}>
              {!ready ? (
                <Skeleton className="mt-4 h-12 w-48 rounded-2xl" />
              ) : tab === 'inicio' ? (
                <>
                  <BigMoney
                    value={balance}
                    currency={displayCurrency}
                    hidden={hidden}
                    className="mt-3 block text-4xl"
                  />
                  <p className="tabular mt-2.5 text-base font-medium text-muted-foreground/80">
                    ≈ {hidden ? '••••' : formatMoney(altBalance, altCurrency, { decimals: true })}
                  </p>
                </>
              ) : (
                <>
                  <BigMoney
                    value={summary.expenses}
                    currency={displayCurrency}
                    hidden={hidden}
                    className="mt-3 block text-4xl"
                  />

                  <Link
                    to="/ingresos"
                    className={cn(
                      'mt-5 inline-flex items-center gap-1 rounded-full py-2.5 pl-4 pr-2.5 text-sm',
                      showAlert ? 'bg-alert font-semibold text-white' : 'btn-neon',
                    )}
                  >
                    {pct == null
                      ? 'Cargá tu sueldo para ver el % que gastás'
                      : showAlert
                        ? `Te pasaste: ${pct}% del sueldo (umbral ${threshold}%)`
                        : `Usaste el ${pct}% de tu sueldo`}
                    <ChevronRight size={16} />
                  </Link>

                  {/* Acciones estilo billetera */}
                  <div className="mb-1 mt-7 flex items-start justify-around">
                    <ActionCircle icon={ArrowDown} label="Gasto" onClick={() => quick.open('gasto')} />
                    <ActionCircle icon={CreditCard} label="Cuota" onClick={() => quick.open('cuota')} />
                    <ActionCircle
                      icon={Repeat}
                      label="Suscripción"
                      onClick={() => navigate({ to: '/suscripciones/nueva' })}
                    />
                  </div>
                </>
              )}
                </motion.div>
              </AnimatePresence>
            </motion.div>

            {/* Strip neón de ahorros, tipo tarjeta */}
            <AnimatePresence initial={false}>
              {tab === 'gastos' && ready && (
                <motion.div
                  key="strip"
                  initial={{ opacity: 0, y: -28 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -28 }}
                  transition={{ duration: 0.28, ease: EASE }}
                  className="relative z-0"
                >
                  <Link
                    to="/ahorros"
                    className="glow-neon -mt-7 block rounded-[28px] bg-neon px-6 pb-5 pt-12 text-neon-ink transition active:scale-[0.99]"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <GastiCharacter mood="ahorros" size={40} float={false} />
                        <div>
                          <p className="text-base font-bold leading-tight">Ahorros</p>
                          <p className="tabular text-sm font-medium opacity-80">
                            •• {hidden ? '••••' : fmt(summary.savings)}
                          </p>
                        </div>
                      </div>
                      <span className="text-lg font-black italic tracking-tighter">GASTI</span>
                    </div>
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <AnimatePresence mode="popLayout" initial={false}>
          {tab === 'inicio' ? (
            <motion.div key="body-inicio" {...MORPH} className="space-y-4">
              {/* Grid de resumen */}
              <Stagger className="grid grid-cols-2 gap-3">
                <StaggerItem>
                  <StatCard
                    icon={Receipt}
                    label="Gastos del mes"
                    value={ready ? summary.expenses : null}
                    currency={displayCurrency}
                    hidden={hidden}
                    pill={pct != null ? `${pct}%` : undefined}
                    pillAlert={!!showAlert}
                    onClick={() => setTab('gastos')}
                  />
                </StaggerItem>
                <StaggerItem>
                  <StatCard
                    icon={Wallet}
                    label="Ingresos"
                    value={ready ? summary.income : null}
                    currency={displayCurrency}
                    hidden={hidden}
                    to="/ingresos"
                  />
                </StaggerItem>
                <StaggerItem>
                  <StatCard
                    icon={PiggyBank}
                    label="Ahorros"
                    value={ready ? summary.savings : null}
                    currency={displayCurrency}
                    hidden={hidden}
                    to="/ahorros"
                  />
                </StaggerItem>
                <StaggerItem>
                  <StatCard
                    icon={Repeat}
                    label="Suscripciones"
                    value={ready ? subsMonthly : null}
                    currency={displayCurrency}
                    hidden={hidden}
                    suffix="/mes"
                    to="/suscripciones"
                  />
                </StaggerItem>
              </Stagger>

            </motion.div>
          ) : (
            <motion.div key="body-gastos" {...MORPH} className="space-y-4">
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

              {activeInstallments.length > 0 && (
                <Section title="En cuotas">
                  <div className="space-y-3">
                    {activeInstallments.map((i) => (
                      <InstallmentCard key={i.id} item={i} />
                    ))}
                  </div>
                </Section>
              )}

              {summary && summary.byCategory.length > 0 && summary.expenses > 0 && (
                <Section title="Dónde se va la plata" to="/analytics" linkLabel="Ver más">
                  <GlassCard className="space-y-3 p-5">
                    {summary.byCategory.slice(0, 3).map((c) => (
                      <div key={c.slug}>
                        <div className="mb-1 flex items-center justify-between text-sm">
                          <span className="font-medium">{c.name}</span>
                          <span className="tabular text-muted-foreground">
                            {Math.round((c.amount / summary.expenses) * 100)}% · {fmt(c.amount)}
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${(c.amount / summary.expenses) * 100}%`,
                              backgroundColor: c.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </GlassCard>
                </Section>
              )}

              {recentExpenses.length > 0 && (
                <Section title="Gastos recientes">
                  <GlassCard className="divide-y divide-border p-0">
                    {recentExpenses.map((e) => (
                      <ExpenseRow key={e.id} expense={e} />
                    ))}
                    {hasMoreExpenses && (
                      <button
                        type="button"
                        onClick={() => setExpensesShown((n) => n + 10)}
                        className="w-full py-3.5 text-center text-sm font-semibold text-muted-foreground transition active:scale-[0.99]"
                      >
                        Ver más
                      </button>
                    )}
                  </GlassCard>
                </Section>
              )}
            </motion.div>
          )}
          </AnimatePresence>
        </>
      )}
    </div>
  )
}

/** Tab tipo carpeta: la cola queda oculta detrás de la card principal. */
function FolderTab({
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
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'relative z-0 flex h-16 items-center justify-center rounded-t-[26px] pb-5 text-[15px] transition-colors duration-200',
        active ? 'font-bold text-foreground' : 'font-medium text-muted-foreground',
      )}
    >
      {/* Bloque blanco que "viaja" al tab activo y se funde con la card (morph) */}
      {active && (
        <motion.span
          layoutId="home-folder-tab"
          transition={SPRING}
          className="absolute inset-0 -z-10 rounded-t-[26px] bg-card"
        />
      )}
      {children}
    </button>
  )
}

/** Botón circular negro con icono lima + label (Depositar/Usar/Enviar de billetera). */
function ActionCircle({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof ArrowDown
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-20 flex-col items-center gap-2.5"
    >
      <span className="glow-neon flex h-16 w-16 items-center justify-center rounded-full bg-ink text-neon transition active:scale-90 dark:ring-1 dark:ring-white/15">
        <Icon size={24} strokeWidth={2.4} />
      </span>
      <span className="text-sm font-medium">{label}</span>
    </button>
  )
}

/** Card de resumen del grid (estilo "Pesos / Dólares / Crypto / Acciones"). */
function StatCard({
  icon: Icon,
  label,
  value,
  currency,
  hidden,
  pill,
  pillAlert,
  suffix,
  to,
  onClick,
}: {
  icon: typeof Wallet
  label: string
  value: number | null
  currency: Currency
  hidden: boolean
  pill?: string
  pillAlert?: boolean
  suffix?: string
  to?: '/ingresos' | '/ahorros' | '/suscripciones'
  onClick?: () => void
}) {
  const body = (
    <div className="glass flex h-full flex-col rounded-[28px] p-5 transition active:scale-[0.98]">
      <div className="flex items-start justify-between">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-foreground/70">
          <Icon size={20} />
        </span>
        <div className="flex items-center gap-1 pt-1">
          {pill && (
            <span
              className={cn(
                'rounded-full px-2.5 py-1 text-xs',
                pillAlert ? 'bg-alert font-bold text-white' : 'btn-neon',
              )}
            >
              {pill}
            </span>
          )}
          <ChevronRight size={18} className="text-muted-foreground/60" />
        </div>
      </div>
      <p className="mt-7 text-sm text-muted-foreground">{label}</p>
      <div className="mt-1">
        {value == null ? (
          <Skeleton className="h-7 w-24 rounded-lg" />
        ) : (
          <>
            <BigMoney value={value} currency={currency} hidden={hidden} className="text-xl" />
            {suffix && <span className="text-xs font-medium text-muted-foreground">{suffix}</span>}
          </>
        )}
      </div>
    </div>
  )

  if (to) {
    return (
      <Link to={to} className="block">
        {body}
      </Link>
    )
  }
  return (
    <button type="button" onClick={onClick} className="block w-full text-left">
      {body}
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
      <div className="mb-2 flex items-center justify-between px-1 pt-2">
        <h2 className="text-lg font-bold tracking-tight">{title}</h2>
        {to && linkLabel && (
          <Link
            to={to}
            className="flex items-center text-sm font-medium text-muted-foreground"
          >
            {linkLabel} <ChevronRight size={15} />
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}
