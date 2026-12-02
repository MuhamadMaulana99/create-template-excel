import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { PAGE_SIZE } from '../lib/constants.js'
import { buildClients } from '../lib/clients.js'
import { contactScope, readViewMode, VIEW_STORAGE_KEY } from '../lib/storage.js'
import {
  buildBlockOptions,
  computeStats,
  deriveClientsWithCache,
  filterClients,
} from '../lib/selectors.js'

export function useClientList({
  parsed,
  fileName,
  blockId,
  monthName,
  year,
  referenceDate,
  fallbackDay,
  bankText,
  greetingMode,
  overrides,
  contactedMap,
  paymentMap,
}) {
  const [statusTab, setStatusTab] = useState('untagged')
  const [query, setQuery] = useState('')
  const [viewMode, setViewMode] = useState(readViewMode)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const deferredQuery = useDeferredValue(query)
  const clientsCacheRef = useRef(new Map())

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, viewMode)
    } catch {
      // Abaikan jika penyimpanan tampilan tidak tersedia.
    }
  }, [viewMode])

  const scopedParsed = useMemo(() => {
    if (!parsed) return null
    return {
      ...parsed,
      clients: parsed.clients.filter((client) => blockId === 'all' || client.blockId === blockId),
    }
  }, [parsed, blockId])

  const blockOptions = useMemo(() => buildBlockOptions(parsed), [parsed])
  const selectedBlock = blockOptions.find((option) => option.id === blockId) ?? blockOptions[0]

  const baseClients = useMemo(
    () =>
      buildClients(scopedParsed, {
        monthName,
        year,
        referenceDate,
        fallbackDay: Number(fallbackDay) || 14,
        bankText,
      }),
    [scopedParsed, monthName, year, referenceDate, fallbackDay, bankText],
  )

  /**
   * Objek klien dipertahankan selama datanya tidak berubah supaya React.memo
   * pada ClientCard benar-benar melewati render kartu yang tidak terpengaruh.
   */
  const clients = useMemo(() => {
    const scopePrefix = `${contactScope(fileName, monthName, year)}|`
    const result = deriveClientsWithCache({
      cache: clientsCacheRef.current,
      baseClients,
      overrides,
      contactedMap,
      paymentMap,
      scopePrefix,
      greetingMode,
      bankText,
    })
    clientsCacheRef.current = result.cache
    return result.clients
  }, [baseClients, overrides, bankText, greetingMode, contactedMap, paymentMap, fileName, monthName, year])

  const filtered = useMemo(() => {
    const needle = deferredQuery.trim().toLowerCase()
    return filterClients(clients, statusTab, needle)
  }, [clients, statusTab, deferredQuery])

  const visibleClients = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount])
  const remainingCount = filtered.length - visibleClients.length

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [parsed, fileName, blockId, monthName, year, statusTab, deferredQuery])

  const stats = useMemo(() => computeStats(clients, filtered, parsed), [filtered, clients, parsed])

  const loadMore = () => setVisibleCount((count) => count + PAGE_SIZE)

  const resetForUpload = useCallback(() => {
    setStatusTab('untagged')
    setQuery('')
  }, [])

  return {
    statusTab,
    setStatusTab,
    query,
    setQuery,
    viewMode,
    setViewMode,
    visibleClients,
    filtered,
    remainingCount,
    stats,
    blockOptions,
    selectedBlock,
    loadMore,
    resetForUpload,
  }
}
