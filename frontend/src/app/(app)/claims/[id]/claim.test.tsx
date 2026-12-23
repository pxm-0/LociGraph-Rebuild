import { render, screen } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"
import { makeClaim, makeConcept, makeSource } from "@/test/fixtures"
import ClaimPage from "./page"

vi.mock("@/lib/api", () => ({ getClaim: vi.fn(), getClaimContext: vi.fn(), listSources: vi.fn() }))

import { getClaim, getClaimContext, listSources } from "@/lib/api"

beforeEach(() => {
  vi.mocked(getClaim).mockReset().mockResolvedValue(makeClaim())
  vi.mocked(getClaimContext).mockReset()
  vi.mocked(listSources).mockResolvedValue([makeSource()])
})

const renderPage = () => render(<ClaimPage params={{ id: "claim-1" }} />)

test("traces a claim back to its observation, source and concepts", async () => {
  vi.mocked(getClaimContext).mockResolvedValue({
    observation: {
      id: "obs-1",
      content: "I like to plan in small steps.",
      speaker: "me",
      observedAt: null,
      confidence: 1,
      sourceId: "src-1",
    },
    concepts: [makeConcept()],
  })
  renderPage()

  expect(await screen.findByText("I like to plan in small steps.")).toBeInTheDocument()
  expect(await screen.findByRole("link", { name: "archive.json" })).toHaveAttribute(
    "href",
    "/observations?source=src-1",
  )
  expect(screen.getByRole("link", { name: "Careful Plans" })).toHaveAttribute("href", "/concepts/concept-1")
})

test("keeps the claim on screen when its context fails to load", async () => {
  vi.mocked(getClaimContext).mockRejectedValue(new Error("context down"))
  renderPage()

  expect(await screen.findByRole("alert")).toHaveTextContent("context down")
  expect(screen.getByText("The user prefers small careful plans.")).toBeInTheDocument()
})

test("says when the claim does not exist", async () => {
  vi.mocked(getClaim).mockResolvedValue(null)
  renderPage()
  expect(await screen.findByRole("heading", { name: "Claim not found" })).toBeInTheDocument()
})
