/**
 * Implementación del repositorio sobre Supabase (Postgres + RLS).
 * Mismo contrato que LocalRepository; mapea camelCase ↔ snake_case del schema.
 * Se activa con VITE_DATA_MODE=supabase (ver CONNECTION.md).
 *
 * Nota: las policies RLS ya filtran por auth.uid(); igual filtramos por user_id
 * para queries explícitas. Verificá los flujos al conectar tu proyecto.
 */
import { advanceNextCharge, currentMonthISO, periodStart } from '../billing'
import { getSupabase } from '../supabase/client'
import type { DataRepository } from './repository'
import type {
  AlertSettings,
  Currency,
  ExchangeRate,
  Expense,
  FixedExpense,
  Income,
  Installment,
  NewExpense,
  NewFixedExpense,
  NewIncome,
  NewInstallment,
  NewSavingsAdjustment,
  NewSavingsGoal,
  NewSavingsMovement,
  NewSubscription,
  Payment,
  Profile,
  SavingsAdjustment,
  SavingsConfig,
  SavingsGoal,
  SavingsMovement,
  Subscription,
  SubscriptionPriceChange,
} from './types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any
const num = (v: unknown) => (v == null ? 0 : Number(v))

// ── mappers row → dominio ──
const profileFrom = (r: Row): Profile => ({
  id: r.id, email: r.email, fullName: r.full_name, avatarUrl: r.avatar_url,
  displayCurrency: r.display_currency, theme: r.theme,
  username: r.username ?? null, pinHash: r.pin_hash ?? null,
  pinLastUsedAt: r.pin_last_used_at ?? null,
  createdAt: r.created_at, updatedAt: r.updated_at,
})
const subFrom = (r: Row): Subscription => ({
  id: r.id, userId: r.user_id, catalogId: r.catalog_id, name: r.name,
  categorySlug: r.category_slug, customLogoUrl: r.custom_logo_url, amount: num(r.amount),
  currency: r.currency, billingCycle: r.billing_cycle, billingDay: r.billing_day,
  paymentMethod: r.payment_method, nextChargeDate: r.next_charge_date,
  lastPaidAt: r.last_paid_at, isActive: r.is_active, notes: r.notes,
  createdAt: r.created_at, updatedAt: r.updated_at,
})
const fixedFrom = (r: Row): FixedExpense => ({
  id: r.id, userId: r.user_id, name: r.name, categorySlug: r.category_slug,
  amount: num(r.amount), currency: r.currency, dueDay: r.due_day, isActive: r.is_active,
  notes: r.notes, createdAt: r.created_at, updatedAt: r.updated_at,
})
const expenseFrom = (r: Row): Expense => ({
  id: r.id, userId: r.user_id, name: r.name, categorySlug: r.category_slug,
  amount: num(r.amount), currency: r.currency, kind: r.kind, date: r.date,
  dueDay: r.due_day, notes: r.notes, createdAt: r.created_at, updatedAt: r.updated_at,
})
const installmentFrom = (r: Row): Installment => ({
  id: r.id, userId: r.user_id, name: r.name, categorySlug: r.category_slug,
  currency: r.currency, installmentAmount: num(r.installment_amount),
  installmentsTotal: r.installments_total, installmentsPaid: r.installments_paid,
  startDate: r.start_date, dueDay: r.due_day, notes: r.notes,
  createdAt: r.created_at, updatedAt: r.updated_at,
})
const incomeFrom = (r: Row): Income => ({
  id: r.id, userId: r.user_id, type: r.type, label: r.label, amount: num(r.amount),
  currency: r.currency, effectiveMonth: r.effective_month, endMonth: r.end_month,
  createdAt: r.created_at, updatedAt: r.updated_at,
})
const savingsFrom = (r: Row): SavingsConfig => ({
  id: r.id, userId: r.user_id, currency: r.currency, monthlyBase: num(r.monthly_base),
  currentBalance: num(r.current_balance), updatedAt: r.updated_at,
})
const adjFrom = (r: Row): SavingsAdjustment => ({
  id: r.id, userId: r.user_id, currency: r.currency, amount: num(r.amount),
  adjustmentType: r.adjustment_type, effectiveMonth: r.effective_month,
  endMonth: r.end_month, note: r.note, createdAt: r.created_at,
})
const paymentFrom = (r: Row): Payment => ({
  id: r.id, userId: r.user_id, subscriptionId: r.subscription_id,
  fixedExpenseId: r.fixed_expense_id, amount: num(r.amount), currency: r.currency,
  exchangeRate: r.exchange_rate == null ? null : num(r.exchange_rate),
  amountArs: num(r.amount_ars), paidAt: r.paid_at, periodStart: r.period_start,
  periodEnd: r.period_end, createdAt: r.created_at,
})
const rateFrom = (r: Row): ExchangeRate => ({
  id: r.id, base: r.base, quote: r.quote, buy: num(r.buy), sell: num(r.sell),
  rateDate: r.rate_date, source: r.source, fetchedAt: r.fetched_at,
})
const alertFrom = (r: Row): AlertSettings => ({
  id: r.id, userId: r.user_id, salaryThresholdPct: r.salary_threshold_pct,
  enabled: r.enabled, updatedAt: r.updated_at,
})
const goalFrom = (r: Row): SavingsGoal => ({
  id: r.id, userId: r.user_id, name: r.name, targetAmount: num(r.target_amount),
  currency: r.currency, targetDate: r.target_date,
  createdAt: r.created_at, updatedAt: r.updated_at,
})
const movementFrom = (r: Row): SavingsMovement => ({
  id: r.id, userId: r.user_id, currency: r.currency, amount: num(r.amount),
  kind: r.kind, note: r.note, date: r.date, createdAt: r.created_at,
})
const priceChangeFrom = (r: Row): SubscriptionPriceChange => ({
  id: r.id, userId: r.user_id, subscriptionId: r.subscription_id,
  amount: num(r.amount), currency: r.currency, effectiveMonth: r.effective_month,
  createdAt: r.created_at,
})
const monthOf = (iso: string) => `${iso.slice(0, 7)}-01`

