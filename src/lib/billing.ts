/**
 * Cálculos de facturación: próximo cobro, días restantes y progreso del período.
 * Todo en fechas locales, con strings ISO 'YYYY-MM-DD'.
 */
import {
  addMonths,
  addYears,
  differenceInCalendarDays,
  format,
  parseISO,
  startOfDay,
} from 'date-fns'
import type { BillingCycle } from './data/types'

export const ISO_DAY = 'yyyy-MM-dd'

export function todayISO(): string {
  return format(startOfDay(new Date()), ISO_DAY)
}

export function toISODay(date: Date): string {
  return format(startOfDay(date), ISO_DAY)
}

/** Setea el día del mes con clamp al último día válido (ej. 31 de febrero → 28/29). */
function withDayOfMonth(date: Date, day: number): Date {
  const year = date.getFullYear()
  const month = date.getMonth()
  const lastDay = new Date(year, month + 1, 0).getDate()
  return startOfDay(new Date(year, month, Math.min(day, lastDay)))
}

/**
 * Próxima fecha de cobro a partir del día de cobro y el ciclo.
 * - mensual: la próxima ocurrencia de `billingDay` (este mes o el siguiente).
 * - anual: la próxima ocurrencia de `billingDay` en el mes actual o siguiente
 *   (el formulario puede sobreescribir con una fecha exacta).
 */
export function computeInitialNextCharge(
  billingDay: number,
  cycle: BillingCycle,
  from: Date = new Date(),
): string {
  const base = startOfDay(from)
  let candidate = withDayOfMonth(base, billingDay)
  if (candidate < base) {
    candidate = withDayOfMonth(addMonths(base, 1), billingDay)
  }
  // Para anual, la primera fecha igual es la próxima ocurrencia del día;
  // los cobros siguientes avanzan de a 1 año (ver advanceNextCharge).
  void cycle
  return toISODay(candidate)
}

/** Avanza la fecha de cobro un ciclo completo. */
export function advanceNextCharge(
  currentNextISO: string,
  cycle: BillingCycle,
): string {
  const current = parseISO(currentNextISO)
  const next = cycle === 'yearly' ? addYears(current, 1) : addMonths(current, 1)
  return toISODay(next)
}

/** Inicio del período de facturación que termina en `nextCharge`. */
export function periodStart(nextChargeISO: string, cycle: BillingCycle): string {
  const end = parseISO(nextChargeISO)
  const start = cycle === 'yearly' ? addYears(end, -1) : addMonths(end, -1)
  return toISODay(start)
}

/** Días (enteros) hasta una fecha. Negativo si ya pasó. */
export function daysUntil(dateISO: string, today: Date = new Date()): number {
  return differenceInCalendarDays(parseISO(dateISO), startOfDay(today))
}

/**
 * Progreso del período de facturación: % transcurrido entre el inicio del
 * período y la próxima fecha de cobro. Clamp 0..100.
 */
export function billingProgress(
  nextChargeISO: string,
  cycle: BillingCycle,
  today: Date = new Date(),
): { start: string; end: string; elapsedPct: number; daysLeft: number } {
  const start = periodStart(nextChargeISO, cycle)
  const end = nextChargeISO
  const total = differenceInCalendarDays(parseISO(end), parseISO(start)) || 1
  const elapsed = differenceInCalendarDays(startOfDay(today), parseISO(start))
  const elapsedPct = Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)))
  return { start, end, elapsedPct, daysLeft: daysUntil(end, today) }
}

/** Etiqueta amigable de cuánto falta: "en 14 días", "hoy", "vencido hace 2 días". */
export function dueLabel(dateISO: string, today: Date = new Date()): string {
  const d = daysUntil(dateISO, today)
  if (d === 0) return 'hoy'
  if (d === 1) return 'mañana'
  if (d > 1) return `en ${d} días`
  if (d === -1) return 'venció ayer'
  return `vencido hace ${Math.abs(d)} días`
}

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]

/** "12 de junio de 2026" */
export function formatDateLong(dateISO: string | null): string {
  if (!dateISO) return '—'
  const d = parseISO(dateISO)
  return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`
}

/** "12 jun" */
export function formatDateShort(dateISO: string | null): string {
  if (!dateISO) return '—'
  const d = parseISO(dateISO)
  return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`
}

/** Primer día del mes actual en ISO (para ingresos/ajustes). */
export function currentMonthISO(date: Date = new Date()): string {
  return toISODay(new Date(date.getFullYear(), date.getMonth(), 1))
}
