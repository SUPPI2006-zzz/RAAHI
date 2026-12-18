import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Compass, LogIn, Navigation } from 'lucide-react'
import KineticTypography from '../animations/KineticTypography'
import TextDecode from '../animations/TextDecode'
import TopographicCanvas from '../animations/TopographicCanvas'
import RaahiLogo from '../components/RaahiLogo'
import { useAuth } from '../hooks/useAuth'
import { useMotion } from '../hooks/useMotion'
import { useNavigation } from '../hooks/useNavigation'
import WelcomeArchitecturalSvg from '../maps/WelcomeArchitecturalSvg'

export default function WelcomePage() {
  const { graphData } = useNavigation()
  const { isAuthenticated } = useAuth()
  const { shouldAnimateFunctional } = useMotion()

  const [stage, setStage] = useState(() => {
    try {
      return sessionStorage.getItem('raahi_intro_seen') === '1' ? 7 : 1
    } catch {
      return 1
    }
  })

  useEffect(() => {
    if (stage >= 7 || !shouldAnimateFunctional) {
      setStage(7)
      return undefined
    }
    const timer = window.setInterval(() => {
      setStage((prev) => {
        const next = prev + 1
        if (next >= 7) {
          window.clearInterval(timer)
          try {
            sessionStorage.setItem('raahi_intro_seen', '1')
          } catch {
            // ignore
          }
        }
        return Math.min(7, next)
      })
    }, 340)
    return () => window.clearInterval(timer)
  }, [stage, shouldAnimateFunctional])

  const skipIntro = () => {
    setStage(7)
    try {
      sessionStorage.setItem('raahi_intro_seen', '1')
    } catch {
      // ignore
    }
  }

  return (
    <div className="relative min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col justify-between overflow-hidden">
      <div className="absolute inset-0 z-0 opacity-65">
        <TopographicCanvas />
      </div>

      <header className="relative z-10 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-3.5 flex items-center justify-between shadow-[var(--shadow-sm)]">
        <RaahiLogo size={28} />
        <div className="flex items-center gap-3">
          {stage < 7 && (
            <button
              type="button"
              onClick={skipIntro}
              className="px-3 py-1.5 rounded-full text-xs font-medium border border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)] hover:text-[var(--accent-active)] transition-colors cursor-pointer"
            >
              Skip Intro
            </button>
          )}
          <Link
            to={isAuthenticated ? '/explore' : '/login'}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-primary)] hover:border-[var(--accent-active)] transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isAuthenticated ? 'Open Map' : 'Sign In'}</span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center px-6 py-10 max-w-7xl w-full mx-auto">
        <section className="lg:col-span-5 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-[var(--shadow-sm)] text-xs font-semibold text-[var(--accent-active)]">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Intelligent Campus Wayfinding</span>
          </div>

          <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-[var(--text-primary)] leading-none">
            <KineticTypography>
              <TextDecode text="RAAHI" durationMs={380} />
            </KineticTypography>
          </h1>

          <p className="font-display text-xl sm:text-2xl text-[var(--accent-active)] font-medium">
            Every step, the right way.
          </p>

          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            Explore an interactive campus atlas, find the fastest or step-free walking route in seconds, and preview turn-by-turn directions powered by genuine graph algorithms.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent-active)] text-[#04101d] font-semibold text-sm shadow-[var(--shadow-sm)] hover:opacity-95 transition-opacity"
            >
              <span>Explore Campus</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>

            <Link
              to="/navigate"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-semibold text-sm shadow-[var(--shadow-sm)] hover:border-[var(--accent-active)] transition-colors"
            >
              <Navigation className="w-4 h-4" aria-hidden="true" />
              <span>Plan a Route</span>
            </Link>

            <Link
              to="/explore"
              className="px-2 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-active)] underline underline-offset-4"
            >
              Continue as Guest
            </Link>
          </div>
        </section>

        <section className="lg:col-span-7">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-[var(--shadow-lg)]">
            <div className="rounded-xl overflow-hidden bg-[var(--map-bg)]">
              <WelcomeArchitecturalSvg
                graphData={graphData}
                stage={stage}
                className="h-[290px] sm:h-[390px]"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--text-secondary)]">
              <span className="font-medium">
                Sample route: Main Gate to CSE Department (334 m)
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--accent-success)] font-semibold">
                Demonstration Campus
              </span>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-3 text-xs text-[var(--text-muted)] flex flex-wrap justify-between gap-2">
        <span>RAAHI · Intelligent Campus Wayfinding</span>
        <span>28 campus nodes · 47 pathways · Simulated route preview</span>
      </footer>
    </div>
  )
}
