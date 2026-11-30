import * as XLSX from 'xlsx'

const MONTH_ALIASES = {
  JANUARI: ['JANUARI', 'JANUARY', 'JAN'],
  FEBRUARI: ['FEBRUARI', 'FEBRUARY', 'FEB'],
  MARET: ['MARET', 'MARCH', 'MAR'],
  APRIL: ['APRIL', 'APR'],
  MEI: ['MEI', 'MAY'],
  JUNI: ['JUNI', 'JUNE', 'JUN'],
  JULI: ['JULI', 'JULY', 'JUL'],
  AGUSTUS: ['AGUSTUS', 'AUGUSTUS', 'AUG', 'AGS'],
  SEPTEMBER: ['SEPTEMBER', 'SEPT', 'SEP'],
  OKTOBER: ['OKTOBER', 'OCTOBER', 'OKT', 'OCT'],
  NOVEMBER: ['NOVEMBER', 'NOV'],
  DESEMBER: ['DESEMBER', 'DECEMBER', 'DES', 'DEC'],
}

const MONTH_INDEX = Object.fromEntries(Object.keys(MONTH_ALIASES).map((name, i) => [name, i]))

const clean = (value) => (value == null ? '' : String(value).trim())
const upper = (value) => clean(value).replace(/\s+/g, ' ').toUpperCase()

function matchMonth(value) {
  const label = upper(value).replace(/[^A-Z]/g, '')
  if (!label) return null
  for (const [name, aliases] of Object.entries(MONTH_ALIASES)) {
    if (aliases.some((alias) => alias.replace(/[^A-Z]/g, '') === label)) return name
  }
  return null
}

/** "siti hanifah fauziyyah" -> "Siti Hanifah Fauziyyah"; teks berhuruf campuran tidak diubah. */
export function toTitleCaseIfLower(value) {
  const text = clean(value)
  if (!text || text !== text.toLowerCase()) return text
  return text.replace(/\b\w+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1))
}

/** " Rp200,000 " -> 200000, " Rp- " / "-" / "" -> 0, "1.250.000" -> 1250000 */
export function parseAmount(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? Math.round(value) : 0

  let text = clean(value)
  if (!text || /^-+$/.test(text) || !/\d/.test(text)) return 0

  text = text.replace(/[^\d.,-]/g, '')
  const lastDot = text.lastIndexOf('.')
  const lastComma = text.lastIndexOf(',')

  if (lastComma > lastDot && /,\d{1,2}$/.test(text)) {
    text = text.replace(/\./g, '').replace(',', '.')
  } else if (lastDot > lastComma && /\.\d{1,2}$/.test(text) && (text.match(/\./g) || []).length === 1) {
    // sudah desimal, biarkan
  } else {
    text = text.replace(/[.,]/g, '')
  }

  const parsed = Number.parseFloat(text)
  return Number.isFinite(parsed) ? Math.round(parsed) : 0
}

/** Ambil angka pertama dari "14, Nov" / "14" / "10 November" -> 14 */
export function parsePayDay(value) {
  const match = clean(value).match(/\d+/)
  if (!match) return null
  const day = Number.parseInt(match[0], 10)
  return day >= 1 && day <= 31 ? day : null
}

function findColumn(rows, rowA, rowB, keywords, fallback) {
  for (let c = 0; c < 60; c += 1) {
    const combined = upper([rows[rowA]?.[c], rows[rowB]?.[c]].filter(Boolean).join(' '))
    if (keywords.every((keyword) => combined.includes(keyword))) return c
  }
  return fallback
}

function findHeaderCandidates(rows) {
  const candidates = []

  for (let r = 0; r < rows.length - 1; r += 1) {
    const main = upper(rows[r])
    const sub = upper(rows[r + 1])
    const hasMain =
      main.includes('NAMA KLIEN') &&
      (main.includes('SCHEDULE ANGSURAN') || sub.includes('SCHEDULE ANGSURAN')) &&
      (main.includes('TGL BAYAR') || sub.includes('TGL BAYAR'))
    if (!hasMain) continue

    const subMonths = (rows[r + 1] || []).filter((cell) => matchMonth(cell)).length
    const mainMonths = (rows[r] || []).filter((cell) => matchMonth(cell)).length
    if (subMonths >= 2) candidates.push({ headerRow: r, monthHeaderRow: r + 1 })
    else if (mainMonths >= 2) candidates.push({ headerRow: r, monthHeaderRow: r })
  }

  if (!candidates.length) {
    // Fallback: cari baris dengan TGL BAYAR lalu baris berikutnya sebagai sub-header.
    for (let r = 0; r < Math.min(rows.length, 25); r += 1) {
      if (!rows[r].some((cell) => upper(cell) === 'TGL BAYAR')) continue
      const hasMonthNext = (rows[r + 1] || []).some((cell) => matchMonth(cell))
      candidates.push({ headerRow: r, monthHeaderRow: hasMonthNext ? r + 1 : r })
      break
    }
  }

  return candidates
}

function detectInstansi(rows, headerRow) {
  for (let r = headerRow - 1; r >= Math.max(0, headerRow - 7); r -= 1) {
    for (const cell of rows[r] || []) {
      const text = clean(cell)
      const value = upper(text)
      if (!text || value.includes('LAPORAN PEMESANAN KACAMATA')) continue
      if (/^(KANTOR|DINAS|INSTANSI|SEKOLAH|SMP|SMA|SMK|MI|PT\b|CV\b|YAYASAN)/i.test(text) || value.includes('KECAMATAN')) {
        return text
      }
    }
  }
  return null
}

function isNoteRow(row) {
  return upper(row[0]).startsWith('NOTE')
}

