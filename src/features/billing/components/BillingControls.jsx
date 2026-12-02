import { Suspense } from 'react'
import Autocomplete from '@mui/material/Autocomplete'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import {
  Building2,
  CalendarDays,
  ChevronDown,
  Landmark,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Users,
} from 'lucide-react'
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
  query,
  setQuery,
  stats,
  showResetAll,
  onResetGenerated,
  onResetContacted,
  onResetAllStatus,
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
    fallbackDay,
    setFallbackDay,
    greetingMode,
    setGreetingMode,
    bankText,
    setBankText,
    showBank,
    setShowBank,
  } = settings

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={17} className="text-emerald-600" />
          <h2 className="text-sm font-bold text-slate-800">Kontrol tagihan</h2>
        </div>
        <RealtimeStatus realtime={realtime} referenceDate={referenceDate} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
        <Field label="Tgl jatuh tempo default" icon={CalendarDays}>
          <TextField
            type="number"
            value={fallbackDay}
            onChange={(event) => {
              setFallbackDay(event.target.value)
              onResetGenerated()
            }}
            sx={fieldSx}
            slotProps={{ htmlInput: { min: 1, max: 31 } }}
          />
          <span className="mt-1 block text-[11px] text-slate-400">Dipakai jika TGL BAYAR berisi “-”.</span>
        </Field>
        <Field label="Sapaan default" icon={Users}>
          <TextField
            select
            value={greetingMode}
            onChange={(event) => {
              setGreetingMode(event.target.value)
              onResetGenerated()
            }}
            sx={fieldSx}
          >
            <MenuItem value="auto">Otomatis</MenuItem>
            <MenuItem value="Bapak">Bapak</MenuItem>
            <MenuItem value="Ibu">Ibu</MenuItem>
            <MenuItem value="Bapak/Ibu">Bapak/Ibu</MenuItem>
          </TextField>
        </Field>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-slate-100 pt-4">
        <Field label="Cari nama / SPK / bagian / instansi / HP" icon={Search} className="min-w-[220px] flex-1">
          <TextField
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ketik kata kunci…"
            sx={fieldSx}
          />
        </Field>
        <FormControlLabel
          control={
            <Checkbox
              checked={realtime}
              onChange={(event) => {
                setRealtime(event.target.checked)
                onResetGenerated()
              }}
            />
          }
          label="Sinkron tanggal sekarang"
          sx={{ mb: 0.5, mr: 0 }}
        />
        <Button
          variant="outlined"
          color="inherit"
          onClick={() => setShowBank((value) => !value)}
          startIcon={<Landmark size={15} />}
          endIcon={<ChevronDown size={14} className={showBank ? 'rotate-180 transition' : 'transition'} />}
          sx={{ mb: 0.5, borderColor: '#e2e8f0', color: '#475569' }}
        >
          Rekening
        </Button>
        {stats.contacted > 0 && (
          <Button
            variant="outlined"
            color="warning"
            size="small"
            onClick={onResetContacted}
            startIcon={<RotateCcw size={13} />}
            sx={{ mb: 0.5 }}
          >
            Reset status tagih ({stats.contacted})
          </Button>
        )}
        {showResetAll && (
          <Button
            variant="text"
            color="error"
            size="small"
            onClick={onResetAllStatus}
            sx={{ mb: 0.5, color: '#94a3b8' }}
          >
            Reset edit & status
          </Button>
        )}
      </div>

      {showBank && (
        <div className="mt-4 rounded-xl bg-slate-50 p-4">
          <p className="mb-2 text-xs font-semibold text-slate-600">
            Teks daftar rekening (kosongkan untuk memakai default)
          </p>
          <TextField
            value={bankText}
            onChange={(event) => {
              setBankText(event.target.value)
              onResetGenerated()
            }}
            multiline
            rows={5}
            spellCheck={false}
            sx={{
              ...fieldSx,
              '& .MuiInputBase-input': {
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontSize: '0.75rem',
                lineHeight: '1.5rem',
                resize: 'vertical',
              },
            }}
          />
        </div>
      )}
    </div>
  )
}
