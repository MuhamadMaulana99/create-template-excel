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
import {
  formatContactHistory,
  formatContactSummary,
  normalizeContactLog,
  normalizePhone,
  statusLabel,
} from '../lib/billing.js'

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

function Detail({ icon: Icon, label, value, children }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-400">
        {Icon && <Icon size={12} />}
        {label}
      </div>
      <div className="mt-1 truncate text-sm font-medium text-slate-700">{children ?? value ?? '-'}</div>
    </div>
  )
}

export default function ClientCard({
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
}) {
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
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-100">
              KET: {client.ket}
            </span>
          )}
          {needFollowUp && (
            <span
              title={contactHistory || undefined}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200"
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
        <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          <PencilLine size={12} /> Nama klien
        </label>
        <input
          value={name}
          onChange={(event) => onPatch({ name: event.target.value })}
          placeholder="Nama klien"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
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

      <div className="mt-4 flex items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Sapaan</span>
        <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
          {['Bapak', 'Ibu', 'Bapak/Ibu'].map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => onPatch({ greeting: option })}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                greeting === option ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
        {hasOverride && (
          <button
            type="button"
            onClick={onReset}
            className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-red-600"
          >
            <RotateCcw size={12} /> Reset
          </button>
        )}
      </div>

      <div className="mt-4 flex-1">
        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Preview pesan <span className="font-normal normal-case text-slate-400">· bisa diedit manual</span>
        </label>
        <textarea
          value={message}
          onChange={(event) => onPatch({ message: event.target.value })}
          spellCheck={false}
          className="h-64 w-full resize-y rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-[12.5px] leading-6 text-slate-700 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={onCopy}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition active:scale-[0.98] ${
            flash ? 'bg-emerald-600' : 'bg-slate-900 hover:bg-slate-700'
          }`}
        >
          {flash ? <Check size={16} /> : <Clipboard size={16} />}
          {flash ? 'Tersalin!' : 'Copy Pesan'}
        </button>
        <a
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
            onWhatsApp()
          }}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            waUrl
              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100'
              : 'cursor-not-allowed bg-slate-100 text-slate-400'
          }`}
        >
          <MessageCircle size={16} /> WhatsApp
        </a>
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
    </article>
  )
}