function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data as T
}

export class SupabaseRepository implements DataRepository {
  private get sb() {
    return getSupabase()
  }

  // ── Perfil ──
  async getProfile(userId: string) {
    const { data, error } = await this.sb.from('profiles').select('*').eq('id', userId).maybeSingle()
    if (error) throw new Error(error.message)
    return data ? profileFrom(data) : null
  }
  async updateProfile(userId: string, patch: Partial<Profile>) {
    const row: Row = {}
    if (patch.fullName !== undefined) row.full_name = patch.fullName
    if (patch.avatarUrl !== undefined) row.avatar_url = patch.avatarUrl
    if (patch.displayCurrency !== undefined) row.display_currency = patch.displayCurrency
    if (patch.theme !== undefined) row.theme = patch.theme
    if (patch.username !== undefined) row.username = patch.username
    if (patch.pinHash !== undefined) row.pin_hash = patch.pinHash
    if (patch.pinLastUsedAt !== undefined) row.pin_last_used_at = patch.pinLastUsedAt
    const data = unwrap(await this.sb.from('profiles').update(row).eq('id', userId).select().single())
    return profileFrom(data)
  }

  // ── Suscripciones ──
  async listSubscriptions(userId: string) {
    const data = unwrap(await this.sb.from('subscriptions').select('*').eq('user_id', userId))
    return (data as Row[]).map(subFrom)
  }
  async getSubscription(userId: string, id: string) {
    const { data, error } = await this.sb.from('subscriptions').select('*').eq('id', id).eq('user_id', userId).maybeSingle()
    if (error) throw new Error(error.message)
    return data ? subFrom(data) : null
  }
  async createSubscription(userId: string, input: NewSubscription) {
    const data = unwrap(
      await this.sb.from('subscriptions').insert({
        user_id: userId, catalog_id: input.catalogId, name: input.name,
        category_slug: input.categorySlug, custom_logo_url: input.customLogoUrl,
        amount: input.amount, currency: input.currency, billing_cycle: input.billingCycle,
        billing_day: input.billingDay, payment_method: input.paymentMethod,
        next_charge_date: input.nextChargeDate, is_active: input.isActive, notes: input.notes,
      }).select().single(),
    )
    const sub = subFrom(data)
    await this.sb.from('subscription_price_changes').insert({
      user_id: userId, subscription_id: sub.id, amount: sub.amount,
      currency: sub.currency, effective_month: monthOf(sub.createdAt),
    })
    return sub
  }
  async updateSubscription(userId: string, id: string, patch: Partial<Subscription>) {
    const before = await this.getSubscription(userId, id)
    const row: Row = {}
    const map: Record<string, string> = {
      name: 'name', categorySlug: 'category_slug', customLogoUrl: 'custom_logo_url',
      amount: 'amount', currency: 'currency', billingCycle: 'billing_cycle',
      billingDay: 'billing_day', paymentMethod: 'payment_method',
      nextChargeDate: 'next_charge_date', lastPaidAt: 'last_paid_at',
      isActive: 'is_active', notes: 'notes', catalogId: 'catalog_id',
    }
    for (const [k, col] of Object.entries(map)) {
      if ((patch as Row)[k] !== undefined) row[col] = (patch as Row)[k]
    }
    const data = unwrap(await this.sb.from('subscriptions').update(row).eq('id', id).eq('user_id', userId).select().single())
    const updated = subFrom(data)
    if (patch.amount !== undefined && before && patch.amount !== before.amount) {
      await this.sb.from('subscription_price_changes').insert({
        user_id: userId, subscription_id: id, amount: patch.amount,
        currency: updated.currency, effective_month: currentMonthISO(),
      })
    }
    return updated
  }
  async deleteSubscription(userId: string, id: string) {
    const { error } = await this.sb.from('subscriptions').delete().eq('id', id).eq('user_id', userId)
    if (error) throw new Error(error.message)
  }
  async markSubscriptionPaid(userId: string, id: string, rate: number | null) {
    const sub = await this.getSubscription(userId, id)
    if (!sub) throw new Error('Suscripción no encontrada')
    if (sub.currency === 'USD' && (rate == null || rate <= 0)) {
      throw new Error('No hay cotización del dólar para congelar el pago. Probá con conexión.')
    }
    const now = new Date().toISOString()
    const exchangeRate = sub.currency === 'USD' ? rate : null
    const amountArs = sub.currency === 'USD' ? sub.amount * (rate as number) : sub.amount
    const payment = unwrap(
      await this.sb.from('payments').insert({
        user_id: userId, subscription_id: id, amount: sub.amount, currency: sub.currency,
        exchange_rate: exchangeRate, amount_ars: amountArs, paid_at: now,
        period_start: periodStart(sub.nextChargeDate, sub.billingCycle),
        period_end: sub.nextChargeDate,
      }).select().single(),
    )
    await this.sb.from('subscriptions').update({
      next_charge_date: advanceNextCharge(sub.nextChargeDate, sub.billingCycle),
      last_paid_at: now,
    }).eq('id', id).eq('user_id', userId)
    return paymentFrom(payment)
  }

