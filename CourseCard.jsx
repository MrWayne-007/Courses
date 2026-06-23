import { Link } from 'react-router-dom'

export default function CourseCard({ course, owned }) {
  return (
    <Link to={`/course/${course.id}`} style={styles.link}>
      <article style={styles.card}>
        <div style={styles.bannerWrap}>
          {course.bannerUrl ? (
            <img src={course.bannerUrl} alt="" style={styles.banner} />
          ) : (
            <div style={styles.bannerFallback} />
          )}
          <span style={{ ...styles.tag, ...(owned ? styles.tagOwned : styles.tagPrice) }}>
            {owned ? 'OWNED' : `LKR ${Number(course.price).toLocaleString()}`}
          </span>
        </div>

        <div style={styles.body}>
          <div style={styles.code}>{course.code || 'CRS'}</div>
          <h3 style={styles.title}>{course.title}</h3>
          <div style={styles.rule} />
          <p style={styles.desc}>{course.description}</p>
        </div>
      </article>
    </Link>
  )
}

const styles = {
  link: { textDecoration: 'none', color: 'inherit', display: 'block' },
  card: {
    background: 'var(--paper)',
    border: '1px solid var(--line)',
    borderRadius: 'var(--radius)',
    overflow: 'hidden',
    transition: 'border-color 0.15s ease, transform 0.15s ease',
    height: '100%',
  },
  bannerWrap: {
    position: 'relative',
    aspectRatio: '16/9',
    background: 'var(--forest-deep)',
  },
  banner: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
  bannerFallback: {
    width: '100%', height: '100%',
    background: 'linear-gradient(135deg, var(--forest-deep), var(--forest))',
  },
  tag: {
    position: 'absolute',
    top: 12,
    right: 12,
    fontFamily: 'var(--font-mono)',
    fontSize: 12,
    fontWeight: 700,
    padding: '5px 10px',
    borderRadius: 2,
    letterSpacing: '0.04em',
  },
  tagPrice: { background: 'var(--brass)', color: 'var(--ink)' },
  tagOwned: { background: 'var(--forest)', color: 'var(--paper)' },
  body: { padding: '18px 20px 22px' },
  code: {
    fontFamily: 'var(--font-mono)',
    fontSize: 11,
    letterSpacing: '0.14em',
    color: 'var(--brick)',
    marginBottom: 8,
  },
  title: {
    fontFamily: 'var(--font-display)',
    fontSize: 22,
    fontWeight: 600,
    margin: '0 0 12px 0',
    lineHeight: 1.2,
  },
  rule: {
    height: 2,
    width: 36,
    background: 'var(--brass)',
    marginBottom: 12,
  },
  desc: {
    fontSize: 14,
    lineHeight: 1.55,
    color: 'rgba(11,15,14,0.68)',
    margin: 0,
    display: '-webkit-box',
    WebkitLineClamp: 3,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
}
