"use client"

import { useState } from "react"
import { acceptLoggedItem, rejectLoggedItem } from "@/lib/api"
import { notifyAttentionChanged } from "@/lib/attention"
import { errorText, label } from "@/lib/format"
import type { CustodianLoggedItem } from "@/lib/types"
import { Button } from "@/components/ui/Button"

function summarize(item: CustodianLoggedItem): string {
  const c = item.content
  switch (item.itemType) {
    case "observation":
      return `Log as observation: "${c.content}"`
    case "note":
      return `Save as note: "${c.content}"`
    case "claim":
      return `Log as claim (${label(String(c.claim_type))}, ${label(String(c.assertion_type))}): "${c.claim_text}"`
    case "task":
      return `Log as task: "${c.claim_text}"`
    case "concept_candidate":
      return `Link to concept "${c.candidate_name}" (${label(String(c.concept_type))})`
    case "reality_assertion":
      return "Mark this claim as reality"
    case "perception_assertion":
      return "Mark this claim as perception"
    case "contradiction":
      return "Flag these two claims as contradicting each other"
    case "importance_signal":
      return `Pin this ${c.target_type} as important`
    case "contradiction_classification":
      return `Decide the contradiction as "${label(String(c.classification))}"`
    default:
      return label(item.itemType)
  }
}

interface ProposalCardProps {
  item: CustodianLoggedItem
  onResolved: (item: CustodianLoggedItem) => void
}

/** The Custodian only proposes. Nothing changes until the owner accepts. */
export function ProposalCard({ item, onResolved }: ProposalCardProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function resolve(action: (id: string) => Promise<CustodianLoggedItem>) {
    setBusy(true)
    setError(null)
    try {
      onResolved(await action(item.id))
      notifyAttentionChanged()
    } catch (err: unknown) {
      setError(errorText(err, "That was not saved. Try again."))
      setBusy(false)
    }
  }

  if (item.status !== "proposed") {
    const verb = item.status === "accepted" ? "Accepted" : label(item.status)
    return (
      <p className="text-sm text-muted">
        {verb}: {summarize(item)}
      </p>
    )
  }

  return (
    <div className="rounded-control bg-canvas p-3">
      <p className="break-words">{summarize(item)}</p>
      <div className="mt-3 flex gap-2">
        <Button disabled={busy} onClick={() => resolve(acceptLoggedItem)}>
          Accept
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => resolve(rejectLoggedItem)}>
          Reject
        </Button>
      </div>
      {error !== null && (
        <p role="alert" className="mt-2 text-sm font-semibold text-open-ink">
          {error}
        </p>
      )}
    </div>
  )
}
