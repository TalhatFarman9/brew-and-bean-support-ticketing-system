import { formatDateTime } from '../../utils/format'
import { slaState } from '../../utils/sla'
import SlaChip from '../SlaChip'

function Row({ label, children }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
      <dt className="text-stone-600">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  )
}

/** SLA deadlines for one ticket, with the live countdown / overdue time at the top. */
export default function SlaPanel({ ticket, now }) {
  const { sla } = ticket
  const state = slaState(ticket, now)

  return (
    <section aria-labelledby="sla-heading" className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="sla-heading" className="text-base font-semibold">
          SLA
        </h2>
        <SlaChip state={state} />
      </div>

      <dl className="mt-3 space-y-2">
        <Row label="First reply">
          {sla.first_responded_at
            ? `Sent ${formatDateTime(sla.first_responded_at)}`
            : `Due ${formatDateTime(sla.first_response_due_at)}`}
        </Row>
        <Row label="Resolution">
          {sla.resolved_at ? `Resolved ${formatDateTime(sla.resolved_at)}` : `Due ${formatDateTime(sla.resolution_due_at)}`}
        </Row>
      </dl>
    </section>
  )
}
