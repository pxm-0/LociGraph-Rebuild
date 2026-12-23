"use client"

import { useCallback, useEffect, useState } from "react"
import {
  getConceptClaims,
  getPlanetariumNodeDetail,
  listContradictions,
  listPlanetariumNodes,
  refreshPlanetarium,
} from "@/lib/api"
import { errorText } from "@/lib/format"
import { findNewConcepts, markConceptSeen } from "@/lib/seen"
import type { Claim, Contradiction, PlanetariumNode, PlanetariumNodeDetail } from "@/lib/types"
import { watchJob } from "@/lib/watchJob"

const NONE: ReadonlySet<string> = new Set()

/** The stored map, heaviest concept first, refreshed in the background when it is out of date. */
export function useMapNodes() {
  const [nodes, setNodes] = useState<PlanetariumNode[] | null>(null)
  const [newIds, setNewIds] = useState<ReadonlySet<string>>(NONE)
  const [isUpdating, setIsUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const loaded = await listPlanetariumNodes()
      setNodes([...loaded].sort((a, b) => b.mass - a.mass))
      setNewIds(findNewConcepts(loaded.map((n) => n.conceptId)))
      setError(null)
    } catch (err: unknown) {
      setError(errorText(err, "The map did not load."))
    }
  }, [])

  useEffect(() => {
    void load()
    const controller = new AbortController()

    async function refresh() {
      let jobId: string | null
      try {
        jobId = (await refreshPlanetarium()).jobId
      } catch (err: unknown) {
        // The stored map still shows and "Rebuild map" still works.
        console.warn("The map refresh check failed", err)
        return
      }
      if (jobId === null || controller.signal.aborted) return

      setIsUpdating(true)
      try {
        const job = await watchJob(jobId, controller.signal)
        if (job?.status === "failed") setError(job.error ?? "The map update failed.")
        else if (job !== null) await load()
      } catch (err: unknown) {
        setError(errorText(err, "The map update failed."))
      } finally {
        if (!controller.signal.aborted) setIsUpdating(false)
      }
    }

    void refresh()
    return () => controller.abort()
  }, [load])

  const markSeen = useCallback((conceptId: string) => {
    markConceptSeen(conceptId)
    setNewIds((current) => new Set([...current].filter((id) => id !== conceptId)))
  }, [])

  return { nodes, newIds, markSeen, isUpdating, error, setError, reload: load }
}

export interface ConceptEvidence {
  conceptId: string
  detail: PlanetariumNodeDetail
  claims: Claim[]
  openContradictions: Contradiction[]
}

/**
 * Everything set around the chosen concept. The last concept's evidence stays until the next
 * has loaded, so the page changes once: `evidence.conceptId` says whose it is.
 */
export function useEvidence(conceptId: string | null) {
  const [evidence, setEvidence] = useState<ConceptEvidence | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (conceptId === null) return
    let cancelled = false
    setError(null)
    Promise.all([
      getPlanetariumNodeDetail(conceptId),
      getConceptClaims(conceptId),
      listContradictions({ conceptId, classification: "unresolved" }),
    ])
      .then(([detail, claims, openContradictions]) => {
        if (!cancelled) setEvidence({ conceptId, detail, claims, openContradictions })
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setEvidence(null)
        setError(errorText(err, "The evidence for this concept did not load."))
      })
    return () => {
      cancelled = true
    }
  }, [conceptId])

  return { evidence, error }
}
