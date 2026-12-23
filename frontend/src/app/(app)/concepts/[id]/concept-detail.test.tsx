import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Revision } from "@/lib/types"
import { makeClaim, makeConcept, makeContradiction } from "@/test/fixtures"
import ConceptPage from "./page"

vi.mock("@/lib/api", () => ({
  getConcept: vi.fn(),
  getConceptClaims: vi.fn(),
  getConceptRevisions: vi.fn(),
  createConceptRevision: vi.fn(),
  listContradictions: vi.fn(),
  classifyContradiction: vi.fn(),
  listSources: vi.fn().mockResolvedValue([]),
}))

import {
  createConceptRevision,
  getConcept,
  getConceptClaims,
  getConceptRevisions,
  listContradictions,
} from "@/lib/api"

function makeRevision(overrides: Partial<Revision> = {}): Revision {
  return {
    id: "rev-1",
    conceptId: "concept-1",
    contradictionId: null,
    source: "manual",
    previousDescription: "Older text.",
    newDescription: "Original description.",
    rationale: "Because I said so.",
    createdAt: "2024-05-10T00:00:00Z",
    ...overrides,
  }
}

const renderPage = () => render(<ConceptPage params={{ id: "concept-1" }} />)

describe("ConceptPage", () => {
  beforeEach(() => {
    vi.mocked(getConcept).mockReset().mockResolvedValue(makeConcept())
    vi.mocked(getConceptClaims).mockReset().mockResolvedValue([])
    vi.mocked(getConceptRevisions).mockReset().mockResolvedValue([])
    vi.mocked(listContradictions).mockReset().mockResolvedValue([])
    vi.mocked(createConceptRevision).mockReset()
  })

  it("keeps reality and perception apart", async () => {
    vi.mocked(getConceptClaims).mockResolvedValue([
      makeClaim({ id: "a", claimText: "It happened.", assertionType: "reality" }),
      makeClaim({ id: "b", claimText: "It felt long.", assertionType: "perception" }),
      makeClaim({ id: "c", claimText: "It meant a change.", assertionType: "interpretation" }),
    ])
    renderPage()
    await screen.findByText("It happened.")

    const reality = within(screen.getByRole("region", { name: "Reality" }))
    const perception = within(screen.getByRole("region", { name: "Perception" }))
    expect(reality.getByText("It happened.")).toBeInTheDocument()
    expect(reality.queryByText("It felt long.")).not.toBeInTheDocument()
    expect(perception.getByText("It felt long.")).toBeInTheDocument()
    expect(perception.getByText("It meant a change.")).toBeInTheDocument()
  })

  it("shows contradictions and past descriptions", async () => {
    vi.mocked(getConceptRevisions).mockResolvedValue([makeRevision()])
    vi.mocked(listContradictions).mockResolvedValue([makeContradiction()])
    renderPage()

    expect(await screen.findByText("Why: Because I said so.")).toBeInTheDocument()
    expect(screen.getByText("Before: Older text.")).toBeInTheDocument()
    expect(screen.getByText("It rained.")).toBeInTheDocument()
  })

  it("starts from the current description and shows the saved one straight away", async () => {
    vi.mocked(createConceptRevision).mockResolvedValueOnce(
      makeRevision({ id: "rev-2", newDescription: "Rewritten by hand.", rationale: null }),
    )
    renderPage()
    await userEvent.click(await screen.findByRole("button", { name: "Revise description" }))

    const field = screen.getByLabelText("New description")
    expect(field).toHaveValue("Original description.")
    await userEvent.clear(field)
    await userEvent.type(field, "Rewritten by hand.")
    await userEvent.click(screen.getByRole("button", { name: "Save description" }))

    await waitFor(() =>
      expect(createConceptRevision).toHaveBeenCalledWith("concept-1", "Rewritten by hand.", undefined),
    )
    expect((await screen.findAllByText("Rewritten by hand.")).length).toBe(2)
  })

  it("keeps what was typed when saving fails", async () => {
    vi.mocked(createConceptRevision).mockRejectedValueOnce(new Error("save failed"))
    renderPage()
    await userEvent.click(await screen.findByRole("button", { name: "Revise description" }))
    await userEvent.type(screen.getByLabelText("New description"), " More.")
    await userEvent.click(screen.getByRole("button", { name: "Save description" }))

    expect(await screen.findByRole("alert")).toHaveTextContent("save failed")
    expect(screen.getByLabelText("New description")).toHaveValue("Original description. More.")
  })

  it("says when the concept does not exist", async () => {
    vi.mocked(getConcept).mockResolvedValue(null)
    renderPage()
    expect(await screen.findByRole("heading", { name: "Concept not found" })).toBeInTheDocument()
  })

  it("shows an error instead of loading forever", async () => {
    vi.mocked(getConcept).mockRejectedValue(new Error("network error"))
    renderPage()
    expect(await screen.findByRole("alert")).toHaveTextContent("network error")
  })
})
