"use client"

import Link from "next/link"
import { useState } from "react"
import { classifyContradiction } from "@/lib/api"
import { notifyAttentionChanged } from "@/lib/attention"
import { errorText, formatDate, label } from "@/lib/format"
import type { Contradiction } from "@/lib/types"
import { FacetMark } from "./FacetMark"

const DECISIONS = ["true_conflict", "evolution", "contextual_difference", "both"] as const

interface ContradictionItemProps {
  contradiction: Contradiction
  /** Left out where the surrounding page is already about the concept. */
  conceptName?: string
  onDecided: (updated: Contradiction) => void
}

/** Two claims side by side. Coral while the question is open, plain once it is decided. */
export function ContradictionItem({ contradiction, conceptName, onDecided }: ContradictionItemProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isOpen = contradiction.classification === "unresolved"

  async function decide(decision: string) {
    setBusy(true)
    setError(null)
    try {
      onDecided(await classifyContradiction(contradiction.id, decision))
      notifyAttentionChanged()
    } catch (err: unknown) {
      setError(errorText(err, "Your decision was not saved. Try again."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className={`rounded-control p-4 sm:p-6 ${isOpen ? "bg-open" : "bg-surface"}`}>
      <p className="mb-3 flex flex-wrap items-baseline gap-x-3">
        <strong className={isOpen ? "text-open-ink" : "text-ink"}>
          {label(contradiction.classification)}
        </strong>
        {conceptName && (
          <Link href={`/concepts/${contradiction.conceptId}`} className="underline underline-offset-4">
            {conceptName}
          </Link>
        )}
      </p>
      <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
        {[contradiction.claimA, contradiction.claimB].map((claim) => (
          <div key={claim.id}>
            <Link
              href={`/claims/${claim.id}`}
              className="block max-w-[65ch] break-words font-voice text-xl leading-snug decoration-1 underline-offset-4 hover:underline"
            >
              {claim.claimText}
            </Link>
            <p className="mt-1 text-sm">
              {isOpen ? label(claim.assertionType) : <FacetMark facet={claim.assertionType} />},{" "}
              {formatDate(claim.createdAt)}
            </p>
          </div>
        ))}
      </div>
      {contradiction.rationale && <p className="mt-4 max-w-[70ch]">{contradiction.rationale}</p>}
      {isOpen && (
        <div role="group" aria-label="Decide" className="mt-4 flex flex-wrap gap-2">
          {DECISIONS.map((decision) => (
            <button
              key={decision}
              type="button"
              disabled={busy}
              onClick={() => decide(decision)}
              className="min-h-11 rounded-control border border-open-ink px-4 font-semibold text-open-ink hover:bg-open-ink hover:text-open disabled:opacity-55"
            >
              {label(decision)}
            </button>
          ))}
        </div>
      )}
      {error !== null && (
        <p role="alert" className="mt-3 font-semibold text-open-ink">
          {error}
        </p>
      )}
    </article>
  )
}
