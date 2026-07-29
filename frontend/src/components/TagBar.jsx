const TAGS = [
  { type: 'goal', icon: '⚽', label: 'Goal', tone: 'lime' },
  { type: 'assist', icon: '🎯', label: 'Assist', tone: 'lime' },
  { type: 'shot_on', icon: '🥅', label: 'Shot ✓', tone: 'good' },
  { type: 'shot_off', icon: '🥅', label: 'Shot ✗', tone: 'bad' },
  { type: 'pass_c', icon: '➡️', label: 'Pass ✓', tone: 'good' },
  { type: 'pass_i', icon: '➡️', label: 'Pass ✗', tone: 'bad' },
  { type: 'dribble_w', icon: '⚡', label: 'Dribble ✓', tone: 'good' },
  { type: 'dribble_l', icon: '⚡', label: 'Dribble ✗', tone: 'bad' },
  { type: 'tackle_w', icon: '🛡️', label: 'Tackle ✓', tone: 'good' },
  { type: 'tackle_l', icon: '🛡️', label: 'Tackle ✗', tone: 'bad' },
]

const TONE_CLASSES = {
  lime: 'border-lime/40 text-lime hover:bg-lime/10',
  good: 'border-good/40 text-good hover:bg-good/10',
  bad: 'border-bad/40 text-bad hover:bg-bad/10',
}

export default function TagBar({ onTag, currentTime = 0 }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
          Tag Event
        </span>
        <span className="font-mono text-xs text-secondary">
          @ {currentTime.toFixed(1)}s
        </span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {TAGS.map((tag) => (
          <button
            key={tag.type}
            onClick={() => onTag(tag.type)}
            className={`flex flex-col items-center gap-1 rounded-xl border bg-card px-2 py-3 text-xs font-semibold transition-colors ${TONE_CLASSES[tag.tone]}`}
          >
            <span className="text-lg leading-none">{tag.icon}</span>
            <span>{tag.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
