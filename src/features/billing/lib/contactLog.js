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
