import { formatDateTime } from '../utils/format'

function Row({ label, children, late }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <dt className="text-sm text-stone-600">{label}</dt>
      <dd className="text-sm font-medium">
        {children}
        {late && (
          <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">
            Running late
          </span>
        )}
      </dd>
    </div>
  )
}

/** Shows when we promised to reply and to resolve the ticket (the SLA deadlines from the API). */
export default function SlaCard({ sla }) {
  if (!sla || (!sla.first_response_due_at && !sla.resolution_due_at)) return null

  return (
    <section aria-labelledby="sla-heading" className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
      <h2 id="sla-heading" className="text-base font-semibold">
        Our response targets
      </h2>

      <dl className="mt-3 space-y-2">
        <Row label="First reply" late={!sla.first_responded_at && sla.first_response_breached}>
          {sla.first_responded_at
            ? `Sent ${formatDateTime(sla.first_responded_at)}`
            : `We aim to reply by ${formatDateTime(sla.first_response_due_at)}`}
        </Row>

        <Row label="Resolution" late={!sla.resolved_at && sla.resolution_breached}>
          {sla.resolved_at
            ? `Resolved ${formatDateTime(sla.resolved_at)}`
            : `We aim to resolve it by ${formatDateTime(sla.resolution_due_at)}`}
        </Row>
      </dl>
    </section>
  )
}
