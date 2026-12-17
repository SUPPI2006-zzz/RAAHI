import { useEffect, useMemo, useState } from 'react'
import {
  getCurrentSession,
  refreshAuthSession,
  sendPasswordResetEmail,
  signInWithEmail,
  signInWithGoogle,
  signOut,
  signUpWithEmail,
  subscribeToAuthChanges,
  updatePassword,
} from '../services/authService'
import { isSupabaseConfigured } from '../services/supabaseClient'
import { AuthContext } from './AuthContextObject'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return undefined
    }

    let active = true
    getCurrentSession()
      .then((initialSession) => {
        if (active) {
          setSession(initialSession)
          setLoading(false)
        }
      })
      .catch(() => {
        if (active) setLoading(false)
      })

    const subscription = subscribeToAuthChanges((_event, nextSession) => {
      if (active) {
        setSession(nextSession)
        setLoading(false)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const value = useMemo(
    () => ({
      isConfigured: isSupabaseConfigured,
      loading,
      session,
      user: session?.user ?? null,
      accessToken: session?.access_token ?? null,
      isAuthenticated: Boolean(session?.user),
      signUp: signUpWithEmail,
      signIn: signInWithEmail,
      signInWithGoogle,
      signOut,
      sendPasswordResetEmail,
      updatePassword,
      refreshSession: refreshAuthSession,
    }),
    [loading, session],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
