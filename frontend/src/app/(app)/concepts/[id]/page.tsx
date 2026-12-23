"use client"

import { useEffect, useState } from "react"
import { getConcept, getConceptClaims, getConceptRevisions, listContradictions } from "@/lib/api"
import { errorText, formatDate, label, plural } from "@/lib/format"
import { useSourceNames } from "@/lib/names"
import { markConceptSeen } from "@/lib/seen"
import type { Claim, Concept, Contradiction, Revision } from "@/lib/types"
import { ContradictionItem } from "@/components/domain/ContradictionItem"
import { RevisionForm } from "@/components/domain/RevisionForm"
import { Evidence } from "@/components/planetarium/Commentary"
import { Notice, PageHeader } from "@/components/ui/Page"
import { Skeleton } from "@/components/ui/Skeleton"

export default function ConceptPage({ params }: { params: { id: string } }) {
  const conceptId = params.id
  const [concept, setConcept] = useState<Concept | null>(null)
  const [missing, setMissing] = useState(false)
  const [claims, setClaims] = useState<Claim[] | null>(null)
  const [revisions, setRevisions] = useState<Revision[] | null>(null)
  const [contradictions, setContradictions] = useState<Contradiction[]>([])
  const [error, setError] = useState<string | null>(null)
  const sourceNames = useSourceNames()

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const found = await getConcept(conceptId)
        if (cancelled) return
        if (found === null) {
          setMissing(true)
          return
        }
        setConcept(found)
        markConceptSeen(conceptId)
        const [loadedClaims, loadedRevisions, loadedContradictions] = await Promise.all([
          getConceptClaims(conceptId),
          getConceptRevisions(conceptId),
          listContradictions({ conceptId }),
        ])
        if (cancelled) return
        setClaims(loadedClaims)
        setRevisions(loadedRevisions)
        setContradictions(loadedContradictions)
      } catch (err: unknown) {
        if (!cancelled) setError(errorText(err, "The concept did not load."))
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [conceptId])

  function handleSaved(revision: Revision) {
    setRevisions((prev) => [revision, ...(prev ?? [])])
    setConcept((prev) => (prev ? { ...prev, description: revision.newDescription } : prev))
  }

  if (missing) return <PageHeader title="Concept not found" />
  if (concept === null) return error !== null ? <Notice>{error}</Notice> : <Skeleton rows={3} />

  const heldAs = (facet: string) => claims?.filter((c) => c.assertionType === facet) ?? []
  const interpretation = heldAs("interpretation")

  return (
    <>
      <PageHeader
        title={concept.conceptName}
        count={`${label(concept.conceptType)} · ${plural(concept.claimCount, "claim")}`}
      />
      {error !== null && <Notice>{error}</Notice>}
      <p className="max-w-[65ch] text-lg leading-relaxed">
        {concept.description ?? "You have not described this concept yet."}
      </p>
      <RevisionForm conceptId={conceptId} current={concept.description} onSaved={handleSaved} />

      <div className="mt-10 grid gap-1 md:grid-cols-2">
        <section aria-label="Reality" className="bg-surface p-6">
          {claims === null ? (
            error === null && <Skeleton rows={2} />
          ) : (
            <Evidence facet="reality" claims={heldAs("reality")} sourceNames={sourceNames} />
          )}
        </section>
        <section aria-label="Perception" className="space-y-8 bg-surface p-6">
          {claims === null ? (
            error === null && <Skeleton rows={2} />
          ) : (
            <Evidence facet="perception" claims={heldAs("perception")} sourceNames={sourceNames} />
          )}
          {interpretation.length > 0 && (
            <Evidence facet="interpretation" claims={interpretation} sourceNames={sourceNames} />
          )}
        </section>
      </div>

      {contradictions.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-semibold">Contradictions</h2>
          <div className="space-y-3">
            {contradictions.map((c) => (
              <ContradictionItem
                key={c.id}
                contradiction={c}
                onDecided={(updated) =>
                  setContradictions((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))
                }
              />
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-semibold">How it has changed</h2>
        {revisions?.length === 0 && <p className="text-muted">The description has not changed yet.</p>}
        <ol className="space-y-6">
          {revisions?.map((revision) => (
            <li key={revision.id} className="max-w-[65ch]">
              <p className="text-sm text-muted">
                {formatDate(revision.createdAt)} · {label(revision.source)}
              </p>
              <p className="mt-1">{revision.newDescription}</p>
              {revision.previousDescription && (
                <p className="mt-1 text-muted">Before: {revision.previousDescription}</p>
              )}
              {revision.rationale && <p className="mt-1 text-muted">Why: {revision.rationale}</p>}
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
