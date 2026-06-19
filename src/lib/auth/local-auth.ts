/**
 * Auth local (offline). Valida contra la tabla `local_users` de Dexie
 * y guarda la sesión en localStorage. El usuario demo es `pocholo` / `12346`.
 *
 * Cuando se conecte Supabase, esta capa se reemplaza por la auth real
 * (email/pass + Google) detrás del mismo hook `useAuth` (ver CONNECTION.md).
 */
import { db, seedIfEmpty } from '../data/local-db'

export interface Session {
  userId: string
  username: string
  displayName: string
}

const SESSION_KEY = 'gasti.session'

export function readSession(): Session | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}

function writeSession(session: Session | null) {
  if (typeof window === 'undefined') return
  try {
    if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    else window.localStorage.removeItem(SESSION_KEY)
  } catch {
    /* quota llena / storage read-only (modo privado): ignoramos */
  }
}

export async function localSignIn(
  username: string,
  password: string,
): Promise<Session> {
  await seedIfEmpty()
  const user = await db.local_users.get(username.trim().toLowerCase())
  if (!user || user.password !== password) {
    throw new Error('Usuario o contraseña incorrectos')
  }
  const session: Session = {
    userId: user.userId,
    username: user.username,
    displayName: user.displayName,
  }
  writeSession(session)
  return session
}

export async function localSignOut(): Promise<void> {
  writeSession(null)
}
