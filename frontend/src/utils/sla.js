const MINUTE = 60 * 1000

/** 135 minutes -> "2h 15m", 3000 minutes -> "2d 2h" */
export function formatDuration(ms) {
  const totalMinutes = Math.max(0, Math.round(ms / MINUTE))
  const days = Math.floor(totalMinutes / 1440)
  const hours = Math.floor((totalMinutes % 1440) / 60)
  const minutes = totalMinutes % 60

  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

/**
 * What the SLA clock says for one ticket right now.
 * Until the first reply is sent the first-reply deadline counts; after that the resolution deadline counts.
 * Tones: overdue (past the deadline), warning (under 25% of the time window left), ok, done, none.
 * Simplification: the clock keeps running while a ticket waits for the customer.
 */
export function slaState(ticket, now) {
  if (ticket.status === 'resolved' || ticket.status === 'closed') {
    return { tone: 'done', label: ticket.status === 'closed' ? 'Closed' : 'Resolved' }
  }

  const sla = ticket.sla || {}
  const waitingForFirstReply = !sla.first_responded_at
  const dueIso = waitingForFirstReply ? sla.first_response_due_at : sla.resolution_due_at

  if (!dueIso) return { tone: 'none', label: 'No SLA' }

  const kind = waitingForFirstReply ? 'First reply' : 'Resolution'
  const due = new Date(dueIso).getTime()
  const remaining = due - now

  if (remaining < 0) {
    return { tone: 'overdue', label: `${kind} overdue by ${formatDuration(-remaining)}` }
  }

  const window = due - new Date(ticket.created_at).getTime()
  const tone = window > 0 && remaining / window < 0.25 ? 'warning' : 'ok'

  return { tone, label: `${kind} due in ${formatDuration(remaining)}` }
}
