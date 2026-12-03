import { useCallback, useMemo, useState } from 'react'
import api from '../api'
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

  // Shared by login and register: save the session and return the signed-in user.
  const startSession = useCallback(async (request) => {
    const { data } = await request

    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    setUser(data.user)

    return data.user
  }, [])

  const login = useCallback(
    (email, password) => startSession(api.post('/auth/login', { email, password })),
    [startSession],
  )

  // Public registration always creates a customer account on the server.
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
