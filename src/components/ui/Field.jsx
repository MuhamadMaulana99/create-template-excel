export default function Field({ label, icon: Icon, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        {Icon && <Icon size={13} />}
        {label}
      </span>
      {children}
    </label>
  )
}
