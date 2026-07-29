import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import ScoreDial from '../components/ScoreDial'
import StatCard from '../components/StatCard'
import RadarCompare from '../components/RadarCompare'
import TagBar from '../components/TagBar'
import MatchCard from '../components/MatchCard'
import {
  getMatch,
  getBenchmarks,
  getEvents,
  createEvent,
  deleteEvent,
  confirmEvents,
  generateCoaching,
  getCoaching,
} from '../api/client'

const PROS = ['Vinícius Jr', 'Saka', 'Doku', 'Leão', 'Kvara']

// Fallback benchmark polygons (0-100 per axis) if the API has none.
const DEFAULT_BENCHMARKS = {
  'Vinícius Jr': { goals: 88, assists: 82, shots: 85, dribbles: 96, passPct: 84, speed: 95, sprints: 92, tackles: 35 },
  Saka: { goals: 80, assists: 86, shots: 78, dribbles: 84, passPct: 88, speed: 84, sprints: 82, tackles: 55 },
  Doku: { goals: 60, assists: 74, shots: 62, dribbles: 98, passPct: 80, speed: 97, sprints: 95, tackles: 42 },
  Leão: { goals: 78, assists: 76, shots: 74, dribbles: 90, passPct: 82, speed: 94, sprints: 84, tackles: 30 },
  Kvara: { goals: 74, assists: 80, shots: 76, dribbles: 92, passPct: 83, speed: 86, sprints: 80, tackles: 44 },
}

const EVENT_LABELS = {
  goal: '⚽ Goal',
  assist: '🎯 Assist',
  shot_on: '🥅 Shot ✓',
  shot_off: '🥅 Shot ✗',
  pass_c: '➡️ Pass ✓',
  pass_i: '➡️ Pass ✗',
  dribble_w: '⚡ Dribble ✓',
  dribble_l: '⚡ Dribble ✗',
  tackle_w: '🛡️ Tackle ✓',
  tackle_l: '🛡️ Tackle ✗',
}

function isGoodEvent(type) {
  return ['goal', 'assist', 'shot_on', 'pass_c', 'dribble_w', 'tackle_w'].includes(type)
}

function normalizeRadar(stats = {}) {
  const cap = (v) => Math.max(0, Math.min(100, v))
  return {
    goals: cap((stats.goals ?? 0) * 25),
    assists: cap((stats.assists ?? 0) * 25),
    shots: cap((stats.shots ?? 0) * 12),
    dribbles: cap((stats.dribbles ?? 0) * 10),
    passPct: cap(stats.passPct ?? 0),
    speed: cap(((stats.speed ?? 0) / 36) * 100),
    sprints: cap((stats.sprints ?? 0) * 5),
    tackles: cap((stats.tackles ?? 0) * 12),
  }
}

