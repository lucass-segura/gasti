/**
 * Hooks de datos de Gasti sobre TanStack Query.
 * Consumen el repositorio (`getRepository()`), agnóstico de local/Supabase.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuth } from '#/lib/auth/context'
import { getRepository } from '#/lib/data'
import { categoryName } from '#/lib/data/catalog'
import { ensureRate, rateValue } from '#/lib/dolar'
import { formatMoney } from '#/lib/money'
import type {
  AlertSettings,
  Currency,
  NewExpense,
  NewFixedExpense,
  NewIncome,
  NewInstallment,
  NewSavingsAdjustment,
  NewSavingsGoal,
  NewSavingsMovement,
  NewSubscription,
  Profile,
  SavingsConfig,
  SavingsGoal,
  Subscription,
} from '#/lib/data/types'

const repo = () => getRepository()

export function useUserId(): string | null {
  const { session } = useAuth()
  return session?.userId ?? null
}

// ── Cotización ──
export function useRate() {
  return useQuery({
    queryKey: ['rate'],
    queryFn: () => ensureRate(),
    staleTime: 1000 * 60 * 60,
  })
}
/** ARS por 1 USD (venta oficial). 0 si no hay cotización. */
export function useRateValue(): number {
  const { data } = useRate()
  return rateValue(data)
}

// ── Perfil ──
export function useProfile() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['profile', userId],
    queryFn: () => repo().getProfile(userId!),
    enabled: !!userId,
  })
}
export function useDisplayCurrency(): Currency {
  const { data } = useProfile()
  return data?.displayCurrency ?? 'ARS'
}
export function useUpdateProfile() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: Partial<Profile>) => repo().updateProfile(userId!, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['profile'] })
      toast.success('Perfil actualizado')
    },
    onError: (e) => toast.error((e as Error).message),
  })
}

// ── Suscripciones ──
export function useSubscriptions() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['subscriptions', userId],
    queryFn: () => repo().listSubscriptions(userId!),
    enabled: !!userId,
  })
}
export function useSubscription(id: string) {
  const userId = useUserId()
  return useQuery({
    queryKey: ['subscription', userId, id],
    queryFn: () => repo().getSubscription(userId!, id),
    enabled: !!userId && !!id,
  })
}
export function useCreateSubscription() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: NewSubscription) => repo().createSubscription(userId!, input),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['subscriptions'] })
      toast.success(`${vars.name} agregada · ${formatMoney(vars.amount, vars.currency)}`)
    },
    onError: (e) => toast.error((e as Error).message),
  })
}
export function useUpdateSubscription() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Subscription> }) =>
      repo().updateSubscription(userId!, id, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['subscriptions'] })
      qc.invalidateQueries({ queryKey: ['subscription'] })
    },
    onError: (e) => toast.error((e as Error).message),
  })
}
export function useDeleteSubscription() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo().deleteSubscription(userId!, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['subscriptions'] })
      toast.success('Suscripción eliminada')
    },
    onError: (e) => toast.error((e as Error).message),
  })
}
export function useMarkPaid() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, rate }: { id: string; rate: number | null }) =>
      repo().markSubscriptionPaid(userId!, id, rate),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['subscriptions'] })
      qc.invalidateQueries({ queryKey: ['subscription'] })
      qc.invalidateQueries({ queryKey: ['payments'] })
      toast.success('Marcada como pagada')
    },
    onError: (e) => toast.error((e as Error).message),
  })
}

// ── Gastos fijos ──
export function useFixedExpenses() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['fixedExpenses', userId],
    queryFn: () => repo().listFixedExpenses(userId!),
    enabled: !!userId,
  })
}
export function useCreateFixedExpense() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: NewFixedExpense) => repo().createFixedExpense(userId!, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fixedExpenses'] })
      toast.success('Gasto fijo agregado')
    },
    onError: (e) => toast.error((e as Error).message),
  })
}
export function useDeleteFixedExpense() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo().deleteFixedExpense(userId!, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fixedExpenses'] })
      toast.success('Gasto eliminado')
    },
    onError: (e) => toast.error((e as Error).message),
  })
}

// ── Ingresos ──
export function useIncomes() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['incomes', userId],
    queryFn: () => repo().listIncomes(userId!),
    enabled: !!userId,
  })
}
export function useCreateIncome() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: NewIncome) => repo().createIncome(userId!, input),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['incomes'] })
      toast.success(`Ingreso de ${formatMoney(vars.amount, vars.currency)} · ${vars.label}`)
    },
    onError: (e) => toast.error((e as Error).message),
  })
}
export function useDeleteIncome() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo().deleteIncome(userId!, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['incomes'] })
      toast.success('Ingreso eliminado')
    },
    onError: (e) => toast.error((e as Error).message),
  })
}

