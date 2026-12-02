import { ChevronDown, FileSpreadsheet, Info } from 'lucide-react'
import Dropzone from '../../upload/components/Dropzone.jsx'

export default function UploadedFilePanel({ parsed, fileName, onFile }) {
  return (
    <>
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
        <Dropzone onFile={onFile} compact />
      </div>

      <details className="group rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-500">
        <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-slate-600">
          <Info size={14} /> Info kop per blok / instansi
          <ChevronDown size={14} className="ml-auto transition group-open:rotate-180" />
        </summary>
        <div className="mt-2 space-y-3 border-t border-slate-100 pt-2">
          {parsed.blocks.map((block) => (
            <div key={block.id}>
              <p className="font-semibold text-slate-700">{block.label}</p>
              {block.headerInfo.length ? (
                block.headerInfo.map((line, index) => <p key={index}>{line}</p>)
              ) : (
                <p className="italic text-slate-400">Tidak ada kop laporan.</p>
              )}
            </div>
          ))}
        </div>
      </details>
    </>
  )
}
