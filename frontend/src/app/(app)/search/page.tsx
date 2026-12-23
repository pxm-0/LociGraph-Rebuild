"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useState } from "react"
import { search } from "@/lib/api"
import { errorText } from "@/lib/format"
import { useConceptNames, useSourceNames } from "@/lib/names"
import type { SearchResult } from "@/lib/types"
import { ClaimItem, ClaimList } from "@/components/domain/ClaimItem"
import { Empty, Notice, PageHeader } from "@/components/ui/Page"
import { Skeleton } from "@/components/ui/Skeleton"

export default function SearchPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Results />
    </Suspense>
  )
}

function Results() {
  const query = (useSearchParams().get("q") ?? "").trim()
  const [results, setResults] = useState<SearchResult[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const conceptNames = useConceptNames()
  const sourceNames = useSourceNames()

  useEffect(() => {
    setResults(null)
    setError(null)
    if (query === "") return
    let cancelled = false
    search(query)
      .then((data) => {
        if (!cancelled) setResults(data)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorText(err, "The search did not finish. Try again."))
      })
    return () => {
      cancelled = true
    }
  }, [query])

  if (query === "") {
    return (
      <>
        <PageHeader title="Search" />
        <Empty>
          Type in the box at the top of the page. Claims are matched by meaning, so the exact words
          do not have to appear.
        </Empty>
      </>
    )
  }

  const needle = query.toLowerCase()
  const concepts = [...conceptNames].filter(([, name]) => name.toLowerCase().includes(needle))

  return (
    <>
      <PageHeader title={`Results for “${query}”`} />
      {concepts.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-2 text-xl font-semibold">Concepts</h2>
          <ul className="flex flex-wrap gap-x-6">
            {concepts.map(([id, name]) => (
              <li key={id}>
                <Link href={`/concepts/${id}`} className="text-link inline-flex min-h-11 items-center text-lg">
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2 className="mb-3 text-xl font-semibold">Claims</h2>
        {error !== null && <Notice>{error}</Notice>}
        {results === null && error === null && <Skeleton />}
        {results?.length === 0 && (
          <Empty>
            No claims are close to this. Claims from a source can be found once you choose “Make
            searchable” in{" "}
            <Link href="/sources" className="text-link">
              Sources
            </Link>
            .
          </Empty>
        )}
        {results !== null && results.length > 0 && (
          <ClaimList>
            {results.map((result) => (
              <li key={result.id}>
                <ClaimItem
                  claim={result}
                  sourceNames={sourceNames}
                  extra={`${Math.round(result.similarity * 100)}% match`}
                />
              </li>
            ))}
          </ClaimList>
        )}
      </section>
    </>
  )
}
