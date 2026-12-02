import { memo, useState } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clipboard,
  MessageCircle,
  PencilLine,
  RotateCcw,
  Wallet,
} from 'lucide-react'
import { formatContactHistory, formatContactSummary, normalizeContactLog } from '../lib/contactLog.js'
import { normalizePhone } from '../lib/format.js'
import { statusLabel } from '../lib/clients.js'

const STATUS_STYLES = {
  overdue: 'bg-red-50 text-red-700 ring-red-200',
  upcoming: 'bg-blue-50 text-blue-700 ring-blue-200',
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
}

const STATUS_DOT = {
  overdue: 'bg-red-500',
  upcoming: 'bg-blue-500',
  paid: 'bg-emerald-500',
}

const NAME_FIELD_SX = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '0.75rem',
    backgroundColor: '#f8fafc',
    '&:hover': { backgroundColor: '#ffffff' },
    '&.Mui-focused': { backgroundColor: '#ffffff' },
  },
  '& .MuiInputBase-input': { fontWeight: 600, color: '#1e293b' },
}

const MESSAGE_FIELD_SX = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '0.75rem',
    backgroundColor: 'rgba(248,250,252,0.8)',
    alignItems: 'flex-start',
    '&:hover': { backgroundColor: '#ffffff' },
    '&.Mui-focused': { backgroundColor: '#ffffff' },
  },
  '& .MuiInputBase-input': {
    fontSize: '12.5px',
    lineHeight: '24px',
    color: '#334155',
    resize: 'vertical',
  },
}

const COPY_BUTTON_BASE_SX = {
  flex: 1,
  py: 1.25,
  color: '#ffffff',
  '&:active': { transform: 'scale(0.98)' },
}

const COPY_BUTTON_IDLE_SX = {
  ...COPY_BUTTON_BASE_SX,
  backgroundColor: '#0f172a',
  '&:hover': { backgroundColor: '#334155' },
}

const COPY_BUTTON_DONE_SX = {
  ...COPY_BUTTON_BASE_SX,
  backgroundColor: '#059669',
  '&:hover': { backgroundColor: '#047857' },
}

const WA_BUTTON_SX = {
  py: 1.25,
  backgroundColor: '#ecfdf5',
  borderColor: '#a7f3d0',
  color: '#047857',
  '&:hover': { backgroundColor: '#d1fae5' },
}

const WA_DISABLED_SX = {
  py: 1.25,
  cursor: 'not-allowed',
  backgroundColor: '#f1f5f9',
  borderColor: '#f1f5f9',
  color: '#94a3b8',
  pointerEvents: 'none',
}

const RESET_BUTTON_SX = {
  ml: 'auto',
  minWidth: 0,
  color: '#94a3b8',
  '&:hover': { color: '#dc2626' },
}

const STATUS_ACTION_SX = { fontSize: '0.75rem' }

function Detail({ icon: Icon, label, value, children }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
        {Icon && <Icon size={12} />}
        {label}
      </div>
      <div className="mt-1 truncate text-sm font-medium text-slate-700">{children ?? value ?? '-'}</div>
    </div>
  )
}

