import { existsSync } from "node:fs"
import path from "node:path"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ThemeProvider } from "@/lib/theme"
import { makeJob } from "@/test/fixtures"
import { AppChrome } from "./AppChrome"
import { NAV_GROUPS } from "./SideMenu"

const router = { push: vi.fn(), replace: vi.fn() }
vi.mock("next/navigation", () => ({ usePathname: () => "/claims", useRouter: () => router }))
vi.mock("@/lib/api", () => ({
  listConceptCandidates: vi.fn(),
  getContradictionsCount: vi.fn(),
  listJobs: vi.fn(),
  logout: vi.fn(),
  listCustodianSessions: vi.fn().mockResolvedValue([]),
}))

import { getContradictionsCount, listConceptCandidates, listJobs, logout } from "@/lib/api"

const renderShell = () =>
  render(
    <ThemeProvider>
      <AppChrome>page</AppChrome>
    </ThemeProvider>,
  )

const aside = () => within(screen.getByRole("complementary"))

describe("AppChrome", () => {
  beforeEach(() => {
    router.push.mockReset()
    router.replace.mockReset()
    vi.mocked(listConceptCandidates).mockReset().mockResolvedValue([])
    vi.mocked(getContradictionsCount).mockReset().mockResolvedValue(3)
    vi.mocked(listJobs).mockReset().mockResolvedValue([makeJob({ status: "failed" })])
    vi.mocked(logout).mockReset()
  })

  it("links only to pages that exist", () => {
    for (const { href } of NAV_GROUPS.flatMap((group) => group.items)) {
      const page = path.resolve(__dirname, `../../app/(app)${href}/page.tsx`)
      expect(existsSync(page), href).toBe(true)
    }
  })

  it("marks the current page and counts what is waiting", async () => {
    renderShell()
    expect(await aside().findByRole("link", { name: "Contradictions 3 left open" })).toBeInTheDocument()
    expect(aside().getByRole("link", { name: "Jobs 1 failed" })).toBeInTheDocument()
    expect(aside().getByRole("link", { name: "Review" })).toBeInTheDocument()
    expect(aside().getByRole("link", { name: "Claims" })).toHaveAttribute("aria-current", "page")
  })

  it("opens and closes the phone menu", async () => {
    renderShell()
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }))
    expect(screen.getByRole("dialog", { name: "Menu" })).toHaveAttribute("open")
    await userEvent.click(screen.getByRole("button", { name: "Close menu" }))
    expect(screen.queryByRole("dialog", { name: "Menu" })).not.toBeInTheDocument()
  })

  it("searches from any page", async () => {
    renderShell()
    await userEvent.type(screen.getByLabelText("Find a concept or claim"), "dark & quiet{Enter}")
    expect(router.push).toHaveBeenCalledWith("/search?q=dark%20%26%20quiet")
  })

  it("returns focus to its button when the Custodian closes", async () => {
    renderShell()
    const button = screen.getByRole("button", { name: "Ask the Custodian" })
    await userEvent.click(button)
    await userEvent.click(screen.getByRole("button", { name: "Close the Custodian" }))
    expect(screen.queryByRole("dialog", { name: "Custodian" })).not.toBeInTheDocument()
    expect(button).toHaveFocus()
  })

  it("stays signed in and says so when sign-out fails", async () => {
    vi.mocked(logout).mockRejectedValueOnce(new Error("offline"))
    renderShell()
    await userEvent.click(aside().getByRole("button", { name: "Sign out" }))
    expect(await aside().findByRole("alert")).toHaveTextContent("Sign-out failed")
    expect(router.replace).not.toHaveBeenCalled()

    await userEvent.click(aside().getByRole("button", { name: "Sign out" }))
    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"))
  })
})
