/**
 * Cliente de Supabase (navegador). Usa SOLO la anon key.
 * Se inicializa de forma perezosa y solo si hay credenciales (ver CONNECTION.md).
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(url && anon)

let client: SupabaseClient | null = null

export function getSupabase(): SupabaseClient {
  if (!url || !anon) {
    throw new Error(
      'Faltan VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Seguí CONNECTION.md.',
    )
  }
  if (!client) {
    client = createClient(url, anon, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  }
  return client
}
