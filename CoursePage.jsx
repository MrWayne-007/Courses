import { useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import NavBar from '../components/NavBar.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { getCourse, createPendingPurchase, getPurchaseByOrderId, getUserPurchases } from '../lib/store.js'
import { startCoursePayment } from '../lib/payhere.js'

const SANDBOX = import.meta.env.VITE_PAYHERE_SANDBOX === 'true'

export default function CoursePage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [course, setCourse] = useState(null)
  const [owned, setOwned] = useState(false)
  const [loading, setLoading] = useState(true)
  const [paying, setPaying] = useState(false)
  const [status, setStatus] = useState(null) // null | 'confirming' | 'success' | 'error' | 'dismissed'
  const [errorMsg, setErrorMsg] = useState(null)
  const pollRef = useRef(null)

  useEffect(() => {
    let active = true
    async function load() {
      const [c, purchases] = await Promise.all([
        getCourse(id),
        user ? getUserPurchases(user.uid) : Promise.resolve([]),
      ])
      if (!active) return
      setCourse(c)
      setOwned(purchases.some(p => p.courseId === id))
      setLoading(false)
    }
    load()
    return () => { active = false; clearInterval(pollRef.current) }
  }, [id, user])

  function pollForCompletion(orderId) {
    setStatus('confirming')
    let attempts = 0
    pollRef.current = setInterval(async () => {
      attempts += 1
      const purchase = await getPurchaseByOrderId(orderId)
      if (purchase?.status === 'completed') {
        clearInterval(pollRef.current)
        setOwned(true)
        setStatus('success')
      } else if (purchase?.status === 'failed' || attempts > 20) {
        clearInterval(pollRef.current)
        setStatus('error')
        setErrorMsg(attempts > 20
          ? "We're still waiting on confirmation from PayHere. If you were charged, refresh in a minute."
          : 'The payment did not go through.')
      }
    }, 3000)
  }

  async function handleBuy() {
    if (!user || !course) return
    setPaying(true)
    setErrorMsg(null)
    const orderId = `${course.id}-${user.uid.slice(0, 6)}-${Date.now()}`

    try {
      await createPendingPurchase({
        userId: user.uid,
        userEmail: user.email,
        courseId: course.id,
        orderId,
        amount: course.price,
        currency: course.currency || 'LKR',
      })

      await startCoursePayment({
        course,
        orderId,
        user,
        onCompleted: () => pollForCompletion(orderId),
        onDismissed: () => { setPaying(false); setStatus('dismissed') },
        onError: (err) => { setPaying(false); setStatus('error'); setErrorMsg(String(err)) },
      })
    } catch (e) {
      setPaying(false)
      setStatus('error')
      setErrorMsg('Could not start the payment. Please try again.')
    }
  }

  if (loading) return (<div><NavBar /><p style={styles.loading}>Loading…</p></div>)
  if (!course) return (
    <div>
      <NavBar />
      <div className="container" style={{ padding: '60px 24px' }}>
        <p>This course doesn't exist or was removed.</p>
        <Link to="/" style={{ color: 'var(--forest)', fontWeight: 600 }}>Back to the shelf</Link>
      </div>
    </div>
  )

  return (
    <div>
      <NavBar />

      <section style={styles.banner}>
        {course.bannerUrl && <img src={course.bannerUrl} alt="" style={styles.bannerImg} />}
        <div style={styles.bannerOverlay} />
      </section>

      <main className="container" style={styles.main}>
        <div style={styles.codeRow}>
          <span className="mono" style={styles.code}>{course.code || 'CRS'}</span>
          {SANDBOX && <span className="mono" style={styles.sandboxTag}>SANDBOX MODE</span>}
        </div>

        <h1 style={styles.title}>{course.title}</h1>
        <div style={styles.rule} />
        <p style={styles.desc}>{course.description}</p>

        {owned ? (
          <OwnedPanel course={course} />
        ) : (
          <BuyPanel
            course={course}
            paying={paying}
            status={status}
            errorMsg={errorMsg}
            onBuy={handleBuy}
          />
        )}
      </main>
    </div>
  )
}

