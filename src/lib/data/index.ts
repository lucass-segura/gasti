/**
 * Punto de entrada de la capa de datos.
 *
 * `VITE_DATA_MODE` decide la implementación:
 *   - 'local'    → Dexie/IndexedDB (offline, default).  ← AHORA
 *   - 'supabase' → SupabaseRepository (ver CONNECTION.md). ← DESPUÉS
 *
 * La app SIEMPRE consume `getRepository()`; cambiar de modo no toca features.
 */
import { LocalRepository } from './local-repo'
import { SupabaseRepository } from './supabase-repo'
import { seedIfEmpty } from './local-db'
import type { DataRepository } from './repository'

export type DataMode = 'local' | 'supabase'

export const DATA_MODE: DataMode =
  (import.meta.env.VITE_DATA_MODE as DataMode) ?? 'local'

let repo: DataRepository | null = null

export function getRepository(): DataRepository {
  if (repo) return repo
  if (DATA_MODE === 'supabase') {
    repo = new SupabaseRepository()
  } else {
    repo = new LocalRepository()
  }
  return repo
}

/** Inicializa la base local (seed idempotente). Llamar al arrancar la app. */
export async function initData(): Promise<void> {
  if (DATA_MODE === 'local') {
    await seedIfEmpty()
  }
}

/** Borra todos los datos locales para empezar de cero. */
export async function resetData(): Promise<void> {
  if (DATA_MODE === 'local') {
    const { resetAllData } = await import('./local-db')
    await resetAllData()
  }
}

export * from './types'
export { CATEGORIES, CATALOG, CATEGORY_BY_SLUG, CATALOG_BY_SLUG, categoryColor, categoryName, catalogByCategory } from './catalog'
export { DEMO_USERNAME, DEMO_PASSWORD, DEMO_USER_ID } from './ids'
