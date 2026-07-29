import { useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from 'recharts'
import { scoreBand } from './ScoreDial'

const RADAR_AXES = [
  { key: 'goals', label: 'GOL' },
  { key: 'assists', label: 'AST' },
  { key: 'shots', label: 'SHT' },
  { key: 'dribbles', label: 'DRB' },
  { key: 'passPct', label: 'PAS' },
  { key: 'speed', label: 'SPD' },
  { key: 'sprints', label: 'SPR' },
  { key: 'tackles', label: 'TKL' },
]

function Ring({ score, size = 420 }) {
  const band = scoreBand(score)
  const stroke = 22
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const progress = (Math.max(0, Math.min(100, score)) / 100) * c

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1F2733" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={band.color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${progress} ${c - progress}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono font-bold leading-none" style={{ fontSize: 140, color: band.color }}>
          {Math.round(score)}
        </span>
        <span className="mt-3 text-2xl font-semibold tracking-[0.3em] text-secondary">
          {band.label}
        </span>
      </div>
    </div>
  )
}

export default function MatchCard({ match, stats = {}, radarStats = {} }) {
  const cardRef = useRef(null)
  const [exporting, setExporting] = useState(false)

  const score = match?.performance_score ?? 0
  const gridStats = [
    { label: 'GOALS', value: stats.goals ?? 0 },
    { label: 'ASSISTS', value: stats.assists ?? 0 },
    { label: 'SHOTS', value: stats.shots ?? 0 },
    { label: 'DRIBBLES', value: stats.dribbles ?? 0 },
    { label: 'PASS %', value: `${(stats.passPct ?? 0).toFixed(1)}` },
    { label: 'DISTANCE', value: `${(stats.distance ?? 0).toFixed(1)}` },
    { label: 'TOP SPEED', value: `${(stats.speed ?? 0).toFixed(1)}` },
    { label: 'SPRINTS', value: stats.sprints ?? 0 },
    { label: 'TACKLES', value: stats.tackles ?? 0 },
  ]

  const radarData = RADAR_AXES.map(({ key, label }) => ({
    axis: label,
    value: Math.max(0, Math.min(100, radarStats[key] ?? 0)),
  }))

  const download = async () => {
    if (!cardRef.current) return
    setExporting(true)
    try {
      const dataUrl = await toPng(cardRef.current, {
        width: 1080,
        height: 1350,
        pixelRatio: 1,
        cacheBust: true,
      })
      const link = document.createElement('a')
      link.download = `fieldvision-${match?.date || 'match'}.png`
      link.href = dataUrl
      link.click()
    } finally {
      setExporting(false)
    }
  }

  return (
    <div>
      {/* Hidden export canvas, rendered off-screen at 1080x1350 */}
      <div className="fixed -left-[3000px] top-0">
        <div
          ref={cardRef}
          className="flex flex-col items-center px-16 py-14"
          style={{
            width: 1080,
            height: 1350,
            background: 'linear-gradient(160deg, #0A0E14 0%, #10161f 55%, #0A0E14 100%)',
            fontFamily: 'Inter, sans-serif',
            color: '#F4F6F8',
          }}
        >
          {/* Header */}
          <div className="flex w-full items-center justify-between">
            <span className="text-3xl font-bold tracking-[0.25em]">
              FIELD<span style={{ color: '#A3E635' }}>VISION</span>
            </span>
            <span className="font-mono text-2xl" style={{ color: '#8B95A5' }}>
              {match?.date || ''}
            </span>
          </div>
          <div className="mt-4 w-full text-2xl font-semibold" style={{ color: '#8B95A5' }}>
            RAO · LW <span style={{ color: '#F4F6F8' }}>vs {match?.opponent || '—'}</span>
          </div>

          {/* Giant score ring */}
          <div className="mt-10">
            <Ring score={score} size={420} />
          </div>

          {/* 3x3 stat grid */}
          <div className="mt-12 grid w-full grid-cols-3 gap-4">
            {gridStats.map((s) => (
              <div
                key={s.label}
                className="flex flex-col items-center rounded-xl py-5"
                style={{ backgroundColor: '#12161F', border: '1px solid #1F2733' }}
              >
                <span className="font-mono text-4xl font-bold">{s.value}</span>
                <span className="mt-1 text-sm font-semibold tracking-[0.2em]" style={{ color: '#8B95A5' }}>
                  {s.label}
                </span>
              </div>
            ))}
          </div>

          {/* Mini radar */}
          <div className="mt-8 flex flex-1 items-center justify-center">
            <RadarChart width={320} height={260} data={radarData} outerRadius="75%">
              <PolarGrid stroke="#1F2733" />
              <PolarAngleAxis dataKey="axis" tick={{ fill: '#8B95A5', fontSize: 13 }} />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Radar dataKey="value" stroke="#A3E635" fill="#A3E635" fillOpacity={0.3} isAnimationActive={false} />
            </RadarChart>
          </div>
        </div>
      </div>

      <button
        onClick={download}
        disabled={exporting}
        className="rounded-xl bg-lime px-6 py-3 font-semibold text-bg transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {exporting ? 'Exporting…' : 'Download PNG'}
      </button>
    </div>
  )
}
