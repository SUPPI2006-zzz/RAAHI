import { isSupabaseConfigured, supabase } from './supabaseClient'

function assertConfigured() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase authentication is not configured yet. Continuing in guest mode.',
    )
  }
}

export async function signUpWithEmail({ email, password, fullName }) {
  assertConfigured()
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName || '' },
      emailRedirectTo: `${window.location.origin}/auth`,
    },
  })
  if (error) throw error
  return data
}

export async function signInWithEmail({ email, password }) {
  assertConfigured()
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  if (error) throw error
  return data
}

export async function signInWithGoogle() {
  assertConfigured()
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/map`,
    },
  })
  if (error) throw error
  return data
}

export async function signOut() {
  if (!supabase) return
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function sendPasswordResetEmail(email) {
  assertConfigured()
  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  })
  if (error) throw error
  return data
}

export async function updatePassword(newPassword) {
  assertConfigured()
  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  })
  if (error) throw error
  return data
}

export async function getCurrentSession() {
  if (!supabase) return null
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  return data.session
}

export async function refreshAuthSession() {
  assertConfigured()
  const { data, error } = await supabase.auth.refreshSession()
  if (error) throw error
  return data.session
}

export function subscribeToAuthChanges(callback) {
  if (!supabase) {
    return { unsubscribe: () => {} }
  }
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session)
  })
  return data.subscription
}
