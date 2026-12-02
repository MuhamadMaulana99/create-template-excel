import { MONTH_INDEX } from './months.js'
import { formatDueDate, formatRupiah, parseLocalDate } from './format.js'
import { buildMessage, greetingForName } from './messages.js'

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
      const dueDateValue = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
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
        dueDateValue,
        dueStatus,
        status,
        baseMessage: buildMessage({ status, name, greeting, nth, amount: amountText, dueDateText, ket, bankText }),
      }
    })
    .filter(Boolean)
}

export function statusLabel(status) {
  if (status === 'paid') return 'Sudah Bayar'
  if (status === 'overdue') return 'Sudah Jatuh Tempo'
  return 'Akan Jatuh Tempo'
}
