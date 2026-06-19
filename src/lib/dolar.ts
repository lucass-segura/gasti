/**
 * Cotización del dólar oficial (DolarApi). Gratis, sin auth.
 *  GET https://dolarapi.com/v1/dolares/oficial → { compra, venta, ... }
 *
 * Estrategia: refrescar como mucho 1×/día si hay conexión; offline cae a la
 * última cotización guardada (incluye el fallback del seed). Nunca rompe.
 */
import { todayISO } from './billing'
import { getRepository } from './data'
import type { ExchangeRate } from './data/types'

const DOLAR_URL =
  import.meta.env.VITE_DOLAR_API_URL ??
  'https://dolarapi.com/v1/dolares/oficial'

export async function fetchOficialRate(): Promise<{
  buy: number
  sell: number
} | null> {
  try {
    const res = await fetch(DOLAR_URL, { headers: { accept: 'application/json' } })
    if (!res.ok) return null
    const data = (await res.json()) as { compra?: number; venta?: number }
    const buy = Number(data.compra)
    const sell = Number(data.venta)
    if (!Number.isFinite(buy) || !Number.isFinite(sell) || sell <= 0) return null
    return { buy, sell }
  } catch {
    return null // offline o error de red
  }
}

/** Asegura tener una cotización vigente; la persiste vía repo. */
export async function ensureRate(): Promise<ExchangeRate | null> {
  const repo = getRepository()
  const latest = await repo.getLatestRate()
  const today = todayISO()

  // Ya tenemos la oficial de hoy → no refetch.
  if (latest && latest.rateDate === today && latest.source === 'dolarapi-oficial') {
    return latest
  }

  const fresh = await fetchOficialRate()
  if (fresh) {
    const value = {
      base: 'USD' as const,
      quote: 'ARS' as const,
      buy: fresh.buy,
      sell: fresh.sell,
      rateDate: today,
      source: 'dolarapi-oficial',
      fetchedAt: new Date().toISOString(),
    }
    try {
      // En modo Supabase la escritura puede estar bloqueada por RLS (la hace un cron).
      return await repo.saveRate(value)
    } catch {
      return { ...value, id: 'transient' }
    }
  }
  return latest // offline → última conocida
}

/** ARS por 1 USD a usar para conversiones/estimaciones (venta oficial). */
export function rateValue(rate: ExchangeRate | null | undefined): number {
  return rate?.sell ?? 0
}
