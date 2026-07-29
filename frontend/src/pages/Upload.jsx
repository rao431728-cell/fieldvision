import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createSession, uploadClip, getClipStatus } from '../api/client'

const ACCEPTED = ['.mp4', '.mov', '.webm']

function today() {
  return new Date().toISOString().slice(0, 10)
}

function isVideo(file) {
  return ACCEPTED.some((ext) => file.name.toLowerCase().endsWith(ext))
}

export default function Upload() {
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const sessionIdRef = useRef(null)

  const [date, setDate] = useState(today())
  const [type, setType] = useState('match')
  const [title, setTitle] = useState('')
  const [format, setFormat] = useState(null)
  const [notes, setNotes] = useState('')

  const [clips, setClips] = useState([])
  const [dragOver, setDragOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const setClipStatus = (id, patch) => {
    setClips((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)))
  }

  const addFiles = (fileList) => {
    const next = [...fileList].filter(isVideo).map((file) => ({
      id: `${file.name}-${Date.now()}-${Math.random()}`,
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

  const pollClip = (localId, clipId) => {
    const poll = async () => {
      try {
        const res = await getClipStatus(clipId)
        setClipStatus(localId, { status: res.status || 'analyzing' })
        if (res.status === 'analyzing' || res.status === 'uploaded') {
          setTimeout(poll, 3000)
        }
      } catch {
        setClipStatus(localId, { status: 'error' })
      }
    }
    setTimeout(poll, 3000)
  }

  const handleUpload = async () => {
    if (clips.length === 0) return
    if (!title.trim()) {
      setError('Give this session a title first.')
      return
    }
    setError(null)
    setBusy(true)

    try {
      if (!sessionIdRef.current) {
        const session = await createSession({
          date,
          type,
          title: title.trim(),
          format: type === 'match' ? format : null,
          notes: notes.trim() || null,
        })
        sessionIdRef.current = session.id
      }

      const sessionId = sessionIdRef.current
      const pending = clips.filter((c) => c.status === 'queued')

      for (const clip of pending) {
        try {
          setClipStatus(clip.id, { status: 'uploading' })
          const res = await uploadClip(sessionId, clip.file)
          setClipStatus(clip.id, { status: 'analyzing', clipId: res.clip_id })
          pollClip(clip.id, res.clip_id)
        } catch (e) {
          setClipStatus(clip.id, { status: 'error' })
        }
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const allDone = clips.length > 0 && clips.every((c) => c.status === 'done' || c.status === 'error')

  const inputClass =
    'w-full rounded-xl border border-border bg-bg px-4 py-2.5 text-sm text-text placeholder-secondary/60 outline-none transition-colors focus:border-lime'

  const statusColors = {
    queued: 'text-secondary border-border',
    uploading: 'text-secondary border-secondary/40',
    analyzing: 'text-lime border-lime/40',
    done: 'text-good border-good/40',
    error: 'text-bad border-bad/40',
    failed: 'text-bad border-bad/40',
  }

  return (
    <div className="mx-auto max-w-2xl px-6 pb-16">
      <div className="rounded-xl border border-border bg-card p-8">
        <h1 className="mb-6 text-xl font-bold text-text">Upload Footage</h1>

        {error && (
          <div className="mb-5 rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
            {error}
          </div>
        )}

        <div className="space-y-5">
          {/* Type toggle */}
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
              Type
            </label>
            <div className="flex gap-2">
              {['match', 'training'].map((t) => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={`flex-1 rounded-xl border px-4 py-2.5 text-sm font-semibold capitalize transition-colors ${
                    type === t
                      ? 'border-lime bg-lime/10 text-lime'
                      : 'border-border bg-bg text-secondary hover:border-secondary'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
                Date
              </label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={type === 'match' ? 'vs Red Star FC' : 'Dribbling drills'}
                className={inputClass}
              />
            </div>
          </div>

          {type === 'match' && (
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
                Format
              </label>
              <div className="flex gap-2">
                {[5, 7, 11].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`flex-1 rounded-xl border px-4 py-2.5 font-mono text-sm font-semibold transition-colors ${
                      format === f
                        ? 'border-lime bg-lime/10 text-lime'
                        : 'border-border bg-bg text-secondary hover:border-secondary'
                    }`}
                  >
                    {f}v{f}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
              Notes (optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any context for the AI coach..."
              rows={2}
              className={`${inputClass} resize-none`}
            />
          </div>

          {/* Drag-drop zone */}
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
              Video Clips
            </label>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
                dragOver ? 'border-lime bg-lime/5' : 'border-border hover:border-secondary'
              }`}
            >
              <p className="text-sm font-medium text-text">Drop clips here or click to browse</p>
              <p className="mt-1 text-xs text-secondary">.mp4 .mov .webm</p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".mp4,.mov,.webm"
                className="hidden"
                onChange={(e) => { addFiles(e.target.files); e.target.value = '' }}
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
                    <span className="truncate text-sm text-text">{c.file.name}</span>
                    <span className="shrink-0 font-mono text-xs text-secondary">
                      {(c.file.size / (1024 * 1024)).toFixed(1)} MB
                    </span>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${statusColors[c.status] || statusColors.queued}`}>
                    {c.status === 'analyzing' ? 'AI analyzing...' : c.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            {allDone && sessionIdRef.current ? (
              <button
                onClick={() => navigate(`/session/${sessionIdRef.current}`)}
                className="flex-1 rounded-xl bg-lime px-5 py-3 font-semibold text-bg transition-opacity hover:opacity-90"
              >
                View AI Analysis
              </button>
            ) : (
              <button
                onClick={handleUpload}
                disabled={busy || clips.length === 0}
                className="flex-1 rounded-xl bg-lime px-5 py-3 font-semibold text-bg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {busy ? 'Uploading...' : 'Upload & Analyze'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
