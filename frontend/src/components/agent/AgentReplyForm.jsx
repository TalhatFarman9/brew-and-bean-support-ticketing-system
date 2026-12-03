import { useState } from 'react'
import api, { describeError } from '../../api'
import Field from '../Field'

export default function AgentReplyForm({ ticketId, onSent }) {
  const [body, setBody] = useState('')
  const [internal, setInternal] = useState(false)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  function fail(message) {
    setError(message)
    document.getElementById('field-body')?.focus()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const text = body.trim()

    if (!text) return fail('Write your reply before sending.')
    if (text.length < 2) return fail('Your reply is too short.')
    if (text.length > 5000) return fail('Your reply must be 5000 characters or fewer.')

    setSending(true)
    try {
      await api.post(`/tickets/${ticketId}/replies`, { body: text, is_internal: internal })
      setBody('')
      setInternal(false)
      setError('')
      onSent(internal ? 'Internal note added.' : 'Reply sent to the customer.')
    } catch (err) {
      const { message, fields } = describeError(err)
      setError(fields.body || message)
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
      <Field
        label={internal ? 'Internal note (the customer will not see this)' : 'Reply to customer'}
        name="body"
        as="textarea"
        rows={5}
        value={body}
        onChange={(event) => {
          setBody(event.target.value)
          setError('')
        }}
        error={error}
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
          <input
            type="checkbox"
            checked={internal}
            onChange={(event) => setInternal(event.target.checked)}
            className="h-4 w-4 rounded border-stone-300"
          />
          Internal note
        </label>

        <button
          type="submit"
          disabled={sending}
          className="rounded-lg bg-amber-800 px-4 py-2 text-sm font-medium text-white hover:bg-amber-900 disabled:opacity-60"
        >
          {sending ? 'Sending…' : internal ? 'Add note' : 'Send reply'}
        </button>
      </div>
    </form>
  )
}
