import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  Clock3,
  FileSpreadsheet,
  Glasses,
  Info,
  Landmark,
  LayoutGrid,
  List,
  Radio,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react'
import Dropzone from './components/Dropzone.jsx'
import ClientCard from './components/ClientCard.jsx'
import CompactTable from './components/CompactTable.jsx'
import ProgressBar from './components/ProgressBar.jsx'
import { MONTH_INDEX, parseExcelFile } from './lib/excel.js'
import {
  DEFAULT_BANK_TEXT,
  MAX_CONTACT_HISTORY,
  buildClients,
  formatRupiah,
  normalizeContactLog,
  normalizePhone,
  resolveMessage,
  todayInputValue,
} from './lib/billing.js'

const currentMonthName = () => Object.keys(MONTH_INDEX).find((name) => MONTH_INDEX[name] === new Date().getMonth())

const CONTACTED_STORAGE_KEY = 'optik-ready-contacted-v2'
const LEGACY_CONTACTED_STORAGE_KEY = 'optik-ready-contacted-v1'
const VIEW_STORAGE_KEY = 'optik-ready-view-mode'

function readViewMode() {
  if (typeof window === 'undefined') return 'cards'
  try {
    return window.localStorage.getItem(VIEW_STORAGE_KEY) === 'table' ? 'table' : 'cards'
  } catch {
    return 'cards'
  }
}

function readContactedMap() {
  if (typeof window === 'undefined') return {}
  try {
    const readStorage = (key) => {
      const raw = window.localStorage.getItem(key)
      if (raw === null) return { exists: false, value: {} }
      try {
        const value = JSON.parse(raw)
        return {
          exists: true,
          value: value && typeof value === 'object' && !Array.isArray(value) ? value : {},
        }
      } catch {
        return { exists: true, value: {} }
      }
    }
    const stored = readStorage(CONTACTED_STORAGE_KEY)
    const legacy = stored.exists ? null : readStorage(LEGACY_CONTACTED_STORAGE_KEY)
    const source = stored.exists ? stored.value : legacy.value
    const next = {}
    Object.entries(source).forEach(([key, value]) => {
      const log = normalizeContactLog(value)
      if (log) next[key] = log
    })
    return next
  } catch {
    return {}
  }
}

/** Status "sudah ditagih" dibedakan per file + bulan + tahun + klien. */
const contactScope = (fileName, monthName, year) =>
  [fileName, monthName, year].map((value) => encodeURIComponent(String(value))).join('|')

const contactKey = (fileName, monthName, year, id) =>
  `${contactScope(fileName, monthName, year)}|${encodeURIComponent(String(id))}`

function toDateInput(date) {
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function StatCard({ icon: Icon, label, value, hint, tone }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-600',
    emerald: 'bg-emerald-100 text-emerald-700',
    blue: 'bg-blue-100 text-blue-700',
    amber: 'bg-amber-100 text-amber-700',
    violet: 'bg-violet-100 text-violet-700',
  }
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-slate-900">{value}</p>
          {hint && <p className="mt-1 truncate text-xs text-slate-500">{hint}</p>}
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon size={19} />
        </span>
      </div>
    </div>
  )
}

function Field({ label, icon: Icon, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        {Icon && <Icon size={13} />}
        {label}
      </span>
      {children}
    </label>
  )
}

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100'

function fallbackCopy(text) {
  const area = document.createElement('textarea')
  area.value = text
  area.style.position = 'fixed'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  const ok = document.execCommand('copy')
  document.body.removeChild(area)
  if (!ok) throw new Error('Browser menolak aksi salin.')
}