// ── Ahorro ──
export function useSavingsConfig() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['savings', userId],
    queryFn: () => repo().listSavingsConfig(userId!),
    enabled: !!userId,
  })
}
export function useUpsertSavingsConfig() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      currency,
      patch,
    }: {
      currency: Currency
      patch: Partial<Pick<SavingsConfig, 'monthlyBase' | 'currentBalance'>>
    }) => repo().upsertSavingsConfig(userId!, currency, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['savings'] })
      toast.success('Ahorro actualizado')
    },
    onError: (e) => toast.error((e as Error).message),
  })
}
export function useSavingsAdjustments() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['adjustments', userId],
    queryFn: () => repo().listSavingsAdjustments(userId!),
    enabled: !!userId,
  })
}
export function useCreateAdjustment() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: NewSavingsAdjustment) =>
      repo().createSavingsAdjustment(userId!, input),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['adjustments'] })
      toast.success(`Ahorro ajustado · ${formatMoney(vars.amount, vars.currency)}`)
    },
    onError: (e) => toast.error((e as Error).message),
  })
}
export function useDeleteAdjustment() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo().deleteSavingsAdjustment(userId!, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['adjustments'] }),
    onError: (e) => toast.error((e as Error).message),
  })
}

// ── Pagos ──
export function usePayments(subscriptionId?: string) {
  const userId = useUserId()
  return useQuery({
    queryKey: ['payments', userId, subscriptionId ?? 'all'],
    queryFn: () => repo().listPayments(userId!, { subscriptionId }),
    enabled: !!userId,
  })
}

// ── Alertas ──
export function useAlertSettings() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['alertSettings', userId],
    queryFn: () => repo().getAlertSettings(userId!),
    enabled: !!userId,
  })
}
export function useUpdateAlertSettings() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: Partial<AlertSettings>) =>
      repo().updateAlertSettings(userId!, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['alertSettings'] })
      toast.success('Alerta actualizada')
    },
    onError: (e) => toast.error((e as Error).message),
  })
}

// ── Gastos ──
export function useExpenses() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['expenses', userId],
    queryFn: () => repo().listExpenses(userId!),
    enabled: !!userId,
  })
}
export function useCreateExpense() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: NewExpense) => repo().createExpense(userId!, input),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['expenses'] })
      toast.success(`Gasto de ${formatMoney(vars.amount, vars.currency)} en ${categoryName(vars.categorySlug)}`)
    },
    onError: (e) => toast.error((e as Error).message),
  })
}
export function useDeleteExpense() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo().deleteExpense(userId!, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] })
      toast.success('Gasto eliminado')
    },
    onError: (e) => toast.error((e as Error).message),
  })
}

// ── Cuotas ──
export function useInstallments() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['installments', userId],
    queryFn: () => repo().listInstallments(userId!),
    enabled: !!userId,
  })
}
export function useCreateInstallment() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: NewInstallment) => repo().createInstallment(userId!, input),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['installments'] })
      toast.success(`${vars.name}: ${vars.installmentsTotal} cuotas de ${formatMoney(vars.installmentAmount, vars.currency)}`)
    },
    onError: (e) => toast.error((e as Error).message),
  })
}
export function usePayInstallment() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo().payInstallment(userId!, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['installments'] })
      toast.success('Cuota registrada')
    },
    onError: (e) => toast.error((e as Error).message),
  })
}
export function useDeleteInstallment() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo().deleteInstallment(userId!, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['installments'] })
      toast.success('Compra eliminada')
    },
    onError: (e) => toast.error((e as Error).message),
  })
}

// ── Metas de ahorro ──
export function useGoals() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['goals', userId],
    queryFn: () => repo().listGoals(userId!),
    enabled: !!userId,
  })
}
export function useCreateGoal() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: NewSavingsGoal) => repo().createGoal(userId!, input),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['goals'] })
      toast.success(`Meta "${vars.name}" · objetivo ${formatMoney(vars.targetAmount, vars.currency)}`)
    },
    onError: (e) => toast.error((e as Error).message),
  })
}
export function useUpdateGoal() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<SavingsGoal> }) =>
      repo().updateGoal(userId!, id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['goals'] }),
    onError: (e) => toast.error((e as Error).message),
  })
}
export function useDeleteGoal() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo().deleteGoal(userId!, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['goals'] })
      toast.success('Meta eliminada')
    },
    onError: (e) => toast.error((e as Error).message),
  })
}

// ── Movimientos de ahorro ──
export function useSavingsMovements() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['movements', userId],
    queryFn: () => repo().listSavingsMovements(userId!),
    enabled: !!userId,
  })
}
export function useCreateSavingsMovement() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: NewSavingsMovement) => repo().createSavingsMovement(userId!, input),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['movements'] })
      qc.invalidateQueries({ queryKey: ['savings'] })
      toast.success(
        `${vars.kind === 'deposit' ? 'Depósito' : 'Retiro'} de ${formatMoney(vars.amount, vars.currency)}`,
      )
    },
    onError: (e) => toast.error((e as Error).message),
  })
}
export function useDeleteSavingsMovement() {
  const userId = useUserId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => repo().deleteSavingsMovement(userId!, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['movements'] })
      qc.invalidateQueries({ queryKey: ['savings'] })
    },
    onError: (e) => toast.error((e as Error).message),
  })
}

// ── Historial de precios ──
export function usePriceChanges() {
  const userId = useUserId()
  return useQuery({
    queryKey: ['priceChanges', userId],
    queryFn: () => repo().listPriceChanges(userId!),
    enabled: !!userId,
  })
}
