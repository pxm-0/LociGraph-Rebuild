"use client"

import { useCallback, useState } from "react"
import { getContradictionsCount, listContradictions } from "@/lib/api"
import { label } from "@/lib/format"
import { useConceptNames } from "@/lib/names"
import { usePagedList } from "@/lib/usePagedList"
import { ContradictionItem } from "@/components/domain/ContradictionItem"
import { FilterTabs } from "@/components/ui/Filters"
import { Empty, listCount, LoadMore, Notice, PageHeader } from "@/components/ui/Page"
import { Skeleton } from "@/components/ui/Skeleton"

const OPTIONS = [
  ...["unresolved", "true_conflict", "evolution", "contextual_difference", "both"].map((value) => ({
    value,
    label: label(value),
  })),
  { value: "", label: "All" },
]

export default function ContradictionsPage() {
  const [classification, setClassification] = useState("unresolved")
  const conceptNames = useConceptNames()
  const load = useCallback(
    (page: { limit: number; offset: number }) => listContradictions({ classification, ...page }),
    [classification],
  )
  const count = useCallback(() => getContradictionsCount({ classification }), [classification])
  const { items, setItems, total, error, hasMore, loadMore, loadingMore } = usePagedList(load, count)

  return (
    <>
      <PageHeader title="Contradictions" count={listCount(items?.length ?? null, total)} />
      <FilterTabs
        label="Decision"
        className="mb-6"
        options={OPTIONS}
        value={classification}
        onChange={setClassification}
      />
      {error !== null && <Notice>{error}</Notice>}
      {items === null && error === null && <Skeleton rows={3} className="h-40" />}
      <div className="space-y-3">
        {items?.map((contradiction) => (
          <ContradictionItem
            key={contradiction.id}
            contradiction={contradiction}
            conceptName={conceptNames.get(contradiction.conceptId) ?? "Open concept"}
            onDecided={(updated) =>
              // The decided row stays where it was and says what was decided.
              setItems((prev) => (prev ?? []).map((c) => (c.id === updated.id ? updated : c)))
            }
          />
        ))}
      </div>
      {items?.length === 0 && (
        <Empty>
          {classification === "unresolved"
            ? "Nothing is left open. When two of your claims disagree, they appear here side by side."
            : "No contradictions here."}
        </Empty>
      )}
      {hasMore && <LoadMore loading={loadingMore} onClick={loadMore} />}
    </>
  )
}
