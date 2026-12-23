const KEY = "locigraph-seen-concepts"

function read(): string[] | null {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null")
    return Array.isArray(stored) ? stored.map(String) : null
  } catch {
    return null
  }
}

/** Concepts added since the last visit. When every concept is new, marking them all says nothing. */
export function findNewConcepts(ids: string[]): ReadonlySet<string> {
  const seen = read()
  if (seen === null || !ids.some((id) => seen.includes(id))) {
    localStorage.setItem(KEY, JSON.stringify(ids))
    return new Set()
  }
  const known = new Set(seen)
  return new Set(ids.filter((id) => !known.has(id)))
}

export function markConceptSeen(id: string) {
  const seen = read() ?? []
  if (!seen.includes(id)) localStorage.setItem(KEY, JSON.stringify([...seen, id]))
}
