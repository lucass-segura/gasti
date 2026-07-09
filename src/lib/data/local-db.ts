/**
 * Base local (Dexie / IndexedDB) — persistencia offline.
 * Seed mínimo de usuario nuevo: perfil + config, SIN datos de ejemplo.
 * El usuario demo (offline) es `pocholo` / `12346`.
 */
import Dexie, { type Table } from 'dexie'
import { todayISO } from '../billing'
import { DEMO_PASSWORD, DEMO_USER_ID, DEMO_USERNAME, newId } from './ids'
import type {
  AlertSettings,
  ExchangeRate,
  Expense,
  FixedExpense,
  Income,
  Installment,
  Payment,
  Profile,
  SavingsAdjustment,
  SavingsConfig,
  SavingsGoal,
  SavingsMovement,
  Subscription,
  SubscriptionPriceChange,
} from './types'

export interface LocalUser {
  username: string
  password: string
  userId: string
  displayName: string
}

export class GastiDB extends Dexie {
  profiles!: Table<Profile, string>
  subscriptions!: Table<Subscription, string>
  fixed_expenses!: Table<FixedExpense, string>
  expenses!: Table<Expense, string>
  installments!: Table<Installment, string>
  incomes!: Table<Income, string>
  savings_config!: Table<SavingsConfig, string>
  savings_adjustments!: Table<SavingsAdjustment, string>
  payments!: Table<Payment, string>
  exchange_rates!: Table<ExchangeRate, string>
  alert_settings!: Table<AlertSettings, string>
  goals!: Table<SavingsGoal, string>
  savings_movements!: Table<SavingsMovement, string>
  price_changes!: Table<SubscriptionPriceChange, string>
  local_users!: Table<LocalUser, string>

  constructor() {
    super('gasti')
    this.version(1).stores({
      profiles: 'id',
      subscriptions: 'id, userId',
      fixed_expenses: 'id, userId',
      incomes: 'id, userId',
      savings_config: 'id, userId, [userId+currency]',
      savings_adjustments: 'id, userId',
      payments: 'id, userId, subscriptionId',
      exchange_rates: 'id, rateDate',
      alert_settings: 'id, userId',
      local_users: 'username',
    })
    // v2: gastos sueltos/mensuales y compras en cuotas
    this.version(2).stores({
      expenses: 'id, userId',
      installments: 'id, userId',
    })
    // v3: metas de ahorro
    this.version(3).stores({
      goals: 'id, userId',
    })
    // v4: movimientos de ahorro e historial de precios
    this.version(4).stores({
      savings_movements: 'id, userId, [userId+currency]',
      price_changes: 'id, userId, subscriptionId',
    })
  }
}

export const db = new GastiDB()

/** Crea el usuario demo + config base si la base está vacía (estado nuevo). */
export async function seedIfEmpty(): Promise<void> {
  const existing = await db.profiles.get(DEMO_USER_ID)
  if (existing) return

  const now = new Date().toISOString()

  await db.profiles.put({
    id: DEMO_USER_ID,
    email: 'pocholo@gasti.app',
    fullName: 'Pocholo',
    avatarUrl: null,
    displayCurrency: 'ARS',
    theme: 'dark',
    username: null,
    pinHash: null,
    pinLastUsedAt: null,
    createdAt: now,
    updatedAt: now,
  })

  await db.local_users.put({
    username: DEMO_USERNAME,
    password: DEMO_PASSWORD,
    userId: DEMO_USER_ID,
    displayName: 'Pocholo',
  })

  await db.alert_settings.put({
    id: newId(),
    userId: DEMO_USER_ID,
    salaryThresholdPct: 70,
    enabled: true,
    updatedAt: now,
  })

  await db.savings_config.bulkPut([
    { id: newId(), userId: DEMO_USER_ID, currency: 'ARS', monthlyBase: 0, currentBalance: 0, updatedAt: now },
    { id: newId(), userId: DEMO_USER_ID, currency: 'USD', monthlyBase: 0, currentBalance: 0, updatedAt: now },
  ])

  // Cotización fallback (DolarApi la actualiza apenas haya conexión).
  await db.exchange_rates.put({
    id: newId(),
    base: 'USD',
    quote: 'ARS',
    buy: 1190,
    sell: 1210,
    rateDate: todayISO(),
    source: 'fallback-offline',
    fetchedAt: now,
  })
}

/** Borra TODOS los datos locales (empezar de cero). Se vuelve a seedear al recargar. */
export async function resetAllData(): Promise<void> {
  await db.delete()
  try {
    window.localStorage.removeItem('gasti.session')
  } catch {
    /* noop */
  }
}
