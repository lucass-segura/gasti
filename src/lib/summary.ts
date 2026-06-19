/**
 * Cálculos derivados: gasto del mes (suscripciones + gastos + cuotas),
 * ingreso, % del sueldo, ahorro, desglose por categoría y series temporales.
 * Todo convertido a la moneda de visualización con la cotización dada.
 */
import { parseISO } from 'date-fns'
import { CATEGORY_BY_SLUG } from './data/catalog'
import { monthlyEquivalent, toDisplayCurrency } from './money'
import type {
  Currency,
  Expense,
  Income,
  Installment,
  SavingsConfig,
  Subscription,
  SubscriptionPriceChange,
} from './data/types'

/** Precio de una suscripción vigente en el mes `m` (ordinal). null si no hay historial. */
function priceForMonth(
  subId: string,
  m: number,
  changes: SubscriptionPriceChange[],
): number | null {
  let best: SubscriptionPriceChange | null = null
  for (const c of changes) {
    if (c.subscriptionId !== subId) continue
    if (ord(c.effectiveMonth) > m) continue
    if (
      !best ||
      ord(c.effectiveMonth) > ord(best.effectiveMonth) ||
      // mismo mes: gana el más reciente (createdAt)
      (ord(c.effectiveMonth) === ord(best.effectiveMonth) && c.createdAt > best.createdAt)
    ) {
      best = c
    }
  }
  return best ? best.amount : null
}

function ord(dateISO: string): number {
  const [y, m] = dateISO.split('-').map(Number)
  return y * 12 + (m - 1)
}
function nowOrd(now: Date): number {
  return now.getFullYear() * 12 + now.getMonth()
}

export function installmentActiveIn(inst: Installment, monthOrd: number): boolean {
  const start = ord(inst.startDate)
  return monthOrd >= start && monthOrd <= start + inst.installmentsTotal - 1
}
export function installmentsRemaining(inst: Installment): number {
  return Math.max(0, inst.installmentsTotal - inst.installmentsPaid)
}

export interface ExpenseSources {
  subscriptions: Subscription[]
  expenses: Expense[]
  installments: Installment[]
}

/** Gasto recurrente + puntual del mes actual, en displayCurrency. */
export function computeMonthlyTotal(
  src: ExpenseSources,
  displayCurrency: Currency,
  rate: number,
  now: Date = new Date(),
): number {
  const m = nowOrd(now)
  let total = 0
  for (const s of src.subscriptions) {
    if (!s.isActive) continue
    total += toDisplayCurrency(
      monthlyEquivalent(s.amount, s.billingCycle),
      s.currency,
      displayCurrency,
      rate,
    )
  }
  for (const e of src.expenses) {
    if (e.kind === 'recurring') {
      if (ord(e.date) <= m) total += toDisplayCurrency(e.amount, e.currency, displayCurrency, rate)
    } else if (ord(e.date) === m) {
      total += toDisplayCurrency(e.amount, e.currency, displayCurrency, rate)
    }
  }
  for (const i of src.installments) {
    if (installmentActiveIn(i, m)) {
      total += toDisplayCurrency(i.installmentAmount, i.currency, displayCurrency, rate)
    }
  }
  return total
}

export interface CategoryBreakdown {
  slug: string
  name: string
  color: string
  amount: number
}

/** Gasto del mes agrupado por categoría (displayCurrency), de mayor a menor. */
export function breakdownByCategory(
  src: ExpenseSources,
  displayCurrency: Currency,
  rate: number,
  now: Date = new Date(),
): CategoryBreakdown[] {
  const m = nowOrd(now)
  const acc = new Map<string, number>()
  const add = (slug: string, amount: number) =>
    acc.set(slug, (acc.get(slug) ?? 0) + amount)

  for (const s of src.subscriptions) {
    if (!s.isActive) continue
    add(
      s.categorySlug,
      toDisplayCurrency(
        monthlyEquivalent(s.amount, s.billingCycle),
        s.currency,
        displayCurrency,
        rate,
      ),
    )
  }
  for (const e of src.expenses) {
    const counts =
      e.kind === 'recurring' ? ord(e.date) <= m : ord(e.date) === m
    if (counts) {
      add(e.categorySlug, toDisplayCurrency(e.amount, e.currency, displayCurrency, rate))
    }
  }
  for (const i of src.installments) {
    if (installmentActiveIn(i, m)) {
      add(
        i.categorySlug,
        toDisplayCurrency(i.installmentAmount, i.currency, displayCurrency, rate),
      )
    }
  }

  return [...acc.entries()]
    .map(([slug, amount]) => ({
      slug,
      name: CATEGORY_BY_SLUG[slug]?.name ?? 'Otros',
      color: CATEGORY_BY_SLUG[slug]?.color ?? '#94A3B8',
      amount,
    }))
    .sort((a, b) => b.amount - a.amount)
}

/** Aportes (categoría + monto en displayCurrency) de gasto para un mes dado (ordinal). */
function monthContribs(
  src: ExpenseSources,
  displayCurrency: Currency,
  rate: number,
  m: number,
  priceChanges: SubscriptionPriceChange[] = [],
): { slug: string; amount: number }[] {
  const out: { slug: string; amount: number }[] = []
  for (const s of src.subscriptions) {
    if (!s.isActive || ord(s.createdAt.slice(0, 10)) > m) continue
    // Precio vigente en ese mes (los meses pasados conservan el precio de entonces).
    const priceThen = priceForMonth(s.id, m, priceChanges) ?? s.amount
    out.push({
      slug: s.categorySlug,
      amount: toDisplayCurrency(monthlyEquivalent(priceThen, s.billingCycle), s.currency, displayCurrency, rate),
    })
  }
  for (const e of src.expenses) {
    const counts = e.kind === 'recurring' ? ord(e.date) <= m : ord(e.date) === m
    if (counts) out.push({ slug: e.categorySlug, amount: toDisplayCurrency(e.amount, e.currency, displayCurrency, rate) })
  }
  for (const i of src.installments) {
    if (installmentActiveIn(i, m)) {
      out.push({ slug: i.categorySlug, amount: toDisplayCurrency(i.installmentAmount, i.currency, displayCurrency, rate) })
    }
  }
  return out
}

