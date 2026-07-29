import { useEffect, useRef, useState } from 'react'

export function scoreBand(score) {
  if (score >= 85) return { label: 'ELITE', color: '#A3E635' }
  if (score >= 75) return { label: 'EXCELLENT', color: '#34D399' }
  if (score >= 65) return { label: 'GOOD', color: '#2DD4BF' }
  if (score >= 50) return { label: 'AVERAGE', color: '#FBBF24' }
  return { label: 'NEEDS WORK', color: '#F87171' }
}

export default function ScoreDial({ score = 0, size = 200 }) {
  const [display, setDisplay] = useState(0)
  const rafRef = useRef(null)

  useEffect(() => {
    const target = Math.max(0, Math.min(100, score))
    const duration = 1200
    let start = null

    const tick = (ts) => {
      if (start === null) start = ts
      const t = Math.min((ts - start) / duration, 1)
      // ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(target * eased)
      if (t < 1) rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [score])

  const band = scoreBand(score)
  const stroke = Math.max(8, size * 0.055)
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const progress = (display / 100) * c

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#1F2733"
          strokeWidth={stroke}
        />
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
        <span
          className="font-mono font-bold leading-none"
          style={{ fontSize: size * 0.28, color: band.color }}
        >
          {Math.round(display)}
        </span>
        <span
          className="mt-1 font-semibold tracking-[0.2em] text-secondary"
          style={{ fontSize: Math.max(9, size * 0.055) }}
        >
          {band.label}
        </span>
      </div>
    </div>
  )
}
