import { normalizeContactLog } from './contactLog.js'

export const CONTACTED_STORAGE_KEY = 'optik-ready-contacted-v2'
export const LEGACY_CONTACTED_STORAGE_KEY = 'optik-ready-contacted-v1'
export const PAYMENT_STORAGE_KEY = 'optik-ready-payment-v1'
export const VIEW_STORAGE_KEY = 'optik-ready-view-mode'

/** Status "sudah ditagih" dibedakan per file + bulan + tahun + klien. */
export const contactScope = (fileName, monthName, year) =>
  [fileName, monthName, year].map((value) => encodeURIComponent(String(value))).join('|')

export const contactKey = (fileName, monthName, year, id) =>
  `${contactScope(fileName, monthName, year)}|${encodeURIComponent(String(id))}`

export function readViewMode() {
  if (typeof window === 'undefined') return 'cards'
  try {
    return window.localStorage.getItem(VIEW_STORAGE_KEY) === 'table' ? 'table' : 'cards'
  } catch {
    return 'cards'
  }
}

export function readContactedMap() {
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

export function readPaymentMap() {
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
