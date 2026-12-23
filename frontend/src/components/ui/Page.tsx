import type { ReactNode } from "react"
import { Button } from "./Button"

interface PageHeaderProps {
  title: string
  /** Shown beside the title, such as "100 of 240". */
  count?: string | null
  /** The page's own action, if it has one. */
  children?: ReactNode
}

export function PageHeader({ title, count, children }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
        <h1 className="break-words text-3xl font-semibold">{title}</h1>
        {count && <span className="text-muted">{count}</span>}
      </div>
      {children}
    </div>
  )
}

/** An error the reader has to know about. */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mb-6 max-w-[75ch] break-words rounded-control border border-open-ink bg-surface px-4 py-3 text-open-ink">
      {children}
    </p>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="max-w-[65ch] rounded-control bg-surface p-6 text-muted">{children}</div>
}

export function listCount(shown: number | null, total: number | null): string | null {
  if (shown === null || total === null) return null
  return shown < total ? `${shown} of ${total}` : String(total)
}

export function LoadMore({ loading, onClick }: { loading: boolean; onClick: () => void }) {
  return (
    <Button variant="ghost" className="mt-6" disabled={loading} onClick={onClick}>
      {loading ? "Loading…" : "Load more"}
    </Button>
  )
}
