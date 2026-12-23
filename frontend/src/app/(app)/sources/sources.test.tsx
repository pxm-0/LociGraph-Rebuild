import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { makeJob, makeSource } from "@/test/fixtures"
import SourcesPage from "./page"

vi.mock("@/lib/api", () => ({
  listSources: vi.fn(),
  purgeSource: vi.fn(),
  extractClaims: vi.fn(),
  embedClaims: vi.fn(),
  getJob: vi.fn(),
  listJobs: vi.fn(),
}))

import { embedClaims, extractClaims, getJob, listJobs, listSources, purgeSource } from "@/lib/api"
const mockList = vi.mocked(listSources)
const mockPurge = vi.mocked(purgeSource)
const mockExtract = vi.mocked(extractClaims)
const mockEmbed = vi.mocked(embedClaims)
const mockGetJob = vi.mocked(getJob)
const mockJobs = vi.mocked(listJobs)

const POLL = 1200

describe("SourcesPage", () => {
  beforeEach(() => {
    for (const mock of [mockList, mockPurge, mockExtract, mockEmbed, mockGetJob, mockJobs]) mock.mockReset()
    mockList.mockResolvedValue([makeSource()])
    mockJobs.mockResolvedValue([])
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it("filters by status", async () => {
    mockList.mockResolvedValue([
      makeSource({ id: "1", originalFilename: "ready.json" }),
      makeSource({ id: "2", originalFilename: "waiting.pdf", importStatus: "PENDING" }),
    ])
    render(<SourcesPage />)
    await screen.findByText("waiting.pdf")

    await userEvent.click(screen.getByRole("button", { name: "Ready" }))

    expect(screen.getByText("ready.json")).toBeInTheDocument()
    expect(screen.queryByText("waiting.pdf")).not.toBeInTheDocument()
    expect(screen.getByText("1 of 2")).toBeInTheDocument()
  })

  it("links a source to its observations", async () => {
    mockList.mockResolvedValue([makeSource({ observationCount: 4 })])
    render(<SourcesPage />)
    expect(await screen.findByRole("link", { name: "4 observations" })).toHaveAttribute(
      "href",
      "/observations?source=src-1",
    )
  })

  it("shows an error when the list fails", async () => {
    mockList.mockRejectedValue(new Error("network error"))
    render(<SourcesPage />)
    expect(await screen.findByRole("alert")).toHaveTextContent("network error")
  })

  describe("deleting", () => {
    it("is not offered for a source with claims or one already deleted", async () => {
      mockList.mockResolvedValue([
        makeSource({ id: "1", claimCount: 2 }),
        makeSource({ id: "2", originalFilename: "gone.html", importStatus: "PURGED" }),
      ])
      render(<SourcesPage />)
      await screen.findByText("gone.html")
      expect(screen.queryByRole("button", { name: /^Delete / })).not.toBeInTheDocument()
    })

    it("asks first and can be called off", async () => {
      render(<SourcesPage />)
      await userEvent.click(await screen.findByRole("button", { name: "Delete archive.json" }))
      await userEvent.click(screen.getByRole("button", { name: "Keep it" }))

      expect(mockPurge).not.toHaveBeenCalled()
      expect(screen.getByRole("button", { name: "Delete archive.json" })).toBeInTheDocument()
    })

    it("deletes after the second step and reloads the list", async () => {
      mockPurge.mockResolvedValueOnce(undefined)
      render(<SourcesPage />)
      await userEvent.click(await screen.findByRole("button", { name: "Delete archive.json" }))
      await userEvent.click(screen.getByRole("button", { name: "Delete archive.json for good" }))

      await waitFor(() => expect(mockPurge).toHaveBeenCalledWith("src-1"))
      await waitFor(() => expect(mockList).toHaveBeenCalledTimes(2))
    })

    it("shows why a delete was refused", async () => {
      mockPurge.mockRejectedValueOnce(new Error("source has claims"))
      render(<SourcesPage />)
      await userEvent.click(await screen.findByRole("button", { name: "Delete archive.json" }))
      await userEvent.click(screen.getByRole("button", { name: "Delete archive.json for good" }))

      expect(await screen.findByRole("alert")).toHaveTextContent("source has claims")
      expect(screen.getByText("archive.json")).toBeInTheDocument()
    })
  })

  describe("following jobs", () => {
    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
    })

    it("adds up progress over every extraction job, then reloads", async () => {
      mockExtract.mockResolvedValueOnce({ jobIds: ["a", "b"], status: "running" })
      mockGetJob
        .mockResolvedValueOnce(makeJob({ id: "a", itemsCompleted: 4, itemsTotal: 10 }))
        .mockResolvedValueOnce(makeJob({ id: "b", itemsCompleted: 1, itemsTotal: 10 }))
        .mockResolvedValue(makeJob({ status: "completed" }))
      render(<SourcesPage />)
      await userEvent.click(await screen.findByRole("button", { name: "Extract claims from archive.json" }), {
        delay: null,
      })
      expect(mockExtract).toHaveBeenCalledWith("src-1", false)

      await vi.advanceTimersByTimeAsync(POLL)
      expect(await screen.findByText("Extracting claims: 5 of 20")).toBeInTheDocument()
      expect(screen.getByRole("progressbar")).toHaveAttribute("value", "5")

      await vi.advanceTimersByTimeAsync(POLL)
      await vi.waitFor(() => expect(mockList).toHaveBeenCalledTimes(2))
      await vi.waitFor(() => expect(screen.queryByRole("progressbar")).not.toBeInTheDocument())
    })

    it("shows the reason when a job fails", async () => {
      mockExtract.mockResolvedValueOnce({ jobIds: ["a"], status: "running" })
      mockGetJob.mockResolvedValue(makeJob({ status: "failed", error: "The API key was refused" }))
      render(<SourcesPage />)
      await userEvent.click(await screen.findByRole("button", { name: "Extract claims from archive.json" }), {
        delay: null,
      })

      await vi.advanceTimersByTimeAsync(POLL)
      expect(await screen.findByRole("alert")).toHaveTextContent("The API key was refused")
    })

    it("follows making claims searchable", async () => {
      mockList.mockResolvedValue([makeSource({ claimCount: 5 })])
      mockEmbed.mockResolvedValueOnce({ jobId: "e", status: "pending" })
      mockGetJob.mockResolvedValue(makeJob({ id: "e", jobType: "embed_claims", itemsCompleted: 2, itemsTotal: 5 }))
      render(<SourcesPage />)
      await userEvent.click(await screen.findByRole("button", { name: "Make archive.json searchable" }), {
        delay: null,
      })

      await vi.advanceTimersByTimeAsync(POLL)
      expect(await screen.findByText("Making claims searchable: 2 of 5")).toBeInTheDocument()
    })

    it("picks up a job that was already running", async () => {
      mockJobs.mockImplementation(async ({ status } = {}) => (status === "running" ? [makeJob()] : []))
      mockGetJob.mockResolvedValue(makeJob({ itemsCompleted: 7, itemsTotal: 20 }))
      render(<SourcesPage />)
      await screen.findByText("archive.json")

      await vi.advanceTimersByTimeAsync(POLL)
      expect(await screen.findByText("Extracting claims: 7 of 20")).toBeInTheDocument()
      expect(mockExtract).not.toHaveBeenCalled()
    })
  })
})
