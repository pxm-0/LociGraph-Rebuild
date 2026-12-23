"use client"

import { useEffect, useRef, useState } from "react"
import { rebuildPlanetarium } from "@/lib/api"
import { errorText } from "@/lib/format"
import { watchJob } from "@/lib/watchJob"
import { Button } from "@/components/ui/Button"

interface RebuildButtonProps {
  onRebuildComplete: () => void
  onError: (message: string | null) => void
  /** An automatic refresh is already running. */
  isUpdating?: boolean
}

export function RebuildButton({ onRebuildComplete, onError, isUpdating = false }: RebuildButtonProps) {
  const [isRunning, setIsRunning] = useState(false)
  const abortRef = useRef(new AbortController())

  useEffect(() => {
    // Created here too so a strict-mode remount gets a live controller.
    const controller = new AbortController()
    abortRef.current = controller
    return () => controller.abort()
  }, [])

  async function startRebuild() {
    const { signal } = abortRef.current
    onError(null)
    setIsRunning(true)
    try {
      const { jobId } = await rebuildPlanetarium()
      const job = await watchJob(jobId, signal)
      if (job?.status === "failed") onError(job.error ?? "The map rebuild failed.")
      else if (job !== null) onRebuildComplete()
    } catch (err: unknown) {
      if (!signal.aborted) onError(errorText(err, "The map rebuild did not start."))
    } finally {
      setIsRunning(false)
    }
  }

  return (
    <Button variant="ghost" onClick={startRebuild} disabled={isRunning || isUpdating}>
      {isUpdating ? "Updating map…" : isRunning ? "Rebuilding map…" : "Rebuild map"}
    </Button>
  )
}
