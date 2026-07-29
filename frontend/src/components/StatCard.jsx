export default function StatCard({ value, label, unit }) {
  return (
    <div className="rounded-xl border border-border bg-card px-5 py-4">
      <div className="flex items-baseline gap-1.5">
        <span className="font-mono text-3xl font-bold text-text">{value}</span>
        {unit && <span className="font-mono text-sm text-secondary">{unit}</span>}
      </div>
      <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary">
        {label}
      </div>
    </div>
  )
}
