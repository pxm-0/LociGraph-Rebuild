const LABELS: Record<string, string> = {
  // contradiction classifications
  unresolved: "Left open",
  true_conflict: "A real conflict",
  evolution: "My view changed",
  contextual_difference: "Different situations",
  both: "Both are true",
  // jobs
  ingest_source: "Read source",
  extract_claims: "Extract claims",
  embed_claims: "Make searchable",
  project_planetarium: "Rebuild map",
  detect_contradictions: "Check contradictions",
  revision_synthesis: "Update description",
  // source types
  json: "JSON",
  html: "Web page",
  pdf: "PDF",
  chatgpt: "ChatGPT export",
  meta: "Meta export",
  // import statuses
  ingesting: "Reading",
  verified: "Ready",
  purged: "Deleted",
}

/** Turns a stored value such as `true_conflict` into words for the screen. */
export function label(value: string): string {
  const key = value.toLowerCase()
  if (LABELS[key]) return LABELS[key]
  const words = key.replace(/_/g, " ")
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function formatDate(iso: string | null): string {
  const date = iso ? new Date(iso) : null
  if (!date || isNaN(date.getTime())) return ""
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
}

export function formatDateTime(iso: string | null): string {
  const date = iso ? new Date(iso) : null
  if (!date || isNaN(date.getTime())) return ""
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
  return `${formatDate(iso)}, ${time}`
}

export function formatBytes(bytes: number | null): string {
  if (bytes === null) return ""
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`
}

/** The server's own explanation, unless it is a crash or a lost connection, which explain nothing. */
export function errorText(err: unknown, fallback: string): string {
  if (!(err instanceof Error) || err instanceof TypeError) return fallback
  return "status" in err && Number(err.status) >= 500 ? fallback : err.message
}
