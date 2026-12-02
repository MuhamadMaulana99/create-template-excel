export const DEFAULT_BANK_TEXT = [
  'BCA 8990064718 a/n Dadan Sudrajat',
  'BRI 050901039039507 a/n Dadan Sudrajat',
  'Mandiri 1280006344912 a/n Dadan Sudrajat',
].join('\n\n')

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

export function buildMessage({ status, name, greeting, nth, amount, dueDateText, ket, bankText }) {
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
