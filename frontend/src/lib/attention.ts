"use client"

import { useEffect, useState } from "react"
import { getContradictionsCount, listConceptCandidates, listJobs } from "./api"
import type { Job } from "./types"

export interface Attention {
  candidates: number
  /** True when more candidates wait than one request returns. */
  candidatesCapped: boolean
  contradictions: number
  failedJobs: number
}

export const CANDIDATE_PAGE = 100
const JOB_PAGE = 200
const CHANGED = "locigraph:attention-changed"

/** A failure stops needing attention once the same work was started again later. */
export function unresolvedFailures(jobs: Job[]): Job[] {
  return jobs.filter(
    (job) =>
      job.status === "failed" &&
      !jobs.some(
        (later) =>
          later.jobType === job.jobType &&
          later.sourceId === job.sourceId &&
          later.status !== "failed" &&
          (later.createdAt ?? "") > (job.createdAt ?? ""),
      ),
  )
}

export async function loadAttention(): Promise<Attention> {
  const [candidates, contradictions, jobs] = await Promise.all([
    listConceptCandidates({ status: "proposed", limit: CANDIDATE_PAGE }),
    getContradictionsCount({ classification: "unresolved" }),
    listJobs({ limit: JOB_PAGE }),
  ])
  return {
    candidates: candidates.length,
    candidatesCapped: candidates.length === CANDIDATE_PAGE,
    contradictions,
    failedJobs: unresolvedFailures(jobs).length,
  }
}

/** Call after a decision, so the counts in the menu follow. */
export function notifyAttentionChanged() {
  window.dispatchEvent(new Event(CHANGED))
}

/** `null` means unknown, which must never be shown as zero. */
export function useAttention(refreshKey: string): Attention | null {
  const [attention, setAttention] = useState<Attention | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = () => {
      loadAttention()
        .then((next) => {
          if (!cancelled) setAttention(next)
        })
        .catch((err: unknown) => {
          console.warn("Could not load the waiting counts", err)
          if (!cancelled) setAttention(null)
        })
    }
    load()
    window.addEventListener(CHANGED, load)
    return () => {
      cancelled = true
      window.removeEventListener(CHANGED, load)
    }
  }, [refreshKey])

  return attention
}
