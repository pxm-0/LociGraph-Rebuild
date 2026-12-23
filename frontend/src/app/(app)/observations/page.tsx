"use client"

import { useSearchParams } from "next/navigation"
import type { FormEvent } from "react"
import { Suspense, useCallback, useEffect, useState } from "react"
import { getObservationsCount, listObservations } from "@/lib/api"
import { formatDateTime } from "@/lib/format"
import { useSourceNames } from "@/lib/names"
import { usePagedList } from "@/lib/usePagedList"
import { SourceName } from "@/components/domain/SourceName"
import { Button } from "@/components/ui/Button"
import { SelectFilter } from "@/components/ui/Filters"
import { Empty, listCount, LoadMore, Notice, PageHeader } from "@/components/ui/Page"
import { Skeleton } from "@/components/ui/Skeleton"

export default function ObservationsPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Observations />
    </Suspense>
  )
}

function Observations() {
  const linkedSource = useSearchParams().get("source") ?? ""
  const [sourceId, setSourceId] = useState(linkedSource)
  const [speaker, setSpeaker] = useState("")
  const sourceNames = useSourceNames()

  // Following another source link while already on this page.
  useEffect(() => setSourceId(linkedSource), [linkedSource])

  const load = useCallback(
    (page: { limit: number; offset: number }) => listObservations({ sourceId, speaker, ...page }),
    [sourceId, speaker],
  )
  const count = useCallback(() => getObservationsCount({ sourceId, speaker }), [sourceId, speaker])
  const { items, total, error, hasMore, loadMore, loadingMore } = usePagedList(load, count)

  function applySpeaker(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSpeaker(String(new FormData(event.currentTarget).get("speaker") ?? "").trim())
  }

  const sourceOptions = [
    { value: "", label: "All" },
    ...[...sourceNames].map(([value, name]) => ({ value, label: name })),
    // Keeps a linked source selected until its name has loaded.
    ...(sourceId !== "" && !sourceNames.has(sourceId) ? [{ value: sourceId, label: "Linked source" }] : []),
  ]

  return (
    <>
      <PageHeader title="Observations" count={listCount(items?.length ?? null, total)} />
      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <SelectFilter
          label="Source"
          className="w-full sm:w-80"
          options={sourceOptions}
          value={sourceId}
          onChange={setSourceId}
        />
        <form onSubmit={applySpeaker} className="flex items-center gap-2">
          <label htmlFor="speaker" className="text-muted">
            Speaker
          </label>
          <input id="speaker" name="speaker" className="field min-w-0 sm:w-40" />
          <Button type="submit" variant="ghost">
            Apply
          </Button>
        </form>
      </div>

      {error !== null && <Notice>{error}</Notice>}
      {items === null && error === null && <Skeleton className="h-24" />}
      {items !== null && items.length > 0 && (
        <ul className="divide-y divide-hairline rounded-control bg-surface px-4 sm:px-6">
          {items.map((observation) => (
            <li key={observation.id} className="py-5">
              <p className="max-w-[65ch] whitespace-pre-wrap break-words font-voice text-lg leading-relaxed">
                {observation.content}
              </p>
              <p className="mt-2 text-sm text-muted">
                {[observation.speaker, formatDateTime(observation.observedAt)]
                  .filter(Boolean)
                  .map((part) => `${part} · `)}
                <SourceName id={observation.sourceId} names={sourceNames} />
              </p>
            </li>
          ))}
        </ul>
      )}
      {items?.length === 0 && <Empty>No observations match.</Empty>}
      {hasMore && <LoadMore loading={loadingMore} onClick={loadMore} />}
    </>
  )
}
