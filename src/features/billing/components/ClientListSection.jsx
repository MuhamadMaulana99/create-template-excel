import { useState } from 'react'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import InputAdornment from '@mui/material/InputAdornment'
import Popover from '@mui/material/Popover'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import { BadgeCheck, ClipboardCheck, Download, LayoutGrid, List, ListFilter, Search } from 'lucide-react'
import { PAGE_SIZE } from '../lib/constants.js'
import ClientCard from './ClientCard.jsx'
import ClientTableFilters from './ClientTableFilters.jsx'
import CompactTable from './CompactTable.jsx'

const DUE_LABELS = {
  overdue: 'Sudah jatuh tempo',
  upcoming: 'Akan jatuh tempo',
}

const HISTORY_LABELS = {
  'count-1': 'Ditagih 1×',
  'count-2': 'Ditagih 2×',
  'count-3': 'Ditagih 3×',
  'count-4-plus': 'Ditagih ≥4×',
  stale: 'Terakhir > 7 hari',
}

const SORT_LABELS = {
  'name-asc': 'Nama A–Z',
  'name-desc': 'Nama Z–A',
  'amount-desc': 'Nominal terbesar',
  'amount-asc': 'Nominal terkecil',
  'due-asc': 'Jatuh tempo terdekat',
  'due-desc': 'Jatuh tempo terjauh',
  'contact-desc': 'Terakhir ditagih terbaru',
  'contact-asc': 'Terakhir ditagih terlama',
}

