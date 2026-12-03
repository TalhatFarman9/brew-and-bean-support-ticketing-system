import { useState } from 'react'
import api, { describeError } from '../../api'
import { STATUSES } from '../../constants'

const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]

const selectClass =
  'mt-1 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-300'

/** Status, priority and assignment. Only the fields that actually changed are sent to the API. */
export default function TicketControls({ ticket, user, agents, onSaved }) {
  const currentAssignee = ticket.assigned_agent ? String(ticket.assigned_agent.id) : ''

  const [status, setStatus] = useState(ticket.status)
  const [priority, setPriority] = useState(ticket.priority)
  const [assignee, setAssignee] = useState(currentAssignee)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const isAdmin = user.role === 'admin'
  const isOpenForWork = ticket.status !== 'resolved' && ticket.status !== 'closed'

  async function save(changes, message) {
    if (Object.keys(changes).length === 0) {
      setError('Nothing to save yet. Change the status, priority or assignment first.')
      return
    }

    setSaving(true)
    setError('')
    try {
      await api.patch(`/tickets/${ticket.id}`, changes)
      onSaved(message)
    } catch (err) {
      const { message: text, fields } = describeError(err)
      setError(Object.values(fields)[0] || text)
    } finally {
      setSaving(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()

    const changes = {}
    if (status !== ticket.status) changes.status = status
    if (priority !== ticket.priority) changes.priority = priority
    if (isAdmin && assignee !== currentAssignee) {
      changes.assigned_agent_id = assignee === '' ? null : Number(assignee)
    }

    save(changes, 'Changes saved.')
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
      <h2 className="text-base font-semibold">Manage ticket</h2>

      {error && (
        <div role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="c-status" className="block text-sm font-medium text-stone-700">
            Status
          </label>
          <select id="c-status" value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass}>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="c-priority" className="block text-sm font-medium text-stone-700">
            Priority
          </label>
          <select id="c-priority" value={priority} onChange={(e) => setPriority(e.target.value)} className={selectClass}>
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {isAdmin && (
          <div className="sm:col-span-2">
            <label htmlFor="c-assignee" className="block text-sm font-medium text-stone-700">
              Assigned agent
            </label>
            <select id="c-assignee" value={assignee} onChange={(e) => setAssignee(e.target.value)} className={selectClass}>
              <option value="">Unassigned</option>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-amber-800 px-4 py-2 text-sm font-medium text-white hover:bg-amber-900 disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>

        {isOpenForWork && (
          <button
            type="button"
            disabled={saving}
            onClick={() => save({ status: 'resolved' }, 'Ticket marked as resolved.')}
            className="rounded-lg border border-emerald-700 px-4 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-50 disabled:opacity-60"
          >
            Mark resolved
          </button>
        )}

        {!isAdmin && !ticket.assigned_agent && (
          <button
            type="button"
            disabled={saving}
            onClick={() => save({ assigned_agent_id: user.id }, 'Ticket assigned to you.')}
            className="rounded-lg border border-stone-400 px-4 py-2 text-sm font-medium text-stone-800 hover:bg-stone-50 disabled:opacity-60"
          >
            Assign to me
          </button>
        )}
      </div>
    </form>
  )
}
