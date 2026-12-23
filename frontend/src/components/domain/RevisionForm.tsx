"use client"

import type { FormEvent } from "react"
import { useState } from "react"
import { createConceptRevision } from "@/lib/api"
import { errorText } from "@/lib/format"
import type { Revision } from "@/lib/types"
import { Button } from "@/components/ui/Button"
import { Notice } from "@/components/ui/Page"

interface RevisionFormProps {
  conceptId: string
  current: string | null
  onSaved: (revision: Revision) => void
}

export function RevisionForm({ conceptId, current, onSaved }: RevisionFormProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [description, setDescription] = useState("")
  const [rationale, setRationale] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      onSaved(
        await createConceptRevision(conceptId, description.trim(), rationale.trim() || undefined),
      )
      setRationale("")
      setIsOpen(false)
    } catch (err: unknown) {
      setError(errorText(err, "Your description was not saved. Try again."))
    } finally {
      setSaving(false)
    }
  }

  if (!isOpen) {
    return (
      <Button
        variant="ghost"
        className="mt-4"
        onClick={() => {
          setDescription(current ?? "")
          setIsOpen(true)
        }}
      >
        {current ? "Revise description" : "Describe it"}
      </Button>
    )
  }

  const isUnchanged = description.trim() === "" || description.trim() === (current ?? "")
  return (
    <form onSubmit={save} className="mt-4 max-w-[65ch] space-y-4">
      <div>
        <label htmlFor="description" className="mb-1 block font-medium">
          New description
        </label>
        <textarea
          id="description"
          autoFocus
          rows={4}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className="field"
        />
      </div>
      <div>
        <label htmlFor="rationale" className="mb-1 block font-medium">
          Why it changed (optional)
        </label>
        <input
          id="rationale"
          value={rationale}
          onChange={(event) => setRationale(event.target.value)}
          className="field"
        />
      </div>
      {error !== null && <Notice>{error}</Notice>}
      <div className="flex gap-2">
        <Button type="submit" disabled={saving || isUnchanged}>
          {saving ? "Saving…" : "Save description"}
        </Button>
        <Button variant="ghost" disabled={saving} onClick={() => setIsOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
