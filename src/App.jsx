import {
  lazy,
  memo,
  Suspense,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import Autocomplete from '@mui/material/Autocomplete'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  FileSpreadsheet,
  Glasses,
  Info,
  Landmark,
  LayoutGrid,
  List,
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
import { HeaderClock, RealtimeStatus } from './components/LiveClock.jsx'
import { parseExcelFile } from './lib/excelClient.js'
import { MONTH_INDEX } from './lib/months.js'
import {
  DEFAULT_BANK_TEXT,
  MAX_CONTACT_HISTORY,
  buildClients,
  formatRupiah,
  greetingForName,
  normalizeContactLog,
  normalizePhone,
  resolveMessage,
  todayInputValue,
} from './lib/billing.js'

const currentMonthName = () => Object.keys(MONTH_INDEX).find((name) => MONTH_INDEX[name] === new Date().getMonth())

const CONTACTED_STORAGE_KEY = 'optik-ready-contacted-v2'
const LEGACY_CONTACTED_STORAGE_KEY = 'optik-ready-contacted-v1'
const PAYMENT_STORAGE_KEY = 'optik-ready-payment-v1'
const VIEW_STORAGE_KEY = 'optik-ready-view-mode'
const PAGE_SIZE = 30

/** Date picker dimuat terpisah agar bundle halaman awal tetap ringan. */
const DateField = lazy(() => import('./components/DateField.jsx'))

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

function readPaymentMap() {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(PAYMENT_STORAGE_KEY)
    if (!raw) return {}
    const value = JSON.parse(raw)
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    const next = {}
    Object.entries(value).forEach(([key, status]) => {
      if (status === 'paid' || status === 'unpaid') next[key] = status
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

const STAT_TONES = {
  slate: 'bg-slate-100 text-slate-600',
  emerald: 'bg-emerald-100 text-emerald-700',
  blue: 'bg-blue-100 text-blue-700',
  amber: 'bg-amber-100 text-amber-700',
  violet: 'bg-violet-100 text-violet-700',
}

const StatCard = memo(function StatCard({ icon: Icon, label, value, hint, tone }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-slate-900">{value}</p>
          {hint && <p className="mt-1 truncate text-xs text-slate-500">{hint}</p>}
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${STAT_TONES[tone]}`}>
          <Icon size={19} />
        </span>
      </div>
    </div>
  )
})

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

const fieldSx = {
  '& .MuiOutlinedInput-root': { borderRadius: '0.75rem' },
}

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
  const [today, setToday] = useState(todayInputValue)
  const [fallbackDay, setFallbackDay] = useState('14')
  const [greetingMode, setGreetingMode] = useState('auto')
  const [statusTab, setStatusTab] = useState('untagged')
  const [query, setQuery] = useState('')
  const [bankText, setBankText] = useState(DEFAULT_BANK_TEXT)
  const [showBank, setShowBank] = useState(false)
  const [viewMode, setViewMode] = useState(readViewMode)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const deferredQuery = useDeferredValue(query)

  const [overrides, setOverrides] = useState({})
  const [copied, setCopied] = useState(() => new Set())
  const [contactedMap, setContactedMap] = useState(readContactedMap)
  const [paymentMap, setPaymentMap] = useState(readPaymentMap)
  const [undoContact, setUndoContact] = useState(null)
  const [flashId, setFlashId] = useState(null)
  const flashTimer = useRef(null)
  const undoTimer = useRef(null)
  const previousDate = useRef(null)
  const contactedMapRef = useRef(contactedMap)
  const clientsCacheRef = useRef(new Map())

  // Tanggal cukup diperbarui saat harinya benar-benar berganti, bukan tiap detik.
  useEffect(() => {
    const syncToday = () => {
      const next = todayInputValue()
      setToday((previous) => (previous === next ? previous : next))
    }
    syncToday()
    const timer = setInterval(syncToday, 30_000)
    window.addEventListener('focus', syncToday)
    document.addEventListener('visibilitychange', syncToday)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', syncToday)
      document.removeEventListener('visibilitychange', syncToday)
    }
  }, [])

  useEffect(() => {
    contactedMapRef.current = contactedMap
  }, [contactedMap])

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
      window.localStorage.setItem(PAYMENT_STORAGE_KEY, JSON.stringify(paymentMap))
    } catch {
      // Status pembayaran tetap berlaku selama halaman dibuka.
    }
  }, [paymentMap])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, viewMode)
    } catch {
      // Abaikan jika penyimpanan tampilan tidak tersedia.
    }
  }, [viewMode])

  const referenceDate = realtime ? today : manualDate

  const handleFile = useCallback(async (file) => {
    if (!/\.(xlsx|xls)$/i.test(file.name)) {
      setError('Format file tidak didukung. Gunakan file .xlsx atau .xls.')
      return
    }
    setLoading(true)
    setError('')
    // Unduh date picker bersamaan dengan parsing agar dashboard tampil tanpa jeda.
    import('./components/DateField.jsx').catch(() => {})
    try {
      const result = await parseExcelFile(file)
      const current = currentMonthName()
      const todayValue = todayInputValue()
      setParsed(result)
      setFileName(file.name)
      setBlockId('all')
      setMonthName(
        result.months.some((month) => month.name === current)
          ? current
          : result.months[result.months.length - 1].name,
      )
      setOverrides({})
      setCopied(new Set())
      setQuery('')
      setStatusTab('untagged')
      setFlashId(null)
      setUndoContact(null)
      clearTimeout(undoTimer.current)
      setRealtime(true)
      setManualDate(todayValue)
      setToday(todayValue)
      previousDate.current = todayValue
    } catch (err) {
      setError(err?.message || 'Gagal memparse file Excel.')
    } finally {
      setLoading(false)
    }
  }, [])

  /** Perubahan yang memengaruhi isi pesan membuat salinan lama tidak relevan. */
  const resetGenerated = useCallback(() => {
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
  }, [])

  useEffect(() => {
    if (previousDate.current == null) {
      previousDate.current = referenceDate
      return
    }
    if (previousDate.current !== referenceDate) {
      previousDate.current = referenceDate
      resetGenerated()
    }
  }, [referenceDate, resetGenerated])

  const scopedParsed = useMemo(() => {
    if (!parsed) return null
    return {
      ...parsed,
      clients: parsed.clients.filter((client) => blockId === 'all' || client.blockId === blockId),
    }
  }, [parsed, blockId])

  const blockOptions = useMemo(
    () => [
      { id: 'all', label: 'Semua Instansi/Blok' },
      ...(parsed?.blocks ?? []).map((block) => ({ id: block.id, label: block.label })),
    ],
    [parsed],
  )

  const selectedBlock = blockOptions.find((option) => option.id === blockId) ?? blockOptions[0]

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

  /**
   * Objek klien dipertahankan selama datanya tidak berubah supaya React.memo
   * pada ClientCard benar-benar melewati render kartu yang tidak terpengaruh.
   */
  const clients = useMemo(() => {
    const cache = clientsCacheRef.current
    const nextCache = new Map()
    const scopePrefix = `${contactScope(fileName, monthName, year)}|`

    const nextClients = baseClients.map((client) => {
      const id = client.id
      const override = overrides[id]
      const clientKey = `${scopePrefix}${encodeURIComponent(String(id))}`
      const rawContact = contactedMap[clientKey]
      const rawPayment = paymentMap[clientKey]
      const cached = cache.get(id)

      if (
        cached &&
        cached.base === client &&
        cached.override === override &&
        cached.rawContact === rawContact &&
        cached.rawPayment === rawPayment &&
        cached.greetingMode === greetingMode &&
        cached.bankText === bankText
      ) {
        nextCache.set(id, cached)
        return cached.client
      }

      const effectiveName = override?.name ?? client.displayName
      const greeting =
        override?.greeting ?? (greetingMode === 'auto' ? greetingForName(effectiveName) : greetingMode)
      const contactLog = normalizeContactLog(rawContact)
      const isPaid = rawPayment ? rawPayment === 'paid' : client.isPaid
      const status = isPaid ? 'paid' : client.dueStatus
      const ket = isPaid ? client.ket || (rawPayment === 'paid' ? 'Lunas manual' : '') : ''
      const messageSource = { ...client, isPaid, status, ket }
      const nextClient = {
        ...client,
        greeting,
        override,
        contactLog,
        isPaid,
        status,
        ket,
        isContacted: Boolean(contactLog),
        message: resolveMessage(messageSource, { ...override, greeting }, bankText),
      }

      nextCache.set(id, {
        base: client,
        override,
        rawContact,
        rawPayment,
        greetingMode,
        bankText,
        client: nextClient,
      })
      return nextClient
    })

    clientsCacheRef.current = nextCache
    return nextClients
  }, [baseClients, overrides, bankText, greetingMode, contactedMap, paymentMap, fileName, monthName, year])

  const filtered = useMemo(() => {
    const needle = deferredQuery.trim().toLowerCase()
    return clients.filter((client) => {
      if (statusTab === 'untagged' && (client.isPaid || client.isContacted)) return false
      if (statusTab === 'tagged' && (client.isPaid || !client.isContacted)) return false
      if (statusTab === 'unpaid' && client.isPaid) return false
      if (statusTab === 'paid' && !client.isPaid) return false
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
  }, [clients, statusTab, deferredQuery])

  const visibleClients = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount],
  )
  const remainingCount = filtered.length - visibleClients.length

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [parsed, fileName, blockId, monthName, year, statusTab, deferredQuery])

  const stats = useMemo(() => {
    const paid = clients.filter((client) => client.isPaid).length
    const contacted = clients.filter((client) => client.isContacted && !client.isPaid).length
    const untagged = clients.filter((client) => !client.isPaid && !client.isContacted).length
    const overdue = clients.filter((client) => client.status === 'overdue' && !client.isContacted).length
    return {
      blocks: parsed?.blocks.length || 0,
      shown: filtered.length,
      totalShown: filtered.reduce((sum, client) => sum + client.amount, 0),
      totalAll: clients.reduce((sum, client) => sum + client.amount, 0),
      total: clients.length,
      paid,
      contacted,
      untagged,
      unpaid: clients.length - paid,
      overdue,
    }
  }, [filtered, clients, parsed])

  const patchClient = useCallback((id, patch) => {
    setOverrides((previous) => ({ ...previous, [id]: { ...previous[id], ...patch } }))
    setCopied((previous) => {
      if (!previous.has(id)) return previous
      const next = new Set(previous)
      next.delete(id)
      return next
    })
  }, [])

  const resetClient = useCallback((id) => {
    setOverrides((previous) => {
      if (!(id in previous)) return previous
      const next = { ...previous }
      delete next[id]
      return next
    })
    setCopied((previous) => {
      if (!previous.has(id)) return previous
      const next = new Set(previous)
      next.delete(id)
      return next
    })
  }, [])

  /** Dicatat saat WA dibuka atau penandaan manual; kartu keluar dari filter "belum bayar". */
  const markContacted = useCallback(
    (id, via = 'whatsapp', label = '') => {
      const key = contactKey(fileName, monthName, year, id)
      const previousLog = normalizeContactLog(contactedMapRef.current[key])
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
    },
    [fileName, monthName, year],
  )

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

  const openWhatsApp = useCallback(
    (client) => {
      const phone = normalizePhone(client.phone)
      if (!phone) return
      const url = `https://wa.me/${phone}?text=${encodeURIComponent(client.message)}`
      window.open(url, '_blank', 'noopener,noreferrer')
      markContacted(client.id, 'whatsapp', client.override?.name || client.displayName)
    },
    [markContacted],
  )

  const unmarkContacted = useCallback(
    (id) => {
      const key = contactKey(fileName, monthName, year, id)
      setContactedMap((previous) => {
        if (!(key in previous)) return previous
        const next = { ...previous }
        delete next[key]
        return next
      })
      setUndoContact(null)
      clearTimeout(undoTimer.current)
    },
    [fileName, monthName, year],
  )

  const toggleContact = useCallback(
    (client) => {
      if (client.isContacted) {
        unmarkContacted(client.id)
        return
      }
      markContacted(client.id, 'manual', client.override?.name || client.displayName)
    },
    [markContacted, unmarkContacted],
  )

  const togglePayment = useCallback(
    (client) => {
      const key = contactKey(fileName, monthName, year, client.id)
      setPaymentMap((previous) => ({ ...previous, [key]: client.isPaid ? 'unpaid' : 'paid' }))
      setCopied((previous) => {
        if (!previous.has(client.id)) return previous
        const next = new Set(previous)
        next.delete(client.id)
        return next
      })
    },
    [fileName, monthName, year],
  )

  const resetContacted = useCallback(() => {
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
  }, [fileName, monthName, year])

  const resetPayments = useCallback(() => {
    const prefix = `${contactScope(fileName, monthName, year)}|`
    setPaymentMap((previous) => {
      const next = { ...previous }
      let changed = false
      Object.keys(next).forEach((key) => {
        if (key.startsWith(prefix)) {
          delete next[key]
          changed = true
        }
      })
      return changed ? next : previous
    })
  }, [fileName, monthName, year])

  const hasPaymentOverride = useMemo(() => {
    const prefix = `${contactScope(fileName, monthName, year)}|`
    return Object.keys(paymentMap).some((key) => key.startsWith(prefix))
  }, [paymentMap, fileName, monthName, year])

  const copyText = useCallback(async (text, id) => {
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
  }, [])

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
            <HeaderClock realtime={realtime} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span className="flex-1">{error}</span>
            <Button type="button" size="small" color="error" onClick={() => setError('')}>
              Tutup
            </Button>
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
                  <RealtimeStatus realtime={realtime} referenceDate={referenceDate} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Field label="Instansi / Blok" icon={Building2}>
                    <Autocomplete
                      fullWidth
                      disableClearable
                      options={blockOptions}
                      value={selectedBlock}
                      onChange={(event, option) => {
                        setBlockId(option?.id ?? 'all')
                        resetGenerated()
                      }}
                      getOptionLabel={(option) => option.label}
                      isOptionEqualToValue={(option, value) => option.id === value.id}
                      renderInput={(params) => (
                        <TextField {...params} placeholder="Cari instansi / blok…" sx={fieldSx} />
                      )}
                    />
                  </Field>
                  <Field label="Bulan tagihan" icon={CalendarDays}>
                    <TextField
                      select
                      value={monthName}
                      onChange={(event) => {
                        setMonthName(event.target.value)
                        resetGenerated()
                      }}
                      sx={fieldSx}
                    >
                      {parsed.months.map((month) => (
                        <MenuItem key={month.name} value={month.name}>
                          {month.name.charAt(0) + month.name.slice(1).toLowerCase()}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Field>
                  <Field label="Tahun tagihan" icon={CalendarDays}>
                    <TextField
                      type="number"
                      value={year}
                      onChange={(event) => {
                        setYear(event.target.value)
                        resetGenerated()
                      }}
                      sx={fieldSx}
                      slotProps={{ htmlInput: { min: 2000, max: 2100 } }}
                    />
                  </Field>
                  <Field label="Tanggal acuan / hari ini" icon={CalendarDays}>
                    <Suspense
                      fallback={<TextField size="small" fullWidth value={referenceDate} disabled sx={fieldSx} />}
                    >
                      <DateField
                        value={referenceDate}
                        onChange={(value) => {
                          setRealtime(false)
                          setManualDate(value || todayInputValue())
                          resetGenerated()
                        }}
                      />
                    </Suspense>
                  </Field>
                  <Field label="Tgl jatuh tempo default" icon={CalendarDays}>
                    <TextField
                      type="number"
                      value={fallbackDay}
                      onChange={(event) => {
                        setFallbackDay(event.target.value)
                        resetGenerated()
                      }}
                      sx={fieldSx}
                      slotProps={{ htmlInput: { min: 1, max: 31 } }}
                    />
                    <span className="mt-1 block text-[11px] text-slate-400">Dipakai jika TGL BAYAR berisi “-”.</span>
                  </Field>
                  <Field label="Sapaan default" icon={Users}>
                    <TextField
                      select
                      value={greetingMode}
                      onChange={(event) => {
                        setGreetingMode(event.target.value)
                        resetGenerated()
                      }}
                      sx={fieldSx}
                    >
                      <MenuItem value="auto">Otomatis</MenuItem>
                      <MenuItem value="Bapak">Bapak</MenuItem>
                      <MenuItem value="Ibu">Ibu</MenuItem>
                      <MenuItem value="Bapak/Ibu">Bapak/Ibu</MenuItem>
                    </TextField>
                  </Field>
                </div>

                <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-slate-100 pt-4">
                  <Field label="Cari nama / SPK / bagian / instansi / HP" icon={Search} className="min-w-[220px] flex-1">
                    <TextField
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Ketik kata kunci…"
                      sx={fieldSx}
                    />
                  </Field>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={realtime}
                        onChange={(event) => {
                          setRealtime(event.target.checked)
                          resetGenerated()
                        }}
                      />
                    }
                    label="Sinkron tanggal sekarang"
                    sx={{ mb: 0.5, mr: 0 }}
                  />
                  <Button
                    variant="outlined"
                    color="inherit"
                    onClick={() => setShowBank((value) => !value)}
                    startIcon={<Landmark size={15} />}
                    endIcon={
                      <ChevronDown size={14} className={showBank ? 'rotate-180 transition' : 'transition'} />
                    }
                    sx={{ mb: 0.5, borderColor: '#e2e8f0', color: '#475569' }}
                  >
                    Rekening
                  </Button>
                  {stats.contacted > 0 && (
                    <Button
                      variant="outlined"
                      color="warning"
                      size="small"
                      onClick={resetContacted}
                      startIcon={<RotateCcw size={13} />}
                      sx={{ mb: 0.5 }}
                    >
                      Reset status tagih ({stats.contacted})
                    </Button>
                  )}
                  {(Object.keys(overrides).length > 0 ||
                    copied.size > 0 ||
                    stats.contacted > 0 ||
                    hasPaymentOverride) && (
                    <Button
                      variant="text"
                      color="error"
                      size="small"
                      onClick={() => {
                        setOverrides({})
                        setCopied(new Set())
                        setFlashId(null)
                        resetContacted()
                        resetPayments()
                      }}
                      sx={{ mb: 0.5, color: '#94a3b8' }}
                    >
                      Reset edit & status
                    </Button>
                  )}
                </div>

                {showBank && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-4">
                    <p className="mb-2 text-xs font-semibold text-slate-600">
                      Teks daftar rekening (kosongkan untuk memakai default)
                    </p>
                    <TextField
                      value={bankText}
                      onChange={(event) => {
                        setBankText(event.target.value)
                        resetGenerated()
                      }}
                      multiline
                      rows={5}
                      spellCheck={false}
                      sx={{
                        ...fieldSx,
                        '& .MuiInputBase-input': {
                          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                          fontSize: '0.75rem',
                          lineHeight: '1.5rem',
                          resize: 'vertical',
                        },
                      }}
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

            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Template pesan</h2>
                  <p className="text-xs text-slate-500">
                    {filtered.length} {viewMode === 'table' ? 'baris' : 'kartu'} di tab ini · status tagih & bayar
                    dihitung terpisah · acuan {referenceDate}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ToggleButtonGroup
                    exclusive
                    size="small"
                    value={viewMode}
                    onChange={(event, value) => {
                      if (value) setViewMode(value)
                    }}
                  >
                    <ToggleButton value="cards">
                      <LayoutGrid size={14} className="mr-1.5" /> Kartu
                    </ToggleButton>
                    <ToggleButton value="table">
                      <List size={14} className="mr-1.5" /> Tabel
                    </ToggleButton>
                  </ToggleButtonGroup>
                  <Button
                    variant="outlined"
                    color="inherit"
                    disabled={!filtered.length}
                    onClick={() => copyText(filtered.map((client) => client.message).join('\n\n---\n\n'), 'all')}
                    startIcon={
                      flashId === 'all' ? (
                        <BadgeCheck size={16} color="#059669" />
                      ) : (
                        <ClipboardCheck size={16} />
                      )
                    }
                    sx={{ borderColor: '#e2e8f0', color: '#334155', boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)' }}
                  >
                    {flashId === 'all' ? 'Semua Tersalin!' : 'Salin Semua'}
                  </Button>
                </div>
              </div>

              <Tabs
                value={statusTab}
                onChange={(event, value) => setStatusTab(value)}
                variant="scrollable"
                allowScrollButtonsMobile
                aria-label="Status tagihan"
                sx={{
                  minHeight: 40,
                  borderBottom: '1px solid #e2e8f0',
                  '& .MuiTab-root': {
                    textTransform: 'none',
                    fontWeight: 600,
                    fontSize: '0.8125rem',
                    minHeight: 40,
                  },
                }}
              >
                <Tab value="untagged" label={`Belum Ditagih (${stats.untagged})`} />
                <Tab value="tagged" label={`Sudah Ditagih (${stats.contacted})`} />
                <Tab value="unpaid" label={`Belum Bayar (${stats.unpaid})`} />
                <Tab value="paid" label={`Sudah Bayar (${stats.paid})`} />
              </Tabs>

              {filtered.length ? (
                <>
                  {viewMode === 'cards' ? (
                    <div className="grid gap-4 lg:grid-cols-2">
                      {visibleClients.map((client, index) => (
                        <ClientCard
                          key={client.id}
                          index={index}
                          client={client}
                          message={client.message}
                          override={client.override}
                          copied={copied.has(client.id)}
                          contactLog={client.contactLog}
                          flash={flashId === client.id}
                          onPatch={patchClient}
                          onCopy={copyText}
                          onWhatsApp={openWhatsApp}
                          onReset={resetClient}
                          onToggleContact={toggleContact}
                          onTogglePaid={togglePayment}
                        />
                      ))}
                    </div>
                  ) : (
                    <CompactTable
                      clients={visibleClients}
                      copied={copied}
                      flashId={flashId}
                      onCopy={copyText}
                      onWhatsApp={openWhatsApp}
                      onToggleContact={toggleContact}
                      onTogglePaid={togglePayment}
                    />
                  )}
                  {remainingCount > 0 && (
                    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-5">
                      <p className="text-xs text-slate-500">
                        Menampilkan {visibleClients.length} dari {filtered.length}{' '}
                        {viewMode === 'table' ? 'baris' : 'kartu'}
                      </p>
                      <Button
                        variant="outlined"
                        color="inherit"
                        onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                        sx={{ borderColor: '#e2e8f0', color: '#334155' }}
                      >
                        Tampilkan {Math.min(PAGE_SIZE, remainingCount)} lagi
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                  <Search size={26} className="mx-auto text-slate-300" />
                  <p className="mt-3 font-semibold text-slate-700">Tidak ada klien yang ditampilkan</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Coba ganti tab status, instansi/bulan, atau ubah kata kunci.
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
          <Button
            type="button"
            size="small"
            onClick={undoMarkContacted}
            sx={{
              flexShrink: 0,
              color: '#ffffff',
              backgroundColor: 'rgba(255,255,255,0.12)',
              '&:hover': { backgroundColor: 'rgba(255,255,255,0.22)' },
            }}
          >
            Undo
          </Button>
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
