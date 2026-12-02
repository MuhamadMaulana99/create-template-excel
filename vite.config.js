import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function manualChunks(id) {
  const path = id.replace(/\\/g, '/')
  if (!path.includes('/node_modules/')) return undefined

  const excelExportModules = [
    '/xlsx/',
    '/xlsx-js-style/',
    '/cfb/',
    '/codepage/',
    '/adler-32/',
    '/crc-32/',
    '/fflate/',
    '/ssf/',
    '/wmf/',
    '/word/',
    '/exit-on-epipe/',
  ]
  if (excelExportModules.some((segment) => path.includes(segment))) return 'xlsx'
  // Date picker hanya diperlukan setelah user membuka dashboard, jangan digabung ke chunk awal.
  if (path.includes('/@mui/x-') || path.includes('/dayjs/')) return 'pickers'
  if (
    path.includes('/@mui/') ||
    path.includes('/@emotion/') ||
    path.includes('/@popperjs/') ||
    path.includes('/react-transition-group/')
  ) {
    return 'mui'
  }
  if (/\/node_modules\/(react|react-dom|scheduler)\//.test(path)) return 'react'
  return 'vendor'
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  worker: {
    format: 'es',
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks,
      },
    },
  },
})