function OwnedPanel({ course }) {
  return (
    <div style={styles.ownedBox}>
      <div style={styles.ownedLabel}>UNLOCKED</div>
      <p style={styles.ownedText}>You own this course. Your material is below.</p>
      {course.pdfUrl ? (
        <a href={course.pdfUrl} target="_blank" rel="noreferrer" style={styles.downloadBtn}>
          Download course PDF
        </a>
      ) : (
        <p style={{ color: 'var(--brick)', fontSize: 14 }}>
          The course file hasn't been uploaded yet — check back soon.
        </p>
      )}
    </div>
  )
}

function BuyPanel({ course, paying, status, errorMsg, onBuy }) {
  return (
    <div style={styles.buyBox}>
      <div>
        <div style={styles.priceLabel}>PRICE</div>
        <div style={styles.price}>LKR {Number(course.price).toLocaleString()}</div>
      </div>

      <button onClick={onBuy} disabled={paying} style={styles.buyBtn}>
        {paying
          ? (status === 'confirming' ? 'Confirming payment…' : 'Opening checkout…')
          : 'Buy this course'}
      </button>

      {status === 'success' && (
        <p style={styles.successMsg}>Payment confirmed — refreshing your access…</p>
      )}
      {status === 'dismissed' && (
        <p style={styles.mutedMsg}>Checkout closed. You can try again anytime.</p>
      )}
      {status === 'error' && (
        <p style={styles.errorMsg}>{errorMsg || 'Something went wrong with the payment.'}</p>
      )}
      {status === 'confirming' && (
        <p style={styles.mutedMsg}>Waiting for PayHere to confirm your payment…</p>
      )}
    </div>
  )
}

const styles = {
  loading: { padding: 60, fontFamily: 'var(--font-mono)', color: 'rgba(11,15,14,0.5)' },
  banner: { position: 'relative', height: 260, background: 'var(--forest-deep)', overflow: 'hidden' },
  bannerImg: { width: '100%', height: '100%', objectFit: 'cover' },
  bannerOverlay: { position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(11,15,14,0.1), rgba(11,15,14,0.55))' },
  main: { padding: '40px 24px 100px', maxWidth: 720 },
  codeRow: { display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 },
  code: { fontSize: 12, letterSpacing: '0.14em', color: 'var(--brick)' },
  sandboxTag: { fontSize: 11, color: 'var(--brass)', border: '1px solid var(--brass)', padding: '2px 8px', borderRadius: 2 },
  title: { fontFamily: 'var(--font-display)', fontSize: 'clamp(28px, 4vw, 38px)', fontWeight: 600, margin: '0 0 16px 0', lineHeight: 1.15 },
  rule: { height: 2, width: 48, background: 'var(--brass)', marginBottom: 20 },
  desc: { fontSize: 16, lineHeight: 1.7, color: 'rgba(11,15,14,0.75)', marginBottom: 40 },
  buyBox: {
    border: '1px solid var(--line-strong)', borderRadius: 'var(--radius)',
    padding: 28, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    flexWrap: 'wrap', gap: 20, background: 'var(--paper-dim)',
  },
  priceLabel: { fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.14em', color: 'rgba(11,15,14,0.5)', marginBottom: 4 },
  price: { fontFamily: 'var(--font-mono)', fontSize: 28, fontWeight: 700 },
  buyBtn: {
    background: 'var(--forest)', color: 'var(--paper)', border: 'none',
    padding: '14px 28px', borderRadius: 'var(--radius)', fontSize: 15, fontWeight: 700,
  },
  successMsg: { width: '100%', color: 'var(--forest)', fontSize: 14, margin: 0 },
  errorMsg: { width: '100%', color: 'var(--brick)', fontSize: 14, margin: 0 },
  mutedMsg: { width: '100%', color: 'rgba(11,15,14,0.55)', fontSize: 14, margin: 0 },
  ownedBox: {
    border: '1px solid var(--forest)', borderRadius: 'var(--radius)',
    padding: 28, background: 'rgba(61,90,69,0.06)',
  },
  ownedLabel: { fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.14em', color: 'var(--forest)', marginBottom: 10, fontWeight: 700 },
  ownedText: { fontSize: 15, marginBottom: 18, color: 'rgba(11,15,14,0.75)' },
  downloadBtn: {
    display: 'inline-block', background: 'var(--ink)', color: 'var(--paper)',
    padding: '13px 24px', borderRadius: 'var(--radius)', fontSize: 14, fontWeight: 700, textDecoration: 'none',
  },
}
