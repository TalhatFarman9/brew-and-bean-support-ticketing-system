import { useState } from 'react'
import api, { describeError } from '../api'
import Field from './Field'

export default function ReplyForm({ ticketId, onSent }) {
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event) {
    setBody(event.target.value)
    setError('')
    setSent(false)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const text = body.trim()

    if (!text) return fail('Write your reply before sending.')
    if (text.length < 2) return fail('Your reply is too short.')
    if (text.length > 5000) return fail('Your reply must be 5000 characters or fewer.')

    setSubmitting(true)
    try {
      await api.post(`/tickets/${ticketId}/replies`, { body: text })
      setBody('')
      setSent(true)
      onSent()
    } catch (err) {
      const { message, fields } = describeError(err)
      setError(fields.body || message)
    } finally {
      setSubmitting(false)
    }
  }

  function fail(message) {
    setError(message)
    document.getElementById('field-body')?.focus()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
      <Field
        label="Add a reply"
        name="body"
        as="textarea"
        rows={4}
        placeholder="Add more details or answer our questions…"
        value={body}
        onChange={handleChange}
        error={error}
      />

      <div className="mt-3 flex items-center justify-between gap-3">
        <p role="status" className="text-sm text-emerald-700">
          {sent ? 'Reply sent.' : ''}
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-amber-800 px-4 py-2 text-sm font-medium text-white hover:bg-amber-900 disabled:opacity-60"
        >
          {submitting ? 'Sending…' : 'Send reply'}
        </button>
      </div>
    </form>
  )
}
