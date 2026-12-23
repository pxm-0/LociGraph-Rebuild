import { useId } from "react"

export interface FilterOption {
  value: string
  label: string
}

interface FilterProps {
  /** Names the filter for everyone, on screen or for a screen reader. */
  label: string
  options: FilterOption[]
  value: string
  onChange: (value: string) => void
  className?: string
}

/** For a handful of options. Use SelectFilter for long lists. */
export function FilterTabs({ label, options, value, onChange, className = "" }: FilterProps) {
  return (
    <div role="group" aria-label={label} className={`flex flex-wrap gap-1 ${className}`}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`min-h-11 rounded-control px-3 ${
            option.value === value
              ? "bg-accent font-semibold text-accent-ink"
              : "text-muted hover:bg-surface hover:text-ink"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function SelectFilter({ label, options, value, onChange, className = "" }: FilterProps) {
  const id = useId()
  return (
    <div className={`flex min-w-0 items-center gap-2 ${className}`}>
      <label htmlFor={id} className="shrink-0 text-muted">
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="field min-w-0">
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
