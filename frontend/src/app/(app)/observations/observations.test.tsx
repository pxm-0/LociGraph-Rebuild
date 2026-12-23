import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Observation } from "@/lib/types"
import { makeSource } from "@/test/fixtures"
import ObservationsPage from "./page"

let params = new URLSearchParams()
vi.mock("next/navigation", () => ({ useSearchParams: () => params }))
vi.mock("@/lib/api", () => ({
  listObservations: vi.fn(),
  getObservationsCount: vi.fn(),
  listSources: vi.fn(),
}))

import { getObservationsCount, listObservations, listSources } from "@/lib/api"
const mockList = vi.mocked(listObservations)
const mockCount = vi.mocked(getObservationsCount)

const makeObservations = (count: number, offset = 0): Observation[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `obs-${offset + i}`,
    content: `obs ${offset + i}`,
    speaker: "Aris",
    observedAt: "2024-05-12T14:32:01Z",
    confidence: 0.9,
    sourceId: null,
  }))

const query = (sourceId: string, speaker: string, offset = 0) => ({ sourceId, speaker, limit: 100, offset })

describe("ObservationsPage", () => {
  beforeEach(() => {
    params = new URLSearchParams()
    mockList.mockReset().mockResolvedValue(makeObservations(2))
    mockCount.mockReset().mockResolvedValue(2)
    vi.mocked(listSources).mockResolvedValue([makeSource()])
  })

  it("shows what was said, by whom and when", async () => {
    render(<ObservationsPage />)
    expect(await screen.findByText("obs 0")).toBeInTheDocument()
    expect(screen.getAllByText(/Aris · /)[0]).toHaveTextContent("12 May 2024")
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument()
  })

  it("opens on the source a link names", async () => {
    params = new URLSearchParams({ source: "src-1" })
    render(<ObservationsPage />)

    await waitFor(() => expect(mockList).toHaveBeenCalledWith(query("src-1", "")))
    expect(await screen.findByRole("option", { name: "archive.json" })).toBeInTheDocument()
    expect(screen.getByLabelText("Source")).toHaveValue("src-1")
  })

  it("filters by speaker on the server and pages within the filter", async () => {
    render(<ObservationsPage />)
    await screen.findByText("obs 0")

    mockList.mockResolvedValueOnce(makeObservations(100)).mockResolvedValueOnce(makeObservations(50, 100))
    mockCount.mockResolvedValue(150)
    await userEvent.type(screen.getByLabelText("Speaker"), "x")
    await userEvent.click(screen.getByRole("button", { name: "Apply" }))
    await userEvent.click(await screen.findByRole("button", { name: "Load more" }))

    expect(await screen.findByText("obs 149")).toBeInTheDocument()
    expect(mockList).toHaveBeenLastCalledWith(query("", "x", 100))
  })

  it("shows an error when the list fails", async () => {
    mockList.mockReset().mockRejectedValue(new Error("network error"))
    render(<ObservationsPage />)
    expect(await screen.findByRole("alert")).toHaveTextContent("network error")
  })

  it("says when nothing matches", async () => {
    mockList.mockResolvedValue([])
    mockCount.mockResolvedValue(0)
    render(<ObservationsPage />)
    expect(await screen.findByText("No observations match.")).toBeInTheDocument()
  })
})
