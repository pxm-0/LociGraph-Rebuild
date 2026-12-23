"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"
import { logout } from "@/lib/api"
import type { Attention } from "@/lib/attention"
import { Icon } from "./Icon"
import { ModeToggle } from "./ModeToggle"

type Waiting = (attention: Attention) => { count: string; meaning: string } | null

interface NavItem {
  href: string
  label: string
  waiting?: Waiting
}

const mark = (count: number, meaning: string, capped = false) =>
  count > 0 ? { count: capped ? `${count}+` : String(count), meaning } : null

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Explore",
    items: [
      { href: "/planetarium", label: "Planetarium" },
      { href: "/concepts", label: "Concepts" },
      { href: "/claims", label: "Claims" },
    ],
  },
  {
    label: "Decide",
    items: [
      {
        href: "/review",
        label: "Review",
        waiting: (a) => mark(a.candidates, "waiting for review", a.candidatesCapped),
      },
      {
        href: "/contradictions",
        label: "Contradictions",
        waiting: (a) => mark(a.contradictions, "left open"),
      },
    ],
  },
  {
    label: "Archive",
    items: [
      { href: "/sources", label: "Sources" },
      { href: "/observations", label: "Observations" },
      { href: "/jobs", label: "Jobs", waiting: (a) => mark(a.failedJobs, "failed") },
      { href: "/dashboard", label: "Overview" },
      { href: "/settings", label: "Settings" },
    ],
  },
]

const FOOTER_BUTTON =
  "flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-left hover:bg-shell-hover hover:text-white disabled:opacity-60"

export function SideMenu({ attention }: { attention: Attention | null }) {
  const pathname = usePathname()
  const router = useRouter()
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState(false)

  async function signOut() {
    setSigningOut(true)
    setError(false)
    try {
      await logout()
      router.replace("/login")
    } catch {
      setError(true)
      setSigningOut(false)
    }
  }

  return (
    <div className="flex min-h-full flex-col px-3 py-5 text-shell-ink">
      <Link href="/planetarium" className="mb-6 px-3 text-2xl font-bold text-white">
        LociGraph
      </Link>
      <nav aria-label="Main" className="flex-1 space-y-5">
        {NAV_GROUPS.map((group) => (
          <ul key={group.label} aria-label={group.label} className="space-y-0.5">
            {group.items.map((item) => {
              const current = pathname === item.href || pathname.startsWith(`${item.href}/`)
              const waiting = attention && item.waiting ? item.waiting(attention) : null
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={current ? "page" : undefined}
                    className={`flex min-h-11 items-center justify-between rounded-control px-3 ${
                      current
                        ? "bg-white font-semibold text-[#22378f]"
                        : "hover:bg-shell-hover hover:text-white"
                    }`}
                  >
                    {item.label}
                    {waiting && (
                      <span className={`font-bold ${current ? "" : "text-waiting"}`}>
                        {waiting.count}
                        <span className="sr-only"> {waiting.meaning}</span>
                      </span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        ))}
      </nav>
      <div className="mt-6 space-y-0.5">
        <ModeToggle className={FOOTER_BUTTON} />
        <button type="button" onClick={signOut} disabled={signingOut} className={FOOTER_BUTTON}>
          <Icon name="leave" />
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
        {error && (
          <p role="alert" className="px-3 text-sm text-white">
            Sign-out failed. Check your connection and try again.
          </p>
        )}
      </div>
    </div>
  )
}