  // ── Gastos fijos ──
  async listFixedExpenses(userId: string) {
    const data = unwrap(await this.sb.from('fixed_expenses').select('*').eq('user_id', userId))
    return (data as Row[]).map(fixedFrom)
  }
  async createFixedExpense(userId: string, input: NewFixedExpense) {
    const data = unwrap(await this.sb.from('fixed_expenses').insert({
      user_id: userId, name: input.name, category_slug: input.categorySlug,
      amount: input.amount, currency: input.currency, due_day: input.dueDay,
      is_active: input.isActive, notes: input.notes,
    }).select().single())
    return fixedFrom(data)
  }
  async updateFixedExpense(userId: string, id: string, patch: Partial<FixedExpense>) {
    const row: Row = {}
    if (patch.name !== undefined) row.name = patch.name
    if (patch.categorySlug !== undefined) row.category_slug = patch.categorySlug
    if (patch.amount !== undefined) row.amount = patch.amount
    if (patch.currency !== undefined) row.currency = patch.currency
    if (patch.dueDay !== undefined) row.due_day = patch.dueDay
    if (patch.isActive !== undefined) row.is_active = patch.isActive
    if (patch.notes !== undefined) row.notes = patch.notes
    const data = unwrap(await this.sb.from('fixed_expenses').update(row).eq('id', id).eq('user_id', userId).select().single())
    return fixedFrom(data)
  }
  async deleteFixedExpense(userId: string, id: string) {
    const { error } = await this.sb.from('fixed_expenses').delete().eq('id', id).eq('user_id', userId)
    if (error) throw new Error(error.message)
  }

