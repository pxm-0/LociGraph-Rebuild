import Link from "next/link"
import { plural } from "@/lib/format"
import type { Claim, Contradiction } from "@/lib/types"
import { ClaimItem } from "@/components/domain/ClaimItem"

const HEADINGS = {
  reality: { title: "Reality", color: "text-reality", empty: "Nothing is recorded as fact here yet." },
  perception: { title: "Perception", color: "text-perception", empty: "No perceptions recorded here yet." },
  interpretation: { title: "Interpretation", color: "text-interpretation", empty: "" },
} as const

interface EvidenceProps {
  facet: keyof typeof HEADINGS
  claims: Claim[]
  sourceNames: ReadonlyMap<string, string>
}

/** One side of the commentary: every claim about the concept held in this way. */
export function Evidence({ facet, claims, sourceNames }: EvidenceProps) {
  const heading = HEADINGS[facet]
  return (
    <div>
      <h2 className={`mb-4 text-lg font-semibold ${heading.color}`}>
        {heading.title} · {plural(claims.length, "claim")}
      </h2>
      {claims.length === 0 ? (
        <p className="text-muted">{heading.empty}</p>
      ) : (
        <ul className="space-y-5">
          {claims.map((claim) => (
            <li key={claim.id}>
              <ClaimItem claim={claim} sourceNames={sourceNames} compact />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

interface LeftOpenProps {
  conceptName: string
  contradictions: Contradiction[]
}

export function LeftOpen({ conceptName, contradictions }: LeftOpenProps) {
  if (contradictions.length === 0) {
    return <p className="text-muted">Nothing is left open in {conceptName}.</p>
  }
  return (
    <div className="grid gap-x-8 gap-y-4 xl:grid-cols-[200px_minmax(0,1fr)]">
      <div>
        <h2 className="text-2xl font-semibold text-open-ink">Left open</h2>
        <p className="mt-1">
          {plural(contradictions.length, "contradiction")} in {conceptName}
        </p>
        <Link
          href="/contradictions"
          className="mt-1 inline-flex min-h-11 items-center font-semibold text-open-ink underline underline-offset-4"
        >
          Decide
        </Link>
      </div>
      <ul className="space-y-5">
        {contradictions.map((c) => (
          <li key={c.id} className="grid gap-x-8 gap-y-3 md:grid-cols-2">
            {[c.claimA, c.claimB].map((claim) => (
              <Link
                key={claim.id}
                href={`/claims/${claim.id}`}
                className="max-w-[60ch] break-words font-voice text-lg leading-snug underline-offset-4 hover:underline"
              >
                {claim.claimText}
              </Link>
            ))}
          </li>
        ))}
      </ul>
    </div>
  )
}
