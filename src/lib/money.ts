/**
 * Monedas: formateo (es-AR) y conversión ARS ↔ USD.
 *
 * Modelo de conversión (ver spec):
 *  - El tipo de cambio es "ARS por 1 USD". Usamos la cotización oficial.
 *  - Para estimar (proyección / cobros futuros) se usa la cotización ACTUAL.
 *  - Para pagos YA hechos, el TC se congela en el registro de `payment`.
 */
import type { BillingCycle, Currency } from './data/types'

export function formatMoney(
  amount: number,
  currency: Currency,
  opts: { decimals?: boolean; compact?: boolean } = {},
): string {
  const { decimals = false, compact = false } = opts
  const fractionDigits = decimals ? 2 : 0
  const formatted = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
    notation: compact ? 'compact' : 'standard',
  }).format(amount)
  // Intl muestra USD como "US$"; lo dejamos así para distinguir de ARS "$".
  return formatted
}

/** Solo el número, sin símbolo (para count-up animado, etc.). */
export function formatNumber(amount: number, decimals = 0): string {
  return new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount)
}

export function symbolFor(currency: Currency): string {
  return currency === 'USD' ? 'US$' : '$'
}

/** ARS por 1 USD → convierte USD a ARS. */
export function usdToArs(usd: number, rate: number): number {
  return usd * rate
}
/** ARS por 1 USD → convierte ARS a USD. */
export function arsToUsd(ars: number, rate: number): number {
  return rate > 0 ? ars / rate : 0
}

/** Convierte cualquier monto entre ARS y USD usando la cotización dada. */
export function convert(
  amount: number,
  from: Currency,
  to: Currency,
  rate: number,
): number {
  if (from === to) return amount
  if (from === 'USD' && to === 'ARS') return usdToArs(amount, rate)
  if (from === 'ARS' && to === 'USD') return arsToUsd(amount, rate)
  return amount
}

/** Lleva un monto a la moneda de visualización del usuario. */
export function toDisplayCurrency(
  amount: number,
  currency: Currency,
  displayCurrency: Currency,
  rate: number,
): number {
  return convert(amount, currency, displayCurrency, rate)
}

/** Equivalente mensual de un monto según su ciclo (anual → /12). */
export function monthlyEquivalent(amount: number, cycle: BillingCycle): number {
  return cycle === 'yearly' ? amount / 12 : amount
}
