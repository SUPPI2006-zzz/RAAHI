import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Compass, LogIn, ShieldAlert } from 'lucide-react'
import AsciiArtwork from '../animations/AsciiArtwork'
import CoordinateDecode from '../animations/CoordinateDecode'
import KineticTypography from '../animations/KineticTypography'
import { MOTION_TIMINGS } from '../animations/motionConfig'
import { useMotion } from '../hooks/useMotion'
import PixelDissolve from '../animations/PixelDissolve'
import TextDecode from '../animations/TextDecode'
import TopographicCanvas from '../animations/TopographicCanvas'
import RaahiLogo from '../components/RaahiLogo'
import { useAuth } from '../hooks/useAuth'
import { useNavigation } from '../hooks/useNavigation'
import CampusBlueprintSvg from '../maps/CampusBlueprintSvg'

export default function WelcomePage() {
  const { graphData } = useNavigation()
  const { isAuthenticated } = useAuth()
  const { shouldAnimateFunctional } = useMotion()

  const [introDone, setIntroDone] = useState(() => {
    try {
      return sessionStorage.getItem('raahi_intro_seen') === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    if (introDone || !shouldAnimateFunctional) {
      setIntroDone(true)
      return undefined
    }
    const timer = window.setTimeout(() => {
      setIntroDone(true)
      try {
        sessionStorage.setItem('raahi_intro_seen', '1')
      } catch {
        // ignore
      }
    }, MOTION_TIMINGS.welcomeSequenceMs)
    return () => window.clearTimeout(timer)
  }, [introDone, shouldAnimateFunctional])

  const skipIntro = () => {
    setIntroDone(true)
    try {
      sessionStorage.setItem('raahi_intro_seen', '1')
    } catch {
      // ignore
    }
  }

  return (
    <div className="relative min-h-screen bg-blueprint-grid text-[var(--text-primary)] flex flex-col justify-between overflow-hidden">
      <div className="absolute inset-0 z-0 opacity-85">
        <TopographicCanvas />
      </div>

      {/* Top Instrument Header */}
      <header className="relative z-10 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-3.5 flex items-center justify-between">
        <PixelDissolve active={introDone} cols={6} rows={2}>
          <RaahiLogo size={30} />
        </PixelDissolve>
        <div className="flex items-center gap-3">
          {!introDone && (
            <button
              type="button"
              onClick={skipIntro}
              className="px-2.5 py-1 text-[11px] font-mono-tech uppercase border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-active)] cursor-pointer"
            >
              Skip Intro
            </button>
          )}
          <span className="hidden sm:inline font-mono-tech text-xs text-[var(--text-secondary)]">
            DEMO_GRID // 28 NODES · 47 PATHWAYS
          </span>
          <Link
            to={isAuthenticated ? '/explore' : '/login'}
            className="px-3 py-1.5 text-xs font-mono-tech uppercase border border-[var(--border-strong)] bg-[var(--bg-muted)] text-[var(--text-primary)] hover:border-[var(--accent-active)]"
          >
            {isAuthenticated ? 'Open Workspace' : 'Sign In'}
          </Link>
        </div>
      </header>

      {/* Asymmetric Editorial Composition */}
      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center px-6 py-10 max-w-7xl w-full mx-auto">
        <section className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-mono-tech text-[11px] uppercase tracking-widest text-[var(--accent-active)]">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Intelligent Campus Navigation</span>
          </div>

          <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-[var(--text-primary)] leading-none">
            <KineticTypography>
              <TextDecode text="RAAHI" durationMs={380} />
            </KineticTypography>
          </h1>

          <p className="font-display text-xl sm:text-2xl text-[var(--accent-active)] font-medium">
            Every step, the right way.
          </p>

          <div className="flex flex-wrap gap-4 text-xs">
            <CoordinateDecode coordinates={[90, 220]} label="MAIN_GATE" />
            <CoordinateDecode coordinates={[380, 310]} label="CSE_DEPT" />
          </div>

          <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl leading-relaxed">
            Precision wayfinding powered by weighted graph algorithms — Dijkstra shortest-distance routing, Yen&apos;s alternative paths, accessible barrier-free navigation, and live BFS/DFS execution traces.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 px-5 py-3 bg-[var(--accent-active)] text-[var(--accent-active-ink)] font-semibold text-sm hover:opacity-90"
            >
              <span>Explore Campus</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>

            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-3 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] font-semibold text-sm hover:border-[var(--accent-active)]"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Sign In</span>
            </Link>

            <Link
              to="/explore"
              className="px-3 py-2 text-xs font-mono-tech uppercase text-[var(--text-secondary)] hover:text-[var(--accent-active)] underline underline-offset-4"
            >
              Continue as Guest
            </Link>
          </div>
        </section>

        <section className="lg:col-span-6 space-y-3">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-strong)] p-3">
            <PixelDissolve active={introDone} cols={8} rows={4}>
              <CampusBlueprintSvg
                graphData={graphData}
                sourceId="main_gate"
                destinationId="cse_dept"
                activeEdgeIds={['e02', 'e14', 'e19', 'e24']}
                className="h-[280px] sm:h-[340px]"
              />
            </PixelDissolve>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tech text-[var(--text-secondary)]">
              <span>SAMPLE: MAIN GATE → CSE DEPT (334m)</span>
              <span className="inline-flex items-center gap-1 text-[var(--accent-success)]">
                <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                EXPLICIT DEMONSTRATION DATA
              </span>
            </div>
          </div>

          <div className="hidden sm:flex items-center justify-between bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2">
            <AsciiArtwork rows={4} cols={28} />
            <span className="font-mono-tech text-[10px] text-[var(--text-muted)] uppercase text-right">
              CARTOGRAPHIC TELEMETRY<br />NON-GPS LOCAL GRID
            </span>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tech text-[var(--text-muted)]">
        <span>RAAHI NAVIGATION ENGINE // PHASE 8</span>
        <span>LOCAL METRIC COORDINATES (NON-GPS DEMONSTRATION)</span>
      </footer>
    </div>
  )
}
