import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Drawer from '@mui/material/Drawer'
import FormControlLabel from '@mui/material/FormControlLabel'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import { CalendarDays, ChevronDown, Landmark, RotateCcw, Users, X } from 'lucide-react'
import Field from '../../../components/ui/Field.jsx'

const fieldSx = {
  '& .MuiOutlinedInput-root': { borderRadius: '0.75rem' },
}

export default function SettingsDrawer({
  open,
  onClose,
  parsed,
  settings,
  stats,
  showResetAll,
  onResetGenerated,
  onResetContacted,
  onResetAllStatus,
}) {
  const { fallbackDay, setFallbackDay, greetingMode, setGreetingMode, realtime, setRealtime, bankText, setBankText } =
    settings

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 430 }, maxWidth: '100%' } }}
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <p className="text-base font-bold text-slate-900">Pengaturan</p>
          <p className="text-xs text-slate-500">Preferensi tagihan dan data pendukung.</p>
        </div>
        <IconButton onClick={onClose} title="Tutup pengaturan" size="small">
          <X size={18} />
        </IconButton>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Tagihan</h3>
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
            <span className="mt-1 block text-[11px] text-slate-500">Dipakai jika TGL BAYAR berisi “-”.</span>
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
            sx={{ mr: 0 }}
          />
          <Field label="Rekening" icon={Landmark}>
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
          </Field>
        </section>

        <section className="space-y-2 border-t border-slate-200 pt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Info kop per blok</h3>
          {parsed?.blocks?.length ? (
            parsed.blocks.map((block) => (
              <details key={block.id} className="group rounded-xl border border-slate-200 px-3 py-2">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-slate-700">
                  <span className="min-w-0 flex-1 truncate">{block.label}</span>
                  <ChevronDown size={14} className="shrink-0 transition group-open:rotate-180" />
                </summary>
                <div className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-xs text-slate-500">
                  {block.headerInfo.length ? (
                    block.headerInfo.map((line, index) => <p key={index}>{line}</p>)
                  ) : (
                    <p className="italic text-slate-400">Tidak ada kop laporan.</p>
                  )}
                </div>
              </details>
            ))
          ) : (
            <p className="text-xs text-slate-500">Belum ada data blok.</p>
          )}
        </section>

        <section className="space-y-3 border-t border-slate-200 pt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">Reset</h3>
          {stats.contacted > 0 && (
            <Button
              fullWidth
              variant="outlined"
              color="warning"
              onClick={onResetContacted}
              startIcon={<RotateCcw size={14} />}
            >
              Reset status tagih ({stats.contacted})
            </Button>
          )}
          {showResetAll && (
            <Button
              fullWidth
              variant="outlined"
              color="error"
              onClick={onResetAllStatus}
              startIcon={<RotateCcw size={14} />}
            >
              Reset edit & status
            </Button>
          )}
          <p className="text-[11px] leading-5 text-slate-500">
            Reset akan menghapus edit pesan, status tagih, dan status bayar pada bulan yang aktif.
          </p>
        </section>
      </div>
    </Drawer>
  )
}
