import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { FullPageLoader } from './RequireAuth.jsx'

export default function RequireAdmin({ children }) {
  const { user, loading, isAdmin } = useAuth()

  if (loading) return <FullPageLoader />
  if (!user) return <Navigate to="/login" replace />
  if (!isAdmin) return <Navigate to="/" replace />
  return children
}
