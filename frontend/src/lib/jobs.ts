import type { Job } from "./types"

export interface JobGroup {
  /** `null` for work on the whole archive, such as rebuilding the map. */
  sourceId: string | null
  /** Newest first. */
  jobs: Job[]
}

const newestFirst = (a: Job, b: Job) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")

/** Groups jobs by the source they work on. The group with the latest job comes first. */
export function groupJobs(jobs: Job[]): JobGroup[] {
  const groups = new Map<string | null, Job[]>()
  for (const job of [...jobs].sort(newestFirst)) {
    groups.set(job.sourceId, [...(groups.get(job.sourceId) ?? []), job])
  }
  return [...groups].map(([sourceId, grouped]) => ({ sourceId, jobs: grouped }))
}

const ORDER = ["running", "pending", "failed", "completed"]

/** Such as "2 running, 14 completed". */
export function summarizeJobs(jobs: Job[]): string {
  return ORDER.map((status) => ({ status, count: jobs.filter((j) => j.status === status).length }))
    .filter(({ count }) => count > 0)
    .map(({ status, count }) => `${count} ${status === "pending" ? "waiting" : status}`)
    .join(", ")
}
