import { useEffect, useState } from 'react'
import NavBar from '../components/NavBar.jsx'
import CourseCard from '../components/CourseCard.jsx'
import { listCourses, getSiteBanner, getUserPurchases } from '../lib/store.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function HomePage() {
  const { user } = useAuth()
  const [courses, setCourses] = useState([])
  const [banner, setBanner] = useState(null)
  const [ownedIds, setOwnedIds] = useState(new Set())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function load() {
      const [courseList, siteBanner, purchases] = await Promise.all([
        listCourses(),
        getSiteBanner(),
        user ? getUserPurchases(user.uid) : Promise.resolve([]),
      ])
      if (!active) return
      setCourses(courseList.filter(c => c.published !== false))
      setBanner(siteBanner)
      setOwnedIds(new Set(purchases.map(p => p.courseId)))
      setLoading(false)
    }
    load()
    return () => { active = false }
  }, [user])

  return (
    <div>
      <NavBar />

      <section style={styles.hero}>
        <div className="container" style={styles.heroInner}>
          {banner?.imageUrl && (
            <img src={banner.imageUrl} alt="" style={styles.heroImg} />
          )}
          <div style={styles.heroOverlay} />
          <div style={styles.heroText}>
            <div style={styles.heroEyebrow}>{banner?.eyebrow || 'CURRENT CATALOGUE'}</div>
            <h1 style={styles.heroTitle}>{banner?.title || 'Learn something\nworth finishing.'}</h1>
            {banner?.subtitle && <p style={styles.heroSub}>{banner.subtitle}</p>}
          </div>
        </div>
      </section>

      <main className="container" style={styles.main}>
        {loading ? (
          <p style={styles.empty}>Loading courses…</p>
        ) : courses.length === 0 ? (
          <p style={styles.empty}>No courses are on the shelf yet. Check back soon.</p>
        ) : (
          <div style={styles.grid}>
            {courses.map(course => (
              <CourseCard key={course.id} course={course} owned={ownedIds.has(course.id)} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

const styles = {
  hero: {
    position: 'relative',
    background: 'var(--forest-deep)',
    color: 'var(--paper)',
    overflow: 'hidden',
  },
  heroInner: {
    position: 'relative',
    minHeight: 280,
    display: 'flex',
    alignItems: 'center',
    padding: '56px 24px',
  },
  heroImg: {
    position: 'absolute', inset: 0, width: '100%', height: '100%',
    objectFit: 'cover', opacity: 0.35,
  },
  heroOverlay: {
    position: 'absolute', inset: 0,
    background: 'linear-gradient(120deg, rgba(11,15,14,0.55), rgba(40,57,46,0.35))',
  },
  heroText: { position: 'relative', maxWidth: 620 },
  heroEyebrow: {
    fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: '0.2em',
    color: 'var(--brass-bright)', marginBottom: 14,
  },
  heroTitle: {
    fontFamily: 'var(--font-display)', fontWeight: 600,
    fontSize: 'clamp(32px, 5vw, 46px)', lineHeight: 1.1, margin: '0 0 14px 0',
    whiteSpace: 'pre-line',
  },
  heroSub: {
    fontSize: 16, lineHeight: 1.6, color: 'rgba(246,243,236,0.78)', maxWidth: 480, margin: 0,
  },
  main: { padding: '48px 24px 80px' },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: 24,
  },
  empty: {
    fontFamily: 'var(--font-mono)', fontSize: 14, color: 'rgba(11,15,14,0.5)',
    padding: '40px 0', textAlign: 'center',
  },
}
