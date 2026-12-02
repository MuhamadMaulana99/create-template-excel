import { Suspense } from 'react'
import Button from '@mui/material/Button'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import { RotateCcw } from 'lucide-react'
import Field from '../../../components/ui/Field.jsx'
import { DateField } from './dateFieldLazy.js'

const fieldSx = {
  '& .MuiOutlinedInput-root': { borderRadius: '0.75rem' },
}

function FilterDate({ label, value, onChange }) {
  return (
    <Field label={label}>
      <Suspense fallback={<TextField size="small" fullWidth value={value} disabled sx={fieldSx} />}>
        <DateField value={value} onChange={onChange} />
      </Suspense>
    </Field>
  )
}

export default function ClientTableFilters({ filters, onChange, onReset, hasActiveFilters }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-slate-800">Filter lanjutan</p>
          <p className="text-xs text-slate-500">Berlaku di tab status yang aktif.</p>
        </div>
        {hasActiveFilters && (
          <Button
            variant="text"
            size="small"
            color="inherit"
            startIcon={<RotateCcw size={13} />}
            onClick={onReset}
            sx={{ color: '#64748b' }}
          >
            Reset filter
          </Button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Field label="Status jatuh tempo">
          <TextField
            select
            size="small"
            value={filters.dueStatus}
            onChange={(event) => onChange('dueStatus', event.target.value)}
            sx={fieldSx}
          >
            <MenuItem value="all">Semua</MenuItem>
            <MenuItem value="overdue">Sudah jatuh tempo</MenuItem>
            <MenuItem value="upcoming">Akan jatuh tempo</MenuItem>
          </TextField>
        </Field>
        <FilterDate
          label="Jatuh tempo dari"
          value={filters.dueFrom}
          onChange={(value) => onChange('dueFrom', value)}
        />
        <FilterDate
          label="Jatuh tempo sampai"
          value={filters.dueTo}
          onChange={(value) => onChange('dueTo', value)}
        />
        <Field label="Riwayat tagih">
          <TextField
            select
            size="small"
            value={filters.contactHistory}
            onChange={(event) => onChange('contactHistory', event.target.value)}
            sx={fieldSx}
          >
            <MenuItem value="all">Semua riwayat</MenuItem>
            <MenuItem value="count-1">Ditagih 1×</MenuItem>
            <MenuItem value="count-2">Ditagih 2×</MenuItem>
            <MenuItem value="count-3">Ditagih 3×</MenuItem>
            <MenuItem value="count-4-plus">Ditagih ≥4×</MenuItem>
            <MenuItem value="stale">Terakhir &gt; 7 hari</MenuItem>
          </TextField>
        </Field>
        <Field label="Urutkan">
          <TextField
            select
            size="small"
            value={filters.sortBy}
            onChange={(event) => onChange('sortBy', event.target.value)}
            sx={fieldSx}
          >
            <MenuItem value="default">Urutan data</MenuItem>
            <MenuItem value="name-asc">Nama A–Z</MenuItem>
            <MenuItem value="name-desc">Nama Z–A</MenuItem>
            <MenuItem value="amount-desc">Nominal terbesar</MenuItem>
            <MenuItem value="amount-asc">Nominal terkecil</MenuItem>
            <MenuItem value="due-asc">Jatuh tempo terdekat</MenuItem>
            <MenuItem value="due-desc">Jatuh tempo terjauh</MenuItem>
            <MenuItem value="contact-desc">Terakhir ditagih terbaru</MenuItem>
            <MenuItem value="contact-asc">Terakhir ditagih terlama</MenuItem>
          </TextField>
        </Field>
      </div>
    </div>
  )
}
