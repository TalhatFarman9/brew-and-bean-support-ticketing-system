import { PRIORITY_LABELS } from '../constants'

const styles = {
  low: 'bg-stone-100 text-stone-700',
  normal: 'bg-sky-50 text-sky-800',
  high: 'bg-orange-100 text-orange-900',
  urgent: 'bg-red-100 text-red-800',
}

export default function PriorityBadge({ priority }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
        styles[priority] || styles.normal
      }`}
    >
      {PRIORITY_LABELS[priority] || priority}
    </span>
  )
}
