/** Implementación del repositorio sobre Dexie/IndexedDB (modo offline). */
import { advanceNextCharge, currentMonthISO, periodStart } from '../billing'
import { db } from './local-db'
import { newId } from './ids'
import type { DataRepository } from './repository'
import type {
  AlertSettings,
  Currency,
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

const nowISO = () => new Date().toISOString()
const monthOf = (iso: string) => `${iso.slice(0, 7)}-01`

export class LocalRepository implements DataRepository {
  // ── Perfil ──
  async getProfile(userId: string): Promise<Profile | null> {
    return (await db.profiles.get(userId)) ?? null
  }
  async updateProfile(userId: string, patch: Partial<Profile>): Promise<Profile> {
    await db.profiles.update(userId, { ...patch, updatedAt: nowISO() })
    const p = await db.profiles.get(userId)
    if (!p) throw new Error('Perfil no encontrado')
    return p
  }

  // ── Suscripciones ──
  async listSubscriptions(userId: string): Promise<Subscription[]> {
    return db.subscriptions.where('userId').equals(userId).toArray()
  }
  async getSubscription(userId: string, id: string): Promise<Subscription | null> {
    const s = await db.subscriptions.get(id)
    return s && s.userId === userId ? s : null
  }
  async createSubscription(
    userId: string,
    input: NewSubscription,
  ): Promise<Subscription> {
    const now = nowISO()
    const sub: Subscription = {
      ...input,
      id: newId(),
      userId,
      lastPaidAt: null,
      createdAt: now,
      updatedAt: now,
    }
    await db.subscriptions.put(sub)
    // Precio inicial en el historial (mes de alta).
    await db.price_changes.put({
      id: newId(),
      userId,
      subscriptionId: sub.id,
      amount: sub.amount,
      currency: sub.currency,
      effectiveMonth: monthOf(now),
      createdAt: now,
    })
    return sub
  }
  async updateSubscription(
    userId: string,
    id: string,
    patch: Partial<Subscription>,
  ): Promise<Subscription> {
    const current = await this.getSubscription(userId, id)
    if (!current) throw new Error('Suscripción no encontrada')
    const now = nowISO()
    await db.subscriptions.update(id, { ...patch, updatedAt: now })
    // Cambio de precio → nueva entrada (los meses pasados conservan el precio viejo).
    if (patch.amount !== undefined && patch.amount !== current.amount) {
      await db.price_changes.put({
        id: newId(),
        userId,
        subscriptionId: id,
        amount: patch.amount,
        currency: patch.currency ?? current.currency,
        effectiveMonth: currentMonthISO(),
        createdAt: now,
      })
    }
    return (await db.subscriptions.get(id))!
  }
  async deleteSubscription(userId: string, id: string): Promise<void> {
    const current = await this.getSubscription(userId, id)
    if (!current) return
    await db.subscriptions.delete(id)
  }
  async markSubscriptionPaid(
    userId: string,
    id: string,
    rate: number | null,
  ): Promise<Payment> {
    const sub = await this.getSubscription(userId, id)
    if (!sub) throw new Error('Suscripción no encontrada')
    if (sub.currency === 'USD' && (rate == null || rate <= 0)) {
      throw new Error('No hay cotización del dólar para congelar el pago. Probá con conexión.')
    }
    const now = nowISO()
    const oldNext = sub.nextChargeDate
    const exchangeRate = sub.currency === 'USD' ? rate : null
    const amountArs = sub.currency === 'USD' ? sub.amount * (rate as number) : sub.amount
    const payment: Payment = {
      id: newId(),
      userId,
      subscriptionId: id,
      fixedExpenseId: null,
      amount: sub.amount,
      currency: sub.currency,
      exchangeRate,
      amountArs,
      paidAt: now,
      periodStart: periodStart(oldNext, sub.billingCycle),
      periodEnd: oldNext,
      createdAt: now,
    }
    await db.payments.put(payment)
    await db.subscriptions.update(id, {
      nextChargeDate: advanceNextCharge(oldNext, sub.billingCycle),
      lastPaidAt: now,
      updatedAt: now,
    })
    return payment
  }

  // ── Gastos fijos ──
  async listFixedExpenses(userId: string): Promise<FixedExpense[]> {
    return db.fixed_expenses.where('userId').equals(userId).toArray()
  }
  async createFixedExpense(
    userId: string,
    input: NewFixedExpense,
  ): Promise<FixedExpense> {
    const now = nowISO()
    const fe: FixedExpense = { ...input, id: newId(), userId, createdAt: now, updatedAt: now }
    await db.fixed_expenses.put(fe)
    return fe
  }
  async updateFixedExpense(
    userId: string,
    id: string,
    patch: Partial<FixedExpense>,
  ): Promise<FixedExpense> {
    const current = await db.fixed_expenses.get(id)
    if (!current || current.userId !== userId) throw new Error('Gasto no encontrado')
    await db.fixed_expenses.update(id, { ...patch, updatedAt: nowISO() })
    return (await db.fixed_expenses.get(id))!
  }
  async deleteFixedExpense(userId: string, id: string): Promise<void> {
    const current = await db.fixed_expenses.get(id)
    if (current && current.userId === userId) await db.fixed_expenses.delete(id)
  }

  // ── Ingresos ──
  async listIncomes(userId: string): Promise<Income[]> {
    return db.incomes.where('userId').equals(userId).toArray()
  }
  async createIncome(userId: string, input: NewIncome): Promise<Income> {
    const now = nowISO()
    const inc: Income = { ...input, id: newId(), userId, createdAt: now, updatedAt: now }
    await db.incomes.put(inc)
    return inc
  }
  async updateIncome(
    userId: string,
    id: string,
    patch: Partial<Income>,
  ): Promise<Income> {
    const current = await db.incomes.get(id)
    if (!current || current.userId !== userId) throw new Error('Ingreso no encontrado')
    await db.incomes.update(id, { ...patch, updatedAt: nowISO() })
    return (await db.incomes.get(id))!
  }
  async deleteIncome(userId: string, id: string): Promise<void> {
    const current = await db.incomes.get(id)
    if (current && current.userId === userId) await db.incomes.delete(id)
  }

  // ── Ahorro ──
  async listSavingsConfig(userId: string): Promise<SavingsConfig[]> {
    return db.savings_config.where('userId').equals(userId).toArray()
  }
  async upsertSavingsConfig(
    userId: string,
    currency: Currency,
    patch: Partial<Pick<SavingsConfig, 'monthlyBase' | 'currentBalance'>>,
  ): Promise<SavingsConfig> {
    const existing = await db.savings_config
      .where('[userId+currency]')
      .equals([userId, currency])
      .first()
    const now = nowISO()
    if (existing) {
      await db.savings_config.update(existing.id, { ...patch, updatedAt: now })
      return (await db.savings_config.get(existing.id))!
    }
    const created: SavingsConfig = {
      id: newId(),
      userId,
      currency,
      monthlyBase: patch.monthlyBase ?? 0,
      currentBalance: patch.currentBalance ?? 0,
      updatedAt: now,
    }
    await db.savings_config.put(created)
    return created
  }
  async listSavingsAdjustments(userId: string): Promise<SavingsAdjustment[]> {
    return db.savings_adjustments.where('userId').equals(userId).toArray()
  }
  async createSavingsAdjustment(
    userId: string,
    input: NewSavingsAdjustment,
  ): Promise<SavingsAdjustment> {
    const adj: SavingsAdjustment = {
      ...input,
      id: newId(),
      userId,
      createdAt: nowISO(),
    }
    await db.savings_adjustments.put(adj)
    return adj
  }
  async deleteSavingsAdjustment(userId: string, id: string): Promise<void> {
    const current = await db.savings_adjustments.get(id)
    if (current && current.userId === userId) await db.savings_adjustments.delete(id)
  }

  // ── Pagos ──
  async listPayments(
    userId: string,
    opts?: { subscriptionId?: string },
  ): Promise<Payment[]> {
    let rows = await db.payments.where('userId').equals(userId).toArray()
    if (opts?.subscriptionId) {
      rows = rows.filter((p) => p.subscriptionId === opts.subscriptionId)
    }
    return rows.sort((a, b) => b.paidAt.localeCompare(a.paidAt))
  }

  // ── Cotización ──
  async getLatestRate() {
    const rows = await db.exchange_rates.toArray()
    if (rows.length === 0) return null
    return rows.sort((a, b) => b.fetchedAt.localeCompare(a.fetchedAt))[0]
  }
  async saveRate(rate: Omit<import('./types').ExchangeRate, 'id'>) {
    const created = { ...rate, id: newId() }
    await db.exchange_rates.put(created)
    return created
  }

  // ── Alertas ──
  async getAlertSettings(userId: string): Promise<AlertSettings | null> {
    return (await db.alert_settings.where('userId').equals(userId).first()) ?? null
  }
  async updateAlertSettings(
    userId: string,
    patch: Partial<AlertSettings>,
  ): Promise<AlertSettings> {
    const existing = await db.alert_settings.where('userId').equals(userId).first()
    const now = nowISO()
    if (existing) {
      await db.alert_settings.update(existing.id, { ...patch, updatedAt: now })
      return (await db.alert_settings.get(existing.id))!
    }
    const created: AlertSettings = {
      id: newId(),
      userId,
      salaryThresholdPct: patch.salaryThresholdPct ?? 70,
      enabled: patch.enabled ?? true,
      updatedAt: now,
    }
    await db.alert_settings.put(created)
    return created
  }

  // ── Gastos ──
  async listExpenses(userId: string): Promise<Expense[]> {
    return db.expenses.where('userId').equals(userId).toArray()
  }
  async createExpense(userId: string, input: NewExpense): Promise<Expense> {
    const now = nowISO()
    const e: Expense = { ...input, id: newId(), userId, createdAt: now, updatedAt: now }
    await db.expenses.put(e)
    return e
  }
  async updateExpense(
    userId: string,
    id: string,
    patch: Partial<Expense>,
  ): Promise<Expense> {
    const current = await db.expenses.get(id)
    if (!current || current.userId !== userId) throw new Error('Gasto no encontrado')
    await db.expenses.update(id, { ...patch, updatedAt: nowISO() })
    return (await db.expenses.get(id))!
  }
  async deleteExpense(userId: string, id: string): Promise<void> {
    const current = await db.expenses.get(id)
    if (current && current.userId === userId) await db.expenses.delete(id)
  }

  // ── Cuotas ──
  async listInstallments(userId: string): Promise<Installment[]> {
    return db.installments.where('userId').equals(userId).toArray()
  }
  async createInstallment(
    userId: string,
    input: NewInstallment,
  ): Promise<Installment> {
    const now = nowISO()
    const i: Installment = {
      ...input,
      id: newId(),
      userId,
      installmentsPaid: 0,
      createdAt: now,
      updatedAt: now,
    }
    await db.installments.put(i)
    return i
  }
  async payInstallment(userId: string, id: string): Promise<Installment> {
    const current = await db.installments.get(id)
    if (!current || current.userId !== userId) throw new Error('Cuota no encontrada')
    const paid = Math.min(current.installmentsTotal, current.installmentsPaid + 1)
    await db.installments.update(id, { installmentsPaid: paid, updatedAt: nowISO() })
    return (await db.installments.get(id))!
  }
  async deleteInstallment(userId: string, id: string): Promise<void> {
    const current = await db.installments.get(id)
    if (current && current.userId === userId) await db.installments.delete(id)
  }

  // ── Metas de ahorro ──
  async listGoals(userId: string): Promise<SavingsGoal[]> {
    return db.goals.where('userId').equals(userId).toArray()
  }
  async createGoal(userId: string, input: NewSavingsGoal): Promise<SavingsGoal> {
    const now = nowISO()
    const g: SavingsGoal = { ...input, id: newId(), userId, createdAt: now, updatedAt: now }
    await db.goals.put(g)
    return g
  }
  async updateGoal(userId: string, id: string, patch: Partial<SavingsGoal>): Promise<SavingsGoal> {
    const current = await db.goals.get(id)
    if (!current || current.userId !== userId) throw new Error('Meta no encontrada')
    await db.goals.update(id, { ...patch, updatedAt: nowISO() })
    return (await db.goals.get(id))!
  }
  async deleteGoal(userId: string, id: string): Promise<void> {
    const current = await db.goals.get(id)
    if (current && current.userId === userId) await db.goals.delete(id)
  }

  // ── Movimientos de ahorro ──
  async listSavingsMovements(userId: string): Promise<SavingsMovement[]> {
    const rows = await db.savings_movements.where('userId').equals(userId).toArray()
    return rows.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
  }
  private async applyToBalance(userId: string, currency: Currency, delta: number) {
    const cfg = await db.savings_config
      .where('[userId+currency]')
      .equals([userId, currency])
      .first()
    const now = nowISO()
    if (cfg) {
      await db.savings_config.update(cfg.id, {
        currentBalance: cfg.currentBalance + delta,
        updatedAt: now,
      })
    } else {
      await db.savings_config.put({
        id: newId(), userId, currency, monthlyBase: 0,
        currentBalance: delta, updatedAt: now,
      })
    }
  }
  async createSavingsMovement(
    userId: string,
    input: NewSavingsMovement,
  ): Promise<SavingsMovement> {
    const m: SavingsMovement = { ...input, id: newId(), userId, createdAt: nowISO() }
    await db.savings_movements.put(m)
    await this.applyToBalance(userId, m.currency, m.kind === 'deposit' ? m.amount : -m.amount)
    return m
  }
  async deleteSavingsMovement(userId: string, id: string): Promise<void> {
    const m = await db.savings_movements.get(id)
    if (!m || m.userId !== userId) return
    // revertir el efecto en el balance
    await this.applyToBalance(userId, m.currency, m.kind === 'deposit' ? -m.amount : m.amount)
    await db.savings_movements.delete(id)
  }

  // ── Historial de precios ──
  async listPriceChanges(userId: string): Promise<SubscriptionPriceChange[]> {
    return db.price_changes.where('userId').equals(userId).toArray()
  }
}
