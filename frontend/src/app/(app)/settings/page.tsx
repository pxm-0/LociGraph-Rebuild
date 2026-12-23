"use client"

import { useEffect, useState } from "react"
import { ApiError, getModelSettings, setJobModel } from "@/lib/api"
import { errorText } from "@/lib/format"
import type { JobModel, ModelJob, ModelOption, ModelSettings } from "@/lib/types"
import { Notice, PageHeader } from "@/components/ui/Page"
import { Skeleton } from "@/components/ui/Skeleton"

const JOBS: Record<ModelJob, { title: string; explanation: string }> = {
  extraction: {
    title: "Finding claims",
    explanation: "Reads every import, so it does the most work.",
  },
  contradiction: {
    title: "Checking contradictions",
    explanation: "Compares similar claims within a concept.",
  },
  revision: {
    title: "Updating descriptions",
    explanation: "Rewrites a concept’s description when your view of it has changed.",
  },
  custodian: {
    title: "Custodian",
    explanation: "Answers your questions about the archive.",
  },
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<ModelSettings | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getModelSettings()
      .then((loaded) => !cancelled && setSettings(loaded))
      .catch((err: unknown) => !cancelled && setError(errorText(err, "The settings did not load.")))
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <>
      <PageHeader title="Settings" />
      {error !== null && <Notice>{error} Reload the page to try again.</Notice>}
      {settings === null && error === null && <Skeleton />}
      {settings !== null && (
        <section aria-labelledby="models" className="max-w-4xl">
          <h2 id="models" className="text-xl font-semibold">
            AI models
          </h2>
          <p className="mt-1 max-w-[65ch] text-muted">
            Choose the OpenAI model for each job. A change applies to work that starts after it.
          </p>
          <div className="mt-6 divide-y divide-hairline rounded-control bg-surface px-4 sm:px-6">
            {settings.jobs.map((job) => (
              <ModelRow key={job.job} initial={job} options={settings.options} />
            ))}
          </div>
          <h3 className="mt-8 font-semibold">About the models</h3>
          <dl className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-[auto_minmax(0,1fr)]">
            {settings.options.map((option) => (
              <div key={option.id} className="contents">
                <dt className="mt-2 font-semibold sm:mt-0">{option.name}</dt>
                <dd className="text-muted">{option.description}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  )
}

function ModelRow({ initial, options }: { initial: JobModel; options: ModelOption[] }) {
  const [saved, setSaved] = useState(initial)
  const [pending, setPending] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<"saved" | "failed" | "signed-out" | null>(null)
  const { title, explanation } = JOBS[initial.job]
  const id = `model-${initial.job}`

  async function choose(value: string) {
    setPending(value)
    setOutcome(null)
    try {
      setSaved(await setJobModel(initial.job, value === "" ? null : value))
      setOutcome("saved")
    } catch (err: unknown) {
      setOutcome(err instanceof ApiError && err.status === 401 ? "signed-out" : "failed")
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="grid gap-x-8 gap-y-2 pb-2 pt-5 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
      <div>
        <label htmlFor={id} className="text-lg font-semibold">
          {title}
        </label>
        <p id={`${id}-about`} className="text-muted">
          {explanation}
        </p>
      </div>
      <div>
        <select
          id={id}
          aria-describedby={`${id}-about`}
          value={pending ?? saved.model ?? ""}
          disabled={pending !== null}
          onChange={(event) => void choose(event.target.value)}
          className="field w-full"
        >
          <option value="">Server default ({saved.defaultModel})</option>
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </select>
        <p role="status" className="mt-1 min-h-6 text-sm text-muted">
          {pending !== null && "Saving…"}
          {outcome === "saved" && "Saved"}
          {outcome === "signed-out" && (
            <span className="text-open-ink">Not saved. Reload the page to sign in again.</span>
          )}
          {outcome === "failed" && (
            <span className="text-open-ink">Not saved. Check your connection and choose again.</span>
          )}
        </p>
      </div>
    </div>
  )
}
