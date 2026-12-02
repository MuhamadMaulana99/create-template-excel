import { FileSpreadsheet } from 'lucide-react'
import Dropzone from '../../upload/components/Dropzone.jsx'

export default function UploadedFilePanel({ parsed, fileName, onFile }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
          <FileSpreadsheet size={20} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-800">{fileName}</p>
          <p className="text-xs text-slate-500">
            Sheet “{parsed.sheetName}” · {parsed.blocks.length} blok · {parsed.clients.length} baris data ·{' '}
            {parsed.months.length} kolom bulan
          </p>
        </div>
      </div>
      <div className="w-full sm:w-auto">
        <Dropzone onFile={onFile} compact />
      </div>
    </div>
  )
}
