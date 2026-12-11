import { getJob } from "@/lib/api"
import type { Job } from "@/lib/types"

const TERMINAL_JOB_STATUSES = new Set(["completed", "failed"])
const POLL_INTERVAL_MS = 1200

/** Poll a job until it ends. Resolves `null` if `signal` aborts first. */
export async function watchJob(jobId: string, signal: AbortSignal): Promise<Job | null> {
  while (!signal.aborted) {
    await new Promise((resolve) => window.setTimeout(resolve, POLL_INTERVAL_MS))
    if (signal.aborted) break
    const job = await getJob(jobId)
    if (signal.aborted) break
    if (TERMINAL_JOB_STATUSES.has(job.status)) return job
  }
  return null
}
