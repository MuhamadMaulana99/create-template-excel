import { Glasses, Sparkles } from 'lucide-react'
import { HeaderClock } from '../../../components/ui/LiveClock.jsx'

export default function PageHeader({ realtime }) {
  return (
    <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-200">
            <Glasses size={23} />
          </span>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              Tagihan Kacamata <span className="text-emerald-600">Optik Ready</span>
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Generator pesan penagihan angsuran dari laporan Excel
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
            <Sparkles size={13} /> Siap pakai untuk WhatsApp
          </span>
          <HeaderClock realtime={realtime} />
        </div>
      </div>
    </header>
  )
}
