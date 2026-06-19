/**
 * Proyección de ahorro (núcleo de la lógica).
 *
 * Fórmula (spec):
 *   proyección(mes_n) = balance_actual
 *                     + base_mensual * n
 *                     + Σ(ajustes_recurrentes proyectados, activos en cada mes futuro)
 *                     + Σ(ajustes_únicos YA aplicados)   // efectivos <= mes actual
 *
 * Los ajustes únicos FUTUROS no se proyectan.
 * Un ajuste recurrente "cambia la base" desde su mes efectivo (suma cada mes activo).
 */
import { addMonths, parseISO } from 'date-fns'
import type { SavingsAdjustment } from './data/types'

export interface ProjectionPoint {
  monthIndex: number // 0 = mes actual
  monthISO: string // 'YYYY-MM-01'
  value: number
}

/** Clave comparable año*12+mes. */
function monthOrdinal(d: Date): number {
  return d.getFullYear() * 12 + d.getMonth()
}

function adjustmentActiveIn(adj: SavingsAdjustment, monthOrd: number): boolean {
  const start = monthOrdinal(parseISO(adj.effectiveMonth))
  const end = adj.endMonth ? monthOrdinal(parseISO(adj.endMonth)) : Infinity
  return start <= monthOrd && monthOrd <= end
}

export interface ProjectionInput {
  currentBalance: number
  monthlyBase: number
  adjustments: SavingsAdjustment[]
}

/**
 * Genera la serie de proyección para `horizonMonths` meses (incluye el mes 0).
 */
export function projectSavings(
  input: ProjectionInput,
  horizonMonths: number,
  from: Date = new Date(),
): ProjectionPoint[] {
  const { currentBalance, monthlyBase, adjustments } = input
  const nowOrd = monthOrdinal(from)

  const recurring = adjustments.filter((a) => a.adjustmentType === 'recurring')
  // Ajustes únicos ya aplicados (mes efectivo <= mes actual): suman como constante.
  const appliedOneTime = adjustments
    .filter((a) => a.adjustmentType === 'one_time')
    .filter((a) => monthOrdinal(parseISO(a.effectiveMonth)) <= nowOrd)
    .reduce((s, a) => s + a.amount, 0)

  const base = currentBalance + appliedOneTime
  const points: ProjectionPoint[] = []
  let recurringAccum = 0

  for (let n = 0; n <= horizonMonths; n++) {
    const monthDate = addMonths(from, n)
    if (n > 0) {
      // suma de recurrentes activos en este mes futuro
      const ord = monthOrdinal(monthDate)
      for (const adj of recurring) {
        if (adjustmentActiveIn(adj, ord)) recurringAccum += adj.amount
      }
    }
    points.push({
      monthIndex: n,
      monthISO: `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}-01`,
      value: base + monthlyBase * n + recurringAccum,
    })
  }
  return points
}

/** Valor final proyectado al horizonte. */
export function projectedTotal(
  input: ProjectionInput,
  horizonMonths: number,
  from: Date = new Date(),
): number {
  const series = projectSavings(input, horizonMonths, from)
  return series[series.length - 1]?.value ?? input.currentBalance
}
