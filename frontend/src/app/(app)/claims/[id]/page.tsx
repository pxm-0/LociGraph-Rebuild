"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { getClaim, getClaimContext } from "@/lib/api"
import { errorText, formatDate, formatDateTime, label } from "@/lib/format"
import { useSourceNames } from "@/lib/names"
import type { Claim, ClaimContext } from "@/lib/types"
import { FacetMark } from "@/components/domain/FacetMark"
import { SourceName } from "@/components/domain/SourceName"
import { Notice, PageHeader } from "@/components/ui/Page"
import { Skeleton } from "@/components/ui/Skeleton"

export default function ClaimPage({ params }: { params: { id: string } }) {
  const [claim, setClaim] = useState<Claim | null>(null)
  const [context, setContext] = useState<ClaimContext | null>(null)
  const [missing, setMissing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const sourceNames = useSourceNames()

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const found = await getClaim(params.id)
        if (cancelled) return
        if (found === null) {
          setMissing(true)
          return
        }
        setClaim(found)
        const loaded = await getClaimContext(params.id)
        if (!cancelled) setContext(loaded)
      } catch (err: unknown) {
        if (!cancelled) setError(errorText(err, "The claim did not load."))
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [params.id])

  if (missing) {
    return (
      <>
        <PageHeader title="Claim not found" />
        <Link href="/claims" className="text-link">
          See all claims
        </Link>
      </>
    )
  }

  return (
    <>
      <PageHeader title="Claim" />
      {error !== null && <Notice>{error}</Notice>}
      {claim === null && error === null && <Skeleton rows={2} />}

      {claim !== null && (
        <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="space-y-10">
            <div className="rounded-control bg-surface p-6">
              <p className="max-w-[40ch] break-words font-voice text-2xl leading-snug">{claim.claimText}</p>
              <p className="mt-4 text-sm text-muted">
                <FacetMark facet={claim.assertionType} /> · {label(claim.claimType)} ·{" "}
                {Math.round(claim.confidence * 100)}% confident · added {formatDate(claim.createdAt)}
              </p>
            </div>

            <section>
              <h2 className="mb-3 text-xl font-semibold">Where it came from</h2>
              {context === null ? (
                error === null && <Skeleton rows={1} />
              ) : context.observation === null ? (
                <p className="text-muted">The original observation is no longer stored.</p>
              ) : (
                <>
                  <blockquote className="max-w-[65ch] whitespace-pre-wrap break-words font-voice text-lg leading-relaxed">
                    {context.observation.content}
                  </blockquote>
                  <p className="mt-3 text-sm text-muted">
                    {[context.observation.speaker, formatDateTime(context.observation.observedAt)]
                      .filter(Boolean)
                      .map((part) => `${part} · `)}
                    <SourceName id={claim.sourceId} names={sourceNames} />
                  </p>
                </>
              )}
            </section>
          </div>

          <section>
            <h2 className="mb-3 text-xl font-semibold">Concepts</h2>
            {context === null && error === null && <Skeleton rows={1} className="h-11" />}
            {context !== null && context.concepts.length === 0 && (
              <p className="text-muted">Not part of a concept yet.</p>
            )}
            <ul>
              {context?.concepts.map((concept) => (
                <li key={concept.id}>
                  <Link
                    href={`/concepts/${concept.id}`}
                    className="text-link inline-flex min-h-11 items-center text-lg"
                  >
                    {concept.conceptName}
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
