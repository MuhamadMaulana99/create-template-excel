import { Check, CheckCircle2, Clipboard, MessageCircle } from 'lucide-react'
import {
  formatContactHistory,
  formatContactSummary,
  formatRupiah,
  normalizePhone,
  normalizeContactLog,
  statusLabel,
} from '../lib/billing.js'

const STATUS_STYLES = {
  overdue: 'bg-red-50 text-red-700 ring-red-200',
  upcoming: 'bg-blue-50 text-blue-700 ring-blue-200',
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
}

const TH = 'whitespace-nowrap px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500'
const TD = 'whitespace-nowrap px-3 py-2.5 text-slate-700'

export default function CompactTable({ clients, copied, flashId, onCopy, onWhatsApp, onManual }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="min-w-[1040px] w-full border-collapse text-sm">
        <thead className="sticky top-0 z-10 bg-slate-50">
          <tr className="border-b border-slate-200">
            <th className={TH}>No</th>
            <th className={TH}>SPK</th>
            <th className={TH}>Nama / Instansi</th>
            <th className={TH}>Bagian</th>
            <th className={TH}>No HP</th>
            <th className={TH}>Jatuh tempo</th>
            <th className={`${TH} text-right`}>Nominal</th>
            <th className={TH}>Status</th>
            <th className={TH}>Riwayat tagih</th>
            <th className={`${TH} text-right`}>Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {clients.map((client, index) => {
            const name = client.override?.name ?? client.displayName
            const phone = normalizePhone(client.phone)
            const log = normalizeContactLog(client.contactLog)
            const contactSummary = formatContactSummary(log)
            const contactHistory = formatContactHistory(log)
            const isCopied = flashId === client.id || copied?.has(client.id)

            return (
              <tr key={client.id} className="transition hover:bg-slate-50/70">
                <td className={TD}>
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                    {index + 1}
                  </span>
                </td>
                <td className={`${TD} font-mono text-xs font-semibold text-violet-700`}>{client.spk || '-'}</td>
                <td className={TD}>
                  <div className="max-w-[220px] truncate font-semibold text-slate-800" title={name}>
                    {name}
                  </div>
                  <div className="max-w-[220px] truncate text-[11px] text-slate-400">{client.blockLabel}</div>
                </td>
                <td className={TD}>{client.bagian || '-'}</td>
                <td className={TD}>{client.phone || '-'}</td>
                <td className={TD}>{client.dueDateText}</td>
                <td className={`${TD} text-right font-semibold`}>{formatRupiah(client.amount)}</td>
                <td className={TD}>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${
                        STATUS_STYLES[client.status]
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                      {statusLabel(client.status)}
                    </span>
                    {log && !client.isPaid && (
                      <span
                        title={contactHistory || undefined}
                        className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200"
                      >
                        {log.count}× ditagih
                      </span>
                    )}
                  </div>
                </td>
                <td className={`${TD} text-xs text-slate-500`}>
                  <span className="block max-w-[230px] truncate" title={contactHistory || undefined}>
                    {contactSummary || '-'}
                  </span>
                </td>
                <td className={`${TD} text-right`}>
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      title="Salin pesan"
                      onClick={() => onCopy(client.message, client.id)}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ring-1 transition ${
                        isCopied
                          ? 'bg-emerald-600 text-white ring-emerald-600'
                          : 'bg-white text-slate-500 ring-slate-200 hover:bg-slate-50 hover:text-slate-800'
                      }`}
                    >
                      {isCopied ? <Check size={14} /> : <Clipboard size={14} />}
                    </button>
                    <button
                      type="button"
                      title={phone ? 'Buka WhatsApp' : 'No HP tidak tersedia'}
                      disabled={!phone}
                      onClick={() => onWhatsApp(client)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 disabled:ring-slate-200"
                    >
                      <MessageCircle size={14} />
                    </button>
                    <button
                      type="button"
                      title="Tandai sudah ditagih (manual)"
                      disabled={client.isPaid}
                      onClick={() => onManual(client)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-amber-600 ring-1 ring-amber-200 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 disabled:ring-slate-200"
                    >
                      <CheckCircle2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
