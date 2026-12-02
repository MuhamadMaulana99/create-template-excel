import { memo } from 'react'

function ProgressBar({ paid = 0, contacted = 0, remaining = 0, total = 0 }) {
  if (!total) return null

  const segments = [
    { key: 'paid', label: 'Sudah bayar', value: paid, color: 'bg-emerald-500', dot: 'bg-emerald-500' },
    { key: 'contacted', label: 'Sudah ditagih', value: contacted, color: 'bg-amber-400', dot: 'bg-amber-400' },
    { key: 'remaining', label: 'Belum ditagih', value: remaining, color: 'bg-slate-200', dot: 'bg-slate-300' },
  ]

  const done = paid + contacted
  const percent = Math.round((done / total) * 100)

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-slate-800">Progres penagihan</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {done} dari {total} klien sudah ada tindak lanjut · {percent}%
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-medium text-slate-500">
          {segments.map((segment) => (
            <span key={segment.key} className="inline-flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${segment.dot}`} />
              {segment.label}: {segment.value}
            </span>
          ))}
        </div>
      </div>

      <div
        role="progressbar"
        aria-label="Progres penagihan"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
      >
        {segments.map(
          (segment) =>
            segment.value > 0 && (
              <div
                key={segment.key}
                title={`${segment.label}: ${segment.value} klien`}
                style={{ width: `${(segment.value / total) * 100}%` }}
                className={`h-full transition-all ${segment.color}`}
              />
            ),
        )}
      </div>
    </div>
  )
}

export default memo(ProgressBar)
