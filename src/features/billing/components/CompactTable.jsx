import { memo } from 'react'
import IconButton from '@mui/material/IconButton'
import { BadgeCheck, Check, CheckCircle2, Clipboard, MessageCircle, Undo2 } from 'lucide-react'
import { formatContactHistory, formatContactSummary, normalizeContactLog } from '../lib/contactLog.js'
import { formatRupiah, normalizePhone } from '../lib/format.js'
import { statusLabel } from '../lib/clients.js'

const STATUS_STYLES = {
  overdue: 'bg-red-50 text-red-700 ring-red-200',
  upcoming: 'bg-blue-50 text-blue-700 ring-blue-200',
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
}

const TH = 'whitespace-nowrap px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500'
const TD = 'whitespace-nowrap px-3 py-2.5 text-slate-700'

const COPY_ICON_IDLE_SX = {
  borderRadius: '0.5rem',
  border: '1px solid #e2e8f0',
  backgroundColor: '#ffffff',
  color: '#64748b',
  '&:hover': { backgroundColor: '#f8fafc', color: '#1e293b' },
}

const COPY_ICON_DONE_SX = {
  borderRadius: '0.5rem',
  border: '1px solid #059669',
  backgroundColor: '#059669',
  color: '#ffffff',
  '&:hover': { backgroundColor: '#047857', color: '#ffffff' },
}

const WA_ICON_SX = {
  borderRadius: '0.5rem',
  border: '1px solid #a7f3d0',
  backgroundColor: '#ecfdf5',
  color: '#047857',
  '&:hover': { backgroundColor: '#d1fae5' },
  '&.Mui-disabled': {
    borderColor: '#e2e8f0',
    backgroundColor: '#f1f5f9',
    color: '#94a3b8',
  },
}

const MANUAL_ICON_SX = {
  borderRadius: '0.5rem',
  border: '1px solid #fde68a',
  backgroundColor: '#ffffff',
  color: '#d97706',
  '&:hover': { backgroundColor: '#fffbeb' },
  '&.Mui-disabled': {
    borderColor: '#e2e8f0',
    backgroundColor: '#f1f5f9',
    color: '#94a3b8',
  },
}

const CONTACT_UNDO_ICON_SX = {
  borderRadius: '0.5rem',
  border: '1px solid #fde68a',
  backgroundColor: '#fffbeb',
  color: '#b45309',
  '&:hover': { backgroundColor: '#fef3c7' },
}

const PAYMENT_ICON_SX = {
  borderRadius: '0.5rem',
  border: '1px solid #a7f3d0',
  backgroundColor: '#ecfdf5',
  color: '#047857',
  '&:hover': { backgroundColor: '#d1fae5' },
}

const PAYMENT_UNDO_ICON_SX = {
  borderRadius: '0.5rem',
  border: '1px solid #fecaca',
  backgroundColor: '#fef2f2',
  color: '#b91c1c',
  '&:hover': { backgroundColor: '#fee2e2' },
}

const CompactTable = memo(function CompactTable({
  clients,
  copied,
  flashId,
  onCopy,
  onWhatsApp,
  onToggleContact,
  onTogglePaid,
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="min-w-[1120px] w-full border-collapse text-sm">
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
                    <IconButton
                      type="button"
                      size="small"
                      title="Salin pesan"
                      onClick={() => onCopy(client.message, client.id)}
                      sx={isCopied ? COPY_ICON_DONE_SX : COPY_ICON_IDLE_SX}
                    >
                      {isCopied ? <Check size={14} /> : <Clipboard size={14} />}
                    </IconButton>
                    <IconButton
                      type="button"
                      size="small"
                      title={phone ? 'Buka WhatsApp' : 'No HP tidak tersedia'}
                      disabled={!phone}
                      onClick={() => onWhatsApp(client)}
                      sx={WA_ICON_SX}
                    >
                      <MessageCircle size={14} />
                    </IconButton>
                    <IconButton
                      type="button"
                      size="small"
                      title={client.isContacted ? 'Kembalikan ke belum ditagih' : 'Tandai sudah ditagih (manual)'}
                      disabled={client.isPaid}
                      onClick={() => onToggleContact(client)}
                      sx={client.isContacted ? CONTACT_UNDO_ICON_SX : MANUAL_ICON_SX}
                    >
                      {client.isContacted ? <Undo2 size={14} /> : <CheckCircle2 size={14} />}
                    </IconButton>
                    <IconButton
                      type="button"
                      size="small"
                      title={client.isPaid ? 'Kembalikan ke belum bayar' : 'Tandai sudah bayar'}
                      onClick={() => onTogglePaid(client)}
                      sx={client.isPaid ? PAYMENT_UNDO_ICON_SX : PAYMENT_ICON_SX}
                    >
                      {client.isPaid ? <Undo2 size={14} /> : <BadgeCheck size={14} />}
                    </IconButton>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
})

export default CompactTable
