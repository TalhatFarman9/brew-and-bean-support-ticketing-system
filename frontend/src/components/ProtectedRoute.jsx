import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { homePathFor } from '../utils/roles'

/**
 * Guards a group of routes.
 * - not signed in  -> login page
 * - wrong role     -> that user's own home page (a customer cannot open /agent, staff cannot open /tickets)
 * - otherwise      -> the given layout, which renders the child routes
 */
export default function ProtectedRoute({ roles, layout: Shell }) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (!roles.includes(user.role)) {
    return <Navigate to={homePathFor(user)} replace />
  }

  return <Shell />
}