export default function App() {
  const [parsed, setParsed] = useState(null)
  const [fileName, setFileName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [blockId, setBlockId] = useState('all')
  const [monthName, setMonthName] = useState(currentMonthName() || '')
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [realtime, setRealtime] = useState(true)
  const [manualDate, setManualDate] = useState(todayInputValue())
  const [now, setNow] = useState(() => new Date())
  const [fallbackDay, setFallbackDay] = useState('14')
  const [greetingMode, setGreetingMode] = useState('auto')
  const [onlyUnpaid, setOnlyUnpaid] = useState(true)
  const [query, setQuery] = useState('')
  const [bankText, setBankText] = useState(DEFAULT_BANK_TEXT)
  const [showBank, setShowBank] = useState(false)
  const [viewMode, setViewMode] = useState(readViewMode)

  const [overrides, setOverrides] = useState({})
  const [copied, setCopied] = useState(() => new Set())
  const [contactedMap, setContactedMap] = useState(readContactedMap)
  const [undoContact, setUndoContact] = useState(null)
  const [flashId, setFlashId] = useState(null)
  const flashTimer = useRef(null)
  const undoTimer = useRef(null)
  const previousDate = useRef(null)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(
    () => () => {
      clearTimeout(flashTimer.current)
      clearTimeout(undoTimer.current)
    },
    [],
  )

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(CONTACTED_STORAGE_KEY, JSON.stringify(contactedMap))
    } catch {
      // localStorage bisa diblokir; status tetap berlaku selama halaman dibuka.
    }
  }, [contactedMap])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, viewMode)
    } catch {
      // Abaikan jika penyimpanan tampilan tidak tersedia.
    }
  }, [viewMode])

  const referenceDate = realtime ? toDateInput(now) : manualDate

  const handleFile = async (file) => {
    if (!/\.(xlsx|xls)$/i.test(file.name)) {
      setError('Format file tidak didukung. Gunakan file .xlsx atau .xls.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const result = await parseExcelFile(file)
      setParsed(result)
      setFileName(file.name)
      setBlockId('all')
      setMonthName(
        result.months.some((month) => month.name === currentMonthName())
          ? currentMonthName()
          : result.months[result.months.length - 1].name,
      )
      setOverrides({})
      setCopied(new Set())
      setQuery('')
      setFlashId(null)
      setUndoContact(null)
      clearTimeout(undoTimer.current)
      setRealtime(true)
      setManualDate(todayInputValue())
      setNow(new Date())
      previousDate.current = toDateInput(new Date())
    } catch (err) {
      setError(err?.message || 'Gagal memparse file Excel.')
    } finally {
      setLoading(false)
    }
  }

  /** Perubahan yang memengaruhi isi pesan membuat salinan lama tidak relevan. */
  const resetGenerated = () => {
    setOverrides((previous) => {
      const next = {}
      Object.entries(previous).forEach(([id, value]) => {
        const { message, ...rest } = value
        if (Object.keys(rest).length) next[id] = rest
      })
      return next
    })
    setCopied(new Set())
    setFlashId(null)
  }

  useEffect(() => {
    if (previousDate.current == null) {
      previousDate.current = referenceDate
      return
    }
    if (previousDate.current !== referenceDate) {
      previousDate.current = referenceDate
      resetGenerated()
    }
  }, [referenceDate])

  const scopedParsed = useMemo(() => {
    if (!parsed) return null
    return {
      ...parsed,
      clients: parsed.clients.filter((client) => blockId === 'all' || client.blockId === blockId),
    }
  }, [parsed, blockId])

  const baseClients = useMemo(
    () =>
      buildClients(scopedParsed, {
        monthName,
        year,
        referenceDate,
        fallbackDay: Number(fallbackDay) || 14,
        bankText,
      }),
    [scopedParsed, monthName, year, referenceDate, fallbackDay, bankText],
  )

  const clients = useMemo(
    () =>
      baseClients.map((client) => {
        const override = overrides[client.id]
        const greeting = override?.greeting ?? (greetingMode === 'auto' ? client.greeting : greetingMode)
        const contactLog = normalizeContactLog(contactedMap[contactKey(fileName, monthName, year, client.id)])
        return {
          ...client,
          greeting,
          override,
          contactLog,
          isContacted: Boolean(contactLog),
          message: resolveMessage(client, { ...override, greeting }, bankText),
        }
      }),
    [baseClients, overrides, bankText, greetingMode, contactedMap, fileName, monthName, year],
  )

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return clients.filter((client) => {
      if (onlyUnpaid && (client.isPaid || client.isContacted)) return false
      if (!needle) return true
      return [
        client.displayName,
        client.override?.name,
        client.nameRaw,
        client.spk,
        client.bagian,
        client.blockLabel,
        client.instansi,
        client.phone,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle))
    })
  }, [clients, onlyUnpaid, query])

  const stats = useMemo(() => {
    const paid = clients.filter((client) => client.isPaid).length
    const contacted = clients.filter((client) => client.isContacted && !client.isPaid).length
    const overdue = clients.filter((client) => client.status === 'overdue' && !client.isContacted).length
    return {
      blocks: parsed?.blocks.length || 0,
      shown: filtered.length,
      totalShown: filtered.reduce((sum, client) => sum + client.amount, 0),
      totalAll: clients.reduce((sum, client) => sum + client.amount, 0),
      total: clients.length,
      paid,
      contacted,
      unpaid: clients.length - paid - contacted,
      overdue,
    }
  }, [filtered, clients, parsed])

  const patchClient = (id, patch) => {
    setOverrides((previous) => ({ ...previous, [id]: { ...previous[id], ...patch } }))
    setCopied((previous) => {
      if (!previous.has(id)) return previous
      const next = new Set(previous)
      next.delete(id)
      return next
    })
  }

  /** Dicatat saat WA dibuka atau penandaan manual; kartu keluar dari filter "belum bayar". */
  const markContacted = (id, via = 'whatsapp', label = '') => {
    const key = contactKey(fileName, monthName, year, id)
    const previousLog = normalizeContactLog(contactedMap[key])
    const at = new Date().toISOString()
    const nextLog = {
      count: (previousLog?.count || 0) + 1,
      lastAt: at,
      via,
      history: [...(previousLog?.history || []), { at, via }].slice(-MAX_CONTACT_HISTORY),
    }
    setContactedMap((previous) => ({ ...previous, [key]: nextLog }))
    setUndoContact({ key, previousLog, label })
    clearTimeout(undoTimer.current)
    undoTimer.current = setTimeout(() => setUndoContact(null), 6000)
  }

  const undoMarkContacted = () => {
    if (!undoContact) return
    setContactedMap((previous) => {
      const next = { ...previous }
      if (undoContact.previousLog) next[undoContact.key] = undoContact.previousLog
      else delete next[undoContact.key]
      return next
    })
    setUndoContact(null)
    clearTimeout(undoTimer.current)
  }

  const openWhatsApp = (client) => {
    const phone = normalizePhone(client.phone)
    if (!phone) return
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(client.message)}`
    window.open(url, '_blank', 'noopener,noreferrer')
    markContacted(client.id, 'whatsapp', client.override?.name || client.displayName)
  }

  const markManual = (client) => {
    markContacted(client.id, 'manual', client.override?.name || client.displayName)
  }

  const resetContacted = () => {
    const prefix = `${contactScope(fileName, monthName, year)}|`
    setContactedMap((previous) => {
      const next = { ...previous }
      Object.keys(next).forEach((key) => {
        if (key.startsWith(prefix)) delete next[key]
      })
      return next
    })
    setUndoContact(null)
    clearTimeout(undoTimer.current)
  }

  const copyText = async (text, id) => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text)
      else fallbackCopy(text)
      setCopied((previous) => new Set(previous).add(id))
      setFlashId(id)
      clearTimeout(flashTimer.current)
      flashTimer.current = setTimeout(() => setFlashId(null), 2200)
    } catch (err) {
      setError('Gagal menyalin teks. Coba pilih dan salin manual dari kolom preview.')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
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
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span className="flex-1">{error}</span>
            <button type="button" onClick={() => setError('')} className="font-semibold hover:underline">
              Tutup
            </button>
          </div>
        )}

        {!parsed ? (
          <section className="mx-auto max-w-3xl space-y-5 pt-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Unggah laporan pemesanan kacamata
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-sm text-slate-500">
                Beberapa blok / instansi dalam satu sheet dapat diproses sekaligus. Status jatuh tempo
                dihitung terhadap tanggal hari ini secara langsung.
              </p>
            </div>
            <Dropzone onFile={handleFile} />
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ['01', 'Upload Excel', 'Multi-blok, header bertingkat, dan kolom bulan dinamis.'],
                ['02', 'Atur Tagihan', 'Pilih instansi, bulan, tahun, dan filter klien.'],
                ['03', 'Salin / Kirim', 'Edit sapaan & pesan, lalu salin atau buka WhatsApp.'],
              ].map(([step, title, description]) => (
                <div key={step} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <span className="text-xs font-bold text-emerald-600">{step}</span>
                  <p className="mt-1 text-sm font-semibold text-slate-800">{title}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <>
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <FileSpreadsheet size={20} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{fileName}</p>
                    <p className="text-xs text-slate-500">
                      Sheet “{parsed.sheetName}” · {parsed.blocks.length} blok · {parsed.clients.length} baris data ·{' '}
                      {parsed.months.length} kolom bulan
                    </p>
                  </div>
                </div>
                <Dropzone onFile={handleFile} compact />
              </div>

              <details className="group rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-500">
                <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-slate-600">
                  <Info size={14} /> Info kop per blok / instansi
                  <ChevronDown size={14} className="ml-auto transition group-open:rotate-180" />
                </summary>
                <div className="mt-2 space-y-3 border-t border-slate-100 pt-2">
                  {parsed.blocks.map((block) => (
                    <div key={block.id}>
                      <p className="font-semibold text-slate-700">{block.label}</p>
                      {block.headerInfo.length ? (
                        block.headerInfo.map((line, index) => <p key={index}>{line}</p>)
                      ) : (
                        <p className="italic text-slate-400">Tidak ada kop laporan.</p>
                      )}
                    </div>
                  ))}
                </div>
              </details>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal size={17} className="text-emerald-600" />
                    <h2 className="text-sm font-bold text-slate-800">Kontrol tagihan</h2>
                  </div>
                  <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Clock3 size={13} />
                    {realtime
                      ? `Status realtime: ${referenceDate} · ${now.toLocaleTimeString('id-ID')}`
                      : `Status manual: ${referenceDate}`}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                  <Field label="Instansi / Blok" icon={Building2}>
                    <select
                      value={blockId}
                      onChange={(event) => {
                        setBlockId(event.target.value)
                        resetGenerated()
                      }}
                      className={inputClass}
                    >
                      <option value="all">Semua Instansi/Blok</option>
                      {parsed.blocks.map((block) => (
                        <option key={block.id} value={block.id}>
                          {block.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Bulan tagihan" icon={CalendarDays}>
                    <select
                      value={monthName}
                      onChange={(event) => {
                        setMonthName(event.target.value)
                        resetGenerated()
                      }}
                      className={inputClass}
                    >
                      {parsed.months.map((month) => (
                        <option key={month.name} value={month.name}>
                          {month.name.charAt(0) + month.name.slice(1).toLowerCase()}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Tahun tagihan" icon={CalendarDays}>
                    <input
                      type="number"
                      min="2000"
                      max="2100"
                      value={year}
                      onChange={(event) => {
                        setYear(event.target.value)
                        resetGenerated()
                      }}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Tanggal acuan / hari ini" icon={CalendarDays}>
                    <input
                      type="date"
                      value={referenceDate}
                      onChange={(event) => {
                        setRealtime(false)
                        setManualDate(event.target.value)
                        resetGenerated()
                      }}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Tgl jatuh tempo default" icon={CalendarDays}>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={fallbackDay}
                      onChange={(event) => {
                        setFallbackDay(event.target.value)
                        resetGenerated()
                      }}
                      className={inputClass}
                    />
                    <span className="mt-1 block text-[11px] text-slate-400">Dipakai jika TGL BAYAR berisi “-”.</span>
                  </Field>
                  <Field label="Sapaan default" icon={Users}>
                    <select
                      value={greetingMode}
                      onChange={(event) => {
                        setGreetingMode(event.target.value)
                        resetGenerated()
                      }}
                      className={inputClass}
                    >
                      <option value="auto">Otomatis</option>
                      <option value="Bapak">Bapak</option>
                      <option value="Ibu">Ibu</option>
                      <option value="Bapak/Ibu">Bapak/Ibu</option>
                    </select>
                  </Field>
                </div>

                <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-slate-100 pt-4">
                  <Field label="Cari nama / SPK / bagian / instansi / HP" icon={Search} className="min-w-[220px] flex-1">
                    <input
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Ketik kata kunci…"
                      className={inputClass}
                    />
                  </Field>
                  <label className="flex cursor-pointer items-center gap-2.5 pb-2.5 text-sm text-slate-600">
                    <input
                      type="checkbox"
                      checked={realtime}
                      onChange={(event) => {
                        setRealtime(event.target.checked)
                        resetGenerated()
                      }}
                      className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
                    />
                    Sinkron tanggal sekarang
                  </label>
                  <label className="flex cursor-pointer items-center gap-2.5 pb-2.5 text-sm text-slate-600">
                    <input
                      type="checkbox"
                      checked={onlyUnpaid}
                      onChange={(event) => setOnlyUnpaid(event.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 accent-emerald-600"
                    />
                    Hanya yang belum bayar
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowBank((value) => !value)}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                  >
                    <Landmark size={15} /> Rekening
                    <ChevronDown size={14} className={showBank ? 'rotate-180 transition' : 'transition'} />
                  </button>
                  {stats.contacted > 0 && (
                    <button
                      type="button"
                      onClick={resetContacted}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 transition hover:bg-amber-100"
                    >
                      <RotateCcw size={13} /> Reset status tagih ({stats.contacted})
                    </button>
                  )}
                  {(Object.keys(overrides).length > 0 || copied.size > 0 || stats.contacted > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        setOverrides({})
                        setCopied(new Set())
                        setFlashId(null)
                        resetContacted()
                      }}
                      className="pb-2.5 text-xs font-medium text-slate-400 hover:text-red-600"
                    >
                      Reset edit & status
                    </button>
                  )}
                </div>

                {showBank && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-4">
                    <p className="mb-2 text-xs font-semibold text-slate-600">
                      Teks daftar rekening (kosongkan untuk memakai default)
                    </p>
                    <textarea
                      value={bankText}
                      onChange={(event) => {
                        setBankText(event.target.value)
                        resetGenerated()
                      }}
                      rows={5}
                      spellCheck={false}
                      className={`${inputClass} resize-y font-mono text-xs leading-6`}
                    />
                  </div>
                )}
              </div>
            </section>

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
                hint={`dari ${clients.length} di bulan ini`}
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
                hint={`${stats.overdue} jatuh tempo${stats.contacted ? ` · ${stats.contacted} sudah ditagih` : ''}`}
                tone="amber"
              />
            </section>

            <ProgressBar
              paid={stats.paid}
              contacted={stats.contacted}
              remaining={stats.unpaid}
              total={stats.total}
            />

            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Template pesan</h2>
                  <p className="text-xs text-slate-500">
                    {filtered.length} {viewMode === 'table' ? 'baris' : 'kartu'} ditampilkan
                    {stats.contacted ? ` · ${stats.contacted} sudah ditagih` : ''} · status dihitung per {referenceDate}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-xl bg-slate-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode('cards')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                        viewMode === 'cards' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <LayoutGrid size={14} /> Kartu
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('table')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                        viewMode === 'table' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <List size={14} /> Tabel
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={!filtered.length}
                    onClick={() => copyText(filtered.map((client) => client.message).join('\n\n---\n\n'), 'all')}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {flashId === 'all' ? (
                      <BadgeCheck size={16} className="text-emerald-600" />
                    ) : (
                      <ClipboardCheck size={16} />
                    )}
                    {flashId === 'all' ? 'Semua Tersalin!' : 'Salin Semua'}
                  </button>
                </div>
              </div>

              {filtered.length ? (
                viewMode === 'cards' ? (
                  <div className="grid gap-4 lg:grid-cols-2">
                    {filtered.map((client, index) => (
                      <ClientCard
                        key={client.id}
                        index={index}
                        client={client}
                        message={client.message}
                        override={client.override}
                        copied={copied.has(client.id)}
                        contactLog={client.contactLog}
                        flash={flashId === client.id}
                        onPatch={(patch) => patchClient(client.id, patch)}
                        onCopy={() => copyText(client.message, client.id)}
                        onWhatsApp={() => openWhatsApp(client)}
                        onReset={() => {
                          setOverrides((previous) => {
                            const next = { ...previous }
                            delete next[client.id]
                            return next
                          })
                          setCopied((previous) => {
                            const next = new Set(previous)
                            next.delete(client.id)
                            return next
                          })
                        }}
                      />
                    ))}
                  </div>
                ) : (
                  <CompactTable
                    clients={filtered}
                    copied={copied}
                    flashId={flashId}
                    onCopy={(message, id) => copyText(message, id)}
                    onWhatsApp={openWhatsApp}
                    onManual={markManual}
                  />
                )
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                  <Search size={26} className="mx-auto text-slate-300" />
                  <p className="mt-3 font-semibold text-slate-700">Tidak ada klien yang ditampilkan</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Coba ganti instansi/bulan, matikan filter “hanya yang belum bayar”, atau ubah kata kunci.
                  </p>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        Seluruh data diproses di browser Anda · tidak ada file yang diunggah ke server
      </footer>

      {undoContact && (
        <div className="fixed bottom-6 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl">
          <RotateCcw size={16} className="shrink-0 text-amber-300" />
          <span className="min-w-0 flex-1 truncate">
            {undoContact.label
              ? `${undoContact.label} ditandai sudah ditagih`
              : 'Status penagihan diperbarui'}
          </span>
          <button
            type="button"
            onClick={undoMarkContacted}
            className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            Undo
          </button>
        </div>
      )}

      {loading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-sm">
          <div className="flex items-center gap-3 rounded-2xl bg-white px-6 py-4 text-sm font-semibold text-slate-700 shadow-xl">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
            Membaca laporan Excel…
          </div>
        </div>
      )}
    </div>
  )
}
