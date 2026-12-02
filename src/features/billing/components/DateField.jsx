import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider'
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { idID } from '@mui/x-date-pickers/locales'
import 'dayjs/locale/id'
import dayjs from 'dayjs'

const DATE_FIELD_SX = {
  '& .MuiOutlinedInput-root': { borderRadius: '0.75rem' },
}

export default function DateField({ value, onChange }) {
  return (
    <LocalizationProvider
      dateAdapter={AdapterDayjs}
      adapterLocale="id"
      localeText={idID.components.MuiLocalizationProvider.defaultProps.localeText}
    >
      <DatePicker
        value={value ? dayjs(value) : null}
        onChange={(next) => onChange(next && next.isValid() ? next.format('YYYY-MM-DD') : '')}
        format="DD/MM/YYYY"
        sx={{ width: '100%' }}
        slotProps={{ textField: { size: 'small', fullWidth: true, sx: DATE_FIELD_SX } }}
      />
    </LocalizationProvider>
  )
}
