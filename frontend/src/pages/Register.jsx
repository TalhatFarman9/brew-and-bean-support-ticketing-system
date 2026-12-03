import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { describeError } from '../api'
import { useAuth } from '../auth/AuthContext'
import AuthCard from '../components/AuthCard'
import Field from '../components/Field'
import { homePathFor } from '../utils/roles'
import { validateRegister } from '../validation'

export default function Register() {
  const { user, register } = useAuth()
  const navigate = useNavigate()

  const [values, setValues] = useState({ name: '', email: '', password: '', password_confirmation: '' })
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

    const found = validateRegister(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    try {
      await register({ ...values, name: values.name.trim(), email: values.email.trim() })
      navigate('/tickets', { replace: true })
    } catch (error) {
      const { message, fields } = describeError(error)
      setFormError(message)
      setErrors(fields)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard title="Create your account" subtitle="It takes a minute, then you can raise a ticket.">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </div>
        )}

        <Field label="Name" name="name" autoComplete="name" value={values.name} onChange={handleChange} error={errors.name} />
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
          autoComplete="new-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />
        <Field
          label="Confirm password"
          name="password_confirmation"
          type="password"
          autoComplete="new-password"
          value={values.password_confirmation}
          onChange={handleChange}
          error={errors.password_confirmation}
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-amber-800 px-4 py-2.5 font-medium text-white hover:bg-amber-900 disabled:opacity-60"
        >
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-stone-600">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-amber-800 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthCard>
  )
}
