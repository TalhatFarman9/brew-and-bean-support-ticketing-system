import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  headers: { Accept: 'application/json' },
})

// Attach the saved token to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// If a saved token is rejected (expired or revoked), clear it and go to login.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem('token')) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.assign('/login')
    }
    return Promise.reject(error)
  },
)

/** An error we raise ourselves (not from the server). */
export class PortalError extends Error {}

/** Turn any error into { message, fields } that is safe to show to a customer. */
export function describeError(error) {
  if (error instanceof PortalError) {
    return { message: error.message, fields: {} }
  }
  if (!error.response) {
    return { message: 'Cannot reach the server. Check your connection and try again.', fields: {} }
  }

  const { status, data } = error.response

  if (status === 422) {
    const fields = Object.fromEntries(
      Object.entries(data?.errors || {}).map(([name, messages]) => [name, messages[0]]),
    )
    return { message: 'Please fix the highlighted fields.', fields }
  }
  if (status === 429) {
    return { message: 'Too many attempts. Please wait a minute and try again.', fields: {} }
  }
  if (status >= 500) {
    return { message: 'Something went wrong on our side. Please try again shortly.', fields: {} }
  }
  return { message: data?.message || 'Something went wrong. Please try again.', fields: {} }
}

export default api
