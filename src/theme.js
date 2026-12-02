import { createTheme } from '@mui/material/styles'

const theme = createTheme({
  palette: {
    primary: { main: '#059669', light: '#34d399', dark: '#047857', contrastText: '#ffffff' },
    success: { main: '#059669', light: '#34d399', dark: '#047857', contrastText: '#ffffff' },
    warning: { main: '#d97706', light: '#fbbf24', dark: '#b45309', contrastText: '#ffffff' },
    error: { main: '#dc2626', light: '#fca5a5', dark: '#b91c1c', contrastText: '#ffffff' },
    text: { primary: '#0f172a', secondary: '#64748b' },
    background: { default: '#f8fafc', paper: '#ffffff' },
    divider: '#e2e8f0',
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
  },
  components: {
    MuiTextField: {
      defaultProps: { size: 'small', fullWidth: true },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          fontSize: '0.875rem',
          backgroundColor: '#ffffff',
          '& .MuiOutlinedInput-notchedOutline': { borderColor: '#e2e8f0' },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#6ee7b7' },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#10b981', borderWidth: 1 },
        },
      },
    },
    MuiSelect: {
      defaultProps: { size: 'small' },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: 12,
          fontSize: '0.875rem',
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          fontSize: '0.75rem',
          border: 0,
          borderRadius: 8,
          padding: '6px 12px',
          color: '#64748b',
          '&.Mui-selected': {
            backgroundColor: '#ffffff',
            color: '#047857',
            boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
            '&:hover': { backgroundColor: '#ffffff' },
          },
        },
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: {
          backgroundColor: '#f1f5f9',
          padding: 2,
          borderRadius: 12,
          gap: 0,
        },
      },
    },
    MuiCheckbox: {
      styleOverrides: {
        root: { color: '#94a3b8', '&.Mui-checked': { color: '#059669' } },
      },
    },
    MuiFormControlLabel: {
      styleOverrides: {
        label: { fontSize: '0.875rem', color: '#475569' },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: { fontSize: '0.875rem' },
      },
    },
    MuiInputBase: {
      styleOverrides: {
        input: { fontSize: '0.875rem' },
      },
    },
  },
})

export default theme