const formatIsoDate = (value) => {
  if (!value) return ''
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

export default function ClientListSection({
  filteredCount,
  visibleClients,
  remainingCount,
  stats,
  referenceDate,
  statusTab,
  onStatusTabChange,
  viewMode,
  onViewModeChange,
  flashId,
  copied,
  query,
  onQueryChange,
  filters,
  onFilterChange,
  onResetFilters,
  hasActiveFilters,
  actions,
}) {
  const [filterAnchor, setFilterAnchor] = useState(null)

  const activeFilters = []
  if (filters.dueStatus !== 'all') {
    activeFilters.push({
      key: 'dueStatus',
      label: `Jatuh tempo: ${DUE_LABELS[filters.dueStatus] || filters.dueStatus}`,
      clear: () => onFilterChange('dueStatus', 'all'),
    })
  }
  if (filters.dueFrom) {
    activeFilters.push({
      key: 'dueFrom',
      label: `Dari ${formatIsoDate(filters.dueFrom)}`,
      clear: () => onFilterChange('dueFrom', ''),
    })
  }
  if (filters.dueTo) {
    activeFilters.push({
      key: 'dueTo',
      label: `Sampai ${formatIsoDate(filters.dueTo)}`,
      clear: () => onFilterChange('dueTo', ''),
    })
  }
  if (filters.contactHistory !== 'all') {
    activeFilters.push({
      key: 'contactHistory',
      label: `Riwayat: ${HISTORY_LABELS[filters.contactHistory] || filters.contactHistory}`,
      clear: () => onFilterChange('contactHistory', 'all'),
    })
  }
  if (filters.sortBy !== 'default') {
    activeFilters.push({
      key: 'sortBy',
      label: `Urut: ${SORT_LABELS[filters.sortBy] || filters.sortBy}`,
      clear: () => onFilterChange('sortBy', 'default'),
    })
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-base font-bold text-slate-900">Template pesan</h2>
        <p className="text-xs text-slate-500">
          {filteredCount} {viewMode === 'table' ? 'baris' : 'kartu'} di tab ini · status tagih & bayar
          dihitung terpisah · acuan {referenceDate}
        </p>
      </div>

      <div className="z-20 -mx-2 space-y-3 border-b border-slate-200 bg-white/95 px-2 pb-3 pt-2 backdrop-blur sm:sticky sm:top-0">
        <Tabs
          value={statusTab}
          onChange={(event, value) => {
            setFilterAnchor(null)
            onStatusTabChange(value)
          }}
          variant="scrollable"
          allowScrollButtonsMobile
          aria-label="Status tagihan"
          sx={{
            minHeight: 40,
            borderBottom: '1px solid #e2e8f0',
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '0.8125rem',
              minHeight: 40,
            },
          }}
        >
          <Tab value="all" label={`Semua Data (${stats.total})`} />
          <Tab value="untagged" label={`Belum Ditagih (${stats.untagged})`} />
          <Tab value="tagged" label={`Sudah Ditagih (${stats.contacted})`} />
          <Tab value="unpaid" label={`Belum Bayar (${stats.unpaid})`} />
          <Tab value="paid" label={`Sudah Bayar (${stats.paid})`} />
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          <TextField
            size="small"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Cari nama / SPK / bagian / HP…"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search size={15} className="text-slate-400" />
                  </InputAdornment>
                ),
              },
            }}
            sx={{
              flex: '1 1 240px',
              minWidth: 200,
              '& .MuiOutlinedInput-root': { borderRadius: '0.75rem', backgroundColor: '#ffffff' },
            }}
          />
          <Button
            variant="outlined"
            color="inherit"
            onClick={(event) => setFilterAnchor(event.currentTarget)}
            startIcon={<ListFilter size={15} />}
            sx={{ borderColor: '#e2e8f0', color: '#475569', flexShrink: 0 }}
          >
            Filter{activeFilters.length ? ` (${activeFilters.length})` : ''}
          </Button>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={viewMode}
            onChange={(event, value) => {
              if (value) onViewModeChange(value)
            }}
            sx={{ flexShrink: 0 }}
          >
            <ToggleButton value="cards">
              <LayoutGrid size={14} className="mr-1.5" /> Kartu
            </ToggleButton>
            <ToggleButton value="table">
              <List size={14} className="mr-1.5" /> Tabel
            </ToggleButton>
          </ToggleButtonGroup>
          <Button
            variant="outlined"
            color="inherit"
            disabled={!filteredCount}
            onClick={actions.copyAll}
            startIcon={
              flashId === 'all' ? <BadgeCheck size={16} color="#059669" /> : <ClipboardCheck size={16} />
            }
            sx={{
              borderColor: '#e2e8f0',
              color: '#334155',
              boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
              flexShrink: 0,
            }}
          >
            {flashId === 'all' ? 'Semua Tersalin!' : 'Salin Semua'}
          </Button>
          <Button
            variant="contained"
            disabled={!stats.total || actions.exporting}
            onClick={actions.exportExcel}
            startIcon={
              actions.exporting ? <CircularProgress size={15} color="inherit" /> : <Download size={16} />
            }
            sx={{ flexShrink: 0 }}
          >
            {actions.exporting ? 'Menyiapkan…' : 'Export Excel'}
          </Button>
        </div>

        {activeFilters.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {activeFilters.map((filter) => (
              <Chip
                key={filter.key}
                label={filter.label}
                size="small"
                onDelete={filter.clear}
                sx={{ backgroundColor: '#f1f5f9', color: '#334155', fontSize: '0.75rem' }}
              />
            ))}
            <Button variant="text" size="small" onClick={onResetFilters} sx={{ color: '#64748b' }}>
              Reset
            </Button>
          </div>
        )}

        <Popover
          open={Boolean(filterAnchor)}
          anchorEl={filterAnchor}
          onClose={() => setFilterAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
          transformOrigin={{ vertical: 'top', horizontal: 'left' }}
          slotProps={{
            paper: {
              sx: {
                width: { xs: 'calc(100vw - 2rem)', sm: 560 },
                maxHeight: 'min(75vh, 640px)',
                overflowY: 'auto',
                borderRadius: '1rem',
                mt: 1,
              },
            },
          }}
        >
          <ClientTableFilters
            filters={filters}
            onChange={onFilterChange}
            onReset={onResetFilters}
            onClose={() => setFilterAnchor(null)}
            hasActiveFilters={hasActiveFilters}
          />
        </Popover>
      </div>

      {filteredCount ? (
        <>
          {viewMode === 'cards' ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {visibleClients.map((client, index) => (
                <ClientCard
                  key={client.id}
                  index={index}
                  client={client}
                  message={client.message}
                  override={client.override}
                  copied={copied.has(client.id)}
                  contactLog={client.contactLog}
                  flash={flashId === client.id}
                  onPatch={actions.patch}
                  onCopy={actions.copy}
                  onWhatsApp={actions.whatsapp}
                  onReset={actions.reset}
                  onToggleContact={actions.toggleContact}
                  onTogglePaid={actions.togglePaid}
                />
              ))}
            </div>
          ) : (
            <CompactTable
              clients={visibleClients}
              copied={copied}
              flashId={flashId}
              onCopy={actions.copy}
              onWhatsApp={actions.whatsapp}
              onToggleContact={actions.toggleContact}
              onTogglePaid={actions.togglePaid}
            />
          )}
          {remainingCount > 0 && (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-5">
              <p className="text-xs text-slate-500">
                Menampilkan {visibleClients.length} dari {filteredCount}{' '}
                {viewMode === 'table' ? 'baris' : 'kartu'}
              </p>
              <Button
                variant="outlined"
                color="inherit"
                onClick={actions.loadMore}
                sx={{ borderColor: '#e2e8f0', color: '#334155' }}
              >
                Tampilkan {Math.min(PAGE_SIZE, remainingCount)} lagi
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Search size={26} className="mx-auto text-slate-300" />
          <p className="mt-3 font-semibold text-slate-700">Tidak ada klien yang ditampilkan</p>
          <p className="mt-1 text-sm text-slate-500">
            Coba ganti tab status, filter lanjutan, instansi/bulan, atau ubah kata kunci.
          </p>
        </div>
      )}
    </section>
  )
}
