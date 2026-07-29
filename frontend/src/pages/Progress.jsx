import { useEffect, useState } from 'react'
import {
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { getSessions } from '../api/client'

function formatDate(d) {
  if (!d) return '—'
  const date = new Date(d)
  if (isNaN(date)) return d
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

const tooltipStyle = {
  backgroundColor: '#12161F',
  border: '1px solid #1F2733',
  borderRadius: 12,
  fontFamily: 'JetBrains Mono, monospace',
  fontSize: 12,
}

export default function Progress() {
  const [sessions, setSessions] = useState([])
  const [filter, setFilter] = useState('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    getSessions()
      .then((data) => setSessions(Array.isArray(data) ? data : []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const filtered = sessions
    .filter((s) => {
      if (filter === 'All') return true
      if (filter === 'Match') return s.type === 'match'
      if (filter === 'Training') return s.type === 'training'
      return true
    })
    .filter((s) => s.performance_score != null)
    .sort((a, b) => new Date(a.date) - new Date(b.date))

  const scoreSeries = filtered.map((s) => ({
    date: formatDate(s.date),
    score: s.performance_score ?? 0,
    title: s.title,
  }))

  return (
    <div className="mx-auto max-w-5xl px-6 pb-16">
      {error && (
        <div className="mb-6 rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
          Could not load data: {error}
        </div>
      )}

      <div className="mb-6 flex gap-2">
        {['All', 'Match', 'Training'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
              filter === f
                ? 'border-lime bg-lime/10 text-lime'
                : 'border-border text-secondary hover:border-secondary'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <section className="mb-8 rounded-xl border border-border bg-card p-6">
        <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
          Score Over Time
        </h3>
        {loading ? (
          <div className="py-16 text-center text-secondary">Loading…</div>
        ) : scoreSeries.length === 0 ? (
          <div className="py-16 text-center text-sm text-secondary">
            No scored sessions yet. Upload footage and let the AI analyze it.
          </div>
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={scoreSeries} margin={{ top: 10, right: 10, bottom: 0, left: -20 }}>
                <CartesianGrid stroke="#1F2733" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#8B95A5', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={{ stroke: '#1F2733' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#8B95A5', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => [Math.round(v), 'Score']}
                  labelFormatter={(label, payload) =>
                    payload?.[0] ? `${payload[0].payload.title}` : label
                  }
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#A3E635"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#A3E635', strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-6">
        <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
          Sessions Breakdown
        </h3>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="font-mono text-3xl font-bold text-text">{sessions.length}</div>
            <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">Total</div>
          </div>
          <div>
            <div className="font-mono text-3xl font-bold text-lime">
              {sessions.filter((s) => s.type === 'match').length}
            </div>
            <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">Matches</div>
          </div>
          <div>
            <div className="font-mono text-3xl font-bold text-secondary">
              {sessions.filter((s) => s.type === 'training').length}
            </div>
            <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">Training</div>
          </div>
        </div>
      </section>
    </div>
  )
}
