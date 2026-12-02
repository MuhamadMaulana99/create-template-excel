import { memo, useRef, useState } from 'react'
import { FileSpreadsheet, UploadCloud } from 'lucide-react'

function Dropzone({ onFile, compact = false, error }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  const handleFiles = (files) => {
    const file = files?.[0]
    if (file) onFile(file)
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          handleFiles(event.dataTransfer.files)
        }}
        className={`group flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-all ${
          dragging
            ? 'border-emerald-500 bg-emerald-50 scale-[1.01]'
            : 'border-slate-300 bg-white hover:border-emerald-400 hover:bg-emerald-50/50'
        } ${compact ? 'gap-2 px-4 py-5' : 'gap-4 px-6 py-14 sm:py-20'}`}
      >
        <span
          className={`flex items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 transition-transform group-hover:scale-110 ${
            compact ? 'h-10 w-10' : 'h-16 w-16'
          }`}
        >
          {compact ? <FileSpreadsheet size={20} /> : <UploadCloud size={30} />}
        </span>
        <span className="space-y-1">
          <span className={`block font-semibold text-slate-800 ${compact ? 'text-sm' : 'text-lg'}`}>
            {compact ? 'Ganti file Excel' : 'Tarik & lepas file Excel di sini'}
          </span>
          {!compact && (
            <span className="block text-sm text-slate-500">
              atau klik untuk memilih file .xlsx / .xls dari komputer
            </span>
          )}
        </span>
        {!compact && (
          <span className="mt-2 inline-flex flex-wrap justify-center gap-2 text-xs text-slate-500">
            <span className="rounded-full bg-slate-100 px-3 py-1">.xlsx</span>
            <span className="rounded-full bg-slate-100 px-3 py-1">.xls</span>
            <span className="hidden sm:inline">· Header baris 6–7 & kolom bulan dinamis didukung</span>
          </span>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        className="hidden"
        onChange={(event) => {
          handleFiles(event.target.files)
          event.target.value = ''
        }}
      />
      {error && <p className="mt-3 text-sm font-medium text-red-600">{error}</p>}
    </div>
  )
}

export default memo(Dropzone)
