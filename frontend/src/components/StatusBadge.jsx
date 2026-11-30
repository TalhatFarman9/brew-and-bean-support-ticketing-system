import { STATUS_LABELS } from '../constants'

const styles = {
  open: 'bg-amber-100 text-amber-900',
  in_progress: 'bg-sky-100 text-sky-900',
  waiting_on_customer: 'bg-violet-100 text-violet-900',
  resolved: 'bg-emerald-100 text-emerald-900',
  closed: 'bg-stone-200 text-stone-700',
}

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
        styles[status] || styles.closed
      }`}
    >
      {STATUS_LABELS[status] || status}
    </span>
  )
}
