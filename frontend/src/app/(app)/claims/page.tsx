"use client"

import { useCallback, useState } from "react"
import { getClaimsCount, listClaims } from "@/lib/api"
import { label } from "@/lib/format"
import { useSourceNames } from "@/lib/names"
import { usePagedList } from "@/lib/usePagedList"
import { ClaimItem, ClaimList } from "@/components/domain/ClaimItem"
import { FilterTabs, SelectFilter } from "@/components/ui/Filters"
import { Empty, listCount, LoadMore, Notice, PageHeader } from "@/components/ui/Page"
import { Skeleton } from "@/components/ui/Skeleton"

const CLAIM_TYPES = [
  "fact",
  "event",
  "belief",
  "preference",
  "definition",
  "relationship",
  "emotion",
  "interpretation",
  "decision",
  "task",
]
const FACETS = ["reality", "perception", "interpretation"]
const withAll = (values: string[]) => [
  { value: "", label: "All" },
  ...values.map((value) => ({ value, label: label(value) })),
]

export default function ClaimsPage() {
  const [facet, setFacet] = useState("")
  const [claimType, setClaimType] = useState("")
  const [text, setText] = useState("")
  const sourceNames = useSourceNames()

  const load = useCallback(
    (page: { limit: number; offset: number }) =>
      listClaims({ assertionType: facet, claimType, ...page }),
    [facet, claimType],
  )
  const count = useCallback(
    () => getClaimsCount({ assertionType: facet, claimType }),
    [facet, claimType],
  )
  const { items, total, error, hasMore, loadMore, loadingMore } = usePagedList(load, count)

  const needle = text.trim().toLowerCase()
  const shown = items?.filter((claim) => claim.claimText.toLowerCase().includes(needle)) ?? []

  return (
    <>
      <PageHeader title="Claims" count={listCount(items?.length ?? null, total)} />
      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <FilterTabs label="Held as" options={withAll(FACETS)} value={facet} onChange={setFacet} />
        <SelectFilter label="Type" options={withAll(CLAIM_TYPES)} value={claimType} onChange={setClaimType} />
        <input
          type="search"
          aria-label="Filter the claims shown"
          placeholder="Filter the claims shown"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="field sm:w-64"
        />
      </div>

      {error !== null && <Notice>{error}</Notice>}
      {items === null && error === null && <Skeleton />}
      {shown.length > 0 && (
        <ClaimList>
          {shown.map((claim) => (
            <li key={claim.id}>
              <ClaimItem claim={claim} sourceNames={sourceNames} />
            </li>
          ))}
        </ClaimList>
      )}
      {items !== null && shown.length === 0 && (
        <Empty>
          {needle !== "" && hasMore
            ? "None of the claims loaded so far contain this. Load more, or search the whole archive with the box at the top."
            : "No claims match."}
        </Empty>
      )}
      {hasMore && <LoadMore loading={loadingMore} onClick={loadMore} />}
    </>
  )
}
