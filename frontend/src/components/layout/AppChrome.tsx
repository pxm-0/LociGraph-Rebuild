"use client"

import { usePathname, useRouter } from "next/navigation"
import type { FormEvent, ReactNode } from "react"
import { useEffect, useRef, useState } from "react"
import { useAttention } from "@/lib/attention"
import { CustodianPanel } from "@/components/custodian/CustodianPanel"
import { Button } from "@/components/ui/Button"
import { Icon } from "./Icon"
import { SideMenu } from "./SideMenu"

// The map sets its own columns edge to edge.
const FULL_BLEED = new Set(["/planetarium"])

export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const attention = useAttention(pathname)
  const menuRef = useRef<HTMLDialogElement>(null)
  const [custodianOpen, setCustodianOpen] = useState(false)
  const askRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    menuRef.current?.close()
  }, [pathname])

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const query = String(new FormData(event.currentTarget).get("q") ?? "").trim()
    if (query) router.push(`/search?q=${encodeURIComponent(query)}`)
  }

  function closeCustodian() {
    setCustodianOpen(false)
    askRef.current?.focus()
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[216px_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2"
      >
        Skip to the page
      </a>

      <aside className="on-shell sticky top-0 hidden h-dvh overflow-y-auto bg-shell lg:block">
        <SideMenu attention={attention} />
      </aside>

      <dialog
        ref={menuRef}
        aria-label="Menu"
        onClick={(event) => {
          // A click on the dialog itself, not its content, is a click on the backdrop.
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
        className="on-shell m-0 h-dvh max-h-none w-[min(300px,85vw)] max-w-none bg-shell p-0 backdrop:bg-ink/50"
      >
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => menuRef.current?.close()}
          className="absolute right-3 top-4 flex h-11 w-11 items-center justify-center rounded-control text-white hover:bg-shell-hover"
        >
          <Icon name="close" />
        </button>
        <SideMenu attention={attention} />
      </dialog>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 bg-surface px-3 sm:gap-3 sm:px-6">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => menuRef.current?.showModal()}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-accent hover:bg-surface-hover lg:hidden"
          >
            <Icon name="menu" />
          </button>
          <form role="search" onSubmit={search} className="relative min-w-0 flex-1">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">
              <Icon name="search" />
            </span>
            <input
              name="q"
              type="search"
              maxLength={1000}
              aria-label="Find a concept or claim"
              placeholder="Find a concept or claim"
              className="field pl-10"
            />
          </form>
          <Button
            ref={askRef}
            aria-label="Ask the Custodian"
            aria-expanded={custodianOpen}
            onClick={() => setCustodianOpen((open) => !open)}
          >
            Ask<span className="hidden sm:inline">&nbsp;the Custodian</span>
          </Button>
        </header>

        <main
          id="main"
          tabIndex={-1}
          className={`outline-none ${
            FULL_BLEED.has(pathname) ? "" : "mx-auto max-w-[1200px] px-4 py-8 sm:px-8"
          }`}
        >
          {children}
        </main>
      </div>

      {custodianOpen && <CustodianPanel onClose={closeCustodian} />}
    </div>
  )
}
