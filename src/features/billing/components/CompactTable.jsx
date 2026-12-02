import { memo, useState } from 'react'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import {
  BadgeCheck,
  Check,
  CheckCircle2,
  Clipboard,
  MessageCircle,
  MoreVertical,
  Undo2,
} from 'lucide-react'
import { formatContactHistory, formatContactSummary, normalizeContactLog } from '../lib/contactLog.js'
import { formatRupiah, normalizePhone } from '../lib/format.js'
import { statusLabel } from '../lib/clients.js'

const STATUS_STYLES = {
  overdue: 'bg-red-50 text-red-700 ring-red-200',
  upcoming: 'bg-blue-50 text-blue-700 ring-blue-200',
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
}

const TH = 'whitespace-nowrap px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500'
const TD = 'whitespace-nowrap px-3 py-2.5 text-slate-700'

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

const MORE_ICON_SX = {
  borderRadius: '0.5rem',
  border: '1px solid #e2e8f0',
  backgroundColor: '#ffffff',
  color: '#64748b',
  '&:hover': { backgroundColor: '#f8fafc', color: '#334155' },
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
  const [menuAnchor, setMenuAnchor] = useState(null)
  const [menuClient, setMenuClient] = useState(null)

  const openMenu = (event, client) => {
    setMenuAnchor(event.currentTarget)
    setMenuClient(client)
  }

  const closeMenu = () => {
    setMenuAnchor(null)
    setMenuClient(null)
  }

  const runAction = (action) => {
    if (!menuClient) return
    const client = menuClient
    closeMenu()
    action(client)
  }

  return (
    <>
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
                    <div className="max-w-[220px] truncate text-xs text-slate-500">{client.blockLabel}</div>
                  </td>
                  <td className={TD}>{client.bagian || '-'}</td>
                  <td className={TD}>{client.phone || '-'}</td>
                  <td className={TD}>{client.dueDateText}</td>
                  <td className={`${TD} text-right font-semibold`}>{formatRupiah(client.amount)}</td>
                  <td className={TD}>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${
                          STATUS_STYLES[client.status]
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                        {statusLabel(client.status)}
                      </span>
                      {log && !client.isPaid && (
                        <span
                          title={contactHistory || undefined}
                          className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200"
                        >
                          {log.count}× ditagih
                        </span>
                      )}
                      {isCopied && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                          <Check size={11} /> Tersalin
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
                        title={phone ? 'Buka WhatsApp' : 'No HP tidak tersedia'}
                        disabled={!phone}
                        onClick={() => onWhatsApp(client)}
                        sx={WA_ICON_SX}
                      >
                        <MessageCircle size={15} />
                      </IconButton>
                      <IconButton
                        type="button"
                        size="small"
                        title="Aksi lainnya"
                        onClick={(event) => openMenu(event, client)}
                        sx={MORE_ICON_SX}
                      >
                        <MoreVertical size={16} />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={closeMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 230, borderRadius: '0.75rem' } } }}
      >
        <MenuItem onClick={() => runAction((client) => onCopy(client.message, client.id))}>
          <Clipboard size={14} className="mr-2" />
          {menuClient && (flashId === menuClient.id || copied?.has(menuClient.id)) ? 'Tersalin!' : 'Salin pesan'}
        </MenuItem>
        <MenuItem
          disabled={!menuClient || menuClient.isPaid}
          onClick={() => runAction(onToggleContact)}
        >
          {menuClient?.isContacted ? (
            <Undo2 size={14} className="mr-2" />
          ) : (
            <CheckCircle2 size={14} className="mr-2" />
          )}
          {menuClient?.isContacted ? 'Kembalikan ke belum ditagih' : 'Tandai sudah ditagih'}
        </MenuItem>
        <MenuItem onClick={() => runAction(onTogglePaid)}>
          {menuClient?.isPaid ? <Undo2 size={14} className="mr-2" /> : <BadgeCheck size={14} className="mr-2" />}
          {menuClient?.isPaid ? 'Kembalikan ke belum bayar' : 'Tandai sudah bayar'}
        </MenuItem>
      </Menu>
    </>
  )
})

export default CompactTable
