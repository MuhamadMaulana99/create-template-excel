import { useEffect, useState } from 'react'
import { Clock3, Radio } from 'lucide-react'

function useNow(active) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    if (!active) return undefined
    setNow(new Date())
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [active])

  return now
}

/** Jam header punya timer sendiri supaya App tidak ikut re-render tiap detik. */
export function HeaderClock({ realtime }) {
  const now = useNow(true)

  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
      <Radio size={13} className={realtime ? 'text-emerald-600' : 'text-slate-400'} />
      {now.toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })}
    </span>
  )
}

/** Status realtime juga terisolasi; timer hanya aktif saat mode realtime. */
export function RealtimeStatus({ realtime, referenceDate }) {
  const now = useNow(realtime)

  return (
    <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
      <Clock3 size={13} />
      {realtime
        ? `Status realtime: ${referenceDate} · ${now.toLocaleTimeString('id-ID')}`
        : `Status manual: ${referenceDate}`}
    </p>
  )
}
