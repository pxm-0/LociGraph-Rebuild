"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { approveConceptCandidate, listConceptCandidates, rejectConceptCandidate } from "@/lib/api"
import { CANDIDATE_PAGE, notifyAttentionChanged } from "@/lib/attention"
import { errorText, label } from "@/lib/format"
import type { ConceptCandidate } from "@/lib/types"
import { Button } from "@/components/ui/Button"
import { Empty, Notice, PageHeader } from "@/components/ui/Page"
import { Skeleton } from "@/components/ui/Skeleton"

type Outcome =
  | { state: "working" }
  | { state: "approved"; conceptId: string }
  | { state: "rejected" }
  | { state: "error"; message: string }

export function CandidateReview() {
  const [candidates, setCandidates] = useState<ConceptCandidate[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({})
  const [page, setPage] = useState(0)

  useEffect(() => {
    let cancelled = false
    listConceptCandidates({ status: "proposed", limit: CANDIDATE_PAGE })
      .then((data) => {
        if (cancelled) return
        setCandidates(data)
        setOutcomes({})
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorText(err, "The candidates did not load."))
      })
    return () => {
      cancelled = true
    }
  }, [page])

  async function decide(candidate: ConceptCandidate, action: () => Promise<Outcome>, failure: string) {
    const record = (outcome: Outcome) =>
      setOutcomes((current) => ({ ...current, [candidate.id]: outcome }))
    record({ state: "working" })
    try {
      record(await action())
      notifyAttentionChanged()
    } catch (err: unknown) {
      record({ state: "error", message: errorText(err, failure) })
    }
  }

  const approve = (candidate: ConceptCandidate) =>
    decide(
      candidate,
      async () => ({ state: "approved", conceptId: (await approveConceptCandidate(candidate.id)).id }),
      "It was not approved. Try again.",
    )

  const reject = (candidate: ConceptCandidate) =>
    decide(
      candidate,
      async () => {
        await rejectConceptCandidate(candidate.id)
        return { state: "rejected" }
      },
      "It was not rejected. Try again.",
    )

  const isDecided = (candidate: ConceptCandidate) =>
    ["approved", "rejected"].includes(outcomes[candidate.id]?.state ?? "")
  const waiting = candidates?.filter((c) => !isDecided(c)).length ?? 0
  const isFullPage = candidates?.length === CANDIDATE_PAGE

  return (
    <>
      <PageHeader
        title="Review"
        count={candidates === null ? null : `${waiting}${isFullPage ? "+" : ""} waiting`}
      />
      <p className="mb-6 max-w-[65ch] text-muted">
        These concepts were found in your claims. Approve one to add it to your map.
      </p>
      {error !== null && <Notice>{error}</Notice>}
      {candidates === null && error === null && <Skeleton />}
      {candidates?.length === 0 && (
        <Empty>
          Nothing is waiting for review. New concepts appear here after claims are extracted from a{" "}
          <Link href="/sources" className="text-link">
            source
          </Link>
          .
        </Empty>
      )}

      {candidates !== null && candidates.length > 0 && (
        <ul className="divide-y divide-hairline rounded-control bg-surface px-4 sm:px-6">
          {candidates.map((candidate) => {
            const outcome = outcomes[candidate.id]
            return (
              <li
                key={candidate.id}
                className="grid gap-4 py-5 md:grid-cols-[minmax(0,1fr)_240px] md:items-center"
              >
                <div className="min-w-0">
                  <h2 className="break-words text-xl font-semibold">{candidate.candidateName}</h2>
                  <p className="mt-1 max-w-[65ch]">{candidate.rationale}</p>
                  <p className="mt-1 text-sm text-muted">
                    {label(candidate.conceptType)} · {Math.round(candidate.confidence * 100)}% confident ·{" "}
                    <Link href={`/claims/${candidate.claimId}`} className="underline underline-offset-2">
                      Read the claim
                    </Link>
                  </p>
                </div>
                <div className="flex min-h-11 flex-wrap items-center gap-2 md:justify-end" aria-live="polite">
                  {outcome?.state === "approved" ? (
                    <p>
                      Approved.{" "}
                      <Link href={`/concepts/${outcome.conceptId}`} className="text-link">
                        Open concept
                      </Link>
                    </p>
                  ) : outcome?.state === "rejected" ? (
                    <p className="text-muted">Rejected</p>
                  ) : (
                    <>
                      <Button
                        disabled={outcome?.state === "working"}
                        onClick={() => approve(candidate)}
                        aria-label={`Approve ${candidate.candidateName}`}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={outcome?.state === "working"}
                        onClick={() => reject(candidate)}
                        aria-label={`Reject ${candidate.candidateName}`}
                      >
                        Reject
                      </Button>
                      {outcome?.state === "error" && (
                        <p role="alert" className="w-full text-sm font-semibold text-open-ink md:text-right">
                          {outcome.message}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {isFullPage && waiting === 0 && (
        <Button className="mt-6" onClick={() => setPage((current) => current + 1)}>
          Show the next candidates
        </Button>
      )}
    </>
  )
}
