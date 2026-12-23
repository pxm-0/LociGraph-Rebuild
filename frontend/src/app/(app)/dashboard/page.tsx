"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { useAttention } from "@/lib/attention"
import type { DashboardData } from "@/lib/dashboard"
import { deltaThisWeek, loadDashboard } from "@/lib/dashboard"
import { errorText, formatDate, label, plural } from "@/lib/format"
import { Notice, PageHeader } from "@/components/ui/Page"
import { Skeleton } from "@/components/ui/Skeleton"

export default function OverviewPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    loadDashboard()
      .then((loaded) => {
        if (!cancelled) setData(loaded)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorText(err, "The overview did not load."))
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <>
      <PageHeader title="Overview" />
      {error !== null && <Notice>{error}</Notice>}
      <NeedsDecision />
      {data === null && error === null && <Skeleton />}
      {data !== null && (
        <div className="mt-10 grid gap-x-12 gap-y-10 lg:grid-cols-[320px_minmax(0,1fr)]">
          <section>
            <h2 className="mb-3 text-xl font-semibold">In your archive</h2>
            <Totals data={data} />
          </section>
          <section>
            <h2 className="mb-3 text-xl font-semibold">Recent activity</h2>
            {data.activity.length === 0 && <p className="text-muted">Nothing has been added yet.</p>}
            <ul className="divide-y divide-hairline">
              {data.activity.map((item, index) => (
                <li key={`${item.href}-${index}`}>
                  <Link href={item.href} className="block py-3 hover:underline hover:underline-offset-4">
                    <span
                      className={`line-clamp-2 ${item.kind === "claim" ? "font-voice text-lg leading-snug" : ""}`}
                    >
                      {item.label}
                    </span>
                    <span className="text-sm text-muted">
                      {[label(item.kind), formatDate(item.at)].filter(Boolean).join(", ")}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </>
  )
}

function NeedsDecision() {
  const attention = useAttention(usePathname())
  if (attention === null) return null
  const items = [
    {
      href: "/review",
      count: attention.candidates,
      text: `${attention.candidates}${attention.candidatesCapped ? "+" : ""} concepts to review`,
    },
    {
      href: "/contradictions",
      count: attention.contradictions,
      text: `${plural(attention.contradictions, "contradiction")} left open`,
    },
    { href: "/jobs", count: attention.failedJobs, text: plural(attention.failedJobs, "failed job") },
  ].filter((item) => item.count > 0)

  if (items.length === 0) return <p className="mb-6 text-muted">Nothing is waiting for you.</p>
  return (
    <section className="mb-6 rounded-control bg-open p-4 sm:p-6">
      <h2 className="text-xl font-semibold text-open-ink">Waiting for you</h2>
      <ul className="mt-1 flex flex-wrap gap-x-8">
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="inline-flex min-h-11 items-center text-lg underline underline-offset-4">
              {item.text}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Totals({ data }: { data: DashboardData }) {
  const { summary, trends } = data
  const rows = [
    { name: "Sources", total: summary.sourceCount, week: deltaThisWeek(trends.series.sources), href: "/sources" },
    { name: "Observations", total: summary.observationCount, week: null, href: "/observations" },
    { name: "Claims", total: summary.claimCount, week: deltaThisWeek(trends.series.claims), href: "/claims" },
    { name: "Concepts", total: summary.conceptCount, week: deltaThisWeek(trends.series.concepts), href: "/concepts" },
  ]
  return (
    <table className="w-full text-left">
      <thead className="text-sm text-muted">
        <tr>
          <th scope="col" className="pb-1 font-normal">
            <span className="sr-only">Kind</span>
          </th>
          <th scope="col" className="pb-1 text-right font-normal">
            Total
          </th>
          <th scope="col" className="pb-1 text-right font-normal">
            This week
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-hairline">
        {rows.map((row) => (
          <tr key={row.name}>
            <th scope="row" className="font-normal">
              <Link href={row.href} className="flex min-h-11 items-center hover:underline hover:underline-offset-4">
                {row.name}
              </Link>
            </th>
            <td className="text-right font-semibold">{row.total}</td>
            <td className="text-right text-muted">{row.week === null ? "" : `+${row.week}`}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
