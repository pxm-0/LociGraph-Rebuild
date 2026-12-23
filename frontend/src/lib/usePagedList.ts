"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { errorText } from "./format"

export const PAGE_SIZE = 100

interface Page {
  limit: number
  offset: number
}

/**
 * Loads a filtered list from the server one page at a time.
 * `load` and `count` must be memoised on the filters: a new `load` starts over.
 */
export function usePagedList<T>(
  load: (page: Page) => Promise<T[]>,
  count: () => Promise<number>,
) {
  const [items, setItems] = useState<T[] | null>(null)
  const [total, setTotal] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const currentLoad = useRef(load)

  useEffect(() => {
    currentLoad.current = load
    setItems(null)
    setTotal(null)
    setError(null)
    setLoadingMore(false)
    Promise.all([load({ limit: PAGE_SIZE, offset: 0 }), count()])
      .then(([data, countTotal]) => {
        if (currentLoad.current !== load) return
        setItems(data)
        setTotal(countTotal)
      })
      .catch((err: unknown) => {
        if (currentLoad.current === load) setError(errorText(err, "The list did not load."))
      })
    return () => {
      // A response that arrives after unmount or a filter change is dropped.
      currentLoad.current = async () => []
    }
  }, [load, count])

  const hasMore = items !== null && total !== null && items.length < total

  const loadMore = useCallback(async () => {
    if (items === null) return
    setLoadingMore(true)
    setError(null)
    try {
      const data = await load({ limit: PAGE_SIZE, offset: items.length })
      if (currentLoad.current === load) setItems((prev) => [...(prev ?? []), ...data])
    } catch (err: unknown) {
      if (currentLoad.current === load) setError(errorText(err, "The next page did not load."))
    } finally {
      if (currentLoad.current === load) setLoadingMore(false)
    }
  }, [items, load])

  return { items, setItems, total, error, hasMore, loadMore, loadingMore }
}
