/** Contexto de autenticación. Local (offline) o Supabase, según VITE_DATA_MODE. */
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { DATA_MODE } from '../data'
import { getSupabase } from '../supabase/client'
import { localSignIn, localSignOut, readSession, type Session } from './local-auth'

interface AuthState {
  session: Session | null
  loading: boolean
  googleEnabled: boolean
  signIn: (usernameOrEmail: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)
const isSupabase = DATA_MODE === 'supabase'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapSupabase(s: any): Session | null {
  if (!s?.user) return null
  const u = s.user
  return {
    userId: u.id,
    username: u.email ?? '',
    displayName: u.user_metadata?.full_name ?? u.user_metadata?.name ?? u.email ?? 'vos',
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isSupabase) {
      setSession(readSession())
      setLoading(false)
      return
    }
    const sb = getSupabase()
    sb.auth.getSession().then(({ data }) => {
      setSession(mapSupabase(data.session))
      setLoading(false)
    })
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(mapSupabase(s)))
    return () => data.subscription.unsubscribe()
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      session,
      loading,
      googleEnabled: isSupabase,
      async signIn(usernameOrEmail, password) {
        if (isSupabase) {
          const { error } = await getSupabase().auth.signInWithPassword({
            email: usernameOrEmail.trim(),
            password,
          })
          if (error) throw new Error(error.message)
        } else {
          setSession(await localSignIn(usernameOrEmail, password))
        }
      },
      async signUp(email, password) {
        if (!isSupabase) {
          throw new Error('El registro se habilita al conectar Supabase (ver CONNECTION.md).')
        }
        const { data, error } = await getSupabase().auth.signUp({
          email: email.trim(),
          password,
        })
        if (error) throw new Error(error.message)
        // Si el proyecto exige confirmación de email, no hay sesión todavía.
        return { needsConfirmation: !data.session }
      },
      async signInWithGoogle() {
        if (!isSupabase) {
          throw new Error('Google OAuth se habilita al conectar Supabase (ver CONNECTION.md).')
        }
        const redirectTo =
          typeof window !== 'undefined' ? `${window.location.origin}/home` : undefined
        const { error } = await getSupabase().auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo },
        })
        if (error) throw new Error(error.message)
      },
      async signOut() {
        if (isSupabase) {
          await getSupabase().auth.signOut()
        } else {
          await localSignOut()
        }
        setSession(null)
      },
    }),
    [session, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
