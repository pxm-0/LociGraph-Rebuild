import { render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { makeJob, makeSource } from "@/test/fixtures"
import JobsPage from "./page"

vi.mock("@/lib/api", () => ({ listSources: vi.fn(), listJobs: vi.fn() }))

import { listJobs, listSources } from "@/lib/api"
const mockJobs = vi.mocked(listJobs)

describe("JobsPage", () => {
  beforeEach(() => {
    mockJobs.mockReset().mockResolvedValue([])
    vi.mocked(listSources).mockResolvedValue([makeSource()])
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it("groups jobs by source and includes work on the whole archive", async () => {
    mockJobs.mockResolvedValue([
      makeJob({ id: "a", itemsCompleted: 3, itemsTotal: 10 }),
      makeJob({ id: "b", jobType: "project_planetarium", status: "completed", sourceId: null }),
    ])
    render(<JobsPage />)

    expect(await screen.findByText("archive.json")).toBeInTheDocument()
    expect(screen.getByText("Whole archive")).toBeInTheDocument()
    expect(screen.getByText("Running, 3 of 10")).toBeInTheDocument()
    expect(screen.getByText("1 running, 1 completed")).toBeInTheDocument()
  })

  it("puts a failure and its reason first", async () => {
    mockJobs.mockResolvedValue([makeJob({ status: "failed", error: "The key was refused" })])
    render(<JobsPage />)

    expect(await screen.findByRole("heading", { name: "1 failed job" })).toBeInTheDocument()
    expect(screen.getAllByText("The key was refused").length).toBeGreaterThan(0)
  })

  it("does not raise a failure that later work fixed", async () => {
    mockJobs.mockResolvedValue([
      makeJob({ id: "old", status: "failed", createdAt: "2024-01-01T00:00:00Z" }),
      makeJob({ id: "new", status: "completed", createdAt: "2024-01-02T00:00:00Z" }),
    ])
    render(<JobsPage />)

    await screen.findByText("archive.json")
    expect(screen.queryByRole("heading", { name: /failed job/ })).not.toBeInTheDocument()
  })

  it("points an empty page to Import", async () => {
    render(<JobsPage />)
    expect(await screen.findByRole("link", { name: "import a source" })).toHaveAttribute("href", "/import")
  })

  it("shows an error when the jobs fail to load", async () => {
    mockJobs.mockRejectedValue(new Error("network error"))
    render(<JobsPage />)
    expect(await screen.findByRole("alert")).toHaveTextContent("network error")
  })

  it("refreshes on an interval", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    render(<JobsPage />)
    await vi.waitFor(() => expect(mockJobs).toHaveBeenCalledTimes(1))
    await vi.advanceTimersByTimeAsync(3000)
    await vi.waitFor(() => expect(mockJobs).toHaveBeenCalledTimes(2))
  })
})
