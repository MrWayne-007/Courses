import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function NavBar() {
  const { user, logOut, isAdmin } = useAuth()

  return (
    <header style={styles.header}>
      <div className="container" style={styles.row}>
        <Link to="/" style={styles.brand}>THE SHELF</Link>
        <nav style={styles.nav}>
          {isAdmin && <Link to="/admin" style={styles.link}>Admin</Link>}
          {user && (
            <button onClick={logOut} style={styles.signOut}>
              {user.displayName?.split(' ')[0] || user.email} · Sign out
            </button>
          )}
        </nav>
      </div>
    </header>
  )
}

const styles = {
  header: {
    borderBottom: '1px solid var(--line)',
    background: 'var(--paper)',
    position: 'sticky',
    top: 0,
    zIndex: 10,
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 64,
  },
  brand: {
    fontFamily: 'var(--font-mono)',
    fontWeight: 700,
    fontSize: 13,
    letterSpacing: '0.18em',
    textDecoration: 'none',
  },
  nav: { display: 'flex', alignItems: 'center', gap: 20 },
  link: {
    fontSize: 14,
    fontWeight: 600,
    textDecoration: 'none',
    color: 'var(--forest)',
  },
  signOut: {
    background: 'none',
    border: 'none',
    fontSize: 13,
    color: 'rgba(11,15,14,0.6)',
    fontFamily: 'var(--font-body)',
    padding: 0,
  },
}
