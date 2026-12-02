import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Button from '@mui/material/Button'
import { AlertCircle, RotateCcw } from 'lucide-react'
import Dropzone from './features/upload/components/Dropzone.jsx'
import { parseExcelFile } from './features/upload/services/excelClient.js'
import PageHeader from './features/billing/components/PageHeader.jsx'
import UploadedFilePanel from './features/billing/components/UploadedFilePanel.jsx'
import BillingControls from './features/billing/components/BillingControls.jsx'
import BillingSummary from './features/billing/components/BillingSummary.jsx'
import ClientListSection from './features/billing/components/ClientListSection.jsx'
import SettingsDrawer from './features/billing/components/SettingsDrawer.jsx'
import { preloadDateField } from './features/billing/components/dateFieldLazy.js'
import { todayInputValue } from './features/billing/lib/format.js'
import { useBillingSettings } from './features/billing/hooks/useBillingSettings.js'
import { useClientStatus } from './features/billing/hooks/useClientStatus.js'
import { useClientList } from './features/billing/hooks/useClientList.js'
import { useWorkspaceSession } from './features/billing/hooks/useWorkspaceSession.js'
import {
  WORKSPACE_VERSION,
  saveFileRecord,
  saveParsedData,
} from './features/billing/services/workspaceStore.js'
import { exportBillingReport } from './features/billing/services/reportExport.js'

