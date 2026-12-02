import { CONTACT_VIA_LABELS } from '../lib/contactLog.js'

const CURRENCY_FORMAT = '"Rp"#,##0'
const FONT_NAME = 'Calibri'

const baseStyle = {
  font: { name: FONT_NAME, sz: 10, color: { rgb: '0F172A' } },
  border: {
    top: { style: 'thin', color: { rgb: 'D1D5DB' } },
    bottom: { style: 'thin', color: { rgb: 'D1D5DB' } },
    left: { style: 'thin', color: { rgb: 'D1D5DB' } },
    right: { style: 'thin', color: { rgb: 'D1D5DB' } },
  },
  alignment: { vertical: 'center', wrapText: false },
  fill: { patternType: 'solid', fgColor: { rgb: 'FFFFFF' } },
}

const altStyle = {
  ...baseStyle,
  fill: { patternType: 'solid', fgColor: { rgb: 'F8FAFC' } },
}

const currencyStyle = {
  ...baseStyle,
  alignment: { horizontal: 'right', vertical: 'center' },
  numFmt: CURRENCY_FORMAT,
}

const DUE_LABELS = {
  overdue: 'Sudah jatuh tempo',
  upcoming: 'Akan jatuh tempo',
}

function mergeStyle(base, extra = {}) {
  return {
    ...base,
    ...extra,
    font: { ...(base.font || {}), ...(extra.font || {}) },
    fill: extra.fill ?? base.fill,
    border: extra.border ?? base.border,
    alignment: { ...(base.alignment || {}), ...(extra.alignment || {}) },
  }
}

function statusStyle(base, fill, color) {
  return mergeStyle(base, {
    fill: { patternType: 'solid', fgColor: { rgb: fill } },
    font: { ...(base.font || {}), bold: true, color: { rgb: color } },
    alignment: { horizontal: 'center', vertical: 'center' },
  })
}

function makeAccentStyles(theme) {
  return {
    title: {
      font: { name: FONT_NAME, sz: 16, bold: true, color: { rgb: 'FFFFFF' } },
      fill: { patternType: 'solid', fgColor: { rgb: theme.title } },
      alignment: { horizontal: 'left', vertical: 'center', indent: 1 },
    },
    subtitle: {
      font: { name: FONT_NAME, sz: 10, italic: true, color: { rgb: theme.title } },
      fill: { patternType: 'solid', fgColor: { rgb: theme.soft } },
      alignment: { horizontal: 'left', vertical: 'center', indent: 1 },
      border: { bottom: { style: 'thin', color: { rgb: theme.header } } },
    },
    header: {
      font: { name: FONT_NAME, sz: 10, bold: true, color: { rgb: 'FFFFFF' } },
      border: {
        top: { style: 'thin', color: { rgb: theme.title } },
        bottom: { style: 'thin', color: { rgb: theme.title } },
        left: { style: 'thin', color: { rgb: theme.title } },
        right: { style: 'thin', color: { rgb: theme.title } },
      },
      alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
      fill: { patternType: 'solid', fgColor: { rgb: theme.header } },
    },
    total: {
      ...baseStyle,
      font: { name: FONT_NAME, sz: 10, bold: true, color: { rgb: theme.title } },
      fill: { patternType: 'solid', fgColor: { rgb: theme.soft } },
      border: {
        ...baseStyle.border,
        top: { style: 'double', color: { rgb: theme.header } },
      },
    },
  }
}

function ensureCell(XLSX, sheet, row, column) {
  const address = XLSX.utils.encode_cell({ r: row, c: column })
  if (!sheet[address]) sheet[address] = { t: 's', v: '' }
  return sheet[address]
}

function styleCell(XLSX, sheet, row, column, style) {
  const cell = ensureCell(XLSX, sheet, row, column)
  cell.s = style
  if (style.numFmt) cell.z = style.numFmt
}

function styleRange(XLSX, sheet, row, columns, style) {
  columns.forEach((column) => styleCell(XLSX, sheet, row, column, style))
}

