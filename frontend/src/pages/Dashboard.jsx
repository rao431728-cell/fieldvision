import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ScoreDial, { scoreBand } from '../components/ScoreDial'
import { getSessions } from '../api/client'

function formatDate(d) {
  if (!d) return '—'
  const date = new Date(d)
  if (isNaN(date)) return d
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function ScoreBadge({ score }) {
  const band = scoreBand(score ?? 0)
  return (
    <span
      className="rounded-md px-2 py-0.5 font-mono text-sm font-bold"
      style={{ color: band.color, backgroundColor: `${band.color}1A` }}
    >
      {score != null ? Math.round(score) : '—'}
    </span>
  )
}

function TypeBadge({ type }) {
  const isMatch = type === 'match'
  return (
    <span
      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
        isMatch ? 'border-lime/40 text-lime' : 'border-secondary/40 text-secondary'
      }`}
    >
      {type}
    </span>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    getSessions()
      .then((data) => setSessions(Array.isArray(data) ? data : []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const sorted = [...sessions].sort((a, b) => new Date(b.date) - new Date(a.date))
  const latest = sorted.find((s) => s.performance_score != null)

  return (
    <div className="mx-auto max-w-5xl px-6 pb-16">
      {error && (
        <div className="mb-6 rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
          Could not load sessions: {error}
        </div>
      )}

      {/* Hero */}
      <section className="mb-8 rounded-xl border border-border bg-card p-8">
        {loading ? (
          <div className="py-12 text-center text-secondary">Loading…</div>
        ) : latest ? (
          <div className="flex flex-col items-center gap-6">
            <Link to={`/session/${latest.id}`} className="flex flex-col items-center gap-3">
              <ScoreDial score={latest.performance_score ?? 0} size={180} />
              <div className="text-center">
                <div className="font-semibold text-text">{latest.title}</div>
                <div className="mt-1 flex items-center justify-center gap-2 text-sm text-secondary">
                  {formatDate(latest.date)}
                  <TypeBadge type={latest.type} />
                </div>
              </div>
            </Link>
            <p className="text-center text-sm text-secondary">Latest scored session</p>
          </div>
        ) : (
          <div className="py-12 text-center">
            <p className="mb-4 text-secondary">No footage yet. Upload your first clip to get started.</p>
            <button
              onClick={() => navigate('/upload')}
              className="rounded-xl bg-lime px-6 py-3 font-semibold text-bg transition-opacity hover:opacity-90"
            >
              + Upload Footage
            </button>
          </div>
        )}
      </section>

      {/* Session list */}
      <section>
        <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
          All Footage
        </h2>
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          {sorted.length === 0 && !loading ? (
            <div className="px-5 py-8 text-center text-sm text-secondary">Nothing here yet.</div>
          ) : (
            sorted.map((s, i) => (
              <Link
                key={s.id}
                to={`/session/${s.id}`}
                className={`flex items-center gap-4 px-5 py-4 transition-colors hover:bg-border/30 ${
                  i > 0 ? 'border-t border-border' : ''
                }`}
              >
                <span className="w-28 shrink-0 font-mono text-xs text-secondary">
                  {formatDate(s.date)}
                </span>
                <span className="min-w-0 flex-1 truncate font-medium text-text">{s.title}</span>
                <TypeBadge type={s.type} />
                <ScoreBadge score={s.performance_score} />
              </Link>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