const ClientCard = memo(function ClientCard({
  client,
  message,
  override,
  copied,
  contactLog,
  flash,
  index,
  onPatch,
  onCopy,
  onWhatsApp,
  onReset,
  onToggleContact,
  onTogglePaid,
}) {
  const [messageOpen, setMessageOpen] = useState(false)
  const name = override?.name ?? client.displayName
  const greeting = override?.greeting ?? client.greeting
  const hasOverride = Boolean(override && Object.keys(override).length)
  const phone = normalizePhone(client.phone)
  const waUrl = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}` : null
  const log = normalizeContactLog(contactLog)
  const needFollowUp = Boolean(log) && !client.isPaid
  const contactSummary = formatContactSummary(log)
  const contactHistory = formatContactHistory(log)

  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            title={`Index data ke-${index + 1}${
              client.number || client.row ? ` · No. Excel ${client.number || client.row}` : ''
            }`}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600"
          >
            {index + 1}
          </span>
          {client.spk && (
            <span className="rounded-lg bg-violet-50 px-2.5 py-1 font-mono text-xs font-semibold text-violet-700 ring-1 ring-violet-100">
              {client.spk}
            </span>
          )}
          <span className="max-w-[220px] truncate rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
            {client.blockLabel}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {client.ket && (
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-100">
              KET: {client.ket}
            </span>
          )}
          {needFollowUp && (
            <span
              title={contactHistory || undefined}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200"
            >
              <CheckCircle2 size={12} /> Sudah Ditagih{log.count > 1 ? ` ${log.count}×` : ''}
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${STATUS_STYLES[client.status]}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[client.status]}`} />
            {statusLabel(client.status)}
          </span>
        </div>
      </div>

      <div className="mt-4">
        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <PencilLine size={12} /> Nama klien
        </label>
        <TextField
          value={name}
          onChange={(event) => onPatch(client.id, { name: event.target.value })}
          placeholder="Nama klien"
          slotProps={{ htmlInput: { 'aria-label': 'Nama klien' } }}
          sx={NAME_FIELD_SX}
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-slate-50/70 p-3.5">
        <Detail label="Bagian" value={client.bagian || '-'} />
        <Detail label="No HP" value={client.phone || '-'} />
        <Detail label="No. Excel" value={client.number || client.row || '-'} />
        <Detail label="Angsuran ke-" value={client.nth} />
        <Detail label="Nominal" value={client.amountText} />
        <Detail icon={CalendarDays} label="Jatuh tempo" value={client.dueDateText} />
        <Detail icon={Wallet} label="Tgl bayar (Excel)" value={client.dueRaw || '-'} />
        {client.isPaid && (
          <div className="col-span-2 border-t border-slate-200 pt-3">
            <Detail label="Keterangan bayar" value={client.ket}>
              <span className="text-emerald-700">{client.ket}</span>
            </Detail>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {!client.isPaid && (
          <Button
            type="button"
            size="small"
            variant="outlined"
            color={client.isContacted ? 'warning' : 'success'}
            onClick={() => onToggleContact(client)}
            startIcon={client.isContacted ? <RotateCcw size={13} /> : <CheckCircle2 size={13} />}
            sx={STATUS_ACTION_SX}
          >
            {client.isContacted ? 'Batalkan tagih' : 'Tandai ditagih'}
          </Button>
        )}
        <Button
          type="button"
          size="small"
          variant="outlined"
          color={client.isPaid ? 'warning' : 'success'}
          onClick={() => onTogglePaid(client)}
          startIcon={client.isPaid ? <RotateCcw size={13} /> : <Wallet size={13} />}
          sx={STATUS_ACTION_SX}
        >
          {client.isPaid ? 'Kembalikan ke belum bayar' : 'Tandai sudah bayar'}
        </Button>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <span className="text-xs font-semibold text-slate-500">Sapaan</span>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={greeting}
          onChange={(event, value) => {
            if (value) onPatch(client.id, { greeting: value })
          }}
        >
          {['Bapak', 'Ibu', 'Bapak/Ibu'].map((option) => (
            <ToggleButton key={option} value={option}>
              {option}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        {hasOverride && (
          <Button
            type="button"
            size="small"
            onClick={() => onReset(client.id)}
            startIcon={<RotateCcw size={12} />}
            sx={RESET_BUTTON_SX}
          >
            Reset
          </Button>
        )}
      </div>

      <div className="mt-4 flex-1">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-500">Preview pesan</span>
          <Button
            type="button"
            size="small"
            variant="text"
            onClick={() => setMessageOpen(true)}
            startIcon={<PencilLine size={13} />}
            sx={{ minWidth: 0, color: '#047857', fontSize: '0.75rem' }}
          >
            Edit
          </Button>
        </div>
        <button
          type="button"
          onClick={() => setMessageOpen(true)}
          className="block w-full rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-left transition hover:border-emerald-300 hover:bg-white"
        >
          <span className="block max-h-24 overflow-hidden whitespace-pre-line text-[12.5px] leading-6 text-slate-600">
            {message || 'Belum ada pesan.'}
          </span>
          <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
            <PencilLine size={12} /> Klik untuk edit pesan
          </span>
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        <Button
          type="button"
          variant="contained"
          onClick={() => onCopy(message, client.id)}
          startIcon={flash ? <Check size={16} /> : <Clipboard size={16} />}
          sx={flash ? COPY_BUTTON_DONE_SX : COPY_BUTTON_IDLE_SX}
        >
          {flash ? 'Tersalin!' : 'Copy Pesan'}
        </Button>
        <Button
          component="a"
          href={waUrl || undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={!waUrl}
          title={waUrl ? `Buka WhatsApp ${name}` : 'No HP tidak tersedia'}
          onClick={(event) => {
            if (!waUrl) {
              event.preventDefault()
              return
            }
            // Klik biasa (bukan ctrl/shift/middle-click) ditangani sendiri supaya
            // penandaan tersimpan sebelum kartu hilang dari daftar.
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            onWhatsApp(client)
          }}
          variant="outlined"
          color="success"
          startIcon={<MessageCircle size={16} />}
          sx={waUrl ? WA_BUTTON_SX : WA_DISABLED_SX}
        >
          WhatsApp
        </Button>
        {(copied || needFollowUp) && (
          <span
            className={`inline-flex w-full items-center justify-center gap-1.5 text-xs font-medium ${
              needFollowUp ? 'text-amber-600' : 'text-emerald-600'
            }`}
          >
            <CheckCircle2 size={14} /> {needFollowUp ? contactSummary : 'Sudah Dicopy'}
          </span>
        )}
      </div>

      <Dialog open={messageOpen} onClose={() => setMessageOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontSize: '1rem', fontWeight: 700 }}>Preview & edit pesan</DialogTitle>
        <DialogContent dividers>
          <p className="mb-2 text-xs text-slate-500">{name}</p>
          <TextField
            value={message}
            onChange={(event) => onPatch(client.id, { message: event.target.value })}
            spellCheck={false}
            multiline
            minRows={12}
            fullWidth
            slotProps={{ htmlInput: { 'aria-label': 'Preview pesan' } }}
            sx={MESSAGE_FIELD_SX}
          />
        </DialogContent>
        <DialogActions>
          <Button
            type="button"
            color="inherit"
            onClick={() => onCopy(message, client.id)}
            startIcon={<Clipboard size={15} />}
          >
            Salin
          </Button>
          <Button type="button" variant="contained" onClick={() => setMessageOpen(false)}>
            Selesai
          </Button>
        </DialogActions>
      </Dialog>
    </article>
  )
})

export default ClientCard
