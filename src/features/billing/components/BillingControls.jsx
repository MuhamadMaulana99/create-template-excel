import { Suspense } from 'react'
import Autocomplete from '@mui/material/Autocomplete'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import { Building2, CalendarDays, SlidersHorizontal } from 'lucide-react'
import Field from '../../../components/ui/Field.jsx'
import { RealtimeStatus } from '../../../components/ui/LiveClock.jsx'
import { todayInputValue } from '../lib/format.js'
import { DateField } from './dateFieldLazy.js'

const fieldSx = {
  '& .MuiOutlinedInput-root': { borderRadius: '0.75rem' },
}

export default function BillingControls({
  parsed,
  settings,
  blockOptions,
  selectedBlock,
  onResetGenerated,
}) {
  const {
    setBlockId,
    monthName,
    setMonthName,
    year,
    setYear,
    realtime,
    setRealtime,
    setManualDate,
    referenceDate,
  } = settings

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={17} className="text-emerald-600" />
          <h2 className="text-sm font-bold text-slate-800">Kontrol tagihan</h2>
        </div>
        <RealtimeStatus realtime={realtime} referenceDate={referenceDate} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Instansi / Blok" icon={Building2}>
          <Autocomplete
            fullWidth
            disableClearable
            options={blockOptions}
            value={selectedBlock}
            onChange={(event, option) => {
              setBlockId(option?.id ?? 'all')
              onResetGenerated()
            }}
            getOptionLabel={(option) => option.label}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderInput={(params) => (
              <TextField {...params} placeholder="Cari instansi / blok…" sx={fieldSx} />
            )}
          />
        </Field>
        <Field label="Bulan tagihan" icon={CalendarDays}>
          <TextField
            select
            value={monthName}
            onChange={(event) => {
              setMonthName(event.target.value)
              onResetGenerated()
            }}
            sx={fieldSx}
          >
            {parsed.months.map((month) => (
              <MenuItem key={month.name} value={month.name}>
                {month.name.charAt(0) + month.name.slice(1).toLowerCase()}
              </MenuItem>
            ))}
          </TextField>
        </Field>
        <Field label="Tahun tagihan" icon={CalendarDays}>
          <TextField
            type="number"
            value={year}
            onChange={(event) => {
              setYear(event.target.value)
              onResetGenerated()
            }}
            sx={fieldSx}
            slotProps={{ htmlInput: { min: 2000, max: 2100 } }}
          />
        </Field>
        <Field label="Tanggal acuan / hari ini" icon={CalendarDays}>
          <Suspense fallback={<TextField size="small" fullWidth value={referenceDate} disabled sx={fieldSx} />}>
            <DateField
              value={referenceDate}
              onChange={(value) => {
                setRealtime(false)
                setManualDate(value || todayInputValue())
                onResetGenerated()
              }}
            />
          </Suspense>
        </Field>
      </div>
    </div>
  )
}
