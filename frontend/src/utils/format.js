export function formatDateTime(iso) {
  if (!iso) return '-'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
}

function plural(count, unit) {
  return `${count} ${unit}${count === 1 ? '' : 's'} ago`
}

/** "just now", "5 minutes ago", "3 days ago"; older than 30 days falls back to the date. */
export function timeAgo(iso) {
  if (!iso) return '-'

  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  if (seconds < 60) return 'just now'

  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return plural(minutes, 'minute')

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return plural(hours, 'hour')

  const days = Math.floor(hours / 24)
  if (days < 30) return plural(days, 'day')

  return formatDateTime(iso)
}
