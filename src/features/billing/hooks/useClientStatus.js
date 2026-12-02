import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MAX_CONTACT_HISTORY, normalizeContactLog } from '../lib/contactLog.js'
import { normalizePhone } from '../lib/format.js'
import { fallbackCopy } from '../lib/clipboard.js'
import {
  CONTACTED_STORAGE_KEY,
  PAYMENT_STORAGE_KEY,
  contactKey,
  contactScope,
  readContactedMap,
  readPaymentMap,
} from '../lib/storage.js'

export function useClientStatus({ fileName, monthName, year, setError }) {
  const [overrides, setOverrides] = useState({})
  const [copied, setCopied] = useState(() => new Set())
  const [contactedMap, setContactedMap] = useState(readContactedMap)
  const [paymentMap, setPaymentMap] = useState(readPaymentMap)
  const [undoContact, setUndoContact] = useState(null)
  const [flashId, setFlashId] = useState(null)
  const flashTimer = useRef(null)
  const undoTimer = useRef(null)
  const contactedMapRef = useRef(contactedMap)

  useEffect(() => {
    contactedMapRef.current = contactedMap
  }, [contactedMap])

  useEffect(
    () => () => {
      clearTimeout(flashTimer.current)
      clearTimeout(undoTimer.current)
    },
    [],
  )

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(CONTACTED_STORAGE_KEY, JSON.stringify(contactedMap))
    } catch {
      // localStorage bisa diblokir; status tetap berlaku selama halaman dibuka.
    }
  }, [contactedMap])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(PAYMENT_STORAGE_KEY, JSON.stringify(paymentMap))
    } catch {
      // Status pembayaran tetap berlaku selama halaman dibuka.
    }
  }, [paymentMap])

  const patchClient = useCallback((id, patch) => {
    setOverrides((previous) => ({ ...previous, [id]: { ...previous[id], ...patch } }))
    setCopied((previous) => {
      if (!previous.has(id)) return previous
      const next = new Set(previous)
      next.delete(id)
      return next
    })
  }, [])

  const resetClient = useCallback((id) => {
    setOverrides((previous) => {
      if (!(id in previous)) return previous
      const next = { ...previous }
      delete next[id]
      return next
    })
    setCopied((previous) => {
      if (!previous.has(id)) return previous
      const next = new Set(previous)
      next.delete(id)
      return next
    })
  }, [])

  /** Perubahan yang memengaruhi isi pesan membuat salinan lama tidak relevan. */
  const resetGenerated = useCallback(() => {
    setOverrides((previous) => {
      const next = {}
      Object.entries(previous).forEach(([id, value]) => {
        const { message, ...rest } = value
        if (Object.keys(rest).length) next[id] = rest
      })
      return next
    })
    setCopied(new Set())
    setFlashId(null)
  }, [])

  /** Dicatat saat WA dibuka atau penandaan manual; kartu keluar dari filter "belum bayar". */
  const markContacted = useCallback(
    (id, via = 'whatsapp', label = '') => {
      const key = contactKey(fileName, monthName, year, id)
      const previousLog = normalizeContactLog(contactedMapRef.current[key])
      const at = new Date().toISOString()
      const nextLog = {
        count: (previousLog?.count || 0) + 1,
        lastAt: at,
        via,
        history: [...(previousLog?.history || []), { at, via }].slice(-MAX_CONTACT_HISTORY),
      }
      setContactedMap((previous) => ({ ...previous, [key]: nextLog }))
      setUndoContact({ key, previousLog, label })
      clearTimeout(undoTimer.current)
      undoTimer.current = setTimeout(() => setUndoContact(null), 6000)
    },
    [fileName, monthName, year],
  )

  const undoMarkContacted = () => {
    if (!undoContact) return
    setContactedMap((previous) => {
      const next = { ...previous }
      if (undoContact.previousLog) next[undoContact.key] = undoContact.previousLog
      else delete next[undoContact.key]
      return next
    })
    setUndoContact(null)
    clearTimeout(undoTimer.current)
  }

  const openWhatsApp = useCallback(
    (client) => {
      const phone = normalizePhone(client.phone)
      if (!phone) return
      const url = `https://wa.me/${phone}?text=${encodeURIComponent(client.message)}`
      window.open(url, '_blank', 'noopener,noreferrer')
      markContacted(client.id, 'whatsapp', client.override?.name || client.displayName)
    },
    [markContacted],
  )

  const unmarkContacted = useCallback(
    (id) => {
      const key = contactKey(fileName, monthName, year, id)
      setContactedMap((previous) => {
        if (!(key in previous)) return previous
        const next = { ...previous }
        delete next[key]
        return next
      })
      setUndoContact(null)
      clearTimeout(undoTimer.current)
    },
    [fileName, monthName, year],
  )

  const toggleContact = useCallback(
    (client) => {
      if (client.isContacted) {
        unmarkContacted(client.id)
        return
      }
      markContacted(client.id, 'manual', client.override?.name || client.displayName)
    },
    [markContacted, unmarkContacted],
  )

  const togglePayment = useCallback(
    (client) => {
      const key = contactKey(fileName, monthName, year, client.id)
      setPaymentMap((previous) => ({ ...previous, [key]: client.isPaid ? 'unpaid' : 'paid' }))
      setCopied((previous) => {
        if (!previous.has(client.id)) return previous
        const next = new Set(previous)
        next.delete(client.id)
        return next
      })
    },
    [fileName, monthName, year],
  )

  const resetContacted = useCallback(() => {
    const prefix = `${contactScope(fileName, monthName, year)}|`
    setContactedMap((previous) => {
      const next = { ...previous }
      Object.keys(next).forEach((key) => {
        if (key.startsWith(prefix)) delete next[key]
      })
      return next
    })
    setUndoContact(null)
    clearTimeout(undoTimer.current)
  }, [fileName, monthName, year])

  const resetPayments = useCallback(() => {
    const prefix = `${contactScope(fileName, monthName, year)}|`
    setPaymentMap((previous) => {
      const next = { ...previous }
      let changed = false
      Object.keys(next).forEach((key) => {
        if (key.startsWith(prefix)) {
          delete next[key]
          changed = true
        }
      })
      return changed ? next : previous
    })
  }, [fileName, monthName, year])

  const resetAllStatus = useCallback(() => {
    setOverrides({})
    setCopied(new Set())
    setFlashId(null)
    resetContacted()
    resetPayments()
  }, [resetContacted, resetPayments])

  const hasPaymentOverride = useMemo(() => {
    const prefix = `${contactScope(fileName, monthName, year)}|`
    return Object.keys(paymentMap).some((key) => key.startsWith(prefix))
  }, [paymentMap, fileName, monthName, year])

  const copyText = useCallback(async (text, id) => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text)
      else fallbackCopy(text)
      setCopied((previous) => new Set(previous).add(id))
      setFlashId(id)
      clearTimeout(flashTimer.current)
      flashTimer.current = setTimeout(() => setFlashId(null), 2200)
    } catch (err) {
      setError('Gagal menyalin teks. Coba pilih dan salin manual dari kolom preview.')
    }
  }, [setError])

  const resetForUpload = useCallback(() => {
    setOverrides({})
    setCopied(new Set())
    setFlashId(null)
    setUndoContact(null)
    clearTimeout(undoTimer.current)
  }, [])

  const hydrateStatus = useCallback((next = {}) => {
    if (next.overrides && typeof next.overrides === 'object' && !Array.isArray(next.overrides)) {
      setOverrides(next.overrides)
    }
    if (next.contactedMap && typeof next.contactedMap === 'object' && !Array.isArray(next.contactedMap)) {
      setContactedMap(next.contactedMap)
      contactedMapRef.current = next.contactedMap
    }
    if (next.paymentMap && typeof next.paymentMap === 'object' && !Array.isArray(next.paymentMap)) {
      setPaymentMap(next.paymentMap)
    }
  }, [])

  return {
    overrides,
    copied,
    contactedMap,
    paymentMap,
    undoContact,
    flashId,
    hasPaymentOverride,
    patchClient,
    resetClient,
    resetGenerated,
    openWhatsApp,
    toggleContact,
    togglePayment,
    resetContacted,
    resetAllStatus,
    copyText,
    undoMarkContacted,
    resetForUpload,
    hydrateStatus,
  }
}
