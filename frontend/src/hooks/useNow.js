import { useEffect, useState } from 'react'

/** The current time in ms, refreshed on an interval so SLA countdowns tick without a page reload. */
export default function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])

  return now
}
