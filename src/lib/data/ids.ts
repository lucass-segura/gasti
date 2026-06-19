/** Generación de IDs. Usa crypto.randomUUID (navegador + Node ≥19). */
export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  // Fallback muy improbable.
  return 'id-' + Math.abs(Date.now() ^ (Math.floor(performance.now()) * 31)).toString(36)
}

/** ID del usuario demo offline (pocholo). En modo Supabase lo reemplaza auth.uid(). */
export const DEMO_USER_ID = 'local-pocholo'
export const DEMO_USERNAME = 'pocholo'
export const DEMO_PASSWORD = '12346'
