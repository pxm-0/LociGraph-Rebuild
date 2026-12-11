"use client"

import { useCallback, useEffect, useState } from "react"
import { listPlanetariumNodes, refreshPlanetarium } from "@/lib/api"
import type { PlanetariumNode } from "@/lib/types"
import { watchJob } from "@/lib/watchJob"
import { ConceptDetailPanel } from "@/components/planetarium/ConceptDetailPanel"
import { PlanetariumLegend } from "@/components/planetarium/PlanetariumLegend"
import { PlanetariumScene } from "@/components/planetarium/PlanetariumScene"
import { RebuildButton } from "@/components/planetarium/RebuildButton"

export default function PlanetariumPage() {
  const [nodes, setNodes] = useState<PlanetariumNode[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedConceptId, setSelectedConceptId] = useState<string | null>(null)

  const load = useCallback(() => {
    listPlanetariumNodes()
      .then(setNodes)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Failed to load the Planetarium")
      })
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const [isUpdating, setIsUpdating] = useState(false)
  const [updateError, setUpdateError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function refresh() {
      let jobId: string | null
      try {
        jobId = (await refreshPlanetarium()).jobId
      } catch (err: unknown) {
        // The stored view still shows and the Rebuild button still works.
        console.warn("Planetarium refresh check failed", err)
        return
      }
      if (jobId === null || controller.signal.aborted) return

      setIsUpdating(true)
      try {
        const job = await watchJob(jobId, controller.signal)
        if (job?.status === "failed") {
          setUpdateError(job.error ?? "Planetarium rebuild failed")
        } else if (job !== null) {
          load()
        }
      } catch (err: unknown) {
        setUpdateError(err instanceof Error ? err.message : "Planetarium rebuild failed")
      } finally {
        if (!controller.signal.aborted) setIsUpdating(false)
      }
    }

    void refresh()
    return () => controller.abort()
  }, [load])

  const handleRebuilt = useCallback(() => {
    setUpdateError(null)
    load()
  }, [load])

  const isLoading = nodes === null && error === null
  const message = error ?? updateError

  return (
    <div className="relative h-screen w-full">
      <div className="absolute right-4 top-4 z-10">
        <RebuildButton onRebuildComplete={handleRebuilt} isUpdating={isUpdating} />
      </div>

      <div className="absolute left-4 top-4 z-10">
        <PlanetariumLegend />
      </div>

      {message !== null && (
        <div
          role="alert"
          className="absolute left-4 top-20 z-10 rounded-hearth border border-hairline bg-surface px-4 py-2 text-sm text-muted"
        >
          {message}
        </div>
      )}

      {isLoading && <p className="absolute left-4 top-20 z-10 text-sm text-muted">Loading…</p>}

      {message === null && nodes !== null && nodes.length === 0 && (
        <p className="absolute left-4 top-20 z-10 text-sm text-muted">
          {isUpdating ? "Building…" : "Nothing to show yet — trigger a rebuild."}
        </p>
      )}

      {nodes !== null && nodes.length > 0 && (
        <PlanetariumScene nodes={nodes} onSelect={setSelectedConceptId} />
      )}

      {selectedConceptId !== null && (
        <ConceptDetailPanel
          conceptId={selectedConceptId}
          onClose={() => setSelectedConceptId(null)}
        />
      )}
    </div>
  )
}
