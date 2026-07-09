/** Notificaciones derivadas de los datos: cobros próximos, cuotas, alerta y metas. */
import { addMonths, parseISO } from 'date-fns'
import { daysUntil, dueLabel, toISODay } from './billing'
import { formatMoney } from './money'
import { installmentsRemaining } from './summary'
import type {
  Currency,
  Installment,
  SavingsConfig,
  SavingsGoal,
  Subscription,
} from './data/types'

export type NotificationKind = 'charge' | 'installment' | 'budget' | 'goal'

export interface AppNotification {
  id: string
  kind: NotificationKind
  color: string
  title: string
  detail: string
  urgency: number // menor = más urgente (para ordenar)
}

/** Próxima cuota impaga de una compra en cuotas. */
export function nextInstallmentDueISO(i: Installment): string {
  return toISODay(addMonths(parseISO(i.startDate), i.installmentsPaid))
}

function monthsUntil(dateISO: string, now: Date): number {
  const t = parseISO(dateISO)
  return (t.getFullYear() - now.getFullYear()) * 12 + (t.getMonth() - now.getMonth())
}

export function buildNotifications(args: {
  subscriptions: Subscription[]
  installments: Installment[]
  goals: SavingsGoal[]
  savings: SavingsConfig[]
  displayCurrency: Currency
  overThreshold: boolean
  alertEnabled: boolean
  threshold: number
  pctOfIncome: number
  now?: Date
}): AppNotification[] {
  const { subscriptions, installments, goals, savings, overThreshold, alertEnabled, threshold, pctOfIncome } = args
  const now = args.now ?? new Date()
  const out: AppNotification[] = []

  // Cobros de suscripciones dentro de 7 días.
  for (const s of subscriptions) {
    if (!s.isActive) continue
    const d = daysUntil(s.nextChargeDate, now)
    if (d >= 0 && d <= 7) {
      out.push({
        id: `charge-${s.id}`,
        kind: 'charge',
        color: '#6FA800',
        title: `${s.name} se cobra ${dueLabel(s.nextChargeDate, now)}`,
        detail: formatMoney(s.amount, s.currency),
        urgency: d,
      })
    }
  }

  // Cuotas por vencer.
  for (const i of installments) {
    if (installmentsRemaining(i) <= 0) continue
    const due = nextInstallmentDueISO(i)
    const d = daysUntil(due, now)
    if (d >= -3 && d <= 7) {
      out.push({
        id: `inst-${i.id}`,
        kind: 'installment',
        color: '#8B5CF6',
        title: `${i.name}: cuota ${i.installmentsPaid + 1}/${i.installmentsTotal} ${dueLabel(due, now)}`,
        detail: formatMoney(i.installmentAmount, i.currency),
        urgency: d,
      })
    }
  }

  // Alerta de gasto.
  if (alertEnabled && overThreshold) {
    out.push({
      id: 'budget',
      kind: 'budget',
      color: '#FF5C7A',
      title: `Estás gastando el ${Math.round(pctOfIncome)}% de tu sueldo`,
      detail: `Superaste tu umbral del ${threshold}%.`,
      urgency: -10,
    })
  }

  // Metas: recordatorio si se acerca la fecha o ya venció.
  for (const g of goals) {
    const current = savings.find((c) => c.currency === g.currency)?.currentBalance ?? 0
    const remaining = g.targetAmount - current
    if (remaining <= 0) continue
    const months = monthsUntil(g.targetDate, now)
    if (months <= 0) {
      out.push({
        id: `goal-${g.id}`,
        kind: 'goal',
        color: '#00A63E',
        title: `Venció la fecha de "${g.name}"`,
        detail: `Te faltaban ${formatMoney(remaining, g.currency)}.`,
        urgency: -5,
      })
    } else if (months <= 3) {
      out.push({
        id: `goal-${g.id}`,
        kind: 'goal',
        color: '#00A63E',
        title: `Meta "${g.name}" en ${months} ${months === 1 ? 'mes' : 'meses'}`,
        detail: `Te faltan ${formatMoney(remaining, g.currency)} (≈ ${formatMoney(remaining / months, g.currency)}/mes).`,
        urgency: months,
      })
    }
  }

  return out.sort((a, b) => a.urgency - b.urgency)
}