function parseBlock(rows, candidate, endRow, index, previousEnd) {
  const { headerRow, monthHeaderRow } = candidate

  const columns = {
    no: findColumn(rows, headerRow, monthHeaderRow, ['NO'], 0),
    spk: findColumn(rows, headerRow, monthHeaderRow, ['SPK'], 1),
    name: findColumn(rows, headerRow, monthHeaderRow, ['NAMA', 'KLIEN'], 2),
    bagian: findColumn(rows, headerRow, monthHeaderRow, ['BAGIAN'], 3),
    phone: findColumn(rows, headerRow, monthHeaderRow, ['NO', 'HP'], 4),
    due: findColumn(rows, headerRow, monthHeaderRow, ['TGL', 'BAYAR'], 17),
  }
  if (columns.no === columns.spk) columns.no = 0

  const months = []
  for (let c = 0; c <= columns.due; c += 1) {
    if ([columns.no, columns.spk, columns.name, columns.bagian, columns.phone].includes(c)) continue
    const month = matchMonth(rows[monthHeaderRow]?.[c])
    if (!month || months.some((entry) => entry.name === month)) continue
    if (c + 1 >= columns.due) continue
    months.push({ name: month, amountIndex: c, ketIndex: c + 1, index: months.length })
  }

  const monthOrder = months.map((month) => month.name)
  const clients = []
  let dataEnd = endRow

  for (let r = monthHeaderRow + 1; r < endRow; r += 1) {
    const row = rows[r] || []
    const marker = upper(row[0])
    const spk = clean(row[columns.spk])

    if (marker === 'TOTAL' || marker.startsWith('TOTAL ')) {
      dataEnd = r + 1
      break
    }
    if (isNoteRow(row)) continue
    if (!marker && !spk) continue
    if (marker.includes('LAPORAN') || marker.includes('NAMA KLIEN')) continue

    const amounts = {}
    const kets = {}
    let hasPositiveAmount = false
    for (const month of months) {
      const amount = parseAmount(row[month.amountIndex])
      amounts[month.name] = amount
      kets[month.name] = clean(row[month.ketIndex])
      if (amount > 0) hasPositiveAmount = true
    }
    if (!hasPositiveAmount) continue

    clients.push({
      id: `b${index}-r${r}-${spk}`,
      blockIndex: index,
      row: r + 1,
      number: clean(row[columns.no]),
      spk,
      nameRaw: toTitleCaseIfLower(row[columns.name]),
      bagian: toTitleCaseIfLower(row[columns.bagian]),
      phone: clean(row[columns.phone]),
      dueRaw: clean(row[columns.due]),
      payDay: parsePayDay(row[columns.due]),
      amounts,
      kets,
      monthOrder,
    })
  }

  const instansi = detectInstansi(rows, headerRow)
  const headerInfo = rows
    .slice(previousEnd, headerRow)
    .map((row) => row.map(clean).filter(Boolean).join(' · '))
    .filter((line) => {
      if (!line || upper(line).startsWith('NOTE')) return false
      if (/\bA\d{4,}\b/i.test(line) || /RP[\s\D]*[\d.,]+/i.test(line)) return false
      return (line.match(/·/g) || []).length < 3
    })

  return {
    id: `block-${index}`,
    index,
    instansi,
    headerInfo,
    months,
    columns,
    clients,
    dataEnd,
  }
}

/**
 * Parse workbook menjadi satu atau beberapa blok laporan pada sheet yang sama.
 */
export function parseWorkbook(arrayBuffer) {
  const workbook = XLSX.read(arrayBuffer, { type: 'array', cellDates: true, raw: false })
  const sheetName = workbook.SheetNames[0]
  if (!sheetName) throw new Error('Workbook tidak memiliki sheet.')

  const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
    header: 1,
    defval: null,
    blankrows: false,
    raw: false,
  })
  if (!rows.length) throw new Error('Sheet kosong atau tidak dapat dibaca.')

  const candidates = findHeaderCandidates(rows)
  if (!candidates.length) {
    throw new Error('Header tabel tidak ditemukan. Pastikan ada kolom NAMA KLIEN, SCHEDULE ANGSURAN, dan TGL BAYAR.')
  }

  const blocks = []
  let previousEnd = 0

  candidates.forEach((candidate, index) => {
    const endRow = index + 1 < candidates.length ? candidates[index + 1].headerRow : rows.length
    const block = parseBlock(rows, candidate, endRow, index, previousEnd)
    previousEnd = block.dataEnd
    blocks.push(block)
  })

  const labelCounts = {}
  const seenMonths = new Set()
  const allMonths = []
  const allClients = []

  blocks.forEach((block) => {
    const base = block.instansi || `Blok ${block.index + 1}`
    labelCounts[base] = (labelCounts[base] || 0) + 1
    block.label = labelCounts[base] > 1 ? `${base} (Blok ${block.index + 1})` : base

    block.months.forEach((month) => {
      if (!seenMonths.has(month.name)) {
        seenMonths.add(month.name)
        allMonths.push(month)
      }
    })

    block.clients.forEach((client) => {
      allClients.push({
        ...client,
        blockId: block.id,
        blockLabel: block.label,
        instansi: block.instansi || block.label,
      })
    })
  })

  if (!allClients.length) {
    throw new Error('Tidak ada baris data tagihan yang valid pada file tersebut.')
  }

  return {
    sheetName,
    blocks,
    months: allMonths,
    clients: allClients,
    headerInfo: blocks[0].headerInfo,
  }
}

export function parseExcelFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        resolve(parseWorkbook(reader.result))
      } catch (error) {
        reject(error)
      }
    }
    reader.onerror = () => reject(new Error('Gagal membaca file. Silakan coba lagi.'))
    reader.readAsArrayBuffer(file)
  })
}

export { MONTH_INDEX }
