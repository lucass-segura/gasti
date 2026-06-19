import { buildSummary } from '#/lib/summary'
import {
  useAlertSettings,
  useDisplayCurrency,
  useExpenses,
  useIncomes,
  useInstallments,
  useRateValue,
  useSavingsConfig,
  useSubscriptions,
} from './use-gasti'

/** Compone el resumen mensual a partir de todos los datos del usuario. */
export function useSummary() {
  const subs = useSubscriptions()
  const expenses = useExpenses()
  const installments = useInstallments()
  const incomes = useIncomes()
  const savings = useSavingsConfig()
  const alerts = useAlertSettings()
  const rate = useRateValue()
  const displayCurrency = useDisplayCurrency()

  const threshold = alerts.data?.salaryThresholdPct ?? 70
  const ready =
    subs.data != null &&
    expenses.data != null &&
    installments.data != null &&
    incomes.data != null &&
    savings.data != null

  const summary = ready
    ? buildSummary({
        subscriptions: subs.data!,
        expenses: expenses.data!,
        installments: installments.data!,
        incomes: incomes.data!,
        savings: savings.data!,
        displayCurrency,
        rate,
        thresholdPct: threshold,
      })
    : null

  return {
    summary,
    isLoading:
      subs.isLoading ||
      expenses.isLoading ||
      installments.isLoading ||
      incomes.isLoading ||
      savings.isLoading,
    displayCurrency,
    rate,
    threshold,
    alertEnabled: alerts.data?.enabled ?? true,
  }
}
