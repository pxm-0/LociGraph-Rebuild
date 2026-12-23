"use client"

import Link from "next/link"
import { useCallback, useState } from "react"
import { getConceptsCount, listConcepts } from "@/lib/api"
import { label, plural } from "@/lib/format"
import { usePagedList } from "@/lib/usePagedList"
import { SelectFilter } from "@/components/ui/Filters"
import { Empty, listCount, LoadMore, Notice, PageHeader } from "@/components/ui/Page"
import { Skeleton } from "@/components/ui/Skeleton"

const CONCEPT_TYPES = [
  "idea",
  "person",
  "place",
  "object",
  "event",
  "system",
  "value",
  "belief",
  "theme",
  "project",
]
const TYPE_OPTIONS = [
  { value: "", label: "All" },
  ...CONCEPT_TYPES.map((value) => ({ value, label: label(value) })),
]

export default function ConceptsPage() {
  const [conceptType, setConceptType] = useState("")
  const load = useCallback(
    (page: { limit: number; offset: number }) => listConcepts({ conceptType, ...page }),
    [conceptType],
  )
  const count = useCallback(() => getConceptsCount({ conceptType }), [conceptType])
  const { items, total, error, hasMore, loadMore, loadingMore } = usePagedList(load, count)

  return (
    <>
      <PageHeader title="Concepts" count={listCount(items?.length ?? null, total)}>
        <SelectFilter label="Type" options={TYPE_OPTIONS} value={conceptType} onChange={setConceptType} />
      </PageHeader>
      {error !== null && <Notice>{error}</Notice>}
      {items === null && error === null && <Skeleton className="h-12" />}

      {items !== null && items.length > 0 && (
        <ul className="divide-y divide-hairline rounded-control bg-surface">
          {items.map((concept) => (
            <li key={concept.id}>
              <Link
                href={`/concepts/${concept.id}`}
                className="grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 px-4 py-3 hover:bg-surface-hover sm:grid-cols-[minmax(0,1fr)_120px_100px] sm:px-6"
              >
                <span className="min-w-0">
                  <span className="break-words text-lg font-semibold">{concept.conceptName}</span>
                  {concept.description && (
                    <span className="line-clamp-1 text-muted">{concept.description}</span>
                  )}
                </span>
                <span className="hidden text-muted sm:block">{label(concept.conceptType)}</span>
                <span className="text-right text-muted">{plural(concept.claimCount, "claim")}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {items?.length === 0 && (
        <Empty>
          {conceptType === "" ? (
            <>
              No concepts yet. Approve one in{" "}
              <Link href="/review" className="text-link">
                Review
              </Link>{" "}
              to add it here.
            </>
          ) : (
            "No concepts of this type."
          )}
        </Empty>
      )}
      {hasMore && <LoadMore loading={loadingMore} onClick={loadMore} />}
    </>
  )
}
