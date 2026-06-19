/**
 * Contrato único de acceso a datos.
 *
 * Hoy lo implementa `LocalRepository` (Dexie/IndexedDB, offline).
 * Mañana lo implementará `SupabaseRepository` con el MISMO contrato:
 * la app no cambia, solo se flipea el modo (ver `index.ts` y CONNECTION.md).
 */
import type {
  AlertSettings,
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

export interface DataRepository {
  // ── Perfil ──
  getProfile(userId: string): Promise<Profile | null>
  updateProfile(userId: string, patch: Partial<Profile>): Promise<Profile>

  // ── Suscripciones ──
  listSubscriptions(userId: string): Promise<Subscription[]>
  getSubscription(userId: string, id: string): Promise<Subscription | null>
  createSubscription(userId: string, input: NewSubscription): Promise<Subscription>
  updateSubscription(
    userId: string,
    id: string,
    patch: Partial<Subscription>,
  ): Promise<Subscription>
  deleteSubscription(userId: string, id: string): Promise<void>
  /** Marca como pagada: congela TC, crea Payment y avanza el próximo cobro. */
  markSubscriptionPaid(
    userId: string,
    id: string,
    rate: number | null,
  ): Promise<Payment>

  // ── Gastos fijos ──
  listFixedExpenses(userId: string): Promise<FixedExpense[]>
  createFixedExpense(userId: string, input: NewFixedExpense): Promise<FixedExpense>
  updateFixedExpense(
    userId: string,
    id: string,
    patch: Partial<FixedExpense>,
  ): Promise<FixedExpense>
  deleteFixedExpense(userId: string, id: string): Promise<void>

  // ── Ingresos ──
  listIncomes(userId: string): Promise<Income[]>
  createIncome(userId: string, input: NewIncome): Promise<Income>
  updateIncome(userId: string, id: string, patch: Partial<Income>): Promise<Income>
  deleteIncome(userId: string, id: string): Promise<void>

  // ── Ahorro ──
  listSavingsConfig(userId: string): Promise<SavingsConfig[]>
  upsertSavingsConfig(
    userId: string,
    currency: SavingsConfig['currency'],
    patch: Partial<Pick<SavingsConfig, 'monthlyBase' | 'currentBalance'>>,
  ): Promise<SavingsConfig>
  listSavingsAdjustments(userId: string): Promise<SavingsAdjustment[]>
  createSavingsAdjustment(
    userId: string,
    input: NewSavingsAdjustment,
  ): Promise<SavingsAdjustment>
  deleteSavingsAdjustment(userId: string, id: string): Promise<void>

  // ── Pagos (histórico) ──
  listPayments(
    userId: string,
    opts?: { subscriptionId?: string },
  ): Promise<Payment[]>

  // ── Cotización ──
  getLatestRate(): Promise<ExchangeRate | null>
  saveRate(rate: Omit<ExchangeRate, 'id'>): Promise<ExchangeRate>

  // ── Alertas ──
  getAlertSettings(userId: string): Promise<AlertSettings | null>
  updateAlertSettings(
    userId: string,
    patch: Partial<AlertSettings>,
  ): Promise<AlertSettings>

  // ── Gastos (sueltos / mensuales) ──
  listExpenses(userId: string): Promise<Expense[]>
  createExpense(userId: string, input: NewExpense): Promise<Expense>
  updateExpense(
    userId: string,
    id: string,
    patch: Partial<Expense>,
  ): Promise<Expense>
  deleteExpense(userId: string, id: string): Promise<void>

  // ── Compras en cuotas ──
  listInstallments(userId: string): Promise<Installment[]>
  createInstallment(userId: string, input: NewInstallment): Promise<Installment>
  /** Registra el pago de una cuota (installmentsPaid++). */
  payInstallment(userId: string, id: string): Promise<Installment>
  deleteInstallment(userId: string, id: string): Promise<void>

  // ── Metas de ahorro ──
  listGoals(userId: string): Promise<SavingsGoal[]>
  createGoal(userId: string, input: NewSavingsGoal): Promise<SavingsGoal>
  updateGoal(
    userId: string,
    id: string,
    patch: Partial<SavingsGoal>,
  ): Promise<SavingsGoal>
  deleteGoal(userId: string, id: string): Promise<void>

  // ── Movimientos de ahorro (depósitos / retiros) ──
  listSavingsMovements(userId: string): Promise<SavingsMovement[]>
  /** Crea el movimiento y ajusta el balance de savings_config. */
  createSavingsMovement(
    userId: string,
    input: NewSavingsMovement,
  ): Promise<SavingsMovement>
  deleteSavingsMovement(userId: string, id: string): Promise<void>

  // ── Historial de precios de suscripción ──
  listPriceChanges(userId: string): Promise<SubscriptionPriceChange[]>
}
