"use client"

import Link from "next/link"
import { useState } from "react"
import { formatBytes, formatDate, label, plural } from "@/lib/format"
import type { Source } from "@/lib/types"
import { Button } from "@/components/ui/Button"

export interface Progress {
  completed: number | null
  total: number | null
}

interface SourceItemProps {
  source: Source
  /** Set while claims are being extracted. */
  extracting?: Progress
  /** Set while claims are being made searchable. */
  embedding?: Progress
  onExtract: (source: Source) => void
  onEmbed: (source: Source) => void
  onDelete: (source: Source) => Promise<void>
}

export function SourceItem({ source, extracting, embedding, onExtract, onEmbed, onDelete }: SourceItemProps) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const name = source.originalFilename ?? "Unnamed source"
  const isPurged = source.importStatus === "PURGED"
  const isReady = source.importStatus === "VERIFIED"

  async function confirmDelete() {
    setDeleting(true)
    await onDelete(source)
    setDeleting(false)
    setConfirming(false)
  }

  return (
    <li className="grid gap-x-6 gap-y-3 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
      <div className="min-w-0">
        <h2 className={`break-words text-lg font-semibold ${isPurged ? "text-muted line-through" : ""}`}>
          {name}
        </h2>
        <p className="mt-0.5 text-sm text-muted">
          <span className={isReady ? "font-semibold text-reality" : "font-semibold text-ink"}>
            {label(source.importStatus)}
          </span>
          {[label(source.sourceType), formatBytes(source.fileSizeBytes), formatDate(source.importedAt)]
            .filter(Boolean)
            .map((part) => ` · ${part}`)}
        </p>
        {!isPurged && (
          <p className="mt-0.5 text-sm text-muted">
            <Link href={`/observations?source=${source.id}`} className="underline underline-offset-2 hover:text-ink">
              {plural(source.observationCount, "observation")}
            </Link>{" "}
            · {plural(source.claimCount, "claim")}
          </p>
        )}
        {extracting && <ProgressLine verb="Extracting claims" progress={extracting} />}
        {embedding && <ProgressLine verb="Making claims searchable" progress={embedding} />}
      </div>

      {!isPurged &&
        (confirming ? (
          <div role="group" aria-label={`Delete ${name}?`} className="flex flex-wrap items-center gap-2">
            <p className="w-full lg:w-auto lg:pr-2">Delete this source? This cannot be undone.</p>
            <Button autoFocus variant="ghost" disabled={deleting} onClick={() => setConfirming(false)}>
              Keep it
            </Button>
            <Button
              className="!bg-open-ink !text-open"
              disabled={deleting}
              onClick={confirmDelete}
              aria-label={`Delete ${name} for good`}
            >
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button
              variant={source.claimCount === 0 ? "primary" : "ghost"}
              disabled={!isReady || extracting !== undefined}
              onClick={() => onExtract(source)}
              aria-label={`${source.claimCount > 0 ? "Extract again" : "Extract claims"} from ${name}`}
            >
              {source.claimCount > 0 ? "Extract again" : "Extract claims"}
            </Button>
            {source.claimCount > 0 ? (
              <Button
                variant="ghost"
                disabled={!isReady || embedding !== undefined}
                onClick={() => onEmbed(source)}
                aria-label={`Make ${name} searchable`}
              >
                Make searchable
              </Button>
            ) : (
              // The archive refuses to delete a source once it has claims.
              <Button variant="ghost" onClick={() => setConfirming(true)} aria-label={`Delete ${name}`}>
                Delete
              </Button>
            )}
          </div>
        ))}
    </li>
  )
}

function ProgressLine({ verb, progress }: { verb: string; progress: Progress }) {
  const { completed, total } = progress
  return (
    <div className="mt-2 max-w-sm">
      <p className="text-sm">
        {verb}
        {total ? `: ${completed ?? 0} of ${total}` : "…"}
      </p>
      {total ? (
        <progress
          aria-label={verb}
          value={completed ?? 0}
          max={total}
          className="mt-1 block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-hairline [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-hairline [&::-webkit-progress-value]:bg-accent"
        />
      ) : null}
    </div>
  )
}
