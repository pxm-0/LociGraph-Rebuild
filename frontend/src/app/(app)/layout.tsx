import type { ReactNode } from "react"
import { ThemeProvider } from "@/lib/theme"
import { AppChrome } from "@/components/layout/AppChrome"
import { AuthGate } from "./auth-gate"

// Server component — no "use client" needed; ThemeProvider, AppChrome, and AuthGate are client components.
// AuthGate calls me() on mount and redirects to /login if not authed.
// Runs before the first paint, so a dark page does not flash light. ThemeProvider takes over from here.
const APPLY_MODE = `try{const m=localStorage.getItem("locigraph-mode");if(m==="dark"||m==="meridian")document.documentElement.dataset.mode="dark"}catch{}`

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <script dangerouslySetInnerHTML={{ __html: APPLY_MODE }} />
      <AuthGate>
        <AppChrome>{children}</AppChrome>
      </AuthGate>
    </ThemeProvider>
  )
}
