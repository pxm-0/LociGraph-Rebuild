import Link from "next/link"
import type { ReactNode } from "react"
import { formatDate, label } from "@/lib/format"
import type { Claim } from "@/lib/types"
import { FacetMark } from "./FacetMark"
import { SourceName } from "./SourceName"

interface ClaimItemProps {
  claim: Claim
  sourceNames: ReadonlyMap<string, string>
  /** Leave out the facet and type where the surrounding column already says them. */
  compact?: boolean
  /** Anything this list knows about the claim, such as how well it matches. */
  extra?: ReactNode
}

/** A claim in the owner's words, with where it came from. */
export function ClaimItem({ claim, sourceNames, compact = false, extra }: ClaimItemProps) {
  return (
    <article>
      <Link
        href={`/claims/${claim.id}`}
        className="block max-w-[65ch] break-words font-voice text-lg leading-snug decoration-1 underline-offset-4 hover:underline"
      >
        {claim.claimText}
      </Link>
      <p className="mt-1 text-sm text-muted">
        {!compact && (
          <>
            <FacetMark facet={claim.assertionType} /> · {label(claim.claimType)} ·{" "}
            {Math.round(claim.confidence * 100)}% confident ·{" "}
          </>
        )}
        {extra && <>{extra} · </>}
        <SourceName id={claim.sourceId} names={sourceNames} />,{" "}
        <span className="whitespace-nowrap">{formatDate(claim.createdAt)}</span>
      </p>
    </article>
  )
}

export function ClaimList({ children }: { children: ReactNode }) {
  return (
    <ul className="divide-y divide-hairline rounded-control bg-surface px-4 sm:px-6 [&>li]:py-5">
      {children}
    </ul>
  )
}
