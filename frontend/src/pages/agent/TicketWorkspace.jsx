import axios from 'axios'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { describeError } from '../../api'
import { useAuth } from '../../auth/AuthContext'
import AgentReplyForm from '../../components/agent/AgentReplyForm'
import SlaPanel from '../../components/agent/SlaPanel'
import TicketControls from '../../components/agent/TicketControls'
import PriorityBadge from '../../components/PriorityBadge'
import StatusBadge from '../../components/StatusBadge'
import { CATEGORY_LABELS } from '../../constants'
import useNow from '../../hooks/useNow'
import { formatDateTime, timeAgo } from '../../utils/format'

function errorText(error) {
  const status = error.response?.status
  if (status === 403) return 'You do not have access to this ticket.'
  if (status === 404) return 'We could not find this ticket.'
  return describeError(error).message
}

export default function TicketWorkspace() {
  const { id } = useParams()
  const { user } = useAuth()
  const now = useNow()

  const [reload, setReload] = useState(0)
  const [result, setResult] = useState({ id: null })
  const [agents, setAgents] = useState([])
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    api
      .get(`/tickets/${id}`, { signal: controller.signal })
      .then(({ data }) => setResult({ id, ticket: data.data }))
      .catch((error) => {
        if (!axios.isCancel(error)) setResult({ id, error: errorText(error) })
      })

    return () => controller.abort()
  }, [id, reload])

  // Admins can assign any agent, so they need the list of agents.
  useEffect(() => {
    if (user.role !== 'admin') return undefined

    let ignore = false
    api
      .get('/admin/users', { params: { role: 'agent', per_page: 100 } })
      .then(({ data }) => {
        if (!ignore) setAgents(data.data)
      })
      .catch(() => {})

    return () => {
      ignore = true
    }
  }, [user.role])

  function refresh(message) {
    setNotice(message)
    setReload((n) => n + 1)
  }

  const { ticket, error } = result.id === id ? result : {}

  if (error) {
    return (
      <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
        <p>{error}</p>
        <div className="mt-2 flex gap-4 font-medium">
          <button type="button" onClick={() => setReload((n) => n + 1)} className="underline">
            Try again
          </button>
          <Link to="/agent/inbox" className="underline">
            Back to inbox
          </Link>
        </div>
      </div>
    )
  }

  if (!ticket) return <p className="text-stone-600">Loading ticket…</p>

  const closed = ticket.status === 'closed'

  return (
    <div className="space-y-5">
      <Link to="/agent/inbox" className="text-sm font-medium text-amber-800 hover:underline">
        &larr; Back to inbox
      </Link>

      {notice && (
        <div role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs text-stone-500">{ticket.reference}</span>
          <span className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={ticket.priority} />
            <StatusBadge status={ticket.status} />
          </span>
        </div>

        <h1 className="mt-2 text-2xl font-semibold">{ticket.subject}</h1>

        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-600">
          <span>
            {ticket.customer?.name} ({ticket.customer?.email})
          </span>
          <span>{CATEGORY_LABELS[ticket.category] || ticket.category}</span>
          <span>Opened {formatDateTime(ticket.created_at)}</span>
          <span>{ticket.assigned_agent ? `Assigned to ${ticket.assigned_agent.name}` : 'Unassigned'}</span>
        </p>

        <h2 className="mt-5 text-sm font-semibold text-stone-700">Customer message</h2>
        <p className="mt-1 whitespace-pre-wrap break-words">{ticket.description}</p>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <SlaPanel ticket={ticket} now={now} />
        <TicketControls key={ticket.updated_at} ticket={ticket} user={user} agents={agents} onSaved={refresh} />
      </div>

      <section aria-labelledby="thread-heading">
        <h2 id="thread-heading" className="text-base font-semibold">
          Conversation
        </h2>

        {ticket.replies.length === 0 ? (
          <p className="mt-2 text-sm text-stone-600">No replies yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {ticket.replies.map((reply) => {
              const fromCustomer = reply.author?.role === 'customer'
              const style = reply.is_internal
                ? 'bg-yellow-50 ring-yellow-300'
                : fromCustomer
                  ? 'bg-white ring-stone-200'
                  : 'bg-amber-50 ring-amber-200'

              return (
                <li key={reply.id} className={`rounded-2xl p-4 ring-1 ${style}`}>
                  <p className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium">
                      {reply.author?.name}{' '}
                      <span className="font-normal text-stone-500">({fromCustomer ? 'customer' : reply.author?.role})</span>
                      {reply.is_internal && (
                        <span className="ml-2 rounded-full bg-yellow-200 px-2 py-0.5 text-xs font-medium text-yellow-900">
                          Internal note
                        </span>
                      )}
                    </span>
                    <span className="text-stone-500" title={formatDateTime(reply.created_at)}>
                      {timeAgo(reply.created_at)}
                    </span>
                  </p>
                  <p className="mt-2 whitespace-pre-wrap break-words">{reply.body}</p>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {closed ? (
        <p className="rounded-lg bg-stone-100 px-4 py-3 text-sm text-stone-600">
          This ticket is closed. Change its status above if it needs to be reopened.
        </p>
      ) : (
        <AgentReplyForm ticketId={ticket.id} onSent={refresh} />
      )}
    </div>
  )
}
