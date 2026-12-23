import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { makeConcept } from "@/test/fixtures"
import ConceptsPage from "./page"

vi.mock("@/lib/api", () => ({ listConcepts: vi.fn(), getConceptsCount: vi.fn() }))

import { getConceptsCount, listConcepts } from "@/lib/api"
const mockList = vi.mocked(listConcepts)
const mockCount = vi.mocked(getConceptsCount)

describe("ConceptsPage", () => {
  beforeEach(() => {
    mockList.mockReset()
    mockCount.mockReset().mockResolvedValue(1)
  })

  it("links each concept to its page, with its type and claim count", async () => {
    mockList.mockResolvedValueOnce([makeConcept({ claimCount: 5 })])
    render(<ConceptsPage />)

    const link = await screen.findByRole("link", { name: /Careful Plans/ })
    expect(link).toHaveAttribute("href", "/concepts/concept-1")
    expect(link).toHaveTextContent("Idea")
    expect(link).toHaveTextContent("5 claims")
  })

  it("asks the server for the chosen type", async () => {
    mockList.mockResolvedValue([makeConcept()])
    render(<ConceptsPage />)
    await screen.findByText("Careful Plans")

    await userEvent.selectOptions(screen.getByLabelText("Type"), "person")

    await waitFor(() =>
      expect(mockList).toHaveBeenLastCalledWith({ conceptType: "person", limit: 100, offset: 0 }),
    )
    expect(mockCount).toHaveBeenLastCalledWith({ conceptType: "person" })
  })

  it("shows how much is loaded when more exists", async () => {
    mockList.mockResolvedValueOnce([makeConcept()])
    mockCount.mockResolvedValue(50)
    render(<ConceptsPage />)

    expect(await screen.findByText("1 of 50")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Load more" })).toBeInTheDocument()
  })

  it("shows an error when the list fails", async () => {
    mockList.mockRejectedValueOnce(new Error("network error"))
    render(<ConceptsPage />)
    expect(await screen.findByRole("alert")).toHaveTextContent("network error")
  })

  it("points an empty archive to Review", async () => {
    mockList.mockResolvedValueOnce([])
    mockCount.mockResolvedValue(0)
    render(<ConceptsPage />)
    expect(await screen.findByRole("link", { name: "Review" })).toHaveAttribute("href", "/review")
  })
})
