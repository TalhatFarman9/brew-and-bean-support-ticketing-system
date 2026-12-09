const styles = {
  overdue: 'bg-red-100 text-red-800 ring-1 ring-red-300 font-semibold',
  warning: 'bg-amber-100 text-amber-900',
  ok: 'bg-emerald-50 text-emerald-800',
  done: 'bg-stone-100 text-stone-600',
  none: 'bg-stone-100 text-stone-500',
}

/** One-line SLA status ("First reply overdue by 3h 20m"). The text always says what is wrong, not just the colour. */
export default function SlaChip({ state }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs ${styles[state.tone]}`}>
      {state.tone === 'overdue' && <span aria-hidden="true" className="mr-1">!</span>}
      {state.label}
    </span>
  )
}
