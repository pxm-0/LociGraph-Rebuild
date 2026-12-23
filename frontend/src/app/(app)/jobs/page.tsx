"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { listJobs } from "@/lib/api"
import { unresolvedFailures } from "@/lib/attention"
import { errorText, formatDateTime, label, plural } from "@/lib/format"
import { groupJobs, summarizeJobs } from "@/lib/jobs"
import { useSourceNames } from "@/lib/names"
import type { Job } from "@/lib/types"
import { Icon } from "@/components/layout/Icon"
import { Empty, Notice, PageHeader } from "@/components/ui/Page"
import { Skeleton } from "@/components/ui/Skeleton"

const REFRESH_INTERVAL_MS = 3000
const JOB_LIMIT = 200

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const sourceNames = useSourceNames()

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const loaded = await listJobs({ limit: JOB_LIMIT })
        if (cancelled) return
        setJobs(loaded)
        setError(null)
      } catch (err: unknown) {
        if (!cancelled) setError(errorText(err, "The jobs did not load."))
      }
    }
    void load()
    const interval = window.setInterval(load, REFRESH_INTERVAL_MS)
    return () => {
      cancelled = true
      window.clearInterval(interval)
    }
  }, [])

  const nameOf = (sourceId: string | null) =>
    sourceId === null ? "Whole archive" : (sourceNames.get(sourceId) ?? "Source")
  const failures = jobs === null ? [] : unresolvedFailures(jobs)

  return (
    <>
      <PageHeader title="Jobs" count={jobs === null ? null : summarizeJobs(jobs)} />
      {error !== null && <Notice>{error}</Notice>}
      {jobs === null && error === null && <Skeleton />}
      {jobs?.length === 0 && (
        <Empty>
          No jobs yet. They start when you{" "}
          <Link href="/import" className="text-link">
            import a source
          </Link>
          .
        </Empty>
      )}

      {failures.length > 0 && (
        <section className="mb-8 rounded-control border border-open-ink bg-surface p-4 sm:p-6">
          <h2 className="text-xl font-semibold text-open-ink">{plural(failures.length, "failed job")}</h2>
          <ul className="mt-3 space-y-4">
            {failures.map((job) => (
              <li key={job.id}>
                <p className="font-semibold">
                  {label(job.jobType)}, {nameOf(job.sourceId)}
                </p>
                <p className="max-w-[75ch] break-words">{job.error ?? "No reason was recorded."}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4">
            Start the work again from{" "}
            <Link href="/sources" className="underline underline-offset-4">
              Sources
            </Link>{" "}
            or, for the map, from the{" "}
            <Link href="/planetarium" className="underline underline-offset-4">
              Planetarium
            </Link>
            .
          </p>
        </section>
      )}

      {jobs !== null && jobs.length > 0 && (
        <div className="divide-y divide-hairline rounded-control bg-surface">
          {groupJobs(jobs).map((group) => (
            <details key={group.sourceId ?? "archive"} className="group px-4 sm:px-6">
              <summary className="flex min-h-14 cursor-pointer items-center gap-3 py-4">
                <span className="min-w-0 break-words text-lg font-semibold">{nameOf(group.sourceId)}</span>
                <span className="text-muted">{summarizeJobs(group.jobs)}</span>
                <span className="ml-auto transition-transform group-open:rotate-180">
                  <Icon name="chevron" />
                </span>
              </summary>
              <ul className="pb-4">
                {group.jobs.map((job) => (
                  <li
                    key={job.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 border-t border-hairline py-2 sm:grid-cols-[minmax(0,1fr)_160px_180px]"
                  >
                    <span>{label(job.jobType)}</span>
                    <span className={job.status === "failed" ? "font-semibold text-open-ink" : "text-muted"}>
                      {job.status === "pending" ? "Waiting" : label(job.status)}
                      {job.status === "running" &&
                        job.itemsTotal !== null &&
                        `, ${job.itemsCompleted ?? 0} of ${job.itemsTotal}`}
                    </span>
                    <span className="text-sm text-muted">{formatDateTime(job.createdAt)}</span>
                    {job.error !== null && (
                      <span className="col-span-full max-w-[75ch] break-words text-sm">{job.error}</span>
                    )}
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      )}
      {jobs?.length === JOB_LIMIT && (
        <p className="mt-4 text-sm text-muted">Showing the latest {JOB_LIMIT} jobs.</p>
      )}
    </>
  )
}
