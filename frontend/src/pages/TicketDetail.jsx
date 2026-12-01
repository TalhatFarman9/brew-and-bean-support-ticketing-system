import axios from 'axios'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { describeError } from '../api'
import ReplyForm from '../components/ReplyForm'
import SlaCard from '../components/SlaCard'
import StatusBadge from '../components/StatusBadge'
import { CATEGORY_LABELS, PRIORITY_LABELS } from '../constants'
import { formatDateTime, timeAgo } from '../utils/format'

function errorText(error) {
  const status = error.response?.status
  if (status === 403) return 'You do not have access to this ticket.'
  if (status === 404) return 'We could not find this ticket.'
  return describeError(error).message
}

export default function TicketDetail() {
  const { id } = useParams()
  const [reload, setReload] = useState(0)
  const [result, setResult] = useState({ id: null })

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

  // Only use the result if it belongs to this ticket; keep showing it while we quietly refresh.
  const { ticket, error } = result.id === id ? result : {}

  if (error) {
    return (
      <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
        <p>{error}</p>
        <div className="mt-2 flex gap-4 font-medium">
          <button type="button" onClick={() => setReload((n) => n + 1)} className="underline">
            Try again
          </button>
          <Link to="/tickets" className="underline">
            Back to my tickets
          </Link>
        </div>
      </div>
    )
  }

  if (!ticket) return <p className="text-stone-600">Loading ticket…</p>

  const closed = ticket.status === 'closed'

  return (
    <div className="space-y-5">
      <Link to="/tickets" className="text-sm font-medium text-amber-800 hover:underline">
        &larr; Back to my tickets
      </Link>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs text-stone-500">{ticket.reference}</span>
          <StatusBadge status={ticket.status} />
        </div>

        <h1 className="mt-2 text-2xl font-semibold">{ticket.subject}</h1>

        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-600">
          <span>{CATEGORY_LABELS[ticket.category] || ticket.category}</span>
          <span>Priority: {PRIORITY_LABELS[ticket.priority] || ticket.priority}</span>
          <span>Opened {formatDateTime(ticket.created_at)}</span>
          <span title={formatDateTime(ticket.updated_at)}>Updated {timeAgo(ticket.updated_at)}</span>
        </p>

        <p className="mt-2 text-sm text-stone-600">
          {ticket.assigned_agent ? `Handled by ${ticket.assigned_agent.name}` : 'Waiting to be picked up by our team'}
        </p>

        <h2 className="mt-5 text-sm font-semibold text-stone-700">Your message</h2>
        <p className="mt-1 whitespace-pre-wrap break-words">{ticket.description}</p>
      </section>

      <SlaCard sla={ticket.sla} />

      <section aria-labelledby="replies-heading">
        <h2 id="replies-heading" className="text-base font-semibold">
          Replies
        </h2>

        {ticket.replies.length === 0 ? (
          <p className="mt-2 text-sm text-stone-600">No replies yet. We will get back to you soon.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {ticket.replies.map((reply) => {
              const mine = reply.author?.role === 'customer'
              return (
                <li
                  key={reply.id}
                  className={`rounded-2xl p-4 ring-1 ${
                    mine ? 'bg-white ring-stone-200' : 'bg-amber-50 ring-amber-200'
                  }`}
                >
                  <p className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium">{mine ? 'You' : `${reply.author?.name} (Support team)`}</span>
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
          This ticket is closed. If you still need help,{' '}
          <Link to="/tickets/new" className="font-medium text-amber-800 hover:underline">
            open a new ticket
          </Link>
          .
        </p>
      ) : (
        <ReplyForm ticketId={ticket.id} onSent={() => setReload((n) => n + 1)} />
      )}
    </div>
  )
}
