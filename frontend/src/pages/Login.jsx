import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { describeError } from '../api'
import { useAuth } from '../auth/AuthContext'
import AuthCard from '../components/AuthCard'
import Field from '../components/Field'
import { homePathFor } from '../utils/roles'
import { validateLogin } from '../validation'

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [values, setValues] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to={homePathFor(user)} replace />

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const found = validateLogin(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    try {
      const signedIn = await login(values.email.trim(), values.password)
      navigate(location.state?.from || homePathFor(signedIn), { replace: true })
    } catch (error) {
      const { message, fields } = describeError(error)
      setFormError(error.response?.status === 401 ? 'Wrong email or password. Please try again.' : message)
      setErrors(fields)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard title="Sign in" subtitle="Customers and support staff sign in here.">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </div>
        )}

        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-amber-800 px-4 py-2.5 font-medium text-white hover:bg-amber-900 disabled:opacity-60"
        >
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-stone-600">
        New customer?{' '}
        <Link to="/register" className="font-medium text-amber-800 hover:underline">
          Create an account
        </Link>
      </p>
    </AuthCard>
  )
}
