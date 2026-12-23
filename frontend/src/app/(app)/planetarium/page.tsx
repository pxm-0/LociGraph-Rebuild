"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { useEffect, useState } from "react"
import { plural } from "@/lib/format"
import { useSourceNames } from "@/lib/names"
import { useMode } from "@/lib/theme"
import { Icon } from "@/components/layout/Icon"
import { Evidence, LeftOpen } from "@/components/planetarium/Commentary"
import { RebuildButton } from "@/components/planetarium/RebuildButton"
import { useEvidence, useMapNodes } from "@/components/planetarium/useConceptMap"
import { FilterTabs, SelectFilter } from "@/components/ui/Filters"
import { Notice } from "@/components/ui/Page"
import { Skeleton } from "@/components/ui/Skeleton"

const ConceptMap = dynamic(() => import("@/components/planetarium/ConceptMap"), {
  ssr: false,
  loading: () => <p className="p-6 text-muted">Drawing the map…</p>,
})

type Side = "reality" | "perception" | "interpretation" | "open"

const COLUMN = "overflow-y-auto overflow-x-hidden bg-surface px-5 py-6 xl:row-start-1"

export default function PlanetariumPage() {
  const { mode } = useMode()
  const map = useMapNodes()
  const { nodes, newIds, markSeen } = map
  const [chosenId, setChosenId] = useState<string | null>(null)
  const [side, setSide] = useState<Side>("reality")
  const sourceNames = useSourceNames()

  // The heaviest concept opens first, and again if the chosen one leaves the map.
  const selected = nodes?.find((n) => n.conceptId === chosenId) ?? nodes?.[0] ?? null
  const selectedId = selected?.conceptId ?? null
  const { evidence, error: evidenceError } = useEvidence(selectedId)

  useEffect(() => {
    if (selectedId !== null) markSeen(selectedId)
  }, [selectedId, markSeen])

  const rebuild = (
    <RebuildButton
      onRebuildComplete={() => void map.reload()}
      onError={map.setError}
      isUpdating={map.isUpdating}
    />
  )

  if (nodes === null || selected === null) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-8">
        <h1 className="mb-6 text-3xl font-semibold">Planetarium</h1>
        {map.error !== null && <Notice>{map.error}</Notice>}
        {nodes === null && map.error === null && <Skeleton rows={1} className="h-[50vh]" />}
        {nodes !== null && (
          <div className="max-w-[65ch] rounded-control bg-surface p-6">
            <p className="mb-5">
              {map.isUpdating
                ? "Your map is being built. It opens here when it is ready."
                : "Your map is empty. Import a source, then approve the concepts found in it."}
            </p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              {rebuild}
              <Link href="/import" className="text-link">
                Import a source
              </Link>
              <Link href="/review" className="text-link">
                Review concepts
              </Link>
            </div>
          </div>
        )}
      </div>
    )
  }

  const claimsHeldAs = (facet: string) =>
    evidence?.claims.filter((c) => c.assertionType === facet) ?? []
  const reality = claimsHeldAs("reality")
  const perception = claimsHeldAs("perception")
  const interpretation = claimsHeldAs("interpretation")
  const open = evidence?.openContradictions ?? []
  const tabCount = (count: number) => (evidence === null ? "" : ` ${count}`)
  const waiting = evidenceError === null ? <Skeleton rows={3} className="h-20" /> : null
  // While the next concept loads, everything on show still belongs to the last one.
  const owner = nodes.find((n) => n.conceptId === evidence?.conceptId) ?? selected
  const isStale = evidence !== null && evidence.conceptId !== selected.conceptId
  const settling = isStale ? "opacity-50 transition-opacity delay-200" : ""
  // Below the three-column width one side shows at a time.
  const shownSide = side === "interpretation" && interpretation.length === 0 ? "perception" : side
  const onlyWhen = (...sides: Side[]) => (sides.includes(shownSide) ? "" : "hidden xl:block")

  return (
    <div className="xl:grid xl:h-[calc(100dvh-64px)] xl:grid-cols-[300px_minmax(0,1fr)_300px] xl:grid-rows-[minmax(0,1fr)_auto]">
      <h1 className="sr-only">Planetarium</h1>

      <section
        aria-label="Map"
        className="flex min-h-0 flex-col xl:col-start-2 xl:row-start-1"
      >
        <div className="px-4 pt-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <SelectFilter
              label="Concept"
              className="min-w-0 flex-1 basis-64"
              value={selected.conceptId}
              onChange={setChosenId}
              options={nodes.map((n) => ({
                value: n.conceptId,
                label: newIds.has(n.conceptId) ? `${n.conceptName} (new)` : n.conceptName,
              }))}
            />
            <Link
              href={`/concepts/${selected.conceptId}`}
              className="text-link inline-flex min-h-11 items-center"
            >
              Open concept
            </Link>
          </div>
          <div className={`mt-2 xl:min-h-12 ${settling}`}>
            {evidence?.detail.description && (
              <p className="line-clamp-2 max-w-[70ch]">{evidence.detail.description}</p>
            )}
            {evidence !== null && !evidence.detail.isEmbedded && (
              <p className="text-sm text-muted">
                This concept has no searchable claims yet, so its place on the map is provisional.
              </p>
            )}
          </div>
          {map.error !== null && (
            <p
              role="alert"
              className="mt-2 rounded-control border border-open-ink bg-surface px-3 py-2 text-open-ink"
            >
              {map.error}
            </p>
          )}
        </div>

        <div className="h-[44dvh] min-h-[280px] xl:h-auto xl:min-h-0 xl:flex-1">
          <ConceptMap
            nodes={nodes}
            mode={mode}
            selectedId={selected.conceptId}
            newIds={newIds}
            onSelect={setChosenId}
          />
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3 px-4 pb-4 sm:px-6">
          <details className="group max-w-[46ch] text-sm text-muted">
            <summary className="flex min-h-11 cursor-pointer items-center gap-1 font-medium text-ink">
              How to read the map
              <span className="transition-transform group-open:rotate-180">
                <Icon name="chevron" />
              </span>
            </summary>
            <p className="pb-2">
              Close together means similar in meaning. Bigger means more weight in your archive.
              Stronger colour means more activity. Drag to turn it.
            </p>
          </details>
          {rebuild}
        </div>
      </section>

      <FilterTabs
        label="Evidence"
        className="bg-canvas px-3 py-2 xl:hidden"
        value={shownSide}
        onChange={(value) => setSide(value as Side)}
        options={[
          { value: "reality", label: `Reality${tabCount(reality.length)}` },
          { value: "perception", label: `Perception${tabCount(perception.length)}` },
          ...(interpretation.length > 0
            ? [{ value: "interpretation", label: `Interpretation${tabCount(interpretation.length)}` }]
            : []),
          { value: "open", label: `Left open${tabCount(open.length)}` },
        ]}
      />

      <section
        aria-label={`Reality in ${owner.conceptName}`}
        aria-busy={isStale}
        className={`${COLUMN} xl:col-start-1 ${onlyWhen("reality")}`}
      >
        {evidence === null ? (
          waiting
        ) : (
          <div key={owner.conceptId} className={`set-from-right ${settling}`}>
            <Evidence facet="reality" claims={reality} sourceNames={sourceNames} />
          </div>
        )}
      </section>

      <div
        className={`${COLUMN} xl:col-start-3 xl:space-y-8 ${onlyWhen("perception", "interpretation")}`}
      >
        <section
          aria-label={`Perception in ${owner.conceptName}`}
          aria-busy={isStale}
          className={onlyWhen("perception")}
        >
          {evidence === null ? (
            waiting
          ) : (
            <div key={owner.conceptId} className={`set-from-left ${settling}`}>
              <Evidence facet="perception" claims={perception} sourceNames={sourceNames} />
            </div>
          )}
        </section>
        {interpretation.length > 0 && (
          <section
            aria-label={`Interpretation in ${owner.conceptName}`}
            aria-busy={isStale}
            className={onlyWhen("interpretation")}
          >
            <div key={owner.conceptId} className={`set-from-left ${settling}`}>
              <Evidence facet="interpretation" claims={interpretation} sourceNames={sourceNames} />
            </div>
          </section>
        )}
      </div>

      {/* The band keeps one height on a wide screen, so the map never resizes between concepts. */}
      <div
        className={`px-5 py-6 xl:col-span-3 xl:row-start-2 xl:block xl:h-[168px] xl:overflow-y-auto xl:border-t xl:border-hairline xl:px-6 ${
          open.length > 0 ? "bg-open" : "bg-surface"
        } ${shownSide === "open" || evidenceError !== null ? "" : "hidden"}`}
      >
        {evidenceError !== null && <Notice>{evidenceError}</Notice>}
        {evidence !== null && (
          <section
            aria-label={`Left open in ${owner.conceptName}`}
            aria-busy={isStale}
            className={settling}
          >
            <LeftOpen conceptName={owner.conceptName} contradictions={open} />
          </section>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {evidence !== null &&
          !isStale &&
          `${selected.conceptName}: ${plural(evidence.claims.length, "claim")}, ${open.length} left open`}
      </p>
    </div>
  )
}
