import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function LoginPage() {
  const { user, loading, signIn } = useAuth()
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  if (!loading && user) return <Navigate to="/" replace />

  async function handleSignIn() {
    setError(null)
    setBusy(true)
    try {
      await signIn()
    } catch (e) {
      setError('Sign-in did not complete. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.grain} />
      <div style={styles.card}>
        <div style={styles.eyebrow}>THE SHELF</div>
        <h1 style={styles.title}>Courses worth<br />keeping.</h1>
        <p style={styles.sub}>
          Sign in with Google to browse the catalogue, buy a course,
          and read it whenever you want.
        </p>

        <button onClick={handleSignIn} disabled={busy} style={styles.button}>
          <GoogleMark />
          {busy ? 'Signing in…' : 'Continue with Google'}
        </button>

        {error && <p style={styles.error}>{error}</p>}

        <div style={styles.ruleRow}>
          <span style={styles.code}>NO.&nbsp;01</span>
          <span style={styles.ruleLine} />
          <span style={styles.code}>SLK · LKR</span>
        </div>
      </div>
    </div>
  )
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84c-.21 1.13-.84 2.08-1.79 2.72v2.26h2.88c1.69-1.56 2.71-3.85 2.71-6.62z"/>
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.88-2.26c-.8.54-1.83.86-3.08.86-2.37 0-4.38-1.6-5.1-3.75H.92v2.33C2.44 16.07 5.48 18 9 18z"/>
      <path fill="#FBBC05" d="M3.9 10.67A5.4 5.4 0 0 1 3.6 9c0-.58.1-1.15.3-1.67V4.99H.92A8.97 8.97 0 0 0 0 9c0 1.45.35 2.83.92 4.01l2.98-2.34z"/>
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.56-2.56C13.46.89 11.43 0 9 0 5.48 0 2.44 1.93.92 4.99l2.98 2.34C4.62 5.18 6.63 3.58 9 3.58z"/>
    </svg>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    background: 'var(--ink)',
    color: 'var(--paper)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    position: 'relative',
    overflow: 'hidden',
  },
  grain: {
    position: 'absolute',
    inset: 0,
    backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(212,162,76,0.08), transparent 40%), radial-gradient(circle at 80% 80%, rgba(61,90,69,0.18), transparent 45%)',
    pointerEvents: 'none',
  },
  card: {
    position: 'relative',
    maxWidth: 440,
    width: '100%',
  },
  eyebrow: {
    fontFamily: 'var(--font-mono)',
    fontSize: 12,
    letterSpacing: '0.22em',
    color: 'var(--brass)',
    marginBottom: 18,
  },
  title: {
    fontFamily: 'var(--font-display)',
    fontWeight: 600,
    fontSize: 'clamp(40px, 7vw, 58px)',
    lineHeight: 1.05,
    margin: '0 0 18px 0',
    letterSpacing: '-0.01em',
  },
  sub: {
    fontFamily: 'var(--font-body)',
    fontSize: 16,
    lineHeight: 1.6,
    color: 'rgba(246,243,236,0.72)',
    margin: '0 0 32px 0',
    maxWidth: 380,
  },
  button: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 12,
    background: 'var(--paper)',
    color: 'var(--ink)',
    border: 'none',
    borderRadius: 'var(--radius)',
    padding: '14px 22px',
    fontSize: 15,
    fontWeight: 600,
    fontFamily: 'var(--font-body)',
    transition: 'transform 0.15s ease, background 0.15s ease',
  },
  error: {
    color: '#E8A0A0',
    fontSize: 14,
    marginTop: 16,
  },
  ruleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    marginTop: 56,
  },
  ruleLine: {
    flex: 1,
    height: 1,
    background: 'rgba(246,243,236,0.18)',
  },
  code: {
    fontFamily: 'var(--font-mono)',
    fontSize: 11,
    letterSpacing: '0.12em',
    color: 'rgba(246,243,236,0.45)',
  },
}
