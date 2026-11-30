import { useCallback, useMemo, useState } from 'react'
import api, { PortalError } from '../api'
import { AuthContext } from './AuthContext'

function readSavedUser() {
  try {
    return localStorage.getItem('token') ? JSON.parse(localStorage.getItem('user')) : null
  } catch {
    return null
  }
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(readSavedUser)

  // Shared by login and register: save the session, but only for customers.
  const startSession = useCallback(async (request) => {
    const { data } = await request

    if (data.user.role !== 'customer') {
      // This portal is for customers only; revoke the token we just received.
      await api
        .post('/auth/logout', null, { headers: { Authorization: `Bearer ${data.token}` } })
        .catch(() => {})
      throw new PortalError('This portal is for customers. Staff accounts cannot sign in here.')
    }

    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    setUser(data.user)
  }, [])

  const login = useCallback(
    (email, password) => startSession(api.post('/auth/login', { email, password })),
    [startSession],
  )

  const register = useCallback(
    (payload) => startSession(api.post('/auth/register', payload)),
    [startSession],
  )

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // even if the server call fails, sign out locally
    }
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, login, register, logout }), [user, login, register, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
