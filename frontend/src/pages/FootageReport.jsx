import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import ScoreDial from '../components/ScoreDial'
import StatCard from '../components/StatCard'
import { getSession, getClip, getSessionStats, generateCoaching, getCoaching } from '../api/client'

function formatDate(d) {
  if (!d) return '—'
  const date = new Date(d)
  if (isNaN(date)) return d
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function EventBadge({ event }) {
  const good = ['goal', 'assist', 'shot_on', 'pass_c', 'dribble_w', 'tackle_w', 'cross',
    'interception', 'first_touch', 'ball_control', 'through_ball', 'attacking_move', 'header', 'run'].includes(event.type)
  return (
    <div className={`rounded-xl border p-3 ${good ? 'border-good/30 bg-good/5' : 'border-bad/30 bg-bad/5'}`}>
      <div className="flex items-center gap-2">
        <span className={`text-xs font-bold uppercase ${good ? 'text-good' : 'text-bad'}`}>
          {event.type.replace(/_/g, ' ')}
        </span>
        {event.ts_s != null && (
          <span className="font-mono text-xs text-secondary">{event.ts_s.toFixed(1)}s</span>
        )}
      </div>
      {event.detail && <p className="mt-1 text-sm text-text">{event.detail}</p>}
    </div>
  )
}

function AnalysisCard({ analysis }) {
  if (!analysis) return null
  return (
    <div className="space-y-6">
      {/* Overview */}
      {analysis.overview && (
        <div className="rounded-xl border border-border bg-card p-5">
          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
            Overview
          </h3>
          <p className="text-sm leading-relaxed text-text">{analysis.overview}</p>
        </div>
      )}

      {/* Technique */}
      {analysis.technique && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-good/30 bg-good/5 p-5">
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-good">
              Good Technique
            </h3>
            <ul className="space-y-2">
              {(analysis.technique.good || []).map((item, i) => (
                <li key={i} className="flex gap-2 text-sm text-text">
                  <span className="mt-0.5 text-good">+</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-bad/30 bg-bad/5 p-5">
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-bad">
              Needs Improvement
            </h3>
            <ul className="space-y-2">
              {(analysis.technique.improve || []).map((item, i) => (
                <li key={i} className="flex gap-2 text-sm text-text">
                  <span className="mt-0.5 text-bad">-</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Tactical */}
      {analysis.tactical && (
        <div className="rounded-xl border border-border bg-card p-5">
          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
            Tactical Analysis
          </h3>
          <p className="text-sm leading-relaxed text-text">{analysis.tactical}</p>
        </div>
      )}

      {/* Coaching from clip analysis */}
      {analysis.coaching && (
        <div className="rounded-xl border border-lime/30 bg-lime/5 p-5">
          <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-lime">
            AI Coach
          </h3>
          {analysis.coaching.verdict && (
            <p className="mb-4 text-sm font-medium text-text">{analysis.coaching.verdict}</p>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <h4 className="mb-2 text-xs font-semibold text-good">Strengths</h4>
              <ul className="space-y-1.5">
                {(analysis.coaching.strengths || []).map((s, i) => (
                  <li key={i} className="flex gap-2 text-sm text-text">
                    <span className="text-good">+</span> {s}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-2 text-xs font-semibold text-bad">Work On</h4>
              <ul className="space-y-1.5">
                {(analysis.coaching.work_on || []).map((w, i) => (
                  <li key={i} className="flex gap-2 text-sm text-text">
                    <span className="text-bad">-</span> {w}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          {analysis.coaching.drills && analysis.coaching.drills.length > 0 && (
            <div className="mt-4">
              <h4 className="mb-2 text-xs font-semibold text-text">Recommended Drills</h4>
              <ul className="space-y-1.5">
                {analysis.coaching.drills.map((d, i) => (
                  <li key={i} className="flex gap-2 text-sm text-text">
                    <span className="font-mono text-lime">{i + 1}.</span> {d}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function ClipSection({ clip }) {
  const videoRef = useRef(null)
  const [analysis, setAnalysis] = useState(null)
  const [events, setEvents] = useState([])

  useEffect(() => {
    getClip(clip.id)
      .then((data) => {
        setAnalysis(data.analysis || null)
        setEvents(data.events || [])
      })
      .catch(() => {})
  }, [clip.id])

  const src = `/clips/${clip.filename}`

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="text-sm text-secondary">{clip.filename}</span>
        {clip.duration_s && (
          <span className="font-mono text-xs text-secondary">{clip.duration_s.toFixed(1)}s</span>
        )}
        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
          clip.status === 'done' ? 'border-good/40 text-good' :
          clip.status === 'failed' ? 'border-bad/40 text-bad' :
          clip.status === 'analyzing' ? 'border-lime/40 text-lime' :
          'border-border text-secondary'
        }`}>
          {clip.status}
        </span>
      </div>

      <video ref={videoRef} src={src} controls className="w-full rounded-xl border border-border bg-bg" />

      {/* Events timeline */}
      {events.length > 0 && (
        <div>
          <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
            Detected Events
          </h4>
          <div className="grid gap-2 sm:grid-cols-2">
            {events.map((e) => (
              <EventBadge key={e.id} event={e} />
            ))}
          </div>
        </div>
      )}

      {/* Full analysis */}
      {analysis && <AnalysisCard analysis={analysis} />}

      {clip.status === 'failed' && clip.error && (
        <div className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
          {clip.error}
        </div>
      )}
    </div>
  )
}

export default function FootageReport() {
  const { id } = useParams()
  const [session, setSession] = useState(null)
  const [stats, setStats] = useState(null)
  const [coaching, setCoaching] = useState(null)
  const [coachingBusy, setCoachingBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    setLoading(true)
    getSession(id)
      .then(setSession)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))

    getSessionStats(id)
      .then(setStats)
      .catch(() => {})

    getCoaching(id)
      .then((data) => {
        if (data && (data.strengths || data.work_on)) setCoaching(data)
      })
      .catch(() => {})
  }, [id])

  const handleCoaching = async () => {
    setCoachingBusy(true)
    try {
      const result = await generateCoaching(id)
      setCoaching(result)
    } catch (e) {
      setError(e.message)
    } finally {
      setCoachingBusy(false)
    }
  }

  if (loading) return <div className="py-24 text-center text-secondary">Loading…</div>
  if (error && !session) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <div className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-6 text-sm text-bad">{error}</div>
      </div>
    )
  }

  const clips = session?.clips || []

  return (
    <div className="mx-auto max-w-5xl px-6 pb-16">
      {/* Header */}
      <section className="mb-8 rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-text">{session?.title}</h1>
            <div className="mt-1 flex items-center gap-3 text-sm text-secondary">
              <span>{formatDate(session?.date)}</span>
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                session?.type === 'match' ? 'border-lime/40 text-lime' : 'border-secondary/40 text-secondary'
              }`}>
                {session?.type}
              </span>
              {session?.format && (
                <span className="font-mono">{session.format}v{session.format}</span>
              )}
            </div>
            {session?.notes && <p className="mt-2 text-sm text-secondary">{session.notes}</p>}
          </div>
          {stats && (
            <ScoreDial score={stats.score ?? 0} size={120} />
          )}
        </div>
      </section>

      {/* Stats grid */}
      {stats && (
        <section className="mb-8 grid grid-cols-3 gap-3 sm:grid-cols-5">
          <StatCard value={stats.event_counts?.goal || 0} label="Goals" />
          <StatCard value={stats.event_counts?.assist || 0} label="Assists" />
          <StatCard
            value={stats.pass_accuracy != null ? stats.pass_accuracy.toFixed(1) : '—'}
            label="Pass %"
            unit="%"
          />
          <StatCard value={stats.event_counts?.dribble_w || 0} label="Dribbles Won" />
          <StatCard value={stats.total_events || 0} label="Total Events" />
        </section>
      )}

      {/* Clips + AI analysis */}
      <section className="mb-8">
        <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
          Footage & AI Analysis
        </h2>
        {clips.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-5 py-8 text-center text-sm text-secondary">
            No clips uploaded.
          </div>
        ) : (
          <div className="space-y-8">
            {clips.map((clip) => (
              <ClipSection key={clip.id} clip={clip} />
            ))}
          </div>
        )}
      </section>

      {/* Session coaching */}
      <section className="mb-8 rounded-xl border border-border bg-card p-6">
        <h2 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
          Session Coaching Report
        </h2>
        {coaching ? (
          <div>
            {coaching.verdict && (
              <p className="mb-4 text-sm font-medium text-text">{coaching.verdict}</p>
            )}
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h4 className="mb-2 text-sm font-semibold text-good">Strengths</h4>
                <ul className="space-y-1.5">
                  {(coaching.strengths || []).map((s, i) => (
                    <li key={i} className="flex gap-2 text-sm text-text">
                      <span className="text-good">+</span> {s}
                    </li>
                  ))}
                </ul>
                <h4 className="mb-2 mt-5 text-sm font-semibold text-bad">Work On</h4>
                <ul className="space-y-1.5">
                  {(coaching.work_on || []).map((w, i) => (
                    <li key={i} className="flex gap-2 text-sm text-text">
                      <span className="text-bad">-</span> {w}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="mb-2 text-sm font-semibold text-text">Drills</h4>
                <ul className="space-y-1.5">
                  {(coaching.drills || []).map((d, i) => (
                    <li key={i} className="flex gap-2 text-sm text-text">
                      <span className="font-mono text-lime">{i + 1}.</span> {d}
                    </li>
                  ))}
                </ul>
                {coaching.focus && (
                  <div className="mt-5 rounded-xl border border-lime/40 bg-lime/5 px-4 py-3">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.15em] text-lime">
                      Focus Next Session
                    </div>
                    <p className="mt-1 text-sm text-text">{coaching.focus}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="py-4 text-center">
            <p className="mb-4 text-sm text-secondary">
              Generate a coaching report from this session's analysis.
            </p>
            <button
              onClick={handleCoaching}
              disabled={coachingBusy}
              className="rounded-xl bg-lime px-6 py-3 font-semibold text-bg transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {coachingBusy ? 'Generating…' : 'Generate Coaching Report'}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
