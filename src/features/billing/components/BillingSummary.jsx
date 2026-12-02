import { BadgeCheck, Building2, ClipboardCheck, Users, Wallet } from 'lucide-react'
import StatCard from '../../../components/ui/StatCard.jsx'
import { formatRupiah } from '../lib/format.js'
import ProgressBar from './ProgressBar.jsx'

export default function BillingSummary({ stats }) {
  return (
    <>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          icon={Building2}
          label="Instansi / Blok"
          value={stats.blocks}
          hint="Terdeteksi dari file"
          tone="violet"
        />
        <StatCard
          icon={Users}
          label="Pesan (filter aktif)"
          value={stats.shown}
          hint={`dari ${stats.total} di bulan ini`}
          tone="slate"
        />
        <StatCard
          icon={Wallet}
          label="Total tagihan"
          value={formatRupiah(stats.totalShown)}
          hint={`total bulan ini ${formatRupiah(stats.totalAll)}`}
          tone="emerald"
        />
        <StatCard
          icon={BadgeCheck}
          label="Sudah bayar"
          value={stats.paid}
          hint="Bulan terpilih"
          tone="blue"
        />
        <StatCard
          icon={ClipboardCheck}
          label="Belum bayar"
          value={stats.unpaid}
          hint={`${stats.overdue} jatuh tempo · ${stats.untagged} belum ditagih${
            stats.contacted ? ` · ${stats.contacted} sudah ditagih` : ''
          }`}
          tone="amber"
        />
      </section>

      <ProgressBar
        paid={stats.paid}
        contacted={stats.contacted}
        remaining={stats.untagged}
        total={stats.total}
      />
    </>
  )
}