function rangeOrds(fromISO: string, toISO: string): number[] {
  const from = parseISO(fromISO)
  const to = parseISO(toISO)
  const start = from.getFullYear() * 12 + from.getMonth()
  const end = to.getFullYear() * 12 + to.getMonth()
  if (start > end) return []
  return Array.from({ length: end - start + 1 }, (_, k) => start + k)
}

function ordToMonthISO(o: number): string {
  const y = Math.floor(o / 12)
  const m = o % 12
  return `${y}-${String(m + 1).padStart(2, '0')}-01`
}

/** Serie de gasto mensual estimado entre dos fechas (incluye ambos meses). */
export function expenseSeriesRange(
  src: ExpenseSources,
  displayCurrency: Currency,
  rate: number,
  fromISO: string,
  toISO: string,
  priceChanges: SubscriptionPriceChange[] = [],
): { time: string; value: number }[] {
  return rangeOrds(fromISO, toISO).map((m) => ({
    time: ordToMonthISO(m),
    value: Math.round(
      monthContribs(src, displayCurrency, rate, m, priceChanges).reduce((s, c) => s + c.amount, 0),
    ),
  }))
}

/** Gasto por categoría sumado en todo el rango (displayCurrency), de mayor a menor. */
export function breakdownByCategoryRange(
  src: ExpenseSources,
  displayCurrency: Currency,
  rate: number,
  fromISO: string,
  toISO: string,
  priceChanges: SubscriptionPriceChange[] = [],
): CategoryBreakdown[] {
  const acc = new Map<string, number>()
  for (const m of rangeOrds(fromISO, toISO)) {
    for (const c of monthContribs(src, displayCurrency, rate, m, priceChanges)) {
      acc.set(c.slug, (acc.get(c.slug) ?? 0) + c.amount)
    }
  }
  return [...acc.entries()]
    .map(([slug, amount]) => ({
      slug,
      name: CATEGORY_BY_SLUG[slug]?.name ?? 'Otros',
      color: CATEGORY_BY_SLUG[slug]?.color ?? '#94A3B8',
      amount,
    }))
    .sort((a, b) => b.amount - a.amount)
}

/** Ingreso mensual estimado del mes actual (base + extras vigentes) en displayCurrency. */
export function computeMonthlyIncome(
  incomes: Income[],
  displayCurrency: Currency,
  rate: number,
  now: Date = new Date(),
): number {
  const current = nowOrd(now)
  const active = (i: Income) =>
    ord(i.effectiveMonth) <= current &&
    (i.endMonth == null || ord(i.endMonth) >= current)

  const latestBaseByCurrency = new Map<Currency, Income>()
  for (const i of incomes) {
    if (i.type !== 'base' || !active(i)) continue
    const prev = latestBaseByCurrency.get(i.currency)
    if (!prev || ord(i.effectiveMonth) > ord(prev.effectiveMonth)) {
      latestBaseByCurrency.set(i.currency, i)
    }
  }

  let total = 0
  for (const base of latestBaseByCurrency.values()) {
    total += toDisplayCurrency(base.amount, base.currency, displayCurrency, rate)
  }
  for (const i of incomes) {
    if (i.type === 'extra_recurring' && active(i)) {
      total += toDisplayCurrency(i.amount, i.currency, displayCurrency, rate)
    }
    if (i.type === 'extra_one_time' && ord(i.effectiveMonth) === current) {
      total += toDisplayCurrency(i.amount, i.currency, displayCurrency, rate)
    }
  }
  return total
}

/** Ahorro total (suma de balances) en displayCurrency. */
export function computeSavingsTotal(
  configs: SavingsConfig[],
  displayCurrency: Currency,
  rate: number,
): number {
  return configs.reduce(
    (s, c) =>
      s + toDisplayCurrency(c.currentBalance, c.currency, displayCurrency, rate),
    0,
  )
}

export interface MonthlySummary {
  expenses: number
  income: number
  pctOfIncome: number
  overThreshold: boolean
  savings: number
  byCategory: CategoryBreakdown[]
}

export function buildSummary(args: {
  subscriptions: Subscription[]
  expenses: Expense[]
  installments: Installment[]
  incomes: Income[]
  savings: SavingsConfig[]
  displayCurrency: Currency
  rate: number
  thresholdPct: number
}): MonthlySummary {
  const { subscriptions, expenses, installments, incomes, savings, displayCurrency, rate, thresholdPct } = args
  const src: ExpenseSources = { subscriptions, expenses, installments }
  const expensesTotal = computeMonthlyTotal(src, displayCurrency, rate)
  const income = computeMonthlyIncome(incomes, displayCurrency, rate)
  const pctOfIncome = income > 0 ? (expensesTotal / income) * 100 : 0
  return {
    expenses: expensesTotal,
    income,
    pctOfIncome,
    overThreshold: income > 0 && pctOfIncome >= thresholdPct,
    savings: computeSavingsTotal(savings, displayCurrency, rate),
    byCategory: breakdownByCategory(src, displayCurrency, rate),
  }
}
