import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { describeError } from '../api'
import Field from '../components/Field'
import { CATEGORIES, PRIORITIES } from '../constants'
import { validateTicket } from '../validation'

const emptyForm = { subject: '', description: '', category: '', priority: 'normal' }

export default function NewTicket() {
  const navigate = useNavigate()

  const [values, setValues] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  function focusFirstError(found) {
    const first = ['subject', 'description', 'category', 'priority'].find((name) => found[name])
    if (first) document.getElementById(`field-${first}`)?.focus()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const found = validateTicket(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      focusFirstError(found)
      return
    }

    setSubmitting(true)
    try {
      const { data } = await api.post('/tickets', {
        subject: values.subject.trim(),
        description: values.description.trim(),
        category: values.category,
        priority: values.priority,
      })
      navigate('/tickets', { state: { created: data.data.reference } })
    } catch (error) {
      // Even if the browser checks passed, the server has the final say.
      const { message, fields } = describeError(error)
      setFormError(message)
      setErrors(fields)
      focusFirstError(fields)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold">New ticket</h1>
      <p className="mt-1 text-stone-600">Tell us what went wrong and we will get back to you.</p>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-6 space-y-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200 sm:p-6"
      >
        {formError && (
          <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </div>
        )}

        <Field
          label="Subject"
          name="subject"
          maxLength={150}
          placeholder="For example: Charged twice for my subscription"
          value={values.subject}
          onChange={handleChange}
          error={errors.subject}
        />

        <Field
          label="Description"
          name="description"
          as="textarea"
          rows={6}
          placeholder="Include what happened, when, and your order number if you have one."
          value={values.description}
          onChange={handleChange}
          error={errors.description}
          hint={`At least 20 characters. ${values.description.trim().length}/5000`}
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category" name="category" as="select" value={values.category} onChange={handleChange} error={errors.category}>
            <option value="">Choose a category…</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </Field>

          <Field
            label="Priority"
            name="priority"
            as="select"
            value={values.priority}
            onChange={handleChange}
            error={errors.priority}
            hint="Our team may raise this to urgent if needed."
          >
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </Field>
        </div>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => navigate('/tickets')}
            className="rounded-lg border border-stone-300 px-4 py-2.5 font-medium text-stone-700 hover:bg-stone-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-amber-800 px-5 py-2.5 font-medium text-white hover:bg-amber-900 disabled:opacity-60"
          >
            {submitting ? 'Submitting…' : 'Submit ticket'}
          </button>
        </div>
      </form>
    </div>
  )
}
