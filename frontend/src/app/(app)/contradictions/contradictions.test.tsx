import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { makeConcept, makeContradiction } from "@/test/fixtures"
import ContradictionsPage from "./page"

vi.mock("@/lib/api", () => ({
  listContradictions: vi.fn(),
  getContradictionsCount: vi.fn(),
  classifyContradiction: vi.fn(),
  listConcepts: vi.fn(),
}))

import {
  classifyContradiction,
  getContradictionsCount,
  listContradictions,
  listConcepts,
} from "@/lib/api"
const mockList = vi.mocked(listContradictions)
const mockClassify = vi.mocked(classifyContradiction)

describe("ContradictionsPage", () => {
  beforeEach(() => {
    mockList.mockReset().mockResolvedValue([makeContradiction()])
    mockClassify.mockReset()
    vi.mocked(getContradictionsCount).mockReset().mockResolvedValue(1)
    vi.mocked(listConcepts).mockResolvedValue([makeConcept({ id: "concept-1", conceptName: "Weather" })])
  })

  it("opens on what is left open, with both claims and their concept", async () => {
    render(<ContradictionsPage />)

    expect(await screen.findByRole("link", { name: "It rained." })).toHaveAttribute("href", "/claims/claim-a")
    expect(screen.getByRole("link", { name: "It was sunny." })).toHaveAttribute("href", "/claims/claim-b")
    expect(await screen.findByRole("link", { name: "Weather" })).toHaveAttribute("href", "/concepts/concept-1")
    expect(mockList).toHaveBeenCalledWith({ classification: "unresolved", limit: 100, offset: 0 })
  })

  it("asks the server for another decision", async () => {
    render(<ContradictionsPage />)
    await screen.findByText("It rained.")

    const filter = within(screen.getByRole("group", { name: "Decision" }))
    await userEvent.click(filter.getByRole("button", { name: "My view changed" }))

    await waitFor(() =>
      expect(mockList).toHaveBeenLastCalledWith({ classification: "evolution", limit: 100, offset: 0 }),
    )
  })

  it("keeps a decided contradiction in place and says what was decided", async () => {
    mockClassify.mockResolvedValueOnce(makeContradiction({ classification: "true_conflict" }))
    render(<ContradictionsPage />)

    const row = within(await screen.findByRole("article"))
    await userEvent.click(row.getByRole("button", { name: "A real conflict" }))

    expect(await row.findByText("A real conflict", { selector: "strong" })).toBeInTheDocument()
    expect(mockClassify).toHaveBeenCalledWith("c1", "true_conflict")
    expect(row.queryByRole("group", { name: "Decide" })).not.toBeInTheDocument()
  })

  it("leaves the question open when the decision is not saved", async () => {
    mockClassify.mockRejectedValueOnce(new Error("not saved"))
    render(<ContradictionsPage />)

    const row = within(await screen.findByRole("article"))
    await userEvent.click(row.getByRole("button", { name: "Both are true" }))

    expect(await row.findByRole("alert")).toHaveTextContent("not saved")
    expect(row.getByRole("button", { name: "Both are true" })).toBeEnabled()
  })
})
