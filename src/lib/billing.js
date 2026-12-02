import { MONTH_INDEX } from './months.js'

export const DEFAULT_BANK_TEXT = [
  'BCA 8990064718 a/n Dadan Sudrajat',
  'BRI 050901039039507 a/n Dadan Sudrajat',
  'Mandiri 1280006344912 a/n Dadan Sudrajat',
].join('\n\n')

export const formatRupiah = (value) => `Rp.${Math.round(value || 0).toLocaleString('id-ID')}`

export function parseLocalDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''))
  if (!match) return new Date()
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

export function todayInputValue() {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

const FEMALE_HINTS =
  /\b(IBU|HJ|HAJ|NY|NYA|MRS|SRI|SITI|MARSYA|SONIA|PUTRI|DEWI|WATI|YATI|LESTARI|KHADIJAH|AMINAH|FAUZIYYAH|ROHANI|NENENG|LINA|RINA|YULI|YANTI|INDAH|PUSPITA|NURAINI|ZAHRA|HALIMAH|MARYAM)\b/i
const MALE_HINTS =
  /\b(BAPAK|PAK|H|ABDUL|MUHAMMAD|AHMAD|ANDI|BUDI|INDRA|MAULANA|RIZAL|ARIF|AGUS|JOKO|SLAMET|HENDRA|RAHMAN|IQBAL|FARHAN|DADANG|DANI|DENI|RIZKY|RIDWAN|YUSUF|IBRAHIM|ALDI|BAYU|FADLI|FAUZAN|NUGROHO|SAPUTRA|SETIAWAN|KURNIAWAN|GUNAWAN|HALIM|KARIM)\b/i

const HONORIFIC_RULES = [
  { pattern: /^(bapak|bpk|ibu)\s*\/\s*(ibu|bapak|bpk)\b\.?\s+/i, greeting: 'Bapak/Ibu' },
  { pattern: /^(bapak|bpk|pak|bp)\b\.?\s+/i, greeting: 'Bapak' },
  { pattern: /^(ibu|bu|nyonya|ny)\b\.?\s+/i, greeting: 'Ibu' },
  { pattern: /^(hj|hajah)\b\.?\s+/i, greeting: 'Ibu' },
  { pattern: /^(h|mr)\b\.?\s+/i, greeting: 'Bapak' },
  { pattern: /^(sdri|saudari)\b\.?\s+/i, greeting: 'Ibu' },
  { pattern: /^(sdr|saudara)\b\.?\s+/i, greeting: 'Bapak' },
]

/**
 * Pisahkan sapaan yang sudah tertulis di nama, mis. "Bpk. Sapriyadi".
 * Sapaan berulang di depan nama ikut dibersihkan.
 */
export function splitHonorific(value) {
  let text = String(value || '').trim()
  let greeting = null

  for (let guard = 0; guard < 3; guard += 1) {
    let matched = false
    for (const rule of HONORIFIC_RULES) {
      const match = text.match(rule.pattern)
      if (!match) continue
      const rest = text.slice(match[0].length).trim()
      if (!rest) continue
      greeting = rule.greeting
      text = rest
      matched = true
      break
    }
    if (!matched) break
  }

  return { greeting, name: text }
}

export function greetingForName(name) {
  const { greeting } = splitHonorific(name)
  if (greeting) return greeting

  const text = String(name || '').trim()
  if (!text || /^KLIEN\b/i.test(text) || /^NO.?\s*SPK/i.test(text)) return 'Bapak/Ibu'
  if (FEMALE_HINTS.test(text)) return 'Ibu'
  if (MALE_HINTS.test(text)) return 'Bapak'
  return 'Bapak/Ibu'
}

export function normalizePhone(value) {
  const digits = String(value || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('62')) return digits
  if (digits.startsWith('0')) return `62${digits.slice(1)}`
  if (digits.startsWith('8')) return `62${digits}`
  return digits
}

export function whatsappUrl(phone, message) {
  const number = normalizePhone(phone)
  if (!number) return null
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}

export const MAX_CONTACT_HISTORY = 10

export const CONTACT_VIA_LABELS = {
  whatsapp: 'WA',
  manual: 'Manual',
  unknown: 'Lama',
}

const hasContactVia = (value) => Object.prototype.hasOwnProperty.call(CONTACT_VIA_LABELS, value)

function contactTimestamp(value) {
  if (typeof value !== 'string') return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : value
}

/** Normalisasi status lama (boolean) dan status baru jadi satu bentuk. */
export function normalizeContactLog(value) {
  if (value === true) return { count: 1, lastAt: null, via: 'unknown', history: [] }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null

  const history = Array.isArray(value.history)
    ? value.history
        .filter((entry) => entry && typeof entry === 'object')
        .map((entry) => ({ at: contactTimestamp(entry.at), via: hasContactVia(entry.via) ? entry.via : 'unknown' }))
        .filter((entry) => entry.at)
        .slice(-MAX_CONTACT_HISTORY)
    : []

  const count = Math.max(Number(value.count) || 0, history.length)
  const lastAt = contactTimestamp(value.lastAt) || history[history.length - 1]?.at || null
  if (!count && !lastAt) return null

  return {
    count,
    lastAt,
    via: hasContactVia(value.via) ? value.via : 'unknown',
    history,
  }
}

function formatContactDate(value) {
  const timestamp = contactTimestamp(value)
  if (!timestamp) return null
  return new Date(timestamp).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatContactSummary(value) {
  const log = normalizeContactLog(value)
  if (!log) return ''
  const when = formatContactDate(log.lastAt)
  return `Ditagih ${log.count}×${when ? ` · ${when}` : ''} (${CONTACT_VIA_LABELS[log.via]})`
}

export function formatContactHistory(value) {
  const log = normalizeContactLog(value)
  if (!log?.history.length) return ''
  return log.history
    .map((entry) => `${formatContactDate(entry.at)} · ${CONTACT_VIA_LABELS[entry.via]}`)
    .join('\n')
}

function capitalize(value) {
  const text = String(value || '').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function formatDueDate(day, monthName, year) {
  return `${day} ${capitalize(monthName)} ${year}`
}

function buildMessage({ status, name, greeting, nth, amount, dueDateText, ket, bankText }) {
  const bank = String(bankText || DEFAULT_BANK_TEXT).trim()
  // Hindari sapaan ganda: "Ibu Ibu Tri" -> "Ibu Tri".
  const person = splitHonorific(name).name || String(name || '').trim()

  if (status === 'paid') {
    return [
      `Selamat siang ${greeting} ${person},`,
      `Terima kasih atas pembayaran tagihan kacamata angsuran ke-${nth} sebesar ${amount}. Pembayaran telah kami terima${ket ? ` (${ket})` : ''}.`,
      'Salam hangat,\nOptik Ready',
    ].join('\n\n')
  }

  if (status === 'overdue') {
    return [
      `Selamat siang ${greeting} ${person},`,
      `Mohon maaf mengganggu, saya colector dari Optik Ready, ingin mengingatkan mengenai tagihan kacamata angsuran ke-${nth} sebesar ${amount} sudah jatuh tempo pada tanggal ${dueDateText}. Apa sudah ada pembayaran?`,
      `Jika belum, pembayaran dapat dilakukan via transfer ke rekening sbb :\n\n${bank}`,
      'Mohon konfirmasi & kirim bukti transfer ke nomor ini bila sudah melakukan pembayaran. Terima kasih 🙏🏻',
    ].join('\n\n')
  }

  return [
    `Selamat siang ${greeting} ${person}`,
    `Mohon maaf mengganggu, saya colector dari Optik Ready, ingin mengingatkan mengenai tagihan kacamata angsuran ke-${nth} sebesar ${amount} akan jatuh tempo pada tanggal ${dueDateText}.`,
    `Pembayaran dapat dilakukan via transfer ke rekening sbb :\n\n${bank}`,
    'Mohon konfirmasi & kirim bukti transfer ke nomor ini bila sudah melakukan pembayaran. Terima kasih 🙏🏻',
  ].join('\n\n')
}

/**
 * Susun daftar klien yang perlu ditagih pada bulan terpilih.
 */
export function buildClients(parsed, settings) {
  if (!parsed) return []
  const { monthName, year, referenceDate, fallbackDay, bankText } = settings
  const selectedMonth = parsed.months.find((month) => month.name === monthName)
  if (!selectedMonth) return []

  const monthIndex = MONTH_INDEX[monthName] ?? 0
  const reference = parseLocalDate(referenceDate)
  const daysInMonth = new Date(Number(year), monthIndex + 1, 0).getDate()

  return parsed.clients
    .map((client) => {
      const amount = client.amounts[monthName] || 0
      if (amount <= 0) return null

      const ket = client.kets[monthName] || ''
      const isPaid = ket.trim().length > 0 && !/^-+$/.test(ket.trim())
      const day = Math.min(client.payDay || fallbackDay || 1, daysInMonth)
      const dueDate = new Date(Number(year), monthIndex, day)
      const dueStatus = reference >= dueDate ? 'overdue' : 'upcoming'
      const status = isPaid ? 'paid' : dueStatus
      const dueDateText = formatDueDate(day, monthName, year)
      const order = client.monthOrder?.length ? client.monthOrder : parsed.months.map((month) => month.name)
      const selectedIndex = order.indexOf(monthName)
      const nth = order
        .slice(0, selectedIndex < 0 ? order.length : selectedIndex + 1)
        .filter((month) => (client.amounts[month] || 0) > 0).length

      const name = client.nameRaw || client.bagian || `Klien ${client.spk || client.number || ''}`.trim()
      const greeting = greetingForName(name)
      const amountText = formatRupiah(amount)

      return {
        ...client,
        id: client.id,
        displayName: name,
        greeting,
        nth,
        amount,
        amountText,
        ket,
        isPaid,
        payDayUsed: day,
        dueDateText,
        dueStatus,
        status,
        baseMessage: buildMessage({ status, name, greeting, nth, amount: amountText, dueDateText, ket, bankText }),
      }
    })
    .filter(Boolean)
}

/** Pesan dibuat ulang dari data klien yang sudah diedit, kecuali user mengubah manual. */
export function resolveMessage(client, override, bankText) {
  if (override?.message != null) return override.message
  const name = override?.name ?? client.displayName
  const greeting = override?.greeting ?? client.greeting
  return buildMessage({
    status: client.status,
    name,
    greeting,
    nth: client.nth,
    amount: client.amountText,
    dueDateText: client.dueDateText,
    ket: client.ket,
    bankText,
  })
}

export function statusLabel(status) {
  if (status === 'paid') return 'Sudah Bayar'
  if (status === 'overdue') return 'Sudah Jatuh Tempo'
  return 'Akan Jatuh Tempo'
}
