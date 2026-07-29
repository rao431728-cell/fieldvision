import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createMatch, uploadClip, analyzeClip, getClipStatus } from '../api/client'

const FORMATS = ['5v5', '7v7', '11v11']
const ACCEPTED = ['.mp4', '.mov', '.webm']

const STATUS_STYLES = {
  queued: 'border-border text-secondary',
  uploaded: 'border-teal/40 text-teal',
  analyzing: 'border-warn/40 text-warn',
  review: 'border-lime/40 text-lime',
  done: 'border-good/40 text-good',
  error: 'border-bad/40 text-bad',
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function isVideo(file) {
  return ACCEPTED.some((ext) => file.name.toLowerCase().endsWith(ext))
}

export default function NewMatch() {
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const matchIdRef = useRef(null)

  const [date, setDate] = useState(today())
  const [opponent, setOpponent] = useState('')
  const [format, setFormat] = useState('7v7')
  const [scoreUs, setScoreUs] = useState('')
  const [scoreThem, setScoreThem] = useState('')
  const [minutes, setMinutes] = useState('')

  const [clips, setClips] = useState([]) // { id, file, status, clipId }
  const [dragOver, setDragOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const setClipStatus = (id, patch) => {
    setClips((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)))
  }

  const addFiles = (fileList) => {
    const next = [...fileList].filter(isVideo).map((file) => ({
      id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
      file,
      status: 'queued',
      clipId: null,
    }))
    if (next.length) setClips((prev) => [...prev, ...next])
  }

  const onDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    addFiles(e.dataTransfer.files)
  }

  const ensureMatch = async () => {
    if (matchIdRef.current) return matchIdRef.current
    if (!opponent.trim()) throw new Error('Enter an opponent name first.')
    const match = await createMatch({
      date,
      opponent: opponent.trim(),
      format: parseInt(format),
      score_us: Number(scoreUs) || 0,
      score_them: Number(scoreThem) || 0,
      minutes_played: Number(minutes) || null,
    })
    matchIdRef.current = match.id
    return match.id
  }

  const uploadPending = async (matchId) => {
    const pending = clips.filter((c) => c.status === 'queued')
    for (const clip of pending) {
      try {
        const res = await uploadClip(matchId, clip.file)
        setClipStatus(clip.id, { status: 'uploaded', clipId: res.clip_id })
      } catch (e) {
        setClipStatus(clip.id, { status: 'error' })
        throw e
      }
    }
  }

  const pollClip = (localId, clipId) => {
    const poll = async () => {
      try {
        const res = await getClipStatus(clipId)
        const status = res.status || 'analyzing'
        setClipStatus(localId, { status })
        if (status === 'analyzing' || status === 'uploaded') {
          setTimeout(poll, 3000)
        }
      } catch {
        setClipStatus(localId, { status: 'error' })
      }
    }
    setTimeout(poll, 3000)
  }

  const handleAnalyzeAll = async () => {
    setError(null)
    setBusy(true)
    try {
      const matchId = await ensureMatch()
      await uploadPending(matchId)
      // Re-read latest state via updater to get clipIds assigned during upload
      setClips((prev) => {
        prev
          .filter((c) => c.clipId && (c.status === 'uploaded' || c.status === 'error'))
          .forEach((c) => {
            analyzeClip(c.clipId)
              .then(() => {
                setClipStatus(c.id, { status: 'analyzing' })
                pollClip(c.id, c.clipId)
              })
              .catch(() => setClipStatus(c.id, { status: 'error' }))
          })
        return prev
      })
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const handleSave = async () => {
    setError(null)
    setBusy(true)
    try {
      const matchId = await ensureMatch()
      await uploadPending(matchId)
      navigate(`/match/${matchId}`)
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  const inputClass =
    'w-full rounded-xl border border-border bg-bg px-4 py-2.5 text-sm text-text placeholder-secondary/60 outline-none transition-colors focus:border-lime'

  return (
    <div className="mx-auto max-w-2xl px-6 pb-16">
      <div className="rounded-xl border border-border bg-card p-8">
        <h1 className="mb-6 text-xl font-bold text-text">New Match</h1>

        {error && (
          <div className="mb-5 rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
            {error}
          </div>
        )}

        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
                Date
              </label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
                Opponent
              </label>
              <input
                type="text"
                value={opponent}
                onChange={(e) => setOpponent(e.target.value)}
                placeholder="e.g. Red Star FC"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
              Format
            </label>
            <div className="flex gap-2">
              {FORMATS.map((f) => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`flex-1 rounded-xl border px-4 py-2.5 font-mono text-sm font-semibold transition-colors ${
                    format === f
                      ? 'border-lime bg-lime/10 text-lime'
                      : 'border-border bg-bg text-secondary hover:border-secondary'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
                Final Score (Us vs Them)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  value={scoreUs}
                  onChange={(e) => setScoreUs(e.target.value)}
                  placeholder="0"
                  className={`${inputClass} text-center font-mono`}
                />
                <span className="text-secondary">–</span>
                <input
                  type="number"
                  min="0"
                  value={scoreThem}
                  onChange={(e) => setScoreThem(e.target.value)}
                  placeholder="0"
                  className={`${inputClass} text-center font-mono`}
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
                Minutes Played
              </label>
              <input
                type="number"
                min="0"
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                placeholder="e.g. 60"
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          {/* Drag-drop zone */}
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
              Video Clips
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setDragOver(true)
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
                dragOver ? 'border-lime bg-lime/5' : 'border-border hover:border-secondary'
              }`}
            >
              <div className="text-2xl">🎬</div>
              <p className="mt-2 text-sm font-medium text-text">
                Drop 30s clips here or click to browse
              </p>
              <p className="mt-1 text-xs text-secondary">.mp4 · .mov · .webm</p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".mp4,.mov,.webm"
                className="hidden"
                onChange={(e) => {
                  addFiles(e.target.files)
                  e.target.value = ''
                }}
              />
            </div>
          </div>

          {/* Clip queue */}
          {clips.length > 0 && (
            <div className="space-y-2">
              {clips.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-bg px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="text-secondary">▸</span>
                    <span className="truncate text-sm text-text">{c.file.name}</span>
                    <span className="shrink-0 font-mono text-xs text-secondary">
                      {(c.file.size / (1024 * 1024)).toFixed(1)} MB
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                      STATUS_STYLES[c.status] || STATUS_STYLES.queued
                    }`}
                  >
                    {c.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={handleAnalyzeAll}
              disabled={busy || clips.length === 0}
              className="flex-1 rounded-xl border border-lime/40 px-5 py-3 font-semibold text-lime transition-colors hover:bg-lime/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Analyze All
            </button>
            <button
              onClick={handleSave}
              disabled={busy}
              className="flex-1 rounded-xl bg-lime px-5 py-3 font-semibold text-bg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? 'Saving…' : 'Save Match'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
