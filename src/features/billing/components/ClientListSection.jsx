import Button from '@mui/material/Button'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import { BadgeCheck, ClipboardCheck, LayoutGrid, List, Search } from 'lucide-react'
import { PAGE_SIZE } from '../lib/constants.js'
import ClientCard from './ClientCard.jsx'
import ClientTableFilters from './ClientTableFilters.jsx'
import CompactTable from './CompactTable.jsx'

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
  filters,
  onFilterChange,
  onResetFilters,
  hasActiveFilters,
  actions,
}) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Template pesan</h2>
          <p className="text-xs text-slate-500">
            {filteredCount} {viewMode === 'table' ? 'baris' : 'kartu'} di tab ini · status tagih & bayar
            dihitung terpisah · acuan {referenceDate}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButtonGroup
            exclusive
            size="small"
            value={viewMode}
            onChange={(event, value) => {
              if (value) onViewModeChange(value)
            }}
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
              flashId === 'all' ? (
                <BadgeCheck size={16} color="#059669" />
              ) : (
                <ClipboardCheck size={16} />
              )
            }
            sx={{ borderColor: '#e2e8f0', color: '#334155', boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)' }}
          >
            {flashId === 'all' ? 'Semua Tersalin!' : 'Salin Semua'}
          </Button>
        </div>
      </div>

      <Tabs
        value={statusTab}
        onChange={(event, value) => onStatusTabChange(value)}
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

      <ClientTableFilters
        filters={filters}
        onChange={onFilterChange}
        onReset={onResetFilters}
        hasActiveFilters={hasActiveFilters}
      />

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