function ClipCard({ clip, index }) {
  const videoRef = useRef(null)
  const [events, setEvents] = useState([])
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(30)
  const [confirmed, setConfirmed] = useState(false)

  useEffect(() => {
    getEvents(clip.id)
      .then((data) => setEvents(Array.isArray(data) ? data : data?.events ?? []))
      .catch(() => setEvents([]))
  }, [clip.id])

  const src = clip.url || `/clips/${clip.filename || clip.id}`

  const handleTag = async (type) => {
    const ts_s = videoRef.current?.currentTime ?? 0
    try {
      const created = await createEvent({
        clip_id: clip.id,
        match_id: clip.match_id,
        type,
        ts_s,
        source: 'manual',
      })
      setEvents((prev) =>
        [...prev, created?.id ? created : { id: `local-${Date.now()}`, type, ts_s }].sort(
          (a, b) => (a.ts_s ?? 0) - (b.ts_s ?? 0)
        )
      )
    } catch {
      setEvents((prev) =>
        [...prev, { id: `local-${Date.now()}`, type, ts_s }].sort((a, b) => (a.ts_s ?? 0) - (b.ts_s ?? 0))
      )
    }
  }

  const handleDelete = async (eventId) => {
    setEvents((prev) => prev.filter((e) => e.id !== eventId))
    if (!String(eventId).startsWith('local-')) {
      deleteEvent(eventId).catch(() => {})
    }
  }

  const handleConfirm = async () => {
    try {
      await confirmEvents(clip.id)
      setConfirmed(true)
    } catch {
      setConfirmed(true)
    }
  }

  const seek = (t) => {
    if (videoRef.current) {
      videoRef.current.currentTime = t
      videoRef.current.play()
    }
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold text-text">
          Clip {index + 1}
          <span className="ml-2 font-normal text-secondary">{clip.filename || ''}</span>
        </span>
        <button
          onClick={handleConfirm}
          disabled={confirmed}
          className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase transition-colors ${
            confirmed
              ? 'border-good/40 text-good'
              : 'border-lime/40 text-lime hover:bg-lime/10'
          }`}
        >
          {confirmed ? 'Events Confirmed' : 'Confirm Events'}
        </button>
      </div>

      <video
        ref={videoRef}
        src={src}
        controls
        className="w-full rounded-xl border border-border bg-bg"
        onTimeUpdate={(e) => setCurrentTime(e.target.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.target.duration || 30)}
      />

      {/* Event timeline */}
      <div className="mt-4">
        <div className="relative h-2 w-full rounded-full bg-border">
          <div
            className="absolute top-0 h-2 rounded-full bg-lime/30"
            style={{ width: `${Math.min(100, (currentTime / duration) * 100)}%` }}
          />
          {events.map((e) => (
            <button
              key={e.id}
              title={`${EVENT_LABELS[e.type] || e.type} @ ${(e.ts_s ?? 0).toFixed(1)}s`}
              onClick={() => seek(e.ts_s ?? 0)}
              className="absolute -top-1 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-bg"
              style={{
                left: `${Math.min(100, ((e.ts_s ?? 0) / duration) * 100)}%`,
                backgroundColor: isGoodEvent(e.type) ? '#34D399' : '#F87171',
              }}
            />
          ))}
        </div>

        {events.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {events.map((e) => (
              <span
                key={e.id}
                className={`group flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                  isGoodEvent(e.type) ? 'border-good/40 text-good' : 'border-bad/40 text-bad'
                }`}
              >
                <button onClick={() => seek(e.ts_s ?? 0)} className="hover:underline">
                  {EVENT_LABELS[e.type] || e.type}
                  <span className="ml-1 font-mono text-secondary">{(e.ts_s ?? 0).toFixed(1)}s</span>
                </button>
                <button
                  onClick={() => handleDelete(e.id)}
                  className="text-secondary transition-colors hover:text-bad"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4">
        <TagBar onTag={handleTag} currentTime={currentTime} />
      </div>
    </div>
  )
}

export default function MatchReport() {
  const { id } = useParams()
  const [match, setMatch] = useState(null)
  const [benchmarks, setBenchmarks] = useState(DEFAULT_BENCHMARKS)
  const [pro, setPro] = useState(PROS[0])
  const [coaching, setCoaching] = useState(null)
  const [coachingBusy, setCoachingBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    setLoading(true)
    getMatch(id)
      .then(setMatch)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))

    getBenchmarks()
      .then((data) => {
        if (!data) return
        if (Array.isArray(data)) {
          const map = {}
          data.forEach((b) => {
            map[b.name] = b.stats || b
          })
          setBenchmarks((prev) => ({ ...prev, ...map }))
        } else if (typeof data === 'object') {
          setBenchmarks((prev) => ({ ...prev, ...data }))
        }
      })
      .catch(() => {})

    getCoaching(id)
      .then((data) => {
        if (data && (data.strengths || data.weaknesses || data.drills)) setCoaching(data)
      })
      .catch(() => {})
  }, [id])

  const handleGenerateCoaching = async () => {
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

  if (loading) {
    return <div className="py-24 text-center text-secondary">Loading match…</div>
  }
  if (error && !match) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <div className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-6 text-sm text-bad">{error}</div>
      </div>
    )
  }

  const clips = match?.clips || []
  const events = match?.events || []

  const counts = {}
  for (const e of events) {
    counts[e.type] = (counts[e.type] || 0) + 1
  }
  const passes = (counts.pass_c || 0) + (counts.pass_i || 0)

  const stats = {
    goals: counts.goal || 0,
    assists: counts.assist || 0,
    shots: (counts.shot_on || 0) + (counts.shot_off || 0),
    dribbles: (counts.dribble_w || 0) + (counts.dribble_l || 0),
    passPct: passes > 0 ? ((counts.pass_c || 0) / passes) * 100 : 0,
    distance: 0,
    speed: 0,
    sprints: 0,
    tackles: (counts.tackle_w || 0) + (counts.tackle_l || 0),
  }

  let subscores = {}
  try {
    subscores = match?.subscores_json ? JSON.parse(match.subscores_json) : {}
  } catch {
    subscores = {}
  }

  const userRadar = normalizeRadar(stats)
  const proStats = benchmarks[pro] || {}

  const statGrid = [
    { label: 'Goals', value: stats.goals },
    { label: 'Assists', value: stats.assists },
    { label: 'Shots', value: stats.shots },
    { label: 'Dribbles', value: stats.dribbles },
    { label: 'Pass %', value: stats.passPct.toFixed(1), unit: '%' },
    { label: 'Distance', value: stats.distance.toFixed(1), unit: 'km' },
    { label: 'Speed', value: stats.speed.toFixed(1), unit: 'km/h' },
    { label: 'Sprints', value: stats.sprints },
    { label: 'Tackles', value: stats.tackles },
  ]

  return (
    <div className="mx-auto max-w-5xl px-6 pb-16">
      {/* Hero */}
      <section className="mb-8 rounded-xl border border-border bg-card p-8">
        <div className="flex flex-col items-center gap-10 md:flex-row">
          <div className="flex flex-col items-center gap-3">
            <ScoreDial score={match?.performance_score ?? 0} size={220} />
            <div className="text-center">
              <div className="font-semibold text-text">vs {match?.opponent}</div>
              <div className="text-sm text-secondary">
                {match?.date} · {match?.format ? `${match.format}v${match.format}` : ''}
                {match?.score_us != null && (
                  <span className="ml-2 font-mono text-text">
                    {match.score_us}–{match.score_them}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="w-full flex-1">
            <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
              Score Breakdown
            </h3>
            {Object.keys(subscores).length === 0 ? (
              <p className="text-sm text-secondary">No subscores computed yet.</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(subscores).map(([key, val]) => (
                  <div key={key}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium capitalize text-secondary">
                        {key.replace(/_/g, ' ')}
                      </span>
                      <span className="font-mono text-text">{Math.round(val)}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-border">
                      <div
                        className="h-full rounded-full bg-lime"
                        style={{ width: `${Math.max(0, Math.min(100, val))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Stat grid */}
      <section className="mb-8 grid grid-cols-3 gap-3">
        {statGrid.map((s) => (
          <StatCard key={s.label} value={s.value} label={s.label} unit={s.unit} />
        ))}
      </section>

      {/* Radar + heatmap */}
      <section className="mb-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
            You vs Pro
          </h3>
          <div className="mb-4 flex flex-wrap gap-2">
            {PROS.map((p) => (
              <button
                key={p}
                onClick={() => setPro(p)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  pro === p
                    ? 'border-lime bg-lime/10 text-lime'
                    : 'border-border text-secondary hover:border-secondary'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <RadarCompare userStats={userRadar} proStats={proStats} proName={pro} />
        </div>

        <div className="flex flex-col rounded-xl border border-border bg-card p-6">
          <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
            Position Heatmap
          </h3>
          <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-xl border border-border bg-bg">
            {/* pitch markings */}
            <div className="absolute inset-4 rounded-md border border-border" />
            <div className="absolute inset-y-4 left-1/2 w-px bg-border" />
            <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-border" />
            <div className="absolute left-4 top-1/2 h-32 w-14 -translate-y-1/2 border border-l-0 border-border" />
            <div className="absolute right-4 top-1/2 h-32 w-14 -translate-y-1/2 border border-r-0 border-border" />
            <div className="relative z-10 text-center">
              <p className="text-sm font-medium text-secondary">Heatmap coming soon</p>
              <p className="mt-1 text-xs text-secondary/60">YOLO position tracking in progress</p>
            </div>
          </div>
        </div>
      </section>

      {/* Clips */}
      <section className="mb-8">
        <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
          Clips & Events
        </h3>
        {clips.length === 0 ? (
          <div className="rounded-xl border border-border bg-card px-5 py-8 text-center text-sm text-secondary">
            No clips uploaded for this match.
          </div>
        ) : (
          <div className="space-y-5">
            {clips.map((clip, i) => (
              <ClipCard key={clip.id} clip={clip} index={i} />
            ))}
          </div>
        )}
      </section>

      {/* Coaching */}
      <section className="mb-8 rounded-xl border border-border bg-card p-6">
        <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
          AI Coaching
        </h3>
        {coaching ? (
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
              <h4 className="mb-2 mt-5 text-sm font-semibold text-bad">Weaknesses</h4>
              <ul className="space-y-1.5">
                {(coaching.weaknesses || []).map((w, i) => (
                  <li key={i} className="flex gap-2 text-sm text-text">
                    <span className="text-bad">−</span> {w}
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
                    Focus Point
                  </div>
                  <p className="mt-1 text-sm text-text">{coaching.focus}</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="py-6 text-center">
            <p className="mb-4 text-sm text-secondary">
              No coaching report yet. Generate one from this match's events and stats.
            </p>
            <button
              onClick={handleGenerateCoaching}
              disabled={coachingBusy}
              className="rounded-xl bg-lime px-6 py-3 font-semibold text-bg transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {coachingBusy ? 'Generating…' : 'Generate Coaching'}
            </button>
          </div>
        )}
      </section>

      {/* Match card export */}
      <section className="flex justify-center">
        <MatchCard match={match} stats={stats} radarStats={userRadar} />
      </section>
    </div>
  )
}
