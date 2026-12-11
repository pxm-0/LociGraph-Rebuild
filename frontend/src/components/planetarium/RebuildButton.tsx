"use client"

import { useEffect, useRef, useState } from "react"
import { rebuildPlanetarium } from "@/lib/api"
import { watchJob } from "@/lib/watchJob"

interface RebuildButtonProps {
  onRebuildComplete: () => void
  /** An automatic refresh is already running. */
  isUpdating?: boolean
}

export function RebuildButton({ onRebuildComplete, isUpdating = false }: RebuildButtonProps) {
  const [isRunning, setIsRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef(new AbortController())

  useEffect(() => {
    // Created here too so a strict-mode remount gets a live controller.
    const controller = new AbortController()
    abortRef.current = controller
    return () => controller.abort()
  }, [])

  async function startRebuild() {
    setError(null)
    setIsRunning(true)
    try {
      const result = await rebuildPlanetarium()
      const job = await watchJob(result.jobId, abortRef.current.signal)
      if (job?.status === "failed") {
        setError(job.error ?? "Planetarium rebuild failed")
      } else if (job !== null) {
        onRebuildComplete()
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to trigger rebuild")
    } finally {
      setIsRunning(false)
    }
  }

  return (
    <div className="space-y-2">
      <button
        onClick={startRebuild}
        disabled={isRunning || isUpdating}
        className="rounded-hearth border border-hairline bg-surface px-4 py-2 text-sm text-ink hover:bg-surface-hover disabled:opacity-50"
      >
        {isUpdating ? "Updating…" : isRunning ? "Rebuilding…" : "Rebuild Planetarium"}
      </button>
      {error !== null && (
        <div
          role="alert"
          className="rounded-hearth border border-hairline bg-surface px-4 py-2 text-sm text-muted"
        >
          {error}
        </div>
      )}
    </div>
  )
}
