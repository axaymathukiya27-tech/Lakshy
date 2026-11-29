import { HiOutlineSearch, HiOutlineX } from 'react-icons/hi';

export function FieldLabel({ htmlFor, children, required = false }) {
  return (
    <label htmlFor={htmlFor} className="block text-xs font-semibold tracking-wide text-sky-100/90 mb-1.5">
      {children}
      {required && <span className="text-rose-400 ml-1">*</span>}
    </label>
  );
}

export function FieldDescription({ children }) {
  return <p className="text-xs text-slate-400 mt-1">{children}</p>;
}

export function FieldError({ children }) {
  if (!children) return null;
  return <p className="text-xs text-rose-300 mt-1 font-medium">{children}</p>;
}

export function FormField({ id, label, description, error, required = false, children }) {
  return (
    <div className="space-y-1">
      {label && <FieldLabel htmlFor={id} required={required}>{label}</FieldLabel>}
      {children}
      {description && !error && <FieldDescription>{description}</FieldDescription>}
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}

export function TextInput({ className = '', ...props }) {
  return <input className={`input-field ${className}`} {...props} />;
}

export function NumberInput({ className = '', ...props }) {
  return <input type="number" className={`input-field tabular-nums ${className}`} {...props} />;
}

export function Textarea({ className = '', rows = 3, ...props }) {
  return <textarea rows={rows} className={`input-field min-h-[84px] ${className}`} {...props} />;
}

export function Select({ className = '', children, ...props }) {
  return (
    <select className={`input-field ${className}`} {...props}>
      {children}
    </select>
  );
}

export function SearchInput({ value, onChange, onClear, placeholder = 'Search...', className = '', ...props }) {
  return (
    <div className={`relative flex items-center ${className}`}>
      <HiOutlineSearch className="w-4 h-4 text-sky-300/70 absolute left-3.5 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="input-field pl-10 pr-9"
        {...props}
      />
      {value && (
        <button
          type="button"
          onClick={onClear || (() => onChange({ target: { value: '' } }))}
          aria-label="Clear search"
          className="absolute right-2.5 p-1 rounded-md text-slate-400 hover:text-white"
        >
          <HiOutlineX className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

export function Checkbox({ label, className = '', ...props }) {
  return (
    <label className={`inline-flex items-center gap-2 text-xs text-sky-100 cursor-pointer select-none ${className}`}>
      <input type="checkbox" className="h-4 w-4 rounded border-sky-300/30 bg-slate-950 text-sky-400 focus:ring-sky-400/30" {...props} />
      {label && <span>{label}</span>}
    </label>
  );
}

export function Switch({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 text-xs text-sky-100 disabled:opacity-40"
    >
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border transition-colors ${
          checked ? 'bg-sky-400/80 border-sky-200/70' : 'bg-slate-800 border-sky-300/20'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0.5'
          }`}
        />
      </span>
      {label && <span>{label}</span>}
    </button>
  );
}

export function SegmentedControl({ options, value, onChange, ariaLabel = 'Options' }) {
  return (
    <div role="group" aria-label={ariaLabel} className="inline-flex rounded-full border border-sky-300/25 bg-slate-950/80 p-0.5">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
              active
                ? 'bg-gradient-to-r from-sky-200 to-sky-400 text-slate-950 shadow'
                : 'text-sky-100/80 hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function FormSection({ title, description, children }) {
  return (
    <section className="ti-glass-data p-5 space-y-4">
      {(title || description) && (
        <div className="border-b border-sky-300/15 pb-3">
          {title && <h3 className="text-sm font-bold text-white">{title}</h3>}
          {description && <p className="text-xs text-slate-400 mt-0.5">{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

export function FormActions({ children }) {
  return <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-sky-300/15">{children}</div>;
}

