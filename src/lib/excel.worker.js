import { parseWorkbook } from './excel.js'

self.onmessage = (event) => {
  try {
    const result = parseWorkbook(event.data?.buffer)
    self.postMessage({ ok: true, result })
  } catch (error) {
    self.postMessage({ ok: false, error: error?.message || 'Gagal memparse file Excel.' })
  }
}
