/**
 * PIN de acceso de 4 dígitos.
 *
 * - Nunca se guarda el PIN plano: se persiste un SHA-256 salteado con el
 *   user id, en la MISMA fila del perfil (username, email, pin, última vez).
 * - Ventana de gracia: si el PIN se validó hace menos de 1 hora, no se
 *   vuelve a pedir. El chequeo es por eventos (mount / volver a la app),
 *   nunca por polling.
 */

export const PIN_WINDOW_MS = 60 * 60 * 1000 // 1 hora

export async function hashPin(userId: string, pin: string): Promise<string> {
  const data = new TextEncoder().encode(`gasti:${userId}:${pin}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/** ¿El último uso del PIN sigue dentro de la ventana de 1 hora? */
export function pinIsFresh(pinLastUsedAt: string | null): boolean {
  if (!pinLastUsedAt) return false
  const last = new Date(pinLastUsedAt).getTime()
  return Number.isFinite(last) && Date.now() - last < PIN_WINDOW_MS
}

export const PIN_LENGTH = 4
export const isValidPin = (pin: string) => /^\d{4}$/.test(pin)