  // ── Gastos ──
  async listExpenses(userId: string) {
    const data = unwrap(await this.sb.from('expenses').select('*').eq('user_id', userId))
    return (data as Row[]).map(expenseFrom)
  }
  async createExpense(userId: string, input: NewExpense) {
    const data = unwrap(await this.sb.from('expenses').insert({
      user_id: userId, name: input.name, category_slug: input.categorySlug,
      amount: input.amount, currency: input.currency, kind: input.kind,
      date: input.date, due_day: input.dueDay, notes: input.notes,
    }).select().single())
    return expenseFrom(data)
  }
  async updateExpense(userId: string, id: string, patch: Partial<Expense>) {
    const row: Row = {}
    if (patch.name !== undefined) row.name = patch.name
    if (patch.categorySlug !== undefined) row.category_slug = patch.categorySlug
    if (patch.amount !== undefined) row.amount = patch.amount
    if (patch.currency !== undefined) row.currency = patch.currency
    if (patch.kind !== undefined) row.kind = patch.kind
    if (patch.date !== undefined) row.date = patch.date
    if (patch.dueDay !== undefined) row.due_day = patch.dueDay
    if (patch.notes !== undefined) row.notes = patch.notes
    const data = unwrap(await this.sb.from('expenses').update(row).eq('id', id).eq('user_id', userId).select().single())
    return expenseFrom(data)
  }
  async deleteExpense(userId: string, id: string) {
    const { error } = await this.sb.from('expenses').delete().eq('id', id).eq('user_id', userId)
    if (error) throw new Error(error.message)
  }

  // ── Cuotas ──
  async listInstallments(userId: string) {
    const data = unwrap(await this.sb.from('installments').select('*').eq('user_id', userId))
    return (data as Row[]).map(installmentFrom)
  }
  async createInstallment(userId: string, input: NewInstallment) {
    const data = unwrap(await this.sb.from('installments').insert({
      user_id: userId, name: input.name, category_slug: input.categorySlug,
      currency: input.currency, installment_amount: input.installmentAmount,
      installments_total: input.installmentsTotal, installments_paid: 0,
      start_date: input.startDate, due_day: input.dueDay, notes: input.notes,
    }).select().single())
    return installmentFrom(data)
  }
  async payInstallment(userId: string, id: string) {
    const { data: cur, error } = await this.sb.from('installments').select('*').eq('id', id).eq('user_id', userId).maybeSingle()
    if (error) throw new Error(error.message)
    if (!cur) throw new Error('Cuota no encontrada')
    const paid = Math.min(cur.installments_total, cur.installments_paid + 1)
    const data = unwrap(await this.sb.from('installments').update({ installments_paid: paid }).eq('id', id).eq('user_id', userId).select().single())
    return installmentFrom(data)
  }
  async deleteInstallment(userId: string, id: string) {
    const { error } = await this.sb.from('installments').delete().eq('id', id).eq('user_id', userId)
    if (error) throw new Error(error.message)
  }

