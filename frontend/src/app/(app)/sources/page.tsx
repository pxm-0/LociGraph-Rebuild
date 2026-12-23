"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { embedClaims, extractClaims, listSources, purgeSource } from "@/lib/api"
import { filterByStatus } from "@/lib/derive"
import { errorText, label } from "@/lib/format"
import type { Source } from "@/lib/types"
import { useSourceJobs } from "@/lib/useSourceJobs"
import { SourceItem } from "@/components/domain/SourceItem"
import { buttonClass } from "@/components/ui/Button"
import { FilterTabs } from "@/components/ui/Filters"
import { Empty, listCount, Notice, PageHeader } from "@/components/ui/Page"
import { Skeleton } from "@/components/ui/Skeleton"

const STATUSES = ["VERIFIED", "PENDING", "INGESTING", "QUARANTINED", "PURGED"]
const OPTIONS = [
  { value: "ALL", label: "All" },
  ...STATUSES.map((value) => ({ value, label: label(value) })),
]

export default function SourcesPage() {
  const [sources, setSources] = useState<Source[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState("ALL")

  const refresh = useCallback(async () => {
    try {
      setSources(await listSources())
    } catch (err: unknown) {
      setError(errorText(err, "The sources did not load."))
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const { extracting, embedding, watch } = useSourceJobs({ onFinished: refresh, onError: setError })

  async function attempt(action: () => Promise<void>, fallback: string) {
    setError(null)
    try {
      await action()
    } catch (err: unknown) {
      setError(errorText(err, fallback))
    }
  }

  const extract = (source: Source) =>
    attempt(async () => {
      const { jobIds } = await extractClaims(source.id, source.claimCount > 0)
      void watch(source.id, "extract_claims", jobIds)
    }, "Claim extraction did not start.")

  const embed = (source: Source) =>
    attempt(async () => {
      const { jobId } = await embedClaims(source.id)
      void watch(source.id, "embed_claims", [jobId])
    }, "The claims were not made searchable.")

  const remove = (source: Source) =>
    attempt(async () => {
      await purgeSource(source.id)
      await refresh()
    }, "The source was not deleted.")

  const shown = sources === null ? [] : filterByStatus(sources, status)

  return (
    <>
      <PageHeader
        title="Sources"
        count={listCount(sources === null ? null : shown.length, sources?.length ?? null)}
      >
        <Link href="/import" className={buttonClass()}>
          Import
        </Link>
      </PageHeader>
      <FilterTabs label="Status" className="mb-6" options={OPTIONS} value={status} onChange={setStatus} />
      {error !== null && <Notice>{error}</Notice>}
      {sources === null && error === null && <Skeleton className="h-24" />}
      {shown.length > 0 && (
        <ul className="divide-y divide-hairline rounded-control bg-surface">
          {shown.map((source) => (
            <SourceItem
              key={source.id}
              source={source}
              extracting={extracting[source.id]}
              embedding={embedding[source.id]}
              onExtract={extract}
              onEmbed={embed}
              onDelete={remove}
            />
          ))}
        </ul>
      )}
      {sources !== null && shown.length === 0 && (
        <Empty>
          {sources.length === 0
            ? "Nothing imported yet. Bring in a conversation export, a document or your notes to start."
            : "No sources have this status."}
        </Empty>
      )}
    </>
  )
}