export default function App() {
  const [parsed, setParsed] = useState(null)
  const [fileName, setFileName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const previousDate = useRef(null)

  const settings = useBillingSettings()
  const status = useClientStatus({
    fileName,
    monthName: settings.monthName,
    year: settings.year,
    setError,
  })
  const list = useClientList({
    parsed,
    fileName,
    blockId: settings.blockId,
    monthName: settings.monthName,
    year: settings.year,
    referenceDate: settings.referenceDate,
    fallbackDay: settings.fallbackDay,
    bankText: settings.bankText,
    greetingMode: settings.greetingMode,
    overrides: status.overrides,
    contactedMap: status.contactedMap,
    paymentMap: status.paymentMap,
  })

  const restoreWorkspace = useCallback(
    (data, state, fileRecord) => {
      if (!data?.parsed || !Array.isArray(data.parsed.clients)) return

      const compatibleState =
        state && (!state.fileName || state.fileName === data.fileName) ? state : null
      const restoredSettings = { ...(compatibleState?.settings || {}) }

      if (!data.parsed.months?.some((month) => month.name === restoredSettings.monthName)) {
        restoredSettings.monthName = data.parsed.months?.[data.parsed.months.length - 1]?.name
      }
      const blockIds = ['all', ...(data.parsed.blocks || []).map((block) => block.id)]
      if (!blockIds.includes(restoredSettings.blockId)) restoredSettings.blockId = 'all'

      const fileInfo =
        data.fileInfo ||
        (fileRecord
          ? {
              name: fileRecord.name,
              type: fileRecord.type,
              lastModified: fileRecord.lastModified,
              size: fileRecord.size,
            }
          : null)

      setParsed(data.parsed)
      setFileName(fileInfo?.name || data.fileName || '')
      settings.hydrateSettings(restoredSettings)
      status.hydrateStatus({
        overrides: compatibleState?.overrides,
        contactedMap: compatibleState?.contactedMap,
        paymentMap: compatibleState?.paymentMap,
      })
      list.hydrateList(compatibleState || {})

      const restoredRealtime = restoredSettings.realtime !== false
      const restoredManualDate = restoredSettings.manualDate || todayInputValue()
      previousDate.current = restoredRealtime ? todayInputValue() : restoredManualDate
    },
    [settings.hydrateSettings, status.hydrateStatus, list.hydrateList],
  )

  const sessionState = useMemo(
    () => ({
      version: WORKSPACE_VERSION,
      savedAt: new Date().toISOString(),
      fileName,
      settings: {
        blockId: settings.blockId,
        monthName: settings.monthName,
        year: settings.year,
        realtime: settings.realtime,
        manualDate: settings.manualDate,
        fallbackDay: settings.fallbackDay,
        greetingMode: settings.greetingMode,
        bankText: settings.bankText,
      },
      overrides: status.overrides,
      contactedMap: status.contactedMap,
      paymentMap: status.paymentMap,
      statusTab: list.statusTab,
      query: list.query,
      filters: list.filters,
      viewMode: list.viewMode,
    }),
    [
      fileName,
      settings.blockId,
      settings.monthName,
      settings.year,
      settings.realtime,
      settings.manualDate,
      settings.fallbackDay,
      settings.greetingMode,
      settings.bankText,
      status.overrides,
      status.contactedMap,
      status.paymentMap,
      list.statusTab,
      list.query,
      list.filters,
      list.viewMode,
    ],
  )

  const { restoring } = useWorkspaceSession({
    state: sessionState,
    enabled: Boolean(parsed),
    onRestore: restoreWorkspace,
  })

  useEffect(() => {
    if (previousDate.current == null) {
      previousDate.current = settings.referenceDate
      return
    }
    if (previousDate.current !== settings.referenceDate) {
      previousDate.current = settings.referenceDate
      status.resetGenerated()
    }
  }, [settings.referenceDate, status.resetGenerated])

  const handleFile = useCallback(
    async (file) => {
      if (!/\.(xlsx|xls)$/i.test(file.name)) {
        setError('Format file tidak didukung. Gunakan file .xlsx atau .xls.')
        return
      }
      setLoading(true)
      setError('')
      setSettingsOpen(false)
      // Unduh date picker bersamaan dengan parsing agar dashboard tampil tanpa jeda.
      preloadDateField().catch(() => {})
      try {
        const result = await parseExcelFile(file)
        const fileInfo = {
          name: file.name,
          type: file.type,
          lastModified: file.lastModified,
          size: file.size,
        }
        const todayValue = settings.resetForUpload(result.months)
        setParsed(result)
        setFileName(file.name)
        status.resetForUpload()
        list.resetForUpload()
        previousDate.current = todayValue

        let fileBuffer = null
        try {
          fileBuffer = await file.arrayBuffer()
        } catch {
          // File tetap bisa dipakai walau buffer tidak tersedia untuk disimpan.
        }

        const saves = [
          saveParsedData({
            version: WORKSPACE_VERSION,
            savedAt: new Date().toISOString(),
            parsed: result,
            fileName: file.name,
            fileInfo,
          }).catch(() => {}),
        ]
        if (fileBuffer) {
          saves.push(saveFileRecord({ ...fileInfo, buffer: fileBuffer }).catch(() => {}))
        }
        await Promise.all(saves)
      } catch (err) {
        setError(err?.message || 'Gagal memparse file Excel.')
      } finally {
        setLoading(false)
      }
    },
    [settings.resetForUpload, status.resetForUpload, list.resetForUpload],
  )

  const showResetAll =
    Object.keys(status.overrides).length > 0 ||
    status.copied.size > 0 ||
    list.stats.contacted > 0 ||
    status.hasPaymentOverride

  const handleCopyAll = () =>
    status.copyText(list.filtered.map((client) => client.message).join('\n\n---\n\n'), 'all')

  const handleExportExcel = useCallback(async () => {
    if (!list.filtered.length || exporting) return
    setExporting(true)
    setError('')
    try {
      await exportBillingReport({
        clients: list.clients,
        fileName,
        sheetName: parsed?.sheetName || '',
        monthName: settings.monthName,
        year: settings.year,
        blockLabel: list.selectedBlock?.label || 'Semua Instansi/Blok',
        referenceDate: settings.referenceDate,
      })
    } catch (err) {
      setError(err?.message || 'Gagal membuat laporan Excel.')
    } finally {
      setExporting(false)
    }
  }, [
    list.clients,
    fileName,
    parsed,
    settings.monthName,
    settings.year,
    settings.referenceDate,
    list.selectedBlock,
    exporting,
  ])

  const listActions = {
    copy: status.copyText,
    copyAll: handleCopyAll,
    exportExcel: handleExportExcel,
    exporting,
    whatsapp: status.openWhatsApp,
    patch: status.patchClient,
    reset: status.resetClient,
    toggleContact: status.toggleContact,
    togglePaid: status.togglePayment,
    loadMore: list.loadMore,
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <PageHeader realtime={settings.realtime} onOpenSettings={() => setSettingsOpen(true)} />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span className="flex-1">{error}</span>
            <Button type="button" size="small" color="error" onClick={() => setError('')}>
              Tutup
            </Button>
          </div>
        )}

        {!parsed ? (
          <section className="mx-auto max-w-3xl space-y-5 pt-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Unggah laporan pemesanan kacamata
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-sm text-slate-500">
                Beberapa blok / instansi dalam satu sheet dapat diproses sekaligus. Status jatuh tempo
                dihitung terhadap tanggal hari ini secara langsung.
              </p>
            </div>
            <Dropzone onFile={handleFile} />
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ['01', 'Upload Excel', 'Multi-blok, header bertingkat, dan kolom bulan dinamis.'],
                ['02', 'Atur Tagihan', 'Pilih instansi, bulan, tahun, dan filter klien.'],
                ['03', 'Salin / Kirim', 'Edit sapaan & pesan, lalu salin atau buka WhatsApp.'],
              ].map(([step, title, description]) => (
                <div key={step} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <span className="text-xs font-bold text-emerald-600">{step}</span>
                  <p className="mt-1 text-sm font-semibold text-slate-800">{title}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <>
            <section className="space-y-4">
              <UploadedFilePanel parsed={parsed} fileName={fileName} onFile={handleFile} />
              <BillingControls
                parsed={parsed}
                settings={settings}
                blockOptions={list.blockOptions}
                selectedBlock={list.selectedBlock}
                onResetGenerated={status.resetGenerated}
              />
            </section>

            <BillingSummary stats={list.stats} />

            <ClientListSection
              filteredCount={list.filtered.length}
              visibleClients={list.visibleClients}
              remainingCount={list.remainingCount}
              stats={list.stats}
              referenceDate={settings.referenceDate}
              statusTab={list.statusTab}
              onStatusTabChange={list.setStatusTab}
              viewMode={list.viewMode}
              onViewModeChange={list.setViewMode}
              flashId={status.flashId}
              copied={status.copied}
              query={list.query}
              onQueryChange={list.setQuery}
              filters={list.filters}
              onFilterChange={list.updateFilter}
              onResetFilters={list.resetFilters}
              hasActiveFilters={list.hasActiveFilters}
              actions={listActions}
            />

            <SettingsDrawer
              open={settingsOpen}
              onClose={() => setSettingsOpen(false)}
              parsed={parsed}
              settings={settings}
              stats={list.stats}
              showResetAll={showResetAll}
              onResetGenerated={status.resetGenerated}
              onResetContacted={status.resetContacted}
              onResetAllStatus={status.resetAllStatus}
            />
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        Seluruh data diproses di browser Anda · tidak ada file yang diunggah ke server
      </footer>

      {status.undoContact && (
        <div className="fixed bottom-6 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl">
          <RotateCcw size={16} className="shrink-0 text-amber-300" />
          <span className="min-w-0 flex-1 truncate">
            {status.undoContact.label
              ? `${status.undoContact.label} ditandai sudah ditagih`
              : 'Status penagihan diperbarui'}
          </span>
          <Button
            type="button"
            size="small"
            onClick={status.undoMarkContacted}
            sx={{
              flexShrink: 0,
              color: '#ffffff',
              backgroundColor: 'rgba(255,255,255,0.12)',
              '&:hover': { backgroundColor: 'rgba(255,255,255,0.22)' },
            }}
          >
            Undo
          </Button>
        </div>
      )}

      {(loading || restoring) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-sm">
          <div className="flex items-center gap-3 rounded-2xl bg-white px-6 py-4 text-sm font-semibold text-slate-700 shadow-xl">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
            {restoring ? 'Memuat sesi tersimpan…' : 'Membaca laporan Excel…'}
          </div>
        </div>
      )}
    </div>
  )
}
