import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_BANK_TEXT } from '../lib/messages.js'
import { currentMonthName } from '../lib/months.js'
import { todayInputValue } from '../lib/format.js'

export function useBillingSettings() {
  const [blockId, setBlockId] = useState('all')
  const [monthName, setMonthName] = useState(currentMonthName() || '')
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [realtime, setRealtime] = useState(true)
  const [manualDate, setManualDate] = useState(todayInputValue())
  const [today, setToday] = useState(todayInputValue)
  const [fallbackDay, setFallbackDay] = useState('14')
  const [greetingMode, setGreetingMode] = useState('auto')
  const [bankText, setBankText] = useState(DEFAULT_BANK_TEXT)
  const [showBank, setShowBank] = useState(false)

  // Tanggal cukup diperbarui saat harinya benar-benar berganti, bukan tiap detik.
  useEffect(() => {
    const syncToday = () => {
      const next = todayInputValue()
      setToday((previous) => (previous === next ? previous : next))
    }
    syncToday()
    const timer = setInterval(syncToday, 30_000)
    window.addEventListener('focus', syncToday)
    document.addEventListener('visibilitychange', syncToday)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', syncToday)
      document.removeEventListener('visibilitychange', syncToday)
    }
  }, [])

  const referenceDate = realtime ? today : manualDate

  const resetForUpload = useCallback((months) => {
    const current = currentMonthName()
    const todayValue = todayInputValue()
    setBlockId('all')
    setMonthName(
      months.some((month) => month.name === current) ? current : months[months.length - 1].name,
    )
    setRealtime(true)
    setManualDate(todayValue)
    setToday(todayValue)
    return todayValue
  }, [])

  const hydrateSettings = useCallback((next = {}) => {
    if (next.blockId) setBlockId(next.blockId)
    if (next.monthName) setMonthName(next.monthName)
    if (next.year) setYear(String(next.year))
    if (typeof next.realtime === 'boolean') setRealtime(next.realtime)
    if (next.manualDate) setManualDate(next.manualDate)
    if (next.fallbackDay !== undefined && next.fallbackDay !== null) setFallbackDay(String(next.fallbackDay))
    if (next.greetingMode) setGreetingMode(next.greetingMode)
    if (typeof next.bankText === 'string') setBankText(next.bankText)
    if (typeof next.showBank === 'boolean') setShowBank(next.showBank)
  }, [])

  return {
    blockId,
    setBlockId,
    monthName,
    setMonthName,
    year,
    setYear,
    realtime,
    setRealtime,
    manualDate,
    setManualDate,
    fallbackDay,
    setFallbackDay,
    greetingMode,
    setGreetingMode,
    bankText,
    setBankText,
    showBank,
    setShowBank,
    referenceDate,
    resetForUpload,
    hydrateSettings,
  }
}
