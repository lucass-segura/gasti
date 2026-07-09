/**
 * Tipos del dominio de Gasti.
 * Reflejan el esquema de `db/schema.sql` pero en camelCase.
 * El mapeo snake_case ↔ camelCase vive en el repositorio de Supabase.
 *
 * Fechas: se guardan como strings ISO.
 *  - Fechas "de día":  'YYYY-MM-DD'
 *  - Timestamps:       ISO completo (new Date().toISOString())
 */

export type Currency = 'ARS' | 'USD'
export type BillingCycle = 'monthly' | 'yearly'
export type IncomeType = 'base' | 'extra_one_time' | 'extra_recurring'
export type AdjustmentType = 'one_time' | 'recurring'
export type ThemePref = 'dark' | 'light' | 'system'

export interface Profile {
  id: string
  email: string | null
  fullName: string | null
  avatarUrl: string | null
  displayCurrency: Currency
  theme: ThemePref
  /** Nombre de usuario visible en el home (único, sin $). */
  username: string | null
  /** Hash SHA-256 del PIN de 4 dígitos (nunca se guarda el PIN plano). */
  pinHash: string | null
  /** Última vez que se validó el PIN; si pasó 1 hora se vuelve a pedir. */
  pinLastUsedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface Category {
  slug: string
  name: string
  color: string
  icon: string
  sortOrder: number
}

export interface CatalogItem {
  id: string
  slug: string
  name: string
  categorySlug: string
  logoUrl: string | null
  icon: string | null
  brandColor: string | null
  isHousehold: boolean
  suggestedCurrency: Currency
  sortOrder: number
}

export interface Subscription {
  id: string
  userId: string
  catalogId: string | null
  name: string
  categorySlug: string
  customLogoUrl: string | null
  amount: number
  currency: Currency
  billingCycle: BillingCycle
  billingDay: number
  paymentMethod: string | null
  nextChargeDate: string // YYYY-MM-DD
  lastPaidAt: string | null
  isActive: boolean
  notes: string | null
  createdAt: string
  updatedAt: string
}

export interface FixedExpense {
  id: string
  userId: string
  name: string
  categorySlug: string
  amount: number
  currency: Currency
  dueDay: number
  isActive: boolean
  notes: string | null
  createdAt: string
  updatedAt: string
}

export interface Income {
  id: string
  userId: string
  type: IncomeType
  label: string
  amount: number
  currency: Currency
  effectiveMonth: string // YYYY-MM-01
  endMonth: string | null
  createdAt: string
  updatedAt: string
}

export interface SavingsConfig {
  id: string
  userId: string
  currency: Currency
  monthlyBase: number
  currentBalance: number
  updatedAt: string
}

export interface SavingsAdjustment {
  id: string
  userId: string
  currency: Currency
  amount: number
  adjustmentType: AdjustmentType
  effectiveMonth: string // YYYY-MM-01
  endMonth: string | null
  note: string | null
  createdAt: string
}

export interface Payment {
  id: string
  userId: string
  subscriptionId: string | null
  fixedExpenseId: string | null
  amount: number
  currency: Currency
  exchangeRate: number | null // ARS por 1 USD congelado (null si ARS)
  amountArs: number
  paidAt: string
  periodStart: string | null
  periodEnd: string | null
  createdAt: string
}

export interface ExchangeRate {
  id: string
  base: Currency
  quote: Currency
  buy: number
  sell: number
  rateDate: string // YYYY-MM-DD
  source: string
  fetchedAt: string
}

export interface AlertSettings {
  id: string
  userId: string
  salaryThresholdPct: number
  enabled: boolean
  updatedAt: string
}

/** Inputs de creación (sin campos autogenerados). */
export type NewSubscription = Omit<
  Subscription,
  'id' | 'userId' | 'createdAt' | 'updatedAt' | 'lastPaidAt'
>
export type NewFixedExpense = Omit<
  FixedExpense,
  'id' | 'userId' | 'createdAt' | 'updatedAt'
>
export type NewIncome = Omit<Income, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
export type NewSavingsAdjustment = Omit<
  SavingsAdjustment,
  'id' | 'userId' | 'createdAt'
>

// ── Gastos sueltos o mensuales (no son suscripciones de catálogo) ──
export type ExpenseKind = 'one_time' | 'recurring'

export interface Expense {
  id: string
  userId: string
  name: string
  categorySlug: string
  amount: number
  currency: Currency
  kind: ExpenseKind
  date: string // YYYY-MM-DD (fecha del gasto, o inicio si es recurrente)
  dueDay: number | null // día del mes si es recurrente
  notes: string | null
  createdAt: string
  updatedAt: string
}
export type NewExpense = Omit<Expense, 'id' | 'userId' | 'createdAt' | 'updatedAt'>

// ── Compras en cuotas (ej. "moto: 12 cuotas de $X") ──
export interface Installment {
  id: string
  userId: string
  name: string
  categorySlug: string
  currency: Currency
  installmentAmount: number
  installmentsTotal: number
  installmentsPaid: number
  startDate: string // YYYY-MM-DD (1ª cuota)
  dueDay: number
  notes: string | null
  createdAt: string
  updatedAt: string
}
export type NewInstallment = Omit<
  Installment,
  'id' | 'userId' | 'installmentsPaid' | 'createdAt' | 'updatedAt'
>

// ── Meta de ahorro (ej. "2.000.000 para el 12/12") ──
export interface SavingsGoal {
  id: string
  userId: string
  name: string
  targetAmount: number
  currency: Currency
  targetDate: string // YYYY-MM-DD
  createdAt: string
  updatedAt: string
}
export type NewSavingsGoal = Omit<
  SavingsGoal,
  'id' | 'userId' | 'createdAt' | 'updatedAt'
>

// ── Movimientos de ahorro (depósitos / retiros) ──
export type MovementKind = 'deposit' | 'withdraw'
export interface SavingsMovement {
  id: string
  userId: string
  currency: Currency
  amount: number // siempre positivo; el sentido lo da `kind`
  kind: MovementKind
  note: string | null
  date: string // YYYY-MM-DD
  createdAt: string
}
export type NewSavingsMovement = Omit<
  SavingsMovement,
  'id' | 'userId' | 'createdAt'
>

// ── Historial de precio de suscripción (para no afectar meses pasados) ──
export interface SubscriptionPriceChange {
  id: string
  userId: string
  subscriptionId: string
  amount: number
  currency: Currency
  effectiveMonth: string // YYYY-MM-01
  createdAt: string
}
export type NewSubscriptionPriceChange = Omit<
  SubscriptionPriceChange,
  'id' | 'userId' | 'createdAt'
>
