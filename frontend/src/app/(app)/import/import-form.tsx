"use client"

import Link from "next/link"
import { useState } from "react"
import { detectSourceType, SOURCE_TYPES } from "@/lib/types"
import type { SourceType } from "@/lib/types"
import { ApiError, uploadSource } from "@/lib/api"
import { label } from "@/lib/format"
import { Button } from "@/components/ui/Button"
import { Notice } from "@/components/ui/Page"

// --- Drag-and-drop state type ---
type DragState = "idle" | "over"

// --- Staged file awaiting upload ---
interface StagedFile {
  id: string
  file: File
  sourceType: SourceType
  status: "pending" | "uploading" | "done" | "duplicate" | "error"
  error?: string
  sourceId?: string
}

// crypto.randomUUID() requires a secure context (HTTPS/localhost); this id is only
// a local React key, so a plain random fallback is fine when served over HTTP.
function generateId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID()
  return Math.random().toString(36).slice(2)
}

function toStagedFile(file: File): StagedFile {
  const detected = detectSourceType(file.name)
  return {
    id: generateId(),
    file,
    sourceType: detected === "ambiguous" ? "json" : detected,
    status: "pending",
  }
}

export default function ImportForm() {
  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>([])
  const [dragState, setDragState] = useState<DragState>("idle")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleFilesChange(incoming: FileList | File[] | null) {
    if (!incoming || incoming.length === 0) return
    setStagedFiles((prev) => [...prev, ...Array.from(incoming).map(toStagedFile)])
    setError(null)
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    handleFilesChange(e.target.files)
  }

  function onDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    e.stopPropagation()
    setDragState("over")
  }

  function onDragLeave(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    e.stopPropagation()
    setDragState("idle")
  }

  function onDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    e.stopPropagation()
    setDragState("idle")
    handleFilesChange(e.dataTransfer.files)
  }

  function updateStagedType(id: string, newType: SourceType) {
    setStagedFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, sourceType: newType } : f))
    )
  }

  function removeStagedFile(id: string) {
    setStagedFiles((prev) => prev.filter((f) => f.id !== id))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    const pendingIds = stagedFiles.filter((f) => f.status === "pending").map((f) => f.id)

    for (const id of pendingIds) {
      const row = stagedFiles.find((f) => f.id === id)
      if (!row) continue

      setStagedFiles((prev) =>
        prev.map((f) => (f.id === id ? { ...f, status: "uploading" } : f))
      )

      try {
        const uploadResult = await uploadSource(row.sourceType, row.file)
        setStagedFiles((prev) =>
          prev.map((f) =>
            f.id === id ? { ...f, status: "done", sourceId: uploadResult.sourceId } : f
          )
        )
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          setStagedFiles((prev) =>
            prev.map((f) => (f.id === id ? { ...f, status: "pending" } : f))
          )
          setError("Your session ended. Sign in again, then import the remaining files.")
          break
        }
        if (err instanceof ApiError && err.status === 409) {
          setStagedFiles((prev) =>
            prev.map((f) =>
              f.id === id
                ? { ...f, status: "duplicate", error: err.message || "Duplicate source (already imported)." }
                : f
            )
          )
          continue
        }
        setStagedFiles((prev) =>
          prev.map((f) =>
            f.id === id
              ? { ...f, status: "error", error: err instanceof Error ? err.message : "Upload failed." }
              : f
          )
        )
      }
    }

    setSubmitting(false)
  }

  const isOver = dragState === "over"
  const hasPending = stagedFiles.some((f) => f.status === "pending")

  const totalCount = stagedFiles.length
  const settledStatuses: StagedFile["status"][] = ["done", "duplicate", "error"]
  const settledCount = stagedFiles.filter((f) => settledStatuses.includes(f.status)).length
  const hasStartedUploading = stagedFiles.some(
    (f) => f.status === "uploading" || settledStatuses.includes(f.status)
  )
  const doneCount = stagedFiles.filter((f) => f.status === "done").length
  const duplicateCount = stagedFiles.filter((f) => f.status === "duplicate").length
  const errorCount = stagedFiles.filter((f) => f.status === "error").length

  const progressText =
    settledCount < totalCount
      ? `${settledCount} of ${totalCount} done`
      : [
          doneCount > 0 && `${doneCount} imported`,
          duplicateCount > 0 && `${duplicateCount} already in your archive`,
          errorCount > 0 && `${errorCount} failed`,
        ]
          .filter(Boolean)
          .join(", ")

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <div
        role="region"
        aria-label="File drop zone"
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`relative flex min-h-56 flex-col items-center justify-center rounded-control border-2 border-dashed px-6 py-10 text-center focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${
          isOver ? "border-accent bg-surface-hover" : "border-control bg-surface hover:bg-surface-hover"
        }`}
      >
        <input
          aria-label="Choose files"
          type="file"
          multiple
          className="absolute inset-0 cursor-pointer opacity-0"
          onChange={onInputChange}
        />
        <p className="text-xl font-semibold">Drop files here, or choose them</p>
        <p className="mt-2 max-w-[50ch] text-muted">
          ChatGPT or Meta exports, Markdown, PDF, saved web pages and JSON.
        </p>
      </div>

      {stagedFiles.length > 0 && (
        <ul aria-label="Files to import" className="divide-y divide-hairline rounded-control bg-surface">
          {stagedFiles.map((staged) => (
            <StagedFileRow
              key={staged.id}
              staged={staged}
              onTypeChange={(newType) => updateStagedType(staged.id, newType)}
              onRemove={() => removeStagedFile(staged.id)}
            />
          ))}
        </ul>
      )}

      {error !== null && <Notice>{error}</Notice>}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button type="submit" disabled={!hasPending || submitting}>
          {submitting ? "Importing…" : "Import"}
        </Button>
        <p aria-live="polite">{hasStartedUploading && progressText}</p>
        {doneCount > 0 && !submitting && (
          <Link href="/sources" className="text-link">
            See it in Sources
          </Link>
        )}
      </div>
    </form>
  )
}

const STATUS_TEXT: Record<StagedFile["status"], string> = {
  pending: "Ready to import",
  uploading: "Importing…",
  done: "Imported",
  duplicate: "Already in your archive",
  error: "Not imported",
}

function StagedFileRow({
  staged,
  onTypeChange,
  onRemove,
}: {
  staged: StagedFile
  onTypeChange: (newType: SourceType) => void
  onRemove: () => void
}) {
  const isPending = staged.status === "pending"
  return (
    <li className="grid gap-x-4 gap-y-3 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_200px_auto] sm:items-center sm:px-6">
      <div className="min-w-0">
        <p className="break-words font-semibold">{staged.file.name}</p>
        <p className={`text-sm ${staged.status === "error" ? "font-semibold text-open-ink" : "text-muted"}`}>
          {STATUS_TEXT[staged.status]}
          {staged.status === "error" && staged.error && `: ${staged.error}`}
        </p>
      </div>
      <select
        aria-label={`Source type for ${staged.file.name}`}
        value={staged.sourceType}
        onChange={(e) => onTypeChange(e.target.value as SourceType)}
        disabled={!isPending}
        className="field"
      >
        {SOURCE_TYPES.map((t) => (
          <option key={t} value={t}>
            {label(t)}
          </option>
        ))}
      </select>
      <Button
        variant="ghost"
        disabled={!isPending}
        onClick={onRemove}
        aria-label={`Remove ${staged.file.name}`}
      >
        Remove
      </Button>
    </li>
  )
}
