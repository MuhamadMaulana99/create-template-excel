import { BadgeCheck, Building2, ClipboardCheck, Users, Wallet } from 'lucide-react'
import { formatRupiah } from '../lib/format.js'
import ProgressBar from './ProgressBar.jsx'

const TONES = {
  emerald: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  blue: 'bg-blue-50 text-blue-700',
  violet: 'bg-violet-50 text-violet-700',
}

function Metric({ icon: Icon, label, value, hint, tone }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/60 p-3">
      <div className="flex items-center gap-2">
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${TONES[tone]}`}>
          <Icon size={15} />
        </span>
        <p className="truncate text-xs font-medium text-slate-500">{label}</p>
      </div>
      <p className="mt-2 truncate text-lg font-bold tracking-tight text-slate-900">{value}</p>
      <p className="truncate text-[11px] text-slate-500">{hint}</p>
    </div>
  )
}

export default function BillingSummary({ stats }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-800">Ringkasan tagihan</h2>
          <p className="text-xs text-slate-500">Ringkasan bulan terpilih. Total tagihan mengikuti filter aktif.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 ring-1 ring-violet-100">
          <Building2 size={13} /> {stats.blocks} instansi / blok
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric
          icon={Wallet}
          label="Total tagihan"
          value={formatRupiah(stats.totalShown)}
          hint={`dari ${formatRupiah(stats.totalAll)}`}
          tone="emerald"
        />
        <Metric
          icon={ClipboardCheck}
          label="Belum bayar"
          value={stats.unpaid}
          hint={`${stats.overdue} jatuh tempo · ${stats.untagged} belum ditagih`}
          tone="amber"
        />
        <Metric
          icon={Users}
          label="Sudah ditagih"
          value={stats.contacted}
          hint="Belum bayar, sudah dihubungi"
          tone="violet"
        />
        <Metric
          icon={BadgeCheck}
          label="Sudah bayar"
          value={stats.paid}
          hint="Bulan terpilih"
          tone="blue"
        />
      </div>

      <div className="mt-3 border-t border-slate-100 pt-3">
        <ProgressBar
          paid={stats.paid}
          contacted={stats.contacted}
          remaining={stats.untagged}
          total={stats.total}
        />
      </div>
    </section>
  )
}
