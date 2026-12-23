"use client"

import { useEffect, useState } from "react"
import { listConcepts, listSources } from "./api"

type Names = ReadonlyMap<string, string>
const EMPTY: Names = new Map()

function useNames(load: () => Promise<Names>, what: string): Names {
  const [names, setNames] = useState<Names>(EMPTY)
  useEffect(() => {
    let cancelled = false
    load()
      .then((loaded) => {
        if (!cancelled) setNames(loaded)
      })
      // The page still works without names: links fall back to a generic label.
      .catch((err: unknown) => console.warn(`Could not load ${what} names`, err))
    return () => {
      cancelled = true
    }
  }, [load, what])
  return names
}

const loadSourceNames = async (): Promise<Names> =>
  new Map((await listSources()).map((s) => [s.id, s.originalFilename ?? "Unnamed source"]))

// shortcut: names the newest 1000 concepts, page through them if an archive grows past that.
const loadConceptNames = async (): Promise<Names> =>
  new Map((await listConcepts({ status: "active", limit: 1000 })).map((c) => [c.id, c.conceptName]))

export const useSourceNames = () => useNames(loadSourceNames, "source")
export const useConceptNames = () => useNames(loadConceptNames, "concept")
