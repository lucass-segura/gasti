/** Eventos del calendario: suscripciones, gastos y cuotas de un mes dado. */
import type { Currency, Expense, Installment, Subscription } from './data/types'

export type EventType = 'subscription' | 'expense' | 'installment'

export interface CalendarEvent {
  id: string
  type: EventType
  day: number
  name: string
  amount: number
  currency: Currency
  categorySlug: string
  sub?: Subscription
}

function ordOf(dateISO: string): number {
  const [y, m] = dateISO.split('-').map(Number)
  return y * 12 + (m - 1)
}

/** Construye los eventos de cobro/pago para el mes (year, month=1-12). */
export function monthEvents(
  year: number,
  month: number,
  data: {
    subscriptions: Subscription[]
    expenses: Expense[]
    installments: Installment[]
  },
): CalendarEvent[] {
  const daysInMonth = new Date(year, month, 0).getDate()
  const monthOrd = year * 12 + (month - 1)
  const clampDay = (d: number) => Math.min(Math.max(1, d), daysInMonth)
  const events: CalendarEvent[] = []

  for (const s of data.subscriptions) {
    if (!s.isActive) continue
    if (s.billingCycle === 'monthly') {
      events.push(makeSub(s, clampDay(s.billingDay)))
    } else {
      const [ny, nm, nd] = s.nextChargeDate.split('-').map(Number)
      if (ny === year && nm === month) events.push(makeSub(s, nd))
    }
  }

  for (const e of data.expenses) {
    if (e.kind === 'one_time') {
      const [ey, em, ed] = e.date.split('-').map(Number)
      if (ey === year && em === month) {
        events.push({
          id: e.id, type: 'expense', day: ed, name: e.name,
          amount: e.amount, currency: e.currency, categorySlug: e.categorySlug,
        })
      }
    } else if (ordOf(e.date) <= monthOrd) {
      const day = e.dueDay ?? Number(e.date.split('-')[2])
      events.push({
        id: e.id, type: 'expense', day: clampDay(day), name: e.name,
        amount: e.amount, currency: e.currency, categorySlug: e.categorySlug,
      })
    }
  }

  for (const i of data.installments) {
    const startOrd = ordOf(i.startDate)
    if (monthOrd >= startOrd && monthOrd <= startOrd + i.installmentsTotal - 1) {
      const cuotaNum = monthOrd - startOrd + 1
      events.push({
        id: i.id, type: 'installment', day: clampDay(i.dueDay),
        name: `${i.name} · cuota ${cuotaNum}/${i.installmentsTotal}`,
        amount: i.installmentAmount, currency: i.currency, categorySlug: i.categorySlug,
      })
    }
  }

  return events.sort((a, b) => a.day - b.day)
}

function makeSub(s: Subscription, day: number): CalendarEvent {
  return {
    id: s.id, type: 'subscription', day, name: s.name,
    amount: s.amount, currency: s.currency, categorySlug: s.categorySlug, sub: s,
  }
}
