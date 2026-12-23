import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { makeClaim, makeConcept } from "@/test/fixtures"
import SearchPage from "./page"

let params = new URLSearchParams()
vi.mock("next/navigation", () => ({ useSearchParams: () => params }))
vi.mock("@/lib/api", () => ({
  search: vi.fn(),
  listSources: vi.fn().mockResolvedValue([]),
  listConcepts: vi.fn(),
}))

import { listConcepts, search } from "@/lib/api"
const mockSearch = vi.mocked(search)

describe("SearchPage", () => {
  beforeEach(() => {
    params = new URLSearchParams({ q: "dark" })
    mockSearch.mockReset().mockResolvedValue([])
    vi.mocked(listConcepts).mockResolvedValue([])
  })

  it("explains itself and asks nothing of the server without a query", () => {
    params = new URLSearchParams()
    render(<SearchPage />)
    expect(screen.getByRole("heading", { name: "Search" })).toBeInTheDocument()
    expect(mockSearch).not.toHaveBeenCalled()
  })

  it("shows claims by meaning and concepts by name", async () => {
    mockSearch.mockResolvedValueOnce([
      { ...makeClaim({ claimText: "I prefer dark mode." }), similarity: 0.92 },
    ])
    vi.mocked(listConcepts).mockResolvedValue([
      makeConcept({ id: "a", conceptName: "Dark rooms" }),
      makeConcept({ id: "b", conceptName: "Running" }),
    ])
    render(<SearchPage />)

    expect(await screen.findByText("I prefer dark mode.")).toBeInTheDocument()
    expect(screen.getByText(/92% match/)).toBeInTheDocument()
    expect(mockSearch).toHaveBeenCalledWith("dark")
    expect(await screen.findByRole("link", { name: "Dark rooms" })).toHaveAttribute("href", "/concepts/a")
    expect(screen.queryByText("Running")).not.toBeInTheDocument()
  })

  it("says why nothing may have been found", async () => {
    render(<SearchPage />)
    expect(await screen.findByText(/No claims are close to this/)).toBeInTheDocument()
  })

  it("shows an error when the search fails", async () => {
    mockSearch.mockReset().mockRejectedValue(new Error("search failed"))
    render(<SearchPage />)
    expect(await screen.findByRole("alert")).toHaveTextContent("search failed")
  })
})
