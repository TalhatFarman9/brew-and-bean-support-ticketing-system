import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js'
import { useEffect } from 'react'
import { Bar, Doughnut, Line } from 'react-chartjs-2'
import { useDispatch, useSelector } from 'react-redux'
import { PRIORITY_LABELS, STATUS_LABELS } from '../../constants'
import { fetchAnalytics, setDays } from '../../store/analyticsSlice'

ChartJS.register(ArcElement, BarElement, CategoryScale, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip)

const PRIORITY_COLORS = { low: '#a8a29e', normal: '#38bdf8', high: '#fb923c', urgent: '#ef4444' }
const STATUS_COLORS = {
  open: '#f59e0b',
  in_progress: '#0ea5e9',
  waiting_on_customer: '#8b5cf6',
  resolved: '#10b981',
  closed: '#78716c',
}

const RANGES = [
  { value: 7, label: 'Last 7 days' },
  { value: 14, label: 'Last 14 days' },
  { value: 30, label: 'Last 30 days' },
  { value: 90, label: 'Last 90 days' },
]

function formatHours(hours) {
  if (hours === null || hours === undefined) return 'No data yet'
  if (hours < 1) return `${Math.round(hours * 60)} min`
  if (hours < 48) return `${hours} h`
  return `${(hours / 24).toFixed(1)} days`
}

function shortDate(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function Kpi({ label, value, hint, alert }) {
  return (
    <div className={`rounded-2xl p-4 shadow-sm ring-1 ${alert ? 'bg-red-50 ring-red-200' : 'bg-white ring-stone-200'}`}>
      <p className="text-sm text-stone-600">{label}</p>
      <p className={`mt-1 text-3xl font-semibold ${alert ? 'text-red-700' : ''}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  )
}

function ChartCard({ title, className = '', children }) {
  return (
    <section className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200 ${className}`}>
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="mt-3 h-64">{children}</div>
    </section>
  )
}

export default function Analytics() {
  const dispatch = useDispatch()
  const { days, data, status, error } = useSelector((state) => state.analytics)

  useEffect(() => {
    const request = dispatch(fetchAnalytics(days))
    return () => request.abort()
  }, [dispatch, days])

  const loading = status === 'loading'

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Analytics</h1>
          <p className="mt-1 text-sm text-stone-600">Tickets created in the selected period.</p>
        </div>

        <div>
          <label htmlFor="range" className="block text-sm font-medium text-stone-700">
            Period
          </label>
          <select
            id="range"
            value={days}
            onChange={(event) => dispatch(setDays(Number(event.target.value)))}
            className="mt-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-300"
          >
            {RANGES.map((range) => (
              <option key={range.value} value={range.value}>
                {range.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {status === 'failed' && (
        <div role="alert" className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          <p>{error}</p>
          <button type="button" onClick={() => dispatch(fetchAnalytics(days))} className="mt-2 font-medium underline">
            Try again
          </button>
        </div>
      )}

      {!data && loading && <p className="mt-6 text-stone-600">Loading analytics…</p>}

      {data && status !== 'failed' && (
        <div className={`mt-6 space-y-5 ${loading ? 'opacity-60' : ''}`} aria-live="polite">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi label="Total tickets" value={data.total} hint={`Last ${data.range_days} days`} />
            <Kpi label="Active tickets" value={data.active} hint="Open, in progress or waiting" />
            <Kpi label="Overdue" value={data.overdue} hint="Past an SLA deadline" alert={data.overdue > 0} />
            <Kpi
              label="Average resolution time"
              value={formatHours(data.avg_resolution_hours)}
              hint={`${data.resolved} resolved ticket${data.resolved === 1 ? '' : 's'}`}
            />
          </div>

          {data.total === 0 && (
            <p className="rounded-lg bg-stone-100 px-4 py-3 text-sm text-stone-600">
              No tickets were created in this period.
            </p>
          )}

          <ChartCard title="Ticket volume per day">
            <Line
              role="img"
              aria-label="Line chart of tickets created per day"
              data={{
                labels: data.volume.map((point) => shortDate(point.date)),
                datasets: [
                  {
                    label: 'Tickets',
                    data: data.volume.map((point) => point.count),
                    borderColor: '#b45309',
                    backgroundColor: 'rgba(180, 83, 9, 0.15)',
                    fill: true,
                    tension: 0.3,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  x: { ticks: { maxTicksLimit: 10 } },
                  y: { beginAtZero: true, ticks: { precision: 0 } },
                },
              }}
            />
          </ChartCard>

          <div className="grid gap-5 lg:grid-cols-2">
            <ChartCard title="Tickets by priority">
              <Doughnut
                role="img"
                aria-label="Doughnut chart of tickets by priority"
                data={{
                  labels: Object.keys(data.by_priority).map((key) => PRIORITY_LABELS[key]),
                  datasets: [
                    {
                      data: Object.values(data.by_priority),
                      backgroundColor: Object.keys(data.by_priority).map((key) => PRIORITY_COLORS[key]),
                    },
                  ],
                }}
                options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }}
              />
            </ChartCard>

            <ChartCard title="Tickets by status">
              <Bar
                role="img"
                aria-label="Bar chart of tickets by status"
                data={{
                  labels: Object.keys(data.by_status).map((key) => STATUS_LABELS[key]),
                  datasets: [
                    {
                      label: 'Tickets',
                      data: Object.values(data.by_status),
                      backgroundColor: Object.keys(data.by_status).map((key) => STATUS_COLORS[key]),
                    },
                  ],
                }}
                options={{
                  indexAxis: 'y',
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { x: { beginAtZero: true, ticks: { precision: 0 } } },
                }}
              />
            </ChartCard>
          </div>

          <dl className="grid gap-x-6 gap-y-1 rounded-2xl bg-white p-4 text-sm shadow-sm ring-1 ring-stone-200 sm:grid-cols-4">
            {Object.entries(data.by_priority).map(([key, count]) => (
              <div key={key} className="flex justify-between">
                <dt className="text-stone-600">{PRIORITY_LABELS[key]}</dt>
                <dd className="font-medium">{count}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  )
}
