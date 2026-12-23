import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ConceptCandidate } from "@/lib/types"
import { makeConcept } from "@/test/fixtures"
import { CandidateReview } from "./CandidateReview"

vi.mock("@/lib/api", () => ({
  listConceptCandidates: vi.fn(),
  approveConceptCandidate: vi.fn(),
  rejectConceptCandidate: vi.fn(),
}))

import { approveConceptCandidate, listConceptCandidates, rejectConceptCandidate } from "@/lib/api"
const mockList = vi.mocked(listConceptCandidates)
const mockApprove = vi.mocked(approveConceptCandidate)
const mockReject = vi.mocked(rejectConceptCandidate)

const makeCandidate = (id: string, candidateName: string): ConceptCandidate => ({
  id,
  sourceId: "src-1",
  claimId: `claim-${id}`,
  candidateName,
  conceptType: "idea",
  rationale: "Mentioned across several claims",
  confidence: 0.9,
  status: "proposed",
  createdAt: "2024-01-01T00:00:00Z",
})

describe("CandidateReview", () => {
  beforeEach(() => {
    mockList.mockReset().mockResolvedValue([makeCandidate("a", "Systems"), makeCandidate("b", "Running")])
    mockApprove.mockReset()
    mockReject.mockReset()
  })

  it("shows each candidate with a way to read its claim", async () => {
    render(<CandidateReview />)
    expect(await screen.findByText("Systems")).toBeInTheDocument()
    expect(screen.getAllByRole("link", { name: "Read the claim" })[0]).toHaveAttribute("href", "/claims/claim-a")
    expect(screen.getByText("2 waiting")).toBeInTheDocument()
    expect(mockList).toHaveBeenCalledWith({ status: "proposed", limit: 100 })
  })

  it("keeps a decided candidate in place, with its result", async () => {
    mockApprove.mockResolvedValueOnce(makeConcept({ id: "new" }))
    mockReject.mockResolvedValueOnce({ ...makeCandidate("b", "Running"), status: "rejected" })
    render(<CandidateReview />)

    await userEvent.click(await screen.findByRole("button", { name: "Approve Systems" }))
    expect(await screen.findByRole("link", { name: "Open concept" })).toHaveAttribute("href", "/concepts/new")
    await userEvent.click(screen.getByRole("button", { name: "Reject Running" }))

    expect(await screen.findByText("Rejected")).toBeInTheDocument()
    expect(screen.getByText("Systems")).toBeInTheDocument()
    expect(screen.getByText("0 waiting")).toBeInTheDocument()
    expect(mockApprove).toHaveBeenCalledWith("a")
    expect(mockReject).toHaveBeenCalledWith("b")
  })

  it("shows a failure beside the candidate it concerns", async () => {
    mockApprove.mockRejectedValueOnce(new Error("already approved"))
    render(<CandidateReview />)
    await userEvent.click(await screen.findByRole("button", { name: "Approve Systems" }))

    expect(await screen.findByRole("alert")).toHaveTextContent("already approved")
    expect(screen.getByRole("button", { name: "Approve Systems" })).toBeEnabled()
  })

  it("says when nothing is waiting", async () => {
    mockList.mockResolvedValue([])
    render(<CandidateReview />)
    expect(await screen.findByText(/Nothing is waiting for review/)).toBeInTheDocument()
  })
})
