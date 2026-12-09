import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import PriorityBadge from '../../components/PriorityBadge'
import SlaChip from '../../components/SlaChip'
import StatusBadge from '../../components/StatusBadge'
import { PRIORITY_LABELS, STATUSES } from '../../constants'
import useNow from '../../hooks/useNow'
import { fetchInbox, resetFilters, setFilter, setPage } from '../../store/inboxSlice'
import { formatDateTime, timeAgo } from '../../utils/format'
import { slaState } from '../../utils/sla'

const rowTone = {
  overdue: 'border-red-500 bg-red-50',
  warning: 'border-amber-400 bg-amber-50',
  ok: 'border-transparent bg-white',
  done: 'border-transparent bg-white',
  none: 'border-transparent bg-white',
}

const inputClass =
  'mt-1 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-300'

export default function Inbox() {
  const dispatch = useDispatch()
  const { filters, page, items, meta, status, error } = useSelector((state) => state.inbox)
  const now = useNow()
  const [searchText, setSearchText] = useState(filters.search)

  const invalidRange = Boolean(filters.created_from && filters.created_to && filters.created_from > filters.created_to)

  // Reload whenever the filters or page change; abort the previous request so an old answer never wins.
  useEffect(() => {
    if (invalidRange) return undefined
    const request = dispatch(fetchInbox())
    return () => request.abort()
  }, [dispatch, filters, page, invalidRange])

  function handleChange(event) {
    dispatch(setFilter({ [event.target.name]: event.target.value }))
  }

  function handleSearch(event) {
    event.preventDefault()
    dispatch(setFilter({ search: searchText.trim() }))
  }

  function handleReset() {
    dispatch(resetFilters())
    setSearchText('')
  }

  const loading = status === 'loading'

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold">Inbox</h1>
          <p className="mt-1 text-sm text-stone-600">
            Unassigned tickets and the ones assigned to you. Admins see every ticket.
          </p>
        </div>
        {meta && !invalidRange && (
          <p className="text-sm text-stone-600" aria-live="polite">
            {meta.total} ticket{meta.total === 1 ? '' : 's'}
          </p>
        )}
      </div>

      <section aria-label="Filters" className="mt-5 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="f-status" className="block text-sm font-medium text-stone-700">
              Status
            </label>
            <select id="f-status" name="status" value={filters.status} onChange={handleChange} className={inputClass}>
              <option value="active">Active (needs work)</option>
              <option value="">All</option>
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="f-priority" className="block text-sm font-medium text-stone-700">
              Priority
            </label>
            <select id="f-priority" name="priority" value={filters.priority} onChange={handleChange} className={inputClass}>
              <option value="">All</option>
              {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="f-from" className="block text-sm font-medium text-stone-700">
              Created from
            </label>
            <input id="f-from" type="date" name="created_from" value={filters.created_from} onChange={handleChange} className={inputClass} />
          </div>

          <div>
            <label htmlFor="f-to" className="block text-sm font-medium text-stone-700">
              Created to
            </label>
            <input id="f-to" type="date" name="created_to" value={filters.created_to} onChange={handleChange} className={inputClass} />
          </div>
        </div>

        {invalidRange && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            The "to" date must be on or after the "from" date.
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-end gap-4">
          <form onSubmit={handleSearch} className="flex flex-1 items-end gap-2" role="search">
            <div className="min-w-40 flex-1">
              <label htmlFor="f-search" className="block text-sm font-medium text-stone-700">
                Search subject or reference
              </label>
              <input
                id="f-search"
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                className={inputClass}
              />
            </div>
            <button type="submit" className="rounded-lg bg-stone-800 px-4 py-2 text-sm font-medium text-white hover:bg-stone-900">
              Search
            </button>
          </form>

          <label className="flex items-center gap-2 pb-2 text-sm font-medium text-stone-700">
            <input
              type="checkbox"
              checked={filters.overdue}
              onChange={(event) => dispatch(setFilter({ overdue: event.target.checked }))}
              className="h-4 w-4 rounded border-stone-300"
            />
            Overdue only
          </label>

          <button type="button" onClick={handleReset} className="pb-2 text-sm font-medium text-amber-800 hover:underline">
            Reset filters
          </button>
        </div>
      </section>

      <div className="mt-6" aria-live="polite">
        {status === 'failed' && (
          <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
            <p>{error}</p>
            <button type="button" onClick={() => dispatch(fetchInbox())} className="mt-2 font-medium underline">
              Try again
            </button>
          </div>
        )}

        {loading && items.length === 0 && <p className="text-stone-600">Loading tickets…</p>}

        {status === 'succeeded' && items.length === 0 && (
          <div className="rounded-2xl border border-dashed border-stone-300 p-8 text-center text-stone-600">
            No tickets match these filters.
          </div>
        )}

        {items.length > 0 && status !== 'failed' && (
          <ul className={`space-y-3 ${loading ? 'opacity-60' : ''}`}>
            {items.map((ticket) => {
              const sla = slaState(ticket, now)
              return (
                <li key={ticket.id}>
                  <Link
                    to={`/agent/tickets/${ticket.id}`}
                    className={`block rounded-xl border-l-4 p-4 shadow-sm ring-1 ring-stone-200 hover:ring-amber-300 ${rowTone[sla.tone]}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs text-stone-500">{ticket.reference}</span>
                      <span className="flex flex-wrap items-center gap-2">
                        <PriorityBadge priority={ticket.priority} />
                        <StatusBadge status={ticket.status} />
                      </span>
                    </div>

                    <p className="mt-2 font-medium">{ticket.subject}</p>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-stone-600">
                      <span>
                        {ticket.customer?.name} &middot;{' '}
                        {ticket.assigned_agent ? `Assigned to ${ticket.assigned_agent.name}` : 'Unassigned'}
                      </span>
                      <span title={formatDateTime(ticket.updated_at)}>Updated {timeAgo(ticket.updated_at)}</span>
                    </div>

                    <div className="mt-2">
                      <SlaChip state={sla} />
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}

        {meta && meta.last_page > 1 && !invalidRange && (
          <nav className="mt-6 flex items-center justify-between text-sm" aria-label="Pagination">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => dispatch(setPage(page - 1))}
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
              onClick={() => dispatch(setPage(page + 1))}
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
