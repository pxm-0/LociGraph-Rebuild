import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { DashboardData } from "@/lib/dashboard"

vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard" }))
vi.mock("@/lib/api", () => ({
  listConceptCandidates: vi.fn(),
  getContradictionsCount: vi.fn(),
  listJobs: vi.fn(),
}))
vi.mock("@/lib/dashboard", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/dashboard")>()),
  loadDashboard: vi.fn(),
}))

import { getContradictionsCount, listConceptCandidates, listJobs } from "@/lib/api"
import { loadDashboard } from "@/lib/dashboard"
import OverviewPage from "./page"

const DATA: DashboardData = {
  summary: {
    sourceCount: 7,
    observationCount: 100,
    claimCount: 42,
    conceptCount: 9,
    pendingJobCount: 0,
    recentSources: [],
  },
  trends: {
    window_days: 30,
    series: { sources: [], claims: [{ date: "2024-05-12", count: 3 }], concepts: [], contradictions: [] },
  },
  activity: [{ kind: "claim", label: "I ran today.", at: "2024-05-12T00:00:00Z", href: "/claims/c1" }],
}

describe("OverviewPage", () => {
  beforeEach(() => {
    vi.mocked(loadDashboard).mockReset().mockResolvedValue(DATA)
    vi.mocked(listConceptCandidates).mockReset().mockResolvedValue([])
    vi.mocked(getContradictionsCount).mockReset().mockResolvedValue(0)
    vi.mocked(listJobs).mockReset().mockResolvedValue([])
  })

  it("shows totals with this week's change, and links activity to real pages", async () => {
    render(<OverviewPage />)
    expect(await screen.findByRole("row", { name: "Claims 42 +3" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /I ran today/ })).toHaveAttribute("href", "/claims/c1")
  })

  it("names what is waiting", async () => {
    vi.mocked(getContradictionsCount).mockResolvedValue(2)
    render(<OverviewPage />)
    expect(await screen.findByRole("link", { name: "2 contradictions left open" })).toHaveAttribute(
      "href",
      "/contradictions",
    )
  })

  it("says nothing is waiting only when that is known", async () => {
    render(<OverviewPage />)
    expect(await screen.findByText("Nothing is waiting for you.")).toBeInTheDocument()
  })

  it("does not claim all is clear when the counts fail to load", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    vi.mocked(listJobs).mockRejectedValue(new Error("down"))
    render(<OverviewPage />)

    await screen.findByText("In your archive")
    await vi.waitFor(() => expect(warn).toHaveBeenCalled())
    expect(screen.queryByText("Nothing is waiting for you.")).not.toBeInTheDocument()
    warn.mockRestore()
  })

  it("shows an error when the overview fails", async () => {
    vi.mocked(loadDashboard).mockRejectedValue(new Error("network failure"))
    render(<OverviewPage />)
    expect(await screen.findByRole("alert")).toHaveTextContent("network failure")
  })
})
