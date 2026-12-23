"use client"
import type { ReactNode } from "react"
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"

export type Mode = "light" | "dark"
const KEY = "locigraph-mode"

interface ThemeCtx {
  mode: Mode
  toggle(): void
}

const Ctx = createContext<ThemeCtx | null>(null)

function apply(mode: Mode) {
  document.documentElement.dataset.mode = mode
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>("light")

  useEffect(() => {
    const saved = localStorage.getItem(KEY)
    // "meridian" is what the retired dark look stored.
    const initial: Mode = saved === "dark" || saved === "meridian" ? "dark" : "light"
    setMode(initial)
    apply(initial)
  }, [])

  const toggle = useCallback(() => {
    const next: Mode = mode === "light" ? "dark" : "light"
    setMode(next)
    apply(next)
    localStorage.setItem(KEY, next)
  }, [mode])

  const value = useMemo<ThemeCtx>(() => ({ mode, toggle }), [mode, toggle])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useMode(): ThemeCtx {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error("useMode must be used within ThemeProvider")
  return ctx
}
