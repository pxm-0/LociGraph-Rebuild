"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { getJob, listJobs } from "./api"
import { errorText } from "./format"
import type { Job } from "./types"

type JobType = "extract_claims" | "embed_claims"

interface JobProgress {
  completed: number | null
  total: number | null
}

type ProgressBySource = Record<string, JobProgress>

const POLL_INTERVAL_MS = 1200
const FAILURE: Record<JobType, string> = {
  extract_claims: "Claim extraction failed.",
  embed_claims: "Making the claims searchable failed.",
}

const isFinished = (job: Job) => job.status === "completed" || job.status === "failed"

// One source's work may be split across several jobs. The page shows a single total.
function sumProgress(jobs: Job[]): JobProgress {
  const counted = jobs.filter((j) => j.itemsCompleted != null && j.itemsTotal != null)
  if (counted.length === 0) return { completed: null, total: null }
  return {
    completed: counted.reduce((sum, j) => sum + (j.itemsCompleted ?? 0), 0),
    total: counted.reduce((sum, j) => sum + (j.itemsTotal ?? 0), 0),
  }
}

interface Handlers {
  onFinished: () => Promise<void>
  onError: (message: string) => void
}

/**
 * Follows extraction and embedding jobs until they end, including jobs that were
 * already running when the page opened. Handlers must be memoised.
 */
export function useSourceJobs({ onFinished, onError }: Handlers) {
  const [progress, setProgress] = useState<Record<JobType, ProgressBySource>>({
    extract_claims: {},
    embed_claims: {},
  })
  const isMounted = useRef(true)

  const watch = useCallback(
    async (sourceId: string, jobType: JobType, jobIds: string[]) => {
      const report = (next: JobProgress) =>
        setProgress((current) => ({
          ...current,
          [jobType]: { ...current[jobType], [sourceId]: next },
        }))
      report({ completed: null, total: null })
      try {
        while (isMounted.current) {
          await new Promise((resolve) => window.setTimeout(resolve, POLL_INTERVAL_MS))
          if (!isMounted.current) return
          const jobs = await Promise.all(jobIds.map((id) => getJob(id)))
          if (jobs.every(isFinished)) {
            const failed = jobs.find((job) => job.status === "failed")
            await onFinished()
            if (failed) onError(failed.error ?? FAILURE[jobType])
            return
          }
          report(sumProgress(jobs))
        }
      } catch (err: unknown) {
        onError(errorText(err, "Progress could not be read. The work may still be running."))
      } finally {
        setProgress((current) => {
          const { [sourceId]: _ended, ...rest } = current[jobType]
          return { ...current, [jobType]: rest }
        })
      }
    },
    [onFinished, onError],
  )

  useEffect(() => {
    isMounted.current = true
    let cancelled = false

    async function resume() {
      const active = (
        await Promise.all([
          listJobs({ status: "pending", limit: 200 }),
          listJobs({ status: "running", limit: 200 }),
        ])
      ).flat()
      if (cancelled) return
      for (const jobType of ["extract_claims", "embed_claims"] as const) {
        const jobs = active.filter((j) => j.jobType === jobType && j.sourceId !== null)
        for (const sourceId of new Set(jobs.map((j) => j.sourceId as string))) {
          void watch(sourceId, jobType, jobs.filter((j) => j.sourceId === sourceId).map((j) => j.id))
        }
      }
    }
    resume().catch((err: unknown) => {
      if (!cancelled) onError(errorText(err, "Running jobs could not be read."))
    })

    return () => {
      cancelled = true
      isMounted.current = false
    }
  }, [watch, onError])

  return { extracting: progress.extract_claims, embedding: progress.embed_claims, watch }
}
