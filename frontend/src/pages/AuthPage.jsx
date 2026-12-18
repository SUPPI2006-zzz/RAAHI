import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, Eye, EyeOff, KeyRound, Mail } from 'lucide-react'
import MoirePattern from '../animations/MoirePattern'
import PixelSorting from '../animations/PixelSorting'
import VoronoiCanvas from '../animations/VoronoiCanvas'
import RaahiLogo from '../components/RaahiLogo'
import { useAuth } from '../hooks/useAuth'

export default function AuthPage({ mode = 'login' }) {
  const navigate = useNavigate()
  const location = useLocation()
  const {
    isConfigured,
    signIn,
    signUp,
    signInWithGoogle,
    sendPasswordResetEmail,
    updatePassword,
  } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [infoMsg, setInfoMsg] = useState('')

  const redirectTo = location.state?.from?.pathname || '/explore'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setInfoMsg('')

    if (!isConfigured) {
      setErrorMsg(
        'Supabase authentication credentials are not configured in this environment. You can continue using RAAHI in Guest mode.',
      )
      return
    }

    setSubmitting(true)
    try {
      if (mode === 'login') {
        await signIn({ email: email.trim(), password })
        navigate(redirectTo, { replace: true })
      } else if (mode === 'register') {
        if (password.length < 8) {
          throw new Error('Password must be at least 8 characters long.')
        }
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.')
        }
        await signUp({ email: email.trim(), password, fullName: fullName.trim() })
        setInfoMsg(
          'Account created. Check your inbox and click the verification link before signing in.',
        )
      } else if (mode === 'forgot') {
        await sendPasswordResetEmail(email.trim())
        setInfoMsg(
          'If an account exists for that email, a password reset link has been sent.',
        )
      } else if (mode === 'reset') {
        if (password.length < 8) {
          throw new Error('New password must be at least 8 characters long.')
        }
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.')
        }
        await updatePassword(password)
        setInfoMsg('Password updated successfully. You may now sign in.')
      }
    } catch (err) {
      setErrorMsg(err.message || 'Authentication request failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Geographical Artwork Column */}
      <div className="hidden lg:flex lg:col-span-6 relative bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] flex-col justify-between p-10 overflow-hidden">
        <div className="absolute inset-0 z-0 opacity-85">
          <VoronoiCanvas />
        </div>
        <MoirePattern className="absolute inset-x-0 bottom-0 h-28 z-0" />
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/">
            <RaahiLogo size={32} />
          </Link>
          <PixelSorting triggerKey={mode} className="w-24 rounded-lg overflow-hidden" />
        </div>
        <div className="relative z-10 max-w-md space-y-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 shadow-[var(--shadow-md)]">
          <div className="text-xs font-semibold text-[var(--accent-active)]">
            Cloud Sync &amp; Personalization
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Sign in to save favourite campus buildings, sync routes across devices, and preserve your theme and accessibility preferences. Guest exploration remains available anytime.
          </p>
        </div>
      </div>

      {/* Right Opaque Form Column */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10 bg-[var(--bg-primary)]">
        <div className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-7 sm:p-8 space-y-6 shadow-[var(--shadow-lg)]">
          <div className="lg:hidden pb-4 border-b border-[var(--border-subtle)]">
            <Link to="/">
              <RaahiLogo size={26} />
            </Link>
          </div>

          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {mode === 'login' && 'Sign in to RAAHI'}
              {mode === 'register' && 'Create your account'}
              {mode === 'forgot' && 'Reset your password'}
              {mode === 'reset' && 'Choose a new password'}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {mode === 'login' && 'Access your saved routes, favourites, and preferences.'}
              {mode === 'register' && 'Create a personal account to sync your campus navigation.'}
              {mode === 'forgot' && 'Enter your email address to receive a password reset link.'}
              {mode === 'reset' && 'Enter a new password for your RAAHI account.'}
            </p>
          </div>

          {!isConfigured && (
            <div className="p-3.5 rounded-xl border border-[var(--accent-warning)]/40 bg-[var(--bg-muted)] text-xs text-[var(--text-secondary)] flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[var(--accent-warning)] shrink-0 mt-0.5" />
              <span>
                Authentication is not configured in this environment. You can still explore all campus maps and routes in Guest mode.
              </span>
            </div>
          )}

          {errorMsg && (
            <div role="alert" className="p-3.5 rounded-xl border border-[var(--accent-danger)]/50 bg-[var(--bg-muted)] text-xs text-[var(--accent-danger)]">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div role="status" className="p-3.5 rounded-xl border border-[var(--accent-success)]/50 bg-[var(--bg-muted)] text-xs text-[var(--accent-success)] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-fullname" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Full Name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  placeholder="Aarav Sharma"
                />
              </div>
            )}

            {mode !== 'reset' && (
              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" aria-hidden="true" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                    placeholder="you@university.edu"
                  />
                </div>
              </div>
            )}

            {(mode === 'login' || mode === 'register' || mode === 'reset') && (
              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  {mode === 'reset' ? 'New Password' : 'Password'}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" aria-hidden="true" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                    placeholder="Minimum 8 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-2.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {(mode === 'register' || mode === 'reset') && (
              <div>
                <label htmlFor="auth-confirm" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Confirm Password
                </label>
                <input
                  id="auth-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  placeholder="Re-enter password"
                />
                <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                  Must be at least 8 characters.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[var(--accent-active)] text-[#04101d] font-semibold text-sm shadow-[var(--shadow-sm)] cursor-pointer disabled:opacity-50 hover:opacity-95 transition-opacity"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Create Account'
                    : mode === 'forgot'
                      ? 'Send Reset Link'
                      : 'Update Password'}
            </button>
          </form>

          {mode === 'login' && isConfigured && (
            <button
              type="button"
              onClick={() => signInWithGoogle().catch((e) => setErrorMsg(e.message))}
              className="w-full py-2.5 rounded-xl bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-active)] transition-colors cursor-pointer"
            >
              Continue with Google
            </button>
          )}

          <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
            {mode === 'login' ? (
              <>
                <Link to="/register" className="text-[var(--accent-active)] font-medium hover:underline">
                  Create Account
                </Link>
                <Link to="/forgot-password" className="text-[var(--text-secondary)] hover:underline">
                  Forgot password?
                </Link>
              </>
            ) : (
              <Link to="/login" className="text-[var(--accent-active)] font-medium hover:underline">
                ← Back to Sign In
              </Link>
            )}

            <Link
              to="/explore"
              className="w-full text-center mt-2 py-2.5 rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)] font-medium text-xs transition-colors"
            >
              Continue as Guest →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