  // ── Metas de ahorro ──
  async listGoals(userId: string) {
    const data = unwrap(await this.sb.from('savings_goals').select('*').eq('user_id', userId))
    return (data as Row[]).map(goalFrom)
  }
  async createGoal(userId: string, input: NewSavingsGoal) {
    const data = unwrap(await this.sb.from('savings_goals').insert({
      user_id: userId, name: input.name, target_amount: input.targetAmount,
      currency: input.currency, target_date: input.targetDate,
    }).select().single())
    return goalFrom(data)
  }
  async updateGoal(userId: string, id: string, patch: Partial<SavingsGoal>) {
    const row: Row = {}
    if (patch.name !== undefined) row.name = patch.name
    if (patch.targetAmount !== undefined) row.target_amount = patch.targetAmount
    if (patch.currency !== undefined) row.currency = patch.currency
    if (patch.targetDate !== undefined) row.target_date = patch.targetDate
    const data = unwrap(await this.sb.from('savings_goals').update(row).eq('id', id).eq('user_id', userId).select().single())
    return goalFrom(data)
  }
  async deleteGoal(userId: string, id: string) {
    const { error } = await this.sb.from('savings_goals').delete().eq('id', id).eq('user_id', userId)
    if (error) throw new Error(error.message)
  }

  // ── Movimientos de ahorro ──
  async listSavingsMovements(userId: string) {
    const data = unwrap(
      await this.sb.from('savings_movements').select('*').eq('user_id', userId).order('date', { ascending: false }),
    )
    return (data as Row[]).map(movementFrom)
  }
  private async applyToBalance(userId: string, currency: string, delta: number) {
    const { data: cfg } = await this.sb.from('savings_config').select('*').eq('user_id', userId).eq('currency', currency).maybeSingle()
    const current = cfg ? Number(cfg.current_balance) : 0
    await this.sb.from('savings_config').upsert(
      { user_id: userId, currency, current_balance: current + delta },
      { onConflict: 'user_id,currency' },
    )
  }
  async createSavingsMovement(userId: string, input: NewSavingsMovement) {
    const data = unwrap(
      await this.sb.from('savings_movements').insert({
        user_id: userId, currency: input.currency, amount: input.amount,
        kind: input.kind, note: input.note, date: input.date,
      }).select().single(),
    )
    const m = movementFrom(data)
    await this.applyToBalance(userId, m.currency, m.kind === 'deposit' ? m.amount : -m.amount)
    return m
  }
  async deleteSavingsMovement(userId: string, id: string) {
    const { data: m } = await this.sb.from('savings_movements').select('*').eq('id', id).eq('user_id', userId).maybeSingle()
    if (m) {
      await this.applyToBalance(userId, m.currency, m.kind === 'deposit' ? -Number(m.amount) : Number(m.amount))
      await this.sb.from('savings_movements').delete().eq('id', id).eq('user_id', userId)
    }
  }

  // ── Historial de precios ──
  async listPriceChanges(userId: string) {
    const data = unwrap(await this.sb.from('subscription_price_changes').select('*').eq('user_id', userId))
    return (data as Row[]).map(priceChangeFrom)
  }

  // ── Ingresos ──
  async listIncomes(userId: string) {
    const data = unwrap(await this.sb.from('incomes').select('*').eq('user_id', userId))
    return (data as Row[]).map(incomeFrom)
  }
  async createIncome(userId: string, input: NewIncome) {
    const data = unwrap(await this.sb.from('incomes').insert({
      user_id: userId, type: input.type, label: input.label, amount: input.amount,
      currency: input.currency, effective_month: input.effectiveMonth, end_month: input.endMonth,
    }).select().single())
    return incomeFrom(data)
  }
  async updateIncome(userId: string, id: string, patch: Partial<Income>) {
    const row: Row = {}
    if (patch.type !== undefined) row.type = patch.type
    if (patch.label !== undefined) row.label = patch.label
    if (patch.amount !== undefined) row.amount = patch.amount
    if (patch.currency !== undefined) row.currency = patch.currency
    if (patch.effectiveMonth !== undefined) row.effective_month = patch.effectiveMonth
    if (patch.endMonth !== undefined) row.end_month = patch.endMonth
    const data = unwrap(await this.sb.from('incomes').update(row).eq('id', id).eq('user_id', userId).select().single())
    return incomeFrom(data)
  }
  async deleteIncome(userId: string, id: string) {
    const { error } = await this.sb.from('incomes').delete().eq('id', id).eq('user_id', userId)
    if (error) throw new Error(error.message)
  }

