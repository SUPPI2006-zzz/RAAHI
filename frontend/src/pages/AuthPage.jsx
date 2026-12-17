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
      {/* Left Geographical Artwork Column (Voronoi + Moire + PixelSorting) */}
      <div className="hidden lg:flex lg:col-span-6 relative bg-blueprint-grid border-r border-[var(--border-subtle)] flex-col justify-between p-8 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <VoronoiCanvas />
        </div>
        <MoirePattern className="absolute inset-x-0 bottom-0 h-28 z-0" />
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/">
            <RaahiLogo size={32} />
          </Link>
          <PixelSorting triggerKey={mode} className="w-24" />
        </div>
        <div className="relative z-10 max-w-md space-y-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
          <div className="font-mono-tech text-[11px] uppercase tracking-widest text-[var(--accent-active)]">
            Account Synchronization
          </div>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Sign in to sync favourite campus buildings, saved routes, navigation history, and accessibility preferences across devices. Guest exploration remains available without an account.
          </p>
        </div>
      </div>

      {/* Right Opaque Form Column */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10 bg-[var(--bg-primary)]">
        <div className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-strong)] p-6 sm:p-8 space-y-5">
          <div className="lg:hidden pb-4 border-b border-[var(--border-subtle)]">
            <Link to="/">
              <RaahiLogo size={26} />
            </Link>
          </div>

          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {mode === 'login' && 'Sign In to RAAHI'}
              {mode === 'register' && 'Create RAAHI Account'}
              {mode === 'forgot' && 'Forgot Password'}
              {mode === 'reset' && 'Reset Password'}
            </h1>
            <p className="mt-1 text-xs font-mono-tech text-[var(--text-secondary)]">
              {mode === 'login' && 'ACCESS SAVED ROUTES & PERSONAL PREFERENCES'}
              {mode === 'register' && 'EMAIL VERIFICATION REQUIRED'}
              {mode === 'forgot' && 'REQUEST PASSWORD RECOVERY LINK'}
              {mode === 'reset' && 'SET A NEW ACCOUNT PASSWORD'}
            </p>
          </div>

          {!isConfigured && (
            <div
              role="status"
              className="p-3 bg-[var(--bg-muted)] border border-[var(--accent-warning)] text-xs text-[var(--text-primary)] flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 text-[var(--accent-warning)] shrink-0 mt-0.5" />
              <span>
                Supabase credentials are not configured yet. Authentication is disabled, but you can explore and calculate routes in <strong>Guest Mode</strong>.
              </span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="p-3 bg-[var(--bg-muted)] border border-[var(--accent-warning)] text-xs text-[var(--accent-warning)]"
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="p-3 bg-[var(--bg-muted)] border border-[var(--accent-success)] text-xs text-[var(--accent-success)] flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-fullname" className="block text-xs font-mono-tech uppercase text-[var(--text-secondary)] mb-1">
                  Full Name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  placeholder="Aarav Sharma"
                />
              </div>
            )}

            {mode !== 'reset' && (
              <div>
                <label htmlFor="auth-email" className="block text-xs font-mono-tech uppercase text-[var(--text-secondary)] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" aria-hidden="true" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                    placeholder="student@campus.edu"
                  />
                </div>
              </div>
            )}

            {(mode === 'login' || mode === 'register' || mode === 'reset') && (
              <div>
                <label htmlFor="auth-password" className="block text-xs font-mono-tech uppercase text-[var(--text-secondary)] mb-1">
                  {mode === 'reset' ? 'New Password' : 'Password'}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" aria-hidden="true" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2 text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                    placeholder="Minimum 8 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {(mode === 'register' || mode === 'reset') && (
              <div>
                <label htmlFor="auth-confirm" className="block text-xs font-mono-tech uppercase text-[var(--text-secondary)] mb-1">
                  Confirm Password
                </label>
                <input
                  id="auth-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  placeholder="Re-enter password"
                />
                <p className="mt-1 text-[11px] font-mono-tech text-[var(--text-muted)]">
                  Requirement: At least 8 characters.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-[var(--accent-active)] text-[var(--accent-active-ink)] font-semibold text-sm cursor-pointer disabled:opacity-50"
            >
              {submitting
                ? 'Processing...'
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
              className="w-full py-2 bg-[var(--bg-muted)] border border-[var(--border-strong)] text-xs font-mono-tech uppercase text-[var(--text-primary)] hover:border-[var(--accent-active)] cursor-pointer"
            >
              Continue with Google
            </button>
          )}

          <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
            {mode === 'login' ? (
              <>
                <Link to="/register" className="text-[var(--accent-active)] hover:underline">
                  Create Account
                </Link>
                <Link to="/forgot-password" className="text-[var(--text-secondary)] hover:underline">
                  Forgot password?
                </Link>
              </>
            ) : (
              <Link to="/login" className="text-[var(--accent-active)] hover:underline">
                ← Back to Sign In
              </Link>
            )}

            <Link
              to="/explore"
              className="w-full text-center mt-2 py-2 border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-mono-tech uppercase text-[11px]"
            >
              Continue as Guest →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
