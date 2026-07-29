import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from 'recharts'

const AXES = [
  { key: 'goals', label: 'Goals' },
  { key: 'assists', label: 'Assists' },
  { key: 'shots', label: 'Shots' },
  { key: 'dribbles', label: 'Dribbles' },
  { key: 'passPct', label: 'Pass%' },
  { key: 'speed', label: 'Speed' },
  { key: 'sprints', label: 'Sprints' },
  { key: 'tackles', label: 'Tackles' },
]

export default function RadarCompare({ userStats = {}, proStats = {}, proName = 'Pro' }) {
  const data = AXES.map(({ key, label }) => ({
    axis: label,
    user: Math.max(0, Math.min(100, userStats[key] ?? 0)),
    pro: Math.max(0, Math.min(100, proStats[key] ?? 0)),
  }))

  return (
    <div>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={data} outerRadius="75%">
            <PolarGrid stroke="#1F2733" />
            <PolarAngleAxis
              dataKey="axis"
              tick={{ fill: '#8B95A5', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
            />
            <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
            <Radar
              name={proName}
              dataKey="pro"
              stroke="#F4F6F8"
              strokeOpacity={0.5}
              fill="#F4F6F8"
              fillOpacity={0.15}
            />
            <Radar
              name="You"
              dataKey="user"
              stroke="#A3E635"
              fill="#A3E635"
              fillOpacity={0.3}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div className="mb-3 flex items-center justify-center gap-6 text-xs text-secondary">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-lime" /> You
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-text/40" /> {proName}
        </span>
      </div>

      <div className="space-y-2.5">
        {data.map((d) => (
          <div key={d.axis}>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="font-medium text-secondary">{d.axis}</span>
              <span className="font-mono text-secondary">
                <span className="text-lime">{Math.round(d.user)}</span>
                {' / '}
                {Math.round(d.pro)}
              </span>
            </div>
            <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-border">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-text/30"
                style={{ width: `${d.pro}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-lime"
                style={{ width: `${d.user}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
