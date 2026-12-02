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

function capitalize(value) {
  const text = String(value || '').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function formatDueDate(day, monthName, year) {
  return `${day} ${capitalize(monthName)} ${year}`
}
