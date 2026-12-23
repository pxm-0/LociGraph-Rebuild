"use client"

import { useMode } from "@/lib/theme"
import { Icon } from "./Icon"

export function ModeToggle({ className = "" }: { className?: string }) {
  const { mode, toggle } = useMode()
  return (
    <button type="button" onClick={toggle} className={className}>
      <Icon name={mode === "light" ? "moon" : "sun"} />
      {mode === "light" ? "Use dark colours" : "Use light colours"}
    </button>
  )
}
