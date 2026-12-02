import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_TABLE_FILTERS, PAGE_SIZE } from '../lib/constants.js'
import { buildClients } from '../lib/clients.js'
import { contactScope, readViewMode, VIEW_STORAGE_KEY } from '../lib/storage.js'
import {
  buildBlockOptions,
  computeStats,
  deriveClientsWithCache,
  filterClients,
  sortClients,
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
  const [filters, setFilters] = useState(DEFAULT_TABLE_FILTERS)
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
    const result = filterClients(clients, statusTab, needle, filters, referenceDate)
    return sortClients(result, filters.sortBy)
  }, [clients, statusTab, deferredQuery, filters, referenceDate])

  const visibleClients = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount])
  const remainingCount = filtered.length - visibleClients.length

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [parsed, fileName, blockId, monthName, year, statusTab, deferredQuery, filters])

  const stats = useMemo(() => computeStats(clients, filtered, parsed), [filtered, clients, parsed])

  const loadMore = () => setVisibleCount((count) => count + PAGE_SIZE)

  const updateFilter = useCallback((key, value) => {
    setFilters((previous) => {
      if (previous[key] === value) return previous
      return { ...previous, [key]: value }
    })
  }, [])

  const resetFilters = useCallback(() => setFilters(DEFAULT_TABLE_FILTERS), [])

  const hasActiveFilters = useMemo(
    () => Object.keys(DEFAULT_TABLE_FILTERS).some((key) => filters[key] !== DEFAULT_TABLE_FILTERS[key]),
    [filters],
  )

  const resetForUpload = useCallback(() => {
    setStatusTab('untagged')
    setQuery('')
    setFilters(DEFAULT_TABLE_FILTERS)
  }, [])

  const hydrateList = useCallback((next = {}) => {
    if (['all', 'untagged', 'tagged', 'unpaid', 'paid'].includes(next.statusTab)) {
      setStatusTab(next.statusTab)
    }
    if (typeof next.query === 'string') setQuery(next.query)
    if (next.filters && typeof next.filters === 'object' && !Array.isArray(next.filters)) {
      setFilters({ ...DEFAULT_TABLE_FILTERS, ...next.filters })
    }
    if (next.viewMode === 'cards' || next.viewMode === 'table') setViewMode(next.viewMode)
  }, [])

  return {
    statusTab,
    setStatusTab,
    query,
    setQuery,
    filters,
    updateFilter,
    resetFilters,
    hasActiveFilters,
    viewMode,
    setViewMode,
    clients,
    visibleClients,
    filtered,
    remainingCount,
    stats,
    blockOptions,
    selectedBlock,
    loadMore,
    resetForUpload,
    hydrateList,
  }
}
