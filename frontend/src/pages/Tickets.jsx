import axios from 'axios'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import api, { describeError } from '../api'
import StatusBadge from '../components/StatusBadge'
import { CATEGORY_LABELS, PRIORITY_LABELS, STATUSES } from '../constants'
import { formatDateTime, timeAgo } from '../utils/format'

const PER_PAGE = 10

export default function Tickets() {
  const location = useLocation()
  const created = location.state?.created

  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [reload, setReload] = useState(0)
  const [result, setResult] = useState({ key: null })

  // One key describes what we are asking for; while the stored result has a different key we are still loading.
  const key = `${status}|${page}|${reload}`
  const loading = result.key !== key

  useEffect(() => {
    const controller = new AbortController()

    api
      .get('/tickets', {
        params: { per_page: PER_PAGE, page, ...(status && { status }) },
        signal: controller.signal,
      })
      .then(({ data }) => setResult({ key, tickets: data.data, meta: data.meta }))
      .catch((error) => {
        if (!axios.isCancel(error)) setResult({ key, error: describeError(error).message })
      })

    return () => controller.abort()
  }, [key, page, status])

  function changeStatus(event) {
    setStatus(event.target.value)
    setPage(1)
  }

  const { tickets = [], meta, error } = result

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">My tickets</h1>
          <p className="mt-1 text-stone-600">Everything you have asked us for help with.</p>
        </div>

        <div className="flex items-end gap-3">
          <div>
            <label htmlFor="status-filter" className="block text-sm font-medium text-stone-700">
              Status
            </label>
            <select
              id="status-filter"
              value={status}
              onChange={changeStatus}
              className="mt-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
            >
              <option value="">All</option>
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <Link to="/tickets/new" className="rounded-lg bg-amber-800 px-4 py-2 text-sm font-medium text-white hover:bg-amber-900">
            New ticket
          </Link>
        </div>
      </div>

      {created && (
        <div role="status" className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Your ticket <strong>{created}</strong> has been submitted. We will reply as soon as we can.
        </div>
      )}

      <div className="mt-6" aria-live="polite">
        {loading && <p className="text-stone-600">Loading your tickets…</p>}

        {!loading && error && (
          <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setReload((n) => n + 1)}
              className="mt-2 font-medium underline"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && tickets.length === 0 && (
          <div className="rounded-2xl border border-dashed border-stone-300 p-8 text-center">
            <p className="font-medium">{status ? 'No tickets with this status.' : 'You have not raised any tickets yet.'}</p>
            {!status && (
              <Link to="/tickets/new" className="mt-3 inline-block font-medium text-amber-800 hover:underline">
                Raise your first ticket
              </Link>
            )}
          </div>
        )}

        {!loading && !error && tickets.length > 0 && (
          <ul className="space-y-3">
            {tickets.map((ticket) => (
              <li key={ticket.id}>
                <Link
                  to={`/tickets/${ticket.id}`}
                  className="block rounded-xl bg-white p-4 shadow-sm ring-1 ring-stone-200 hover:ring-amber-300"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-stone-500">{ticket.reference}</span>
                    <StatusBadge status={ticket.status} />
                  </div>
                  <p className="mt-2 font-medium">{ticket.subject}</p>
                  <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-stone-600">
                    <span>{CATEGORY_LABELS[ticket.category] || ticket.category}</span>
                    <span>Priority: {PRIORITY_LABELS[ticket.priority] || ticket.priority}</span>
                    <span title={formatDateTime(ticket.updated_at)}>Updated {timeAgo(ticket.updated_at)}</span>
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {!loading && !error && meta && meta.last_page > 1 && (
          <nav className="mt-6 flex items-center justify-between text-sm" aria-label="Pagination">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-stone-300 px-3 py-2 font-medium disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-stone-600">
              Page {meta.current_page} of {meta.last_page}
            </span>
            <button
              type="button"
              disabled={page >= meta.last_page}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-stone-300 px-3 py-2 font-medium disabled:opacity-40"
            >
              Next
            </button>
          </nav>
        )}
      </div>
    </div>
  )
}
