export function Skeleton({ rows = 4, className = "h-16" }: { rows?: number; className?: string }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className={`animate-pulse rounded-control bg-hairline/60 ${className}`}
        />
      ))}
    </div>
  )
}