  // ── Ahorro ──
  async listSavingsConfig(userId: string) {
    const data = unwrap(await this.sb.from('savings_config').select('*').eq('user_id', userId))
    return (data as Row[]).map(savingsFrom)
  }
  async upsertSavingsConfig(
    userId: string,
    currency: Currency,
    patch: Partial<Pick<SavingsConfig, 'monthlyBase' | 'currentBalance'>>,
  ) {
    const row: Row = { user_id: userId, currency }
    if (patch.monthlyBase !== undefined) row.monthly_base = patch.monthlyBase
    if (patch.currentBalance !== undefined) row.current_balance = patch.currentBalance
    const data = unwrap(await this.sb.from('savings_config').upsert(row, { onConflict: 'user_id,currency' }).select().single())
    return savingsFrom(data)
  }
  async listSavingsAdjustments(userId: string) {
    const data = unwrap(await this.sb.from('savings_adjustments').select('*').eq('user_id', userId))
    return (data as Row[]).map(adjFrom)
  }
  async createSavingsAdjustment(userId: string, input: NewSavingsAdjustment) {
    const data = unwrap(await this.sb.from('savings_adjustments').insert({
      user_id: userId, currency: input.currency, amount: input.amount,
      adjustment_type: input.adjustmentType, effective_month: input.effectiveMonth,
      end_month: input.endMonth, note: input.note,
    }).select().single())
    return adjFrom(data)
  }
  async deleteSavingsAdjustment(userId: string, id: string) {
    const { error } = await this.sb.from('savings_adjustments').delete().eq('id', id).eq('user_id', userId)
    if (error) throw new Error(error.message)
  }

  // ── Pagos ──
  async listPayments(userId: string, opts?: { subscriptionId?: string }) {
    let q = this.sb.from('payments').select('*').eq('user_id', userId).order('paid_at', { ascending: false })
    if (opts?.subscriptionId) q = q.eq('subscription_id', opts.subscriptionId)
    const data = unwrap(await q)
    return (data as Row[]).map(paymentFrom)
  }

  // ── Cotización ──
  async getLatestRate() {
    const { data, error } = await this.sb.from('exchange_rates').select('*').order('fetched_at', { ascending: false }).limit(1).maybeSingle()
    if (error) throw new Error(error.message)
    return data ? rateFrom(data) : null
  }
  async saveRate(rate: Omit<ExchangeRate, 'id'>) {
    // En producción la cotización la escribe un cron con service_role.
    // Acá la guardamos solo si las policies lo permiten.
    const data = unwrap(await this.sb.from('exchange_rates').insert({
      base: rate.base, quote: rate.quote, buy: rate.buy, sell: rate.sell,
      rate_date: rate.rateDate, source: rate.source, fetched_at: rate.fetchedAt,
    }).select().single())
    return rateFrom(data)
  }

  // ── Alertas ──
  async getAlertSettings(userId: string) {
    const { data, error } = await this.sb.from('alert_settings').select('*').eq('user_id', userId).maybeSingle()
    if (error) throw new Error(error.message)
    return data ? alertFrom(data) : null
  }
  async updateAlertSettings(userId: string, patch: Partial<AlertSettings>) {
    const row: Row = { user_id: userId }
    if (patch.salaryThresholdPct !== undefined) row.salary_threshold_pct = patch.salaryThresholdPct
    if (patch.enabled !== undefined) row.enabled = patch.enabled
    const data = unwrap(await this.sb.from('alert_settings').upsert(row, { onConflict: 'user_id' }).select().single())
    return alertFrom(data)
  }
}