const capitalize = (value) => {
  const text = String(value || '').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

const formatDateTime = (value) => {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const formatIsoDate = (value) => {
  if (!value) return ''
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

function addStatusSheet(XLSX, workbook, options) {
  const { name, title, theme, subtitle, clients } = options

  const headers = [
    'No',
    'Instansi / Blok',
    'SPK',
    'Nama Klien',
    'Bagian',
    'No HP',
    'Angsuran ke-',
    'Nominal',
    'Jatuh Tempo',
    'Status Jatuh Tempo',
    'Status Bayar',
    'Sumber Bayar',
    'Status Tagih',
    'Jumlah Ditagih',
    'Terakhir Ditagih',
    'Via Terakhir',
    'Keterangan',
  ]

  const data = clients.map((client, index) => [
    index + 1,
    client.blockLabel || '-',
    client.spk || '-',
    client.override?.name || client.displayName || '-',
    client.bagian || '-',
    client.phone || '-',
    client.nth ?? '-',
    client.amount || 0,
    client.dueDateText || '-',
    DUE_LABELS[client.dueStatus] || '-',
    client.isPaid ? 'Sudah bayar' : 'Belum bayar',
    client.isPaid ? (client.ket === 'Lunas manual' ? 'Manual' : 'Excel') : '-',
    client.isContacted ? 'Sudah ditagih' : 'Belum ditagih',
    client.contactLog?.count || 0,
    formatDateTime(client.contactLog?.lastAt),
    CONTACT_VIA_LABELS[client.contactLog?.via] || '-',
    client.ket || '-',
  ])

  const totalAmount = clients.reduce((sum, client) => sum + client.amount, 0)
  const totalRow = clients.length
    ? ['TOTAL', '', '', '', '', '', '', totalAmount, '', '', '', '', '', '', '', '', '']
    : null

  const rows = [[title], [subtitle], [''], headers, ...data]
  if (totalRow) rows.push(totalRow)

  const sheet = XLSX.utils.aoa_to_sheet(rows)
  const lastColumn = headers.length - 1
  const headerRow = 3
  const dataStart = 4
  const accents = makeAccentStyles(theme)

  sheet['!cols'] = [
    { wch: 5 },
    { wch: 24 },
    { wch: 18 },
    { wch: 28 },
    { wch: 16 },
    { wch: 16 },
    { wch: 11 },
    { wch: 14 },
    { wch: 18 },
    { wch: 19 },
    { wch: 14 },
    { wch: 16 },
    { wch: 15 },
    { wch: 13 },
    { wch: 22 },
    { wch: 12 },
    { wch: 20 },
  ]
  sheet['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: lastColumn } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: lastColumn } },
  ]
  sheet['!autofilter'] = {
    ref: XLSX.utils.encode_range({
      s: { r: headerRow, c: 0 },
      e: { r: rows.length - 1 - (totalRow ? 1 : 0), c: lastColumn },
    }),
  }
  sheet['!rows'] = rows.map((_, row) => {
    if (row === 0) return { hpt: 30 }
    if (row === 1) return { hpt: 18 }
    if (row === 2) return { hpt: 6 }
    if (row === headerRow) return { hpt: 30 }
    return { hpt: 20 }
  })

  styleCell(XLSX, sheet, 0, 0, accents.title)
  styleCell(XLSX, sheet, 1, 0, accents.subtitle)
  styleRange(XLSX, sheet, headerRow, Array.from({ length: headers.length }, (_, i) => i), accents.header)

  data.forEach((row, dataIndex) => {
    const sheetRow = dataStart + dataIndex
    const base = dataIndex % 2 === 0 ? baseStyle : altStyle
    row.forEach((value, column) => {
      let style = base
      if (column === 7) {
        style = mergeStyle(base, {
          numFmt: CURRENCY_FORMAT,
          alignment: { horizontal: 'right', vertical: 'center' },
        })
      } else if ([0, 6, 13].includes(column)) {
        style = mergeStyle(base, { alignment: { horizontal: 'center', vertical: 'center' } })
      }

      if (column === 9) {
        style =
          value === 'Sudah jatuh tempo'
            ? statusStyle(style, 'FEE2E2', 'B91C1C')
            : statusStyle(style, 'DBEAFE', '1D4ED8')
      } else if (column === 10) {
        style =
          value === 'Sudah bayar'
            ? statusStyle(style, 'D1FAE5', '047857')
            : statusStyle(style, 'FEF3C7', 'B45309')
      } else if (column === 11) {
        if (value === 'Manual') style = statusStyle(style, 'EDE9FE', '6D28D9')
        else if (value === 'Excel') style = statusStyle(style, 'DBEAFE', '1D4ED8')
      } else if (column === 12) {
        style =
          value === 'Sudah ditagih'
            ? statusStyle(style, 'FEF3C7', 'B45309')
            : statusStyle(style, 'F1F5F9', '475569')
      }

      styleCell(XLSX, sheet, sheetRow, column, style)
    })
  })

  if (totalRow) {
    const sheetRow = dataStart + data.length
    totalRow.forEach((_, column) => {
      let style = accents.total
      if (column === 7) {
        style = mergeStyle(accents.total, {
          numFmt: CURRENCY_FORMAT,
          alignment: { horizontal: 'right', vertical: 'center' },
        })
      } else if ([0, 6, 13].includes(column)) {
        style = mergeStyle(accents.total, { alignment: { horizontal: 'center', vertical: 'center' } })
      }
      styleCell(XLSX, sheet, sheetRow, column, style)
    })
  }

  XLSX.utils.book_append_sheet(workbook, sheet, name)
}

export async function exportBillingReport({
  clients,
  fileName,
  sheetName,
  monthName,
  year,
  blockLabel,
  referenceDate,
}) {
  const module = await import('xlsx-js-style')
  const XLSX = module.default || module

  const period = `${capitalize(monthName)} ${year}`
  const scope = blockLabel || 'Semua Instansi/Blok'
  const source = fileName ? `Sumber: ${fileName}${sheetName ? ` (${sheetName})` : ''}` : ''
  const baseSubtitle = [period, scope, `Acuan ${formatIsoDate(referenceDate)}`, source].filter(Boolean).join(' · ')

  const sheetDefinitions = [
    {
      name: 'Semua Data',
      title: 'SEMUA DATA',
      theme: { title: '047857', header: '059669', soft: 'ECFDF5' },
      clients,
      note: 'Seluruh data pada lingkup ini',
    },
    {
      name: 'Belum Ditagih',
      title: 'BELUM DITAGIH',
      theme: { title: '1D4ED8', header: '2563EB', soft: 'EFF6FF' },
      clients: clients.filter((client) => !client.isPaid && !client.isContacted),
      note: 'Belum bayar & belum ditagih',
    },
    {
      name: 'Sudah Ditagih',
      title: 'SUDAH DITAGIH',
      theme: { title: 'B45309', header: 'D97706', soft: 'FFFBEB' },
      clients: clients.filter((client) => !client.isPaid && client.isContacted),
      note: 'Belum bayar & sudah ditagih',
    },
    {
      name: 'Belum Bayar',
      title: 'BELUM BAYAR',
      theme: { title: 'C2410C', header: 'EA580C', soft: 'FFF7ED' },
      clients: clients.filter((client) => !client.isPaid),
      note: 'Seluruh klien yang belum bayar',
    },
    {
      name: 'Sudah Bayar',
      title: 'SUDAH BAYAR',
      theme: { title: '047857', header: '059669', soft: 'ECFDF5' },
      clients: clients.filter((client) => client.isPaid),
      note: 'Seluruh klien yang sudah bayar',
    },
  ]

  const workbook = XLSX.utils.book_new()
  workbook.Props = {
    Title: 'Laporan Tagihan Optik Ready',
    Subject: `Laporan tagihan ${period}`,
    Author: 'Optik Ready',
    CreatedDate: new Date(),
  }

  sheetDefinitions.forEach((definition) => {
    addStatusSheet(XLSX, workbook, {
      name: definition.name,
      title: definition.title,
      theme: definition.theme,
      subtitle: `${baseSubtitle} · ${definition.note} · ${definition.clients.length} klien`,
      clients: definition.clients,
    })
  })

  const stamp = new Date()
  const timestamp = `${stamp.getFullYear()}${String(stamp.getMonth() + 1).padStart(2, '0')}${String(
    stamp.getDate(),
  ).padStart(2, '0')}-${String(stamp.getHours()).padStart(2, '0')}${String(stamp.getMinutes()).padStart(2, '0')}`
  const safeMonth = capitalize(monthName).replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '_')
  const safeYear = String(year || '').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '_')
  const filename = `Laporan-Tagihan_OptikReady_${safeMonth}-${safeYear}_${timestamp}.xlsx`

  XLSX.writeFile(workbook, filename, { compression: true })
  return filename
}
