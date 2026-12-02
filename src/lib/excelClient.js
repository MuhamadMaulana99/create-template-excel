function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Gagal membaca file. Silakan coba lagi.'))
    reader.readAsArrayBuffer(file)
  })
}

/**
 * Membaca file Excel di Web Worker supaya proses parsing tidak memblokir UI.
 */
export async function parseExcelFile(file) {
  const buffer = await readFileAsArrayBuffer(file)

  if (typeof Worker === 'undefined') {
    throw new Error('Browser ini belum mendukung pemrosesan latar belakang (Web Worker).')
  }

  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./excel.worker.js', import.meta.url), { type: 'module' })
    let settled = false

    const finish = (callback, value) => {
      if (settled) return
      settled = true
      worker.terminate()
      callback(value)
    }

    worker.onmessage = (event) => {
      const data = event.data
      if (data?.ok) finish(resolve, data.result)
      else finish(reject, new Error(data?.error || 'Gagal memparse file Excel.'))
    }

    worker.onerror = (event) => {
      event.preventDefault?.()
      finish(reject, new Error(event.message || 'Gagal memproses file Excel.'))
    }

    worker.onmessageerror = () => finish(reject, new Error('Hasil parsing file tidak dapat dibaca.'))

    worker.postMessage({ buffer }, [buffer])
  })
}
